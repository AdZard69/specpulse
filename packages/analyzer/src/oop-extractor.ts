import path from 'node:path';
import {
  Node,
  SyntaxKind,
  type ClassDeclaration,
  type EnumDeclaration,
  type InterfaceDeclaration,
  type SourceFile
} from 'ts-morph';
import type { ClassEntity, ClassRelation, PatternTag } from '@specpulse/schema';
import { inferOopRelations } from './oop-relations.js';

export interface OopExtractionResult {
  classes: ClassEntity[];
  relations: ClassRelation[];
}

function toVisibility(node: { hasModifier?: (k: SyntaxKind) => boolean }, name: string): '+' | '-' | '#' {
  if (name.startsWith('#') || name.startsWith('_')) return '-';
  if (node.hasModifier?.(SyntaxKind.PrivateKeyword)) return '-';
  if (node.hasModifier?.(SyntaxKind.ProtectedKeyword)) return '#';
  return '+';
}

function inferModuleGroup(relPath: string): string {
  const normalized = relPath.replace(/\\/g, '/');
  const modMatch = normalized.match(/modules\/([^/]+)/);
  if (modMatch) return modMatch[1];
  const parts = normalized.split('/').filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 2] : 'core';
}

function detectClassPattern(name: string, loc: number, bodyText: string): PatternTag | undefined {
  if (/Factory/i.test(name) || (/switch\s*\(/.test(bodyText) && /return\s+new\s+[A-Z]/.test(bodyText))) {
    return 'Factory';
  }
  if (/Strategy/i.test(name)) return 'Strategy';
  if (/State/i.test(name) && /transition|nextState|handle/i.test(bodyText)) return 'State';
  if (/Repository|Store/i.test(name) || (/prisma\./.test(bodyText) && !/res\.status/.test(bodyText))) return 'Repository';
  if (/Adapter|Gateway|Client/i.test(name) && /fetch\(|axios\./.test(bodyText)) return 'Adapter';
  if (/Observer|Emitter|Subscriber|PubSub/i.test(name) || /\.emit\(|\.on\(/.test(bodyText)) return 'Observer';
  if (/Singleton/i.test(name) || /static\s+instance\b|getInstance\s*\(/.test(bodyText)) return 'Singleton';
  return loc > 300 ? 'GodClass' : undefined;
}

function makeStaticMethodSummary(name: string, startLine: number, endLine: number, isAsync: boolean): ClassEntity['methods'][number] {
  return {
    visibility: '+',
    name,
    params: '',
    returnType: isAsync ? 'Promise<unknown>' : 'unknown',
    isAsync,
    isStatic: true,
    loc: Math.max(1, endLine - startLine + 1)
  };
}

function extractClassDecl(cls: ClassDeclaration, relPath: string): ClassEntity | null {
  const name = cls.getName();
  if (!name) return null;
  const startLine = cls.getStartLineNumber();
  const loc = Math.max(1, cls.getEndLineNumber() - startLine + 1);

  return {
    id: `cls:${relPath}#${name}`,
    stereotype: cls.isAbstract() ? 'abstract' : 'class',
    name,
    moduleGroup: inferModuleGroup(relPath),
    patternTag: detectClassPattern(name, loc, cls.getText()),
    extendsClass: cls.getExtends()?.getExpression().getText(),
    implementsInterfaces: cls.getImplements().map((i) => i.getExpression().getText()),
    fields: cls.getProperties().map((prop) => ({
      visibility: toVisibility(prop, prop.getName()),
      name: prop.getName(),
      type: prop.getTypeNode()?.getText() ?? 'any',
      isStatic: prop.isStatic()
    })),
    methods: cls.getMethods().map((method) => ({
      visibility: toVisibility(method, method.getName()),
      name: method.getName(),
      params: method.getParameters().map((p) => `${p.getName()}${p.getTypeNode() ? `: ${p.getTypeNode()!.getText()}` : ''}`).join(', '),
      returnType: method.getReturnTypeNode()?.getText() ?? (method.isAsync() ? 'Promise<unknown>' : 'unknown'),
      isAsync: method.isAsync(),
      isStatic: method.isStatic(),
      loc: Math.max(1, method.getEndLineNumber() - method.getStartLineNumber() + 1)
    })),
    filePath: relPath,
    lineStart: startLine,
    loc
  };
}

function extractInterfaceDecl(iface: InterfaceDeclaration, relPath: string): ClassEntity {
  const name = iface.getName();
  const startLine = iface.getStartLineNumber();
  return {
    id: `cls:${relPath}#${name}`,
    stereotype: 'interface',
    name,
    moduleGroup: inferModuleGroup(relPath),
    patternTag: /Strategy/i.test(name) ? 'Strategy' : /Repository/i.test(name) ? 'Repository' : undefined,
    extendsClass: iface.getExtends()[0]?.getExpression().getText(),
    implementsInterfaces: [],
    fields: iface.getProperties().map((p) => ({ visibility: '+', name: p.getName(), type: p.getTypeNode()?.getText() ?? 'any' })),
    methods: iface.getMethods().map((m) => ({
      visibility: '+',
      name: m.getName(),
      params: m.getParameters().map((p) => p.getName()).join(', '),
      returnType: m.getReturnTypeNode()?.getText() ?? 'void',
      isAsync: false,
      loc: 1
    })),
    filePath: relPath,
    lineStart: startLine,
    loc: Math.max(1, iface.getEndLineNumber() - startLine + 1)
  };
}

function extractEnumDecl(enm: EnumDeclaration, relPath: string): ClassEntity {
  const startLine = enm.getStartLineNumber();
  return {
    id: `cls:${relPath}#${enm.getName()}`,
    stereotype: 'enum',
    name: enm.getName(),
    moduleGroup: inferModuleGroup(relPath),
    implementsInterfaces: [],
    fields: enm.getMembers().map((m) => ({ visibility: '+', name: m.getName(), type: 'enum' })),
    methods: [],
    filePath: relPath,
    lineStart: startLine,
    loc: Math.max(1, enm.getEndLineNumber() - startLine + 1)
  };
}

function extractServiceObjectFallback(sf: SourceFile, relPath: string): ClassEntity[] {
  const classes: ClassEntity[] = [];
  for (const stmt of sf.getVariableStatements()) {
    if (!stmt.isExported()) continue;
    for (const decl of stmt.getDeclarations()) {
      const init = decl.getInitializer();
      const name = decl.getName();
      if (!init || !Node.isObjectLiteralExpression(init) || !/(Service|Controller|Store|Gateway|Repository|Manager|Handler)$/i.test(name)) continue;

      const methods: ClassEntity['methods'] = [];
      for (const prop of init.getProperties()) {
        if (Node.isMethodDeclaration(prop)) {
          methods.push(makeStaticMethodSummary(prop.getName(), prop.getStartLineNumber(), prop.getEndLineNumber(), prop.isAsync()));
        } else if (Node.isPropertyAssignment(prop)) {
          const fn = prop.getInitializer();
          if (fn && Node.isArrowFunction(fn)) {
            methods.push(makeStaticMethodSummary(prop.getName(), prop.getStartLineNumber(), prop.getEndLineNumber(), fn.isAsync()));
          }
        }
      }
      if (methods.length === 0) continue;

      const loc = Math.max(1, init.getEndLineNumber() - init.getStartLineNumber() + 1);
      classes.push({
        id: `cls:${relPath}#${name}`,
        stereotype: 'service-object',
        name,
        moduleGroup: inferModuleGroup(relPath),
        patternTag: loc > 300 ? 'GodClass' : /Store|Repository/i.test(name) ? 'Repository' : undefined,
        implementsInterfaces: [],
        fields: [],
        methods,
        filePath: relPath,
        lineStart: decl.getStartLineNumber(),
        loc
      });
    }
  }
  return classes;
}

export function extractOopEntities(repoRoot: string, sourceFiles: SourceFile[]): OopExtractionResult {
  const classes: ClassEntity[] = [];
  for (const sf of sourceFiles) {
    const relPath = path.relative(repoRoot, sf.getFilePath()).replace(/\\/g, '/');
    for (const cls of sf.getClasses()) {
      const entity = extractClassDecl(cls, relPath);
      if (entity) classes.push(entity);
    }
    for (const iface of sf.getInterfaces()) classes.push(extractInterfaceDecl(iface, relPath));
    for (const enm of sf.getEnums()) classes.push(extractEnumDecl(enm, relPath));
    if (sf.getClasses().length === 0) classes.push(...extractServiceObjectFallback(sf, relPath));
  }

  return { classes, relations: inferOopRelations(repoRoot, sourceFiles, classes) };
}

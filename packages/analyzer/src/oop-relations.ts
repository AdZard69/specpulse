import path from 'node:path';
import { SyntaxKind, type SourceFile } from 'ts-morph';
import type { ClassEntity, ClassRelation } from '@specpulse/schema';

export function inferOopRelations(
  repoRoot: string,
  sourceFiles: SourceFile[],
  classes: ClassEntity[]
): ClassRelation[] {
  const byName = new Map<string, ClassEntity[]>();
  for (const cls of classes) {
    const list = byName.get(cls.name) ?? [];
    list.push(cls);
    byName.set(cls.name, list);
  }

  const relations: ClassRelation[] = [];
  const seen = new Set<string>();

  const addRel = (from: string, to: string, kind: ClassRelation['kind'], label?: string, multiplicity?: string) => {
    const key = `${from}:${to}:${kind}`;
    if (seen.has(key) || from === to) return;
    seen.add(key);
    relations.push({ id: `rel:${key}`, fromClassId: from, toClassId: to, kind, label, multiplicity });
  };

  for (const cls of classes) {
    if (cls.extendsClass) {
      for (const target of byName.get(cls.extendsClass) ?? []) addRel(cls.id, target.id, 'extends', 'extends');
    }
    for (const ifaceName of cls.implementsInterfaces) {
      for (const target of byName.get(ifaceName) ?? []) addRel(cls.id, target.id, 'implements', 'implements');
    }
    for (const field of cls.fields) {
      const isArray = /\[\]|Array<|List<|Map</.test(field.type);
      const cleanType = field.type.replace(/[\[\]?<>]/g, ' ').trim().split(/\s+/)[0];
      for (const target of byName.get(cleanType) ?? []) {
        addRel(cls.id, target.id, isArray ? 'aggregates' : 'composes', field.name, isArray ? '1..*' : '1');
      }
    }
  }

  for (const sf of sourceFiles) {
    const relPath = path.relative(repoRoot, sf.getFilePath()).replace(/\\/g, '/');
    const localClasses = classes.filter((c) => c.filePath === relPath);
    if (localClasses.length === 0) continue;

    for (const clsDecl of sf.getClasses()) {
      const fromCls = localClasses.find((c) => c.name === clsDecl.getName());
      if (!fromCls) continue;
      for (const ctor of clsDecl.getConstructors()) {
        for (const param of ctor.getParameters()) {
          const typeName = param.getTypeNode()?.getText().replace(/[\[\]?<>]/g, ' ').trim().split(/\s+/)[0];
          if (!typeName) continue;
          for (const target of byName.get(typeName) ?? []) addRel(fromCls.id, target.id, 'injects', 'DI');
        }
      }
    }

    for (const expr of sf.getDescendantsOfKind(SyntaxKind.NewExpression)) {
      const targetName = expr.getExpression().getText();
      const enclosingCls = expr.getFirstAncestorByKind(SyntaxKind.ClassDeclaration)?.getName();
      const fromCls = localClasses.find((c) => c.name === enclosingCls) ?? localClasses[0];
      for (const target of byName.get(targetName) ?? []) addRel(fromCls.id, target.id, 'associates', 'creates');
    }

    for (const call of sf.getDescendantsOfKind(SyntaxKind.CallExpression)) {
      const head = call.getExpression().getText().split('.')[0];
      const targets = byName.get(head) ?? [];
      if (targets.length === 0) continue;
      const enclosingCls = call.getFirstAncestorByKind(SyntaxKind.ClassDeclaration)?.getName();
      const fromCls = localClasses.find((c) => c.name === enclosingCls) ?? localClasses[0];
      for (const target of targets) addRel(fromCls.id, target.id, 'injects', 'calls');
    }
  }

  return relations;
}

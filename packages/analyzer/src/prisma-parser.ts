import fs from 'node:fs';
import path from 'node:path';
import type { DataModelEntity, StateMachineModel } from '@specpulse/schema';

export interface PrismaParseResult {
  models: DataModelEntity[];
  enums: Array<{ name: string; values: string[]; filePath: string }>;
  stateMachines: StateMachineModel[];
}

function findPrismaSchema(repoRoot: string): string | null {
  const candidates = [
    path.join(repoRoot, 'prisma', 'schema.prisma'),
    path.join(repoRoot, 'schema.prisma'),
    path.join(repoRoot, 'packages', 'prisma', 'schema.prisma'),
    path.join(repoRoot, '..', 'prisma', 'schema.prisma'),
    path.join(repoRoot, '..', '..', 'packages', 'prisma', 'schema.prisma'),
    path.join(repoRoot, '..', '..', '..', 'packages', 'prisma', 'schema.prisma')
  ];
  for (const dirName of ['packages', 'apps']) {
    const subRoot = path.join(repoRoot, dirName);
    if (!fs.existsSync(subRoot)) continue;
    for (const entry of fs.readdirSync(subRoot, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      candidates.push(path.join(subRoot, entry.name, 'prisma', 'schema.prisma'));
      candidates.push(path.join(subRoot, entry.name, 'schema.prisma'));
    }
  }
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return path.resolve(candidate);
  }
  return null;
}

export function parsePrismaSchema(repoRoot: string): PrismaParseResult {
  const schemaPath = findPrismaSchema(repoRoot);
  if (!schemaPath) {
    return { models: [], enums: [], stateMachines: [] };
  }

  const raw = fs.readFileSync(schemaPath, 'utf8');
  const relPath = path.relative(repoRoot, schemaPath) || 'prisma/schema.prisma';
  const lines = raw.split(/\r?\n/);

  const models: DataModelEntity[] = [];
  const enums: Array<{ name: string; values: string[]; filePath: string }> = [];

  let currentBlock: { kind: 'model' | 'enum'; name: string; body: string[] } | null = null;

  for (const line of lines) {
    const trimmed = line.replace(/\/\/.*$/, '').trim();
    if (!trimmed) continue;

    if (!currentBlock) {
      const startMatch = trimmed.match(/^(model|enum)\s+(\w+)\s*\{/);
      if (startMatch) {
        currentBlock = {
          kind: startMatch[1] as 'model' | 'enum',
          name: startMatch[2],
          body: []
        };
      }
      continue;
    }

    if (trimmed === '}') {
      if (currentBlock.kind === 'model') {
        models.push(parseModelBlock(currentBlock.name, currentBlock.body));
      } else {
        enums.push({
          name: currentBlock.name,
          values: currentBlock.body
            .map((entry) => entry.split(/\s+/)[0])
            .filter((v) => v && !v.startsWith('@@')),
          filePath: relPath
        });
      }
      currentBlock = null;
      continue;
    }

    currentBlock.body.push(trimmed);
  }

  const modelNames = new Set(models.map((m) => m.name));
  for (const model of models) {
    for (const field of model.fields) {
      const baseType = field.type.replace(/[\[\]?]/g, '');
      if (modelNames.has(baseType)) {
        field.relationTo = baseType;
      }
    }
  }

  const stateMachines: StateMachineModel[] = enums
    .filter((e) => /(status|state|stage)/i.test(e.name) && e.values.length >= 2)
    .map((e) => ({
      id: `state:${e.name}`,
      entityName: e.name,
      states: e.values,
      transitions: e.values.slice(0, -1).map((from, idx) => ({
        from,
        to: e.values[idx + 1],
        trigger: `transition_to_${e.values[idx + 1].toLowerCase()}`,
        filePath: e.filePath
      }))
    }));

  return { models, enums, stateMachines };
}

function parseModelBlock(name: string, body: string[]): DataModelEntity {
  const fields: DataModelEntity['fields'] = [];
  const indexes: string[] = [];

  for (const line of body) {
    if (line.startsWith('@@index') || line.startsWith('@@unique')) {
      indexes.push(line);
      continue;
    }
    if (line.startsWith('@@')) continue;

    const match = line.match(/^(\w+)\s+([^\s]+)(.*)$/);
    if (!match) continue;

    const [, fieldName, fieldType, attrs] = match;
    fields.push({
      name: fieldName,
      type: fieldType,
      isId: /@id\b/.test(attrs),
      isUnique: /@unique\b/.test(attrs)
    });
  }

  return {
    id: `model:${name}`,
    name,
    fields,
    indexes
  };
}

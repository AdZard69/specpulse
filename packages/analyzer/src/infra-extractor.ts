import fs from 'node:fs';
import path from 'node:path';
import type { ArchNode, ArchEdge, DiagramLens, CommitSnapshot } from '@specpulse/schema';

export interface InfraSummary {
  infraNodes: ArchNode[];
  deps: Set<string>;
}

interface InfraDescriptor {
  id: string;
  label: string;
  iconSlug: string;
  kind: ArchNode['kind'];
  groupBox: string;
  depPatterns: RegExp[];
  envPatterns?: RegExp[];
}

const INFRA_CATALOG: InfraDescriptor[] = [
  {
    id: 'infra:postgres',
    label: 'PostgreSQL',
    iconSlug: 'postgresql',
    kind: 'db',
    groupBox: 'Data & Storage',
    depPatterns: [/^pg$/, /^@prisma\/client$/, /^@prisma\/adapter-pg$/, /^postgres$/],
    envPatterns: [/DATABASE_URL/i, /POSTGRES_/i]
  },
  {
    id: 'infra:redis',
    label: 'Redis Cache / PubSub',
    iconSlug: 'redis',
    kind: 'cache',
    groupBox: 'Data & Storage',
    depPatterns: [/^redis$/, /^ioredis$/, /^bullmq$/, /^@socket\.io\/redis-adapter$/, /throttler-storage-redis/],
    envPatterns: [/REDIS_URL/i]
  },
  {
    id: 'infra:queue',
    label: 'Async Job Queue',
    iconSlug: 'rabbitmq',
    kind: 'queue',
    groupBox: 'Async & Workers',
    depPatterns: [/^bullmq$/, /^bull$/, /^@nestjs\/bull$/, /^amqplib$/, /^@aws-sdk\/client-sqs$/]
  },
  {
    id: 'infra:socketio',
    label: 'Socket.IO Realtime',
    iconSlug: 'socketdotio',
    kind: 'realtime',
    groupBox: 'Realtime Layer',
    depPatterns: [/^socket\.io$/, /^ws$/]
  },
  {
    id: 'infra:cloudflare',
    label: 'Cloudflare Edge / CDN',
    iconSlug: 'cloudflare',
    kind: 'gateway',
    groupBox: 'Edge & Ingress',
    depPatterns: [/cloudflare/i],
    envPatterns: [/CLOUDFLARE_/i]
  },
  {
    id: 'infra:payments',
    label: 'Payment Gateway',
    iconSlug: 'stripe',
    kind: 'external',
    groupBox: 'External Integrations',
    depPatterns: [/^stripe$/, /^razorpay$/],
    envPatterns: [/STRIPE_/i, /QPAY_/i, /RAZORPAY_/i, /PAYMENT_/i]
  }
];

function readPkgDeps(repoRoot: string): Set<string> {
  const pkgPaths = [
    path.join(repoRoot, 'package.json'),
    path.join(repoRoot, '..', '..', 'package.json'),
    path.join(repoRoot, '..', '..', '..', 'package.json')
  ];
  const deps = new Set<string>();
  for (const pkgPath of pkgPaths) {
    if (!fs.existsSync(pkgPath)) continue;
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      for (const key of Object.keys(pkg.dependencies ?? {})) deps.add(key);
      for (const key of Object.keys(pkg.devDependencies ?? {})) deps.add(key);
    } catch {
      continue;
    }
  }
  return deps;
}

function readEnvHints(repoRoot: string): string {
  for (const name of ['.env.example', '.env.sample']) {
    const file = path.join(repoRoot, name);
    if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  }
  return '';
}

export function extractInfraSummary(repoRoot: string): InfraSummary {
  const deps = readPkgDeps(repoRoot);
  const envText = readEnvHints(repoRoot);
  const depList = [...deps];
  const infraNodes: ArchNode[] = [];

  for (const item of INFRA_CATALOG) {
    const matchedDep = item.depPatterns.some((re) => depList.some((d) => re.test(d)));
    const matchedEnv = item.envPatterns?.some((re) => re.test(envText)) ?? false;
    if (!matchedDep && !matchedEnv) continue;

    infraNodes.push({
      id: item.id,
      kind: item.kind,
      iconSlug: item.iconSlug,
      label: item.label,
      groupBox: item.groupBox,
      loc: 0,
      fanIn: 0,
      fanOut: 0,
      healthStatus: 'PASS'
    });
  }

  return { infraNodes, deps };
}

export function buildDefaultLenses(snapshot: Omit<CommitSnapshot, 'lenses'>): DiagramLens[] {
  const rankedModels = [...snapshot.dataModels]
    .sort((a, b) => b.fields.filter((f) => f.relationTo).length - a.fields.filter((f) => f.relationTo).length)
    .slice(0, 10);
  const pickedModelNames = new Set(rankedModels.map((m) => m.name));
  const erdLines = ['erDiagram'];
  for (const model of rankedModels) {
    for (const f of model.fields) {
      if (f.relationTo && pickedModelNames.has(f.relationTo) && f.relationTo !== model.name) {
        erdLines.push(`  ${model.name} }o--|| ${f.relationTo} : "${f.name}"`);
      }
    }
    erdLines.push(`  ${model.name} {`);
    for (const f of model.fields.slice(0, 6)) {
      const cleanType = f.type.replace(/[^a-zA-Z0-9_]/g, '') || 'string';
      erdLines.push(`    ${cleanType} ${f.name}${f.isId ? ' PK' : ''}`);
    }
    erdLines.push('  }');
  }

  const relDeg = new Map<string, number>();
  for (const r of snapshot.classRelations) {
    relDeg.set(r.fromClassId, (relDeg.get(r.fromClassId) ?? 0) + 1);
    relDeg.set(r.toClassId, (relDeg.get(r.toClassId) ?? 0) + 1);
  }
  const topClasses = [...snapshot.classes]
    .sort((a, b) => (relDeg.get(b.id) ?? 0) - (relDeg.get(a.id) ?? 0))
    .slice(0, 16);
  const pickedIds = new Set(topClasses.map((c) => c.id));
  const classLines = ['classDiagram'];
  for (const cls of topClasses) {
    classLines.push(`  class ${cls.name} {`);
    if (cls.patternTag) classLines.push(`    <<${cls.patternTag}>>`);
    for (const f of cls.fields.slice(0, 5)) {
      classLines.push(`    ${f.visibility}${f.name}: ${f.type}`);
    }
    for (const m of cls.methods.slice(0, 6)) {
      classLines.push(`    ${m.visibility}${m.name}()`);
    }
    classLines.push('  }');
  }
  const classNameById = new Map(topClasses.map((c) => [c.id, c.name]));
  for (const rel of snapshot.classRelations) {
    if (!pickedIds.has(rel.fromClassId) || !pickedIds.has(rel.toClassId)) continue;
    const from = classNameById.get(rel.fromClassId);
    const to = classNameById.get(rel.toClassId);
    if (!from || !to) continue;
    const arrow =
      rel.kind === 'extends' ? '--|>' : rel.kind === 'implements' ? '..|>' : '-->';
    classLines.push(`  ${from} ${arrow} ${to} : ${rel.kind}`);
  }

  const stateLines = ['stateDiagram-v2'];
  const firstSm = snapshot.states[0];
  if (firstSm) {
    stateLines.push(`  [*] --> ${firstSm.states[0]}`);
    for (const tr of firstSm.transitions) {
      stateLines.push(`  ${tr.from} --> ${tr.to}: ${tr.trigger}`);
    }
  } else {
    stateLines.push('  [*] --> Idle\n  Idle --> Active\n  Active --> [*] : completed');
  }

  const topModules = [...snapshot.nodes]
    .filter((n) => n.loc > 0)
    .sort((a, b) => b.loc - a.loc)
    .slice(0, 8);
  const xyLabels = topModules.map((m) => `"${m.label.slice(0, 14)}"`).join(', ') || '"api"';
  const xyValues = topModules.map((m) => m.loc).join(', ') || '0';

  const lenses: DiagramLens[] = [
    {
      id: 'lens-flowchart',
      kind: 'Flowchart',
      tier: '2',
      title: 'Module Dependency Flowchart',
      spec: buildFlowchartMermaid(snapshot.nodes, snapshot.edges)
    },
    {
      id: 'lens-class-mermaid',
      kind: 'Class Diagram',
      tier: '2',
      title: 'Mermaid OOP Class View',
      spec: classLines.join('\n')
    },
    {
      id: 'lens-erd-mermaid',
      kind: 'ERD',
      tier: '2',
      title: 'Prisma Entity Relationships',
      spec: erdLines.join('\n')
    },
    {
      id: 'lens-state-mermaid',
      kind: 'State Diagram',
      tier: '2',
      title: firstSm ? `${firstSm.entityName} Lifecycle` : 'State Lifecycle',
      spec: stateLines.join('\n')
    },
    {
      id: 'lens-xy-loc',
      kind: 'XY Chart',
      tier: '2',
      title: 'Module Size Hotspots (LOC)',
      spec: `xychart-beta\n  title "Top Modules by LOC"\n  x-axis [${xyLabels}]\n  y-axis "LOC" 0 --> ${Math.max(400, ...topModules.map((m) => m.loc))}\n  bar [${xyValues}]`
    }
  ];

  const firstSeq = snapshot.sequences[0];
  if (firstSeq) {
    const seqLines = ['sequenceDiagram', '  autonumber'];
    for (const p of firstSeq.participants) {
      seqLines.push(`  participant ${sanitizeId(p.id)} as ${p.label}`);
    }
    for (const hop of firstSeq.hops) {
      const arrow = hop.isAsync ? '-->>' : '->>';
      seqLines.push(
        `  ${sanitizeId(hop.fromId)}${arrow}${sanitizeId(hop.toId)}: ${hop.label}`
      );
    }
    lenses.push({
      id: 'lens-sequence-mermaid',
      kind: 'Sequence Diagram',
      tier: '2',
      title: `Sequence: ${firstSeq.entrypoint}`,
      spec: seqLines.join('\n')
    });
  }

  return lenses;
}

function sanitizeId(value: string): string {
  return value.replace(/[^a-zA-Z0-9_]/g, '_');
}

function buildFlowchartMermaid(nodes: ArchNode[], edges: ArchEdge[]): string {
  const topNodes = [...nodes]
    .sort((a, b) => (b.fanIn + b.fanOut + (b.loc === 0 ? 40 : 0)) - (a.fanIn + a.fanOut + (a.loc === 0 ? 40 : 0)))
    .slice(0, 16);
  const lines = ['flowchart LR'];
  for (const node of topNodes) {
    lines.push(`  ${sanitizeId(node.id)}["${node.label}"]`);
  }
  const visible = new Set(topNodes.map((n) => n.id));
  let edgeCount = 0;
  for (const edge of edges) {
    if (edgeCount >= 28 || !visible.has(edge.fromId) || !visible.has(edge.toId) || edge.fromId === edge.toId) continue;
    lines.push(`  ${sanitizeId(edge.fromId)} -->|${edge.protocol}| ${sanitizeId(edge.toId)}`);
    edgeCount++;
  }
  return lines.join('\n');
}

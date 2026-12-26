import path from 'node:path';
import { Project } from 'ts-morph';
import {
  CommitSnapshotSchema,
  type CommitSnapshot,
  type DesignDecision
} from '@specpulse/schema';
import { parsePrismaSchema } from './prisma-parser.js';
import { extractInfraSummary, buildDefaultLenses } from './infra-extractor.js';
import { extractOopEntities } from './oop-extractor.js';
import { extractExpressAndSocketFlows } from './flow-extractor.js';
import { evaluateFitnessRules } from './fitness.js';
import { buildRefactorSlices } from './slice-planner.js';
import { buildModuleGraph, collectSourceFiles, readContract, readGitMetadata } from './module-graph.js';

export interface AnalyzeOptions {
  commitSha?: string;
  parentSha?: string | null;
  branch?: string;
  githubUrl?: string;
  timestamp?: string;
  intent?: string;
  workingTree?: boolean;
  enrichWithAi?: boolean;
}

function buildDeterministicDecisions(
  snapshot: Pick<CommitSnapshot, 'classes' | 'refactorSlices'>
): DesignDecision[] {
  const decisions: DesignDecision[] = [];
  const patternsUsed = [...new Set(snapshot.classes.map((c) => c.patternTag).filter(Boolean))];
  if (patternsUsed.length > 0) {
    decisions.push({
      id: 'dec-patterns',
      problem: 'Multiple domain handlers and gateways risk tight coupling inside route handlers',
      solution: `Structured modules using ${patternsUsed.join(', ')} boundaries`,
      patternName: patternsUsed[0] ?? 'Modular Service',
      tradeoff: 'Slightly more files in exchange for isolated testing and clean replacement boundaries',
      failureAt10x: 'Without timeouts, backpressure, or batched DB lookups, pattern wrappers still bottleneck on serial I/O'
    });
  }

  const topSlice = snapshot.refactorSlices[0];
  if (topSlice) {
    decisions.push({
      id: 'dec-hotspot',
      problem: `${topSlice.title} concentrates coupling and fitness violations`,
      solution: topSlice.steps[0] ?? 'Split responsibilities into bounded service & repository slices',
      patternName: topSlice.expectedPattern ?? 'Layered Boundary',
      tradeoff: 'Requires refactoring callers incrementally one slice at a time',
      failureAt10x: 'Unbounded queries and serial awaits cause tail latency (p95/p99) spikes and pool exhaustion'
    });
  }

  return decisions;
}

export async function analyzeRepository(repoRoot: string, opts: AnalyzeOptions = {}): Promise<CommitSnapshot> {
  const absRoot = path.resolve(repoRoot);
  const filePaths = collectSourceFiles(absRoot);
  const project = new Project({
    compilerOptions: { allowJs: true, checkJs: false, target: 99 },
    skipAddingFilesFromTsConfig: true
  });
  for (const fp of filePaths) project.addSourceFileAtPath(fp);
  const sourceFiles = project.getSourceFiles();

  const prisma = parsePrismaSchema(absRoot);
  const infra = extractInfraSummary(absRoot);
  const meta = readGitMetadata(absRoot, opts);
  const contract = readContract(absRoot);

  const { nodes, edges, nodeByAbsPath } = buildModuleGraph(absRoot, sourceFiles, new Set(filePaths));
  const allNodes = [...nodes, ...infra.infraNodes];
  const oop = extractOopEntities(absRoot, sourceFiles);
  const flows = extractExpressAndSocketFlows(absRoot, sourceFiles, allNodes);

  let edgeSeq = edges.length + 1;
  const infraConnectors: Array<{ id: string; re: RegExp; proto: string; routeSkip: boolean }> = [
    { id: 'infra:postgres', re: /\bprisma\.\w+\.|\bthis\.prisma\b/i, proto: 'Prisma/SQL', routeSkip: true },
    { id: 'infra:redis', re: /\b(?:ioredis|redis|throttler-storage-redis|RedisService)\b/i, proto: 'Redis/Cache', routeSkip: false },
    { id: 'infra:queue', re: /@nestjs\/bull|bullmq|@InjectQueue\(/i, proto: 'Async Queue', routeSkip: false },
    { id: 'infra:payments', re: /\bstripe\b|StripeService/i, proto: 'Stripe/Pay', routeSkip: false }
  ];
  for (const conn of infraConnectors) {
    const targetNode = infra.infraNodes.find((n) => n.id === conn.id);
    if (!targetNode) continue;
    for (const sf of sourceFiles) {
      const fromNode = nodeByAbsPath.get(sf.getFilePath());
      if (fromNode && conn.re.test(sf.getText())) {
        targetNode.fanIn++;
        fromNode.fanOut++;
        edges.push({
          id: `edge:infra:${edgeSeq++}`,
          fromId: fromNode.id,
          toId: targetNode.id,
          protocol: conn.proto,
          isAsync: true,
          isCriticalPath: conn.id === 'infra:postgres' || conn.id === 'infra:payments',
          isCycle: false,
          isLayerViolation: conn.routeSkip && fromNode.kind === 'route'
        });
      }
    }
  }

  const allEdges = [...edges, ...flows.edges];
  const findings = evaluateFitnessRules({
    repoRoot: absRoot,
    sourceFiles,
    nodes: allNodes,
    edges: allEdges,
    dataModels: prisma.models,
    contract
  });

  for (const finding of findings) {
    const target = allNodes.find((n) => n.id === finding.nodeId || n.filePath === finding.filePath);
    if (!target) continue;
    if (finding.severity === 'FAIL') target.healthStatus = 'FAIL';
    else if (finding.severity === 'WARN' && target.healthStatus === 'PASS') target.healthStatus = 'WARN';
  }

  const totalLoc = nodes.reduce((sum, n) => sum + n.loc, 0);
  const maxFileLoc = nodes.reduce((max, n) => Math.max(max, n.loc), 0);
  const refactorSlices = buildRefactorSlices(allNodes, oop.classes, findings);
  const complexityScore = Math.round(
    totalLoc / 25 +
      findings.filter((f) => f.severity === 'FAIL').length * 10 +
      findings.filter((f) => f.severity === 'WARN').length * 4
  );

  const decisions = buildDeterministicDecisions({
    classes: oop.classes,
    refactorSlices
  });

  const partialSnapshot: Omit<CommitSnapshot, 'lenses'> = {
    schemaVersion: '1.0',
    commitSha: meta.commitSha,
    parentSha: meta.parentSha,
    branch: meta.branch,
    githubUrl: meta.githubUrl,
    timestamp: opts.timestamp || meta.timestamp || new Date().toISOString(),
    summary: {
      intent: meta.intent,
      moduleCount: nodes.length,
      totalLoc,
      maxFileLoc,
      hotspotCount: refactorSlices.length,
      complexityScore,
      complexityDelta: 0
    },
    nodes: allNodes,
    edges: allEdges,
    classes: oop.classes,
    classRelations: oop.relations,
    sequences: flows.sequences,
    states: prisma.stateMachines,
    dataModels: prisma.models,
    findings,
    refactorSlices,
    decisions,
    drills: []
  };

  return CommitSnapshotSchema.parse({
    ...partialSnapshot,
    lenses: buildDefaultLenses(partialSnapshot)
  });
}

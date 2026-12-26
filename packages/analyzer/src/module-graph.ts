import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { SourceFile } from 'ts-morph';
import {
  ContractProposalSchema,
  type ArchEdge,
  type ArchNode,
  type ContractProposal
} from '@specpulse/schema';
import type { AnalyzeOptions } from './analyze.js';

export function collectSourceFiles(repoRoot: string): string[] {
  const roots = ['src', 'app', 'server']
    .map((dir) => path.join(repoRoot, dir))
    .filter((p) => fs.existsSync(p));
  const scanDirs = roots.length > 0 ? roots : [repoRoot];
  const files: string[] = [];

  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (
        entry.name.startsWith('.') ||
        entry.name === 'node_modules' ||
        entry.name === 'dist' ||
        entry.name === 'tests' ||
        entry.name === 'test' ||
        entry.name === '__tests__' ||
        entry.name === '__checks__'
      ) {
        continue;
      }
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (
        /\.(ts|tsx|js|mjs|cjs)$/.test(entry.name) &&
        !/(\.test\.|\.spec\.|-spec\.|-test\.|\.d\.ts$)/i.test(entry.name)
      ) {
        files.push(full);
      }
    }
  };

  for (const d of scanDirs) walk(d);
  return files.sort();
}

export function readContract(repoRoot: string): ContractProposal | null {
  const contractFile = path.join(repoRoot, '.arch', 'contract.json');
  if (!fs.existsSync(contractFile)) return null;
  try {
    return ContractProposalSchema.parse(JSON.parse(fs.readFileSync(contractFile, 'utf8')));
  } catch {
    return null;
  }
}

export function readGitMetadata(repoRoot: string, opts: AnalyzeOptions) {
  const safeGit = (args: string[]) => {
    try {
      return execFileSync('git', args, {
        cwd: repoRoot,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore']
      }).trim();
    } catch {
      return '';
    }
  };

  const targetRef = opts.workingTree ? 'HEAD' : (opts.commitSha || 'HEAD');
  const commitSha = opts.workingTree
    ? 'working-tree'
    : opts.commitSha || safeGit(['rev-parse', 'HEAD']) || '0000000000000000000000000000000000000000';
  const parentSha = opts.parentSha !== undefined ? opts.parentSha : safeGit(['rev-parse', `${targetRef}^`]) || null;
  const branch = opts.branch || safeGit(['rev-parse', '--abbrev-ref', 'HEAD']) || 'main';
  const intent =
    opts.intent || (opts.workingTree ? 'Live working-tree analysis' : safeGit(['log', '-1', '--pretty=%s', targetRef])) || 'Architecture snapshot';
  const timestamp = !opts.workingTree ? safeGit(['show', '-s', '--format=%cI', targetRef]) : '';

  let githubUrl = opts.githubUrl;
  if (!githubUrl && commitSha !== 'working-tree') {
    const remoteLines = [safeGit(['remote', 'get-url', 'origin']), ...safeGit(['remote', '-v']).split(/\r?\n/)];
    for (const line of remoteLines) {
      const ghMatch = line.match(/github\.com[:/]([^/\s]+\/[^/\s]+?)(?:\.git)?(?:\s|$)/);
      if (ghMatch) {
        githubUrl = `https://github.com/${ghMatch[1]}/commit/${commitSha}`;
        break;
      }
    }
  }

  return { commitSha, parentSha, branch, intent, githubUrl, timestamp };
}

function classifyNodeKind(relPath: string): { kind: ArchNode['kind']; groupBox: string; iconSlug: string } {
  const lower = relPath.toLowerCase();
  if (/route/.test(lower)) return { kind: 'route', groupBox: 'API Ingress & Routes', iconSlug: 'express' };
  if (/middleware/.test(lower)) return { kind: 'gateway', groupBox: 'API Ingress & Routes', iconSlug: 'shield' };
  if (/socket/.test(lower)) return { kind: 'realtime', groupBox: 'Realtime Layer', iconSlug: 'socketdotio' };
  if (/controller/.test(lower)) return { kind: 'controller', groupBox: 'Controllers', iconSlug: 'nodedotjs' };
  if (/(repo|store|\.pg\.)/.test(lower)) return { kind: 'repository', groupBox: 'Data Access Layer', iconSlug: 'prisma' };
  if (/service|gateway|factory/.test(lower)) return { kind: 'service', groupBox: 'Domain Services', iconSlug: 'nodedotjs' };
  if (/prisma|database|db/.test(lower)) return { kind: 'db', groupBox: 'Data & Storage', iconSlug: 'postgresql' };
  return { kind: 'module', groupBox: 'Core Modules', iconSlug: 'typescript' };
}

function resolveImportTarget(sf: SourceFile, spec: string, fileSet: Set<string>, absRoot: string): string | null {
  let rawBase: string | null = null;
  if (spec.startsWith('.')) {
    rawBase = path.resolve(path.dirname(sf.getFilePath()), spec);
  } else if (spec.startsWith('@/') || spec.startsWith('~/')) {
    const sub = spec.slice(2);
    const srcCandidate = path.join(absRoot, 'src', sub);
    rawBase = fs.existsSync(path.join(absRoot, 'src')) ? srcCandidate : path.join(absRoot, sub);
  }
  if (!rawBase) return null;

  const base = rawBase.replace(/\.(js|ts|mjs)$/, '');
  for (const ext of ['.ts', '.tsx', '.js', '.mjs', '/index.ts', '/index.js']) {
    const candidate = `${base}${ext}`;
    if (fileSet.has(candidate)) return candidate;
  }
  return null;
}

export function buildModuleGraph(
  absRoot: string,
  sourceFiles: SourceFile[],
  fileSet: Set<string>
): { nodes: ArchNode[]; edges: ArchEdge[]; nodeByAbsPath: Map<string, ArchNode> } {
  const nodes: ArchNode[] = [];
  const edges: ArchEdge[] = [];
  const nodeByAbsPath = new Map<string, ArchNode>();

  for (const sf of sourceFiles) {
    const absPath = sf.getFilePath();
    const relPath = path.relative(absRoot, absPath).replace(/\\/g, '/');
    const metaKind = classifyNodeKind(relPath);
    const node: ArchNode = {
      id: `mod:${relPath}`,
      kind: metaKind.kind,
      iconSlug: metaKind.iconSlug,
      label: path.basename(relPath),
      groupBox: metaKind.groupBox,
      loc: sf.getEndLineNumber(),
      fanIn: 0,
      fanOut: 0,
      filePath: relPath,
      lineStart: 1,
      healthStatus: 'PASS'
    };
    nodes.push(node);
    nodeByAbsPath.set(absPath, node);
  }

  let edgeSeq = 1;
  for (const sf of sourceFiles) {
    const fromNode = nodeByAbsPath.get(sf.getFilePath());
    if (!fromNode) continue;

    for (const imp of sf.getImportDeclarations()) {
      const targetPath = resolveImportTarget(sf, imp.getModuleSpecifierValue(), fileSet, absRoot);
      if (!targetPath) continue;
      const toNode = nodeByAbsPath.get(targetPath);
      if (!toNode || toNode.id === fromNode.id) continue;

      fromNode.fanOut++;
      toNode.fanIn++;
      const isLayerViolation =
        (fromNode.kind === 'route' || fromNode.kind === 'controller') && toNode.kind === 'db';
      edges.push({
        id: `edge:imp:${edgeSeq++}`,
        fromId: fromNode.id,
        toId: toNode.id,
        protocol: 'import',
        isAsync: false,
        isCriticalPath: false,
        isCycle: false,
        isLayerViolation
      });
    }
  }

  return { nodes, edges, nodeByAbsPath };
}

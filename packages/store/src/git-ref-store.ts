import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { CommitSnapshotSchema, type CommitSnapshot } from '@specpulse/schema';

export const ARCH_REF = 'refs/arch/snapshots';

function runGit(repoRoot: string, args: string[], stdin?: string): string {
  return execFileSync('git', args, {
    cwd: repoRoot,
    input: stdin,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe']
  }).trim();
}

function tryGit(repoRoot: string, args: string[]): string | null {
  try {
    return runGit(repoRoot, args);
  } catch {
    return null;
  }
}

function readExistingTreeEntries(repoRoot: string): Map<string, string> {
  const entries = new Map<string, string>();
  const refExists = tryGit(repoRoot, ['rev-parse', '--verify', ARCH_REF]);
  if (!refExists) return entries;

  const lsTree = tryGit(repoRoot, ['ls-tree', ARCH_REF]);
  if (!lsTree) return entries;

  for (const line of lsTree.split(/\r?\n/)) {
    const match = line.match(/^\d+\s+blob\s+([0-9a-f]+)\t(.+)$/);
    if (match) entries.set(match[2], match[1]);
  }
  return entries;
}

export function saveSnapshotToOrphanRef(repoRoot: string, snapshot: CommitSnapshot): string {
  const absRoot = path.resolve(repoRoot);
  const validated = CommitSnapshotSchema.parse(snapshot);
  const json = JSON.stringify(validated, null, 2);
  const fileKey = `${validated.commitSha}.json`;

  const blobSha = runGit(absRoot, ['hash-object', '-w', '--stdin'], json);
  const entries = readExistingTreeEntries(absRoot);
  entries.set(fileKey, blobSha);

  const treeInput = [...entries.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, sha]) => `100644 blob ${sha}\t${name}`)
    .join('\n') + '\n';

  const treeSha = runGit(absRoot, ['mktree'], treeInput);
  const parentArchCommit = tryGit(absRoot, ['rev-parse', '--verify', ARCH_REF]);
  const commitArgs = ['commit-tree', treeSha, '-m', `specpulse: snapshot ${validated.commitSha}`];
  if (parentArchCommit) commitArgs.push('-p', parentArchCommit);

  const newArchCommit = runGit(absRoot, commitArgs);
  runGit(absRoot, ['update-ref', ARCH_REF, newArchCommit]);
  return newArchCommit;
}

export function loadSnapshotFromOrphanRef(repoRoot: string, commitSha: string): CommitSnapshot | null {
  const absRoot = path.resolve(repoRoot);
  const raw = tryGit(absRoot, ['show', `${ARCH_REF}:${commitSha}.json`]);
  if (!raw) return null;
  return CommitSnapshotSchema.parse(JSON.parse(raw));
}

export function listSnapshotsFromOrphanRef(repoRoot: string): string[] {
  const entries = readExistingTreeEntries(path.resolve(repoRoot));
  return [...entries.keys()]
    .filter((k) => k.endsWith('.json'))
    .map((k) => k.replace(/\.json$/, ''));
}

export function syncOrphanRefWithRemote(
  repoRoot: string,
  direction: 'push' | 'fetch' | 'both' = 'both',
  remote = 'origin'
): { fetched: boolean; pushed: boolean } {
  const absRoot = path.resolve(repoRoot);
  const hasRemote = Boolean(tryGit(absRoot, ['remote', 'get-url', remote]));
  if (!hasRemote) return { fetched: false, pushed: false };

  let fetched = false;
  let pushed = false;

  if (direction === 'fetch' || direction === 'both') {
    fetched = Boolean(tryGit(absRoot, ['fetch', remote, `${ARCH_REF}:${ARCH_REF}`]) !== null);
  }
  if (direction === 'push' || direction === 'both') {
    if (tryGit(absRoot, ['rev-parse', '--verify', ARCH_REF])) {
      pushed = Boolean(tryGit(absRoot, ['push', remote, `${ARCH_REF}:${ARCH_REF}`]) !== null);
    }
  }
  return { fetched, pushed };
}

export function ensureGitRepoInitialized(repoRoot: string): boolean {
  return fs.existsSync(path.join(repoRoot, '.git'));
}

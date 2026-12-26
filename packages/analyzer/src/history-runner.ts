import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { CommitSnapshot } from '@specpulse/schema';
import { analyzeRepository } from './analyze.js';

export interface GitCommitInfo {
  sha: string;
  shortSha: string;
  parentSha: string | null;
  message: string;
  timestamp: string;
  githubUrl?: string;
}

export interface GitHistoryListing {
  repoUrl?: string;
  branch: string;
  commits: GitCommitInfo[];
}

function gitOut(cwd: string, args: string[]): string {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

export function resolveGithubRepoUrl(repoRoot: string): string | undefined {
  const candidates = [gitOut(repoRoot, ['remote', 'get-url', 'origin']), ...gitOut(repoRoot, ['remote', '-v']).split(/\r?\n/)];
  for (const line of candidates) {
    const match = line.match(/github\.com[:/]([^/\s]+\/[^/\s]+?)(?:\.git)?(?:\s|$)/);
    if (match) return `https://github.com/${match[1]}`;
  }
  return undefined;
}

export function listGitHistory(repoRoot: string, limit = 15): GitHistoryListing {
  const absRoot = path.resolve(repoRoot);
  const branch = gitOut(absRoot, ['rev-parse', '--abbrev-ref', 'HEAD']) || 'main';
  const repoUrl = resolveGithubRepoUrl(absRoot);
  const raw = gitOut(absRoot, ['log', `-n`, String(limit), '--format=%H%x09%P%x09%cI%x09%s']);
  const commits: GitCommitInfo[] = [];

  for (const line of raw.split(/\r?\n/)) {
    if (!line) continue;
    const [sha, parents = '', timestamp = '', ...msgParts] = line.split('\t');
    if (!sha) continue;
    commits.push({
      sha,
      shortSha: sha.slice(0, 7),
      parentSha: parents.split(/\s+/)[0] || null,
      message: msgParts.join('\t') || 'Commit snapshot',
      timestamp: timestamp || new Date().toISOString(),
      githubUrl: repoUrl ? `${repoUrl}/commit/${sha}` : undefined
    });
  }

  return { repoUrl, branch, commits };
}

export async function analyzeCommitHistory(
  repoRoot: string,
  opts: { count?: number; shas?: string[]; existingShas?: Set<string> } = {}
): Promise<CommitSnapshot[]> {
  const absRoot = path.resolve(repoRoot);
  const topLevel = gitOut(absRoot, ['rev-parse', '--show-toplevel']);
  if (!topLevel) return [];

  const relSub = path.relative(topLevel, absRoot);
  const history = listGitHistory(absRoot, Math.max(opts.count ?? 5, 25));
  const wanted = opts.shas?.length
    ? history.commits.filter((c) => opts.shas!.includes(c.sha))
    : history.commits.slice(0, opts.count ?? 5);

  const targets = wanted.filter((c) => !opts.existingShas?.has(c.sha));
  if (targets.length === 0) return [];

  const wtRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'specpulse-wt-'));
  const results: CommitSnapshot[] = [];

  try {
    execFileSync('git', ['worktree', 'add', '--detach', wtRoot, targets[0].sha], { cwd: topLevel, stdio: 'ignore' });
    for (const c of targets) {
      execFileSync('git', ['checkout', '--detach', '--force', c.sha], { cwd: wtRoot, stdio: 'ignore' });
      const scanDir = relSub ? path.join(wtRoot, relSub) : wtRoot;
      const snap = await analyzeRepository(scanDir, {
        commitSha: c.sha,
        parentSha: c.parentSha,
        branch: history.branch,
        intent: c.message,
        timestamp: c.timestamp,
        githubUrl: c.githubUrl
      });
      results.push(snap);
    }
  } finally {
    try {
      execFileSync('git', ['worktree', 'remove', '--force', wtRoot], { cwd: topLevel, stdio: 'ignore' });
    } catch {
      fs.rmSync(wtRoot, { recursive: true, force: true });
    }
  }

  return results;
}

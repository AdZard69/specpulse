import type { CommitSnapshot } from '@specpulse/schema';

export interface GitCommitEntry {
  sha: string;
  shortSha: string;
  parentSha: string | null;
  message: string;
  timestamp: string;
  githubUrl?: string;
  analyzed: boolean;
}

export interface GitHistoryResponse {
  repoUrl?: string;
  branch: string;
  commits: GitCommitEntry[];
}

export function sortSnapshotsChronological(snaps: CommitSnapshot[]): CommitSnapshot[] {
  return [...snaps].sort((a, b) => {
    if (a.commitSha === 'working-tree') return 1;
    if (b.commitSha === 'working-tree') return -1;
    return a.timestamp.localeCompare(b.timestamp);
  });
}

export function githubCompareUrl(baseSnap: CommitSnapshot | null, headSnap: CommitSnapshot): string | null {
  if (!baseSnap || baseSnap.commitSha === headSnap.commitSha) return null;
  if (baseSnap.commitSha === 'working-tree' || headSnap.commitSha === 'working-tree') return null;
  const rawUrl = headSnap.githubUrl ?? baseSnap.githubUrl;
  const match = rawUrl?.match(/^(https:\/\/github\.com\/[^/]+\/[^/]+)\/commit\//);
  return match ? `${match[1]}/compare/${baseSnap.commitSha.slice(0, 7)}...${headSnap.commitSha.slice(0, 7)}` : null;
}

export async function fetchGitHistory(): Promise<GitHistoryResponse | null> {
  try {
    const res = await fetch('/api/commits');
    return res.ok ? ((await res.json()) as GitHistoryResponse) : null;
  } catch {
    return null;
  }
}

export async function triggerHistoryAnalyze(payload: { count?: number; shas?: string[] }): Promise<CommitSnapshot[] | null> {
  try {
    const res = await fetch('/api/analyze-history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { snapshots?: CommitSnapshot[] };
    return Array.isArray(data.snapshots) ? sortSnapshotsChronological(data.snapshots) : null;
  } catch {
    return null;
  }
}

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { CommitSnapshotSchema, type CommitSnapshot } from '@specpulse/schema';

export interface SnapshotIndexRow {
  commitSha: string;
  parentSha: string | null;
  branch: string;
  githubUrl: string | null;
  committedAt: string;
  intent: string;
  moduleCount: number;
  totalLoc: number;
  complexityScore: number;
  errorCount: number;
  warnCount: number;
}

export class SnapshotIndexStore {
  private db: DatabaseSync;

  constructor(repoRoot: string) {
    const absRoot = path.resolve(repoRoot);
    const gitDir = path.join(absRoot, '.git');
    const dbDir = fs.existsSync(gitDir) ? path.join(gitDir, 'specpulse') : path.join(absRoot, '.arch');
    fs.mkdirSync(dbDir, { recursive: true });
    this.db = new DatabaseSync(path.join(dbDir, 'index.db'));
    this.migrate();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS commit_snapshots (
        commit_sha TEXT PRIMARY KEY,
        parent_sha TEXT,
        branch TEXT NOT NULL,
        github_url TEXT,
        committed_at TEXT NOT NULL,
        intent TEXT NOT NULL,
        module_count INTEGER NOT NULL,
        total_loc INTEGER NOT NULL,
        complexity_score REAL NOT NULL,
        error_count INTEGER NOT NULL,
        warn_count INTEGER NOT NULL,
        payload_json TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_snapshots_time ON commit_snapshots (committed_at DESC);
    `);
  }

  save(snapshot: CommitSnapshot): void {
    const validated = CommitSnapshotSchema.parse(snapshot);
    const errorCount = validated.findings.filter((f) => f.severity === 'FAIL').length;
    const warnCount = validated.findings.filter((f) => f.severity === 'WARN').length;

    const stmt = this.db.prepare(`
      INSERT INTO commit_snapshots (
        commit_sha, parent_sha, branch, github_url, committed_at, intent,
        module_count, total_loc, complexity_score, error_count, warn_count, payload_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(commit_sha) DO UPDATE SET
        parent_sha = excluded.parent_sha,
        branch = excluded.branch,
        github_url = excluded.github_url,
        committed_at = excluded.committed_at,
        intent = excluded.intent,
        module_count = excluded.module_count,
        total_loc = excluded.total_loc,
        complexity_score = excluded.complexity_score,
        error_count = excluded.error_count,
        warn_count = excluded.warn_count,
        payload_json = excluded.payload_json
    `);

    stmt.run(
      validated.commitSha,
      validated.parentSha,
      validated.branch,
      validated.githubUrl ?? null,
      validated.timestamp,
      validated.summary.intent,
      validated.summary.moduleCount,
      validated.summary.totalLoc,
      validated.summary.complexityScore,
      errorCount,
      warnCount,
      JSON.stringify(validated)
    );
  }

  listSummaries(limit = 50): SnapshotIndexRow[] {
    const rows = this.db
      .prepare(
        `SELECT commit_sha, parent_sha, branch, github_url, committed_at, intent,
                module_count, total_loc, complexity_score, error_count, warn_count
         FROM commit_snapshots
         ORDER BY CASE WHEN commit_sha = 'working-tree' THEN 0 ELSE 1 END, committed_at DESC
         LIMIT ?`
      )
      .all(limit) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      commitSha: String(r.commit_sha),
      parentSha: r.parent_sha ? String(r.parent_sha) : null,
      branch: String(r.branch),
      githubUrl: r.github_url ? String(r.github_url) : null,
      committedAt: String(r.committed_at),
      intent: String(r.intent),
      moduleCount: Number(r.module_count),
      totalLoc: Number(r.total_loc),
      complexityScore: Number(r.complexity_score),
      errorCount: Number(r.error_count),
      warnCount: Number(r.warn_count)
    }));
  }

  listSnapshots(limit = 50): CommitSnapshot[] {
    const rows = this.db
      .prepare(
        `SELECT payload_json FROM commit_snapshots
         ORDER BY CASE WHEN commit_sha = 'working-tree' THEN 0 ELSE 1 END, committed_at DESC
         LIMIT ?`
      )
      .all(limit) as Array<{ payload_json: string }>;

    return rows.map((r) => CommitSnapshotSchema.parse(JSON.parse(r.payload_json)));
  }

  get(commitSha: string): CommitSnapshot | null {
    const row = this.db
      .prepare(`SELECT payload_json FROM commit_snapshots WHERE commit_sha = ?`)
      .get(commitSha) as { payload_json: string } | undefined;
    return row ? CommitSnapshotSchema.parse(JSON.parse(row.payload_json)) : null;
  }

  close(): void {
    this.db.close();
  }
}

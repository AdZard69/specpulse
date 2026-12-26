import type { CommitSnapshot } from '@specpulse/schema';
import {
  ARCH_REF,
  ensureGitRepoInitialized,
  listSnapshotsFromOrphanRef,
  loadSnapshotFromOrphanRef,
  saveSnapshotToOrphanRef,
  syncOrphanRefWithRemote
} from './git-ref-store.js';
import { SnapshotIndexStore, type SnapshotIndexRow } from './sqlite-index.js';

export function persistSnapshot(repoRoot: string, snapshot: CommitSnapshot): { archCommit: string | null } {
  const index = new SnapshotIndexStore(repoRoot);
  try {
    index.save(snapshot);
  } finally {
    index.close();
  }

  if (snapshot.commitSha !== 'working-tree' && ensureGitRepoInitialized(repoRoot)) {
    const archCommit = saveSnapshotToOrphanRef(repoRoot, snapshot);
    return { archCommit };
  }
  return { archCommit: null };
}

export function hydrateIndexFromGitRef(repoRoot: string): number {
  if (!ensureGitRepoInitialized(repoRoot)) return 0;
  const shas = listSnapshotsFromOrphanRef(repoRoot);
  const index = new SnapshotIndexStore(repoRoot);
  let loaded = 0;
  try {
    for (const sha of shas) {
      if (index.get(sha)) continue;
      const snap = loadSnapshotFromOrphanRef(repoRoot, sha);
      if (snap) {
        index.save(snap);
        loaded++;
      }
    }
  } finally {
    index.close();
  }
  return loaded;
}

export {
  ARCH_REF,
  SnapshotIndexStore,
  type SnapshotIndexRow,
  loadSnapshotFromOrphanRef,
  listSnapshotsFromOrphanRef,
  saveSnapshotToOrphanRef,
  syncOrphanRefWithRemote
};

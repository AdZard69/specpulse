import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CommitSnapshotSchema } from '@specpulse/schema';
import {
  hydrateIndexFromGitRef,
  listSnapshotsFromOrphanRef,
  loadSnapshotFromOrphanRef,
  persistSnapshot,
  SnapshotIndexStore
} from '../index.js';

test('store persists CommitSnapshot into orphan Git ref and SQLite without polluting working branch', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'specpulse-store-'));
  try {
    execFileSync('git', ['init'], { cwd: tmpDir });
    execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: tmpDir });
    execFileSync('git', ['config', 'user.name', 'Tester'], { cwd: tmpDir });
    fs.writeFileSync(path.join(tmpDir, 'index.js'), 'export const x = 1;\n');
    execFileSync('git', ['add', '.'], { cwd: tmpDir });
    execFileSync('git', ['commit', '-m', 'init'], { cwd: tmpDir });
    const headSha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: tmpDir, encoding: 'utf8' }).trim();

    const snap = CommitSnapshotSchema.parse({
      schemaVersion: '1.0',
      commitSha: headSha,
      parentSha: null,
      branch: 'main',
      timestamp: '2026-12-26T12:00:00Z',
      summary: {
        intent: 'init',
        moduleCount: 1,
        totalLoc: 1,
        maxFileLoc: 1,
        hotspotCount: 0,
        complexityScore: 1,
        complexityDelta: 0
      },
      nodes: [],
      edges: [],
      classes: [],
      classRelations: [],
      sequences: [],
      states: [],
      dataModels: [],
      findings: [],
      refactorSlices: [],
      decisions: [],
      drills: [],
      lenses: []
    });

    const res = persistSnapshot(tmpDir, snap);
    assert.ok(res.archCommit);

    // Ensure working tree & HEAD branch history remain clean
    const status = execFileSync('git', ['status', '--short'], { cwd: tmpDir, encoding: 'utf8' }).trim();
    assert.equal(status, '');

    const list = listSnapshotsFromOrphanRef(tmpDir);
    assert.deepEqual(list, [headSha]);
    assert.equal(loadSnapshotFromOrphanRef(tmpDir, headSha)?.commitSha, headSha);

    const store = new SnapshotIndexStore(tmpDir);
    assert.equal(store.listSummaries().length, 1);
    store.close();

    assert.equal(hydrateIndexFromGitRef(tmpDir), 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

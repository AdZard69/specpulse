import test from 'node:test';
import assert from 'node:assert/strict';
import { CommitSnapshotSchema, diffSnapshots, type CommitSnapshot } from '../index.js';

function makeSnapshot(overrides: Partial<CommitSnapshot> = {}): CommitSnapshot {
  return CommitSnapshotSchema.parse({
    schemaVersion: '1.0',
    commitSha: '1111111111111111111111111111111111111111',
    parentSha: null,
    branch: 'main',
    timestamp: '2026-12-26T10:00:00Z',
    summary: {
      intent: 'Initial modular API',
      moduleCount: 2,
      totalLoc: 180,
      maxFileLoc: 120,
      hotspotCount: 1,
      complexityScore: 25,
      complexityDelta: 0
    },
    nodes: [
      {
        id: 'svc:order',
        kind: 'service',
        iconSlug: 'nodedotjs',
        label: 'OrderService',
        groupBox: 'Backend',
        loc: 120,
        fanIn: 1,
        fanOut: 1,
        healthStatus: 'WARN'
      }
    ],
    edges: [],
    classes: [
      {
        id: 'cls:OrderService',
        stereotype: 'class',
        name: 'OrderService',
        moduleGroup: 'orders',
        filePath: 'src/orders/order.service.ts',
        lineStart: 1,
        loc: 120
      }
    ],
    classRelations: [],
    sequences: [],
    states: [],
    dataModels: [],
    findings: [
      {
        id: 'f1',
        ruleId: 'SP-01',
        severity: 'FAIL',
        nodeId: 'svc:order',
        filePath: 'src/orders/order.service.ts',
        lineNumber: 22,
        message: 'findMany without take limit',
        fixHint: 'Pass explicit take/cursor pagination'
      }
    ],
    refactorSlices: [],
    decisions: [],
    drills: [],
    lenses: [],
    ...overrides
  });
}

test('CommitSnapshotSchema validates and diffSnapshots tracks resolved bloat', () => {
  const prev = makeSnapshot();
  const next = makeSnapshot({
    commitSha: '2222222222222222222222222222222222222222',
    parentSha: prev.commitSha,
    summary: {
      ...prev.summary,
      hotspotCount: 0,
      complexityScore: 10,
      complexityDelta: -15
    },
    nodes: [
      {
        ...prev.nodes[0],
        healthStatus: 'PASS'
      },
      {
        id: 'db:pg',
        kind: 'db',
        iconSlug: 'postgresql',
        label: 'PostgreSQL',
        groupBox: 'Data',
        loc: 0,
        fanIn: 1,
        fanOut: 0,
        healthStatus: 'PASS'
      }
    ],
    findings: []
  });

  const diff = diffSnapshots(prev, next);
  assert.equal(diff.nodes['svc:order'], 'modified');
  assert.equal(diff.nodes['db:pg'], 'added');
  assert.equal(diff.classes['cls:OrderService'], 'unchanged');
  assert.equal(diff.complexityDelta, -15);
  assert.equal(diff.resolvedFindings.length, 1);
  assert.equal(diff.newFindings.length, 0);
});

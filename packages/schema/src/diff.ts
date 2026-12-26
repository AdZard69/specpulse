import type { CommitSnapshot, FitnessFinding } from './snapshot.js';

export type DiffStatus = 'added' | 'modified' | 'removed' | 'unchanged';

export interface SnapshotDiff {
  fromSha: string | null;
  toSha: string;
  nodes: Record<string, DiffStatus>;
  edges: Record<string, DiffStatus>;
  classes: Record<string, DiffStatus>;
  complexityDelta: number;
  resolvedFindings: FitnessFinding[];
  newFindings: FitnessFinding[];
}

function fingerprintItem(item: Record<string, unknown>): string {
  return JSON.stringify(item);
}

function diffCollection<T extends { id: string }>(
  prevItems: T[],
  nextItems: T[]
): Record<string, DiffStatus> {
  const prevMap = new Map(prevItems.map((item) => [item.id, fingerprintItem(item)]));
  const nextMap = new Map(nextItems.map((item) => [item.id, fingerprintItem(item)]));
  const result: Record<string, DiffStatus> = {};

  for (const [id, fp] of nextMap) {
    const prevFp = prevMap.get(id);
    if (!prevFp) {
      result[id] = 'added';
    } else if (prevFp !== fp) {
      result[id] = 'modified';
    } else {
      result[id] = 'unchanged';
    }
  }

  for (const id of prevMap.keys()) {
    if (!nextMap.has(id)) {
      result[id] = 'removed';
    }
  }

  return result;
}

function findingKey(f: FitnessFinding): string {
  return `${f.ruleId}:${f.filePath}:${f.message}`;
}

export function diffSnapshots(prev: CommitSnapshot | null, next: CommitSnapshot): SnapshotDiff {
  if (!prev) {
    return {
      fromSha: null,
      toSha: next.commitSha,
      nodes: Object.fromEntries(next.nodes.map((n) => [n.id, 'added'])),
      edges: Object.fromEntries(next.edges.map((e) => [e.id, 'added'])),
      classes: Object.fromEntries(next.classes.map((c) => [c.id, 'added'])),
      complexityDelta: next.summary.complexityDelta,
      resolvedFindings: [],
      newFindings: next.findings
    };
  }

  const prevKeys = new Set(prev.findings.map(findingKey));
  const nextKeys = new Set(next.findings.map(findingKey));

  return {
    fromSha: prev.commitSha,
    toSha: next.commitSha,
    nodes: diffCollection(prev.nodes, next.nodes),
    edges: diffCollection(prev.edges, next.edges),
    classes: diffCollection(prev.classes, next.classes),
    complexityDelta: next.summary.complexityScore - prev.summary.complexityScore,
    resolvedFindings: prev.findings.filter((f) => !nextKeys.has(findingKey(f))),
    newFindings: next.findings.filter((f) => !prevKeys.has(findingKey(f)))
  };
}

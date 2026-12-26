import ELK from 'elkjs/lib/elk.bundled.js';
import type { DiffStatus } from '@specpulse/schema';

const elk = new ELK();

export interface LayoutNodeInput {
  id: string;
  width: number;
  height: number;
}

export interface LayoutEdgeInput {
  id: string;
  sources: [string];
  targets: [string];
}

export async function runElkLayout(
  nodes: LayoutNodeInput[],
  edges: LayoutEdgeInput[],
  direction: 'RIGHT' | 'DOWN' = 'RIGHT'
): Promise<Map<string, { x: number; y: number }>> {
  const validIds = new Set(nodes.map((n) => n.id));
  const safeEdges = edges.filter(
    (e) => validIds.has(e.sources[0]) && validIds.has(e.targets[0]) && e.sources[0] !== e.targets[0]
  );

  const graph = await elk.layout({
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': direction,
      'elk.aspectRatio': '1.7',
      'elk.separateConnectedComponents': 'true',
      'elk.spacing.nodeNode': '42',
      'elk.spacing.componentComponent': '56',
      'elk.layered.spacing.nodeNodeBetweenLayers': '68'
    },
    children: nodes.map((n) => ({ id: n.id, width: n.width, height: n.height })),
    edges: safeEdges
  });

  const positions = new Map<string, { x: number; y: number }>();
  for (const child of graph.children ?? []) {
    positions.set(child.id, { x: child.x ?? 0, y: child.y ?? 0 });
  }
  return positions;
}

export function diffColor(status: DiffStatus | undefined): string | null {
  if (status === 'added') return 'var(--green)';
  if (status === 'modified') return 'var(--amber)';
  if (status === 'removed') return 'var(--red)';
  return null;
}

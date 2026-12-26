import type { ArchEdge, ArchNode } from '@specpulse/schema';

function domainClusterKey(node: ArchNode): string {
  if (!node.filePath) return node.id;
  const modMatch = node.filePath.match(/modules\/([^/]+)/);
  if (modMatch) return `cluster:${modMatch[1]}`;
  if (/middlewares|config|utils|database/.test(node.filePath)) {
    return `cluster:${node.filePath.split('/')[1] ?? 'core'}`;
  }
  return 'cluster:app-entry';
}

export function aggregateForCleanHld(nodes: ArchNode[], edges: ArchEdge[]): { nodes: ArchNode[]; edges: ArchEdge[] } {
  if (nodes.length <= 24) return { nodes, edges };
  const clusterMap = new Map<string, ArchNode>();
  const oldToCluster = new Map<string, string>();

  for (const n of nodes) {
    const key = domainClusterKey(n);
    oldToCluster.set(n.id, key);
    if (!n.filePath) {
      clusterMap.set(key, n);
      continue;
    }
    const existing = clusterMap.get(key);
    const label = key.replace('cluster:', '');
    if (!existing) {
      clusterMap.set(key, {
        ...n,
        id: key,
        label: `${label} module`,
        kind: n.kind === 'route' || n.kind === 'controller' ? 'service' : n.kind,
        groupBox: label === 'middlewares' || label === 'app-entry' ? 'API Ingress & Core' : 'Domain Modules'
      });
    } else {
      existing.loc += n.loc;
      existing.fanIn += n.fanIn;
      existing.fanOut += n.fanOut;
      if (n.healthStatus === 'FAIL') existing.healthStatus = 'FAIL';
      else if (n.healthStatus === 'WARN' && existing.healthStatus === 'PASS') existing.healthStatus = 'WARN';
    }
  }

  const edgeMap = new Map<string, ArchEdge>();
  for (const e of edges) {
    const from = oldToCluster.get(e.fromId) ?? e.fromId;
    const to = oldToCluster.get(e.toId) ?? e.toId;
    if (from === to) continue;
    const pairKey = `${from}->${to}`;
    const prev = edgeMap.get(pairKey);
    if (!prev) edgeMap.set(pairKey, { ...e, id: `agg:${pairKey}`, fromId: from, toId: to });
    else {
      prev.isCycle ||= e.isCycle;
      prev.isLayerViolation ||= e.isLayerViolation;
      prev.isCriticalPath ||= e.isCriticalPath;
    }
  }

  return { nodes: [...clusterMap.values()], edges: [...edgeMap.values()] };
}

import type { ArchEdge, ArchNode } from '@specpulse/schema';

function domainClusterKey(node: ArchNode): string {
  if (!node.filePath) return node.id;
  const normalized = node.filePath.replace(/\\/g, '/');
  const modMatch = normalized.match(/(?:modules|platform)\/([^/]+)/);
  if (modMatch) return `cluster:${modMatch[1]}`;
  const srcSub = normalized.match(/src\/([^/]+)\//);
  if (srcSub) return `cluster:${srcSub[1]}`;
  return 'cluster:app-entry';
}

export function aggregateForCleanHld(nodes: ArchNode[], edges: ArchEdge[]): { nodes: ArchNode[]; edges: ArchEdge[] } {
  if (nodes.length <= 24) return { nodes, edges };

  const rawMap = new Map<string, ArchNode>();
  const oldToRaw = new Map<string, string>();

  for (const n of nodes) {
    const key = domainClusterKey(n);
    oldToRaw.set(n.id, key);
    if (!n.filePath) {
      rawMap.set(key, { ...n });
      continue;
    }
    const existing = rawMap.get(key);
    const label = key.replace('cluster:', '');
    if (!existing) {
      rawMap.set(key, {
        ...n,
        id: key,
        label: `${label} module`,
        kind: n.kind === 'route' || n.kind === 'controller' ? 'service' : n.kind,
        groupBox: /^(middlewares|guards|filters|app-entry)$/.test(label) ? 'API Ingress & Core' : 'Domain Modules'
      });
    } else {
      existing.loc += n.loc;
      existing.fanIn += n.fanIn;
      existing.fanOut += n.fanOut;
      if (n.healthStatus === 'FAIL') existing.healthStatus = 'FAIL';
      else if (n.healthStatus === 'WARN' && existing.healthStatus === 'PASS') existing.healthStatus = 'WARN';
    }
  }

  // Fold tiny domain clusters when codebase has > 18 subsystems so HLD stays scannable
  const infra = [...rawMap.values()].filter((n) => !n.filePath);
  const domains = [...rawMap.values()]
    .filter((n) => Boolean(n.filePath))
    .sort((a, b) => (b.loc + b.fanIn * 40 + b.fanOut * 40) - (a.loc + a.fanIn * 40 + a.fanOut * 40));

  const keptDomains = domains.slice(0, 18);
  const keptIds = new Set(keptDomains.map((d) => d.id));
  const remap = new Map<string, string>();
  for (const [origId, clusterKey] of oldToRaw.entries()) {
    const targetNode = rawMap.get(clusterKey);
    if (!targetNode?.filePath || keptIds.has(clusterKey)) remap.set(origId, clusterKey);
    else remap.set(origId, 'cluster:other-domains');
  }

  if (domains.length > 18) {
    const tail = domains.slice(18);
    const merged: ArchNode = {
      id: 'cluster:other-domains',
      kind: 'module',
      iconSlug: 'typescript',
      label: `${tail.length} smaller domains`,
      groupBox: 'Domain Modules',
      loc: tail.reduce((s, n) => s + n.loc, 0),
      fanIn: tail.reduce((s, n) => s + n.fanIn, 0),
      fanOut: tail.reduce((s, n) => s + n.fanOut, 0),
      filePath: 'src/modules',
      lineStart: 1,
      healthStatus: tail.some((n) => n.healthStatus === 'FAIL') ? 'FAIL' : tail.some((n) => n.healthStatus === 'WARN') ? 'WARN' : 'PASS'
    };
    keptDomains.push(merged);
  }

  const edgeMap = new Map<string, ArchEdge>();
  for (const e of edges) {
    const from = remap.get(e.fromId) ?? e.fromId;
    const to = remap.get(e.toId) ?? e.toId;
    if (from === to) continue;
    const pairKey = `${from}->${to}`;
    const prev = edgeMap.get(pairKey);
    if (!prev) edgeMap.set(pairKey, { ...e, id: `agg:${pairKey}`, fromId: from, toId: to });
    else {
      prev.isCycle ||= e.isCycle;
      prev.isLayerViolation ||= e.isLayerViolation;
      prev.isCriticalPath ||= e.isCriticalPath;
      if (e.protocol !== 'import') prev.protocol = e.protocol;
    }
  }

  return { nodes: [...keptDomains, ...infra], edges: [...edgeMap.values()] };
}

export function layoutTieredSubsystems(nodes: ArchNode[]): Map<string, { x: number; y: number }> {
  const pos = new Map<string, { x: number; y: number }>();
  const ingress = nodes.filter((n) => Boolean(n.filePath) && n.groupBox === 'API Ingress & Core');
  const domains = nodes.filter((n) => Boolean(n.filePath) && n.groupBox !== 'API Ingress & Core');
  const infra = nodes.filter((n) => !n.filePath);

  const rowH = 128;
  const domCols = domains.length > 10 ? 3 : 2;
  const domRows = Math.ceil(domains.length / domCols);
  const totalH = Math.max(domRows, ingress.length, infra.length) * rowH;

  ingress.forEach((n, i) => {
    const startY = (totalH - ingress.length * rowH) / 2;
    pos.set(n.id, { x: 0, y: Math.max(0, startY) + i * rowH });
  });

  const domStartX = ingress.length > 0 ? 320 : 0;
  domains.forEach((n, i) => {
    const col = i % domCols;
    const row = Math.floor(i / domCols);
    pos.set(n.id, { x: domStartX + col * 290, y: row * rowH });
  });

  const infraX = domStartX + domCols * 290 + 90;
  const infraGap = 155;
  const infraStartY = Math.max(0, (domRows * rowH - infra.length * infraGap) / 2);
  infra.forEach((n, i) => {
    pos.set(n.id, { x: infraX, y: infraStartY + i * infraGap });
  });

  return pos;
}

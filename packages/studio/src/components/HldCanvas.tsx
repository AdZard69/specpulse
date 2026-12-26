import React, { useEffect, useMemo, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Edge,
  type Node,
  type NodeProps
} from '@xyflow/react';
import type { ArchEdge, ArchNode, CommitSnapshot, DiffStatus, SnapshotDiff } from '@specpulse/schema';
import { TechIcon } from '../icons/TechIcon.js';
import { diffColor, runElkLayout } from '../utils/elkLayout.js';
import { isLightTheme, type GridStyle, type StudioTheme } from '../themes/themeRegistry.js';

interface HldNodeData extends Record<string, unknown> {
  archNode: ArchNode;
  mode: 'hld' | 'coupling';
  diffStatus?: DiffStatus;
  onSelect: (node: ArchNode) => void;
}

const HldNodeCard: React.FC<NodeProps> = ({ data }) => {
  const { archNode, mode, diffStatus, onSelect } = data as HldNodeData;
  const ring = diffColor(diffStatus);
  const healthColor =
    archNode.healthStatus === 'FAIL'
      ? 'var(--red)'
      : archNode.healthStatus === 'WARN'
        ? 'var(--amber)'
        : 'var(--green)';

  return (
    <div
      onClick={() => onSelect(archNode)}
      style={{
        width: 220,
        background: 'var(--panel)',
        color: 'var(--text)',
        border: `2px dashed ${ring ?? (archNode.healthStatus === 'FAIL' ? 'var(--red)' : 'var(--border-dashed)')}`,
        borderRadius: 'var(--node-radius)',
        padding: '10px 12px',
        boxShadow: 'var(--shadow)',
        cursor: 'pointer'
      }}
    >
      <Handle type="target" position={Position.Left} style={{ background: 'var(--accent)' }} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <TechIcon slug={archNode.iconSlug} size={22} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {archNode.label}
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--muted)' }}>{archNode.groupBox}</div>
          </div>
        </div>
        <span style={{ width: 9, height: 9, borderRadius: 99, background: healthColor, flexShrink: 0 }} />
      </div>

      <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: 10.5 }}>
        {mode === 'coupling' || archNode.loc > 0 ? (
          <span className={`pill ${archNode.loc > 300 ? 'pill-fail' : 'pill-accent'}`}>{archNode.loc} LOC</span>
        ) : null}
        {mode === 'coupling' ? (
          <>
            <span className="pill">in: {archNode.fanIn}</span>
            <span className="pill">out: {archNode.fanOut}</span>
          </>
        ) : (
          <span className="pill">{archNode.kind}</span>
        )}
        {diffStatus && diffStatus !== 'unchanged' ? (
          <span className="pill" style={{ color: ring ?? undefined, borderColor: ring ?? undefined }}>
            {diffStatus}
          </span>
        ) : null}
      </div>
      <Handle type="source" position={Position.Right} style={{ background: 'var(--accent)' }} />
    </div>
  );
};

const nodeTypes = { hldCard: HldNodeCard };

function domainClusterKey(node: ArchNode): string {
  if (!node.filePath) return node.id;
  const modMatch = node.filePath.match(/modules\/([^/]+)/);
  if (modMatch) return `cluster:${modMatch[1]}`;
  if (/middlewares|config|utils|database/.test(node.filePath)) {
    return `cluster:${node.filePath.split('/')[1] ?? 'core'}`;
  }
  return 'cluster:app-entry';
}

function aggregateForCleanHld(nodes: ArchNode[], edges: ArchEdge[]): { nodes: ArchNode[]; edges: ArchEdge[] } {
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

export const HldCanvas: React.FC<{
  snapshot: CommitSnapshot;
  diff: SnapshotDiff | null;
  mode: 'hld' | 'coupling';
  gridStyle: GridStyle;
  animateEdges: boolean;
  theme: StudioTheme;
  onSelectNode: (node: ArchNode) => void;
}> = ({ snapshot, diff, mode, gridStyle, animateEdges, theme, onSelectNode }) => {
  const [expandAllHld, setExpandAllHld] = useState(false);
  const [showMiniMap, setShowMiniMap] = useState(true);
  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState<Node>([]);
  const [flowEdges, setFlowEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const subsystemGraph = useMemo(
    () => aggregateForCleanHld(snapshot.nodes, snapshot.edges),
    [snapshot]
  );

  const { visibleNodes, visibleEdges } = useMemo(() => {
    if (mode === 'hld' && !expandAllHld) {
      return { visibleNodes: subsystemGraph.nodes, visibleEdges: subsystemGraph.edges };
    }
    const baseNodes =
      mode === 'hld' ? snapshot.nodes : snapshot.nodes.filter((n) => n.loc > 0 || n.fanIn > 0 || n.fanOut > 0);
    const ids = new Set(baseNodes.map((n) => n.id));
    return {
      visibleNodes: baseNodes,
      visibleEdges: snapshot.edges.filter((e) => ids.has(e.fromId) && ids.has(e.toId) && e.fromId !== e.toId)
    };
  }, [snapshot, subsystemGraph, mode, expandAllHld]);

  useEffect(() => {
    let active = true;
    runElkLayout(
      visibleNodes.map((n) => ({ id: n.id, width: 230, height: 92 })),
      visibleEdges.map((e) => ({ id: e.id, sources: [e.fromId], targets: [e.toId] })),
      'RIGHT'
    ).then((positions) => {
      if (!active) return;

      setFlowNodes(
        visibleNodes.map((n, idx) => ({
          id: n.id,
          type: 'hldCard',
          initialWidth: 220,
          initialHeight: 88,
          position: positions.get(n.id) ?? { x: (idx % 4) * 260, y: Math.floor(idx / 4) * 130 },
          data: { archNode: n, mode, diffStatus: diff?.nodes[n.id], onSelect: onSelectNode } satisfies HldNodeData
        }))
      );

      const hideGenericLabels = visibleEdges.length > 35;
      setFlowEdges(
        visibleEdges.map((e) => {
          const stroke =
            e.isCycle || e.isLayerViolation ? 'var(--red)' : e.isCriticalPath ? 'var(--accent)' : 'var(--muted)';
          const prefix = e.stepNumber ? `${e.stepNumber}. ` : '';
          const guard = e.authGuard ? ` [${e.authGuard}]` : '';
          const flag = e.isCycle ? ' (CYCLE!)' : e.isLayerViolation ? ' (LAYER SKIP)' : '';
          const showLabel = !hideGenericLabels || e.protocol !== 'import' || e.isCycle || e.isLayerViolation;

          return {
            id: e.id,
            source: e.fromId,
            target: e.toId,
            animated: animateEdges && (e.isAsync || e.isCycle),
            label: showLabel ? `${prefix}${e.protocol}${guard}${flag}` : undefined,
            labelStyle: { fill: theme.tokens.text, fontSize: 10.5, fontWeight: 600 },
            labelBgStyle: { fill: theme.tokens.panel, fillOpacity: 0.94 },
            style: {
              stroke,
              strokeWidth: e.isCycle || e.isLayerViolation ? 2.4 : 1.5,
              strokeDasharray: e.isAsync ? '5 4' : undefined
            },
            markerEnd: { type: MarkerType.ArrowClosed, color: stroke }
          };
        })
      );
    });

    return () => {
      active = false;
    };
  }, [visibleNodes, visibleEdges, mode, diff, animateEdges, theme, onSelectNode, setFlowNodes, setFlowEdges]);

  const bgVariant =
    gridStyle === 'lines'
      ? BackgroundVariant.Lines
      : gridStyle === 'cross'
        ? BackgroundVariant.Cross
        : BackgroundVariant.Dots;

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <div style={{ position: 'absolute', top: 12, left: 12, zIndex: 10, display: 'flex', gap: 8 }}>
        {mode === 'hld' && snapshot.nodes.length > 24 ? (
          <>
            <button className={`btn ${!expandAllHld ? 'active' : ''}`} onClick={() => setExpandAllHld(false)}>
              Subsystem HLD ({subsystemGraph.nodes.length})
            </button>
            <button className={`btn ${expandAllHld ? 'active' : ''}`} onClick={() => setExpandAllHld(true)}>
              All Files ({snapshot.nodes.length})
            </button>
          </>
        ) : null}
        <button className={`btn ${showMiniMap ? 'active' : ''}`} onClick={() => setShowMiniMap((v) => !v)}>
          {showMiniMap ? 'Hide Map' : 'Show Map'}
        </button>
      </div>
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        colorMode={isLightTheme(theme) ? 'light' : 'dark'}
        style={{ background: theme.tokens.bg }}
        fitView
      >
        {gridStyle !== 'none' ? <Background variant={bgVariant} color="var(--bg-grid)" gap={20} /> : null}
        <Controls />
        {showMiniMap ? (
          <MiniMap
            pannable
            zoomable
            bgColor="var(--panel-2)"
            maskColor={`${theme.tokens.accent}22`}
            maskStrokeColor={theme.tokens.accent}
            maskStrokeWidth={2}
            nodeStrokeColor={theme.tokens.text}
            nodeStrokeWidth={2}
            nodeColor={(n) => {
              const d = n.data as HldNodeData | undefined;
              if (d?.archNode.healthStatus === 'FAIL') return theme.tokens.red;
              if (d?.archNode.healthStatus === 'WARN') return theme.tokens.amber;
              return theme.tokens.accent;
            }}
          />
        ) : null}
      </ReactFlow>
    </div>
  );
};

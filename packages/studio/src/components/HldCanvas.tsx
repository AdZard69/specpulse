import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Background, BackgroundVariant, Controls, Handle, MarkerType, MiniMap, Position,
  ReactFlow, useEdgesState, useNodesState, type Edge, type Node, type NodeProps, type ReactFlowInstance
} from '@xyflow/react';
import type { ArchNode, CommitSnapshot, DiffStatus, SnapshotDiff } from '@specpulse/schema';
import { TechIcon } from '../icons/TechIcon.js';
import { diffColor, runElkLayout } from '../utils/elkLayout.js';
import { aggregateForCleanHld, layoutTieredSubsystems } from '../utils/graphCluster.js';
import { isLightTheme, type GridStyle, type StudioTheme } from '../themes/themeRegistry.js';

interface HldNodeData extends Record<string, unknown> {
  archNode: ArchNode;
  mode: 'hld' | 'coupling';
  diffStatus?: DiffStatus;
  dimmed: boolean;
  onSelect: (node: ArchNode) => void;
}

const HldNodeCard: React.FC<NodeProps> = ({ data }) => {
  const { archNode, mode, diffStatus, dimmed } = data as HldNodeData;
  const ring = diffColor(diffStatus);
  const healthColor =
    archNode.healthStatus === 'FAIL' ? 'var(--red)' : archNode.healthStatus === 'WARN' ? 'var(--amber)' : 'var(--green)';

  return (
    <div
      style={{
        width: 220,
        opacity: dimmed ? 0.25 : 1,
        background: 'var(--panel)',
        color: 'var(--text)',
        border: `2px dashed ${ring ?? (archNode.healthStatus === 'FAIL' ? 'var(--red)' : 'var(--border-dashed)')}`,
        borderRadius: 'var(--node-radius)',
        padding: '10px 12px',
        boxShadow: 'var(--shadow)',
        cursor: 'pointer',
        transition: 'opacity 140ms ease'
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
  const [edgeMode, setEdgeMode] = useState<'clean' | 'all' | 'violations'>(mode === 'hld' ? 'clean' : 'all');
  const [search, setSearch] = useState('');
  const [showMiniMap, setShowMiniMap] = useState(true);
  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState<Node>([]);
  const [flowEdges, setFlowEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const rfRef = useRef<ReactFlowInstance | null>(null);
  const onSelectRef = useRef(onSelectNode);
  onSelectRef.current = onSelectNode;
  const lastFitKeyRef = useRef('');

  useEffect(() => {
    setEdgeMode(mode === 'hld' ? 'clean' : 'all');
  }, [mode]);

  const subsystemGraph = useMemo(() => aggregateForCleanHld(snapshot.nodes, snapshot.edges), [snapshot]);

  const { visibleNodes, visibleEdges } = useMemo(() => {
    const base =
      mode === 'hld' && !expandAllHld
        ? subsystemGraph
        : {
            nodes: mode === 'hld' ? snapshot.nodes : snapshot.nodes.filter((n) => n.loc > 0 || n.fanIn > 0 || n.fanOut > 0),
            edges: snapshot.edges
          };

    const ids = new Set(base.nodes.map((n) => n.id));
    const scopedEdges = base.edges.filter((e) => ids.has(e.fromId) && ids.has(e.toId) && e.fromId !== e.toId);
    let filteredEdges = scopedEdges;
    if (edgeMode === 'violations') {
      filteredEdges = scopedEdges.filter((e) => e.isCycle || e.isLayerViolation);
    } else if (edgeMode === 'clean' && scopedEdges.length > 26) {
      const archEdges = scopedEdges.filter(
        (e) => e.protocol !== 'import' || e.isCycle || e.isLayerViolation || e.isCriticalPath || e.isAsync || Boolean(e.authGuard)
      );
      filteredEdges = archEdges.length >= 6 ? archEdges : scopedEdges.slice(0, 26);
    }

    return { visibleNodes: base.nodes, visibleEdges: filteredEdges };
  }, [snapshot, subsystemGraph, mode, expandAllHld, edgeMode]);

  const query = search.trim().toLowerCase();

  useEffect(() => {
    let active = true;
    const useTierGrid = mode === 'hld' && !expandAllHld && edgeMode === 'clean' && visibleNodes.length > 12;

    const layoutPromise = useTierGrid
      ? Promise.resolve(layoutTieredSubsystems(visibleNodes))
      : runElkLayout(
          visibleNodes.map((n) => ({ id: n.id, width: 230, height: 92 })),
          visibleEdges.map((e) => ({ id: e.id, sources: [e.fromId], targets: [e.toId] })),
          'RIGHT'
        );

    layoutPromise.then((positions) => {
      if (!active) return;

      const matchedIds = new Set(
        query
          ? visibleNodes
              .filter((n) => `${n.label} ${n.groupBox} ${n.filePath ?? ''}`.toLowerCase().includes(query))
              .map((n) => n.id)
          : []
      );

      setFlowNodes(
        visibleNodes.map((n, idx) => ({
          id: n.id,
          type: 'hldCard',
          initialWidth: 220,
          initialHeight: 88,
          position: positions.get(n.id) ?? { x: (idx % 4) * 260, y: Math.floor(idx / 4) * 130 },
          data: {
            archNode: n,
            mode,
            diffStatus: diff?.nodes[n.id],
            dimmed: Boolean(query) && !matchedIds.has(n.id),
            onSelect: (picked: ArchNode) => onSelectRef.current(picked)
          } satisfies HldNodeData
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
          const dimEdge = Boolean(query) && !matchedIds.has(e.fromId) && !matchedIds.has(e.toId);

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
              opacity: dimEdge ? 0.14 : 1,
              strokeWidth: e.isCycle || e.isLayerViolation ? 2.4 : 1.5,
              strokeDasharray: e.isAsync ? '5 4' : undefined
            },
            markerEnd: { type: MarkerType.ArrowClosed, color: stroke }
          };
        })
      );
      const fitKey = `${snapshot.commitSha}:${mode}:${expandAllHld}:${edgeMode}:${visibleNodes.length}`;
      if (lastFitKeyRef.current !== fitKey) {
        lastFitKeyRef.current = fitKey;
        setTimeout(() => rfRef.current?.fitView({ padding: 0.12, duration: 150 }), 80);
      }
    });

    return () => {
      active = false;
    };
  }, [visibleNodes, visibleEdges, mode, expandAllHld, edgeMode, diff, animateEdges, theme, query, setFlowNodes, setFlowEdges]);

  const bgVariant =
    gridStyle === 'lines' ? BackgroundVariant.Lines : gridStyle === 'cross' ? BackgroundVariant.Cross : BackgroundVariant.Dots;

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div className="sub-toolbar" style={{ padding: '10px 360px 10px 14px', borderBottom: '1px solid var(--border)', background: 'var(--panel)', alignItems: 'center' }}>
        <input
          type="text"
          placeholder="Focus node/module..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: 165, background: 'var(--panel-2)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 8, padding: '5px 9px', fontSize: 12 }}
        />
        {mode === 'hld' && snapshot.nodes.length > 24 ? (
          <>
            <button className={`btn ${!expandAllHld ? 'active' : ''}`} onClick={() => setExpandAllHld(false)}>
              Subsystem ({subsystemGraph.nodes.length})
            </button>
            <button className={`btn ${expandAllHld ? 'active' : ''}`} onClick={() => setExpandAllHld(true)}>
              All Files ({snapshot.nodes.length})
            </button>
          </>
        ) : null}
        <button className={`btn ${edgeMode === 'clean' ? 'active' : ''}`} onClick={() => setEdgeMode('clean')} title="Show architectural data/auth/boundary flows without raw file import lines">
          Clean HLD
        </button>
        <button className={`btn ${edgeMode === 'all' ? 'active' : ''}`} onClick={() => setEdgeMode('all')} title="Include all module import edges">
          All Imports
        </button>
        <button className={`btn ${edgeMode === 'violations' ? 'active' : ''}`} onClick={() => setEdgeMode('violations')}>
          Violations
        </button>
        <button className={`btn ${showMiniMap ? 'active' : ''}`} onClick={() => setShowMiniMap((v) => !v)}>
          {showMiniMap ? 'Hide Map' : 'Show Map'}
        </button>
      </div>
      <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          onInit={(inst) => { rfRef.current = inst; }}
          onNodeClick={(_e, node) => onSelectRef.current((node.data as HldNodeData).archNode)}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          minZoom={0.15}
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
    </div>
  );
};

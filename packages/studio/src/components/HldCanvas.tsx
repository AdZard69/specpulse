import React, { useEffect, useState } from 'react';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps
} from '@xyflow/react';
import type { ArchNode, CommitSnapshot, DiffStatus, SnapshotDiff } from '@specpulse/schema';
import { TechIcon } from '../icons/TechIcon.js';
import { diffColor, runElkLayout } from '../utils/elkLayout.js';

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
        minWidth: 205,
        background: 'var(--panel)',
        border: `2px dashed ${ring ?? (archNode.healthStatus === 'FAIL' ? 'var(--red)' : 'var(--border-dashed)')}`,
        borderRadius: 'var(--node-radius)',
        padding: '10px 12px',
        boxShadow: 'var(--shadow)',
        cursor: 'pointer'
      }}
    >
      <Handle type="target" position={Position.Left} style={{ background: 'var(--accent)' }} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <TechIcon slug={archNode.iconSlug} size={22} />
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 700 }}>{archNode.label}</div>
            <div style={{ fontSize: 10.5, color: 'var(--muted)' }}>{archNode.groupBox}</div>
          </div>
        </div>
        <span
          style={{
            width: 9,
            height: 9,
            borderRadius: 99,
            background: healthColor,
            flexShrink: 0
          }}
          title={archNode.healthStatus}
        />
      </div>

      <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: 10.5 }}>
        {mode === 'coupling' || archNode.loc > 0 ? (
          <span className={`pill ${archNode.loc > 300 ? 'pill-fail' : 'pill-accent'}`}>
            {archNode.loc} LOC
          </span>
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
  onSelectNode: (node: ArchNode) => void;
}> = ({ snapshot, diff, mode, onSelectNode }) => {
  const [flowNodes, setFlowNodes] = useState<Node[]>([]);
  const [flowEdges, setFlowEdges] = useState<Edge[]>([]);

  useEffect(() => {
    let active = true;
    const filteredNodes =
      mode === 'hld'
        ? snapshot.nodes
        : snapshot.nodes.filter((n) => n.loc > 0 || n.fanIn > 0 || n.fanOut > 0);

    const visibleIds = new Set(filteredNodes.map((n) => n.id));
    const visibleEdges = snapshot.edges.filter(
      (e) => visibleIds.has(e.fromId) && visibleIds.has(e.toId) && e.fromId !== e.toId
    );

    runElkLayout(
      filteredNodes.map((n) => ({ id: n.id, width: 230, height: 92 })),
      visibleEdges.map((e) => ({ id: e.id, sources: [e.fromId], targets: [e.toId] })),
      'RIGHT'
    ).then((positions) => {
      if (!active) return;

      setFlowNodes(
        filteredNodes.map((n, idx) => ({
          id: n.id,
          type: 'hldCard',
          position: positions.get(n.id) ?? { x: (idx % 4) * 260, y: Math.floor(idx / 4) * 130 },
          data: {
            archNode: n,
            mode,
            diffStatus: diff?.nodes[n.id],
            onSelect: onSelectNode
          } satisfies HldNodeData
        }))
      );

      setFlowEdges(
        visibleEdges.map((e) => {
          const stroke = e.isCycle || e.isLayerViolation
            ? 'var(--red)'
            : e.isCriticalPath
              ? 'var(--accent)'
              : 'var(--muted)';
          const prefix = e.stepNumber ? `${e.stepNumber}. ` : '';
          const guard = e.authGuard ? ` [${e.authGuard}]` : '';
          const flag = e.isCycle ? ' (CYCLE!)' : e.isLayerViolation ? ' (LAYER SKIP)' : '';

          return {
            id: e.id,
            source: e.fromId,
            target: e.toId,
            animated: e.isAsync || e.isCycle,
            label: `${prefix}${e.protocol}${guard}${flag}`,
            labelStyle: { fill: 'var(--text)', fontSize: 10.5, fontWeight: 600 },
            labelBgStyle: { fill: 'var(--panel)', fillOpacity: 0.9 },
            style: {
              stroke,
              strokeWidth: e.isCycle || e.isLayerViolation ? 2.5 : 1.7,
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
  }, [snapshot, diff, mode, onSelectNode]);

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <ReactFlow nodes={flowNodes} edges={flowEdges} nodeTypes={nodeTypes} fitView>
        <Background color="var(--bg-grid)" gap={20} />
        <Controls />
      </ReactFlow>
    </div>
  );
};

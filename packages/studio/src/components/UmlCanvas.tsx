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
import type { ClassEntity, ClassRelation, CommitSnapshot, DiffStatus, SnapshotDiff } from '@specpulse/schema';
import { diffColor, runElkLayout } from '../utils/elkLayout.js';
import { isLightTheme, type GridStyle, type StudioTheme } from '../themes/themeRegistry.js';

interface UmlNodeData extends Record<string, unknown> {
  entity: ClassEntity;
  diffStatus?: DiffStatus;
  onSelect: (cls: ClassEntity) => void;
}

const BADGE_CHAR: Record<ClassEntity['stereotype'], string> = {
  class: 'C',
  abstract: 'A',
  interface: 'I',
  enum: 'E',
  'service-object': 'S'
};

const UmlClassCard: React.FC<NodeProps> = ({ data }) => {
  const { entity, diffStatus, onSelect } = data as UmlNodeData;
  const ring = diffColor(diffStatus);
  const isGod = entity.patternTag === 'GodClass' || entity.loc > 300;

  return (
    <div
      onClick={() => onSelect(entity)}
      style={{
        width: 265,
        background: 'var(--panel)',
        color: 'var(--text)',
        border: `1.5px solid ${ring ?? (isGod ? 'var(--red)' : 'var(--border)')}`,
        borderRadius: 8,
        boxShadow: 'var(--shadow)',
        fontFamily: 'var(--font-mono)',
        fontSize: 11,
        cursor: 'pointer'
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: 'var(--violet)' }} />
      <div
        style={{
          padding: '7px 10px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--panel-2)',
          borderTopLeftRadius: 7,
          borderTopRightRadius: 7
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontFamily: 'var(--font-ui)', fontSize: 12.5 }}>
            <span
              style={{
                width: 20,
                height: 20,
                borderRadius: 99,
                display: 'grid',
                placeItems: 'center',
                fontSize: 11,
                background: entity.stereotype === 'interface' ? 'var(--violet)' : 'var(--accent)',
                color: 'var(--on-accent)'
              }}
            >
              {BADGE_CHAR[entity.stereotype]}
            </span>
            <span>{entity.name}</span>
          </div>
          {entity.patternTag ? (
            <span className={`pill ${isGod ? 'pill-fail' : 'pill-violet'}`}>{entity.patternTag}</span>
          ) : null}
        </div>
        <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 3 }}>
          {entity.filePath}:{entity.lineStart} ({entity.loc} LOC)
        </div>
      </div>

      {entity.fields.length > 0 ? (
        <div style={{ padding: '6px 10px', borderBottom: '1px solid var(--border)' }}>
          {entity.fields.slice(0, 6).map((f, i) => (
            <div key={i} style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              <span style={{ color: 'var(--amber)' }}>{f.visibility}</span> {f.name}:{' '}
              <span style={{ color: 'var(--muted)' }}>{f.type}</span>
            </div>
          ))}
        </div>
      ) : null}

      <div style={{ padding: '6px 10px' }}>
        {entity.methods.length === 0 ? (
          <div style={{ color: 'var(--muted)' }}>// no methods</div>
        ) : (
          entity.methods.slice(0, 7).map((m, i) => (
            <div
              key={i}
              style={{
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                color: m.loc > 50 ? 'var(--amber)' : 'var(--text)'
              }}
            >
              <span style={{ color: 'var(--green)' }}>{m.visibility}</span> {m.name}({m.params})
            </div>
          ))
        )}
        {entity.methods.length > 7 ? (
          <div style={{ color: 'var(--muted)', marginTop: 2 }}>+{entity.methods.length - 7} more methods</div>
        ) : null}
      </div>
      <Handle type="source" position={Position.Bottom} style={{ background: 'var(--violet)' }} />
    </div>
  );
};

const nodeTypes = { umlCard: UmlClassCard };

export const UmlCanvas: React.FC<{
  snapshot: CommitSnapshot;
  diff: SnapshotDiff | null;
  gridStyle: GridStyle;
  theme: StudioTheme;
  onSelectClass: (cls: ClassEntity) => void;
}> = ({ snapshot, diff, gridStyle, theme, onSelectClass }) => {
  const targetPreview = useMemo(
    () => snapshot.refactorSlices.find((s) => Boolean(s.proposedTargetUml))?.proposedTargetUml ?? null,
    [snapshot]
  );
  const [showProposed, setShowProposed] = useState(false);
  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState<Node>([]);
  const [flowEdges, setFlowEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const activeClasses: ClassEntity[] = showProposed && targetPreview ? targetPreview.classes : snapshot.classes;
  const activeRelations: ClassRelation[] =
    showProposed && targetPreview ? targetPreview.relations : snapshot.classRelations;

  useEffect(() => {
    let active = true;
    runElkLayout(
      activeClasses.map((c) => ({
        id: c.id,
        width: 270,
        height: 95 + Math.min(c.fields.length, 6) * 16 + Math.min(Math.max(c.methods.length, 1), 7) * 16
      })),
      activeRelations.map((r) => ({ id: r.id, sources: [r.fromClassId], targets: [r.toClassId] })),
      'DOWN'
    ).then((positions) => {
      if (!active) return;

      setFlowNodes(
        activeClasses.map((c, i) => ({
          id: c.id,
          type: 'umlCard',
          initialWidth: 265,
          initialHeight: 95 + Math.min(c.fields.length, 6) * 16 + Math.min(Math.max(c.methods.length, 1), 7) * 16,
          position: positions.get(c.id) ?? { x: (i % 3) * 300, y: Math.floor(i / 3) * 250 },
          data: {
            entity: c,
            diffStatus: showProposed ? 'added' : diff?.classes[c.id],
            onSelect: onSelectClass
          } satisfies UmlNodeData
        }))
      );

      setFlowEdges(
        activeRelations.map((r) => {
          const isInherit = r.kind === 'extends' || r.kind === 'implements';
          const color = isInherit ? 'var(--violet)' : 'var(--accent)';
          return {
            id: r.id,
            source: r.fromClassId,
            target: r.toClassId,
            label: `${r.label ?? r.kind}${r.multiplicity ? ` (${r.multiplicity})` : ''}`,
            labelStyle: { fill: theme.tokens.text, fontSize: 10, fontWeight: 600 },
            labelBgStyle: { fill: theme.tokens.panel, fillOpacity: 0.94 },
            style: {
              stroke: color,
              strokeWidth: 1.7,
              strokeDasharray: r.kind === 'implements' || r.kind === 'injects' ? '5 4' : undefined
            },
            markerEnd: { type: MarkerType.ArrowClosed, color }
          };
        })
      );
    });

    return () => {
      active = false;
    };
  }, [activeClasses, activeRelations, diff, showProposed, theme, onSelectClass, setFlowNodes, setFlowEdges]);

  const bgVariant =
    gridStyle === 'lines'
      ? BackgroundVariant.Lines
      : gridStyle === 'cross'
        ? BackgroundVariant.Cross
        : BackgroundVariant.Dots;

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      {targetPreview ? (
        <div style={{ position: 'absolute', top: 12, left: 12, zIndex: 10, display: 'flex', gap: 8 }}>
          <button className={`btn ${!showProposed ? 'active' : ''}`} onClick={() => setShowProposed(false)}>
            Current OOP/LLD ({snapshot.classes.length})
          </button>
          <button className={`btn ${showProposed ? 'active' : ''}`} onClick={() => setShowProposed(true)}>
            Proposed Target UML Preview ({targetPreview.classes.length})
          </button>
        </div>
      ) : null}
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
        <MiniMap
          pannable
          zoomable
          bgColor="var(--panel-2)"
          maskColor={`${theme.tokens.accent}22`}
          maskStrokeColor={theme.tokens.accent}
          maskStrokeWidth={2}
          nodeStrokeColor={theme.tokens.text}
          nodeStrokeWidth={2}
          nodeColor={theme.tokens.violet}
        />
      </ReactFlow>
    </div>
  );
};

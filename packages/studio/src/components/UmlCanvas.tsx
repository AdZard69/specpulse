import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Background, BackgroundVariant, Controls, Handle, MarkerType, MiniMap, Position,
  ReactFlow, useEdgesState, useNodesState, type Edge, type Node, type NodeProps, type ReactFlowInstance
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
  const { entity, diffStatus } = data as UmlNodeData;
  const ring = diffColor(diffStatus);
  const isGod = entity.patternTag === 'GodClass' || entity.loc > 300;

  return (
    <div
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
      <div style={{ padding: '7px 10px', borderBottom: '1px solid var(--border)', background: 'var(--panel-2)', borderTopLeftRadius: 7, borderTopRightRadius: 7 }}>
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
          {entity.patternTag ? <span className={`pill ${isGod ? 'pill-fail' : 'pill-violet'}`}>{entity.patternTag}</span> : null}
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
            <div key={i} style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: m.loc > 50 ? 'var(--amber)' : 'var(--text)' }}>
              <span style={{ color: 'var(--green)' }}>{m.visibility}</span> {m.name}({m.params})
            </div>
          ))
        )}
        {entity.methods.length > 7 ? <div style={{ color: 'var(--muted)', marginTop: 2 }}>+{entity.methods.length - 7} more methods</div> : null}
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
  const [classQuery, setClassQuery] = useState('');
  const [patternFilter, setPatternFilter] = useState<'all' | 'patterns' | 'god'>('all');
  const [moduleFilter, setModuleFilter] = useState<string>('all');
  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState<Node>([]);
  const [flowEdges, setFlowEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const rfRef = useRef<ReactFlowInstance | null>(null);
  const onSelectRef = useRef(onSelectClass);
  onSelectRef.current = onSelectClass;
  const lastFitKeyRef = useRef('');

  const moduleGroups = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of snapshot.classes) counts.set(c.moduleGroup, (counts.get(c.moduleGroup) ?? 0) + 1);
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [snapshot.classes]);
  const hasAdmin = moduleGroups.some(([g]) => g === 'admin');

  const { activeClasses, activeRelations } = useMemo(() => {
    const rawClasses: ClassEntity[] = showProposed && targetPreview ? targetPreview.classes : snapshot.classes;
    const rawRelations: ClassRelation[] = showProposed && targetPreview ? targetPreview.relations : snapshot.classRelations;

    const q = classQuery.trim().toLowerCase();
    const filtered = rawClasses.filter((c) => {
      if (!showProposed) {
        if (moduleFilter === 'domain' && c.moduleGroup === 'admin') return false;
        if (moduleFilter !== 'all' && moduleFilter !== 'domain' && c.moduleGroup !== moduleFilter) return false;
      }
      if (patternFilter === 'patterns' && (!c.patternTag || c.patternTag === 'GodClass')) return false;
      if (patternFilter === 'god' && c.patternTag !== 'GodClass' && c.loc <= 300) return false;
      if (q && !`${c.name} ${c.moduleGroup} ${c.filePath} ${c.patternTag ?? ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const ids = new Set(filtered.map((c) => c.id));
    return {
      activeClasses: filtered,
      activeRelations: rawRelations.filter((r) => ids.has(r.fromClassId) && ids.has(r.toClassId))
    };
  }, [snapshot, targetPreview, showProposed, classQuery, patternFilter, moduleFilter]);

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
            onSelect: (picked: ClassEntity) => onSelectRef.current(picked)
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
      const fitKey = `${snapshot.commitSha}:${moduleFilter}:${patternFilter}:${showProposed}:${classQuery}:${activeClasses.length}`;
      if (lastFitKeyRef.current !== fitKey) {
        lastFitKeyRef.current = fitKey;
        requestAnimationFrame(() => rfRef.current?.fitView({ padding: 0.14, duration: 150 }));
      }
    });

    return () => {
      active = false;
    };
  }, [activeClasses, activeRelations, diff, showProposed, theme, moduleFilter, patternFilter, classQuery, setFlowNodes, setFlowEdges]);

  const bgVariant =
    gridStyle === 'lines' ? BackgroundVariant.Lines : gridStyle === 'cross' ? BackgroundVariant.Cross : BackgroundVariant.Dots;

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div className="sub-toolbar" style={{ padding: '10px 360px 10px 14px', borderBottom: '1px solid var(--border)', background: 'var(--panel)', alignItems: 'center' }}>
        <input
          type="text"
          placeholder="Search class / pattern..."
          value={classQuery}
          onChange={(e) => setClassQuery(e.target.value)}
          style={{ width: 165, background: 'var(--panel-2)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 8, padding: '5px 9px', fontSize: 12 }}
        />
        {([
          ['all', `All (${snapshot.classes.length})`],
          ['patterns', 'Patterns'],
          ['god', 'GodClasses']
        ] as const).map(([f, label]) => (
          <button key={f} className={`btn ${patternFilter === f ? 'active' : ''}`} onClick={() => setPatternFilter(f)}>
            {label}
          </button>
        ))}
        {!showProposed && hasAdmin ? (
          <button
            className={`btn ${moduleFilter === 'domain' ? 'active' : ''}`}
            onClick={() => setModuleFilter(moduleFilter === 'domain' ? 'all' : 'domain')}
            title="Show public & domain modules without admin"
          >
            Public/Domain ({snapshot.classes.filter((c) => c.moduleGroup !== 'admin').length})
          </button>
        ) : null}
        {!showProposed ? (
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            style={{ background: 'var(--panel)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 8, padding: '4px 8px', fontSize: 11.5 }}
          >
            <option value="all">All Modules ({snapshot.classes.length})</option>
            {hasAdmin ? <option value="domain">Public / Domain only</option> : null}
            {moduleGroups.map(([grp, count]) => (
              <option key={grp} value={grp}>{grp} ({count})</option>
            ))}
          </select>
        ) : null}
        <span className="pill">{activeClasses.length} shown</span>
        {targetPreview ? (
          <>
            <button className={`btn ${!showProposed ? 'active' : ''}`} onClick={() => setShowProposed(false)}>
              Current
            </button>
            <button className={`btn ${showProposed ? 'active' : ''}`} onClick={() => setShowProposed(true)}>
              Target UML ({targetPreview.classes.length})
            </button>
          </>
        ) : null}
      </div>
      <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          onInit={(inst) => { rfRef.current = inst; }}
          onNodeClick={(_e, node) => onSelectRef.current((node.data as UmlNodeData).entity)}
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
    </div>
  );
};

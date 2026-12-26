import React, { useState } from 'react';
import type { ArchNode, ClassEntity, CommitSnapshot } from '@specpulse/schema';
import type { PanelMode } from './Sidebar.js';

export const LeftInspectorPanel: React.FC<{
  snapshot: CommitSnapshot;
  selectedNode: ArchNode | null;
  selectedClass: ClassEntity | null;
  panelMode: PanelMode;
  onChangeMode: (mode: PanelMode) => void;
  onSelectNode: (node: ArchNode) => void;
  onSelectClass: (cls: ClassEntity) => void;
  onClear: () => void;
}> = ({
  snapshot,
  selectedNode,
  selectedClass,
  panelMode,
  onChangeMode,
  onSelectNode,
  onSelectClass,
  onClear
}) => {
  const [copied, setCopied] = useState(false);

  if (panelMode === 'minimized' || (!selectedNode && !selectedClass)) return null;

  const isWide = panelMode === 'maximized';
  const targetPath = (selectedClass?.filePath ?? selectedNode?.filePath) || '';
  const locText = targetPath
    ? `${targetPath}${selectedClass?.lineStart ? `:${selectedClass.lineStart}` : ''}`
    : '';
  const findings = targetPath ? snapshot.findings.filter((f) => f.filePath === targetPath) : [];
  const slices = targetPath ? snapshot.refactorSlices.filter((s) => s.targetFiles.includes(targetPath)) : [];

  const fileClasses = selectedNode?.filePath
    ? snapshot.classes.filter((c) => c.filePath === selectedNode.filePath)
    : [];

  const incomingEdges = selectedNode
    ? snapshot.edges.filter((e) => e.toId === selectedNode.id)
    : [];
  const outgoingEdges = selectedNode
    ? snapshot.edges.filter((e) => e.fromId === selectedNode.id)
    : [];
  const nodeById = new Map(snapshot.nodes.map((n) => [n.id, n]));

  const incomingClassRels = selectedClass
    ? snapshot.classRelations.filter((r) => r.toClassId === selectedClass.id)
    : [];
  const outgoingClassRels = selectedClass
    ? snapshot.classRelations.filter((r) => r.fromClassId === selectedClass.id)
    : [];
  const classById = new Map(snapshot.classes.map((c) => [c.id, c]));

  const copyLocation = () => {
    if (!locText) return;
    void navigator.clipboard?.writeText(locText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <aside className={isWide ? 'left-inspector wide' : 'left-inspector'}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
        <span style={{ fontWeight: 700, fontSize: 12, color: 'var(--accent)', letterSpacing: '0.02em' }}>
          ELEMENT DETAILS
        </span>
        <div style={{ display: 'flex', gap: 4 }}>
          <button className="btn" title="Minimize details panel" onClick={() => onChangeMode('minimized')}>
            _
          </button>
          <button
            className="btn"
            title={isWide ? 'Restore details panel' : 'Maximize details panel'}
            onClick={() => onChangeMode(isWide ? 'normal' : 'maximized')}
          >
            {isWide ? '◫' : '⛶'}
          </button>
          <button className="btn" title="Close selection" onClick={onClear}>
            ×
          </button>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <strong style={{ fontSize: 14, color: 'var(--text)' }}>
            {selectedClass?.name ?? selectedNode?.label}
          </strong>
          {locText ? (
            <button className="btn" style={{ padding: '2px 7px', fontSize: 10 }} onClick={copyLocation}>
              {copied ? 'Copied' : 'Copy path'}
            </button>
          ) : null}
        </div>
        <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--accent)', marginTop: 4, wordBreak: 'break-all' }}>
          {locText || 'Infrastructure Container'}
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
          {selectedClass ? <span className="pill pill-accent">{selectedClass.stereotype}</span> : null}
          {selectedClass?.patternTag ? (
            <span className={`pill ${selectedClass.patternTag === 'GodClass' ? 'pill-fail' : 'pill-violet'}`}>
              {selectedClass.patternTag}
            </span>
          ) : null}
          {selectedNode ? (
            <span className={`pill ${selectedNode.healthStatus === 'FAIL' ? 'pill-fail' : selectedNode.healthStatus === 'WARN' ? 'pill-warn' : 'pill-pass'}`}>
              {selectedNode.healthStatus}
            </span>
          ) : null}
          <span className="pill">{selectedClass?.loc ?? selectedNode?.loc ?? 0} LOC</span>
          {selectedNode ? (
            <>
              <span className="pill">in: {selectedNode.fanIn}</span>
              <span className="pill">out: {selectedNode.fanOut}</span>
            </>
          ) : null}
        </div>
        {selectedClass?.extendsClass ? (
          <div style={{ marginTop: 6, fontSize: 11, color: 'var(--violet)' }}>extends {selectedClass.extendsClass}</div>
        ) : null}
        {selectedClass && selectedClass.implementsInterfaces.length > 0 ? (
          <div style={{ marginTop: 4, fontSize: 11, color: 'var(--violet)' }}>
            implements {selectedClass.implementsInterfaces.join(', ')}
          </div>
        ) : null}
      </div>

      <div className={isWide ? 'sidebar-grid' : undefined} style={!isWide ? { display: 'flex', flexDirection: 'column', gap: 10 } : undefined}>
        {selectedClass ? (
          <>
            <div className="card">
              <strong style={{ fontSize: 12 }}>Fields ({selectedClass.fields.length})</strong>
              {selectedClass.fields.length === 0 ? (
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>No properties detected</div>
              ) : (
                <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 3, fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                  {selectedClass.fields.map((f, i) => (
                    <div key={i} style={{ wordBreak: 'break-word' }}>
                      <span style={{ color: 'var(--amber)' }}>{f.visibility}</span> {f.name}:{' '}
                      <span style={{ color: 'var(--muted)' }}>{f.type}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <strong style={{ fontSize: 12 }}>Methods ({selectedClass.methods.length})</strong>
              {selectedClass.methods.length === 0 ? (
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>No methods detected</div>
              ) : (
                <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4, fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                  {selectedClass.methods.map((m, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 6, borderBottom: '1px solid var(--border)', paddingBottom: 3 }}>
                      <span style={{ wordBreak: 'break-word', color: m.loc > 50 ? 'var(--amber)' : 'var(--text)' }}>
                        <span style={{ color: 'var(--green)' }}>{m.visibility}</span> {m.isAsync ? 'async ' : ''}
                        {m.name}({m.params})
                      </span>
                      <span className="pill" style={{ flexShrink: 0, fontSize: 9.5 }}>{m.loc}L</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {(incomingClassRels.length > 0 || outgoingClassRels.length > 0) ? (
              <div className="card">
                <strong style={{ fontSize: 12 }}>
                  Class Relations ({incomingClassRels.length + outgoingClassRels.length})
                </strong>
                <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {outgoingClassRels.map((r) => {
                    const target = classById.get(r.toClassId);
                    if (!target) return null;
                    return (
                      <button key={r.id} className="btn" style={{ textAlign: 'left', fontSize: 11 }} onClick={() => onSelectClass(target)}>
                        → {r.label ?? r.kind} <strong>{target.name}</strong>
                      </button>
                    );
                  })}
                  {incomingClassRels.map((r) => {
                    const src = classById.get(r.fromClassId);
                    if (!src) return null;
                    return (
                      <button key={r.id} className="btn" style={{ textAlign: 'left', fontSize: 11 }} onClick={() => onSelectClass(src)}>
                        ← {src.name} ({r.label ?? r.kind})
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </>
        ) : null}

        {selectedNode ? (
          <>
            {fileClasses.length > 0 ? (
              <div className="card">
                <strong style={{ fontSize: 12 }}>Classes / Entities ({fileClasses.length})</strong>
                <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {fileClasses.map((c) => (
                    <button key={c.id} className="btn active" style={{ fontSize: 11 }} onClick={() => onSelectClass(c)}>
                      {c.name} ({c.methods.length}m)
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="card">
              <strong style={{ fontSize: 12 }}>
                Dependencies ({outgoingEdges.length} out / {incomingEdges.length} in)
              </strong>
              <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {outgoingEdges.slice(0, 16).map((e) => {
                  const target = nodeById.get(e.toId);
                  if (!target) return null;
                  return (
                    <button key={e.id} className="btn" style={{ textAlign: 'left', fontSize: 11 }} onClick={() => onSelectNode(target)}>
                      → [{e.protocol}] {target.label}
                    </button>
                  );
                })}
                {incomingEdges.slice(0, 16).map((e) => {
                  const src = nodeById.get(e.fromId);
                  if (!src) return null;
                  return (
                    <button key={e.id} className="btn" style={{ textAlign: 'left', fontSize: 11 }} onClick={() => onSelectNode(src)}>
                      ← {src.label} [{e.protocol}]
                    </button>
                  );
                })}
                {outgoingEdges.length === 0 && incomingEdges.length === 0 ? (
                  <span style={{ fontSize: 11, color: 'var(--muted)' }}>No direct edge links on this view</span>
                ) : null}
              </div>
            </div>
          </>
        ) : null}

        <div className="card">
          <strong style={{ fontSize: 12 }}>Rule Findings ({findings.length})</strong>
          {findings.length === 0 ? (
            <div style={{ marginTop: 6 }}><span className="pill pill-pass">0 rule violations in this file</span></div>
          ) : (
            <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {findings.map((f) => (
                <div key={f.id} style={{ borderTop: '1px solid var(--border)', paddingTop: 5, fontSize: 11 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                    <span className={`pill ${f.severity === 'FAIL' ? 'pill-fail' : 'pill-warn'}`}>{f.ruleId} L{f.lineNumber}</span>
                  </div>
                  <div style={{ fontWeight: 600 }}>{f.message}</div>
                  <div style={{ color: 'var(--muted)', marginTop: 2 }}>Fix: {f.fixHint}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {slices.length > 0 ? (
          <div className="card">
            <strong style={{ fontSize: 12 }}>Refactor Slices ({slices.length})</strong>
            {slices.map((s) => (
              <div key={s.id} style={{ marginTop: 6, fontSize: 11 }}>
                <div style={{ fontWeight: 700 }}>{s.title} ({s.estimatedBlastRadius} risk)</div>
                <ul style={{ margin: '4px 0 0', paddingLeft: 16, color: 'var(--muted)' }}>
                  {s.steps.map((st, idx) => <li key={idx}>{st}</li>)}
                </ul>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </aside>
  );
};

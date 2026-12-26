import React, { useMemo, useState } from 'react';
import type { CommitSnapshot, FitnessFinding } from '@specpulse/schema';
import { PanZoomViewport } from './PanZoomViewport.js';

type TemplateKind = 'treeview' | 'swimlanes' | 'fishbone' | 'wardley';

export const SvgTemplatesView: React.FC<{ snapshot: CommitSnapshot }> = ({ snapshot }) => {
  const [templateKind, setTemplateKind] = useState<TemplateKind>('treeview');
  const [treeQuery, setTreeQuery] = useState('');
  const [healthFilter, setHealthFilter] = useState<'ALL' | 'FAIL' | 'WARN'>('ALL');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const filteredFiles = useMemo(() => {
    const q = treeQuery.trim().toLowerCase();
    return snapshot.nodes
      .filter((n) => n.filePath)
      .filter((n) => healthFilter === 'ALL' || n.healthStatus === healthFilter)
      .filter((n) => !q || n.filePath!.toLowerCase().includes(q))
      .sort((a, b) => b.loc - a.loc);
  }, [snapshot.nodes, treeQuery, healthFilter]);

  const findingsByRule = useMemo(() => {
    const map = new Map<string, FitnessFinding[]>();
    for (const f of snapshot.findings) {
      const list = map.get(f.ruleId) ?? [];
      list.push(f);
      map.set(f.ruleId, list);
    }
    return [...map.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [snapshot.findings]);

  const copyText = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedPath(text);
    setTimeout(() => setCopiedPath(null), 1400);
  };

  return (
    <div style={{ padding: '20px 20px 76px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="sub-toolbar">
        {([
          ['treeview', 'TreeView (Files & Bloat)'],
          ['fishbone', 'Fishbone (Root Causes)'],
          ['swimlanes', 'Delivery Swimlanes'],
          ['wardley', 'Wardley Value Chain']
        ] as Array<[TemplateKind, string]>).map(([k, label]) => (
          <button key={k} className={`btn ${templateKind === k ? 'active' : ''}`} onClick={() => setTemplateKind(k)}>
            {label}
          </button>
        ))}
      </div>

      {templateKind === 'treeview' ? (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
            <input
              type="text"
              placeholder="Filter files by path (e.g. payments, property, routes)..."
              value={treeQuery}
              onChange={(e) => setTreeQuery(e.target.value)}
              style={{
                flex: '1 1 240px',
                background: 'var(--panel)',
                color: 'var(--text)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: '6px 10px',
                fontSize: 12
              }}
            />
            <div style={{ display: 'flex', gap: 6 }}>
              {(['ALL', 'FAIL', 'WARN'] as const).map((st) => (
                <button key={st} className={`btn ${healthFilter === st ? 'active' : ''}`} onClick={() => setHealthFilter(st)}>
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, maxHeight: '62vh', overflowY: 'auto' }}>
            {filteredFiles.map((n) => (
              <div
                key={n.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  padding: '6px 4px',
                  borderBottom: '1px solid var(--border)'
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {n.filePath}
                </span>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
                  <span className={`pill ${n.healthStatus === 'FAIL' ? 'pill-fail' : n.healthStatus === 'WARN' ? 'pill-warn' : 'pill-pass'}`}>
                    {n.loc} LOC · {n.healthStatus}
                  </span>
                  <button className="btn" style={{ padding: '2px 7px', fontSize: 10.5 }} onClick={() => copyText(n.filePath!)}>
                    {copiedPath === n.filePath ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {templateKind === 'fishbone' ? (
        <div className="card">
          <div style={{ fontWeight: 700, marginBottom: 12, color: 'var(--accent)' }}>
            Ishikawa Root-Cause Breakdown ({snapshot.findings.length} total findings across {findingsByRule.length} rule families)
          </div>
          {findingsByRule.length === 0 ? (
            <div className="pill pill-pass">Zero architecture findings — clean root state!</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 12 }}>
              {findingsByRule.map(([ruleId, items]) => (
                <div key={ruleId} style={{ padding: 12, border: '1px dashed var(--border-dashed)', borderRadius: 10, background: 'var(--panel)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span className={`pill ${items.some((x) => x.severity === 'FAIL') ? 'pill-fail' : 'pill-warn'}`}>
                      {ruleId}
                    </span>
                    <span className="pill">{items.length} hits</span>
                  </div>
                  <div style={{ maxHeight: 210, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {items.slice(0, 15).map((f) => (
                      <div key={f.id} style={{ fontSize: 11.5, borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                        <div style={{ fontWeight: 600 }}>{f.message}</div>
                        <div style={{ fontSize: 10.5, fontFamily: 'var(--font-mono)', color: 'var(--muted)' }}>
                          {f.filePath}:{f.lineNumber}
                        </div>
                      </div>
                    ))}
                    {items.length > 15 ? (
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>+{items.length - 15} more in Rules tab</div>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {templateKind === 'swimlanes' ? (
        <PanZoomViewport title="Anti-Bloat Delivery Swimlanes" subtitle="Drag to pan · Wheel or +/- to zoom" naturalWidth={920} naturalHeight={260} defaultFit>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 220px)', gap: 14, padding: 14 }}>
            {[
              ['1. Propose Contract', 'read_architecture_context() + propose_contract() + Bloat Budget'],
              ['2. Live Watch', 'Debounced JS/TS AST + OOP & Coupling live preview'],
              ['3. Verify Rules', 'SP-01..SP-06 Gate + Ranked Refactor Slices'],
              ['4. Sync History', 'refs/arch/snapshots + SQLite + GitHub sync']
            ].map(([lane, desc]) => (
              <div key={lane} className="card" style={{ borderStyle: 'dashed', borderWidth: 2 }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--accent)' }}>{lane}</div>
                <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 8, lineHeight: 1.45 }}>{desc}</div>
              </div>
            ))}
          </div>
        </PanZoomViewport>
      ) : null}

      {templateKind === 'wardley' ? (
        <PanZoomViewport title="Wardley Value Chain" subtitle="Custom Domain OOP vs. Commodity Infrastructure" naturalWidth={840} naturalHeight={360} defaultFit>
          <div style={{ display: 'grid', gridTemplateColumns: '380px 380px', gap: 16, padding: 14 }}>
            <div className="card" style={{ borderStyle: 'dashed', borderColor: 'var(--violet)' }}>
              <div style={{ fontWeight: 700, color: 'var(--violet)', marginBottom: 8 }}>
                Custom Domain Core ({snapshot.classes.length} classes)
              </div>
              {snapshot.classes.slice(0, 12).map((c) => (
                <div key={c.id} style={{ fontSize: 11.5, padding: '3px 0', borderBottom: '1px solid var(--border)' }}>
                  {c.name} <span style={{ color: 'var(--muted)' }}>({c.patternTag ?? c.stereotype} · {c.loc} LOC)</span>
                </div>
              ))}
            </div>
            <div className="card" style={{ borderStyle: 'dashed', borderColor: 'var(--accent)' }}>
              <div style={{ fontWeight: 700, color: 'var(--accent)', marginBottom: 8 }}>
                Commodity / Infra Dependencies
              </div>
              {snapshot.nodes
                .filter((n) => !n.filePath)
                .map((n) => (
                  <div key={n.id} style={{ fontSize: 11.5, padding: '3px 0', borderBottom: '1px solid var(--border)' }}>
                    {n.label} <span style={{ color: 'var(--muted)' }}>({n.kind})</span>
                  </div>
                ))}
            </div>
          </div>
        </PanZoomViewport>
      ) : null}
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import type { CommitSnapshot } from '@specpulse/schema';
import { isLightTheme, type StudioTheme } from '../themes/themeRegistry.js';

export const MermaidAndTemplatesView: React.FC<{
  snapshot: CommitSnapshot;
  theme: StudioTheme;
  mode: 'mermaid' | 'templates';
}> = ({ snapshot, theme, mode }) => {
  const [selectedLensIdx, setSelectedLensIdx] = useState(0);
  const [templateKind, setTemplateKind] = useState<'treeview' | 'swimlanes' | 'fishbone' | 'wardley'>('treeview');
  const [svgHtml, setSvgHtml] = useState('');
  const renderCounter = useRef(0);

  const lens = snapshot.lenses[selectedLensIdx];

  useEffect(() => {
    if (mode !== 'mermaid' || !lens) return;
    let cancelled = false;
    const t = theme.tokens;

    mermaid.initialize({
      startOnLoad: false,
      theme: 'base',
      look: theme.mermaidLook,
      securityLevel: 'loose',
      themeVariables: {
        darkMode: !isLightTheme(theme),
        background: t.bg,
        primaryColor: t.panel2,
        primaryTextColor: t.text,
        primaryBorderColor: t.accent,
        secondaryColor: t.panel,
        secondaryTextColor: t.text,
        secondaryBorderColor: t.violet,
        tertiaryColor: t.bg,
        tertiaryTextColor: t.text,
        lineColor: t.accent,
        textColor: t.text,
        mainBkg: t.panel2,
        nodeBorder: t.accent,
        clusterBkg: t.panel,
        clusterBorder: t.borderDashed,
        edgeLabelBackground: t.panel,
        actorBkg: t.panel2,
        actorBorder: t.accent,
        actorTextColor: t.text,
        signalColor: t.text,
        signalTextColor: t.text
      }
    });

    const id = `sp_mmd_${++renderCounter.current}`;
    mermaid
      .render(id, lens.spec)
      .then(({ svg }) => {
        if (!cancelled) setSvgHtml(svg);
      })
      .catch((err) => {
        if (!cancelled) {
          setSvgHtml(`<pre style="color:var(--red);padding:12px;">Mermaid syntax fallback:\n${String(err)}</pre>`);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [mode, lens, theme]);

  if (mode === 'mermaid') {
    return (
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {snapshot.lenses.map((item, idx) => (
            <button
              key={item.id}
              className={`btn ${idx === selectedLensIdx ? 'active' : ''}`}
              onClick={() => setSelectedLensIdx(idx)}
            >
              {item.kind}: {item.title}
            </button>
          ))}
        </div>

        <div className="card" style={{ overflowX: 'auto', minHeight: 360 }}>
          {lens ? (
            <div dangerouslySetInnerHTML={{ __html: svgHtml }} />
          ) : (
            <div>No Mermaid lenses embedded in this snapshot.</div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {(['treeview', 'swimlanes', 'fishbone', 'wardley'] as const).map((k) => (
          <button key={k} className={`btn ${templateKind === k ? 'active' : ''}`} onClick={() => setTemplateKind(k)}>
            {k.toUpperCase()}
          </button>
        ))}
      </div>

      {templateKind === 'treeview' ? (
        <div className="card" style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>
          <div style={{ fontWeight: 700, marginBottom: 10 }}>Module &amp; File TreeView</div>
          {snapshot.nodes
            .filter((n) => n.filePath)
            .map((n) => (
              <div key={n.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid var(--border)' }}>
                <span>|- {n.filePath}</span>
                <span className={`pill ${n.healthStatus === 'FAIL' ? 'pill-fail' : n.healthStatus === 'WARN' ? 'pill-warn' : 'pill-pass'}`}>
                  {n.loc} LOC | {n.healthStatus}
                </span>
              </div>
            ))}
        </div>
      ) : null}

      {templateKind === 'swimlanes' ? (
        <div className="card">
          <div style={{ fontWeight: 700, marginBottom: 12 }}>Anti-Bloat Delivery Swimlanes</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
            {[
              ['1. Plan Contract', 'propose_contract() + Bloat Budget'],
              ['2. Live Watch', 'Debounced AST + Coupling Preview'],
              ['3. Fitness Check', 'SP-01..SP-06 Gate + Slice Check'],
              ['4. Sync History', 'refs/arch/snapshots + GitHub']
            ].map(([lane, desc]) => (
              <div key={lane} style={{ padding: 12, border: '1px dashed var(--border-dashed)', borderRadius: 8 }}>
                <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--accent)' }}>{lane}</div>
                <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 6 }}>{desc}</div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {templateKind === 'fishbone' ? (
        <div className="card">
          <div style={{ fontWeight: 700, marginBottom: 12 }}>Ishikawa Root-Cause Summary (Current Findings)</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
            {snapshot.findings.length === 0 ? (
              <div className="pill pill-pass">Zero architecture findings — clean root state!</div>
            ) : (
              snapshot.findings.slice(0, 6).map((f) => (
                <div key={f.id} style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 8 }}>
                  <span className={`pill ${f.severity === 'FAIL' ? 'pill-fail' : 'pill-warn'}`}>{f.ruleId}</span>
                  <div style={{ fontSize: 12, marginTop: 6 }}>{f.message}</div>
                  <div style={{ fontSize: 10.5, color: 'var(--muted)', marginTop: 4 }}>{f.filePath}:{f.lineNumber}</div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}

      {templateKind === 'wardley' ? (
        <div className="card">
          <div style={{ fontWeight: 700, marginBottom: 10 }}>Wardley Value Chain (Custom Domain vs. Commodity Infra)</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{ padding: 12, border: '1px dashed var(--violet)', borderRadius: 8 }}>
              <div style={{ fontWeight: 700, color: 'var(--violet)', marginBottom: 8 }}>Custom Domain Core (Keep Clean OOP)</div>
              {snapshot.classes.slice(0, 6).map((c) => (
                <div key={c.id} style={{ fontSize: 12, padding: '2px 0' }}>- {c.name} ({c.patternTag ?? c.stereotype})</div>
              ))}
            </div>
            <div style={{ padding: 12, border: '1px dashed var(--accent)', borderRadius: 8 }}>
              <div style={{ fontWeight: 700, color: 'var(--accent)', marginBottom: 8 }}>Commodity / Infra Dependencies</div>
              {snapshot.nodes
                .filter((n) => !n.filePath)
                .map((n) => (
                  <div key={n.id} style={{ fontSize: 12, padding: '2px 0' }}>- {n.label} ({n.kind})</div>
                ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

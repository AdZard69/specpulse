import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import type { CommitSnapshot } from '@specpulse/schema';
import { isLightTheme, type StudioTheme } from '../themes/themeRegistry.js';
import { PanZoomViewport } from './PanZoomViewport.js';
import { SvgTemplatesView } from './SvgTemplatesView.js';

function normalizeMermaidSvg(rawSvg: string): { svg: string; width: number; height: number } {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawSvg, 'image/svg+xml');
    const el = doc.querySelector('svg');
    if (!el) return { svg: rawSvg, width: 900, height: 500 };

    const vb = el.getAttribute('viewBox')?.trim().split(/\s+/).map(Number);
    const w = vb && vb.length === 4 && vb[2] > 0 ? vb[2] : parseFloat(el.getAttribute('width') || '900') || 900;
    const h = vb && vb.length === 4 && vb[3] > 0 ? vb[3] : parseFloat(el.getAttribute('height') || '500') || 500;

    el.setAttribute('width', String(Math.ceil(w)));
    el.setAttribute('height', String(Math.ceil(h)));
    el.style.maxWidth = 'none';
    el.style.height = 'auto';
    return { svg: el.outerHTML, width: Math.ceil(w), height: Math.ceil(h) };
  } catch {
    return { svg: rawSvg, width: 900, height: 500 };
  }
}

export const MermaidAndTemplatesView: React.FC<{
  snapshot: CommitSnapshot;
  theme: StudioTheme;
  mode: 'mermaid' | 'templates';
}> = ({ snapshot, theme, mode }) => {
  const [selectedLensIdx, setSelectedLensIdx] = useState(0);
  const [customSpec, setCustomSpec] = useState<string | null>(null);
  const [showSource, setShowSource] = useState(false);
  const [copied, setCopied] = useState(false);
  const [svgData, setSvgData] = useState<{ svg: string; width: number; height: number }>({
    svg: '',
    width: 900,
    height: 500
  });
  const renderCounter = useRef(0);

  const lens = snapshot.lenses[selectedLensIdx];
  const activeSpec = customSpec ?? lens?.spec ?? '';

  useEffect(() => {
    setCustomSpec(null);
  }, [selectedLensIdx, snapshot.commitSha]);

  useEffect(() => {
    if (mode !== 'mermaid' || !activeSpec) return;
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
      .render(id, activeSpec)
      .then(({ svg }) => {
        if (!cancelled) setSvgData(normalizeMermaidSvg(svg));
      })
      .catch((err) => {
        if (!cancelled) {
          setSvgData({
            svg: `<pre style="color:var(--red);padding:16px;">Mermaid render error:\n${String(err)}</pre>`,
            width: 720,
            height: 240
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [mode, activeSpec, theme]);

  if (mode === 'templates') {
    return <SvgTemplatesView snapshot={snapshot} />;
  }

  const handleCopyDsl = () => {
    navigator.clipboard?.writeText(activeSpec).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  const handleDownloadSvg = () => {
    if (!svgData.svg) return;
    const blob = new Blob([svgData.svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${lens?.id ?? 'specpulse-diagram'}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ padding: '20px 20px 76px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="sub-toolbar">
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

      {!lens ? (
        <div className="card">No Mermaid lenses embedded in this snapshot.</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: showSource ? '1fr 340px' : '1fr', gap: 12 }}>
          <PanZoomViewport
            title={`${lens.kind} — ${lens.title}`}
            subtitle={`Natural size ${svgData.width}x${svgData.height}px · Drag to pan · Scroll to zoom · Click 100% for crisp text`}
            naturalWidth={svgData.width}
            naturalHeight={svgData.height}
            minInitialScale={0.8}
            toolbarExtra={
              <>
                <button className="btn" onClick={handleCopyDsl}>
                  {copied ? 'Copied DSL!' : 'Copy DSL'}
                </button>
                <button className="btn" onClick={handleDownloadSvg}>
                  Export SVG
                </button>
                <button className={`btn ${showSource ? 'active' : ''}`} onClick={() => setShowSource((v) => !v)}>
                  {showSource ? 'Hide DSL' : 'Edit DSL'}
                </button>
              </>
            }
          >
            <div style={{ padding: 12 }} dangerouslySetInnerHTML={{ __html: svgData.svg }} />
          </PanZoomViewport>

          {showSource ? (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8, height: 'min(72vh, 720px)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 12, color: 'var(--accent)' }}>Live Mermaid DSL</strong>
                {customSpec !== null ? (
                  <button className="btn" style={{ padding: '2px 7px' }} onClick={() => setCustomSpec(null)}>
                    Reset
                  </button>
                ) : null}
              </div>
              <textarea
                value={activeSpec}
                onChange={(e) => setCustomSpec(e.target.value)}
                spellCheck={false}
                style={{
                  flex: 1,
                  width: '100%',
                  background: 'var(--bg)',
                  color: 'var(--text)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 10,
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11.5,
                  resize: 'none'
                }}
              />
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};

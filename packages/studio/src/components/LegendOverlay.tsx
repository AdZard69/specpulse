import React, { useState } from 'react';
import type { PanelMode } from './Sidebar.js';

export type LegendViewTab = 'hld' | 'coupling' | 'uml' | 'sequence' | 'erd' | 'mermaid' | 'templates';

interface LegendEntry {
  swatch: React.ReactNode;
  title: string;
  meaning: string;
}

const SwatchBox: React.FC<{ border: string; bg?: string; text?: string }> = ({ border, bg, text }) => (
  <span
    style={{
      display: 'inline-grid',
      placeItems: 'center',
      minWidth: 26,
      height: 18,
      border,
      borderRadius: 5,
      background: bg ?? 'var(--panel)',
      fontSize: 10,
      fontWeight: 800,
      color: 'var(--text)'
    }}
  >
    {text ?? ''}
  </span>
);

const SwatchLine: React.FC<{ color: string; dashed?: boolean }> = ({ color, dashed }) => (
  <span
    style={{
      display: 'inline-block',
      width: 26,
      height: 0,
      borderTop: `2.5px ${dashed ? 'dashed' : 'solid'} ${color}`
    }}
  />
);

function getLegendEntries(viewTab: LegendViewTab): LegendEntry[] {
  const shared: LegendEntry[] = [
    {
      swatch: <SwatchBox border="2px dashed var(--red)" />,
      title: 'Red Dashed Card / Dot',
      meaning: 'FAIL rule (SP-01 N+1/unbounded query, SP-03 missing auth, SP-04 cycle/layer skip)'
    },
    {
      swatch: <SwatchBox border="2px dashed var(--amber)" />,
      title: 'Amber Warning',
      meaning: 'WARN rule (SP-02 serial awaits, SP-05 >300 LOC file or >50 LOC fn, SP-06 contract drift)'
    },
    {
      swatch: <SwatchBox border="2px dashed var(--green)" />,
      title: 'Teal / Green',
      meaning: 'PASS clean module, or Added node/class when comparing two commits'
    }
  ];

  if (viewTab === 'hld' || viewTab === 'coupling') {
    return [
      ...shared,
      {
        swatch: <SwatchLine color="var(--accent)" />,
        title: 'Solid Accent Edge',
        meaning: 'Synchronous request / critical path or direct module import'
      },
      {
        swatch: <SwatchLine color="var(--muted)" dashed />,
        title: 'Animated Dashed Edge',
        meaning: 'Async boundary (Prisma/SQL, queues, WebSockets, or external I/O)'
      },
      {
        swatch: <SwatchLine color="var(--red)" />,
        title: 'Thick Red Edge',
        meaning: 'CYCLE! (circular imports) or LAYER SKIP (route/controller querying DB directly)'
      },
      {
        swatch: <SwatchBox border="1px solid var(--border)" text="in/out" />,
        title: 'Coupling Badges',
        meaning: 'in = incoming dependents, out = outgoing imports, LOC = lines (>300 flagged red)'
      }
    ];
  }

  if (viewTab === 'uml') {
    return [
      ...shared,
      {
        swatch: <SwatchBox border="1.5px solid var(--accent)" text="C I E" />,
        title: 'Stereotype Badges',
        meaning: 'C Class · A Abstract · I Interface · E Enum · S JS Service-Object'
      },
      {
        swatch: <SwatchLine color="var(--violet)" />,
        title: 'Violet Solid / Dashed',
        meaning: 'Solid = extends (inheritance) · Dashed = implements (interface contract)'
      },
      {
        swatch: <SwatchLine color="var(--accent)" dashed />,
        title: 'Accent Solid / Dashed',
        meaning: 'Solid = composes/aggregates (1 or 1..*) · Dashed = injects/calls collaborator'
      },
      {
        swatch: <SwatchBox border="1px solid var(--violet)" text="+ - #" />,
        title: 'Visibility & Patterns',
        meaning: '+ public, - private, # protected · Amber method = >50 LOC · Red GodClass = >300 LOC'
      }
    ];
  }

  if (viewTab === 'sequence') {
    return [
      {
        swatch: <SwatchLine color="var(--accent)" />,
        title: 'Solid Arrow (->>)',
        meaning: 'Synchronous HTTP / middleware hop (e.g., Route -> AuthGuard)'
      },
      {
        swatch: <SwatchLine color="var(--muted)" dashed />,
        title: 'Dashed Arrow (-->>)',
        meaning: 'Async controller/service call, Prisma query, or Socket.IO emit'
      },
      {
        swatch: <SwatchBox border="1px solid var(--green)" text="Auth" />,
        title: 'Guard Pill & file:line',
        meaning: 'Verified Auth/RBAC/Validation middleware + exact clickable code location'
      }
    ];
  }

  if (viewTab === 'erd') {
    return [
      {
        swatch: <SwatchBox border="1px solid var(--border)" text="PK/UQ" />,
        title: 'Key Markers & Violet Type',
        meaning: 'PK = Primary Key · UQ = Unique · Violet field type = foreign-key relation'
      },
      {
        swatch: <SwatchBox border="1px solid var(--green)" text="N idx" />,
        title: 'Index Coverage Badge',
        meaning: 'Green = explicit @@index/@@unique defined · Amber (0 idx) = no secondary indexes'
      }
    ];
  }

  return [
    ...shared,
    {
      swatch: <SwatchBox border="1px solid var(--accent)" text="Auto" />,
      title: 'Synced Lens Views',
      meaning: 'Generated deterministically from CommitSnapshot & styled to active skin (Dark/Light/Sketch)'
    }
  ];
}

export const LegendOverlay: React.FC<{ viewTab: LegendViewTab }> = ({ viewTab }) => {
  const [mode, setMode] = useState<PanelMode>('minimized');
  const entries = getLegendEntries(viewTab);

  if (mode === 'minimized') {
    return (
      <button
        className="btn active legend-floating"
        style={{ bottom: 14, left: '50%', transform: 'translateX(-50%)' }}
        onClick={() => setMode('normal')}
      >
        ? Guide / Legend ▴
      </button>
    );
  }

  const isMax = mode === 'maximized';

  return (
    <div
      className="card legend-floating"
      style={
        isMax
          ? {
              inset: '16px',
              maxWidth: 'none',
              maxHeight: 'none',
              overflowY: 'auto',
              background: 'var(--panel)'
            }
          : {
              bottom: 14,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 'min(420px, calc(100% - 280px))',
              maxHeight: 126,
              overflowY: 'auto',
              background: 'var(--panel)',
              padding: '8px 11px'
            }
      }
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 }}>
        <strong style={{ fontSize: 11.5, color: 'var(--accent)' }}>
          Visual Legend — {viewTab.toUpperCase()}
        </strong>
        <div style={{ display: 'flex', gap: 4 }}>
          <button className="btn" style={{ padding: '2px 7px' }} title="Minimize legend" onClick={() => setMode('minimized')}>
            _
          </button>
          <button
            className="btn"
            style={{ padding: '2px 7px' }}
            title={isMax ? 'Compact legend' : 'Maximize legend'}
            onClick={() => setMode(isMax ? 'normal' : 'maximized')}
          >
            {isMax ? '◫' : '⛶'}
          </button>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isMax ? 'repeat(auto-fill, minmax(260px, 1fr))' : '1fr',
          gap: isMax ? 10 : 5
        }}
      >
        {entries.map((item) => (
          <div
            key={item.title}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: isMax ? 12 : 10.8,
              lineHeight: 1.3
            }}
          >
            {item.swatch}
            <div>
              <strong>{item.title}:</strong>{' '}
              <span style={{ color: 'var(--muted)' }}>{item.meaning}</span>
            </div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 8, paddingTop: 6, borderTop: '1px solid var(--border)', fontSize: 10.5, color: 'var(--muted)' }}>
        Shortcuts: <code>1–7</code> Views · <code>/</code> Search · <code>t</code> Theme Studio · <code>]</code> Sidebar · <code>Esc</code> Close
      </div>
    </div>
  );
};

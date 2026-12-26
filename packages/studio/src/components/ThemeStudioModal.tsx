import React, { useMemo, useState } from 'react';
import {
  STUDIO_THEMES,
  type FontMode,
  type GridStyle,
  type RadiusStyle,
  type StudioPrefs,
  type ThemeCategory
} from '../themes/themeRegistry.js';

export const ThemeStudioModal: React.FC<{
  open: boolean;
  prefs: StudioPrefs;
  onUpdatePrefs: (patch: Partial<StudioPrefs>) => void;
  onClose: () => void;
}> = ({ open, prefs, onUpdatePrefs, onClose }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | ThemeCategory>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STUDIO_THEMES.filter((t) => {
      if (category !== 'all' && t.category !== category) return false;
      if (!q) return true;
      return `${t.name} ${t.tagline} ${t.category}`.toLowerCase().includes(q);
    });
  }, [query, category]);

  if (!open) return null;

  return (
    <div className="theme-backdrop" onClick={onClose}>
      <div className="theme-modal" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12
          }}
        >
          <div>
            <strong style={{ fontSize: 15, color: 'var(--accent)' }}>
              Theme &amp; Developer UX Studio ({STUDIO_THEMES.length} Presets)
            </strong>
            <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
              Customize palette, canvas grid, node geometry, typography, and edge motion
            </div>
          </div>
          <button className="btn" onClick={onClose}>
            Close (Esc)
          </button>
        </div>

        <div
          style={{
            padding: '12px 18px',
            borderBottom: '1px solid var(--border)',
            background: 'var(--panel-2)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 14,
            alignItems: 'center'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>Grid:</span>
            {(['dots', 'lines', 'cross', 'none'] as GridStyle[]).map((g) => (
              <button
                key={g}
                className={`btn ${prefs.gridStyle === g ? 'active' : ''}`}
                onClick={() => onUpdatePrefs({ gridStyle: g })}
              >
                {g}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>Shape:</span>
            {(['rounded', 'sharp', 'sketch'] as RadiusStyle[]).map((r) => (
              <button
                key={r}
                className={`btn ${prefs.radiusStyle === r ? 'active' : ''}`}
                onClick={() => onUpdatePrefs({ radiusStyle: r })}
              >
                {r}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>Font:</span>
            {(['sans', 'mono', 'sketch'] as FontMode[]).map((f) => (
              <button
                key={f}
                className={`btn ${prefs.fontMode === f ? 'active' : ''}`}
                onClick={() => onUpdatePrefs({ fontMode: f })}
              >
                {f}
              </button>
            ))}
          </div>

          <button
            className={`btn ${prefs.animateEdges ? 'active' : ''}`}
            onClick={() => onUpdatePrefs({ animateEdges: !prefs.animateEdges })}
          >
            {prefs.animateEdges ? 'Animated Async: ON' : 'Animated Async: OFF'}
          </button>
        </div>

        <div style={{ padding: '12px 18px', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="Search themes (Tokyo, Lumon, Dracula, JubiObito...)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              flex: '1 1 240px',
              background: 'var(--panel-2)',
              color: 'var(--text)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: '7px 10px',
              fontSize: 12.5
            }}
          />
          {(['all', 'signature', 'dark', 'light', 'sketch'] as const).map((cat) => (
            <button
              key={cat}
              className={`btn ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat.toUpperCase()}
            </button>
          ))}
        </div>

        <div style={{ padding: '0 18px 18px', overflowY: 'auto' }}>
          <div className="theme-grid">
            {filtered.map((theme) => {
              const selected = theme.id === prefs.themeId;
              return (
                <button
                  key={theme.id}
                  onClick={() => onUpdatePrefs({ themeId: theme.id })}
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    background: theme.tokens.bg,
                    color: theme.tokens.text,
                    border: `2px solid ${selected ? theme.tokens.accent : theme.tokens.border}`,
                    borderRadius: 11,
                    padding: 10,
                    boxShadow: selected ? `0 0 0 1px ${theme.tokens.accent}` : 'none'
                  }}
                >
                  <div
                    style={{
                      background: theme.tokens.panel,
                      border: `1.5px dashed ${theme.tokens.borderDashed}`,
                      borderRadius: 7,
                      padding: '8px 10px',
                      marginBottom: 8
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: 12, fontWeight: 700 }}>{theme.name}</span>
                      <span style={{ fontSize: 9.5, color: theme.tokens.muted, textTransform: 'uppercase' }}>
                        {theme.category}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 5 }}>
                      {[
                        theme.tokens.accent,
                        theme.tokens.violet,
                        theme.tokens.green,
                        theme.tokens.amber,
                        theme.tokens.red
                      ].map((hex, i) => (
                        <span
                          key={i}
                          style={{ width: 12, height: 12, borderRadius: 99, background: hex, display: 'inline-block' }}
                        />
                      ))}
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: theme.tokens.muted, lineHeight: 1.3 }}>{theme.tagline}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

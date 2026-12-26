import React, { useMemo, useState } from 'react';
import type { DataModelEntity } from '@specpulse/schema';
import { TechIcon } from '../icons/TechIcon.js';
import { PanZoomViewport } from './PanZoomViewport.js';

export const PrismaErdView: React.FC<{ models: DataModelEntity[] }> = ({ models }) => {
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'missing-idx' | 'related'>('all');
  const [layoutMode, setLayoutMode] = useState<'cards' | 'canvas'>('cards');
  const [highlightedModel, setHighlightedModel] = useState<string | null>(null);

  const filteredModels = useMemo(() => {
    const q = query.trim().toLowerCase();
    return models.filter((m) => {
      if (filterMode === 'missing-idx' && m.indexes.length > 0) return false;
      if (filterMode === 'related' && !m.fields.some((f) => f.relationTo)) return false;
      if (!q) return true;
      return `${m.name} ${m.fields.map((f) => `${f.name} ${f.type}`).join(' ')}`.toLowerCase().includes(q);
    });
  }, [models, query, filterMode]);

  const jumpToModel = (modelName: string) => {
    setQuery(modelName);
    setFilterMode('all');
    setHighlightedModel(modelName);
  };

  return (
    <div style={{ padding: '20px 20px 76px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="sub-toolbar" style={{ alignItems: 'center' }}>
        <input
          type="text"
          placeholder="Search models or fields (e.g. PaymentOrder, userId)..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setHighlightedModel(null);
          }}
          style={{
            width: 260,
            background: 'var(--panel)',
            color: 'var(--text)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: '6px 10px',
            fontSize: 12
          }}
        />
        <button className={`btn ${filterMode === 'all' ? 'active' : ''}`} onClick={() => setFilterMode('all')}>
          All ({models.length})
        </button>
        <button className={`btn ${filterMode === 'missing-idx' ? 'active' : ''}`} onClick={() => setFilterMode('missing-idx')}>
          0 Indexes ({models.filter((m) => m.indexes.length === 0).length})
        </button>
        <button className={`btn ${filterMode === 'related' ? 'active' : ''}`} onClick={() => setFilterMode('related')}>
          Has Relations
        </button>
        <button className={`btn ${layoutMode === 'canvas' ? 'active' : ''}`} onClick={() => setLayoutMode((m) => (m === 'cards' ? 'canvas' : 'cards'))}>
          {layoutMode === 'canvas' ? 'Grid View' : 'Pan/Zoom Canvas'}
        </button>
        {query ? (
          <button className="btn" onClick={() => { setQuery(''); setHighlightedModel(null); }}>
            Clear
          </button>
        ) : null}
      </div>

      {filteredModels.length === 0 ? (
        <div className="card">No Prisma models match the current search/filter.</div>
      ) : layoutMode === 'canvas' ? (
        <PanZoomViewport
          title={`Prisma ERD Canvas (${filteredModels.length} models)`}
          subtitle="Drag to pan · Wheel or +/- to zoom · Click any violet FK type to focus target table"
          naturalWidth={Math.min(4, filteredModels.length) * 290}
          naturalHeight={Math.ceil(filteredModels.length / 4) * 260}
          minInitialScale={0.75}
        >
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(4, Math.max(1, filteredModels.length))}, 270px)`, gap: 16, padding: 16 }}>
            {filteredModels.map((model) => renderModelCard(model, highlightedModel === model.name, jumpToModel))}
          </div>
        </PanZoomViewport>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(265px, 1fr))', gap: 14 }}>
          {filteredModels.map((model) => renderModelCard(model, highlightedModel === model.name, jumpToModel))}
        </div>
      )}
    </div>
  );
};

function renderModelCard(
  model: DataModelEntity,
  highlighted: boolean,
  onJumpModel: (name: string) => void
) {
  return (
    <div
      key={model.id}
      className="card"
      style={{
        padding: 0,
        overflow: 'hidden',
        borderColor: highlighted ? 'var(--accent)' : undefined,
        boxShadow: highlighted ? '0 0 0 1px var(--accent)' : undefined
      }}
    >
      <div
        style={{
          padding: '9px 12px',
          background: 'var(--panel)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13 }}>
          <TechIcon slug="prisma" size={16} />
          <span>{model.name}</span>
        </div>
        <span className={`pill ${model.indexes.length > 0 ? 'pill-pass' : 'pill-warn'}`}>
          {model.indexes.length} idx
        </span>
      </div>
      <div style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)', fontSize: 11 }}>
        {model.fields.map((f) => (
          <div key={f.name} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '2px 0' }}>
            <span>
              {f.isId ? 'PK ' : f.isUnique ? 'UQ ' : ''}
              {f.name}
            </span>
            {f.relationTo ? (
              <button
                onClick={() => onJumpModel(f.relationTo!)}
                title={`Focus ${f.relationTo} table`}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  fontSize: 'inherit',
                  color: 'var(--violet)',
                  textDecoration: 'underline'
                }}
              >
                {f.type}
              </button>
            ) : (
              <span style={{ color: 'var(--muted)' }}>{f.type}</span>
            )}
          </div>
        ))}
        {model.indexes.length > 0 ? (
          <div style={{ marginTop: 8, paddingTop: 6, borderTop: '1px solid var(--border)', fontSize: 10, color: 'var(--green)' }}>
            {model.indexes.join(' | ')}
          </div>
        ) : null}
      </div>
    </div>
  );
}

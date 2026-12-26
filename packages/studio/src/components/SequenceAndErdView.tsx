import React, { useState } from 'react';
import type { CommitSnapshot } from '@specpulse/schema';
import type { StudioTheme } from '../themes/themeRegistry.js';
import { TechIcon } from '../icons/TechIcon.js';
import { SequenceDiagramCanvas } from './SequenceDiagramCanvas.js';

export const SequenceAndErdView: React.FC<{
  snapshot: CommitSnapshot;
  theme: StudioTheme;
  mode: 'sequence' | 'erd';
}> = ({ snapshot, theme, mode }) => {
  const [selectedSeqIdx, setSelectedSeqIdx] = useState(0);

  if (mode === 'sequence') {
    const flow = snapshot.sequences[selectedSeqIdx];
    return (
      <div style={{ padding: '20px 20px 76px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="sub-toolbar">
          {snapshot.sequences.map((seq, i) => (
            <button
              key={seq.id}
              className={`btn ${i === selectedSeqIdx ? 'active' : ''}`}
              onClick={() => setSelectedSeqIdx(i)}
            >
              {seq.entrypoint}
            </button>
          ))}
        </div>

        {!flow ? (
          <div className="card">No route or WebSocket sequence flows extracted in this snapshot.</div>
        ) : (
          <SequenceDiagramCanvas flow={flow} theme={theme} />
        )}

        {snapshot.states.length > 0 ? (
          <div className="card">
            <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 10 }}>State Lifecycles</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
              {snapshot.states.map((sm) => (
                <div
                  key={sm.id}
                  style={{
                    padding: 10,
                    border: '1px dashed var(--border-dashed)',
                    borderRadius: 8,
                    background: 'var(--panel)'
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 8, color: 'var(--violet)' }}>
                    {sm.entityName}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                    {sm.states.map((s, idx) => (
                      <React.Fragment key={s}>
                        <span className="pill pill-violet">{s}</span>
                        {idx < sm.states.length - 1 ? <span style={{ color: 'var(--accent)', fontWeight: 700 }}>→</span> : null}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div style={{ padding: '58px 20px 76px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
      {snapshot.dataModels.length === 0 ? (
        <div className="card">No Prisma models detected in this snapshot.</div>
      ) : (
        snapshot.dataModels.map((model) => (
          <div key={model.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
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
                  <span style={{ color: f.relationTo ? 'var(--violet)' : 'var(--muted)' }}>{f.type}</span>
                </div>
              ))}
              {model.indexes.length > 0 ? (
                <div style={{ marginTop: 8, paddingTop: 6, borderTop: '1px solid var(--border)', fontSize: 10, color: 'var(--green)' }}>
                  {model.indexes.join(' | ')}
                </div>
              ) : null}
            </div>
          </div>
        ))
      )}
    </div>
  );
};

import React, { useState } from 'react';
import type { CommitSnapshot } from '@specpulse/schema';
import { TechIcon } from '../icons/TechIcon.js';

export const SequenceAndErdView: React.FC<{
  snapshot: CommitSnapshot;
  mode: 'sequence' | 'erd';
}> = ({ snapshot, mode }) => {
  const [selectedSeqIdx, setSelectedSeqIdx] = useState(0);

  if (mode === 'sequence') {
    const flow = snapshot.sequences[selectedSeqIdx];
    return (
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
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
          <div className="card" style={{ padding: 18 }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 14 }}>{flow.entrypoint}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
              {flow.participants.map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 12px',
                    borderRadius: 8,
                    border: '1px dashed var(--border-dashed)',
                    background: 'var(--panel)'
                  }}
                >
                  <TechIcon slug={p.iconSlug ?? p.kind} size={18} />
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700 }}>{p.label}</div>
                    <div style={{ fontSize: 10, color: 'var(--muted)' }}>{p.kind}</div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {flow.hops.map((hop) => (
                <div
                  key={hop.step}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '32px 1fr auto',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: 'var(--panel)',
                    border: '1px solid var(--border)'
                  }}
                >
                  <span className="pill pill-accent">{hop.step}</span>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                      {hop.fromId} {hop.isAsync ? '-->>' : '->>'} {hop.toId}:{' '}
                      <span style={{ color: 'var(--accent)' }}>{hop.label}</span>
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>
                      {hop.filePath}:{hop.line}
                    </div>
                  </div>
                  {hop.guard ? <span className="pill pill-pass">{hop.guard}</span> : null}
                </div>
              ))}
            </div>
          </div>
        )}

        {snapshot.states.length > 0 ? (
          <div className="card">
            <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 10 }}>State Lifecycles</div>
            {snapshot.states.map((sm) => (
              <div key={sm.id} style={{ marginBottom: 10 }}>
                <div style={{ fontWeight: 600, fontSize: 12, marginBottom: 6 }}>{sm.entityName}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                  {sm.states.map((s, idx) => (
                    <React.Fragment key={s}>
                      <span className="pill pill-violet">{s}</span>
                      {idx < sm.states.length - 1 ? <span style={{ color: 'var(--muted)' }}>-&gt;</span> : null}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div style={{ padding: 20, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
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

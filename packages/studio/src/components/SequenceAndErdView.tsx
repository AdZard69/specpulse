import React, { useMemo, useState } from 'react';
import type { CommitSnapshot } from '@specpulse/schema';
import type { StudioTheme } from '../themes/themeRegistry.js';
import { SequenceDiagramCanvas } from './SequenceDiagramCanvas.js';
import { PrismaErdView } from './PrismaErdView.js';

export const SequenceAndErdView: React.FC<{
  snapshot: CommitSnapshot;
  theme: StudioTheme;
  mode: 'sequence' | 'erd';
}> = ({ snapshot, theme, mode }) => {
  const [selectedSeqId, setSelectedSeqId] = useState<string | null>(null);
  const [seqQuery, setSeqQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState<'ALL' | 'MUTATING' | 'GET' | 'WS'>('ALL');

  const filteredSequences = useMemo(() => {
    const q = seqQuery.trim().toLowerCase();
    return snapshot.sequences.filter((seq) => {
      const ep = seq.entrypoint.toUpperCase();
      if (methodFilter === 'GET' && !ep.startsWith('GET ')) return false;
      if (methodFilter === 'WS' && !ep.startsWith('WS ')) return false;
      if (methodFilter === 'MUTATING' && (ep.startsWith('GET ') || ep.startsWith('WS '))) return false;
      if (q && !seq.entrypoint.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [snapshot.sequences, seqQuery, methodFilter]);

  if (mode === 'erd') {
    return <PrismaErdView models={snapshot.dataModels} />;
  }

  const activeFlow =
    filteredSequences.find((s) => s.id === selectedSeqId) ?? filteredSequences[0] ?? null;

  return (
    <div style={{ padding: '20px 20px 76px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="sub-toolbar" style={{ alignItems: 'center' }}>
        <input
          type="text"
          placeholder="Search route / socket event..."
          value={seqQuery}
          onChange={(e) => setSeqQuery(e.target.value)}
          style={{
            width: 210,
            background: 'var(--panel)',
            color: 'var(--text)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: '5px 9px',
            fontSize: 12
          }}
        />
        {(['ALL', 'MUTATING', 'GET', 'WS'] as const).map((m) => (
          <button key={m} className={`btn ${methodFilter === m ? 'active' : ''}`} onClick={() => setMethodFilter(m)}>
            {m}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
        {filteredSequences.map((seq) => (
          <button
            key={seq.id}
            className={`btn ${activeFlow?.id === seq.id ? 'active' : ''}`}
            onClick={() => setSelectedSeqId(seq.id)}
          >
            {seq.entrypoint}
          </button>
        ))}
      </div>

      {!activeFlow ? (
        <div className="card">No route or WebSocket sequence flows match the current filter.</div>
      ) : (
        <SequenceDiagramCanvas flow={activeFlow} theme={theme} />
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
};

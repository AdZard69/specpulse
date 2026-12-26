import React, { useState } from 'react';
import type { ArchNode, ClassEntity, CommitSnapshot, SnapshotDiff } from '@specpulse/schema';

export type PanelMode = 'minimized' | 'normal' | 'maximized';

export const Sidebar: React.FC<{
  snapshots: CommitSnapshot[];
  selectedIdx: number;
  compareIdx: number | null;
  onSelectIdx: (idx: number) => void;
  onCompareIdx: (idx: number | null) => void;
  snapshot: CommitSnapshot;
  diff: SnapshotDiff | null;
  selectedNode: ArchNode | null;
  selectedClass: ClassEntity | null;
  panelMode: PanelMode;
  onChangeMode: (mode: PanelMode) => void;
}> = ({
  snapshots,
  selectedIdx,
  compareIdx,
  onSelectIdx,
  onCompareIdx,
  snapshot,
  diff,
  selectedNode,
  selectedClass,
  panelMode,
  onChangeMode
}) => {
  const [tab, setTab] = useState<'resolve' | 'findings' | 'decisions' | 'drills'>('resolve');

  if (panelMode === 'minimized') return null;

  const isWide = panelMode === 'maximized';

  return (
    <aside className="sidebar">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 12, color: 'var(--accent)', letterSpacing: '0.02em' }}>
          INSPECTOR &amp; COMMIT HISTORY
        </span>
        <div style={{ display: 'flex', gap: 5 }}>
          <button className="btn" title="Minimize side panel" onClick={() => onChangeMode('minimized')}>
            _
          </button>
          <button
            className="btn"
            title={isWide ? 'Restore side panel' : 'Maximize side panel'}
            onClick={() => onChangeMode(isWide ? 'normal' : 'maximized')}
          >
            {isWide ? '◫' : '⛶'}
          </button>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontWeight: 700, fontSize: 12.5 }}>Git Commit Time-Slider</span>
          {snapshot.githubUrl ? (
            <a href={snapshot.githubUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', fontSize: 11 }}>
              GitHub Commit
            </a>
          ) : null}
        </div>
        <input
          type="range"
          min={0}
          max={Math.max(0, snapshots.length - 1)}
          value={selectedIdx}
          onChange={(e) => onSelectIdx(Number(e.target.value))}
          style={{ width: '100%' }}
        />
        <div style={{ fontSize: 11.5, marginTop: 4, fontWeight: 600 }}>
          [{snapshot.commitSha.slice(0, 7)}] {snapshot.summary.intent}
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
          <span className="pill">{snapshot.summary.moduleCount} files</span>
          <span className="pill">{snapshot.summary.totalLoc} LOC</span>
          <span className={`pill ${snapshot.summary.complexityScore > 40 ? 'pill-warn' : 'pill-pass'}`}>
            Score {snapshot.summary.complexityScore}
          </span>
          {diff ? (
            <span className={`pill ${diff.complexityDelta <= 0 ? 'pill-pass' : 'pill-fail'}`}>
              Delta {diff.complexityDelta > 0 ? `+${diff.complexityDelta}` : diff.complexityDelta}
            </span>
          ) : null}
        </div>
        {snapshots.length > 1 ? (
          <div style={{ marginTop: 8, fontSize: 11, color: 'var(--muted)' }}>
            Compare vs:{' '}
            <select
              value={compareIdx ?? ''}
              onChange={(e) => onCompareIdx(e.target.value === '' ? null : Number(e.target.value))}
              style={{ background: 'var(--panel)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 6 }}
            >
              <option value="">None</option>
              {snapshots.map((s, idx) => (
                <option key={s.commitSha} value={idx} disabled={idx === selectedIdx}>
                  {s.commitSha.slice(0, 7)} — {s.summary.intent.slice(0, 24)}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {selectedClass || selectedNode ? (
        <div className="card">
          <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 4 }}>
            Inspector: {selectedClass?.name ?? selectedNode?.label}
          </div>
          <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>
            {(selectedClass?.filePath ?? selectedNode?.filePath) || 'Infrastructure'}
            {selectedClass?.lineStart ? `:${selectedClass.lineStart}` : ''}
          </div>
          {selectedClass?.patternTag ? (
            <div style={{ marginTop: 6 }}>
              <span className="pill pill-violet">Pattern: {selectedClass.patternTag}</span>
            </div>
          ) : null}
        </div>
      ) : null}

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button className={`btn ${tab === 'resolve' ? 'active' : ''}`} onClick={() => setTab('resolve')}>
          Resolve Next ({snapshot.refactorSlices.length})
        </button>
        <button className={`btn ${tab === 'findings' ? 'active' : ''}`} onClick={() => setTab('findings')}>
          Rules ({snapshot.findings.length})
        </button>
        <button className={`btn ${tab === 'decisions' ? 'active' : ''}`} onClick={() => setTab('decisions')}>
          Cards ({snapshot.decisions.length})
        </button>
        <button className={`btn ${tab === 'drills' ? 'active' : ''}`} onClick={() => setTab('drills')}>
          Drills ({snapshot.drills.length})
        </button>
      </div>

      <div className={isWide ? 'sidebar-grid' : undefined} style={!isWide ? { display: 'flex', flexDirection: 'column', gap: 10 } : undefined}>
        {tab === 'resolve' &&
          (snapshot.refactorSlices.length === 0 ? (
            <div className="card"><span className="pill pill-pass">Clean — no untangling slices queued</span></div>
          ) : (
            snapshot.refactorSlices.map((slice, idx) => (
              <div key={slice.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <strong style={{ fontSize: 12 }}>#{idx + 1} {slice.title}</strong>
                  <span className={`pill ${slice.estimatedBlastRadius === 'high' ? 'pill-fail' : 'pill-warn'}`}>
                    {slice.estimatedBlastRadius} risk
                  </span>
                </div>
                {slice.expectedPattern ? (
                  <div style={{ marginTop: 5 }}><span className="pill pill-violet">{slice.expectedPattern}</span></div>
                ) : null}
                <ul style={{ margin: '8px 0 0', paddingLeft: 16, fontSize: 11.5, color: 'var(--muted)' }}>
                  {slice.steps.map((st, i) => <li key={i} style={{ marginBottom: 4 }}>{st}</li>)}
                </ul>
              </div>
            ))
          ))}

        {tab === 'findings' &&
          snapshot.findings.map((f) => (
            <div key={f.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span className={`pill ${f.severity === 'FAIL' ? 'pill-fail' : 'pill-warn'}`}>{f.ruleId} {f.severity}</span>
                <span style={{ fontSize: 10.5, fontFamily: 'var(--font-mono)', color: 'var(--muted)' }}>
                  {f.filePath}:{f.lineNumber}
                </span>
              </div>
              <div style={{ fontSize: 12, fontWeight: 600 }}>{f.message}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>Fix: {f.fixHint}</div>
            </div>
          ))}

        {tab === 'decisions' &&
          snapshot.decisions.map((d) => (
            <div key={d.id} className="card">
              <span className="pill pill-accent">{d.patternName}</span>
              <div style={{ fontSize: 12, fontWeight: 700, marginTop: 6 }}>Problem: {d.problem}</div>
              <div style={{ fontSize: 11.5, marginTop: 4, color: 'var(--green)' }}>Solution: {d.solution}</div>
              <div style={{ fontSize: 11, marginTop: 4, color: 'var(--muted)' }}>Tradeoff: {d.tradeoff}</div>
              <div style={{ fontSize: 11, marginTop: 4, color: 'var(--amber)' }}>At 10x Scale: {d.failureAt10x}</div>
            </div>
          ))}

        {tab === 'drills' &&
          snapshot.drills.map((q) => (
            <div key={q.id} className="card">
              <span className="pill pill-violet">{q.topicTag}</span>
              <div style={{ fontSize: 12, marginTop: 6 }}>{q.question}</div>
            </div>
          ))}
      </div>
    </aside>
  );
};

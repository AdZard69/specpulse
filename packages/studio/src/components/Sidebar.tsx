import React, { useState } from 'react';
import type { ArchNode, ClassEntity, CommitSnapshot, SnapshotDiff } from '@specpulse/schema';
import { buildMarkdownReport, downloadSnapshotJson } from '../utils/exportReport.js';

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
  const [tab, setTab] = useState<'resolve' | 'findings' | 'decisions'>('resolve');
  const [sevFilter, setSevFilter] = useState<'ALL' | 'FAIL' | 'WARN'>('ALL');
  const [ruleFilter, setRuleFilter] = useState<string>('ALL');
  const [findingQuery, setFindingQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyText = (key: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1200);
  };

  const inspectedPath = (selectedClass?.filePath ?? selectedNode?.filePath) || '';
  const inspectedLoc = inspectedPath
    ? `${inspectedPath}${selectedClass?.lineStart ? `:${selectedClass.lineStart}` : ''}`
    : '';
  const inspectedFindings = inspectedPath
    ? snapshot.findings.filter((f) => f.filePath === inspectedPath)
    : [];
  const ruleIds = Array.from(new Set(snapshot.findings.map((f) => f.ruleId))).sort();
  const qLower = findingQuery.trim().toLowerCase();
  const filteredFindings = snapshot.findings.filter((f) => {
    if (sevFilter !== 'ALL' && f.severity !== sevFilter) return false;
    if (ruleFilter !== 'ALL' && f.ruleId !== ruleFilter) return false;
    if (qLower) {
      const hay = `${f.ruleId} ${f.filePath} ${f.message} ${f.fixHint}`.toLowerCase();
      if (!hay.includes(qLower)) return false;
    }
    return true;
  });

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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 6 }}>
          <span style={{ fontWeight: 700, fontSize: 12.5 }}>Git Commit Time-Slider</span>
          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            <button className="btn" style={{ padding: '2px 6px', fontSize: 10 }} onClick={() => copyText('md-report', buildMarkdownReport(snapshot))} title="Copy Markdown architecture audit for PRs or issues">
              {copiedKey === 'md-report' ? 'Copied' : 'Copy MD'}
            </button>
            <button className="btn" style={{ padding: '2px 6px', fontSize: 10 }} onClick={() => downloadSnapshotJson(snapshot)} title="Download CommitSnapshot JSON">
              JSON
            </button>
            {snapshot.githubUrl ? (
              <a href={snapshot.githubUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', fontSize: 11, marginLeft: 4 }}>
                Commit
              </a>
            ) : null}
          </div>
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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <span style={{ fontWeight: 700, fontSize: 12 }}>
              Inspector: {selectedClass?.name ?? selectedNode?.label}
            </span>
            {inspectedLoc ? (
              <button className="btn" style={{ padding: '2px 7px', fontSize: 10 }} onClick={() => copyText('insp', inspectedLoc)}>
                {copiedKey === 'insp' ? 'Copied' : 'Copy path'}
              </button>
            ) : null}
          </div>
          <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--accent)', wordBreak: 'break-all' }}>
            {inspectedLoc || 'Infrastructure'}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            {selectedClass?.patternTag ? (
              <span className="pill pill-violet">Pattern: {selectedClass.patternTag}</span>
            ) : null}
            {selectedNode?.loc ? <span className="pill">{selectedNode.loc} LOC</span> : null}
            {selectedClass ? <span className="pill">{selectedClass.methods.length} methods</span> : null}
            {inspectedFindings.length > 0 ? (
              <span className="pill pill-fail">{inspectedFindings.length} rule hits</span>
            ) : null}
          </div>
          {inspectedFindings.length > 0 ? (
            <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {inspectedFindings.slice(0, 3).map((f) => (
                <div key={f.id} style={{ fontSize: 10.5, color: 'var(--muted)', borderTop: '1px solid var(--border)', paddingTop: 4 }}>
                  <strong style={{ color: f.severity === 'FAIL' ? 'var(--red)' : 'var(--amber)' }}>{f.ruleId}</strong>: {f.message}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button className={`btn ${tab === 'resolve' ? 'active' : ''}`} onClick={() => setTab('resolve')}>
          Resolve Next ({snapshot.refactorSlices.length})
        </button>
        <button className={`btn ${tab === 'findings' ? 'active' : ''}`} onClick={() => setTab('findings')}>
          Rules ({filteredFindings.length}/{snapshot.findings.length})
        </button>
        <button className={`btn ${tab === 'decisions' ? 'active' : ''}`} onClick={() => setTab('decisions')}>
          Cards ({snapshot.decisions.length})
        </button>
      </div>

      <div className={isWide ? 'sidebar-grid' : undefined} style={!isWide ? { display: 'flex', flexDirection: 'column', gap: 10 } : undefined}>
        {tab === 'resolve' &&
          (snapshot.refactorSlices.length === 0 ? (
            <div className="card"><span className="pill pill-pass">Clean — no untangling slices queued</span></div>
          ) : (
            snapshot.refactorSlices.map((slice, idx) => {
              const sliceText = `#${idx + 1} ${slice.title} (${slice.estimatedBlastRadius} risk)\n${slice.steps.map((st) => `- ${st}`).join('\n')}`;
              return (
                <div key={slice.id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: 12 }}>#{idx + 1} {slice.title}</strong>
                    <span className={`pill ${slice.estimatedBlastRadius === 'high' ? 'pill-fail' : 'pill-warn'}`}>
                      {slice.estimatedBlastRadius} risk
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 5, gap: 6 }}>
                    {slice.expectedPattern ? <span className="pill pill-violet">{slice.expectedPattern}</span> : <span />}
                    <button className="btn" style={{ padding: '2px 7px', fontSize: 10 }} onClick={() => copyText(slice.id, sliceText)}>
                      {copiedKey === slice.id ? 'Copied' : 'Copy slice'}
                    </button>
                  </div>
                  <ul style={{ margin: '8px 0 0', paddingLeft: 16, fontSize: 11.5, color: 'var(--muted)' }}>
                    {slice.steps.map((st, i) => <li key={i} style={{ marginBottom: 4 }}>{st}</li>)}
                  </ul>
                </div>
              );
            })
          ))}

        {tab === 'findings' && (
          <>
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <input
                type="text"
                value={findingQuery}
                onChange={(e) => setFindingQuery(e.target.value)}
                placeholder="Filter rule, file, message..."
                style={{ width: '100%', padding: '5px 8px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', fontSize: 11.5 }}
              />
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                {(['ALL', 'FAIL', 'WARN'] as const).map((s) => (
                  <button key={s} className={`btn ${sevFilter === s ? 'active' : ''}`} style={{ padding: '2px 7px', fontSize: 10.5 }} onClick={() => setSevFilter(s)}>
                    {s}
                  </button>
                ))}
                <select
                  value={ruleFilter}
                  onChange={(e) => setRuleFilter(e.target.value)}
                  style={{ marginLeft: 'auto', padding: '2px 6px', fontSize: 10.5, borderRadius: 6, background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--border)' }}
                >
                  <option value="ALL">All rules</option>
                  {ruleIds.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>
            {filteredFindings.length === 0 ? (
              <div className="card"><span className="pill pill-pass">No matching findings</span></div>
            ) : (
              filteredFindings.map((f) => {
                const loc = `${f.filePath}:${f.lineNumber}`;
                return (
                  <div key={f.id} className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <span className={`pill ${f.severity === 'FAIL' ? 'pill-fail' : 'pill-warn'}`}>{f.ruleId} {f.severity}</span>
                      <button className="btn" style={{ padding: '2px 6px', fontSize: 10 }} onClick={() => copyText(f.id, loc)} title={`Copy ${loc}`}>
                        {copiedKey === f.id ? 'Copied' : 'Copy loc'}
                      </button>
                    </div>
                    <div style={{ fontSize: 10.5, fontFamily: 'var(--font-mono)', color: 'var(--accent)', marginBottom: 4, wordBreak: 'break-all' }}>{loc}</div>
                    <div style={{ fontSize: 12, fontWeight: 600 }}>{f.message}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>Fix: {f.fixHint}</div>
                  </div>
                );
              })
            )}
          </>
        )}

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
      </div>
    </aside>
  );
};

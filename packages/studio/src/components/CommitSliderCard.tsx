import React, { useState } from 'react';
import type { CommitSnapshot, SnapshotDiff } from '@specpulse/schema';
import { buildMarkdownReport, downloadSnapshotJson } from '../utils/exportReport.js';
import { githubCompareUrl, type GitHistoryResponse } from '../utils/gitHistoryApi.js';

export const CommitSliderCard: React.FC<{
  snapshots: CommitSnapshot[];
  selectedIdx: number;
  compareIdx: number | null;
  onSelectIdx: (idx: number) => void;
  onCompareIdx: (idx: number | null) => void;
  snapshot: CommitSnapshot;
  compareSnapshot: CommitSnapshot | null;
  diff: SnapshotDiff | null;
  gitHistory: GitHistoryResponse | null;
  analyzingHistory: boolean;
  onAnalyzeHistory: (payload: { count?: number; shas?: string[] }) => Promise<void>;
}> = ({
  snapshots,
  selectedIdx,
  compareIdx,
  onSelectIdx,
  onCompareIdx,
  snapshot,
  compareSnapshot,
  diff,
  gitHistory,
  analyzingHistory,
  onAnalyzeHistory
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showLog, setShowLog] = useState(false);

  const copyText = (key: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1200);
  };

  const compareUrl = githubCompareUrl(compareSnapshot, snapshot);
  const repoUrl = gitHistory?.repoUrl;
  const unanalyzedCount = gitHistory?.commits.filter((c) => !c.analyzed).length ?? 0;

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 6, flexWrap: 'wrap' }}>
        <span style={{ fontWeight: 700, fontSize: 12.5 }}>Git &amp; GitHub Time-Slider</span>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <button className="btn" style={{ padding: '2px 6px', fontSize: 10 }} onClick={() => copyText('md', buildMarkdownReport(snapshot))} title="Copy Markdown audit report">
            {copiedKey === 'md' ? 'Copied' : 'Copy MD'}
          </button>
          <button className="btn" style={{ padding: '2px 6px', fontSize: 10 }} onClick={() => downloadSnapshotJson(snapshot)} title="Download CommitSnapshot JSON">
            JSON
          </button>
          {repoUrl ? (
            <a href={repoUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', fontSize: 10.5, fontWeight: 600 }}>
              Repo ↗
            </a>
          ) : null}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button className="btn" style={{ padding: '2px 7px', fontSize: 11 }} disabled={selectedIdx <= 0} onClick={() => onSelectIdx(Math.max(0, selectedIdx - 1))}>
          ◀
        </button>
        <input
          type="range"
          min={0}
          max={Math.max(0, snapshots.length - 1)}
          value={selectedIdx}
          onChange={(e) => onSelectIdx(Number(e.target.value))}
          style={{ flex: 1 }}
        />
        <button className="btn" style={{ padding: '2px 7px', fontSize: 11 }} disabled={selectedIdx >= snapshots.length - 1} onClick={() => onSelectIdx(Math.min(snapshots.length - 1, selectedIdx + 1))}>
          ▶
        </button>
        <span className="pill" style={{ fontSize: 10 }}>{selectedIdx + 1}/{snapshots.length}</span>
      </div>

      <div style={{ fontSize: 11.5, marginTop: 6, fontWeight: 600 }}>
        [{snapshot.commitSha.slice(0, 7)}] {snapshot.summary.intent}
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4, fontSize: 10.5 }}>
        {snapshot.githubUrl ? (
          <a href={snapshot.githubUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>
            Commit ↗
          </a>
        ) : null}
        {compareUrl ? (
          <a href={compareUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--green)' }}>
            Compare Diff on GitHub ↗
          </a>
        ) : null}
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
        <div style={{ marginTop: 8, fontSize: 11, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>Compare vs:</span>
          <select
            value={compareIdx ?? ''}
            onChange={(e) => onCompareIdx(e.target.value === '' ? null : Number(e.target.value))}
            style={{ flex: 1, minWidth: 0, background: 'var(--panel)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 6, padding: '2px 5px', fontSize: 11 }}
          >
            <option value="">None</option>
            {snapshots.map((s, idx) => (
              <option key={s.commitSha} value={idx} disabled={idx === selectedIdx}>
                {s.commitSha.slice(0, 7)} — {s.summary.intent.slice(0, 26)}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {gitHistory && gitHistory.commits.length > 0 ? (
        <div style={{ marginTop: 8, borderTop: '1px solid var(--border)', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <button className="btn" style={{ padding: '3px 8px', fontSize: 10.5 }} onClick={() => setShowLog((v) => !v)}>
              {showLog ? 'Hide Git Log ▴' : `GitHub Commits (${gitHistory.commits.length}) ▾`}
            </button>
            {unanalyzedCount > 0 ? (
              <button
                className="btn active"
                disabled={analyzingHistory}
                style={{ padding: '3px 8px', fontSize: 10.5 }}
                onClick={() => void onAnalyzeHistory({ count: 5 })}
              >
                {analyzingHistory ? 'Analyzing...' : 'Analyze Last 5'}
              </button>
            ) : null}
          </div>

          {showLog ? (
            <div style={{ maxHeight: 170, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 5 }}>
              {gitHistory.commits.map((c) => {
                const snapIdx = snapshots.findIndex((s) => s.commitSha === c.sha);
                return (
                  <div key={c.sha} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, fontSize: 10.5, borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)', fontSize: 10 }}>
                        {c.shortSha}{' '}
                        {c.githubUrl ? (
                          <a href={c.githubUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--muted)' }}>
                            ↗
                          </a>
                        ) : null}
                      </div>
                      <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.message}</div>
                    </div>
                    {snapIdx >= 0 ? (
                      <button
                        className={`btn ${snapIdx === selectedIdx ? 'active' : ''}`}
                        style={{ padding: '2px 6px', fontSize: 10 }}
                        onClick={() => onSelectIdx(snapIdx)}
                      >
                        View
                      </button>
                    ) : (
                      <button
                        className="btn"
                        disabled={analyzingHistory}
                        style={{ padding: '2px 6px', fontSize: 10 }}
                        onClick={() => void onAnalyzeHistory({ shas: [c.sha] })}
                      >
                        + Analyze
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

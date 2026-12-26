import React, { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { diffSnapshots, type ArchNode, type ClassEntity, type CommitSnapshot } from '@specpulse/schema';
import { HldCanvas } from './components/HldCanvas.js';
import { UmlCanvas } from './components/UmlCanvas.js';
import { SequenceAndErdView } from './components/SequenceAndErdView.js';
import { MermaidAndTemplatesView } from './components/MermaidAndTemplatesView.js';
import { LegendOverlay } from './components/LegendOverlay.js';
import { LeftInspectorPanel } from './components/LeftInspectorPanel.js';
import { Sidebar, type PanelMode } from './components/Sidebar.js';
import { ThemeStudioModal } from './components/ThemeStudioModal.js';
import {
  getThemeById, getThemeCssVars, isLightTheme, loadStudioPrefs, saveStudioPrefs, type StudioPrefs
} from './themes/themeRegistry.js';
import {
  fetchGitHistory, sortSnapshotsChronological, triggerHistoryAnalyze, type GitHistoryResponse
} from './utils/gitHistoryApi.js';
import { DEMO_SNAPSHOTS } from './data/demoSnapshots.js';

type ViewTab = 'hld' | 'coupling' | 'uml' | 'sequence' | 'erd' | 'mermaid' | 'templates';

const VIEW_TABS: Array<[ViewTab, string]> = [
  ['hld', 'Zoom 0: HLD'],
  ['coupling', 'Zoom 1: Coupling'],
  ['uml', 'Zoom 2: OOP / UML'],
  ['sequence', 'Sequence'],
  ['erd', 'Prisma ERD'],
  ['mermaid', 'Mermaid Lenses'],
  ['templates', 'SVG Templates']
];

export const App: React.FC = () => {
  const [snapshots, setSnapshots] = useState<CommitSnapshot[]>(DEMO_SNAPSHOTS);
  const [selectedIdx, setSelectedIdx] = useState(DEMO_SNAPSHOTS.length - 1);
  const [compareIdx, setCompareIdx] = useState<number | null>(DEMO_SNAPSHOTS.length > 1 ? 0 : null);
  const [viewTab, setViewTab] = useState<ViewTab>('hld');
  const [prefs, setPrefs] = useState<StudioPrefs>(loadStudioPrefs);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [topPanel, setTopPanel] = useState<PanelMode>('normal');
  const [leftPanel, setLeftPanel] = useState<PanelMode>('minimized');
  const [sidePanel, setSidePanel] = useState<PanelMode>('normal');
  const [selectedNode, setSelectedNode] = useState<ArchNode | null>(null);
  const [selectedClass, setSelectedClass] = useState<ClassEntity | null>(null);
  const [gitHistory, setGitHistory] = useState<GitHistoryResponse | null>(null);
  const [analyzingHistory, setAnalyzingHistory] = useState(false);

  const pickNode = useCallback((node: ArchNode) => {
    setSelectedNode(node);
    setSelectedClass(null);
    setLeftPanel((m) => (m === 'maximized' ? 'maximized' : 'normal'));
  }, []);

  const pickClass = useCallback((cls: ClassEntity) => {
    setSelectedClass(cls);
    setSelectedNode(null);
    setLeftPanel((m) => (m === 'maximized' ? 'maximized' : 'normal'));
  }, []);

  const handleAnalyzeHistory = useCallback(async (payload: { count?: number; shas?: string[] }) => {
    setAnalyzingHistory(true);
    const updated = await triggerHistoryAnalyze(payload);
    const freshCommits = await fetchGitHistory();
    if (freshCommits) setGitHistory(freshCommits);
    if (updated && updated.length > 0) {
      setSnapshots(updated);
      setSelectedIdx(updated.length - 1);
      setCompareIdx(updated.length > 1 ? updated.length - 2 : null);
    }
    setAnalyzingHistory(false);
  }, []);

  const activeTheme = useMemo(() => getThemeById(prefs.themeId), [prefs.themeId]);
  const themeVars = useMemo(() => getThemeCssVars(activeTheme, prefs), [activeTheme, prefs]);
  const themeStyle = themeVars as React.CSSProperties;

  useLayoutEffect(() => {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(themeVars)) {
      root.style.setProperty(k, v);
    }
    root.style.colorScheme = isLightTheme(activeTheme) ? 'light' : 'dark';
  }, [activeTheme, themeVars]);

  const updatePrefs = useCallback((patch: Partial<StudioPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveStudioPrefs(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setThemeModalOpen(false);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const idx = Number(e.key);
      if (idx >= 1 && idx <= VIEW_TABS.length) {
        setViewTab(VIEW_TABS[idx - 1][0]);
      } else if (e.key === 't' || e.key === 'T') {
        setThemeModalOpen((open) => !open);
      } else if (e.key === ']') {
        setSidePanel((m) => (m === 'minimized' ? 'normal' : 'minimized'));
      } else if (e.key === '/') {
        e.preventDefault();
        const searchEl = document.querySelector<HTMLInputElement>('main input[type="text"], .sidebar input[type="text"]');
        searchEl?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    let active = true;
    const loadSnapshots = async () => {
      try {
        const [snapRes, commitsData] = await Promise.all([fetch('/api/snapshots'), fetchGitHistory()]);
        if (active && commitsData) setGitHistory(commitsData);
        if (!snapRes.ok) return;
        const data = (await snapRes.json()) as { snapshots?: CommitSnapshot[] };
        if (active && Array.isArray(data.snapshots) && data.snapshots.length > 0) {
          const ordered = sortSnapshotsChronological(data.snapshots);
          setSnapshots(ordered);
          setSelectedIdx(ordered.length - 1);
          setCompareIdx(ordered.length > 1 ? ordered.length - 2 : null);
        }
      } catch {
        // Standalone mode keeps built-in demo snapshots
      }
    };
    loadSnapshots();

    const events = new EventSource('/api/events');
    events.onmessage = () => loadSnapshots();
    events.onerror = () => events.close();

    return () => {
      active = false;
      events.close();
    };
  }, []);

  const currentSnapshot = snapshots[Math.min(selectedIdx, snapshots.length - 1)] ?? DEMO_SNAPSHOTS[0];
  const compareSnapshot = compareIdx !== null ? (snapshots[compareIdx] ?? null) : null;
  const diff = useMemo(
    () =>
      compareSnapshot && compareSnapshot.commitSha !== currentSnapshot.commitSha
        ? diffSnapshots(compareSnapshot, currentSnapshot)
        : null,
    [compareSnapshot, currentSnapshot]
  );

  const hasSelection = Boolean(selectedNode || selectedClass);
  const shellRows = topPanel === 'minimized' ? '0px 1fr' : 'auto 1fr';
  const workCols =
    leftPanel === 'maximized' && hasSelection
      ? '1fr 0px 0px'
      : sidePanel === 'maximized'
        ? '0px 0px 1fr'
        : `${leftPanel === 'normal' && hasSelection ? '340px' : '0px'} 1fr ${sidePanel === 'normal' ? '370px' : '0px'}`;
  const isSketch = activeTheme.category === 'sketch' || prefs.radiusStyle === 'sketch';
  const showCenter = !(leftPanel === 'maximized' && hasSelection) && sidePanel !== 'maximized';

  return (
    <div className="studio-shell" data-sketch={isSketch} style={{ ...themeStyle, gridTemplateRows: shellRows }}>
      {topPanel !== 'minimized' ? (
        <header className="topbar">
          <div className="topbar-row">
            <strong style={{ fontSize: 15, letterSpacing: '-0.02em', color: 'var(--accent)', whiteSpace: 'nowrap' }}>
              SpecPulse
            </strong>

            <nav style={{ display: 'flex', gap: 6, flexWrap: topPanel === 'maximized' ? 'wrap' : 'nowrap' }}>
              {VIEW_TABS.map(([id, label]) => (
                <button key={id} className={`btn ${viewTab === id ? 'active' : ''}`} onClick={() => setViewTab(id)}>
                  {label}
                </button>
              ))}
            </nav>

            <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
              <button className="btn" title="Minimize top bar" onClick={() => setTopPanel('minimized')}>
                _
              </button>
              <button
                className="btn"
                title={topPanel === 'maximized' ? 'Compact top bar' : 'Expand top bar'}
                onClick={() => setTopPanel(topPanel === 'maximized' ? 'normal' : 'maximized')}
              >
                {topPanel === 'maximized' ? '◫' : '⛶'}
              </button>
            </div>
          </div>

          {topPanel === 'maximized' ? (
            <div className="topbar-row" style={{ borderTop: '1px solid var(--border)', paddingTop: 6, fontSize: 12 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="pill pill-accent">Branch: {currentSnapshot.branch}</span>
                <span className="pill">SHA: {currentSnapshot.commitSha.slice(0, 7)}</span>
                <span className="pill">{currentSnapshot.summary.moduleCount} modules</span>
                <span className="pill">{currentSnapshot.classes.length} OOP classes</span>
                <span className="pill">{currentSnapshot.dataModels.length} models</span>
                <span className="pill pill-fail">{currentSnapshot.refactorSlices.length} hotspots</span>
              </div>
              <span style={{ color: 'var(--muted)' }}>{currentSnapshot.summary.intent}</span>
            </div>
          ) : null}
        </header>
      ) : (
        <div />
      )}

      <div className="workspace" style={{ gridTemplateColumns: workCols }}>
        {topPanel === 'minimized' ? (
          <button
            className="btn active floating-restore"
            style={{ top: 10, left: '50%', transform: 'translateX(-50%)' }}
            onClick={() => setTopPanel('normal')}
          >
            SpecPulse ▾
          </button>
        ) : null}

        <LeftInspectorPanel
          snapshot={currentSnapshot}
          selectedNode={selectedNode}
          selectedClass={selectedClass}
          panelMode={leftPanel}
          onChangeMode={setLeftPanel}
          onSelectNode={pickNode}
          onSelectClass={pickClass}
          onClear={() => { setSelectedNode(null); setSelectedClass(null); setLeftPanel('minimized'); }}
        />

        <main className="main-pane">
          {showCenter ? (
            <div style={{ position: 'absolute', top: 12, right: 14, zIndex: 35, display: 'flex', gap: 6, alignItems: 'center' }}>
              <button className="btn" onClick={() => setThemeModalOpen(true)} title="Open Theme & Developer UX Studio">
                <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 99, background: activeTheme.tokens.accent, marginRight: 6 }} />
                Theme: {activeTheme.name}
              </button>
              {sidePanel === 'minimized' ? (
                <button className="btn active" onClick={() => setSidePanel('normal')}>
                  ◀ Panel ({currentSnapshot.refactorSlices.length})
                </button>
              ) : null}
            </div>
          ) : null}

          {showCenter && leftPanel === 'minimized' && hasSelection ? (
            <button className="btn active legend-floating" style={{ bottom: 14, left: 56 }} onClick={() => setLeftPanel('normal')} title="Open selected element details">
              ▸ {selectedClass?.name ?? selectedNode?.label}
            </button>
          ) : null}

          <div className="main-scroll">
            {showCenter && (viewTab === 'hld' || viewTab === 'coupling') && (
              <HldCanvas snapshot={currentSnapshot} diff={diff} mode={viewTab} gridStyle={prefs.gridStyle} animateEdges={prefs.animateEdges} theme={activeTheme} onSelectNode={pickNode} />
            )}
            {showCenter && viewTab === 'uml' && (
              <UmlCanvas snapshot={currentSnapshot} diff={diff} gridStyle={prefs.gridStyle} theme={activeTheme} onSelectClass={pickClass} />
            )}
            {showCenter && (viewTab === 'sequence' || viewTab === 'erd') && (
              <SequenceAndErdView snapshot={currentSnapshot} theme={activeTheme} mode={viewTab} />
            )}
            {showCenter && (viewTab === 'mermaid' || viewTab === 'templates') && (
              <MermaidAndTemplatesView snapshot={currentSnapshot} theme={activeTheme} mode={viewTab} />
            )}
          </div>
          {showCenter ? <LegendOverlay viewTab={viewTab} /> : null}
        </main>

        <Sidebar
          snapshots={snapshots} selectedIdx={selectedIdx} compareIdx={compareIdx}
          onSelectIdx={setSelectedIdx} onCompareIdx={setCompareIdx}
          snapshot={currentSnapshot} compareSnapshot={compareSnapshot} diff={diff}
          gitHistory={gitHistory} analyzingHistory={analyzingHistory}
          onAnalyzeHistory={handleAnalyzeHistory}
          panelMode={leftPanel === 'maximized' && hasSelection ? 'minimized' : sidePanel}
          onChangeMode={setSidePanel}
        />
      </div>

      <ThemeStudioModal open={themeModalOpen} prefs={prefs} onUpdatePrefs={updatePrefs} onClose={() => setThemeModalOpen(false)} />
    </div>
  );
};

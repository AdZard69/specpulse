import React, { useEffect, useMemo, useState } from 'react';
import { diffSnapshots, type ArchNode, type ClassEntity, type CommitSnapshot } from '@specpulse/schema';
import { HldCanvas } from './components/HldCanvas.js';
import { UmlCanvas } from './components/UmlCanvas.js';
import { SequenceAndErdView } from './components/SequenceAndErdView.js';
import { MermaidAndTemplatesView } from './components/MermaidAndTemplatesView.js';
import { LegendOverlay } from './components/LegendOverlay.js';
import { Sidebar, type PanelMode } from './components/Sidebar.js';
import { DEMO_SNAPSHOTS } from './data/demoSnapshots.js';

type ViewTab = 'hld' | 'coupling' | 'uml' | 'sequence' | 'erd' | 'mermaid' | 'templates';
type Skin = 'jubi-obito' | 'bytebytego-dark' | 'clean-light' | 'sketch';

const VIEW_TABS: Array<[ViewTab, string]> = [
  ['hld', 'Zoom 0: HLD'],
  ['coupling', 'Zoom 1: Coupling'],
  ['uml', 'Zoom 2: OOP / UML'],
  ['sequence', 'Sequence'],
  ['erd', 'Prisma ERD'],
  ['mermaid', 'Mermaid Lenses'],
  ['templates', 'SVG Templates']
];

const SKINS: Array<[Skin, string]> = [
  ['jubi-obito', 'JubiObito'],
  ['bytebytego-dark', 'Dark'],
  ['clean-light', 'Light'],
  ['sketch', 'Sketch']
];

export const App: React.FC = () => {
  const [snapshots, setSnapshots] = useState<CommitSnapshot[]>(DEMO_SNAPSHOTS);
  const [selectedIdx, setSelectedIdx] = useState(DEMO_SNAPSHOTS.length - 1);
  const [compareIdx, setCompareIdx] = useState<number | null>(DEMO_SNAPSHOTS.length > 1 ? 0 : null);
  const [viewTab, setViewTab] = useState<ViewTab>('hld');
  const [skin, setSkin] = useState<Skin>('jubi-obito');
  const [topPanel, setTopPanel] = useState<PanelMode>('normal');
  const [sidePanel, setSidePanel] = useState<PanelMode>('normal');
  const [selectedNode, setSelectedNode] = useState<ArchNode | null>(null);
  const [selectedClass, setSelectedClass] = useState<ClassEntity | null>(null);
  const [isLiveMode, setIsLiveMode] = useState(false);

  useEffect(() => {
    let active = true;
    const loadSnapshots = async () => {
      try {
        const res = await fetch('/api/snapshots');
        if (!res.ok) return;
        const data = (await res.json()) as { snapshots?: CommitSnapshot[] };
        if (active && Array.isArray(data.snapshots) && data.snapshots.length > 0) {
          setSnapshots(data.snapshots);
          setSelectedIdx(0);
          setCompareIdx(data.snapshots.length > 1 ? 1 : null);
          setIsLiveMode(true);
        }
      } catch {
        // Standalone mode cleanly keeps built-in demo snapshots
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
    () => (compareSnapshot && compareSnapshot.commitSha !== currentSnapshot.commitSha ? diffSnapshots(compareSnapshot, currentSnapshot) : null),
    [compareSnapshot, currentSnapshot]
  );

  const shellRows = topPanel === 'minimized' ? '0px 1fr' : 'auto 1fr';
  const workCols = sidePanel === 'minimized' ? '1fr 0px' : sidePanel === 'maximized' ? '0px 1fr' : '1fr 370px';

  return (
    <div className="studio-shell" data-skin={skin} style={{ gridTemplateRows: shellRows }}>
      {topPanel !== 'minimized' ? (
        <header className="topbar">
          <div className="topbar-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, whiteSpace: 'nowrap' }}>
              <strong style={{ fontSize: 15, letterSpacing: '-0.02em', color: 'var(--accent)' }}>SpecPulse</strong>
              <span className={`pill ${isLiveMode ? 'pill-pass' : 'pill-accent'}`} style={{ whiteSpace: 'nowrap' }}>
                {isLiveMode ? 'Live Repo' : 'Demo Mode'}
              </span>
            </div>

            <nav style={{ display: 'flex', gap: 6, flexWrap: topPanel === 'maximized' ? 'wrap' : 'nowrap' }}>
              {VIEW_TABS.map(([id, label]) => (
                <button key={id} className={`btn ${viewTab === id ? 'active' : ''}`} onClick={() => setViewTab(id)}>
                  {label}
                </button>
              ))}
            </nav>

            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              {SKINS.map(([s, label]) => (
                <button key={s} className={`btn ${skin === s ? 'active' : ''}`} onClick={() => setSkin(s)}>
                  {label}
                </button>
              ))}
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

        {sidePanel === 'minimized' ? (
          <button
            className="btn active floating-restore"
            style={{ top: topPanel === 'minimized' ? 12 : 66, right: 14 }}
            onClick={() => setSidePanel('normal')}
          >
            ◀ Panel ({currentSnapshot.refactorSlices.length})
          </button>
        ) : null}

        <main className="main-pane">
          <div className="main-scroll">
            {sidePanel !== 'maximized' && (viewTab === 'hld' || viewTab === 'coupling') && (
              <HldCanvas
                snapshot={currentSnapshot}
                diff={diff}
                mode={viewTab}
                onSelectNode={(node) => {
                  setSelectedNode(node);
                  setSelectedClass(null);
                }}
              />
            )}
            {sidePanel !== 'maximized' && viewTab === 'uml' && (
              <UmlCanvas
                snapshot={currentSnapshot}
                diff={diff}
                onSelectClass={(cls) => {
                  setSelectedClass(cls);
                  setSelectedNode(null);
                }}
              />
            )}
            {sidePanel !== 'maximized' && (viewTab === 'sequence' || viewTab === 'erd') && (
              <SequenceAndErdView snapshot={currentSnapshot} mode={viewTab} />
            )}
            {sidePanel !== 'maximized' && (viewTab === 'mermaid' || viewTab === 'templates') && (
              <MermaidAndTemplatesView snapshot={currentSnapshot} skin={skin} mode={viewTab} />
            )}
          </div>
          {sidePanel !== 'maximized' ? <LegendOverlay viewTab={viewTab} /> : null}
        </main>

        <Sidebar
          snapshots={snapshots}
          selectedIdx={selectedIdx}
          compareIdx={compareIdx}
          onSelectIdx={setSelectedIdx}
          onCompareIdx={setCompareIdx}
          snapshot={currentSnapshot}
          diff={diff}
          selectedNode={selectedNode}
          selectedClass={selectedClass}
          panelMode={sidePanel}
          onChangeMode={setSidePanel}
        />
      </div>
    </div>
  );
};

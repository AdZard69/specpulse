import React, { useEffect, useMemo, useState } from 'react';
import { diffSnapshots, type ArchNode, type ClassEntity, type CommitSnapshot } from '@specpulse/schema';
import { HldCanvas } from './components/HldCanvas.js';
import { UmlCanvas } from './components/UmlCanvas.js';
import { SequenceAndErdView } from './components/SequenceAndErdView.js';
import { MermaidAndTemplatesView } from './components/MermaidAndTemplatesView.js';
import { Sidebar } from './components/Sidebar.js';
import { DEMO_SNAPSHOTS } from './data/demoSnapshots.js';

type ViewTab = 'hld' | 'coupling' | 'uml' | 'sequence' | 'erd' | 'mermaid' | 'templates';
type Skin = 'jubi-obito' | 'bytebytego-dark' | 'clean-light' | 'sketch';

export const App: React.FC = () => {
  const [snapshots, setSnapshots] = useState<CommitSnapshot[]>(DEMO_SNAPSHOTS);
  const [selectedIdx, setSelectedIdx] = useState(DEMO_SNAPSHOTS.length - 1);
  const [compareIdx, setCompareIdx] = useState<number | null>(DEMO_SNAPSHOTS.length > 1 ? 0 : null);
  const [viewTab, setViewTab] = useState<ViewTab>('hld');
  const [skin, setSkin] = useState<Skin>('jubi-obito');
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

  return (
    <div className="studio-shell" data-skin={skin}>
      <header className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <strong style={{ fontSize: 15, letterSpacing: '-0.02em', color: 'var(--accent)' }}>SpecPulse</strong>
          <span className={`pill ${isLiveMode ? 'pill-pass' : 'pill-accent'}`}>
            {isLiveMode ? 'Live Repo' : 'Demo Mode'}
          </span>
        </div>

        <nav style={{ display: 'flex', gap: 6 }}>
          {([
            ['hld', 'Zoom 0: HLD'],
            ['coupling', 'Zoom 1: Coupling'],
            ['uml', 'Zoom 2: OOP / UML'],
            ['sequence', 'Sequence'],
            ['erd', 'Prisma ERD'],
            ['mermaid', 'Mermaid Lenses'],
            ['templates', 'SVG Templates']
          ] as Array<[ViewTab, string]>).map(([id, label]) => (
            <button key={id} className={`btn ${viewTab === id ? 'active' : ''}`} onClick={() => setViewTab(id)}>
              {label}
            </button>
          ))}
        </nav>

        <div style={{ display: 'flex', gap: 6 }}>
          {([
            ['jubi-obito', 'JubiObito'],
            ['bytebytego-dark', 'Dark'],
            ['clean-light', 'Light'],
            ['sketch', 'Sketch']
          ] as Array<[Skin, string]>).map(([s, label]) => (
            <button key={s} className={`btn ${skin === s ? 'active' : ''}`} onClick={() => setSkin(s)}>
              {label}
            </button>
          ))}
        </div>
      </header>

      <div className="workspace">
        <main className="main-pane">
          {(viewTab === 'hld' || viewTab === 'coupling') && (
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
          {viewTab === 'uml' && (
            <UmlCanvas
              snapshot={currentSnapshot}
              diff={diff}
              onSelectClass={(cls) => {
                setSelectedClass(cls);
                setSelectedNode(null);
              }}
            />
          )}
          {(viewTab === 'sequence' || viewTab === 'erd') && (
            <SequenceAndErdView snapshot={currentSnapshot} mode={viewTab} />
          )}
          {(viewTab === 'mermaid' || viewTab === 'templates') && (
            <MermaidAndTemplatesView snapshot={currentSnapshot} skin={skin} mode={viewTab} />
          )}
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
        />
      </div>
    </div>
  );
};

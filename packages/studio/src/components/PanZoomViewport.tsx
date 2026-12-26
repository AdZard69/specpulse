import React, { useCallback, useEffect, useRef, useState } from 'react';

export const PanZoomViewport: React.FC<{
  title: string;
  subtitle?: string;
  naturalWidth?: number;
  naturalHeight?: number;
  defaultFit?: boolean;
  minInitialScale?: number;
  toolbarExtra?: React.ReactNode;
  children: React.ReactNode;
}> = ({
  title,
  subtitle,
  naturalWidth,
  naturalHeight,
  defaultFit = false,
  minInitialScale = 0.72,
  toolbarExtra,
  children
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 16, y: 16 });
  const [dragging, setDragging] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const dragStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const computeFitScale = useCallback(() => {
    const el = containerRef.current;
    if (!el || !naturalWidth || !naturalHeight) return 1;
    const pad = 32;
    const sx = (el.clientWidth - pad) / naturalWidth;
    const sy = (el.clientHeight - pad) / naturalHeight;
    return Math.max(0.2, Math.min(1.5, Math.min(sx, sy)));
  }, [naturalWidth, naturalHeight]);

  const handleFit = useCallback(() => {
    const next = computeFitScale();
    setScale(Number(next.toFixed(2)));
    setOffset({ x: 16, y: 16 });
  }, [computeFitScale]);

  const handleReset100 = useCallback(() => {
    setScale(1);
    setOffset({ x: 16, y: 16 });
  }, []);

  useEffect(() => {
    if (!naturalWidth || !naturalHeight) return;
    const fit = computeFitScale();
    const initial = defaultFit ? fit : Math.max(minInitialScale, Math.min(1, fit));
    setScale(Number(initial.toFixed(2)));
    setOffset({ x: 16, y: 16 });
  }, [naturalWidth, naturalHeight, defaultFit, minInitialScale, computeFitScale]);

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1.12 : 0.89;
    setScale((prev) => Number(Math.max(0.2, Math.min(3.5, prev * delta)).toFixed(2)));
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, input, textarea, select, a, g[data-clickable="true"]')) {
      return;
    }
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging || !dragStart.current) return;
    setOffset({
      x: dragStart.current.ox + (e.clientX - dragStart.current.x),
      y: dragStart.current.oy + (e.clientY - dragStart.current.y)
    });
  };

  const endDrag = () => {
    setDragging(false);
    dragStart.current = null;
  };

  return (
    <div
      className="card"
      style={
        fullscreen
          ? {
              position: 'fixed',
              inset: 14,
              zIndex: 55,
              display: 'flex',
              flexDirection: 'column',
              padding: 0,
              overflow: 'hidden',
              background: 'var(--panel)'
            }
          : {
              display: 'flex',
              flexDirection: 'column',
              padding: 0,
              overflow: 'hidden',
              height: 'min(72vh, 720px)',
              minHeight: 420
            }
      }
    >
      <div
        style={{
          padding: '9px 12px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--panel)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8
        }}
      >
        <div>
          <strong style={{ fontSize: 13, color: 'var(--accent)' }}>{title}</strong>
          {subtitle ? <div style={{ fontSize: 10.5, color: 'var(--muted)' }}>{subtitle}</div> : null}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          <button
            className="btn"
            title="Zoom out"
            onClick={() => setScale((s) => Number(Math.max(0.2, s * 0.85).toFixed(2)))}
          >
            -
          </button>
          <button className={`btn ${scale === 1 ? 'active' : ''}`} title="Reset to 100% readable size" onClick={handleReset100}>
            {Math.round(scale * 100)}%
          </button>
          <button
            className="btn"
            title="Zoom in"
            onClick={() => setScale((s) => Number(Math.min(3.5, s * 1.18).toFixed(2)))}
          >
            +
          </button>
          <button className="btn" title="Fit diagram to viewport" onClick={handleFit}>
            Fit
          </button>
          {toolbarExtra}
          <button className={`btn ${fullscreen ? 'active' : ''}`} title="Toggle fullscreen" onClick={() => setFullscreen((f) => !f)}>
            {fullscreen ? '◫' : '⛶'}
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        style={{
          flex: 1,
          minHeight: 0,
          overflow: 'hidden',
          position: 'relative',
          background: 'var(--bg)',
          backgroundImage: 'radial-gradient(var(--bg-grid) 1.2px, transparent 1.2px)',
          backgroundSize: '18px 18px',
          cursor: dragging ? 'grabbing' : 'grab',
          userSelect: dragging ? 'none' : 'text'
        }}
      >
        <div
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            transformOrigin: '0 0',
            width: 'max-content',
            height: 'max-content'
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

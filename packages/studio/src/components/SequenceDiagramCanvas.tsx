import React, { useRef, useState } from 'react';
import type { SequenceFlow } from '@specpulse/schema';
import type { StudioTheme } from '../themes/themeRegistry.js';
import { TechIcon } from '../icons/TechIcon.js';
import { PanZoomViewport } from './PanZoomViewport.js';

const COL_W = 248;
const CARD_W = 178;
const CARD_H = 56;
const PAD_X = 32;
const TOP_Y = 16;
const ROW_H = 82;

export const SequenceDiagramCanvas: React.FC<{
  flow: SequenceFlow;
  theme: StudioTheme;
}> = ({ flow, theme }) => {
  const [selectedStep, setSelectedStep] = useState<number | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const count = Math.max(flow.participants.length, 2);
  const colIndex = new Map(flow.participants.map((p, idx) => [p.id, idx]));
  const totalWidth = PAD_X * 2 + (count - 1) * COL_W + CARD_W;
  const lifelineTop = TOP_Y + CARD_H;
  const firstHopY = lifelineTop + 56;
  const hopsHeight = Math.max(flow.hops.length, 1) * ROW_H;
  const bottomBoxY = firstHopY + hopsHeight + 18;
  const totalHeight = bottomBoxY + CARD_H + 20;

  const colCenterX = (idx: number) => PAD_X + idx * COL_W + CARD_W / 2;
  const t = theme.tokens;
  const selectedHop = flow.hops.find((h) => h.step === selectedStep) ?? null;

  const exportSvg = () => {
    if (!svgRef.current) return;
    const blob = new Blob([svgRef.current.outerHTML], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${flow.entrypoint.replace(/[^a-zA-Z0-9]+/g, '_')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <PanZoomViewport
        title={flow.entrypoint}
        subtitle={`${flow.hops.length} hops · Solid = sync · Dashed = async · Click any step for exact file:line`}
        naturalWidth={totalWidth}
        naturalHeight={totalHeight}
        minInitialScale={0.78}
        toolbarExtra={
          <button className="btn" onClick={exportSvg}>
            Export SVG
          </button>
        }
      >
        <div style={{ position: 'relative', width: totalWidth, height: totalHeight }}>
          <svg
            ref={svgRef}
            width={totalWidth}
            height={totalHeight}
            style={{ position: 'absolute', inset: 0, overflow: 'visible' }}
          >
            <defs>
              <marker id="seq-arrow-sync" markerWidth="9" markerHeight="7" refX="8" refY="3.5" orient="auto">
                <polygon points="0 0, 9 3.5, 0 7" fill={t.accent} />
              </marker>
              <marker id="seq-arrow-async" markerWidth="9" markerHeight="7" refX="8" refY="3.5" orient="auto">
                <polygon points="0 0, 9 3.5, 0 7" fill={t.violet} />
              </marker>
            </defs>

            {flow.participants.map((p, idx) => {
              const x = colCenterX(idx);
              return (
                <line
                  key={p.id}
                  x1={x}
                  y1={lifelineTop}
                  x2={x}
                  y2={bottomBoxY}
                  stroke={t.borderDashed}
                  strokeWidth={1.6}
                  strokeDasharray="6 5"
                />
              );
            })}

            {flow.hops.map((hop, idx) => {
              const fromIdx = colIndex.get(hop.fromId) ?? 0;
              const toIdx = colIndex.get(hop.toId) ?? Math.min(fromIdx + 1, count - 1);
              const x1 = colCenterX(fromIdx);
              const x2 = colCenterX(toIdx);
              const y = firstHopY + idx * ROW_H;
              const stroke = hop.isAsync ? t.violet : t.accent;
              const marker = hop.isAsync ? 'url(#seq-arrow-async)' : 'url(#seq-arrow-sync)';
              const isSelected = selectedStep === hop.step;
              const isSelf = x1 === x2;
              const dir = x2 >= x1 ? 1 : -1;
              const span = Math.abs(x2 - x1);

              const displayLabel = hop.label.length > 24 ? `${hop.label.slice(0, 23)}…` : hop.label;
              const pillW = isSelf
                ? Math.min(200, Math.max(120, displayLabel.length * 7 + 40))
                : Math.min(Math.max(span - 36, 120), Math.max(118, displayLabel.length * 7 + 42));
              const pillCenterX = isSelf ? x1 + 108 : (x1 + x2) / 2;
              const pillX = pillCenterX - pillW / 2;
              const pillY = y - 34;

              return (
                <g
                  key={hop.step}
                  data-clickable="true"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedStep(isSelected ? null : hop.step)}
                >
                  <title>{`${hop.step}. ${hop.label} (${hop.filePath}:${hop.line})`}</title>
                  <rect x={x2 - 5} y={y - 12} width={10} height={36} rx={3} fill={isSelected ? t.amber : stroke} opacity={0.9} />
                  {isSelf ? (
                    <path
                      d={`M ${x1 + 6} ${y} H ${x1 + 64} V ${y + 24} H ${x1 + 11}`}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={isSelected ? 2.8 : 2}
                      strokeDasharray={hop.isAsync ? '6 4' : undefined}
                      markerEnd={marker}
                    />
                  ) : (
                    <line
                      x1={x1 + dir * 7}
                      y1={y}
                      x2={x2 - dir * 10}
                      y2={y}
                      stroke={stroke}
                      strokeWidth={isSelected ? 2.8 : 2}
                      strokeDasharray={hop.isAsync ? '6 4' : undefined}
                      markerEnd={marker}
                    />
                  )}
                  <rect x={pillX} y={pillY} width={pillW} height={24} rx={6} fill={t.panel} stroke={isSelected ? t.amber : stroke} strokeWidth={isSelected ? 1.8 : 1.1} />
                  <circle cx={pillX + 14} cy={pillY + 12} r={8.5} fill={stroke} />
                  <text x={pillX + 14} y={pillY + 15.5} textAnchor="middle" fontSize={10} fontWeight={800} fill="var(--on-accent)">
                    {hop.step}
                  </text>
                  <text x={pillX + 28} y={pillY + 15.5} textAnchor="start" fontSize={11} fontWeight={700} fill={t.text}>
                    {displayLabel}
                  </text>
                  <text x={isSelf ? x1 + 108 : (x1 + x2) / 2} y={y + 18} textAnchor="middle" fontSize={9.8} fontFamily="var(--font-mono)" fill={hop.guard ? t.green : t.muted}>
                    {hop.guard ? `[${hop.guard}] ` : ''}
                    {hop.filePath}:{hop.line}
                  </text>
                </g>
              );
            })}
          </svg>

          {[TOP_Y, bottomBoxY].map((yPos, rowIdx) =>
            flow.participants.map((p, idx) => (
              <div
                key={`${rowIdx}:${p.id}`}
                style={{
                  position: 'absolute',
                  left: PAD_X + idx * COL_W,
                  top: yPos,
                  width: CARD_W,
                  height: CARD_H,
                  background: t.panel2,
                  color: t.text,
                  border: `1.5px solid ${t.accent}`,
                  borderRadius: 9,
                  padding: '6px 10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  boxShadow: 'var(--shadow)'
                }}
              >
                <TechIcon slug={p.iconSlug ?? p.kind} size={20} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {p.label}
                  </div>
                  <div style={{ fontSize: 10, color: t.muted }}>{p.kind}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </PanZoomViewport>

      {selectedHop ? (
        <div
          className="card"
          style={{
            borderColor: t.amber,
            fontSize: 12,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8
          }}
        >
          <span>
            <strong style={{ color: t.amber }}>Step {selectedHop.step}:</strong> {selectedHop.label}
            {selectedHop.guard ? ` [${selectedHop.guard}]` : ''}
          </span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ fontFamily: 'var(--font-mono)', color: t.accent }}>
              {selectedHop.filePath}:{selectedHop.line}
            </span>
            <button
              className="btn"
              onClick={() => {
                navigator.clipboard?.writeText(`${selectedHop.filePath}:${selectedHop.line}`).catch(() => {});
                setCopiedCode(true);
                setTimeout(() => setCopiedCode(false), 1200);
              }}
            >
              {copiedCode ? 'Copied!' : 'Copy Loc'}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};

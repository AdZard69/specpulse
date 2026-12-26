import React, { useState } from 'react';
import type { SequenceFlow } from '@specpulse/schema';
import type { StudioTheme } from '../themes/themeRegistry.js';
import { TechIcon } from '../icons/TechIcon.js';

const COL_W = 210;
const CARD_W = 166;
const CARD_H = 56;
const PAD_X = 28;
const TOP_Y = 16;
const ROW_H = 68;

export const SequenceDiagramCanvas: React.FC<{
  flow: SequenceFlow;
  theme: StudioTheme;
}> = ({ flow, theme }) => {
  const [selectedStep, setSelectedStep] = useState<number | null>(null);

  const count = Math.max(flow.participants.length, 2);
  const colIndex = new Map(flow.participants.map((p, idx) => [p.id, idx]));
  const totalWidth = PAD_X * 2 + (count - 1) * COL_W + CARD_W;
  const lifelineTop = TOP_Y + CARD_H;
  const firstHopY = lifelineTop + 44;
  const hopsHeight = Math.max(flow.hops.length, 1) * ROW_H;
  const bottomBoxY = firstHopY + hopsHeight + 16;
  const totalHeight = bottomBoxY + CARD_H + 24;

  const colCenterX = (idx: number) => PAD_X + idx * COL_W + CARD_W / 2;
  const t = theme.tokens;

  return (
    <div className="card" style={{ padding: 14, overflowX: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 10 }}>
        <div>
          <strong style={{ fontSize: 14.5, color: t.accent }}>{flow.entrypoint}</strong>
          <div style={{ fontSize: 11, color: t.muted }}>
            Solid = synchronous call · Dashed = async / DB / Socket.IO · Click any step for exact code location
          </div>
        </div>
        <span className="pill pill-accent">{flow.hops.length} hops</span>
      </div>

      <div style={{ position: 'relative', width: totalWidth, height: totalHeight, margin: '0 auto' }}>
        <svg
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

          {/* Vertical Dashed Lifelines */}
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

          {/* Activation Bars + Horizontal Message Arrows */}
          {flow.hops.map((hop, idx) => {
            const fromIdx = colIndex.get(hop.fromId) ?? 0;
            const toIdx = colIndex.get(hop.toId) ?? Math.min(fromIdx + 1, count - 1);
            const x1 = colCenterX(fromIdx);
            const x2 = colCenterX(toIdx);
            const y = firstHopY + idx * ROW_H;
            const stroke = hop.isAsync ? t.violet : t.accent;
            const marker = hop.isAsync ? 'url(#seq-arrow-async)' : 'url(#seq-arrow-sync)';
            const isSelected = selectedStep === hop.step;
            const dir = x2 >= x1 ? 1 : -1;
            const midX = (x1 + x2) / 2;

            return (
              <g
                key={hop.step}
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedStep(isSelected ? null : hop.step)}
              >
                {/* Target activation bar */}
                <rect
                  x={x2 - 5}
                  y={y - 10}
                  width={10}
                  height={34}
                  rx={3}
                  fill={isSelected ? t.amber : stroke}
                  opacity={0.85}
                />

                {/* Message arrow (handles self-call vs horizontal call) */}
                {x1 === x2 ? (
                  <path
                    d={`M ${x1 + 5} ${y} H ${x1 + 55} V ${y + 22} H ${x1 + 9}`}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={isSelected ? 2.8 : 2}
                    strokeDasharray={hop.isAsync ? '6 4' : undefined}
                    markerEnd={marker}
                  />
                ) : (
                  <line
                    x1={x1 + dir * 5}
                    y1={y}
                    x2={x2 - dir * 8}
                    y2={y}
                    stroke={stroke}
                    strokeWidth={isSelected ? 2.8 : 2}
                    strokeDasharray={hop.isAsync ? '6 4' : undefined}
                    markerEnd={marker}
                  />
                )}

                {/* Numbered step circle */}
                <circle cx={x1 + dir * 18} cy={y} r={10} fill={stroke} />
                <text
                  x={x1 + dir * 18}
                  y={y + 3.5}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={800}
                  fill="var(--on-accent)"
                >
                  {hop.step}
                </text>

                {/* Label pill above arrow */}
                <rect
                  x={Math.max(8, midX - 110)}
                  y={y - 26}
                  width={220}
                  height={20}
                  rx={5}
                  fill={t.panel}
                  stroke={isSelected ? t.amber : t.border}
                  strokeWidth={1}
                />
                <text
                  x={midX}
                  y={y - 12.5}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={700}
                  fill={t.text}
                >
                  {hop.label.slice(0, 32)}
                </text>

                {/* File:line & guard tag below arrow */}
                <text
                  x={midX}
                  y={y + 15}
                  textAnchor="middle"
                  fontSize={9.5}
                  fontFamily="var(--font-mono)"
                  fill={hop.guard ? t.green : t.muted}
                >
                  {hop.guard ? `[${hop.guard}] ` : ''}
                  {hop.filePath}:{hop.line}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Top & Bottom Participant Cards */}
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
    </div>
  );
};

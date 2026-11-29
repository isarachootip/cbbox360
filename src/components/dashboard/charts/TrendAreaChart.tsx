import React, { useState } from 'react';
import type { TrendPoint } from '../../../types/dashboard';

interface TrendAreaChartProps {
  data: TrendPoint[];
  title: string;
  subtitle?: string;
}

const formatCompactBaht = (val: number): string => {
  if (val >= 1_000_000) return `฿${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `฿${Math.round(val / 1_000)}K`;
  return `฿${val.toLocaleString('th-TH')}`;
};

export const TrendAreaChart: React.FC<TrendAreaChartProps> = ({ data, title, subtitle }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const hasData = data.some((d) => d.revenue > 0 || d.cases > 0);
  const width = 560;
  const height = 210;
  const padLeft = 56;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxRev = Math.max(...data.map((d) => d.revenue), 1);
  const maxCases = Math.max(...data.map((d) => d.cases), 1);
  const stepX = data.length > 1 ? innerW / (data.length - 1) : innerW;

  const coords = data.map((point, idx) => {
    const x = padLeft + (data.length > 1 ? idx * stepX : innerW / 2);
    const revY = padTop + innerH - (point.revenue / maxRev) * innerH;
    const caseH = (point.cases / maxCases) * (innerH * 0.48);
    return { x, revY, caseH, point };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.revY.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : '';

  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="bg-white rounded-card border border-border shadow-card p-5 flex flex-col">
      <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
          {subtitle && <p className="text-xs text-text-secondary mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-4 text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-brand" />
            รายได้ (฿)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-sky-200 border border-sky-300" />
            ปริมาณงานบริการ
          </span>
        </div>
      </div>

      {!hasData ? (
        <div className="h-[210px] flex items-center justify-center rounded-xl bg-bg-subtle border border-dashed border-border text-xs text-text-secondary">
          ยังไม่มีข้อมูลยอดขายหรือเคสในช่วงเวลานี้
        </div>
      ) : (
        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto overflow-visible select-none"
            role="img"
            aria-label={title}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="cb360RevArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1F6FD1" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#1F6FD1" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {[0, 0.5, 1].map((ratio) => {
              const y = padTop + innerH * (1 - ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="#E6ECF4"
                    strokeDasharray={ratio === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-[#5E636B] text-[10px] font-mono"
                  >
                    {formatCompactBaht(Math.round(maxRev * ratio))}
                  </text>
                </g>
              );
            })}

            {coords.map((c, idx) => (
              <rect
                key={`bar-${c.point.label}`}
                x={c.x - 10}
                y={padTop + innerH - c.caseH}
                width={20}
                height={Math.max(c.caseH, 2)}
                rx={4}
                fill={hoveredIdx === idx ? '#7DD3FC' : '#DBEAFE'}
              />
            ))}

            {areaPath && <path d={areaPath} fill="url(#cb360RevArea)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#1F6FD1"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {coords.map((c, idx) => (
              <g key={c.point.label} onMouseEnter={() => setHoveredIdx(idx)} className="cursor-pointer">
                <rect
                  x={c.x - Math.max(stepX / 2, 22)}
                  y={padTop}
                  width={Math.max(stepX, 44)}
                  height={innerH + padBottom}
                  fill="transparent"
                />
                {hoveredIdx === idx && (
                  <line
                    x1={c.x}
                    y1={padTop}
                    x2={c.x}
                    y2={padTop + innerH}
                    stroke="#93C5FD"
                    strokeDasharray="3 3"
                  />
                )}
                <circle
                  cx={c.x}
                  cy={c.revY}
                  r={hoveredIdx === idx ? 5 : 3.5}
                  fill="#FFFFFF"
                  stroke="#1F6FD1"
                  strokeWidth={hoveredIdx === idx ? 2.6 : 2}
                />
                <text
                  x={c.x}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-[#5E636B] text-[10px] font-medium"
                >
                  {c.point.label}
                </text>
              </g>
            ))}
          </svg>

          {activePoint && (
            <div className="mt-2 px-3 py-2 rounded-lg bg-bg-subtle border border-border flex items-center justify-between text-xs">
              <span className="font-semibold text-text-primary">ช่วง {activePoint.point.label}</span>
              <div className="flex items-center gap-4 font-mono tabular-nums">
                <span className="text-brand-deep font-semibold">
                  รายได้ ฿{activePoint.point.revenue.toLocaleString('th-TH')}
                </span>
                <span className="text-text-secondary">
                  งานบริการ {activePoint.point.cases.toLocaleString('th-TH')} รายการ
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';

export interface DonutSlice {
  id: string;
  label: string;
  value: number;
  subLabel?: string;
  color: string;
}

interface DonutBreakdownChartProps {
  title: string;
  subtitle?: string;
  centerLabel: string;
  centerValue: string;
  slices: DonutSlice[];
  emptyMessage?: string;
  onSliceClick?: (slice: DonutSlice) => void;
}

export const DonutBreakdownChart: React.FC<DonutBreakdownChartProps> = ({
  title,
  subtitle,
  centerLabel,
  centerValue,
  slices,
  emptyMessage = 'ยังไม่มีข้อมูลสำหรับแสดงสัดส่วน',
  onSliceClick,
}) => {
  const [activeId, setActiveId] = useState<string | null>(null);
  const total = slices.reduce((sum, s) => sum + s.value, 0);

  const radius = 52;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = slices
    .filter((s) => s.value > 0)
    .map((slice) => {
      const length = total > 0 ? (slice.value / total) * circumference : 0;
      const offset = cumulativeOffset;
      cumulativeOffset += length;
      return { slice, length, offset };
    });

  return (
    <div className="bg-white rounded-card border border-border shadow-card p-5 flex flex-col">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
        {subtitle && <p className="text-xs text-text-secondary mt-0.5">{subtitle}</p>}
      </div>

      {total === 0 ? (
        <div className="flex-1 min-h-[168px] flex items-center justify-center rounded-xl bg-bg-subtle border border-dashed border-border text-xs text-text-secondary">
          {emptyMessage}
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="relative w-[138px] h-[138px] flex-shrink-0">
            <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90" role="img" aria-label={title}>
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#EEF3F9"
                strokeWidth={strokeWidth}
              />
              {segments.map(({ slice, length, offset }) => (
                <circle
                  key={slice.id}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={activeId === slice.id ? strokeWidth + 3 : strokeWidth}
                  strokeDasharray={`${Math.max(length - 1.5, 0)} ${circumference}`}
                  strokeDashoffset={-offset}
                  className={`transition-all duration-200 ${onSliceClick ? 'cursor-pointer' : ''}`}
                  onMouseEnter={() => setActiveId(slice.id)}
                  onMouseLeave={() => setActiveId(null)}
                  onClick={() => onSliceClick?.(slice)}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-2">
              <span className="text-lg font-bold text-text-primary font-mono tabular-nums leading-tight">
                {centerValue}
              </span>
              <span className="text-[11px] text-text-secondary mt-0.5">{centerLabel}</span>
            </div>
          </div>

          <div className="flex-1 w-full flex flex-col gap-2">
            {slices.map((slice) => {
              const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0;
              const isHighlighted = activeId === slice.id;
              return (
                <button
                  key={slice.id}
                  type="button"
                  onMouseEnter={() => setActiveId(slice.id)}
                  onMouseLeave={() => setActiveId(null)}
                  onClick={() => onSliceClick?.(slice)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors ${
                    isHighlighted ? 'bg-bg-subtle' : 'hover:bg-bg-subtle/60'
                  } ${onSliceClick ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="text-xs font-medium text-text-primary truncate">{slice.label}</span>
                  </div>
                  <div className="flex items-center gap-2.5 flex-shrink-0 font-mono tabular-nums text-xs">
                    <span className="font-semibold text-text-primary">{slice.value}</span>
                    <span className="text-text-secondary w-9 text-right">{pct}%</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

import React from 'react';

export interface HorizontalBarItem {
  id: string;
  label: string;
  valueLabel: string;
  secondaryLabel?: string;
  percent: number;
  barColorClass?: string;
  dotColorClass?: string;
}

interface HorizontalBarListProps {
  title: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  items: HorizontalBarItem[];
  emptyMessage?: string;
  onItemClick?: (item: HorizontalBarItem) => void;
}

export const HorizontalBarList: React.FC<HorizontalBarListProps> = ({
  title,
  subtitle,
  headerAction,
  items,
  emptyMessage = 'ยังไม่มีข้อมูลในส่วนนี้',
  onItemClick,
}) => {
  return (
    <div className="bg-white rounded-card border border-border shadow-card p-5 flex flex-col">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
          {subtitle && <p className="text-xs text-text-secondary mt-0.5">{subtitle}</p>}
        </div>
        {headerAction}
      </div>

      {items.length === 0 ? (
        <div className="py-8 flex items-center justify-center rounded-xl bg-bg-subtle border border-dashed border-border text-xs text-text-secondary">
          {emptyMessage}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((item) => {
            const clamped = Math.min(100, Math.max(0, item.percent));
            return (
              <div
                key={item.id}
                onClick={() => onItemClick?.(item)}
                className={`group rounded-lg transition-colors ${
                  onItemClick ? 'cursor-pointer hover:bg-bg-subtle/70 p-1.5 -mx-1.5' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    {item.dotColorClass && (
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${item.dotColorClass}`} />
                    )}
                    <span className="font-medium text-text-primary truncate">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 font-mono tabular-nums">
                    <span className="font-semibold text-text-primary">{item.valueLabel}</span>
                    {item.secondaryLabel && (
                      <span className="text-text-secondary">{item.secondaryLabel}</span>
                    )}
                  </div>
                </div>
                <div className="w-full h-2 rounded-full bg-bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      item.barColorClass ?? 'bg-brand'
                    }`}
                    style={{ width: `${clamped}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

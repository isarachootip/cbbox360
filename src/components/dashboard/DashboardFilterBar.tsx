import React from 'react';
import { BarChart3, Headphones, LayoutDashboard, Users } from 'lucide-react';
import type { DashboardTabId, DashboardTimeRange } from '../../types/dashboard';

interface DashboardFilterBarProps {
  activeTab: DashboardTabId;
  onTabChange: (tab: DashboardTabId) => void;
  timeRange: DashboardTimeRange;
  onTimeRangeChange: (range: DashboardTimeRange) => void;
  creditEntitled: boolean;
  alertCount: number;
}

const TIME_RANGES: readonly { id: DashboardTimeRange; label: string }[] = [
  { id: '7d', label: '7 วัน' },
  { id: '30d', label: '30 วัน' },
  { id: '90d', label: '90 วัน' },
  { id: 'ytd', label: 'YTD' },
];

export const DashboardFilterBar: React.FC<DashboardFilterBarProps> = ({
  activeTab,
  onTabChange,
  timeRange,
  onTimeRangeChange,
  creditEntitled,
  alertCount,
}) => {
  const tabs: { id: DashboardTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'ภาพรวมผู้บริหาร', icon: LayoutDashboard },
    { id: 'sales', label: 'ยอดขายและไปป์ไลน์', icon: BarChart3 },
    { id: 'service', label: 'บริการและช่องทาง', icon: Headphones },
    {
      id: 'customer_credit',
      label: creditEntitled ? 'ลูกค้าและสินเชื่อ' : 'ลูกค้าและ PDPA',
      icon: Users,
    },
  ];

  return (
    <div className="bg-white rounded-card border border-border shadow-card px-3 py-2.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
      <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar" role="tablist">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#EAF2FC] text-brand-deep ring-1 ring-brand/20'
                  : 'text-text-secondary hover:text-text-primary hover:bg-bg-subtle'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-brand' : 'text-text-muted'}`} />
              <span>{tab.label}</span>
              {tab.id === 'overview' && alertCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-rose-600 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  {alertCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between lg:justify-end gap-2">
        <span className="text-[11px] text-text-secondary font-medium">ช่วงเวลาแนวโน้ม:</span>
        <div className="inline-flex items-center rounded-lg bg-bg-subtle p-0.5 border border-border">
          {TIME_RANGES.map((opt) => {
            const active = timeRange === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onTimeRangeChange(opt.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-brand-deep font-semibold shadow-2xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

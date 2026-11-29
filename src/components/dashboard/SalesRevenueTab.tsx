import React from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { SalesMetrics } from '../../types/dashboard';
import { KpiTile } from '../common/KpiTile';
import { StatusBadge } from '../common/StatusBadge';
import { HorizontalBarList } from './charts/HorizontalBarList';

interface SalesRevenueTabProps {
  sales: SalesMetrics;
  onNavigate: (route: string) => void;
}

const formatBaht = (n: number): string => `฿${Math.round(n).toLocaleString('th-TH')}`;

const STAGE_BAR_COLORS: Record<string, string> = {
  Lead: 'bg-slate-400',
  Qualified: 'bg-sky-500',
  Proposal: 'bg-brand',
  Negotiation: 'bg-indigo-500',
  'Closed Won': 'bg-emerald-500',
};

export const SalesRevenueTab: React.FC<SalesRevenueTabProps> = ({ sales, onNavigate }) => {
  const funnelItems = sales.funnel.map((stage) => ({
    id: stage.stage,
    label: `${stage.stage} (${stage.count} ดีล)`,
    valueLabel: formatBaht(stage.value),
    secondaryLabel: `${stage.sharePercent}%`,
    percent: stage.sharePercent,
    barColorClass: STAGE_BAR_COLORS[stage.stage] ?? 'bg-brand',
  }));

  const channelItems = sales.byChannel.map((ch) => ({
    id: ch.channel,
    label: `${ch.channel} (${ch.count} ดีล)`,
    valueLabel: formatBaht(ch.value),
    secondaryLabel: `${ch.sharePercent}%`,
    percent: ch.sharePercent,
    barColorClass: 'bg-brand',
  }));

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile
          label="ยอดปิดการขาย (Closed Won)"
          value={formatBaht(sales.closedWonValue)}
          subValue={`${sales.closedWonCount} ดีล · เฉลี่ย ${formatBaht(sales.avgWonDealValue)}`}
          variant="success"
          rightElement={<ArrowUpRight className="w-4 h-4 text-emerald-600" />}
          onClick={() => onNavigate('/pipeline')}
        />
        <KpiTile
          label="มูลค่า Pipeline ถ่วงน้ำหนัก"
          value={formatBaht(sales.weightedPipelineValue)}
          subValue={`มูลค่ารวมเปิดอยู่ ${formatBaht(sales.openPipelineValue)}`}
          variant="highlight"
          onClick={() => onNavigate('/pipeline')}
        />
        <KpiTile
          label="อัตราปิดดีลสำเร็จ (Win Rate)"
          value={`${sales.winRatePercent}%`}
          subValue={`ดีลที่กำลังดำเนินการ ${sales.openDealCount} รายการ`}
          variant={sales.winRatePercent >= 50 ? 'success' : 'default'}
          onClick={() => onNavigate('/pipeline')}
        />
        <KpiTile
          label="ดีลค้างใน Stage นาน (≥10 วัน)"
          value={sales.stalledDeals.length}
          subValue="ควรเร่งติดตามเพื่อลดโอกาสหลุดดีล"
          variant={sales.stalledDeals.length > 0 ? 'warning' : 'success'}
          onClick={() => onNavigate('/pipeline')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <HorizontalBarList
          title="Sales Pipeline Funnel (Lead → Closed Won)"
          subtitle="สัดส่วนมูลค่าดีลในแต่ละขั้น (ไม่รวม Closed Lost)"
          items={funnelItems}
          emptyMessage="ยังไม่มีดีลในไปป์ไลน์"
          onItemClick={() => onNavigate('/pipeline')}
        />
        <HorizontalBarList
          title="มูลค่าดีลแยกตามช่องทางที่มา (Revenue Attribution)"
          subtitle="เปรียบเทียบมูลค่าดีลที่เกิดจากแต่ละช่องทาง"
          items={channelItems}
          emptyMessage="ยังไม่มีข้อมูลช่องทางดีล"
          onItemClick={() => onNavigate('/pipeline')}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Owner Leaderboard */}
        <div className="xl:col-span-6 bg-white rounded-card border border-border shadow-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-text-primary">ผลงานทีมขาย (Sales Leaderboard)</h3>
              <p className="text-xs text-text-secondary mt-0.5">เปรียบเทียบยอดปิดจริงกับมูลค่า Pipeline ในมือ</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/pipeline')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover cursor-pointer"
            >
              เปิด Pipeline <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {sales.owners.length === 0 ? (
            <div className="py-8 text-center text-xs text-text-secondary bg-bg-subtle rounded-xl border border-dashed border-border">
              ยังไม่มีข้อมูลผลงานพนักงานขาย
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-text-secondary bg-bg-muted">
                    <th className="py-2.5 px-3 font-semibold">ผู้รับผิดชอบ</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Closed Won</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Open Pipeline</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Win Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {sales.owners.map((owner) => (
                    <tr key={owner.ownerName} className="hover:bg-bg-subtle/60">
                      <td className="py-2.5 px-3 font-medium text-text-primary">{owner.ownerName}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                        {formatBaht(owner.wonValue)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-text-primary">
                        {formatBaht(owner.openValue)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-text-secondary">
                        {owner.winRatePercent}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Stalled Deals */}
        <div className="xl:col-span-6 bg-white rounded-card border border-border shadow-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-text-primary">ดีลมูลค่าสูงที่ค้างนาน (Stalled Deals)</h3>
              <p className="text-xs text-text-secondary mt-0.5">รายการดีลเปิดที่อยู่ใน Stage เดิมตั้งแต่ 10 วันขึ้นไป</p>
            </div>
          </div>

          {sales.stalledDeals.length === 0 ? (
            <div className="py-8 text-center text-xs text-text-secondary bg-bg-subtle rounded-xl border border-dashed border-border">
              ไม่มีดีลค้างนานเกินเกณฑ์ 10 วัน
            </div>
          ) : (
            <div className="divide-y divide-divider">
              {sales.stalledDeals.slice(0, 5).map((deal) => (
                <div key={deal.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <StatusBadge status="Waiting" />
                      <span className="text-xs font-semibold text-text-primary truncate">{deal.title}</span>
                    </div>
                    <p className="text-[11px] text-text-secondary mt-0.5 truncate">
                      {deal.customerName} · {deal.stage} · {deal.ownerName}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0 font-mono tabular-nums">
                    <div className="text-xs font-semibold text-text-primary">{formatBaht(deal.value)}</div>
                    <div className="text-[11px] text-amber-600 font-semibold">{deal.daysInStage} วัน</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

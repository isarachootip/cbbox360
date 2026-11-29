import React from 'react';
import { ShieldCheck } from 'lucide-react';
import type { CustomerCreditMetrics } from '../../types/dashboard';
import { KpiTile } from '../common/KpiTile';
import { TierBadge } from '../common/TierBadge';
import { StatusBadge } from '../common/StatusBadge';
import { DonutBreakdownChart } from './charts/DonutBreakdownChart';
import { CreditPortfolioSection } from './CreditPortfolioSection';

interface CustomerCreditTabProps {
  metrics: CustomerCreditMetrics;
  onNavigate: (route: string) => void;
  onOpenCreditDecision: (requestId: string, decision: 'approve' | 'reject') => void;
}

const formatBaht = (n: number): string => `฿${Math.round(n).toLocaleString('th-TH')}`;

export const CustomerCreditTab: React.FC<CustomerCreditTabProps> = ({
  metrics,
  onNavigate,
  onOpenCreditDecision,
}) => {
  const tierSlices = metrics.tierDistribution.map((row) => ({
    id: row.tier,
    label: row.tier,
    value: row.count,
    color: row.color,
  }));

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile
          label="มูลค่าลูกค้าสะสม (Total LTV)"
          value={formatBaht(metrics.totalLtv)}
          subValue={`ยอดซื้อ 12 เดือน ${formatBaht(metrics.totalSpend12M)} · ${metrics.totalCustomers} ราย`}
          variant="highlight"
          onClick={() => onNavigate('/customers')}
        />
        <KpiTile
          label="ลูกค้าเสี่ยง Churn สูง"
          value={metrics.highChurnCount}
          subValue={`ปานกลาง ${metrics.mediumChurnCount} · ต่ำ ${metrics.lowChurnCount}`}
          variant={metrics.highChurnCount > 0 ? 'danger' : 'success'}
          onClick={() => onNavigate('/customers')}
        />
        <KpiTile
          label="PDPA Marketing Opt-in"
          value={`${metrics.marketingOptInRatePercent}%`}
          subValue={`คำขอ DSR ค้าง ${metrics.pendingDsrCount} (เกินกำหนด ${metrics.overdueDsrCount})`}
          variant={metrics.overdueDsrCount > 0 ? 'danger' : 'default'}
          onClick={() => onNavigate('/consent')}
        />
        {metrics.creditEntitled ? (
          <KpiTile
            label="การใช้วงเงินสินเชื่อรวม"
            value={`${metrics.creditUtilizationPercent}%`}
            subValue={`ใช้ไป ${formatBaht(metrics.totalCreditUsed)} / ${formatBaht(metrics.totalCreditLimit)}`}
            variant={metrics.creditUtilizationPercent >= 85 ? 'warning' : 'default'}
            onClick={() => onNavigate('/credit')}
          />
        ) : (
          <KpiTile
            label="ลูกค้านิติบุคคล (Corporate)"
            value={metrics.corporateCount}
            subValue={`บุคคลธรรมดา ${Math.max(0, metrics.totalCustomers - metrics.corporateCount)} ราย`}
            variant="default"
            onClick={() => onNavigate('/customers')}
          />
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-5">
          <DonutBreakdownChart
            title="สัดส่วนระดับสมาชิก (Tier Distribution)"
            subtitle="คลิกเพื่อเปิดหน้าตั้งค่าสิทธิประโยชน์และระดับสมาชิก"
            centerLabel="สมาชิกรวม"
            centerValue={String(metrics.totalCustomers)}
            slices={tierSlices}
            onSliceClick={() => onNavigate('/tiers')}
          />
        </div>

        <div className="xl:col-span-7 bg-white rounded-card border border-border shadow-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-text-primary">
                กลุ่มลูกค้ามูลค่าสูงที่ต้องเฝ้าระวัง (VIP Churn Watchlist)
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">
                คลิกที่รายชื่อเพื่อเปิดหน้า Customer 360 และเริ่มแผนรักษาลูกค้า
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/consent')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" /> PDPA/DSR
            </button>
          </div>

          {metrics.atRiskVipCustomers.length === 0 ? (
            <div className="py-8 text-center text-xs text-emerald-700 bg-bg-subtle rounded-xl border border-dashed border-border">
              ไม่พบลูกค้า VIP ที่มีความเสี่ยง Churn ในขณะนี้
            </div>
          ) : (
            <div className="divide-y divide-divider">
              {metrics.atRiskVipCustomers.map((customer) => (
                <button
                  key={customer.id}
                  type="button"
                  onClick={() => onNavigate(`/customers/${customer.id}`)}
                  className="w-full py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left hover:bg-bg-subtle/60 px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-text-primary truncate">
                        {customer.name}
                      </span>
                      <TierBadge tier={customer.tier} />
                      <StatusBadge status={customer.churnRisk === 'สูง' ? 'Danger' : 'Pending'} />
                    </div>
                    <p className="text-[11px] text-text-secondary mt-0.5">
                      ซื้อล่าสุด {customer.lastOrderDaysAgo} วันที่แล้ว · แนะนำ: {customer.nextBestAction.actionLabel}
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums flex-shrink-0">
                    <div className="text-xs font-semibold text-text-primary">
                      {formatBaht(customer.lifetimeValue)}
                    </div>
                    <div className="text-[11px] text-text-secondary">LTV</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {metrics.creditEntitled && (
        <CreditPortfolioSection
          totalOverdueAmount={metrics.totalOverdueAmount}
          agingBuckets={metrics.agingBuckets}
          pendingCreditRequests={metrics.pendingCreditRequests}
          onNavigate={onNavigate}
          onOpenCreditDecision={onOpenCreditDecision}
        />
      )}
    </div>
  );
};

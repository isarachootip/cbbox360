import React from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import type { CreditLimitRequest } from '../../types';
import type { CreditAgingBucket } from '../../types/dashboard';
import { TierBadge } from '../common/TierBadge';
import { GradeBadge } from '../common/GradeBadge';
import { HorizontalBarList } from './charts/HorizontalBarList';

interface CreditPortfolioSectionProps {
  totalOverdueAmount: number;
  agingBuckets: CreditAgingBucket[];
  pendingCreditRequests: CreditLimitRequest[];
  onNavigate: (route: string) => void;
  onOpenCreditDecision: (requestId: string, decision: 'approve' | 'reject') => void;
}

const formatBaht = (n: number): string => `฿${Math.round(n).toLocaleString('th-TH')}`;

export const CreditPortfolioSection: React.FC<CreditPortfolioSectionProps> = ({
  totalOverdueAmount,
  agingBuckets,
  pendingCreditRequests,
  onNavigate,
  onOpenCreditDecision,
}) => {
  const agingItems = agingBuckets.map((bucket) => ({
    id: bucket.aging,
    label: `${bucket.aging} (${bucket.count} บัญชี)`,
    valueLabel: bucket.overdueAmount > 0 ? formatBaht(bucket.overdueAmount) : '฿0',
    secondaryLabel: `${bucket.sharePercent}%`,
    percent: bucket.sharePercent,
    barColorClass: bucket.isDanger
      ? 'bg-rose-500'
      : bucket.aging === 'ปกติ'
        ? 'bg-emerald-500'
        : 'bg-amber-500',
    dotColorClass: bucket.isDanger
      ? 'bg-rose-500'
      : bucket.aging === 'ปกติ'
        ? 'bg-emerald-500'
        : 'bg-amber-500',
  }));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="xl:col-span-6">
        <HorizontalBarList
          title="อายุหนี้ค้างชำระ (Credit Aging Exposure)"
          subtitle={`ยอดค้างชำระรวม ${formatBaht(totalOverdueAmount)}`}
          headerAction={
            <button
              type="button"
              onClick={() => onNavigate('/credit')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover cursor-pointer"
            >
              เปิด Credit Sales <ArrowRight className="w-3.5 h-3.5" />
            </button>
          }
          items={agingItems}
          emptyMessage="ยังไม่มีบัญชีสินเชื่อในระบบ"
          onItemClick={() => onNavigate('/credit')}
        />
      </div>

      <div className="xl:col-span-6 bg-white rounded-card border border-border shadow-card p-5">
        <h3 className="text-sm font-semibold text-text-primary">
          คำขอเพิ่มวงเงินสินเชื่อรออนุมัติ ({pendingCreditRequests.length})
        </h3>
        <p className="text-xs text-text-secondary mt-0.5 mb-4">
          ตรวจสอบข้อมูลและกดอนุมัติหรือปฏิเสธผ่านหน้าต่างยืนยันได้ทันที
        </p>

        {pendingCreditRequests.length === 0 ? (
          <div className="py-8 text-center text-xs text-emerald-700 bg-bg-subtle rounded-xl border border-dashed border-border">
            ไม่มีคำขอเพิ่มวงเงินค้างพิจารณา
          </div>
        ) : (
          <div className="divide-y divide-divider">
            {pendingCreditRequests.map((req) => (
              <div
                key={req.id}
                className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-text-primary">{req.customerName}</span>
                    <TierBadge tier={req.tier} />
                    <GradeBadge grade={req.grade} />
                  </div>
                  <p className="text-[11px] text-text-secondary mt-0.5 font-mono">
                    {formatBaht(req.currentLimit)} → {formatBaht(req.requestedLimit)} · ตรงเวลา {req.onTimePaymentRate}%
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenCreditDecision(req.id, 'approve')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold hover:bg-brand-hover cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> อนุมัติ
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenCreditDecision(req.id, 'reject')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-white text-rose-600 text-xs font-semibold hover:bg-bg-subtle cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> ปฏิเสธ
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

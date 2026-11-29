import React from 'react';
import { ArrowRight, Check, CheckCircle2, X } from 'lucide-react';
import type { ExecutiveAlertItem } from '../../types/dashboard';
import { StatusBadge } from '../common/StatusBadge';

interface ActionableAlertsPanelProps {
  alerts: ExecutiveAlertItem[];
  onNavigate: (route: string) => void;
  onOpenCreditDecision: (requestId: string, decision: 'approve' | 'reject') => void;
}

export const ActionableAlertsPanel: React.FC<ActionableAlertsPanelProps> = ({
  alerts,
  onNavigate,
  onOpenCreditDecision,
}) => {
  return (
    <div className="bg-white rounded-card border border-border shadow-card p-5 flex flex-col">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">
            สิ่งที่ต้องตัดสินใจวันนี้ (Actionable Alerts)
          </h3>
          <p className="text-xs text-text-secondary mt-0.5">
            เรียงตามระดับความเร่งด่วน — กดอนุมัติคำขอวงเงินหรือกระโดดไปหน้างานได้ทันที
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold font-mono text-text-secondary">
          <span
            className={`w-2 h-2 rounded-full ${
              alerts.some((a) => a.severity === 'danger')
                ? 'bg-rose-500'
                : alerts.length > 0
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
            }`}
          />
          {alerts.length} รายการ
        </span>
      </div>

      {alerts.length === 0 ? (
        <div className="py-8 px-4 rounded-xl bg-bg-subtle border border-dashed border-border flex flex-col items-center justify-center text-center gap-2">
          <CheckCircle2 className="w-6 h-6 text-emerald-600" />
          <p className="text-sm font-medium text-text-primary">ไม่มีรายการเร่งด่วนค้างพิจารณา</p>
          <p className="text-xs text-text-secondary">
            เคส SLA, คำขอสินเชื่อ และคำขอ PDPA ทั้งหมดอยู่ในเกณฑ์ปกติ
          </p>
        </div>
      ) : (
        <div className="divide-y divide-divider">
          {alerts.slice(0, 6).map((alert) => (
            <div
              key={alert.id}
              className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <StatusBadge status={alert.statusLabel} />
                  <span className="text-sm font-medium text-text-primary truncate">
                    {alert.title}
                  </span>
                </div>
                <p className="text-xs text-text-secondary mt-1 truncate">{alert.subtitle}</p>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="text-xs font-mono font-semibold text-text-primary tabular-nums mr-1">
                  {alert.metricLabel}
                </span>

                {alert.kind === 'credit_approval' && alert.creditRequestId ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenCreditDecision(alert.creditRequestId!, 'approve')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold hover:bg-brand-hover transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      อนุมัติ
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCreditDecision(alert.creditRequestId!, 'reject')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-white text-rose-600 text-xs font-semibold hover:bg-bg-subtle transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      ปฏิเสธ
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate(alert.route)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-white text-brand-deep text-xs font-semibold hover:bg-[#EAF2FC] hover:border-brand/30 transition-colors cursor-pointer"
                  >
                    จัดการ
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

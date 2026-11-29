import React from 'react';
import { ArrowRight, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { CreditDecisionState } from '../../hooks/useExecutiveDashboard';
import { Modal } from '../common/Modal';
import { TierBadge } from '../common/TierBadge';
import { GradeBadge } from '../common/GradeBadge';

interface CreditDecisionModalProps {
  decisionState: CreditDecisionState | null;
  onClose: () => void;
  onConfirm: () => void;
}

export const CreditDecisionModal: React.FC<CreditDecisionModalProps> = ({
  decisionState,
  onClose,
  onConfirm,
}) => {
  if (!decisionState) return null;

  const { request, decision } = decisionState;
  const isApprove = decision === 'approve';
  const delta = request.requestedLimit - request.currentLimit;
  const deltaPercent =
    request.currentLimit > 0 ? Math.round((delta / request.currentLimit) * 100) : 0;

  return (
    <Modal
      isOpen={Boolean(decisionState)}
      onClose={onClose}
      title={isApprove ? 'ยืนยันอนุมัติเพิ่มวงเงินสินเชื่อ' : 'ยืนยันปฏิเสธคำขอเพิ่มวงเงิน'}
      subtitle={`คำขอ ${request.id} · บันทึก Audit Log และอัปเดตวงเงินลูกค้าทันที`}
      maxWidth="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg border border-border bg-white text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-bg-subtle transition-colors cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer ${
              isApprove
                ? 'bg-brand hover:bg-brand-hover'
                : 'bg-rose-600 hover:bg-rose-700'
            }`}
          >
            {isApprove ? 'ยืนยันอนุมัติวงเงินใหม่' : 'ยืนยันปฏิเสธคำขอ'}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3 p-3.5 rounded-xl bg-bg-subtle border border-border">
          {isApprove ? (
            <ShieldCheck className="w-5 h-5 text-brand flex-shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-text-primary">
                {request.customerName}
              </span>
              <TierBadge tier={request.tier} />
              <GradeBadge grade={request.grade} />
            </div>
            <p className="text-xs text-text-secondary mt-1">{request.sourceNote}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center p-3.5 rounded-xl border border-border bg-white">
          <div>
            <div className="text-[11px] text-text-secondary">วงเงินเดิม</div>
            <div className="text-sm font-semibold font-mono tabular-nums text-text-primary mt-0.5">
              ฿{request.currentLimit.toLocaleString('th-TH')}
            </div>
          </div>
          <div className="flex items-center justify-center text-text-muted">
            <ArrowRight className="w-4 h-4" />
          </div>
          <div className="sm:text-right">
            <div className="text-[11px] text-text-secondary">วงเงินที่ขอ</div>
            <div className="text-sm font-bold font-mono tabular-nums text-brand-deep mt-0.5">
              ฿{request.requestedLimit.toLocaleString('th-TH')}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs px-1">
          <span className="text-text-secondary">ส่วนต่างวงเงินที่เพิ่มขึ้น</span>
          <span className="font-mono font-semibold text-emerald-600 tabular-nums">
            +฿{delta.toLocaleString('th-TH')} (+{deltaPercent}%)
          </span>
        </div>
        <div className="flex items-center justify-between text-xs px-1">
          <span className="text-text-secondary">อัตราการชำระตรงเวลา (On-Time Rate)</span>
          <span className="font-mono font-semibold text-text-primary tabular-nums">
            {request.onTimePaymentRate}%
          </span>
        </div>
      </div>
    </Modal>
  );
};

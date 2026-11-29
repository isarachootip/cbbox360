import React from 'react';
import { ArrowRight, PhoneIncoming, PhoneMissed, PhoneOutgoing } from 'lucide-react';

interface VoiceSummaryCardProps {
  inbound: number;
  outbound: number;
  missed: number;
  totalCalls: number;
  activeCalls: number;
  onNavigate: (route: string) => void;
}

export const VoiceSummaryCard: React.FC<VoiceSummaryCardProps> = ({
  inbound,
  outbound,
  missed,
  totalCalls,
  activeCalls,
  onNavigate,
}) => {
  return (
    <div className="bg-white rounded-card border border-border shadow-card p-5 flex flex-col justify-between gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">สรุปการโทร Voice (3CX PBX)</h3>
          <p className="text-xs text-text-secondary mt-0.5">
            ปริมาณสายโทรเข้า–ออกและสายที่ไม่ได้รับล่าสุด
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/voice')}
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover cursor-pointer"
        >
          เปิด Voice <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-bg-subtle border border-border p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <PhoneIncoming className="w-3.5 h-3.5 text-brand" />
            สายโทรเข้า
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-text-primary mt-1.5">
            {inbound}
          </div>
        </div>
        <div className="rounded-xl bg-bg-subtle border border-border p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <PhoneOutgoing className="w-3.5 h-3.5 text-emerald-600" />
            สายโทรออก
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-text-primary mt-1.5">
            {outbound}
          </div>
        </div>
        <div className="rounded-xl bg-bg-subtle border border-border p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <PhoneMissed className="w-3.5 h-3.5 text-rose-600" />
            ไม่ได้รับสาย
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-rose-600 mt-1.5">
            {missed}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-text-secondary pt-2 border-t border-divider">
        <span>รวมบันทึกการโทรทั้งหมด</span>
        <span className="font-mono font-semibold text-text-primary tabular-nums">
          {totalCalls} สาย {activeCalls > 0 ? `(กำลังสนทนา ${activeCalls})` : ''}
        </span>
      </div>
    </div>
  );
};

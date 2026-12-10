/**
 * CopilotMinimizedBar.tsx — Compact floating live-call status pill displayed
 * when minimized during an active voice session so staff can browse CB360 pages.
 */
import React from 'react';
import { Maximize2, PhoneOff } from 'lucide-react';
import { CopilotMicMode, CopilotVoiceStatus } from '../../types/copilot';

interface CopilotMinimizedBarProps {
  status: CopilotVoiceStatus;
  micMode: CopilotMicMode;
  remainingSeconds: number;
  onExpand: () => void;
  onHangUp: () => void;
}

const formatTimer = (totalSec: number): string => {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

export const CopilotMinimizedBar: React.FC<CopilotMinimizedBarProps> = ({
  status,
  micMode,
  remainingSeconds,
  onExpand,
  onHangUp,
}) => {
  const statusLabel =
    status === 'speaking' ? 'กำลังพูด...' : status === 'connecting' ? 'กำลังเชื่อมต่อ...' : 'กำลังฟัง...';

  return (
    <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-white border border-border shadow-lg">
      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
      <div className="flex flex-col leading-tight min-w-0">
        <span className="text-xs font-bold text-text-primary truncate">CB360 Copilot</span>
        <span className="text-[11px] font-mono text-text-secondary">
          {formatTimer(remainingSeconds)} · {micMode === 'PTT' ? 'กดค้างปุ่ม →' : statusLabel}
        </span>
      </div>
      <button
        type="button"
        onClick={onExpand}
        aria-label="เปิดหน้าต่างเต็ม"
        title="เปิดหน้าต่างเต็ม"
        className="p-1.5 rounded-full text-text-secondary hover:text-brand hover:bg-bg-subtle transition-colors"
      >
        <Maximize2 className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={onHangUp}
        aria-label="วางสาย"
        title="วางสาย"
        className="p-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white transition-colors"
      >
        <PhoneOff className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

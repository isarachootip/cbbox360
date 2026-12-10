import React from 'react';
import { Briefcase, Code, Zap } from 'lucide-react';

interface ConnectorsHeaderActionsProps {
  onOpenTemplates: () => void;
  onOpenLine: () => void;
  onOpenSimulator: () => void;
  onOpenWidget: () => void;
}

export const ConnectorsHeaderActions: React.FC<ConnectorsHeaderActionsProps> = ({
  onOpenTemplates,
  onOpenLine,
  onOpenSimulator,
  onOpenWidget,
}) => (
  <div className="flex items-center gap-2">
    <button
      onClick={onOpenTemplates}
      className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-border hover:bg-bg-subtle text-brand rounded-lg text-xs font-semibold shadow-sm transition-colors"
    >
      <Briefcase className="w-3.5 h-3.5 text-brand" />
      <span>เทมเพลตธุรกิจ (Hospital / Logistics / Auto)</span>
    </button>
    <button
      onClick={onOpenLine}
      className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#06C755] hover:bg-[#05b34c] text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
    >
      <span className="font-extrabold text-[11px] bg-white/20 px-1 py-0.5 rounded">LINE</span>
      <span>ตั้งค่า LINE OA</span>
    </button>
    <button
      onClick={onOpenSimulator}
      className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
    >
      <Zap className="w-3.5 h-3.5" />
      <span>จำลอง Event</span>
    </button>
    <button
      onClick={onOpenWidget}
      className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-border hover:bg-bg-subtle text-text-primary rounded-lg text-xs font-semibold shadow-sm transition-colors"
    >
      <Code className="w-3.5 h-3.5 text-brand" />
      <span>Web Widget</span>
    </button>
  </div>
);

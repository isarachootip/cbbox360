/**
 * CopilotFab.tsx — Floating bottom-right action button matching Steakboss's
 * state-aware UX (Mic+Chat -> Close X -> Start Voice Call -> Hold-to-Talk PTT)
 * styled in CB360 Light Blue (#1F6FD1) Clean UI.
 */
import React from 'react';
import { Mic, MessageCircle, X, PhoneCall } from 'lucide-react';
import { CopilotMicMode, CopilotTab } from '../../types/copilot';

interface CopilotFabProps {
  isOpen: boolean;
  isMinimized: boolean;
  activeTab: CopilotTab;
  isLive: boolean;
  micMode: CopilotMicMode;
  isPttPressed: boolean;
  onToggleOpen: () => void;
  onStartVoice: () => void;
  onPttChange: (pressed: boolean) => void;
}

export const CopilotFab: React.FC<CopilotFabProps> = ({
  isOpen,
  isMinimized,
  activeTab,
  isLive,
  micMode,
  isPttPressed,
  onToggleOpen,
  onStartVoice,
  onPttChange,
}) => {
  // Live call in PTT mode (both open and minimized)
  if (isLive && micMode === 'PTT' && (isMinimized || (isOpen && activeTab === 'voice'))) {
    return (
      <div className="flex items-center gap-2">
        {!isMinimized && (
          <span className="px-3 py-1.5 rounded-full bg-white border border-border shadow-md text-xs font-semibold text-text-primary select-none">
            {isPttPressed ? 'กำลังพูด...' : 'กดค้างพูด'}
          </span>
        )}
        <button
          type="button"
          aria-label="กดค้างเพื่อพูดกับ CB360 Copilot"
          title="กดค้างเพื่อพูด"
          onMouseDown={() => onPttChange(true)}
          onMouseUp={() => onPttChange(false)}
          onMouseLeave={() => isPttPressed && onPttChange(false)}
          onTouchStart={(e) => {
            e.preventDefault();
            onPttChange(true);
          }}
          onTouchEnd={() => onPttChange(false)}
          className={`relative w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all select-none ${
            isPttPressed
              ? 'bg-emerald-600 text-white scale-105 ring-4 ring-emerald-200'
              : 'bg-brand hover:bg-brand-hover text-white'
          }`}
        >
          <Mic className="w-6 h-6" />
        </button>
      </div>
    );
  }

  // Open on Voice tab while idle -> Tap to start voice call
  if (isOpen && !isMinimized && activeTab === 'voice' && !isLive) {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onStartVoice}
          className="px-3.5 py-2 rounded-full bg-white hover:bg-bg-subtle border border-border shadow-md text-xs font-semibold text-brand transition-colors"
        >
          แตะเริ่มคุยเสียง
        </button>
        <button
          type="button"
          onClick={onStartVoice}
          aria-label="เริ่มคุยเสียงสดกับ CB360 Copilot"
          title="แตะเริ่มคุยเสียงสด"
          className="relative w-14 h-14 rounded-full bg-brand hover:bg-brand-hover text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105"
        >
          <span className="absolute inset-0 rounded-full bg-brand/40 animate-ping" />
          <PhoneCall className="relative w-6 h-6" />
        </button>
      </div>
    );
  }

  // Open on Chat tab (or AUTO live call) -> Close button
  if (isOpen && !isMinimized) {
    return (
      <button
        type="button"
        onClick={onToggleOpen}
        aria-label="ปิดหน้าต่างผู้ช่วย"
        title="ปิดหน้าต่างผู้ช่วย"
        className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white hover:bg-bg-subtle text-text-primary border border-border shadow-lg flex items-center justify-center transition-all"
      >
        <X className="w-5 h-5" />
      </button>
    );
  }

  // Default closed FAB (Mic + Chat badge)
  return (
    <button
      type="button"
      onClick={onToggleOpen}
      aria-label="คุยเสียงหรือแชทกับ CB360 Copilot"
      title="คุยเสียงหรือแชทกับ CB360 Copilot"
      className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-brand hover:bg-brand-hover text-white shadow-lg flex items-center justify-center transition-all hover:scale-105"
    >
      <Mic className="w-6 h-6" />
      <span className="absolute bottom-1.5 right-1.5 w-4 h-4 rounded-full bg-white text-brand border border-brand/20 flex items-center justify-center shadow-sm">
        <MessageCircle className="w-2.5 h-2.5" />
      </span>
    </button>
  );
};

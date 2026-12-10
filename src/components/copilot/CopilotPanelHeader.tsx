/**
 * CopilotPanelHeader.tsx — Dual-tab header ("คุยเสียงสด" + "แชทพิมพ์")
 * with Minimize (while on a live call) or Close button.
 */
import React from 'react';
import { Mic, MessageCircle, Minus, X } from 'lucide-react';
import { CopilotTab } from '../../types/copilot';

interface CopilotPanelHeaderProps {
  activeTab: CopilotTab;
  isLive: boolean;
  onSelectTab: (tab: CopilotTab) => void;
  onMinimize: () => void;
  onClose: () => void;
}

export const CopilotPanelHeader: React.FC<CopilotPanelHeaderProps> = ({
  activeTab,
  isLive,
  onSelectTab,
  onMinimize,
  onClose,
}) => {
  return (
    <header className="flex items-center justify-between px-3 py-2.5 bg-bg-subtle border-b border-border rounded-t-2xl">
      <div className="flex items-center gap-1.5" role="tablist" aria-label="โหมดผู้ช่วย AI">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'voice'}
          onClick={() => onSelectTab('voice')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            activeTab === 'voice'
              ? 'bg-white text-brand border border-border shadow-sm'
              : 'text-text-secondary hover:text-text-primary hover:bg-white/60'
          }`}
        >
          <Mic className="w-3.5 h-3.5" />
          <span>คุยเสียงสด</span>
          {isLive && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'chat'}
          onClick={() => onSelectTab('chat')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            activeTab === 'chat'
              ? 'bg-white text-brand border border-border shadow-sm'
              : 'text-text-secondary hover:text-text-primary hover:bg-white/60'
          }`}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>แชทพิมพ์</span>
        </button>
      </div>

      {isLive ? (
        <button
          type="button"
          onClick={onMinimize}
          aria-label="ย่อเป็นแถบคุยเสียง"
          title="ย่อเป็นแถบคุยเสียง (สายไม่หลุด)"
          className="p-1.5 rounded-lg text-text-secondary hover:text-brand hover:bg-white transition-colors"
        >
          <Minus className="w-4 h-4" />
        </button>
      ) : (
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดหน้าต่าง"
          title="ปิดหน้าต่าง"
          className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </header>
  );
};

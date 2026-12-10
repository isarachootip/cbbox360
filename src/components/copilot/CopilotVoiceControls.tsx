/**
 * CopilotVoiceControls.tsx — Bottom controls for the Live Voice tab:
 * Speak/Type mode toggle, Mic mode selector (PTT / AUTO), text input, and Hang Up button.
 */
import React, { useState } from 'react';
import { Mic, Keyboard, PhoneOff, Send } from 'lucide-react';
import { CopilotMicMode, CopilotVoiceInputMode } from '../../types/copilot';

interface CopilotVoiceControlsProps {
  isLive: boolean;
  micMode: CopilotMicMode;
  onChangeMicMode: (mode: CopilotMicMode) => void;
  inputMode: CopilotVoiceInputMode;
  onChangeInputMode: (mode: CopilotVoiceInputMode) => void;
  onSendText: (text: string) => void;
  onHangUp: () => void;
}

export const CopilotVoiceControls: React.FC<CopilotVoiceControlsProps> = ({
  isLive,
  micMode,
  onChangeMicMode,
  inputMode,
  onChangeInputMode,
  onSendText,
  onHangUp,
}) => {
  const [draft, setDraft] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSendText(draft);
    setDraft('');
  };

  return (
    <div className="p-3 bg-white border-t border-border space-y-2.5 rounded-b-2xl">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded-lg bg-bg-subtle p-0.5 border border-border">
          <button
            type="button"
            onClick={() => onChangeInputMode('speak')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
              inputMode === 'speak' ? 'bg-white text-brand shadow-sm' : 'text-text-secondary'
            }`}
          >
            <Mic className="w-3 h-3" />
            <span>พูด</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeInputMode('type')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
              inputMode === 'type' ? 'bg-white text-brand shadow-sm' : 'text-text-secondary'
            }`}
          >
            <Keyboard className="w-3 h-3" />
            <span>พิมพ์</span>
          </button>
        </div>

        {isLive && (
          <button
            type="button"
            onClick={onHangUp}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
          >
            <PhoneOff className="w-3.5 h-3.5" />
            <span>วางสาย</span>
          </button>
        )}
      </div>

      {inputMode === 'speak' ? (
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="cb360-mic-mode" className="text-[11px] font-medium text-text-secondary">
            โหมดไมค์
          </label>
          <select
            id="cb360-mic-mode"
            aria-label="เลือกโหมดไมโครโฟน"
            value={micMode}
            onChange={(e) => onChangeMicMode(e.target.value as CopilotMicMode)}
            className="flex-1 max-w-[210px] px-2.5 py-1.5 text-xs bg-bg-subtle border border-border rounded-lg text-text-primary focus:outline-none focus:border-brand"
          >
            <option value="PTT">กดค้างเพื่อพูด (PTT)</option>
            <option value="AUTO">อัตโนมัติ (AUTO)</option>
          </select>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              isLive
                ? 'พิมพ์คำถามส่งเข้าสายคุยสด...'
                : 'พิมพ์ข้อความเพื่อเริ่มคุยกับ CB360 Copilot...'
            }
            className="flex-1 px-3 py-2 text-xs bg-bg-subtle border border-border rounded-xl text-text-primary focus:outline-none focus:border-brand"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="ส่งข้อความเข้าสายคุยสด"
            className="p-2 rounded-xl bg-brand hover:bg-brand-hover disabled:opacity-40 text-white transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      )}

      {inputMode === 'speak' && !isLive && (
        <p className="text-[11px] text-text-secondary text-right">
          แตะปุ่มสีน้ำเงินมุมขวาล่างเพื่อเริ่มคุยเสียง ↘
        </p>
      )}
    </div>
  );
};

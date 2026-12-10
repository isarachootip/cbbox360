/**
 * CopilotVoiceTab.tsx — Live voice & hybrid text interaction tab
 * powered by Gemini Live API, styled with CB360 Clean UI.
 */
import React, { useEffect, useRef } from 'react';
import { Mic, MicOff, RefreshCw } from 'lucide-react';
import {
  CopilotMessage,
  CopilotMicMode,
  CopilotVoiceInputMode,
  CopilotVoiceStatus,
} from '../../types/copilot';
import { CopilotVoiceControls } from './CopilotVoiceControls';

interface CopilotVoiceTabProps {
  status: CopilotVoiceStatus;
  isLive: boolean;
  micMode: CopilotMicMode;
  onChangeMicMode: (mode: CopilotMicMode) => void;
  inputMode: CopilotVoiceInputMode;
  onChangeInputMode: (mode: CopilotVoiceInputMode) => void;
  audioLevel: number;
  remainingSeconds: number;
  messages: CopilotMessage[];
  onSendText: (text: string) => void;
  onReconnect: () => void;
  onHangUp: () => void;
}

const formatCountdown = (sec: number): string => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

const getStatusDisplay = (status: CopilotVoiceStatus) => {
  switch (status) {
    case 'connecting':
      return { dot: 'bg-amber-500 animate-pulse', text: 'text-amber-600', label: 'กำลังเชื่อมต่อสายคุยสด...' };
    case 'listening':
      return { dot: 'bg-emerald-500 animate-pulse', text: 'text-emerald-600', label: 'CB360 Copilot กำลังฟังอยู่ครับ...' };
    case 'speaking':
      return { dot: 'bg-blue-500 animate-pulse', text: 'text-blue-600', label: 'CB360 Copilot กำลังพูด...' };
    case 'error':
      return { dot: 'bg-rose-500', text: 'text-rose-600', label: 'เชื่อมต่อไม่สำเร็จ' };
    default:
      return { dot: 'bg-slate-400', text: 'text-slate-500', label: 'พร้อมคุยเสียงสด' };
  }
};

export const CopilotVoiceTab: React.FC<CopilotVoiceTabProps> = ({
  status,
  isLive,
  micMode,
  onChangeMicMode,
  inputMode,
  onChangeInputMode,
  audioLevel,
  remainingSeconds,
  messages,
  onSendText,
  onReconnect,
  onHangUp,
}) => {
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const st = getStatusDisplay(status);

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Voice Status Header */}
      <div className="px-4 py-3 bg-white border-b border-divider flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 border ${
              isLive ? 'bg-blue-50 text-brand border-brand/30' : 'bg-bg-subtle text-text-secondary border-border'
            }`}
          >
            {status === 'error' ? <MicOff className="w-5 h-5 text-rose-500" /> : <Mic className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${st.text}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
              <span className="truncate">{st.label}</span>
            </div>
            <p className="text-[11px] text-text-secondary truncate">
              {isLive
                ? 'ย่อหน้าต่างเพื่อดูเมนูอื่นได้โดยสายไม่หลุด'
                : 'ถามข้อมูลงาน เคสลูกค้า หรือฐานความรู้ด้วยเสียง'}
            </p>
          </div>
        </div>

        {isLive && (
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span className="font-mono text-xs font-semibold text-text-secondary">
              {formatCountdown(remainingSeconds)}
            </span>
            <button
              type="button"
              onClick={onReconnect}
              title="รีเฟรชสายคุย"
              aria-label="รีเฟรชสายคุย"
              className="p-1.5 rounded-lg text-text-secondary hover:text-brand hover:bg-bg-subtle transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Live Audio Level Bar */}
      {isLive && (
        <div className="px-4 py-1.5 bg-bg-subtle border-b border-divider">
          <div className="h-1.5 w-full rounded-full bg-border overflow-hidden">
            <div
              className="h-full bg-brand transition-all duration-100 rounded-full"
              style={{ width: `${Math.max(4, audioLevel)}%` }}
            />
          </div>
        </div>
      )}

      {/* Transcript Messages */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5 bg-bg-app/50">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${
              m.role === 'user' ? 'items-end' : m.role === 'system' ? 'items-center' : 'items-start'
            }`}
          >
            {m.role === 'system' ? (
              <span className="text-[11px] text-text-secondary text-center px-3 py-1.5 rounded-lg bg-white/80 border border-divider">
                {m.text}
              </span>
            ) : (
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed whitespace-pre-wrap shadow-sm ${
                  m.role === 'user'
                    ? 'bg-brand text-white rounded-br-sm'
                    : 'bg-white text-text-primary border border-border rounded-bl-sm'
                }`}
              >
                {m.text}
              </div>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <CopilotVoiceControls
        isLive={isLive}
        micMode={micMode}
        onChangeMicMode={onChangeMicMode}
        inputMode={inputMode}
        onChangeInputMode={onChangeInputMode}
        onSendText={onSendText}
        onHangUp={onHangUp}
      />
    </div>
  );
};

/**
 * CopilotChatTab.tsx — Text chat tab ("แชทพิมพ์") with CB360 quick-reply pills,
 * Knowledge Base citations, and clean status indicator.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Send, Trash2, BookOpen } from 'lucide-react';
import { COPILOT_QUICK_REPLIES, CopilotMessage } from '../../types/copilot';

interface CopilotChatTabProps {
  messages: CopilotMessage[];
  isSending: boolean;
  onSend: (text: string) => void;
  onClear: () => void;
}

export const CopilotChatTab: React.FC<CopilotChatTabProps> = ({
  messages,
  isSending,
  onSend,
  onClear,
}) => {
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || isSending) return;
    onSend(draft);
    setDraft('');
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Sub-header */}
      <div className="px-4 py-2.5 bg-white border-b border-divider flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-bold text-text-primary truncate">CB360 Copilot · แชทและค้นหา KB</span>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 flex-shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Active</span>
          </span>
        </div>
        <button
          type="button"
          onClick={onClear}
          title="ล้างประวัติแชท"
          aria-label="ล้างประวัติแชท"
          className="p-1 rounded-lg text-text-secondary hover:text-rose-600 hover:bg-bg-subtle transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5 bg-bg-app/50">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${
              m.role === 'user' ? 'items-end' : m.role === 'system' ? 'items-center' : 'items-start'
            }`}
          >
            {m.role === 'system' ? (
              <span className="text-[11px] text-rose-600 text-center px-3 py-1.5 rounded-lg bg-white border border-divider">
                {m.text}
              </span>
            ) : (
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed whitespace-pre-wrap shadow-sm ${
                  m.role === 'user'
                    ? 'bg-brand text-white rounded-br-sm'
                    : 'bg-white text-text-primary border border-border rounded-bl-sm'
                }`}
              >
                <div>{m.text}</div>
                {m.citations && m.citations.length > 0 && (
                  <div className="mt-2 pt-1.5 border-t border-divider space-y-1">
                    {m.citations.slice(0, 2).map((c, idx) => (
                      <div key={idx} className="flex items-center gap-1 text-[10px] text-brand font-medium">
                        <BookOpen className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{c.title}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            <span className="text-[10px] text-text-secondary mt-0.5 px-1">{m.timestamp}</span>
          </div>
        ))}

        {isSending && (
          <div className="flex items-start">
            <div className="px-3.5 py-2 rounded-2xl rounded-bl-sm bg-white border border-border text-xs text-text-secondary inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-brand animate-pulse" />
              <span>กำลังคิดคำตอบ...</span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Replies + Input */}
      <div className="p-3 bg-white border-t border-border space-y-2 rounded-b-2xl">
        <div className="flex flex-wrap gap-1.5">
          {COPILOT_QUICK_REPLIES.map((qr) => (
            <button
              key={qr.label}
              type="button"
              disabled={isSending}
              onClick={() => onSend(qr.prompt)}
              className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-bg-subtle hover:bg-[#EAF2FC] text-brand border border-border transition-colors disabled:opacity-50"
            >
              {qr.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="พิมพ์ถามข้อมูลลูกค้า / เคส / คู่มือ KB..."
            className="flex-1 px-3 py-2 text-xs bg-bg-subtle border border-border rounded-xl text-text-primary focus:outline-none focus:border-brand"
          />
          <button
            type="submit"
            disabled={!draft.trim() || isSending}
            aria-label="ส่งข้อความ"
            className="p-2 rounded-xl bg-brand hover:bg-brand-hover disabled:opacity-40 text-white transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

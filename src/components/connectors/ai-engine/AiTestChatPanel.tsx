import React, { useEffect, useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { useToast } from '../../../context/ToastContext';
import { testAiChat } from '../../../services/aiEngineApi';
import type { AiChatReply } from '../../../types/aiEngine';
import { getSampleMessage } from './aiEngineSamples';

interface AiTestChatPanelProps {
  packId: string;
}

const ReplyCard: React.FC<{ reply: AiChatReply }> = ({ reply }) => (
  <div className="p-3 rounded-xl bg-bg-subtle border border-border space-y-2">
    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
      <span className="font-bold text-brand">
        Pack: {reply.packId} · Provider: {reply.provider} ({reply.model})
      </span>
      <span className="font-mono text-text-secondary">
        {reply.fastPath ? 'Fast-Path ⚡' : `RAG Hits: ${reply.ragHits || 0}`} · {reply.latencyMs}ms ·{' '}
        {reply.usage.totalTokens} tokens
      </span>
    </div>
    <p className="text-text-primary leading-relaxed">{reply.replyText}</p>
    {reply.citations && reply.citations.length > 0 && (
      <div className="pt-2 border-t border-divider space-y-1 text-[11px]">
        <div className="font-semibold text-text-secondary">แหล่งอ้างอิงเอกสาร RAG (Citations):</div>
        {reply.citations.map((c) => (
          <div key={`${c.documentId}-${c.title}`} className="text-text-primary flex items-center justify-between gap-2">
            <span className="font-medium text-brand">· {c.title}</span>
            <span className="font-mono text-text-secondary">{(c.score * 100).toFixed(0)}%</span>
          </div>
        ))}
      </div>
    )}
  </div>
);

export const AiTestChatPanel: React.FC<AiTestChatPanelProps> = ({ packId }) => {
  const { showToast } = useToast();
  const [message, setMessage] = useState(getSampleMessage(packId));
  const [reply, setReply] = useState<AiChatReply | null>(null);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => setMessage(getSampleMessage(packId)), [packId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setIsSending(true);
    const res = await testAiChat(packId, message.trim());
    setIsSending(false);
    if (res.ok) {
      setReply(res.data);
      showToast(`AI ตอบกลับสำเร็จ (${res.data.latencyMs}ms)`, 'success');
    } else {
      showToast(`AI ไม่พร้อมตอบ: ${res.reason}`, 'warning');
    }
  };

  return (
    <div className="space-y-3">
      <form onSubmit={(e) => void handleSubmit(e)} className="flex gap-2">
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="พิมพ์ข้อความทดสอบ Business Pack & RAG..."
          className="flex-1 px-3 py-1.5 border border-border rounded-lg focus:outline-none focus:border-brand"
        />
        <button
          type="submit"
          disabled={isSending || !message.trim()}
          className="px-3.5 py-1.5 bg-brand hover:bg-brand-hover text-white rounded-lg font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
        >
          {isSending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          <span>ทดสอบ AI</span>
        </button>
      </form>
      {reply && <ReplyCard reply={reply} />}
    </div>
  );
};

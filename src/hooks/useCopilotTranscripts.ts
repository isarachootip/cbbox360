/**
 * useCopilotTranscripts.ts — Manages streaming voice transcript & system messages
 * for the CB360 Gemini Live voice session.
 */
import { useState, useCallback } from 'react';
import { CopilotMessage } from '../types/copilot';

const nowTime = (): string => {
  const d = new Date();
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
};

const INITIAL_MESSAGE: CopilotMessage = {
  id: 'voice-idle',
  role: 'system',
  text: 'เลือกโหมดอัตโนมัติ หรือกดค้างเพื่อพูด (PTT) ด้านล่าง แล้วกดเริ่มคุยเสียงสดกับ CB360 Copilot ได้เลยครับ',
  timestamp: nowTime(),
};

export const useCopilotTranscripts = () => {
  const [messages, setMessages] = useState<CopilotMessage[]>([INITIAL_MESSAGE]);

  const appendMessage = useCallback((role: CopilotMessage['role'], text: string) => {
    setMessages((prev) => [
      ...prev,
      { id: `${role}-${Date.now()}-${Math.random()}`, role, text, timestamp: nowTime() },
    ]);
  }, []);

  const upsertStreamingTranscript = useCallback((role: 'user' | 'assistant', chunk: string) => {
    if (!chunk.trim()) return;
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === role && last.isStreaming) {
        return [...prev.slice(0, -1), { ...last, text: `${last.text}${chunk}` }];
      }
      return [
        ...prev,
        { id: `${role}-${Date.now()}`, role, text: chunk, timestamp: nowTime(), isStreaming: true },
      ];
    });
  }, []);

  const finalizeStreaming = useCallback(() => {
    setMessages((prev) => prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m)));
  }, []);

  return {
    messages,
    appendMessage,
    upsertStreamingTranscript,
    finalizeStreaming,
  };
};

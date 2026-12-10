/**
 * useCopilotChat.ts — Manages the Text Chat tab ("แชทพิมพ์") state,
 * session history, quick-reply triggers, and /api/ai/copilot/chat requests.
 */
import { useState, useCallback, useEffect } from 'react';
import { CopilotMessage } from '../types/copilot';
import { sendCopilotChatMessage } from '../services/copilotApi';

const STORAGE_KEY = 'cb360_copilot_chat_v1';

const nowTime = (): string => {
  const d = new Date();
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
};

const createGreetingMessage = (): CopilotMessage => ({
  id: 'copilot-welcome',
  role: 'assistant',
  text: 'สวัสดีครับ ผม CB360 Copilot ผู้ช่วย AI สำหรับทีมงาน\nถามวิธีใช้งานระบบ ค้นหาข้อมูลฐานความรู้ (KB) หรือให้ช่วยร่างคำตอบลูกค้าได้เลยครับ',
  timestamp: nowTime(),
});

const loadInitialMessages = (): CopilotMessage[] => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [createGreetingMessage()];
    const parsed = JSON.parse(raw) as CopilotMessage[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [createGreetingMessage()];
  } catch {
    return [createGreetingMessage()];
  }
};

export const useCopilotChat = (currentPath: string) => {
  const [messages, setMessages] = useState<CopilotMessage[]>(loadInitialMessages);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // Ignore storage quota errors
    }
  }, [messages]);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || isSending) return;

      const userMsg: CopilotMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text,
        timestamp: nowTime(),
      };

      const history = messages
        .filter((m): m is CopilotMessage & { role: 'user' | 'assistant' } =>
          m.role === 'user' || m.role === 'assistant'
        )
        .slice(-10)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((prev) => [...prev, userMsg]);
      setIsSending(true);

      const res = await sendCopilotChatMessage({
        message: text,
        currentPath,
        history,
      });

      const assistantMsg: CopilotMessage = res.ok
        ? {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: res.data.replyText,
            citations: res.data.citations,
            timestamp: nowTime(),
          }
        : {
            id: `e-${Date.now()}`,
            role: 'system',
            text:
              res.reason === 'GEMINI_API_KEY_NOT_CONFIGURED'
                ? 'ยังไม่ได้ตั้งค่า Gemini API Key ในระบบ (ไปที่ ตั้งค่า > Bot & AI เพื่อกำหนดค่าครับ)'
                : `ไม่สามารถติดต่อผู้ช่วย AI ได้ในขณะนี้ (${res.reason})`,
            timestamp: nowTime(),
          };

      setMessages((prev) => [...prev, assistantMsg]);
      setIsSending(false);
    },
    [currentPath, isSending, messages]
  );

  const clearHistory = useCallback(() => {
    const fresh = [createGreetingMessage()];
    setMessages(fresh);
  }, []);

  return {
    messages,
    isSending,
    sendMessage,
    clearHistory,
  };
};

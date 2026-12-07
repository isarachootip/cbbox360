import React from 'react';
import type { AiEngineStatus } from '../../../types/aiEngine';

interface StatusLineProps {
  tone: 'ok' | 'warn' | 'idle';
  text: string;
}

const TONE_CLASSES: Record<StatusLineProps['tone'], { text: string; dot: string }> = {
  ok: { text: 'text-emerald-600', dot: 'bg-emerald-500' },
  warn: { text: 'text-amber-600', dot: 'bg-amber-500' },
  idle: { text: 'text-slate-500', dot: 'bg-slate-400' },
};

/** CB360 status style: transparent background + dot + colored text. */
const StatusLine: React.FC<StatusLineProps> = ({ tone, text }) => (
  <span className={`inline-flex items-center gap-1.5 font-semibold ${TONE_CLASSES[tone].text}`}>
    <span className={`w-1.5 h-1.5 rounded-full ${TONE_CLASSES[tone].dot}`} />
    <span>{text}</span>
  </span>
);

interface AiEngineStatusBadgeProps {
  status: AiEngineStatus | null;
  error: string | null;
}

export const AiEngineStatusBadge: React.FC<AiEngineStatusBadgeProps> = ({ status, error }) => {
  if (error) return <StatusLine tone="warn" text={`ตรวจสอบสถานะไม่ได้ · ${error}`} />;
  if (!status) return <StatusLine tone="idle" text="กำลังโหลดสถานะ..." />;

  const ragInMemory = status.rag.storageMode !== 'pgvector';
  return (
    <div className="flex flex-col items-end gap-0.5">
      {status.configured ? (
        <StatusLine tone="ok" text={`Gemini พร้อมตอบ · ${status.model}`} />
      ) : (
        <StatusLine tone="warn" text="ยังไม่ได้ตั้งค่า Gemini API Key (ตอบด้วย KM / ข้อความสำรอง)" />
      )}
      {ragInMemory ? (
        <StatusLine tone="warn" text="RAG: In-Memory (เอกสารจะหายเมื่อ restart)" />
      ) : (
        <StatusLine tone="ok" text={`RAG: pgvector · ${status.rag.embeddingProvider}`} />
      )}
    </div>
  );
};

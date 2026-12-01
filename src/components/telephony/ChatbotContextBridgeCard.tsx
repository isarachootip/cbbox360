import React, { useEffect, useState } from 'react';
import { Bot, Calendar } from 'lucide-react';
import type { ChatbotSessionContext } from '../../types';
import { lookupChatbotContextForCaller } from '../../services/chatbotBookingApi';

interface ChatbotContextBridgeCardProps {
  phone?: string;
  customerId?: string;
}

export const ChatbotContextBridgeCard: React.FC<ChatbotContextBridgeCardProps> = ({
  phone,
  customerId,
}) => {
  const [context, setContext] = useState<ChatbotSessionContext | null>(null);

  useEffect(() => {
    let active = true;
    void lookupChatbotContextForCaller(phone, customerId).then((res) => {
      if (active) setContext(res);
    });
    return () => {
      active = false;
    };
  }, [phone, customerId]);

  if (!context) return null;

  return (
    <div className="p-3.5 rounded-xl bg-white border border-brand/35 space-y-2 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="font-bold text-brand flex items-center gap-1.5">
          <Bot className="w-3.5 h-3.5" />
          <span>บริบทก่อนหน้าจาก AI Chatbot 24 ชม. (ลดการถามซ้ำ)</span>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>Synced</span>
        </span>
      </div>

      <p className="text-text-primary leading-relaxed">{context.summary}</p>

      {context.bookedAppointment && (
        <div className="p-2.5 rounded-lg bg-bg-subtle border border-border flex items-start justify-between gap-2 text-[11px]">
          <div className="space-y-0.5">
            <div className="font-semibold text-text-primary flex items-center gap-1">
              <Calendar className="w-3 h-3 text-brand" />
              <span>
                {context.bookedAppointment.doctorName} ({context.bookedAppointment.department})
              </span>
            </div>
            <div className="text-text-secondary">
              เวลานัด: {context.bookedAppointment.scheduledAt} · รหัส {context.bookedAppointment.id}
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${
              context.bookedAppointment.status === 'Confirmed'
                ? 'text-emerald-600'
                : 'text-slate-500'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                context.bookedAppointment.status === 'Confirmed'
                  ? 'bg-emerald-500'
                  : 'bg-slate-400'
              }`}
            />
            <span>{context.bookedAppointment.status}</span>
          </span>
        </div>
      )}

      {context.topics.length > 0 && (
        <div className="text-[11px] text-text-secondary">
          หัวข้อที่เคยถามบอท: <span className="text-text-primary">{context.topics.join(' · ')}</span>
        </div>
      )}
    </div>
  );
};

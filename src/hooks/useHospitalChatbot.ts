import { useState, useCallback } from 'react';
import type {
  ChatbotAppointmentRecord,
  ChatbotMessageTurn,
  HospitalSiteId,
} from '../types';
import {
  findChatbotContextForCaller,
  processHospitalChatbotMessage,
} from '../domain/chatbot/hospitalChatbotEngine';
import {
  loadStoredChatbotBookings,
  loadStoredChatbotContexts,
  saveStoredChatbotBookings,
  syncChatbotPayloadToBackend,
  upsertStoredChatbotContext,
} from '../services/chatbotBookingApi';

const formatTime = () => {
  const now = new Date();
  return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
};

const INITIAL_BOT_MESSAGE: ChatbotMessageTurn = {
  id: 'bot-welcome',
  sender: 'bot',
  timestamp: formatTime(),
  text: 'สวัสดีค่ะ AI Chatbot โรงพยาบาลพร้อมให้บริการตลอด 24 ชั่วโมงค่ะ สามารถจองนัดหมายแพทย์ ตรวจสอบเวลาทำการ เอกสารที่ต้องเตรียม หรือสิทธิการรักษาได้เลยนะคะ',
};

export const useHospitalChatbot = () => {
  const [siteId, setSiteId] = useState<HospitalSiteId>('phuket_dibuk');
  const [phone, setPhone] = useState('081-234-5678');
  const [customerName, setCustomerName] = useState('คุณสมชาย ใจดี');
  const [messages, setMessages] = useState<ChatbotMessageTurn[]>([INITIAL_BOT_MESSAGE]);
  const [quickReplies, setQuickReplies] = useState<string[]>([
    'จองนัด นพ.กิตติพงศ์ พรุ่งนี้ 09:30 น.',
    'สอบถามเวลาทำการ',
    'เอกสารที่ต้องเตรียม',
    'สิทธิประกันสุขภาพ AIA',
    'ขอยกเลิกนัด',
  ]);
  const [bookings, setBookings] = useState<ChatbotAppointmentRecord[]>(loadStoredChatbotBookings);

  const sendMessage = useCallback(
    (rawText: string) => {
      const text = rawText.trim();
      if (!text) return null;

      const prevCtx = findChatbotContextForCaller(loadStoredChatbotContexts(), phone);
      const reply = processHospitalChatbotMessage({
        text,
        phone,
        customerName: customerName.trim() || 'ผู้ป่วย',
        siteId,
        existingAppointments: bookings,
        previousContext: prevCtx,
      });

      const userTurn: ChatbotMessageTurn = {
        id: `usr-${Date.now()}`,
        sender: 'user',
        text,
        timestamp: formatTime(),
      };
      const botTurn: ChatbotMessageTurn = {
        id: `bot-${Date.now() + 1}`,
        sender: 'bot',
        text: reply.replyText,
        timestamp: formatTime(),
        intent: reply.intent,
        appointmentId: reply.createdAppointment?.id,
      };

      setMessages((prev) => [...prev, userTurn, botTurn]);
      setQuickReplies(reply.quickReplies);

      if (reply.createdAppointment) {
        const nextBookings = [reply.createdAppointment, ...bookings];
        setBookings(nextBookings);
        saveStoredChatbotBookings(nextBookings);
      } else if (reply.cancelledAppointmentId) {
        const nextBookings = bookings.map((b) =>
          b.id === reply.cancelledAppointmentId ? { ...b, status: 'Cancelled' as const } : b
        );
        setBookings(nextBookings);
        saveStoredChatbotBookings(nextBookings);
      }

      upsertStoredChatbotContext(reply.contextSnapshot);
      void syncChatbotPayloadToBackend(reply);

      return reply;
    },
    [bookings, customerName, phone, siteId]
  );

  return {
    siteId,
    setSiteId,
    phone,
    setPhone,
    customerName,
    setCustomerName,
    messages,
    quickReplies,
    bookings,
    sendMessage,
  };
};

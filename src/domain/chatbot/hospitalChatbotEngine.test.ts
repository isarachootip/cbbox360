import { describe, expect, it } from 'vitest';
import {
  detectHospitalChatbotIntent,
  findChatbotContextForCaller,
  processHospitalChatbotMessage,
} from './hospitalChatbotEngine';

describe('hospitalChatbotEngine', () => {
  it('classifies hospital chatbot intents accurately', () => {
    expect(detectHospitalChatbotIntent('ขอนัดหมอศูนย์หัวใจพรุ่งนี้ครับ')).toBe('book_appointment');
    expect(detectHospitalChatbotIntent('ขอยกเลิกนัดหมายครับ')).toBe('cancel_appointment');
    expect(detectHospitalChatbotIntent('โรงพยาบาลเปิดกี่โมงคะ')).toBe('faq_hours');
    expect(detectHospitalChatbotIntent('ต้องเตรียมเอกสารอะไรบ้าง')).toBe('faq_documents');
    expect(detectHospitalChatbotIntent('ใช้สิทธิประกันสุขภาพ AIA ได้ไหม')).toBe('faq_coverage');
  });

  it('books an appointment and builds omnichannel context snapshot', () => {
    const res = processHospitalChatbotMessage({
      text: 'จองนัด นพ.กิตติพงศ์ พรุ่งนี้ เวลา 09:30 น.',
      phone: '081-234-5678',
      customerName: 'คุณสมชาย ใจดี',
      siteId: 'phuket_dibuk',
    });

    expect(res.intent).toBe('book_appointment');
    expect(res.createdAppointment).toBeDefined();
    expect(res.createdAppointment?.doctorName).toContain('กิตติพงศ์');
    expect(res.createdAppointment?.status).toBe('Confirmed');
    expect(res.contextSnapshot.bookedAppointment?.id).toBe(res.createdAppointment?.id);
  });

  it('cancels an existing confirmed appointment by normalized phone', () => {
    const booked = processHospitalChatbotMessage({
      text: 'ขอนัดตรวจกระดูกกับ พญ.สุกัญญา',
      phone: '089-876-5432',
      customerName: 'คุณนภัสวรรณ',
      siteId: 'siriroj',
    });

    const cancelled = processHospitalChatbotMessage({
      text: 'ขอยกเลิกนัดครับ',
      phone: '0898765432',
      customerName: 'คุณนภัสวรรณ',
      siteId: 'siriroj',
      existingAppointments: booked.createdAppointment ? [booked.createdAppointment] : [],
    });

    expect(cancelled.intent).toBe('cancel_appointment');
    expect(cancelled.cancelledAppointmentId).toBe(booked.createdAppointment?.id);
    expect(cancelled.contextSnapshot.bookedAppointment?.status).toBe('Cancelled');
  });

  it('bridges chatbot context to voice caller by phone number format variations', () => {
    const booked = processHospitalChatbotMessage({
      text: 'จองนัดศูนย์หัวใจพรุ่งนี้',
      phone: '081-234-5678',
      customerName: 'คุณสมชาย ใจดี',
      siteId: 'phuket_dibuk',
    });

    const found = findChatbotContextForCaller([booked.contextSnapshot], '+66812345678');
    expect(found).not.toBeNull();
    expect(found?.customerName).toBe('คุณสมชาย ใจดี');
    expect(found?.bookedAppointment?.status).toBe('Confirmed');
  });
});

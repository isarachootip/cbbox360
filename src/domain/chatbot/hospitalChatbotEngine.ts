import type {
  ChatbotAppointmentRecord,
  ChatbotIntent,
  ChatbotReplyPayload,
  ChatbotSessionContext,
  HospitalSiteId,
} from '../../types';
import { HOSPITAL_DOCTORS, INSURANCE_COVERAGE_GUIDES } from '../../data/hospitalDirectory';
import { getHospitalSiteLabel } from '../telephony/callQaEngine';
import { normalizeThaiPhone } from '../telephony/phoneMatcher';

export interface ProcessChatbotMessageInput {
  text: string;
  phone: string;
  customerName: string;
  customerId?: string;
  siteId: HospitalSiteId;
  existingAppointments?: readonly ChatbotAppointmentRecord[];
  previousContext?: ChatbotSessionContext | null;
}

/** Classifies patient message intent for 24/7 Hospital AI Chatbot. */
export const detectHospitalChatbotIntent = (text: string): ChatbotIntent => {
  const lower = text.trim().toLowerCase();
  if (/ยกเลิกนัด|เลื่อนนัด|ไม่สะดวกไป|cancel/.test(lower)) return 'cancel_appointment';
  if (/นัดหมาย|นัดหมอ|จองคิว|จองนัด|ขอนัด|พบแพทย์|book/.test(lower)) return 'book_appointment';
  if (/เวลาทำการ|เปิดกี่โมง|ปิดกี่โมง|เปิดวันไหน|24\s*ชั่วโมง|hours/.test(lower)) return 'faq_hours';
  if (/เอกสาร|เตรียมอะไร|ต้องนำอะไร|บัตรประชาชน|งดน้ำ|งดอาหาร/.test(lower)) return 'faq_documents';
  if (/สิทธิ|ประกัน|aia|bupa|ประกันสังคม|เบิก|เคลม|coverage/.test(lower)) return 'faq_coverage';
  return 'general';
};

const matchDoctorForMessage = (text: string, siteId: HospitalSiteId) => {
  const lower = text.toLowerCase();
  const scoped = HOSPITAL_DOCTORS.filter((d) => d.siteId === siteId);
  const exact = scoped.find(
    (d) =>
      lower.includes(d.name.toLowerCase()) ||
      lower.includes(d.department.toLowerCase()) ||
      d.keywords.some((kw) => lower.includes(kw.toLowerCase()))
  );
  return exact || scoped[0] || HOSPITAL_DOCTORS[0];
};

const extractScheduleLabel = (text: string): string => {
  const match = text.match(
    /(พรุ่งนี้|วันนี้|วัน[ก-ฮ]+|วันที่\s*\d+[^\s,]*)\s*(เวลา\s*\d{1,2}[:.]\d{2}\s*น\.?|ช่วงเช้า|ช่วงบ่าย)?/
  );
  if (match && match[0].trim()) return match[0].trim();
  return 'พรุ่งนี้ เวลา 09:30 น.';
};

const mergeTopics = (prev: readonly string[], topic: string): string[] => {
  const set = new Set([...prev, topic]);
  return Array.from(set).slice(-5);
};

/** Processes a 24/7 hospital chatbot turn, supporting FAQ, booking, cancel & context sync. */
export const processHospitalChatbotMessage = (
  input: ProcessChatbotMessageInput
): ChatbotReplyPayload => {
  const intent = detectHospitalChatbotIntent(input.text);
  const normalizedPhone = normalizeThaiPhone(input.phone) || input.phone.replace(/\D/g, '');
  const siteLabel = getHospitalSiteLabel(input.siteId);
  const nowIso = new Date().toISOString();
  const prevTopics = input.previousContext?.topics || [];

  if (intent === 'book_appointment') {
    const doctor = matchDoctorForMessage(input.text, input.siteId);
    const scheduledAt = extractScheduleLabel(input.text);
    const created: ChatbotAppointmentRecord = {
      id: `APT-BOT-${Date.now().toString().slice(-4)}`,
      customerId: input.customerId,
      customerName: input.customerName,
      phone: input.phone,
      normalizedPhone,
      siteId: input.siteId,
      department: doctor.department,
      doctorName: doctor.name,
      scheduledAt,
      status: 'Confirmed',
      source: 'ai_chatbot',
      createdAt: nowIso,
    };

    const summary = `จองนัดหมายผ่าน AI Chatbot 24 ชม. กับ ${doctor.name} (${doctor.department}) ${scheduledAt} ที่ ${siteLabel} รหัส ${created.id}`;
    return {
      intent,
      replyText: `ยืนยันการจองนัดหมายเรียบร้อยแล้วค่ะ รหัส ${created.id} พบ ${doctor.name} (${doctor.department}) ${scheduledAt} ณ ${siteLabel} กรุณานำบัตรประชาชนและมาถึงก่อนเวลานัด 15 นาทีนะคะ`,
      quickReplies: ['เอกสารที่ต้องเตรียม', 'ตรวจสอบสิทธิประกัน AIA', 'ขอยกเลิกนัด'],
      createdAppointment: created,
      contextSnapshot: {
        sessionId: input.previousContext?.sessionId || `bot-${normalizedPhone}`,
        customerId: input.customerId,
        customerName: input.customerName,
        phone: input.phone,
        normalizedPhone,
        siteId: input.siteId,
        latestIntent: intent,
        summary,
        topics: mergeTopics(prevTopics, `จองนัด ${doctor.department}`),
        bookedAppointment: created,
        updatedAt: nowIso,
      },
    };
  }

  if (intent === 'cancel_appointment') {
    const activeApt = (input.existingAppointments || []).find(
      (a) => a.normalizedPhone === normalizedPhone && a.status === 'Confirmed'
    );
    const cancelledId = activeApt?.id;
    const replyText = activeApt
      ? `ดำเนินการยกเลิกนัดหมายรหัส ${activeApt.id} (${activeApt.doctorName} · ${activeApt.scheduledAt}) เรียบร้อยแล้วค่ะ หากต้องการจองวันเวลาใหม่แจ้งได้ตลอด 24 ชั่วโมงนะคะ`
      : `ยังไม่พบรายการนัดหมายที่ยืนยันไว้สำหรับเบอร์ ${input.phone} ค่ะ หากต้องการจองนัดหมายใหม่สามารถแจ้งชื่อแผนกหรือแพทย์ได้เลยนะคะ`;

    return {
      intent,
      replyText,
      quickReplies: ['จองนัด นพ.กิตติพงศ์ พรุ่งนี้ 09:30 น.', 'สอบถามเวลาทำการ'],
      cancelledAppointmentId: cancelledId,
      contextSnapshot: {
        sessionId: input.previousContext?.sessionId || `bot-${normalizedPhone}`,
        customerId: input.customerId,
        customerName: input.customerName,
        phone: input.phone,
        normalizedPhone,
        siteId: input.siteId,
        latestIntent: intent,
        summary: activeApt
          ? `ยกเลิกนัดหมาย ${activeApt.id} (${activeApt.doctorName}) ผ่าน AI Chatbot 24 ชม.`
          : 'สอบถามการยกเลิกนัดผ่าน AI Chatbot 24 ชม.',
        topics: mergeTopics(prevTopics, 'ยกเลิกนัดหมาย'),
        bookedAppointment: activeApt ? { ...activeApt, status: 'Cancelled' } : undefined,
        updatedAt: nowIso,
      },
    };
  }

  if (intent === 'faq_hours') {
    const replyText = `เวลาทำการ ${siteLabel}: คลินิกผู้ป่วยนอก (OPD) เปิดทุกวัน 08:00–20:00 น. และแผนกฉุกเฉิน (ER) เปิดให้บริการตลอด 24 ชั่วโมงค่ะ ต้องการจองนัดหมายแพทย์เลยไหมคะ?`;
    return {
      intent,
      replyText,
      quickReplies: ['จองนัด นพ.กิตติพงศ์ พรุ่งนี้ 09:30 น.', 'เอกสารที่ต้องเตรียม'],
      contextSnapshot: {
        sessionId: input.previousContext?.sessionId || `bot-${normalizedPhone}`,
        customerId: input.customerId,
        customerName: input.customerName,
        phone: input.phone,
        normalizedPhone,
        siteId: input.siteId,
        latestIntent: intent,
        summary: `สอบถามเวลาทำการของ ${siteLabel} ผ่าน AI Chatbot 24 ชม.`,
        topics: mergeTopics(prevTopics, 'เวลาทำการโรงพยาบาล'),
        bookedAppointment: input.previousContext?.bookedAppointment,
        updatedAt: nowIso,
      },
    };
  }

  if (intent === 'faq_documents') {
    const replyText =
      'เอกสารที่ต้องเตรียมก่อนเข้ารับบริการ: 1) บัตรประชาชน หรือหนังสือเดินทาง 2) บัตรประกันสุขภาพ/กรมธรรม์ (ถ้ามี) 3) ประวัติการรักษาหรือยาที่ทานประจำ กรณีตรวจสุขภาพควรงดน้ำและอาหารอย่างน้อย 8–12 ชั่วโมงค่ะ';
    return {
      intent,
      replyText,
      quickReplies: ['ตรวจสอบสิทธิประกัน AIA', 'จองนัดหมายแพทย์'],
      contextSnapshot: {
        sessionId: input.previousContext?.sessionId || `bot-${normalizedPhone}`,
        customerId: input.customerId,
        customerName: input.customerName,
        phone: input.phone,
        normalizedPhone,
        siteId: input.siteId,
        latestIntent: intent,
        summary: 'สอบถามเอกสารและการเตรียมตัวก่อนพบแพทย์ผ่าน AI Chatbot 24 ชม.',
        topics: mergeTopics(prevTopics, 'เอกสารที่ต้องเตรียม'),
        bookedAppointment: input.previousContext?.bookedAppointment,
        updatedAt: nowIso,
      },
    };
  }

  if (intent === 'faq_coverage') {
    const matchedCov =
      INSURANCE_COVERAGE_GUIDES.find((c) =>
        c.keywords.some((kw) => input.text.toLowerCase().includes(kw.toLowerCase()))
      ) || INSURANCE_COVERAGE_GUIDES[0];
    const replyText = `${matchedCov.name}: ${matchedCov.eligibilitySummary} เอกสารที่ใช้คือ ${matchedCov.requiredDocuments.join(', ')} ค่ะ`;
    return {
      intent,
      replyText,
      quickReplies: ['จองนัด นพ.กิตติพงศ์ พรุ่งนี้ 09:30 น.', 'เอกสารที่ต้องเตรียม'],
      contextSnapshot: {
        sessionId: input.previousContext?.sessionId || `bot-${normalizedPhone}`,
        customerId: input.customerId,
        customerName: input.customerName,
        phone: input.phone,
        normalizedPhone,
        siteId: input.siteId,
        latestIntent: intent,
        summary: `สอบถาม${matchedCov.name} ผ่าน AI Chatbot 24 ชม.`,
        topics: mergeTopics(prevTopics, 'สิทธิการรักษา/ประกัน'),
        bookedAppointment: input.previousContext?.bookedAppointment,
        updatedAt: nowIso,
      },
    };
  }

  return {
    intent: 'general',
    replyText: `สวัสดีค่ะ AI Chatbot ${siteLabel} พร้อมให้บริการตลอด 24 ชั่วโมงค่ะ สามารถแจ้งจองนัดหมายแพทย์ สอบถามเวลาทำการ เอกสารที่ต้องเตรียม หรือตรวจสอบสิทธิการรักษาได้เลยนะคะ`,
    quickReplies: [
      'จองนัด นพ.กิตติพงศ์ พรุ่งนี้ 09:30 น.',
      'สอบถามเวลาทำการ',
      'เอกสารที่ต้องเตรียม',
      'สิทธิประกันสุขภาพ AIA',
    ],
    contextSnapshot: {
      sessionId: input.previousContext?.sessionId || `bot-${normalizedPhone}`,
      customerId: input.customerId,
      customerName: input.customerName,
      phone: input.phone,
      normalizedPhone,
      siteId: input.siteId,
      latestIntent: 'general',
      summary: `สนทนาทั่วไปกับ AI Chatbot 24 ชม. (${siteLabel})`,
      topics: mergeTopics(prevTopics, 'สอบถามข้อมูลทั่วไป'),
      bookedAppointment: input.previousContext?.bookedAppointment,
      updatedAt: nowIso,
    },
  };
};

/** Finds prior 24/7 AI Chatbot context for a caller to bridge into Voice Call Summary & Agent Assist. */
export const findChatbotContextForCaller = (
  contexts: readonly ChatbotSessionContext[],
  phone?: string,
  customerId?: string
): ChatbotSessionContext | null => {
  const norm = phone ? normalizeThaiPhone(phone) || phone.replace(/\D/g, '') : '';
  return (
    contexts.find(
      (c) =>
        (customerId && c.customerId && c.customerId === customerId) ||
        (norm && c.normalizedPhone === norm)
    ) || null
  );
};

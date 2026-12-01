import type { HospitalSiteId } from './voiceAi';

export type ChatbotIntent =
  | 'book_appointment'
  | 'cancel_appointment'
  | 'faq_hours'
  | 'faq_documents'
  | 'faq_coverage'
  | 'general';

export type ChatbotAppointmentStatus = 'Confirmed' | 'Cancelled';

export interface ChatbotAppointmentRecord {
  id: string;
  customerId?: string;
  customerName: string;
  phone: string;
  normalizedPhone: string;
  siteId: HospitalSiteId;
  department: string;
  doctorName: string;
  scheduledAt: string;
  status: ChatbotAppointmentStatus;
  source: 'ai_chatbot';
  createdAt: string;
}

export interface ChatbotSessionContext {
  sessionId: string;
  customerId?: string;
  customerName: string;
  phone: string;
  normalizedPhone: string;
  siteId: HospitalSiteId;
  latestIntent: ChatbotIntent;
  summary: string;
  topics: string[];
  bookedAppointment?: ChatbotAppointmentRecord;
  updatedAt: string;
}

export interface ChatbotMessageTurn {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
  intent?: ChatbotIntent;
  appointmentId?: string;
}

export interface ChatbotReplyPayload {
  intent: ChatbotIntent;
  replyText: string;
  quickReplies: string[];
  createdAppointment?: ChatbotAppointmentRecord;
  cancelledAppointmentId?: string;
  contextSnapshot: ChatbotSessionContext;
}

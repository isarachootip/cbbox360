import type {
  ChatbotAppointmentRecord,
  ChatbotReplyPayload,
  ChatbotSessionContext,
} from '../types';
import { findChatbotContextForCaller } from '../domain/chatbot/hospitalChatbotEngine';

const BOOKINGS_KEY = 'cb360_hospital_chatbot_bookings_v1';
const CONTEXTS_KEY = 'cb360_hospital_chatbot_contexts_v1';

export const loadStoredChatbotBookings = (): ChatbotAppointmentRecord[] => {
  try {
    const raw = sessionStorage.getItem(BOOKINGS_KEY);
    return raw ? (JSON.parse(raw) as ChatbotAppointmentRecord[]) : [];
  } catch {
    return [];
  }
};

export const saveStoredChatbotBookings = (items: ChatbotAppointmentRecord[]): void => {
  try {
    sessionStorage.setItem(BOOKINGS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
};

export const loadStoredChatbotContexts = (): ChatbotSessionContext[] => {
  try {
    const raw = sessionStorage.getItem(CONTEXTS_KEY);
    return raw ? (JSON.parse(raw) as ChatbotSessionContext[]) : [];
  } catch {
    return [];
  }
};

export const saveStoredChatbotContexts = (items: ChatbotSessionContext[]): void => {
  try {
    sessionStorage.setItem(CONTEXTS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
};

export const upsertStoredChatbotContext = (
  snapshot: ChatbotSessionContext
): ChatbotSessionContext[] => {
  const existing = loadStoredChatbotContexts().filter(
    (c) => c.normalizedPhone !== snapshot.normalizedPhone
  );
  const next = [snapshot, ...existing];
  saveStoredChatbotContexts(next);
  return next;
};

export const syncChatbotPayloadToBackend = async (payload: ChatbotReplyPayload): Promise<void> => {
  try {
    await fetch('/api/chatbot/hospital/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        createdAppointment: payload.createdAppointment,
        cancelledAppointmentId: payload.cancelledAppointmentId,
        contextSnapshot: payload.contextSnapshot,
      }),
    });
  } catch {
    // Offline graceful fallback
  }
};

/** Looks up prior 24/7 AI Chatbot context from local storage (fast) or backend API. */
export const lookupChatbotContextForCaller = async (
  phone?: string,
  customerId?: string
): Promise<ChatbotSessionContext | null> => {
  const localMatch = findChatbotContextForCaller(loadStoredChatbotContexts(), phone, customerId);
  if (localMatch) return localMatch;

  if (!phone && !customerId) return null;
  try {
    const params = new URLSearchParams();
    if (phone) params.set('phone', phone);
    if (customerId) params.set('customerId', customerId);
    const res = await fetch(`/api/chatbot/hospital/context?${params.toString()}`, {
      credentials: 'include',
    });
    if (res.ok) {
      const data = (await res.json()) as { context?: ChatbotSessionContext | null };
      return data.context ?? null;
    }
  } catch {
    // Offline graceful fallback
  }
  return null;
};

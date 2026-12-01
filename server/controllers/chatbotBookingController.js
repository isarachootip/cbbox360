import {
  getHospitalChatbotContext,
  listAllHospitalChatbotContexts,
  listHospitalChatbotBookings,
  upsertHospitalChatbotState,
} from '../services/chatbotBookingService.js';

export const syncChatbotInteraction = (req, res) => {
  try {
    const { createdAppointment, cancelledAppointmentId, contextSnapshot } = req.body || {};
    if (!contextSnapshot || typeof contextSnapshot.summary !== 'string') {
      return res.status(400).json({ error: 'contextSnapshot with summary is required' });
    }
    const result = upsertHospitalChatbotState({
      createdAppointment,
      cancelledAppointmentId,
      contextSnapshot,
    });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    console.error('[Chatbot Sync Error]:', err);
    return res.status(500).json({ error: 'Failed to sync chatbot state' });
  }
};

export const getChatbotBookings = (_req, res) => {
  return res.status(200).json({
    success: true,
    bookings: listHospitalChatbotBookings(),
    contexts: listAllHospitalChatbotContexts(),
  });
};

export const lookupChatbotContext = (req, res) => {
  const phone = typeof req.query?.phone === 'string' ? req.query.phone : '';
  const customerId = typeof req.query?.customerId === 'string' ? req.query.customerId : '';
  const context = getHospitalChatbotContext({ phone, customerId });
  return res.status(200).json({ success: true, context });
};

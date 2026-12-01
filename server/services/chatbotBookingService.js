const bookingsStore = [];
const contextsByPhone = new Map();

const normalizePhone = (raw = '') => {
  const digits = String(raw).replace(/\D/g, '');
  if (digits.startsWith('66') && digits.length >= 10) return `0${digits.slice(2)}`;
  return digits;
};

export const listHospitalChatbotBookings = () => [...bookingsStore];

export const upsertHospitalChatbotState = ({
  createdAppointment,
  cancelledAppointmentId,
  contextSnapshot,
}) => {
  if (createdAppointment) {
    bookingsStore.unshift(createdAppointment);
  }

  if (cancelledAppointmentId) {
    for (let i = 0; i < bookingsStore.length; i += 1) {
      if (bookingsStore[i].id === cancelledAppointmentId) {
        bookingsStore[i] = { ...bookingsStore[i], status: 'Cancelled' };
      }
    }
  }

  if (contextSnapshot && contextSnapshot.phone) {
    const key = normalizePhone(contextSnapshot.phone);
    if (key) {
      contextsByPhone.set(key, { ...contextSnapshot, normalizedPhone: key });
    }
  }

  return {
    bookings: [...bookingsStore],
    contextSnapshot: contextSnapshot || null,
  };
};

export const getHospitalChatbotContext = ({ phone, customerId }) => {
  const norm = phone ? normalizePhone(phone) : '';
  if (norm && contextsByPhone.has(norm)) {
    return contextsByPhone.get(norm);
  }
  if (customerId) {
    for (const ctx of contextsByPhone.values()) {
      if (ctx.customerId && ctx.customerId === customerId) return ctx;
    }
  }
  return null;
};

export const listAllHospitalChatbotContexts = () => Array.from(contextsByPhone.values());

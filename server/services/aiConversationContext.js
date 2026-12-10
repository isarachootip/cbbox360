/**
 * aiConversationContext.js — Loads conversation, messages, canned responses and customer context
 * for AI copilot features (DB first, then request body / demo fallbacks).
 */
import { query } from '../../db.js';
import { SERVER_CUSTOMER_PROFILES, SERVER_CONV_FALLBACKS } from './aiCustomerFallback.js';

const mapConversationRow = (row) => ({
  id: row.id,
  customerId: row.customer_id,
  customerName: row.customer_name,
  customerTier: row.customer_tier,
  assignedTo: row.assigned_to,
});

const buildCustomerContext = (conv, bodyCustomer) => {
  const fallbackProfile =
    SERVER_CUSTOMER_PROFILES[bodyCustomer?.id || conv?.customerId || 'C00123'] || SERVER_CUSTOMER_PROFILES.C00123;
  return {
    ...fallbackProfile,
    ...(conv
      ? {
          id: conv.customerId || fallbackProfile.id,
          name: conv.customerName || fallbackProfile.name,
          tier: conv.customerTier || fallbackProfile.tier,
        }
      : {}),
    ...(bodyCustomer || {}),
  };
};

export const loadAiConversationContext = async (conversationId, body = {}) => {
  let conv = SERVER_CONV_FALLBACKS[conversationId] || null;
  let messages = Array.isArray(body.messages) ? body.messages : null;
  let cannedResponses = Array.isArray(body.cannedResponses) ? body.cannedResponses : [];

  try {
    const convRes = await query('SELECT * FROM conversations WHERE id = $1 LIMIT 1', [conversationId]);
    if (convRes.rows.length > 0) conv = mapConversationRow(convRes.rows[0]);

    if (!messages) {
      const msgRes = await query(
        'SELECT * FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC, id ASC',
        [conversationId]
      );
      if (msgRes.rows.length > 0) messages = msgRes.rows;
    }

    if (cannedResponses.length === 0) {
      const crRes = await query('SELECT * FROM canned_responses WHERE is_active = true');
      cannedResponses = crRes.rows;
    }
  } catch (_dbErr) {
    // Fallback to in-memory/body data
  }

  return {
    conv,
    messages: messages || conv?.messages || [],
    cannedResponses,
    customerContext: buildCustomerContext(conv, body.customerContext),
  };
};

/**
 * aiSummaryCacheRepository.js — Conversation summary cache (ai_summaries) keyed by message count,
 * with an in-memory fallback when the database is unavailable.
 */
import { query } from '../../db.js';

const memorySummaryCache = new Map();

/** Returns { result, updatedAt? } when a summary exists for the same message count, else null. */
export const findCachedSummary = async (conversationId, messageCount) => {
  try {
    const cacheRes = await query(
      'SELECT message_count, result, created_at FROM ai_summaries WHERE conversation_id = $1 LIMIT 1',
      [conversationId]
    );
    const row = cacheRes.rows[0];
    return row && row.message_count === messageCount ? { result: row.result, updatedAt: row.created_at } : null;
  } catch (_err) {
    const memCached = memorySummaryCache.get(conversationId);
    return memCached && memCached.messageCount === messageCount ? { result: memCached.result } : null;
  }
};

export const saveSummary = async (conversationId, messageCount, result) => {
  memorySummaryCache.set(conversationId, { messageCount, result });
  try {
    await query(
      `INSERT INTO ai_summaries (conversation_id, message_count, result, created_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (conversation_id)
       DO UPDATE SET message_count = $2, result = $3, created_at = NOW()`,
      [conversationId, messageCount, JSON.stringify(result)]
    );
  } catch (_err) {
    // Stored in memorySummaryCache
  }
};

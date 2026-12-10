/**
 * aiUsageLogRepository.js — Persistence for AI copilot usage telemetry (ai_usage_logs),
 * with an in-memory fallback when the database is unavailable.
 */
import { query } from '../../db.js';

const MAX_LOGS = 200;
const memoryUsageLogs = [];

export const recordAiUsageLog = async (entry) => {
  memoryUsageLogs.unshift(entry);
  try {
    await query(
      `INSERT INTO ai_usage_logs (id, user_id, conversation_id, feature, response_time_ms, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
      [entry.id, entry.userId, entry.conversationId, entry.feature, entry.responseTimeMs, entry.status]
    );
  } catch (_err) {
    // Keep in memoryUsageLogs
  }
};

export const updateAiUsageLog = async (id, { selectedLabel, selectedText, finalSentText, wasEdited }) => {
  const memItem = memoryUsageLogs.find((l) => l.id === id);
  if (memItem) {
    if (selectedLabel !== undefined) memItem.selectedLabel = selectedLabel;
    if (selectedText !== undefined) memItem.selectedText = selectedText;
    if (finalSentText !== undefined) memItem.finalSentText = finalSentText;
    if (wasEdited !== undefined) memItem.wasEdited = wasEdited;
  }

  try {
    await query(
      `UPDATE ai_usage_logs
       SET selected_label = COALESCE($2, selected_label),
           selected_text = COALESCE($3, selected_text),
           final_sent_text = COALESCE($4, final_sent_text),
           was_edited = COALESCE($5, was_edited)
       WHERE id = $1`,
      [id, selectedLabel ?? null, selectedText ?? null, finalSentText ?? null, wasEdited ?? null]
    );
  } catch (_err) {
    // Updated in memory
  }
};

export const listAiUsageLogs = async () => {
  try {
    const dbRes = await query(`SELECT * FROM ai_usage_logs ORDER BY created_at DESC LIMIT ${MAX_LOGS}`);
    return dbRes.rows;
  } catch (_err) {
    return memoryUsageLogs.slice(0, MAX_LOGS);
  }
};

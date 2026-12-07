/**
 * inputSanitizer.js — Normalizes trusted internal callers' input before schema validation,
 * so noisy data (empty sticker turns, oversized KM entries) degrades gracefully
 * instead of failing the whole AI request.
 */

const MAX_HISTORY = 20;
const MAX_KM = 50;
const clip = (value, max) => String(value ?? '').trim().slice(0, max);

/** Drops empty turns and leading assistant turns (Gemini expects the dialogue to start with the user). */
const sanitizeHistory = (history) => {
  const turns = (Array.isArray(history) ? history : [])
    .map((turn) => ({ role: turn?.role === 'assistant' ? 'assistant' : 'user', text: clip(turn?.text, 4000) }))
    .filter((turn) => turn.text.length > 0)
    .slice(-MAX_HISTORY);
  const firstUser = turns.findIndex((turn) => turn.role === 'user');
  return firstUser === -1 ? [] : turns.slice(firstUser);
};

const sanitizeKnowledge = (items) =>
  (Array.isArray(items) ? items : [])
    .filter((k) => k && k.isActive !== false)
    .map((k) => ({
      title: clip(k.title, 200),
      content: clip(k.content, 2000),
      tags: Array.isArray(k.tags) ? k.tags.map(String) : undefined,
    }))
    .filter((k) => k.title && k.content)
    .slice(0, MAX_KM);

const sanitizeProfile = (profile) => {
  if (!profile || typeof profile !== 'object') return undefined;
  return Object.fromEntries(
    Object.entries(profile).filter(([, value]) => typeof value === 'string' && value.trim())
  );
};

export const sanitizeChatInput = (input = {}, defaultPackId) => ({
  ...input,
  packId: clip(input.packId, 60) || defaultPackId,
  message: clip(input.message, 4000),
  history: sanitizeHistory(input.history),
  knowledgeItems: sanitizeKnowledge(input.knowledgeItems),
  companyProfile: sanitizeProfile(input.companyProfile),
  isOffHours: Boolean(input.isOffHours),
});

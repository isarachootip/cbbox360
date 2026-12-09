/**
 * botSettingsSecrets.ts — Keeps the Gemini API key out of browser state & localStorage.
 * Pure domain helpers: no I/O.
 */

const SECRET_FIELDS = ['geminiApiKey', 'geminiApiKeyConfigured', 'geminiApiKeyHint'] as const;
const MASK_PREFIX = '••••';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Returns a copy of stored/received bot settings without any key material. */
export const stripBotSettingsSecrets = (raw: unknown): Record<string, unknown> => {
  if (!isRecord(raw)) return {};
  const copy: Record<string, unknown> = { ...raw };
  SECRET_FIELDS.forEach((field) => delete copy[field]);
  return copy;
};

/** Finds a key persisted by older app versions so it can be migrated to the server once. */
export const extractLegacyGeminiKey = (raw: unknown): string | null => {
  if (!isRecord(raw) || typeof raw.geminiApiKey !== 'string') return null;
  const key = raw.geminiApiKey.trim();
  return key && !key.startsWith(MASK_PREFIX) ? key : null;
};

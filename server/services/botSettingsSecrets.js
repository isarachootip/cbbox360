/**
 * botSettingsSecrets.js — Pure helpers keeping the Gemini API key server-side.
 * - Outgoing: strip the raw key, expose only a configured flag + last-4 hint.
 * - Incoming: ignore empty/masked keys so whole-settings saves never wipe the stored key;
 *   clearing requires an explicit `clearGeminiApiKey: true`.
 */

const MASK_PREFIX = '••••';
const READ_ONLY_FIELDS = ['geminiApiKeyConfigured', 'geminiApiKeyHint', 'clearGeminiApiKey'];

const cleanKey = (value) => (typeof value === 'string' ? value.trim() : '');

export const maskKeyHint = (key) => {
  const clean = cleanKey(key);
  return clean ? `${MASK_PREFIX}${clean.slice(-4)}` : null;
};

export const toPublicBotSettings = (settings = {}) => {
  const { geminiApiKey, ...rest } = settings;
  return {
    ...rest,
    geminiApiKeyConfigured: Boolean(cleanKey(geminiApiKey)),
    geminiApiKeyHint: maskKeyHint(geminiApiKey),
  };
};

export const sanitizeBotSettingsUpdate = (update = {}) => {
  const { geminiApiKey, clearGeminiApiKey } = update;
  const next = { ...update };
  delete next.geminiApiKey;
  READ_ONLY_FIELDS.forEach((field) => delete next[field]);

  if (clearGeminiApiKey === true) return { ...next, geminiApiKey: '' };

  const key = cleanKey(geminiApiKey);
  if (key && !key.startsWith(MASK_PREFIX)) next.geminiApiKey = key;
  return next;
};

/** Describes which Gemini key the server will use (Bot Settings first, then env). */
export const describeGeminiKey = (settings = {}, env = process.env) => {
  const settingsKey = cleanKey(settings?.geminiApiKey);
  if (settingsKey) return { keySource: 'bot_settings', keyHint: maskKeyHint(settingsKey) };
  const envKey = cleanKey(env?.GEMINI_API_KEY);
  if (envKey) return { keySource: 'env', keyHint: maskKeyHint(envKey) };
  return { keySource: 'none', keyHint: null };
};

/**
 * server/services/aiHubEmbedded.js — Embedded AI Hub mode.
 * Single-container hosts (e.g. Coolify nixpacks) cannot reach a separate `ai-hub`
 * container, so CB360 can mount the AI Hub app in-process and talk to it over loopback.
 *
 * AI_HUB_MODE: embedded | remote | disabled (default: remote if AI_HUB_URL set, else embedded)
 */

export const EMBEDDED_AI_HUB_PATH = '/ai-hub-internal';

const VALID_MODES = new Set(['embedded', 'remote', 'disabled']);

export const resolveAiHubMode = (env = process.env) => {
  const explicit = String(env.AI_HUB_MODE || '').trim().toLowerCase();
  if (VALID_MODES.has(explicit)) return explicit;
  return String(env.AI_HUB_URL || '').trim() ? 'remote' : 'embedded';
};

const LOOPBACK_ADDRESSES = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

// Only CB360 itself (loopback) may call the embedded hub; reverse-proxied public traffic is rejected.
const loopbackOnly = (req, res, next) => {
  if (LOOPBACK_ADDRESSES.has(req.socket?.remoteAddress || '')) return next();
  return res.status(403).json({ error: 'EMBEDDED_AI_HUB_LOOPBACK_ONLY' });
};

export const mountEmbeddedAiHub = async (app, { port, env = process.env } = {}) => {
  const mode = resolveAiHubMode(env);
  if (mode !== 'embedded') {
    return { mode, baseUrl: String(env.AI_HUB_URL || '').trim() };
  }

  const { createAiHubApp } = await import('../../ai-hub/src/app.js');
  const { app: hubApp } = createAiHubApp();
  app.use(EMBEDDED_AI_HUB_PATH, loopbackOnly, hubApp);

  const baseUrl = `http://127.0.0.1:${port}${EMBEDDED_AI_HUB_PATH}`;
  env.AI_HUB_URL = baseUrl;
  env.AI_HUB_EMBEDDED = 'true';
  return { mode, baseUrl };
};

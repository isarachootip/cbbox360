/**
 * botSettingsApi.ts — Server-side Gemini key management. The key is write-only from the browser:
 * it can be set or cleared, but is never read back (status exposes only source + last-4 hint).
 */
import type { AiApiResult } from '../types/aiEngine';

const postBotSettings = async (body: Record<string, unknown>): Promise<AiApiResult<true>> => {
  try {
    const res = await fetch('/api/bot-settings', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.ok ? { ok: true, data: true } : { ok: false, reason: `HTTP_${res.status}` };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : 'NETWORK_ERROR' };
  }
};

export const saveGeminiApiKey = (key: string): Promise<AiApiResult<true>> =>
  postBotSettings({ geminiApiKey: key.trim() });

export const clearGeminiApiKey = (): Promise<AiApiResult<true>> => postBotSettings({ clearGeminiApiKey: true });

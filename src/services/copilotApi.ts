/**
 * copilotApi.ts — Typed frontend client for /api/ai/copilot/* endpoints.
 */
import { z } from 'zod';
import {
  CopilotChatResponse,
  CopilotVoiceSessionResponse,
  copilotChatResponseSchema,
  copilotVoiceSessionSchema,
} from '../types/copilot';

export type CopilotApiResult<T> = { ok: true; data: T } | { ok: false; reason: string };

const errorSchema = z.object({ reason: z.string().optional() });

const postJson = async <T>(
  path: string,
  body: unknown,
  schema: z.ZodType<T>
): Promise<CopilotApiResult<T>> => {
  try {
    const res = await fetch(`/api/ai/copilot${path}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json: unknown = await res.json().catch(() => ({}));
    if (!res.ok) {
      const parsedErr = errorSchema.safeParse(json);
      return {
        ok: false,
        reason: (parsedErr.success && parsedErr.data.reason) || `HTTP_${res.status}`,
      };
    }
    const parsed = schema.safeParse(json);
    return parsed.success ? { ok: true, data: parsed.data } : { ok: false, reason: 'INVALID_RESPONSE' };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : 'NETWORK_ERROR' };
  }
};

export const requestCopilotVoiceSession = (
  currentPath: string
): Promise<CopilotApiResult<CopilotVoiceSessionResponse>> =>
  postJson('/voice-session', { currentPath }, copilotVoiceSessionSchema);

export interface CopilotChatPayload {
  message: string;
  currentPath: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
}

export const sendCopilotChatMessage = (
  payload: CopilotChatPayload
): Promise<CopilotApiResult<CopilotChatResponse>> =>
  postJson('/chat', payload, copilotChatResponseSchema);

export interface CopilotVoiceUsagePayload {
  durationSeconds: number;
  turns: number;
  endReason: string;
}

export const sendCopilotVoiceUsage = (payload: CopilotVoiceUsagePayload): void => {
  const url = '/api/ai/copilot/voice-usage';
  const body = JSON.stringify(payload);
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon(url, blob);
      return;
    }
  } catch {
    // Fall back to keepalive fetch
  }
  void fetch(url, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => undefined);
};

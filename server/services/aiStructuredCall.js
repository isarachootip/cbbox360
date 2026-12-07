/**
 * aiStructuredCall.js — Structured (JSON) AI calls with schema validation and one corrective retry.
 * Transport goes through the single in-process aiGateway (Gemini JSON mode).
 */
import { aiGateway } from './aiGateway.js';

const buildRetryMessage = (userMessage, retryHint) =>
  retryHint ? `${userMessage}\n\n[หมายเหตุแก้ไข JSON ครั้งก่อน: ${retryHint}]` : userMessage;

/**
 * @param {{ systemInstruction: string, userMessage: string, temperature?: number,
 *   validatorFn: (raw: string) => { valid: boolean, data?: unknown, error?: string }, timeoutMs?: number }} args
 * @returns {Promise<{ ok: true, data: unknown, attempts: number } | { ok: false, error: string, attempts: number }>}
 */
export const callAiStructured = async ({
  systemInstruction,
  userMessage,
  temperature = 0.4,
  validatorFn,
  timeoutMs = 15000,
}) => {
  const attempt = async (retryHint = '') => {
    const res = await aiGateway.respondJson({
      systemInstruction,
      userMessage: buildRetryMessage(userMessage, retryHint),
      temperature,
      timeoutMs,
    });
    if (!res.ok) return { valid: false, error: res.reason };
    return validatorFn(res.text);
  };

  const firstTry = await attempt();
  if (firstTry.valid) return { ok: true, data: firstTry.data, attempts: 1 };

  const secondTry = await attempt(firstTry.error);
  if (secondTry.valid) return { ok: true, data: secondTry.data, attempts: 2 };

  return {
    ok: false,
    error: `Schema/API validation failed after retry: ${secondTry.error}`,
    attempts: 2,
  };
};

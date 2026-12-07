import { describe, it, expect, vi, beforeEach } from 'vitest';
import { aiGateway } from '../aiGateway.js';
import { callAiStructured } from '../aiStructuredCall.js';

vi.mock('../../../db.js', () => ({ query: vi.fn(async () => ({ rows: [] })) }));

const validator = (raw) => {
  try {
    const data = JSON.parse(raw);
    return data.ok ? { valid: true, data } : { valid: false, error: 'missing ok' };
  } catch {
    return { valid: false, error: 'invalid json' };
  }
};

describe('callAiStructured', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('returns validated data on the first attempt', async () => {
    const spy = vi.spyOn(aiGateway, 'respondJson').mockResolvedValueOnce({ ok: true, text: '{"ok":true}' });
    const res = await callAiStructured({ systemInstruction: 'sys', userMessage: 'u', validatorFn: validator });
    expect(res).toEqual({ ok: true, data: { ok: true }, attempts: 1 });
    expect(spy.mock.calls[0][0]).toMatchObject({ systemInstruction: 'sys', userMessage: 'u', timeoutMs: 15000 });
  });

  it('retries once with the validation error as a hint', async () => {
    const spy = vi
      .spyOn(aiGateway, 'respondJson')
      .mockResolvedValueOnce({ ok: true, text: 'not json' })
      .mockResolvedValueOnce({ ok: true, text: '{"ok":true}' });
    const res = await callAiStructured({ systemInstruction: 'sys', userMessage: 'u', validatorFn: validator });
    expect(res.ok).toBe(true);
    expect(res.attempts).toBe(2);
    expect(spy.mock.calls[1][0].userMessage).toContain('invalid json');
  });

  it('fails after two invalid attempts or gateway errors', async () => {
    vi.spyOn(aiGateway, 'respondJson').mockResolvedValue({ ok: false, reason: 'GEMINI_TIMEOUT' });
    const res = await callAiStructured({ systemInstruction: 'sys', userMessage: 'u', validatorFn: validator });
    expect(res.ok).toBe(false);
    expect(res.attempts).toBe(2);
    expect(res.error).toContain('GEMINI_TIMEOUT');
  });
});

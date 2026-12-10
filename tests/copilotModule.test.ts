import { describe, it, expect, vi } from 'vitest';
import {
  downsampleTo16k,
  float32ToInt16Base64,
  base64Pcm24kToFloat32,
  computeRmsLevel,
} from '../src/utils/pcmAudio';
import {
  buildCopilotSystemInstruction,
  describeCurrentRoute,
} from '../server/services/copilotContextService.js';
import {
  createCopilotVoiceSession,
  recordCopilotVoiceUsage,
  getCopilotVoiceUsageLog,
} from '../server/services/copilotVoiceService.js';
import {
  copilotChatBodySchema,
  voiceSessionBodySchema,
  voiceUsageBodySchema,
} from '../server/controllers/copilotController.js';

describe('PCM Audio utilities (Gemini Live 16kHz / 24kHz)', () => {
  it('downsamples 48kHz audio to 16kHz preserving approximate signal amplitude', () => {
    const input = new Float32Array(480).fill(0.5);
    const out = downsampleTo16k(input, 48000);
    expect(out.length).toBe(160);
    expect(out[0]).toBeCloseTo(0.5, 4);
  });

  it('round-trips Float32 -> Int16 Base64 -> Float32 within 16-bit precision', () => {
    const samples = new Float32Array([0, 0.25, -0.5, 0.75, -1]);
    const b64 = float32ToInt16Base64(samples);
    const decoded = base64Pcm24kToFloat32(b64);
    expect(decoded.length).toBe(samples.length);
    expect(decoded[0]).toBeCloseTo(0, 3);
    expect(decoded[1]).toBeCloseTo(0.25, 3);
    expect(decoded[2]).toBeCloseTo(-0.5, 3);
    expect(decoded[3]).toBeCloseTo(0.75, 3);
    expect(decoded[4]).toBeCloseTo(-1, 3);
  });

  it('computes bounded RMS level (0..100)', () => {
    expect(computeRmsLevel(new Float32Array([0, 0, 0]))).toBe(0);
    expect(computeRmsLevel(new Float32Array([1, -1, 1, -1]))).toBe(100);
  });
});

describe('Copilot Context & Voice Session Service', () => {
  it('describes known CB360 routes and builds grounded system instruction', () => {
    expect(describeCurrentRoute('/cases')).toContain('Service / Case');
    expect(describeCurrentRoute('/customers/C001')).toContain('Customer 360');

    const prompt = buildCopilotSystemInstruction({
      companyProfile: { companyName: 'Acme Corp' },
      knowledgeItems: [{ title: 'SLA Policy', content: 'ตอบภายใน 2 ชั่วโมง' }],
      actor: { name: 'สมชาย', role: 'supervisor' },
      currentPath: '/cases',
      mode: 'voice',
    });

    expect(prompt).toContain('Acme Corp');
    expect(prompt).toContain('สมชาย');
    expect(prompt).toContain('SLA Policy');
    expect(prompt).toContain('Service / Case');
  });

  it('mints ephemeral token via injected GoogleGenAI clientFactory', async () => {
    const originalEnvKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = 'AIza-test-dummy-key';
    try {
      const mockCreate = vi.fn().mockResolvedValue({ name: 'auth_tokens/ephemeral-123' });
      const res = await createCopilotVoiceSession({
        actor: { username: 'admin', role: 'admin' },
        currentPath: '/inbox',
        clientFactory: () => ({ authTokens: { create: mockCreate } }),
      });

      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.token).toBe('auth_tokens/ephemeral-123');
        expect(res.apiVersion).toBe('v1alpha');
        expect(res.sessionLimitSeconds).toBe(600);
      }
      expect(mockCreate).toHaveBeenCalledTimes(1);
    } finally {
      if (originalEnvKey === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = originalEnvKey;
    }
  });

  it('records voice usage telemetry safely', () => {
    const entry = recordCopilotVoiceUsage({
      actor: { username: 'agent1' },
      durationSeconds: 42.7,
      turns: 5,
      endReason: 'hangup',
    });
    expect(entry.username).toBe('agent1');
    expect(entry.durationSeconds).toBe(43);
    expect(getCopilotVoiceUsageLog().length).toBeGreaterThan(0);
  });
});

describe('Copilot HTTP Zod Validation Schemas', () => {
  it('validates chat, voice-session, and voice-usage payloads', () => {
    expect(copilotChatBodySchema.safeParse({ message: 'สวัสดี' }).success).toBe(true);
    expect(copilotChatBodySchema.safeParse({ message: '   ' }).success).toBe(false);
    expect(voiceSessionBodySchema.safeParse({ currentPath: '/dashboard' }).success).toBe(true);
    expect(voiceUsageBodySchema.safeParse({ durationSeconds: 30, turns: 2 }).success).toBe(true);
  });
});

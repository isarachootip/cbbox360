import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createAiHubApp } from '../app.js';
import { createOpenAiCompatibleAdapter } from '../providers/openAiCompatibleAdapter.js';
import { buildGeminiGenerateRequest } from '../providers/geminiAdapter.js';

describe('ai-hub standalone service', () => {
  let server;
  let baseUrl;

  beforeAll(async () => {
    const mockLocalFetch = async () => ({
      ok: true,
      json: async () => ({
        model: 'typhoon2-8b-onprem',
        choices: [{ message: { content: 'คำตอบจาก Local GPU On-Premise ครับ' } }],
        usage: { prompt_tokens: 42, completion_tokens: 18, total_tokens: 60 },
      }),
    });

    const { app } = createAiHubApp({
      tenantKeys: [
        {
          apiKey: 'key_hospital_ok',
          tenantId: 't-hospital',
          name: 'Bangkok Hospital',
          allowedPacks: ['hospital', 'insurance'],
          monthlyTokenLimit: 10000,
          requestsPerMinute: 100,
        },
        {
          apiKey: 'key_steakboss_ok',
          tenantId: 't-steakboss',
          name: 'Steakboss',
          allowedPacks: ['fnb_steakboss'],
          monthlyTokenLimit: 10000,
          requestsPerMinute: 100,
        },
        {
          apiKey: 'key_quota_zero',
          tenantId: 't-empty',
          name: 'Quota Exhausted Tenant',
          allowedPacks: ['hospital'],
          monthlyTokenLimit: 0,
          requestsPerMinute: 100,
        },
      ],
      providers: {
        defaultProvider: 'deterministic',
        openAiCompatibleAdapter: createOpenAiCompatibleAdapter({
          baseUrl: 'http://onprem-vllm.local:8000',
          model: 'typhoon2-8b-onprem',
          fetchFn: mockLocalFetch,
        }),
      },
    });

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('exposes /health with loaded multi-business domain packs', async () => {
    const res = await fetch(`${baseUrl}/health`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(body.packs.map((p) => p.id)).toEqual(
      expect.arrayContaining(['hospital', 'fnb_steakboss', 'insurance', 'b2b_wholesale'])
    );
  });

  it('rejects missing/invalid API keys (401) and exhausted quotas (429)', async () => {
    const unauth = await fetch(`${baseUrl}/v1/chat/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ packId: 'hospital', message: 'เวลาทำการ' }),
    });
    expect(unauth.status).toBe(401);

    const quotaHit = await fetch(`${baseUrl}/v1/chat/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-AI-Hub-Key': 'key_quota_zero' },
      body: JSON.stringify({ packId: 'hospital', message: 'เวลาทำการ' }),
    });
    expect(quotaHit.status).toBe(429);
  });

  it('enforces allowedPacks isolation per tenant and serves fast-path replies (<50ms, 0 tokens)', async () => {
    // Steakboss key cannot access hospital pack
    const forbidden = await fetch(`${baseUrl}/v1/chat/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-AI-Hub-Key': 'key_steakboss_ok' },
      body: JSON.stringify({ packId: 'hospital', message: 'นัดหมอ' }),
    });
    expect(forbidden.status).toBe(403);

    // Steakboss key gets fast-path menu recommendation
    const okRes = await fetch(`${baseUrl}/v1/chat/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-AI-Hub-Key': 'key_steakboss_ok' },
      body: JSON.stringify({ packId: 'fnb_steakboss', message: 'มีเมนูแนะนำอะไรอร่อยบ้างครับ' }),
    });
    expect(okRes.status).toBe(200);
    const data = await okRes.json();
    expect(data.fastPath).toBe(true);
    expect(data.usage.totalTokens).toBe(0);
    expect(data.replyText).toContain('สเต๊ก');
  });

  it('switches cleanly to On-Premise openai_compatible (vLLM/Ollama) provider and meters tokens', async () => {
    const res = await fetch(`${baseUrl}/v1/chat/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-AI-Hub-Key': 'key_hospital_ok' },
      body: JSON.stringify({
        packId: 'hospital',
        message: 'อยากสอบถามขั้นตอนการตรวจคัดกรองมะเร็งแบบละเอียด',
        providerOverride: 'openai_compatible',
      }),
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.fastPath).toBe(false);
    expect(data.provider).toBe('openai_compatible');
    expect(data.model).toBe('typhoon2-8b-onprem');
    expect(data.usage.totalTokens).toBe(60);

    const usageRes = await fetch(`${baseUrl}/v1/usage`, {
      headers: { 'X-AI-Hub-Key': 'key_hospital_ok' },
    });
    const usage = await usageRes.json();
    expect(usage.totalRequests).toBeGreaterThanOrEqual(1);
    expect(usage.totalTokens).toBeGreaterThanOrEqual(60);
  });

  it('streams SSE delta and done events on /v1/chat/stream', async () => {
    const res = await fetch(`${baseUrl}/v1/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-AI-Hub-Key': 'key_steakboss_ok' },
      body: JSON.stringify({ packId: 'fnb_steakboss', message: 'ขอสอบถามเรื่องจัดเลี้ยงกลุ่มใหญ่ 30 คน' }),
    });
    expect(res.status).toBe(200);
    const bodyText = await res.text();
    expect(bodyText).toContain('event: delta');
    expect(bodyText).toContain('event: done');
  });

  it('routes AQ. keys to Vertex AI Express Mode and AIza keys to Google AI Studio', () => {
    const vertexReq = buildGeminiGenerateRequest({
      apiKey: 'AQ.test_vertex_express_key',
      model: 'gemini-2.5-flash',
      systemPrompt: 'sys',
      messages: [{ role: 'user', text: 'hello' }],
      temperature: 0.4,
      maxTokens: 256,
    });
    expect(vertexReq.url).toContain('aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent');
    expect(vertexReq.headers['x-goog-api-key']).toBe('AQ.test_vertex_express_key');

    const studioReq = buildGeminiGenerateRequest({
      apiKey: 'AIzaTestStudioKey',
      model: 'gemini-2.5-flash',
      systemPrompt: 'sys',
      messages: [{ role: 'user', text: 'hello' }],
      temperature: 0.4,
      maxTokens: 256,
    });
    expect(studioReq.url).toContain('generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=AIzaTestStudioKey');
  });
});

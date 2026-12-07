import { describe, it, expect } from 'vitest';
import { buildGeminiRequest, createGeminiClient } from '../geminiClient.js';

const okResponse = (text, usageMetadata = {}) => ({
  ok: true,
  status: 200,
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }], usageMetadata }),
  text: async () => '',
});

const errorResponse = (status) => ({
  ok: false,
  status,
  json: async () => ({}),
  text: async () => `error ${status}`,
});

const baseArgs = { systemPrompt: 'sys', messages: [{ role: 'user', text: 'hello' }] };

describe('buildGeminiRequest', () => {
  it('routes AQ. keys to Vertex AI Express with header auth', () => {
    const req = buildGeminiRequest({ apiKey: 'AQ.vertex', model: 'gemini-2.5-flash', ...baseArgs });
    expect(req.url).toContain('aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent');
    expect(req.url).not.toContain('key=');
    expect(req.headers['x-goog-api-key']).toBe('AQ.vertex');
  });

  it('routes AIza keys to Google AI Studio with query key', () => {
    const req = buildGeminiRequest({ apiKey: 'AIzaStudio', model: 'gemini-2.5-flash', ...baseArgs });
    expect(req.url).toContain('generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=AIzaStudio');
  });

  it('maps assistant role to model and sets JSON mime type when json=true', () => {
    const req = buildGeminiRequest({
      apiKey: 'AIza',
      model: 'm',
      systemPrompt: 'sys',
      messages: [
        { role: 'user', text: 'q' },
        { role: 'assistant', text: 'a' },
      ],
      json: true,
    });
    expect(req.body.contents.map((c) => c.role)).toEqual(['user', 'model']);
    expect(req.body.generationConfig.responseMimeType).toBe('application/json');
  });
});

describe('createGeminiClient', () => {
  it('reports not configured and rejects when no API key', async () => {
    const client = createGeminiClient({ resolveApiKey: () => '' });
    expect(client.isConfigured()).toBe(false);
    await expect(client.generate(baseArgs)).rejects.toThrow('GEMINI_API_KEY_NOT_CONFIGURED');
  });

  it('returns text, model and token usage on success', async () => {
    const client = createGeminiClient({
      resolveApiKey: () => 'AIza',
      model: 'gemini-2.5-flash',
      fetchFn: async () => okResponse(' สวัสดีค่ะ ', { promptTokenCount: 10, candidatesTokenCount: 4, totalTokenCount: 14 }),
    });
    const result = await client.generate(baseArgs);
    expect(result).toEqual({
      text: 'สวัสดีค่ะ',
      model: 'gemini-2.5-flash',
      usage: { promptTokens: 10, completionTokens: 4, totalTokens: 14 },
    });
  });

  it('falls back to the next model when the primary returns 404', async () => {
    const calledUrls = [];
    const client = createGeminiClient({
      resolveApiKey: () => 'AIza',
      model: 'retired-model',
      fallbackModels: ['gemini-2.0-flash'],
      fetchFn: async (url) => {
        calledUrls.push(url);
        return url.includes('retired-model') ? errorResponse(404) : okResponse('ok');
      },
    });
    const result = await client.generate(baseArgs);
    expect(result.model).toBe('gemini-2.0-flash');
    expect(calledUrls).toHaveLength(2);
  });

  it('does not retry other models on non-404 errors', async () => {
    let calls = 0;
    const client = createGeminiClient({
      resolveApiKey: () => 'AIza',
      model: 'a',
      fallbackModels: ['b'],
      fetchFn: async () => {
        calls += 1;
        return errorResponse(500);
      },
    });
    await expect(client.generate(baseArgs)).rejects.toThrow('GEMINI_HTTP_500');
    expect(calls).toBe(1);
  });

  it('rejects with GEMINI_TIMEOUT when the request exceeds timeoutMs', async () => {
    const client = createGeminiClient({
      resolveApiKey: () => 'AIza',
      fetchFn: (_url, init) =>
        new Promise((_resolve, reject) => {
          init.signal.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    });
    await expect(client.generate({ ...baseArgs, timeoutMs: 20 })).rejects.toThrow('GEMINI_TIMEOUT');
  });

  it('rejects on empty candidate text', async () => {
    const client = createGeminiClient({ resolveApiKey: () => 'AIza', fetchFn: async () => okResponse('   ') });
    await expect(client.generate(baseArgs)).rejects.toThrow('GEMINI_EMPTY_RESPONSE');
  });

  it('embeds text via embedContent and returns the raw vector', async () => {
    let calledUrl = '';
    const client = createGeminiClient({
      resolveApiKey: () => 'AIza',
      embedModel: 'gemini-embedding-001',
      fetchFn: async (url) => {
        calledUrl = url;
        return { ok: true, status: 200, json: async () => ({ embedding: { values: [0.1, 0.2] } }) };
      },
    });
    expect(await client.embed('hello')).toEqual([0.1, 0.2]);
    expect(calledUrl).toContain('gemini-embedding-001:embedContent');
  });
});

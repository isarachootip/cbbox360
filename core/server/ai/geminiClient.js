/**
 * core/server/ai/geminiClient.js — The ONLY Gemini HTTP client in CB360.
 * Supports Google AI Studio keys (`AIza...`) and Vertex AI Express Mode keys (`AQ.`).
 * Throws on failure; callers decide the fallback (KM / canned / handoff).
 */

const AI_STUDIO_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const VERTEX_EXPRESS_BASE = 'https://aiplatform.googleapis.com/v1/publishers/google/models';
const DEFAULT_TIMEOUT_MS = 7500;

export const isVertexExpressKey = (apiKey = '') => String(apiKey || '').trim().startsWith('AQ.');

const buildEndpoint = (apiKey, model, method) => {
  const key = String(apiKey || '').trim();
  const path = `${encodeURIComponent(model)}:${method}`;
  if (isVertexExpressKey(key)) {
    return {
      url: `${VERTEX_EXPRESS_BASE}/${path}`,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    };
  }
  return {
    url: `${AI_STUDIO_BASE}/${path}?key=${encodeURIComponent(key)}`,
    headers: { 'Content-Type': 'application/json' },
  };
};

export const buildGeminiRequest = ({
  apiKey,
  model,
  systemPrompt,
  messages,
  temperature = 0.4,
  maxTokens = 512,
  json = false,
}) => {
  const endpoint = buildEndpoint(apiKey, model, 'generateContent');
  const generationConfig = { temperature, maxOutputTokens: maxTokens };
  if (json) generationConfig.responseMimeType = 'application/json';
  return {
    ...endpoint,
    body: {
      systemInstruction: { parts: [{ text: systemPrompt || '' }] },
      contents: (messages || []).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m.text || '') }],
      })),
      generationConfig,
    },
  };
};

const fetchWithTimeout = async (fetchFn, url, init, timeoutMs) => {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  try {
    return await fetchFn(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (timedOut) throw new Error('GEMINI_TIMEOUT');
    throw err;
  } finally {
    clearTimeout(timer);
  }
};

const estimateTokens = (text = '') => Math.max(1, Math.ceil(String(text).length / 3.5));

export const createGeminiClient = ({
  resolveApiKey = () => process.env.GEMINI_API_KEY || '',
  model = process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  fallbackModels = ['gemini-2.0-flash'],
  embedModel = process.env.GEMINI_EMBED_MODEL || 'gemini-embedding-001',
  fetchFn = fetch,
} = {}) => {
  const primaryModel = String(model).trim();
  const getKey = () => String(resolveApiKey() || '').trim();
  const candidateModels = [primaryModel, ...fallbackModels.filter((m) => m !== primaryModel)];

  const requireKey = () => {
    const key = getKey();
    if (!key) throw new Error('GEMINI_API_KEY_NOT_CONFIGURED');
    return key;
  };

  const generate = async ({ timeoutMs = DEFAULT_TIMEOUT_MS, ...args }) => {
    const apiKey = requireKey();
    for (const modelName of candidateModels) {
      const req = buildGeminiRequest({ ...args, apiKey, model: modelName });
      const res = await fetchWithTimeout(
        fetchFn,
        req.url,
        { method: 'POST', headers: req.headers, body: JSON.stringify(req.body) },
        timeoutMs
      );
      if (res.status === 404) continue; // retired/unavailable model -> try next
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`GEMINI_HTTP_${res.status}: ${errText.slice(0, 140)}`);
      }
      const json = await res.json();
      const text = String(json?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      if (!text) throw new Error('GEMINI_EMPTY_RESPONSE');
      const meta = json?.usageMetadata || {};
      const promptTokens = Number(meta.promptTokenCount || estimateTokens(args.systemPrompt));
      const completionTokens = Number(meta.candidatesTokenCount || estimateTokens(text));
      return {
        text,
        model: modelName,
        usage: {
          promptTokens,
          completionTokens,
          totalTokens: Number(meta.totalTokenCount || promptTokens + completionTokens),
        },
      };
    }
    throw new Error('GEMINI_MODEL_NOT_FOUND');
  };

  const embed = async (text, { timeoutMs = DEFAULT_TIMEOUT_MS } = {}) => {
    const endpoint = buildEndpoint(requireKey(), embedModel, 'embedContent');
    const res = await fetchWithTimeout(
      fetchFn,
      endpoint.url,
      {
        method: 'POST',
        headers: endpoint.headers,
        body: JSON.stringify({ content: { parts: [{ text: String(text || '') }] } }),
      },
      timeoutMs
    );
    if (!res.ok) throw new Error(`GEMINI_EMBED_HTTP_${res.status}`);
    const json = await res.json();
    const values = json?.embedding?.values;
    if (!Array.isArray(values) || values.length === 0) throw new Error('GEMINI_EMPTY_EMBEDDING');
    return values;
  };

  return {
    isConfigured: () => Boolean(getKey()),
    getMode: () => (isVertexExpressKey(getKey()) ? 'online_vertex_express' : 'online'),
    model: primaryModel,
    embedModel,
    generate,
    embed,
  };
};

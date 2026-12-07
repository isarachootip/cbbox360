/**
 * Online Cloud Provider Adapter — Google Gemini API (default: gemini-2.5-flash).
 * Automatically supports BOTH:
 * - Google AI Studio keys (`AIza...`) -> generativelanguage.googleapis.com
 * - Vertex AI Express Mode keys (`AQ....`) -> aiplatform.googleapis.com/v1/publishers/google/models
 */

const estimateTokens = (text = '') => Math.max(1, Math.ceil(String(text).length / 3.5));

export const isVertexExpressKey = (apiKey = '') => String(apiKey || '').trim().startsWith('AQ.');

export const buildGeminiGenerateRequest = ({ apiKey, model, systemPrompt, messages, temperature, maxTokens }) => {
  const cleanKey = String(apiKey || '').trim();
  const vertexExpress = isVertexExpressKey(cleanKey);

  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.text }],
  }));

  if (vertexExpress) {
    return {
      url: `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(
        model
      )}:generateContent`,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': cleanKey,
      },
      body: {
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature, maxOutputTokens: maxTokens },
      },
    };
  }

  return {
    url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(cleanKey)}`,
    headers: { 'Content-Type': 'application/json' },
    body: {
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: { temperature, maxOutputTokens: maxTokens },
    },
  };
};

export const createGeminiAdapter = ({ apiKey, model, fetchFn = fetch } = {}) => {
  const resolvedKey = (apiKey ?? process.env.GEMINI_API_KEY ?? '').trim();
  const resolvedModel = (model ?? process.env.AI_HUB_GEMINI_MODEL ?? 'gemini-2.5-flash').trim();

  const generate = async ({ systemPrompt, messages, temperature = 0.4, maxTokens = 512 }) => {
    if (!resolvedKey) {
      throw new Error('GEMINI_API_KEY_NOT_CONFIGURED');
    }

    const req = buildGeminiGenerateRequest({
      apiKey: resolvedKey,
      model: resolvedModel,
      systemPrompt,
      messages,
      temperature,
      maxTokens,
    });

    const res = await fetchFn(req.url, {
      method: 'POST',
      headers: req.headers,
      body: JSON.stringify(req.body),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`GEMINI_HTTP_${res.status}: ${errText.slice(0, 140)}`);
    }

    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
    if (!text) {
      throw new Error('GEMINI_EMPTY_RESPONSE');
    }

    const meta = json?.usageMetadata || {};
    const promptTokens = Number(meta.promptTokenCount || estimateTokens(systemPrompt));
    const completionTokens = Number(meta.candidatesTokenCount || estimateTokens(text));

    return {
      text,
      provider: 'gemini',
      model: resolvedModel,
      usage: {
        promptTokens,
        completionTokens,
        totalTokens: Number(meta.totalTokenCount || promptTokens + completionTokens),
      },
    };
  };

  const stream = async ({ systemPrompt, messages, temperature, maxTokens, onChunk }) => {
    const result = await generate({ systemPrompt, messages, temperature, maxTokens });
    const chunks = result.text.match(/.{1,36}/gs) || [result.text];
    for (const chunk of chunks) {
      if (typeof onChunk === 'function') onChunk(chunk);
    }
    return result;
  };

  return {
    id: 'gemini',
    mode: isVertexExpressKey(resolvedKey) ? 'online_vertex_express' : 'online',
    isConfigured: () => Boolean(resolvedKey),
    model: resolvedModel,
    generate,
    stream,
  };
};

/**
 * Online Cloud Provider Adapter — Google Gemini API (default: gemini-2.5-flash).
 */

const estimateTokens = (text = '') => Math.max(1, Math.ceil(String(text).length / 3.5));

export const createGeminiAdapter = ({ apiKey, model, fetchFn = fetch } = {}) => {
  const resolvedKey = (apiKey ?? process.env.GEMINI_API_KEY ?? '').trim();
  const resolvedModel = (model ?? process.env.AI_HUB_GEMINI_MODEL ?? 'gemini-2.5-flash').trim();

  const generate = async ({ systemPrompt, messages, temperature = 0.4, maxTokens = 512 }) => {
    if (!resolvedKey) {
      throw new Error('GEMINI_API_KEY_NOT_CONFIGURED');
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      resolvedModel
    )}:generateContent?key=${encodeURIComponent(resolvedKey)}`;

    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text }],
    }));

    const res = await fetchFn(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature, maxOutputTokens: maxTokens },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`GEMINI_HTTP_${res.status}: ${errText.slice(0, 120)}`);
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
    mode: 'online',
    isConfigured: () => Boolean(resolvedKey),
    model: resolvedModel,
    generate,
    stream,
  };
};

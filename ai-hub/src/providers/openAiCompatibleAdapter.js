/**
 * On-Premise / Self-Hosted LLM Provider Adapter.
 * Compatible with vLLM, Ollama (/v1/chat/completions), LocalAI, and LM Studio running
 * Typhoon, Qwen, or Gemma models inside customer LAN/VPC.
 */

const estimateTokens = (text = '') => Math.max(1, Math.ceil(String(text).length / 3.5));

export const createOpenAiCompatibleAdapter = ({
  baseUrl,
  apiKey,
  model,
  fetchFn = fetch,
} = {}) => {
  const resolvedBaseUrl = (baseUrl ?? process.env.AI_HUB_LOCAL_BASE_URL ?? '')
    .trim()
    .replace(/\/+$/, '');
  const resolvedKey = (apiKey ?? process.env.AI_HUB_LOCAL_API_KEY ?? 'onprem-local').trim();
  const resolvedModel = (
    model ??
    process.env.AI_HUB_LOCAL_MODEL ??
    'scb10x/llama3.1-typhoon2-8b-instruct'
  ).trim();

  const generate = async ({ systemPrompt, messages, temperature = 0.4, maxTokens = 512 }) => {
    if (!resolvedBaseUrl) {
      throw new Error('LOCAL_LLM_BASE_URL_NOT_CONFIGURED');
    }

    const endpoint = `${resolvedBaseUrl}/v1/chat/completions`;
    const chatMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map((m) => ({ role: m.role, content: m.text })),
    ];

    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${resolvedKey}`,
      },
      body: JSON.stringify({
        model: resolvedModel,
        messages: chatMessages,
        temperature,
        max_tokens: maxTokens,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`LOCAL_LLM_HTTP_${res.status}: ${errText.slice(0, 120)}`);
    }

    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content?.trim() || '';
    if (!text) {
      throw new Error('LOCAL_LLM_EMPTY_RESPONSE');
    }

    const usage = json?.usage || {};
    const promptTokens = Number(usage.prompt_tokens || estimateTokens(systemPrompt));
    const completionTokens = Number(usage.completion_tokens || estimateTokens(text));

    return {
      text,
      provider: 'openai_compatible',
      model: json?.model || resolvedModel,
      usage: {
        promptTokens,
        completionTokens,
        totalTokens: Number(usage.total_tokens || promptTokens + completionTokens),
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
    id: 'openai_compatible',
    mode: 'on_premise',
    isConfigured: () => Boolean(resolvedBaseUrl),
    model: resolvedModel,
    generate,
    stream,
  };
};

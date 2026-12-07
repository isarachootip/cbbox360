/**
 * Multi-Provider Embedding Adapter for ai-hub RAG.
 * Supports:
 * - Online Cloud: Gemini (`gemini-embedding-001`)
 * - On-Premise / VPS GPU: OpenAI-compatible (`/v1/embeddings`, e.g., Ollama `bge-m3` / vLLM)
 * - Offline / Test Fallback: Deterministic 128-dim Thai/English trigram + token hash vector
 */

const LOCAL_DIMS = 128;

const hashString = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const normalizeVector = (vec) => {
  let norm = 0;
  for (let i = 0; i < vec.length; i += 1) {
    norm += vec[i] * vec[i];
  }
  const mag = Math.sqrt(norm) || 1;
  return vec.map((v) => v / mag);
};

/** Builds a normalized 128-dim vector combining word tokens and character 3-grams (Thai-friendly). */
export const computeLocalHashEmbedding = (text = '') => {
  const vec = new Array(LOCAL_DIMS).fill(0);
  const clean = String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!clean) return vec;

  const words = clean.split(' ').filter((w) => w.length >= 2);
  for (const w of words) {
    const idx = hashString(`w:${w}`) % LOCAL_DIMS;
    vec[idx] += 2.0;
    if (w.length >= 3) {
      for (let i = 0; i <= w.length - 3; i += 1) {
        const tri = w.slice(i, i + 3);
        const triIdx = hashString(`t:${tri}`) % LOCAL_DIMS;
        vec[triIdx] += 1.0;
      }
    }
  }

  return normalizeVector(vec);
};

export const createEmbeddingAdapter = ({
  provider,
  geminiApiKey,
  geminiModel,
  localBaseUrl,
  localApiKey,
  localModel,
  fetchFn = fetch,
} = {}) => {
  const resolvedGeminiKey = (geminiApiKey ?? process.env.GEMINI_API_KEY ?? '').trim();
  const resolvedGeminiModel = (
    geminiModel ??
    process.env.AI_HUB_GEMINI_EMBED_MODEL ??
    'gemini-embedding-001'
  ).trim();
  const resolvedLocalUrl = (
    localBaseUrl ??
    process.env.AI_HUB_LOCAL_EMBED_BASE_URL ??
    process.env.AI_HUB_LOCAL_BASE_URL ??
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const resolvedLocalKey = (
    localApiKey ??
    process.env.AI_HUB_LOCAL_API_KEY ??
    'onprem-local'
  ).trim();
  const resolvedLocalModel = (
    localModel ??
    process.env.AI_HUB_LOCAL_EMBED_MODEL ??
    'bge-m3'
  ).trim();

  const resolveProvider = () => {
    const desired = (provider ?? process.env.AI_HUB_EMBEDDING_PROVIDER ?? '').trim();
    if (desired === 'openai_compatible' && resolvedLocalUrl) return 'openai_compatible';
    if (desired === 'gemini' && resolvedGeminiKey) return 'gemini';
    if (desired === 'local_hash') return 'local_hash';
    if (resolvedLocalUrl) return 'openai_compatible';
    if (resolvedGeminiKey) return 'gemini';
    return 'local_hash';
  };

  const activeProvider = resolveProvider();
  const activeModel =
    activeProvider === 'gemini'
      ? resolvedGeminiModel
      : activeProvider === 'openai_compatible'
      ? resolvedLocalModel
      : 'local-trigram-hash-128';

  const embed = async (text) => {
    const input = String(text || '').trim();
    if (!input) return new Array(LOCAL_DIMS).fill(0);

    try {
      if (activeProvider === 'gemini' && resolvedGeminiKey) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          resolvedGeminiModel
        )}:embedContent?key=${encodeURIComponent(resolvedGeminiKey)}`;
        const res = await fetchFn(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: { parts: [{ text: input }] } }),
        });
        if (res.ok) {
          const json = await res.json();
          const values = json?.embedding?.values;
          if (Array.isArray(values) && values.length > 0) return normalizeVector(values);
        }
      }

      if (activeProvider === 'openai_compatible' && resolvedLocalUrl) {
        const res = await fetchFn(`${resolvedLocalUrl}/v1/embeddings`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${resolvedLocalKey}`,
          },
          body: JSON.stringify({ model: resolvedLocalModel, input }),
        });
        if (res.ok) {
          const json = await res.json();
          const values = json?.data?.[0]?.embedding;
          if (Array.isArray(values) && values.length > 0) return normalizeVector(values);
        }
      }
    } catch {
      // Fall back to deterministic local hash vector when network/provider fails
    }

    return computeLocalHashEmbedding(input);
  };

  const embedBatch = async (texts = []) => {
    const results = [];
    for (const text of texts) {
      results.push(await embed(text));
    }
    return results;
  };

  return {
    provider: activeProvider,
    model: activeModel,
    embed,
    embedBatch,
  };
};

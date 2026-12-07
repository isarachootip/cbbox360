/**
 * Embedding Adapter for RAG.
 * - Online: Gemini embeddings via the shared geminiClient (when configured)
 * - Offline / Fallback: Deterministic 128-dim Thai/English trigram + token hash vector
 */

const LOCAL_DIMS = 128;
const LOCAL_MODEL = 'local-trigram-hash-128';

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

export const createEmbeddingAdapter = ({ geminiClient } = {}) => {
  // Resolved per call: the Gemini key can be configured at runtime via Bot Settings.
  const useGemini = () => Boolean(geminiClient?.isConfigured());

  const embed = async (text) => {
    const input = String(text || '').trim();
    if (!input) return new Array(LOCAL_DIMS).fill(0);

    if (useGemini()) {
      try {
        const values = await geminiClient.embed(input);
        if (Array.isArray(values) && values.length > 0) return normalizeVector(values);
      } catch {
        // Fall back to the deterministic local hash vector when the provider fails
      }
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
    get provider() {
      return useGemini() ? 'gemini' : 'local_hash';
    },
    get model() {
      return useGemini() ? geminiClient.embedModel : LOCAL_MODEL;
    },
    embed,
    embedBatch,
  };
};

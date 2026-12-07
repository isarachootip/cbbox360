/**
 * Multi-Tenant In-Memory Hybrid Vector Store for the AI engine RAG.
 * Combines Cosine Similarity (0.65) + Lexical/Trigram Keyword Overlap (0.35),
 * strictly scoped by (tenantId, packId).
 */

export const cosineSimilarity = (a = [], b = []) => {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? Math.max(0, dot / denom) : 0;
};

const extractTerms = (text = '') => {
  const clean = String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return [];
  const words = clean.split(' ').filter((w) => w.length >= 2);
  const terms = new Set(words);
  for (const w of words) {
    if (w.length >= 4) {
      for (let i = 0; i <= w.length - 3; i += 1) {
        terms.add(w.slice(i, i + 3));
      }
    }
  }
  return Array.from(terms);
};

export const keywordOverlapScore = (query, content) => {
  const qTerms = extractTerms(query);
  if (qTerms.length === 0) return 0;
  const target = String(content || '').toLowerCase();
  let hits = 0;
  for (const term of qTerms) {
    if (target.includes(term)) hits += 1;
  }
  return hits / qTerms.length;
};

export const createInMemoryRagStore = () => {
  const documents = new Map();
  const chunks = [];

  return {
    mode: 'in_memory',

    async saveDocument(doc, docChunks) {
      documents.set(doc.id, doc);
      for (const ch of docChunks) {
        chunks.push(ch);
      }
      return doc;
    },

    async listDocuments({ tenantId, packId }) {
      const out = [];
      for (const doc of documents.values()) {
        if (doc.tenantId !== tenantId) continue;
        if (packId && doc.packId !== packId) continue;
        out.push(doc);
      }
      return out.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    },

    async deleteDocument({ tenantId, documentId }) {
      const existing = documents.get(documentId);
      if (!existing || existing.tenantId !== tenantId) return false;
      documents.delete(documentId);
      for (let i = chunks.length - 1; i >= 0; i -= 1) {
        if (chunks[i].documentId === documentId && chunks[i].tenantId === tenantId) {
          chunks.splice(i, 1);
        }
      }
      return true;
    },

    async searchChunks({ tenantId, packId, query, queryEmbedding, topK = 4, minScore = 0.12 }) {
      const scored = [];
      for (const ch of chunks) {
        if (ch.tenantId !== tenantId) continue;
        if (packId && ch.packId !== packId) continue;

        const vecScore = cosineSimilarity(queryEmbedding, ch.embedding);
        const kwScore = keywordOverlapScore(query, `${ch.title} ${ch.content}`);
        const hybridScore = Number((0.65 * vecScore + 0.35 * kwScore).toFixed(4));

        if (hybridScore >= minScore) {
          scored.push({
            chunkId: ch.id,
            documentId: ch.documentId,
            title: ch.title,
            packId: ch.packId,
            chunkIndex: ch.chunkIndex,
            content: ch.content,
            score: hybridScore,
            vectorScore: Number(vecScore.toFixed(4)),
            keywordScore: Number(kwScore.toFixed(4)),
          });
        }
      }

      scored.sort((a, b) => b.score - a.score);
      return scored.slice(0, topK);
    },
  };
};

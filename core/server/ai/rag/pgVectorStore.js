import { keywordOverlapScore, createInMemoryRagStore } from './ragStore.js';

/**
 * PostgreSQL + pgvector Multi-Tenant RAG Store with graceful fallback to In-Memory store.
 */
export const createPgVectorRagStore = ({ pool, fallbackStore = createInMemoryRagStore() }) => {
  let pgReady = false;
  let pgChecked = false;

  const ensurePgReady = async () => {
    if (pgChecked) return pgReady;
    pgChecked = true;
    try {
      await pool.query('CREATE EXTENSION IF NOT EXISTS vector');
      await pool.query(`
        CREATE TABLE IF NOT EXISTS ai_knowledge_documents (
          id TEXT PRIMARY KEY,
          tenant_id TEXT NOT NULL,
          pack_id TEXT NOT NULL,
          title TEXT NOT NULL,
          source_type TEXT NOT NULL DEFAULT 'text',
          tags JSONB NOT NULL DEFAULT '[]'::jsonb,
          chunk_count INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS ai_knowledge_chunks (
          id TEXT PRIMARY KEY,
          document_id TEXT NOT NULL REFERENCES ai_knowledge_documents(id) ON DELETE CASCADE,
          tenant_id TEXT NOT NULL,
          pack_id TEXT NOT NULL,
          title TEXT NOT NULL,
          chunk_index INTEGER NOT NULL,
          content TEXT NOT NULL,
          embedding vector,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      pgReady = true;
    } catch {
      pgReady = false;
    }
    return pgReady;
  };

  return {
    get mode() {
      return pgReady ? 'pgvector' : fallbackStore.mode;
    },

    ready: ensurePgReady,

    async saveDocument(doc, docChunks) {
      if (!(await ensurePgReady())) return fallbackStore.saveDocument(doc, docChunks);
      await pool.query(
        `INSERT INTO ai_knowledge_documents (id, tenant_id, pack_id, title, source_type, tags, chunk_count, created_at)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8)`,
        [doc.id, doc.tenantId, doc.packId, doc.title, doc.sourceType, JSON.stringify(doc.tags), doc.chunkCount, doc.createdAt]
      );
      for (const ch of docChunks) {
        const vecLiteral = `[${ch.embedding.join(',')}]`;
        await pool.query(
          `INSERT INTO ai_knowledge_chunks (id, document_id, tenant_id, pack_id, title, chunk_index, content, embedding)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8::vector)`,
          [ch.id, ch.documentId, ch.tenantId, ch.packId, ch.title, ch.chunkIndex, ch.content, vecLiteral]
        );
      }
      return doc;
    },

    async listDocuments({ tenantId, packId }) {
      if (!(await ensurePgReady())) return fallbackStore.listDocuments({ tenantId, packId });
      const res = packId
        ? await pool.query(
            `SELECT id, tenant_id, pack_id, title, source_type, tags, chunk_count, created_at
             FROM ai_knowledge_documents WHERE tenant_id = $1 AND pack_id = $2 ORDER BY created_at DESC`,
            [tenantId, packId]
          )
        : await pool.query(
            `SELECT id, tenant_id, pack_id, title, source_type, tags, chunk_count, created_at
             FROM ai_knowledge_documents WHERE tenant_id = $1 ORDER BY created_at DESC`,
            [tenantId]
          );
      return res.rows.map((r) => ({
        id: r.id,
        tenantId: r.tenant_id,
        packId: r.pack_id,
        title: r.title,
        sourceType: r.source_type,
        tags: r.tags || [],
        chunkCount: r.chunk_count,
        createdAt: r.created_at,
      }));
    },

    async deleteDocument({ tenantId, documentId }) {
      if (!(await ensurePgReady())) return fallbackStore.deleteDocument({ tenantId, documentId });
      const res = await pool.query(
        `DELETE FROM ai_knowledge_documents WHERE id = $1 AND tenant_id = $2`,
        [documentId, tenantId]
      );
      return (res.rowCount || 0) > 0;
    },

    async searchChunks({ tenantId, packId, query, queryEmbedding, topK = 4, minScore = 0.12 }) {
      if (!(await ensurePgReady())) {
        return fallbackStore.searchChunks({ tenantId, packId, query, queryEmbedding, topK, minScore });
      }
      const vecLiteral = `[${queryEmbedding.join(',')}]`;
      const res = await pool.query(
        `SELECT id, document_id, title, pack_id, chunk_index, content,
                1 - (embedding <=> $1::vector) AS vec_score
         FROM ai_knowledge_chunks
         WHERE tenant_id = $2 AND ($3::text IS NULL OR pack_id = $3)
           AND vector_dims(embedding) = $5
         ORDER BY embedding <=> $1::vector ASC
         LIMIT $4`,
        [vecLiteral, tenantId, packId || null, Math.max(topK * 3, 12), queryEmbedding.length]
      );
      return res.rows
        .map((r) => {
          const vecScore = Math.max(0, Number(r.vec_score || 0));
          const kwScore = keywordOverlapScore(query, `${r.title} ${r.content}`);
          return {
            chunkId: r.id,
            documentId: r.document_id,
            title: r.title,
            packId: r.pack_id,
            chunkIndex: r.chunk_index,
            content: r.content,
            score: Number((0.65 * vecScore + 0.35 * kwScore).toFixed(4)),
            vectorScore: Number(vecScore.toFixed(4)),
            keywordScore: Number(kwScore.toFixed(4)),
          };
        })
        .filter((item) => item.score >= minScore)
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);
    },
  };
};

import { chunkText } from './textChunker.js';
import { createEmbeddingAdapter } from './embeddingAdapter.js';
import { createInMemoryRagStore } from './ragStore.js';

export const createRagService = ({
  embeddingAdapter = createEmbeddingAdapter(),
  store = createInMemoryRagStore(),
} = {}) => {
  const ingestDocument = async ({
    tenantId,
    packId,
    title,
    content,
    sourceType = 'text',
    tags = [],
    chunkSize = 600,
    overlap = 100,
  }) => {
    const pieces = chunkText(content, { chunkSize, overlap });
    if (pieces.length === 0) {
      const err = new Error('EMPTY_DOCUMENT_CONTENT');
      err.statusCode = 400;
      throw err;
    }

    const docId = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const embeddings = await embeddingAdapter.embedBatch(
      pieces.map((p) => `${title}\n${p}`)
    );

    const createdAt = new Date().toISOString();
    const doc = {
      id: docId,
      tenantId,
      packId,
      title: title.trim(),
      sourceType,
      tags,
      chunkCount: pieces.length,
      createdAt,
    };

    const docChunks = pieces.map((piece, idx) => ({
      id: `${docId}_ch_${idx}`,
      documentId: docId,
      tenantId,
      packId,
      title: doc.title,
      chunkIndex: idx,
      content: piece,
      embedding: embeddings[idx],
    }));

    await store.saveDocument(doc, docChunks);
    return doc;
  };

  const listDocuments = ({ tenantId, packId }) => store.listDocuments({ tenantId, packId });

  const deleteDocument = ({ tenantId, documentId }) =>
    store.deleteDocument({ tenantId, documentId });

  const retrieveContext = async ({ tenantId, packId, query, topK = 4, minScore = 0.12 }) => {
    const queryEmbedding = await embeddingAdapter.embed(query);
    const hits = await store.searchChunks({
      tenantId,
      packId,
      query,
      queryEmbedding,
      topK,
      minScore,
    });

    const citations = hits.map((h) => ({
      documentId: h.documentId,
      title: h.title,
      chunkIndex: h.chunkIndex,
      excerpt: h.content.slice(0, 180),
      score: h.score,
    }));

    return { hits, citations };
  };

  const getStatus = async () => {
    if (typeof store.ready === 'function') await store.ready();
    return {
      storageMode: store.mode,
      embeddingProvider: embeddingAdapter.provider,
      embeddingModel: embeddingAdapter.model,
    };
  };

  return {
    ingestDocument,
    listDocuments,
    deleteDocument,
    retrieveContext,
    getStatus,
  };
};

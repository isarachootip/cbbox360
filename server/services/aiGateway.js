/**
 * server/services/aiGateway.js — Wires the process-wide AI gateway instance.
 * Gemini key: Bot Settings (runtime-editable) first, then GEMINI_API_KEY env.
 * RAG: pgvector on the main CB360 database, falling back to in-memory when unavailable.
 */
import { query } from '../../db.js';
import { createAiGateway } from '../../core/server/ai/aiGateway.js';
import { createGeminiClient } from '../../core/server/ai/geminiClient.js';
import { createRagService } from '../../core/server/ai/rag/ragService.js';
import { createEmbeddingAdapter } from '../../core/server/ai/rag/embeddingAdapter.js';
import { createPgVectorRagStore } from '../../core/server/ai/rag/pgVectorStore.js';
import { getBotSettings } from './botSettingsStore.js';

const resolveGeminiApiKey = () =>
  String(getBotSettings()?.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();

const geminiClient = createGeminiClient({ resolveApiKey: resolveGeminiApiKey });

const ragService = createRagService({
  embeddingAdapter: createEmbeddingAdapter({ geminiClient }),
  store: createPgVectorRagStore({ pool: { query } }),
});

export const aiGateway = createAiGateway({ geminiClient, ragService });

/**
 * types/aiEngine.ts — Schemas & types for the in-process AI engine API (/api/ai/*).
 * Responses are validated at the client boundary with zod.
 */
import { z } from 'zod';

export const aiTurnSchema = z.object({ role: z.enum(['user', 'assistant']), text: z.string() });
export type AiTurn = z.infer<typeof aiTurnSchema>;

export const aiPackSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
});
export type AiPackSummary = z.infer<typeof aiPackSummarySchema>;

export const aiEngineStatusSchema = z.object({
  provider: z.string(),
  configured: z.boolean(),
  model: z.string(),
  mode: z.string(),
  defaultPackId: z.string(),
  rag: z.object({
    storageMode: z.string(),
    embeddingProvider: z.string(),
    embeddingModel: z.string(),
  }),
  packs: z.array(aiPackSummarySchema),
  usage: z.object({
    totalRequests: z.number(),
    fastPathRatePercent: z.number(),
    totalTokens: z.number(),
    avgLatencyMs: z.number(),
  }),
  keySource: z.enum(['bot_settings', 'env', 'none']).optional(),
  keyHint: z.string().nullable().optional(),
});
export type AiEngineStatus = z.infer<typeof aiEngineStatusSchema>;

export const ragCitationSchema = z.object({
  documentId: z.string(),
  title: z.string(),
  excerpt: z.string().optional(),
  score: z.number(),
});

export const aiChatReplySchema = z.object({
  replyText: z.string(),
  fastPath: z.boolean(),
  packId: z.string(),
  provider: z.string(),
  model: z.string(),
  latencyMs: z.number(),
  usage: z.object({ totalTokens: z.number() }),
  ragHits: z.number().optional(),
  citations: z.array(ragCitationSchema).optional(),
});
export type AiChatReply = z.infer<typeof aiChatReplySchema>;

export const ragDocumentSchema = z.object({
  id: z.string(),
  packId: z.string(),
  title: z.string(),
  chunkCount: z.number(),
  createdAt: z.string(),
});
export type RagDocument = z.infer<typeof ragDocumentSchema>;

export const ragSearchHitSchema = z.object({
  documentId: z.string(),
  title: z.string(),
  content: z.string(),
  score: z.number(),
});
export type RagSearchHit = z.infer<typeof ragSearchHitSchema>;

/** Uniform client result: never throws to UI code. */
export type AiApiResult<T> = { ok: true; data: T } | { ok: false; reason: string };

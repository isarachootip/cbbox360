/**
 * aiEngineRequestSchemas.js — HTTP boundary validation for /api/ai engine endpoints.
 * Note: client-supplied baseUrl/apiKey are intentionally NOT part of any schema (stripped).
 */
import { z } from 'zod';

const packId = z.string().trim().min(1).max(60).optional();

export const testChatBodySchema = z.object({
  packId,
  message: z.string().trim().min(1).max(4000),
});

export const autoReplyBodySchema = z.object({
  packId,
  message: z.string().trim().min(1).max(4000),
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().max(4000) }))
    .max(20)
    .optional()
    .default([]),
  customer: z
    .object({ name: z.string().max(200).optional(), tier: z.string().max(60).optional() })
    .optional(),
  cannedResponses: z
    .array(z.object({ title: z.string().max(200), content: z.string().max(2000) }))
    .max(30)
    .optional()
    .default([]),
});

export const knowledgeIngestBodySchema = z.object({
  packId,
  title: z.string(),
  content: z.string(),
  tags: z.array(z.string()).optional(),
});

export const knowledgeSearchBodySchema = z.object({
  packId,
  query: z.string(),
  topK: z.number().int().optional(),
});

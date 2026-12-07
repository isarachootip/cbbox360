import { z } from 'zod';

export const messageTurnSchema = z.object({
  role: z.enum(['user', 'assistant', 'system']),
  text: z.string().min(1).max(4000),
});

export const knowledgeItemSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1).max(2000),
  tags: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});

export const toolDescriptorSchema = z.object({
  name: z.string().min(1).max(80),
  description: z.string().min(1).max(400),
  parameters: z.record(z.string(), z.unknown()).optional(),
});

export const chatRespondRequestSchema = z.object({
  packId: z.string().min(1).max(60).default('hospital'),
  message: z.string().trim().min(1).max(4000),
  history: z.array(messageTurnSchema).max(20).optional().default([]),
  customerContext: z
    .object({
      id: z.string().optional(),
      name: z.string().optional(),
      tier: z.string().optional(),
      siteId: z.string().optional(),
      language: z.string().optional(),
    })
    .optional(),
  knowledgeItems: z.array(knowledgeItemSchema).max(50).optional().default([]),
  tools: z.array(toolDescriptorSchema).max(20).optional().default([]),
  providerOverride: z.enum(['gemini', 'openai_compatible', 'deterministic']).optional(),
  useRag: z.boolean().optional().default(true),
  ragTopK: z.number().int().min(1).max(10).optional().default(4),
  temperature: z.number().min(0).max(1.5).optional(),
  maxTokens: z.number().int().min(32).max(2048).optional(),
});

export const ragIngestRequestSchema = z.object({
  packId: z.string().min(1).max(60).default('hospital'),
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(10).max(100_000),
  sourceType: z.enum(['text', 'markdown', 'manual', 'faq']).optional().default('text'),
  tags: z.array(z.string().max(50)).max(20).optional().default([]),
  chunkSize: z.number().int().min(150).max(2000).optional().default(600),
  overlap: z.number().int().min(0).max(400).optional().default(100),
});

export const ragSearchRequestSchema = z.object({
  packId: z.string().min(1).max(60).optional(),
  query: z.string().trim().min(1).max(2000),
  topK: z.number().int().min(1).max(10).optional().default(4),
});

export const usageSummarySchema = z.object({
  promptTokens: z.number().int().nonnegative(),
  completionTokens: z.number().int().nonnegative(),
  totalTokens: z.number().int().nonnegative(),
});

export const chatRespondResponseSchema = z.object({
  replyText: z.string(),
  fastPath: z.boolean(),
  intent: z.string().optional(),
  packId: z.string(),
  provider: z.string(),
  model: z.string(),
  latencyMs: z.number().nonnegative(),
  usage: usageSummarySchema,
  suggestedToolCall: z
    .object({
      name: z.string(),
      arguments: z.record(z.string(), z.unknown()),
    })
    .optional(),
  traceId: z.string(),
});

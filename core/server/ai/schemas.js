import { z } from 'zod';

export const messageTurnSchema = z.object({
  role: z.enum(['user', 'assistant']),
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

export const companyProfileSchema = z.object({
  companyName: z.string().optional(),
  businessType: z.string().optional(),
  description: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
  businessHoursText: z.string().optional(),
});

export const chatRespondRequestSchema = z.object({
  packId: z.string().min(1).max(60),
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
  companyProfile: companyProfileSchema.optional(),
  isOffHours: z.boolean().optional().default(false),
  knowledgeItems: z.array(knowledgeItemSchema).max(50).optional().default([]),
  tools: z.array(toolDescriptorSchema).max(20).optional().default([]),
  useRag: z.boolean().optional().default(true),
  ragTopK: z.number().int().min(1).max(10).optional().default(4),
  temperature: z.number().min(0).max(1.5).optional(),
  maxTokens: z.number().int().min(32).max(2048).optional(),
});

export const ragIngestRequestSchema = z.object({
  packId: z.string().min(1).max(60),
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

export const ragListRequestSchema = z.object({
  packId: z.string().min(1).max(60).optional(),
});

export const jsonRequestSchema = z.object({
  systemInstruction: z.string().min(1),
  userMessage: z.string().min(1),
  temperature: z.number().min(0).max(1.5).optional().default(0.4),
  maxTokens: z.number().int().min(32).max(4096).optional().default(900),
  timeoutMs: z.number().int().min(1000).max(60_000).optional().default(15_000),
});

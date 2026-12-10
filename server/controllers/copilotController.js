/**
 * copilotController.js — HTTP boundary for CB360 Floating AI Copilot (/api/ai/copilot/*).
 * Validates payloads with Zod, mints ephemeral voice tokens, logs usage, and serves text chat.
 */
import { z } from 'zod';
import { aiGateway } from '../services/aiGateway.js';
import { getBotSettings } from '../services/botSettingsStore.js';
import { buildCopilotSystemInstruction } from '../services/copilotContextService.js';
import {
  createCopilotVoiceSession,
  recordCopilotVoiceUsage,
} from '../services/copilotVoiceService.js';

export const voiceSessionBodySchema = z.object({
  currentPath: z.string().max(200).optional().default(''),
});

export const voiceUsageBodySchema = z.object({
  durationSeconds: z.number().min(0).max(7200).default(0),
  turns: z.number().int().min(0).max(500).default(0),
  endReason: z.string().max(40).optional().default('hangup'),
});

export const copilotChatBodySchema = z.object({
  message: z.string().trim().min(1).max(2000),
  currentPath: z.string().max(200).optional().default(''),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(2000),
      })
    )
    .max(20)
    .optional()
    .default([]),
});

export const postCopilotVoiceSession = async (req, res) => {
  const parsed = voiceSessionBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ ok: false, reason: 'INVALID_REQUEST' });
  }
  const result = await createCopilotVoiceSession({
    actor: req.actor || req.user || {},
    currentPath: parsed.data.currentPath,
  });
  if (!result.ok) {
    const status = result.reason === 'GEMINI_API_KEY_NOT_CONFIGURED' ? 503 : 502;
    return res.status(status).json({ ok: false, reason: result.reason });
  }
  return res.status(200).json(result);
};

export const postCopilotVoiceUsage = (req, res) => {
  const parsed = voiceUsageBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ ok: false, reason: 'INVALID_REQUEST' });
  }
  const entry = recordCopilotVoiceUsage({
    actor: req.actor || req.user || {},
    ...parsed.data,
  });
  return res.status(200).json({ ok: true, entry });
};

export const postCopilotChat = async (req, res) => {
  const parsed = copilotChatBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ ok: false, reason: 'INVALID_REQUEST' });
  }

  const settings = getBotSettings() || {};
  const companyProfile = settings.companyProfile || { companyName: settings.companyName || 'CusBox360' };
  const knowledgeItems = Array.isArray(settings.knowledgeItems) ? settings.knowledgeItems : [];

  const systemPrompt = buildCopilotSystemInstruction({
    companyProfile,
    knowledgeItems,
    actor: req.actor || req.user || {},
    currentPath: parsed.data.currentPath,
    mode: 'chat',
  });

  const result = await aiGateway.respond({
    message: parsed.data.message,
    history: parsed.data.history,
    systemPrompt,
    companyProfile,
    knowledgeItems,
  });

  if (!result.ok) {
    return res.status(503).json({ ok: false, reason: result.reason || 'AI_UNAVAILABLE' });
  }

  return res.status(200).json({
    ok: true,
    replyText: result.data.replyText,
    route: result.data.route,
    citations: Array.isArray(result.data.citations) ? result.data.citations : [],
  });
};

import { getBusinessPack } from './packs/registry.js';
import { matchFastPath } from './fastPathEngine.js';
import { buildSystemPrompt } from './promptBuilder.js';

/**
 * Chat orchestration tiers:
 * 1. Fast-Path (KM / pack rules, <50ms, 0 LLM tokens)
 * 1.5 Hybrid RAG retrieval (tenant + pack scoped; best-effort)
 * 2. Gemini LLM (throws on failure — the caller owns the fallback policy)
 */
const createUnknownPackError = (packId) => {
  const err = new Error(`UNKNOWN_PACK: ${packId}`);
  err.statusCode = 400;
  return err;
};

const retrieveRagContext = async ({ ragService, tenantId, packId, payload }) => {
  if (!ragService || payload.useRag === false) return { hits: [], citations: [] };
  try {
    return await ragService.retrieveContext({
      tenantId,
      packId,
      query: payload.message,
      topK: payload.ragTopK || 4,
    });
  } catch (err) {
    console.warn('[AI RAG] retrieval skipped:', err.message);
    return { hits: [], citations: [] };
  }
};

export const createChatOrchestrator = ({ geminiClient, usageMeter, ragService }) => {
  const execute = async ({ tenantId, payload }) => {
    const startMs = Date.now();
    const traceId = `tr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const pack = getBusinessPack(payload.packId);
    if (!pack) throw createUnknownPackError(payload.packId);

    const fast = matchFastPath({
      message: payload.message,
      pack,
      knowledgeItems: payload.knowledgeItems,
      customerName: payload.customerContext?.name,
    });

    if (fast.matched) {
      const latencyMs = Math.max(1, Date.now() - startMs);
      const usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
      const model = 'rule-km-fastpath-v1';
      usageMeter.recordUsage({ tenantId, packId: pack.id, provider: 'fast_path', model, fastPath: true, ...usage, latencyMs });
      return {
        replyText: fast.replyText,
        fastPath: true,
        intent: fast.intent,
        packId: pack.id,
        provider: 'fast_path',
        model,
        latencyMs,
        usage,
        suggestedToolCall: fast.suggestedToolCall,
        traceId,
      };
    }

    const { hits: ragHits, citations } = await retrieveRagContext({ ragService, tenantId, packId: pack.id, payload });

    const systemPrompt = buildSystemPrompt({
      pack,
      customerContext: payload.customerContext,
      companyProfile: payload.companyProfile,
      isOffHours: payload.isOffHours,
      knowledgeItems: payload.knowledgeItems,
      ragHits,
      tools: payload.tools,
    });

    const llmResult = await geminiClient.generate({
      systemPrompt,
      messages: [...(payload.history || []), { role: 'user', text: payload.message }],
      temperature: payload.temperature ?? 0.4,
      maxTokens: payload.maxTokens ?? 512,
    });

    const latencyMs = Math.max(1, Date.now() - startMs);
    usageMeter.recordUsage({
      tenantId,
      packId: pack.id,
      provider: 'gemini',
      model: llmResult.model,
      fastPath: false,
      ...llmResult.usage,
      latencyMs,
    });

    return {
      replyText: llmResult.text,
      fastPath: false,
      packId: pack.id,
      provider: 'gemini',
      model: llmResult.model,
      latencyMs,
      usage: llmResult.usage,
      ragHits: ragHits.length,
      citations,
      traceId,
    };
  };

  return { execute };
};

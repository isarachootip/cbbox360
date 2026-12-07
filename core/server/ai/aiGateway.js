/**
 * aiGateway.js — The single in-process entry point for every AI capability in CB360.
 * Never throws to callers: returns { ok: true, data } | { ok: false, reason } so each
 * caller applies its own fallback (KM answer, canned reply, human handoff).
 * Tenant scope comes from the request's AsyncLocalStorage tenant context.
 */
import { getCurrentTenantId } from '../tenancy/tenantContext.js';
import { createChatOrchestrator } from './chatOrchestrator.js';
import { createUsageMeter } from './usageMeter.js';
import { DEFAULT_PACK_ID, listBusinessPacks } from './packs/registry.js';
import { sanitizeChatInput } from './inputSanitizer.js';
import {
  chatRespondRequestSchema,
  jsonRequestSchema,
  ragIngestRequestSchema,
  ragListRequestSchema,
  ragSearchRequestSchema,
} from './schemas.js';

const fail = (reason) => ({ ok: false, reason });
const toReason = (err) => err?.message || 'AI_GATEWAY_ERROR';

export const createAiGateway = ({
  geminiClient,
  ragService,
  usageMeter = createUsageMeter(),
  defaultPackId = process.env.AI_PACK_ID || DEFAULT_PACK_ID,
  getTenantId = getCurrentTenantId,
}) => {
  const orchestrator = createChatOrchestrator({ geminiClient, usageMeter, ragService });

  /** Runs a validated operation and converts thrown errors into { ok: false }. */
  const guarded = async (schema, input, run) => {
    const parsed = schema.safeParse(input ?? {});
    if (!parsed.success) return fail('INVALID_REQUEST');
    try {
      return { ok: true, data: await run(parsed.data, getTenantId()) };
    } catch (err) {
      return fail(toReason(err));
    }
  };

  const respond = (input) =>
    guarded(chatRespondRequestSchema, sanitizeChatInput(input, defaultPackId), (payload, tenantId) =>
      orchestrator.execute({ tenantId, payload })
    );

  const respondJson = async (input) => {
    const parsed = jsonRequestSchema.safeParse(input ?? {});
    if (!parsed.success) return fail('INVALID_REQUEST');
    const { systemInstruction, userMessage, temperature, maxTokens, timeoutMs } = parsed.data;
    try {
      const startMs = Date.now();
      const result = await geminiClient.generate({
        systemPrompt: systemInstruction,
        messages: [{ role: 'user', text: userMessage }],
        temperature,
        maxTokens,
        timeoutMs,
        json: true,
      });
      usageMeter.recordUsage({
        tenantId: getTenantId(),
        packId: 'structured_json',
        provider: 'gemini',
        model: result.model,
        ...result.usage,
        latencyMs: Date.now() - startMs,
      });
      return { ok: true, text: result.text };
    } catch (err) {
      return fail(toReason(err));
    }
  };

  const knowledge = {
    ingest: (input) =>
      guarded(ragIngestRequestSchema, input, (data, tenantId) => ragService.ingestDocument({ tenantId, ...data })),
    list: (input) =>
      guarded(ragListRequestSchema, input, (data, tenantId) => ragService.listDocuments({ tenantId, packId: data.packId })),
    remove: async (documentId) => {
      if (typeof documentId !== 'string' || !documentId.trim()) return fail('INVALID_REQUEST');
      const res = await guarded(ragListRequestSchema, {}, (_d, tenantId) =>
        ragService.deleteDocument({ tenantId, documentId })
      );
      if (res.ok && !res.data) return fail('DOCUMENT_NOT_FOUND');
      return res;
    },
    search: (input) =>
      guarded(ragSearchRequestSchema, input, (data, tenantId) => ragService.retrieveContext({ tenantId, ...data })),
  };

  const getStatus = async () => ({
    provider: 'gemini',
    configured: geminiClient.isConfigured(),
    model: geminiClient.model,
    mode: geminiClient.getMode(),
    defaultPackId,
    rag: await ragService.getStatus(),
    packs: listBusinessPacks(),
    usage: usageMeter.getUsageSummary(getTenantId()),
  });

  return {
    isConfigured: () => geminiClient.isConfigured(),
    respond,
    respondJson,
    knowledge,
    getStatus,
  };
};

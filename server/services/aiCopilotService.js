/**
 * aiCopilotService.js — Agent copilot workflows: suggested replies and conversation summaries.
 * AI path via aiStructuredCall (validated JSON); deterministic local fallback when AI is not configured.
 * Returns { ok: true, data } | { ok: false, error } — HTTP mapping lives in the controller.
 */
import { buildAiPromptPayload } from '../utils/promptBuilder.js';
import { parseAndValidateSuggestReply, parseAndValidateSummary } from '../utils/aiSchemaValidator.js';
import { buildSmartLocalSuggestReply, buildSmartLocalSummary } from './aiAssistantService.js';
import { callAiStructured } from './aiStructuredCall.js';
import { aiGateway } from './aiGateway.js';
import { getBotSettings } from './botSettingsStore.js';
import { inferAgentParticle } from './aiCustomerFallback.js';
import { loadAiConversationContext } from './aiConversationContext.js';
import { recordAiUsageLog } from '../repositories/aiUsageLogRepository.js';
import { findCachedSummary, saveSummary } from '../repositories/aiSummaryCacheRepository.js';

const AI_TIMEOUT_MS = 15000;
const newLogId = () => `ailog-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

/** Request body may override company profile / KM; otherwise use tenant Bot Settings. */
const resolveGrounding = (body = {}) => {
  const settings = getBotSettings();
  const companyProfile = body.companyProfile || settings.companyProfile;
  return {
    companyProfile,
    knowledgeItems: Array.isArray(body.knowledgeItems) ? body.knowledgeItems : settings.knowledgeItems,
    companyName: companyProfile?.companyName || settings.companyName || 'CusBox360',
  };
};

const logUsage = (feature, { id = newLogId(), userId, conversationId, startTime, status }) =>
  recordAiUsageLog({ id, userId, conversationId, feature, responseTimeMs: Date.now() - startTime, status }).then(
    () => id
  );

/** Runs the AI path when configured, else the local fallback. */
const runWithFallback = async ({ prompt, temperature, validatorFn, localFallback }) => {
  if (!aiGateway.isConfigured()) return { ok: true, data: localFallback(), status: 'fallback_local' };
  const aiOut = await callAiStructured({ ...prompt, temperature, validatorFn, timeoutMs: AI_TIMEOUT_MS });
  return aiOut.ok ? { ok: true, data: aiOut.data, status: 'success' } : { ok: false, error: aiOut.error };
};

export const generateSuggestReply = async ({ conversationId, agentName, agentParticle, userId, body }) => {
  const startTime = Date.now();
  const { conv, messages, cannedResponses, customerContext } = await loadAiConversationContext(conversationId, body);
  const particle = agentParticle || inferAgentParticle(agentName || conv?.assignedTo || '');
  const grounding = resolveGrounding(body);

  const outcome = await runWithFallback({
    prompt: buildAiPromptPayload({
      mode: 'suggest_reply',
      ...grounding,
      agentParticle: particle,
      customerContext,
      messages,
      cannedResponses,
    }),
    temperature: 0.4,
    validatorFn: parseAndValidateSuggestReply,
    localFallback: () =>
      buildSmartLocalSuggestReply({
        customerContext,
        messages,
        agentParticle: particle,
        companyProfile: grounding.companyProfile,
        knowledgeItems: grounding.knowledgeItems,
      }),
  });

  if (!outcome.ok) {
    await logUsage('suggest_reply', { userId: userId || agentName || 'agent', conversationId, startTime, status: 'error' });
    return outcome;
  }

  const logId = await logUsage('suggest_reply', {
    userId: userId || agentName || conv?.assignedTo || 'agent',
    conversationId,
    startTime,
    status: outcome.status,
  });
  return { ok: true, data: { ...outcome.data, logId } };
};

export const generateConversationSummary = async ({ conversationId, forceRefresh = false, userId, agentName, body }) => {
  const startTime = Date.now();
  const { messages, cannedResponses, customerContext } = await loadAiConversationContext(conversationId, body);
  const messageCount = messages.length;

  if (!forceRefresh) {
    const cached = await findCachedSummary(conversationId, messageCount);
    if (cached) {
      const updatedAt = cached.updatedAt ? { updatedAt: cached.updatedAt } : {};
      return { ok: true, data: { ...cached.result, cached: true, messageCount, ...updatedAt } };
    }
  }

  const outcome = await runWithFallback({
    prompt: buildAiPromptPayload({
      mode: 'summary',
      ...resolveGrounding(body),
      agentParticle: 'ค่ะ',
      customerContext,
      messages,
      cannedResponses,
    }),
    temperature: 0.2,
    validatorFn: parseAndValidateSummary,
    localFallback: () => buildSmartLocalSummary({ customerContext, messages }),
  });

  const actor = userId || agentName || 'agent';
  if (!outcome.ok) {
    await logUsage('summary', { userId: actor, conversationId, startTime, status: 'error' });
    return outcome;
  }

  await saveSummary(conversationId, messageCount, outcome.data);
  const logId = await logUsage('summary', { userId: actor, conversationId, startTime, status: outcome.status });
  return { ok: true, data: { ...outcome.data, cached: false, messageCount, logId } };
};

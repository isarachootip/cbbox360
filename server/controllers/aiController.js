/**
 * aiController.js — HTTP boundary for AI copilot features (suggested replies, summaries, usage logs).
 * Workflows live in aiCopilotService; persistence in repositories.
 */
import { getBotSettings } from '../services/botSettingsStore.js';
import { generateConversationSummary, generateSuggestReply } from '../services/aiCopilotService.js';
import { listAiUsageLogs, updateAiUsageLog } from '../repositories/aiUsageLogRepository.js';

const DISABLED_MESSAGES = {
  suggest: 'ฟีเจอร์แนะนำคำตอบ (Suggested Reply) ถูกปิดใช้งานในหน้าตั้งค่า',
  summary: 'ฟีเจอร์สรุปบทสนทนา (AI Summary) ถูกปิดใช้งานในหน้าตั้งค่า',
};

const sendOutcome = (res, outcome) =>
  outcome.ok ? res.status(200).json(outcome.data) : res.status(502).json({ error: outcome.error });

export const postSuggestReply = async (req, res) => {
  const { conversationId, agentName, agentParticle, userId } = req.body || {};
  if (!conversationId) return res.status(400).json({ error: 'conversationId is required' });
  if (getBotSettings().aiSuggestReplyEnabled === false) {
    return res.status(403).json({ error: DISABLED_MESSAGES.suggest });
  }
  const outcome = await generateSuggestReply({ conversationId, agentName, agentParticle, userId, body: req.body });
  return sendOutcome(res, outcome);
};

export const postAiSummary = async (req, res) => {
  const { conversationId, forceRefresh = false, userId, agentName } = req.body || {};
  if (!conversationId) return res.status(400).json({ error: 'conversationId is required' });
  if (getBotSettings().aiSummaryEnabled === false) {
    return res.status(403).json({ error: DISABLED_MESSAGES.summary });
  }
  const outcome = await generateConversationSummary({ conversationId, forceRefresh, userId, agentName, body: req.body });
  return sendOutcome(res, outcome);
};

export const patchAiUsageLog = async (req, res) => {
  const { id } = req.params;
  await updateAiUsageLog(id, req.body || {});
  return res.status(200).json({ status: 'ok', id });
};

export const getAiUsageMetrics = async (_req, res) => res.status(200).json({ logs: await listAiUsageLogs() });

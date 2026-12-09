/**
 * aiEngineController.js — HTTP boundary for the in-process AI engine (/api/ai/*).
 * Validates input, grounds requests with tenant Bot Settings, and maps gateway results to HTTP codes.
 */
import { aiGateway } from '../services/aiGateway.js';
import { getBotSettings } from '../services/botSettingsStore.js';
import { describeGeminiKey } from '../services/botSettingsSecrets.js';
import {
  autoReplyBodySchema,
  knowledgeIngestBodySchema,
  knowledgeSearchBodySchema,
  testChatBodySchema,
} from '../utils/aiEngineRequestSchemas.js';

const REASON_STATUS = { INVALID_REQUEST: 400, DOCUMENT_NOT_FOUND: 404 };
const statusForReason = (reason) =>
  REASON_STATUS[reason] || (String(reason).startsWith('UNKNOWN_PACK') ? 400 : 503);

const sendFailure = (res, reason) => res.status(statusForReason(reason)).json({ ok: false, reason });
const sendInvalid = (res) => res.status(400).json({ ok: false, reason: 'INVALID_REQUEST' });

const groundingFromSettings = () => {
  const settings = getBotSettings();
  return {
    companyProfile: settings.companyProfile || { companyName: settings.companyName },
    knowledgeItems: Array.isArray(settings.knowledgeItems) ? settings.knowledgeItems : [],
  };
};

export const getAiStatus = async (_req, res) =>
  res.status(200).json({ ...(await aiGateway.getStatus()), ...describeGeminiKey(getBotSettings()) });

export const postTestChat = async (req, res) => {
  const parsed = testChatBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) return sendInvalid(res);
  const result = await aiGateway.respond({ ...parsed.data, ...groundingFromSettings() });
  if (!result.ok) return sendFailure(res, result.reason);
  return res.status(200).json({ ok: true, data: result.data });
};

export const postAutoReply = async (req, res) => {
  const parsed = autoReplyBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) return sendInvalid(res);
  const { packId, message, history, customer, cannedResponses } = parsed.data;
  const grounding = groundingFromSettings();
  const result = await aiGateway.respond({
    packId,
    message,
    history,
    customerContext: customer,
    companyProfile: grounding.companyProfile,
    knowledgeItems: [...grounding.knowledgeItems, ...cannedResponses],
  });
  if (!result.ok) return sendFailure(res, result.reason);
  return res.status(200).json({ ok: true, replyText: result.data.replyText });
};

export const postKnowledgeIngest = async (req, res) => {
  const parsed = knowledgeIngestBodySchema.safeParse(req.body ?? {});
  if (!parsed.success) return sendInvalid(res);
  const result = await aiGateway.knowledge.ingest(parsed.data);
  if (!result.ok) return sendFailure(res, result.reason);
  return res.status(201).json({ ok: true, document: result.data });
};

export const getKnowledgeDocuments = async (req, res) => {
  const packId = typeof req.query?.packId === 'string' ? req.query.packId : undefined;
  const result = await aiGateway.knowledge.list({ packId });
  if (!result.ok) return sendFailure(res, result.reason);
  return res.status(200).json({ ok: true, documents: result.data });
};

export const deleteKnowledgeDocument = async (req, res) => {
  const result = await aiGateway.knowledge.remove(req.params?.id);
  if (!result.ok) return sendFailure(res, result.reason);
  return res.status(200).json({ ok: true, deletedId: req.params.id });
};

export const postKnowledgeSearch = async (req, res) => {
  const parsed = knowledgeSearchBodySchema.safeParse(req.body ?? {});
  const result = await aiGateway.knowledge.search(parsed.success ? parsed.data : {});
  if (!result.ok) return sendFailure(res, result.reason);
  return res.status(200).json({ ok: true, hits: result.data.hits, citations: result.data.citations });
};

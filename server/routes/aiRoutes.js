import { Router } from 'express';
import {
  postSuggestReply,
  postAiSummary,
  patchAiUsageLog,
  getAiUsageMetrics,
} from '../controllers/aiController.js';
import {
  getAiStatus,
  postTestChat,
  postAutoReply,
  postKnowledgeIngest,
  getKnowledgeDocuments,
  deleteKnowledgeDocument,
  postKnowledgeSearch,
} from '../controllers/aiEngineController.js';
import {
  postCopilotVoiceSession,
  postCopilotVoiceUsage,
  postCopilotChat,
} from '../controllers/copilotController.js';

const router = Router();

router.post('/suggest-reply', postSuggestReply);
router.post('/summary', postAiSummary);
router.patch('/logs/:id', patchAiUsageLog);
router.get('/metrics', getAiUsageMetrics);

// In-process AI engine (single gateway: fast-path → RAG → Gemini)
router.get('/status', getAiStatus);
router.post('/test-chat', postTestChat);
router.post('/auto-reply', postAutoReply);
router.post('/knowledge/ingest', postKnowledgeIngest);
router.get('/knowledge/documents', getKnowledgeDocuments);
router.delete('/knowledge/documents/:id', deleteKnowledgeDocument);
router.post('/knowledge/search', postKnowledgeSearch);

// CB360 Floating AI Copilot (Gemini Live Voice + Text Chat)
router.post('/copilot/voice-session', postCopilotVoiceSession);
router.post('/copilot/voice-usage', postCopilotVoiceUsage);
router.post('/copilot/chat', postCopilotChat);

export default router;

import { Router } from 'express';
import { analyzeCall } from '../controllers/voiceAiController.js';
import { liveAssist, transferCall } from '../controllers/voiceAssistController.js';
import {
  getVoicebotSessions,
  lookupHisPatient,
  recordVoicebotSession,
} from '../controllers/voicebotController.js';

const router = Router();

router.post('/analyze', analyzeCall);
router.post('/live-assist', liveAssist);
router.post('/transfer', transferCall);
router.get('/voicebot/sessions', getVoicebotSessions);
router.post('/voicebot/sessions', recordVoicebotSession);
router.get('/his/patient', lookupHisPatient);

export default router;

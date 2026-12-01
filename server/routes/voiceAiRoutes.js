import { Router } from 'express';
import { analyzeCall } from '../controllers/voiceAiController.js';
import { liveAssist, transferCall } from '../controllers/voiceAssistController.js';

const router = Router();

router.post('/analyze', analyzeCall);
router.post('/live-assist', liveAssist);
router.post('/transfer', transferCall);

export default router;

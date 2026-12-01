import { Router } from 'express';
import { analyzeCall } from '../controllers/voiceAiController.js';

const router = Router();

router.post('/analyze', analyzeCall);

export default router;

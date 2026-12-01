import { Router } from 'express';
import {
  getChatbotBookings,
  lookupChatbotContext,
  syncChatbotInteraction,
} from '../controllers/chatbotBookingController.js';

const router = Router();

router.post('/sync', syncChatbotInteraction);
router.get('/bookings', getChatbotBookings);
router.get('/context', lookupChatbotContext);

export default router;

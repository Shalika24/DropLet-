import { Router } from 'express';
import { getDailyQuote } from '../controllers/quoteController.js';

const router = Router();

// GET /quotes/daily?usage=123  or POST with { usage }
router.get('/daily', getDailyQuote);
router.post('/daily', getDailyQuote);

export default router;

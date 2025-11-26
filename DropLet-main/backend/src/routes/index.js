import { Router } from 'express';
import goalRoutes from './goal.routes.js';
import readingRoutes from './readingRoutes.js';
import reportRoutes from './report.routes.js';
import quoteRoutes from './quote.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

router.use('/goals', goalRoutes);
router.use("/readings", readingRoutes);
router.use('/reports', reportRoutes);
router.use('/quotes', quoteRoutes);

export default router;

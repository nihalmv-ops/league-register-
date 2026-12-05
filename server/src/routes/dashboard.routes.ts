import { Router } from 'express';
import { getDashboardOverview } from '../controllers/dashboard.controller';
import { authenticateAdmin } from '../middleware/auth';

const router = Router();

router.get('/overview', authenticateAdmin, getDashboardOverview);

export default router;

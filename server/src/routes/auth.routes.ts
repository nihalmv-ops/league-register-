import { Router } from 'express';
import { loginAdmin, getMe, changeAdminPassword } from '../controllers/auth.controller';
import { authenticateAdmin } from '../middleware/auth';

const router = Router();

router.post('/login', loginAdmin);
router.get('/me', authenticateAdmin, getMe);
router.patch('/change-password', authenticateAdmin, changeAdminPassword);

export default router;

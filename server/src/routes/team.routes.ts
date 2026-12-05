import { Router } from 'express';
import { TeamController } from '../controllers/team.controller';
import { authenticateAdmin, authenticateManager } from '../middleware/auth';
import { uploadTeamLogoMiddleware } from '../middleware/upload';

const router = Router();

// Admin Team & Manager Management
router.get('/admin/franchises', authenticateAdmin, TeamController.getAdminFranchises);
router.post('/admin/teams', authenticateAdmin, TeamController.createTeam);
router.put('/admin/teams/:teamId', authenticateAdmin, TeamController.updateTeam);
router.post('/admin/teams/:teamId/logo', authenticateAdmin, uploadTeamLogoMiddleware, TeamController.uploadLogo);
router.get('/admin/teams/:teamId/squad', authenticateAdmin, TeamController.getTeamSquad);

router.get('/admin/managers', authenticateAdmin, TeamController.getAdminManagers);
router.post('/admin/managers', authenticateAdmin, TeamController.createManager);
router.patch('/admin/managers/:managerId/reset-password', authenticateAdmin, TeamController.resetManagerPassword);

// Team Manager Scoped Endpoints (strictly their own assigned team)
router.get('/manager/squad', authenticateManager, TeamController.getMySquad);
router.get('/manager/auctions/:id/history', authenticateManager, TeamController.getManagerAuctionHistory);

export default router;

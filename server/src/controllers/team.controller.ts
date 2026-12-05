import { Response } from 'express';
import { z } from 'zod';
import { auctionRepository } from '../services/auctionRepository';
import { AuthenticatedRequest } from '../middleware/auth';
import { uploadTeamLogo } from '../config/cloudinary';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { logger } from '../utils/logger';

const createTeamSchema = z.object({
  name: z.string().min(2, 'Team name must be at least 2 characters').max(80),
  shortCode: z.string().min(2, 'Short code must be 2-4 characters').max(4),
  city: z.string().max(80).optional(),
  stadium: z.string().max(120).optional(),
  logoUrl: z.string().max(300).optional(),
  primaryColor: z.string().max(30).optional(),
  secondaryColor: z.string().max(30).optional(),
  totalBudget: z.coerce.number().min(0, 'Budget must be non-negative').optional(),
  maxSquadSize: z.coerce.number().int().min(1).max(35).optional(),
  coach: z.string().max(80).optional(),
  owner: z.string().max(120).optional(),
});

const updateTeamSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  shortCode: z.string().min(2).max(4).optional(),
  city: z.string().max(80).optional(),
  stadium: z.string().max(120).optional(),
  logoUrl: z.string().max(300).optional(),
  primaryColor: z.string().max(30).optional(),
  secondaryColor: z.string().max(30).optional(),
  totalBudget: z.coerce.number().min(0).optional(),
  remainingBudget: z.coerce.number().min(0).optional(),
  maxSquadSize: z.coerce.number().int().min(1).max(35).optional(),
  coach: z.string().max(80).optional(),
  owner: z.string().max(120).optional(),
});

const createManagerSchema = z.object({
  name: z.string().min(2, 'Manager name is required').max(80),
  email: z.string().email('Valid email address is required'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  teamId: z.string().min(1, 'Assigned team is required'),
});

const resetManagerPasswordSchema = z.object({
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

export class TeamController {
  // ================= ADMIN TEAM & MANAGER CONTROLS =================

  public static async getAdminFranchises(_req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      await auctionRepository.ensureSeeded();
      const teams = await auctionRepository.getTeams();
      const formatted = teams.map((t) => ({
        id: String(t._id || t.id),
        name: t.name,
        shortCode: t.shortCode,
        logoUrl: t.logoUrl || '⚽',
        city: t.city || 'League City',
        stadium: t.stadium || `${t.name} Arena`,
        primaryColor: t.primaryColor || '#f97316',
        secondaryColor: t.secondaryColor || '#18181b',
        totalBudget: t.totalBudget,
        remainingBudget: t.remainingBudget,
        spentBudget: Math.max(0, t.totalBudget - t.remainingBudget),
        maxSquadSize: t.maxSquadSize || 15,
        playersCount: t.playersCount || 0,
        coach: t.coach || 'Head Coach',
        owner: t.owner || 'Franchise Group',
      }));
      sendSuccess(res, formatted, 'Franchise roster retrieved');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to load franchises', 500);
    }
  }

  public static async createTeam(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const parsed = createTeamSchema.safeParse(req.body);
      if (!parsed.success) {
        sendError(res, 'Validation failed for team details', 400, parsed.error.errors, 'VALIDATION_ERROR');
        return;
      }

      const team = await auctionRepository.createTeam(parsed.data);
      logger.info(`🛡️ New franchise created by ${req.admin?.email}: ${team.name} (${team.shortCode})`);
      sendSuccess(res, team, 'Team franchise created successfully', 201);
    } catch (err: any) {
      const status = err.message?.includes('already exists') ? 409 : 400;
      sendError(res, err.message || 'Failed to create team', status);
    }
  }

  public static async updateTeam(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const teamId = String(req.params.teamId);
      const parsed = updateTeamSchema.safeParse(req.body);
      if (!parsed.success) {
        sendError(res, 'Validation failed for team update', 400, parsed.error.errors, 'VALIDATION_ERROR');
        return;
      }

      const existing = await auctionRepository.getTeamById(teamId);
      if (!existing) {
        sendError(res, `Team "${teamId}" not found`, 404, null, 'TEAM_NOT_FOUND');
        return;
      }

      const updated = await auctionRepository.updateTeam(teamId, parsed.data as any);
      logger.info(`✏️ Franchise updated by ${req.admin?.email}: ${updated?.name}`);
      sendSuccess(res, updated, 'Team updated successfully');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to update team', 400);
    }
  }

  public static async uploadLogo(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const teamId = String(req.params.teamId);
      const existing = await auctionRepository.getTeamById(teamId);
      if (!existing) {
        sendError(res, `Team "${teamId}" not found`, 404, null, 'TEAM_NOT_FOUND');
        return;
      }

      if (!req.file) {
        sendError(res, 'Team logo image file is required', 400, null, 'LOGO_REQUIRED');
        return;
      }

      const uploadRes = await uploadTeamLogo(req.file.buffer, req.file.originalname, req.file.mimetype);
      const updated = await auctionRepository.updateTeam(teamId, { logoUrl: uploadRes.url });
      sendSuccess(res, { team: updated, logoUrl: uploadRes.url }, 'Team logo uploaded successfully');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to upload team logo', 500);
    }
  }

  public static async getTeamSquad(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const teamId = String(req.params.teamId);
      const squad = await auctionRepository.getSquadByTeamId(teamId);
      if (!squad) {
        sendError(res, `Team "${teamId}" not found`, 404, null, 'TEAM_NOT_FOUND');
        return;
      }
      sendSuccess(res, squad, 'Team squad retrieved');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to retrieve squad', 500);
    }
  }

  public static async getAdminManagers(_req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      await auctionRepository.ensureSeeded();
      const managers = await auctionRepository.getManagers();
      sendSuccess(res, managers, 'Manager accounts retrieved');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to retrieve managers', 500);
    }
  }

  public static async createManager(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const parsed = createManagerSchema.safeParse(req.body);
      if (!parsed.success) {
        sendError(res, 'Validation failed for manager account', 400, parsed.error.errors, 'VALIDATION_ERROR');
        return;
      }

      const created = await auctionRepository.createManager(parsed.data);
      logger.info(`👔 Manager created by ${req.admin?.email}: ${created.email} (${created.teamName})`);
      sendSuccess(res, created, 'Team manager account created successfully', 201);
    } catch (err: any) {
      const status = err.message?.includes('already exists') ? 409 : 400;
      sendError(res, err.message || 'Failed to create manager', status);
    }
  }

  public static async resetManagerPassword(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const managerId = String(req.params.managerId);
      const parsed = resetManagerPasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        sendError(res, 'Validation failed', 400, parsed.error.errors, 'VALIDATION_ERROR');
        return;
      }

      const ok = await auctionRepository.resetManagerPassword(managerId, parsed.data.newPassword);
      if (!ok) {
        sendError(res, 'Manager account not found', 404, null, 'MANAGER_NOT_FOUND');
        return;
      }

      logger.info(`🔐 Manager password reset by ${req.admin?.email} for manager ${managerId}`);
      sendSuccess(res, null, 'Manager password updated securely');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to reset manager password', 500);
    }
  }

  // ================= SCOPED MANAGER READ-ONLY CONTROLS =================

  public static async getMySquad(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.manager?.teamId) {
        sendError(res, 'Manager authorization required', 401, null, 'UNAUTHORIZED');
        return;
      }
      const squad = await auctionRepository.getSquadByTeamId(String(req.manager.teamId));
      if (!squad) {
        sendError(res, 'Assigned franchise team not found', 404, null, 'TEAM_NOT_FOUND');
        return;
      }
      sendSuccess(res, squad, 'Assigned team squad retrieved');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to load manager squad', 500);
    }
  }

  public static async getManagerAuctionHistory(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const auctionId = String(req.params.id || 'auc-2026');
      const history = await auctionRepository.getAuctionHistory(auctionId);
      sendSuccess(res, history, 'Auction history retrieved');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to retrieve auction history', 500);
    }
  }
}

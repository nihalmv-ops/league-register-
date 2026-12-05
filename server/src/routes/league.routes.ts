import { Router } from 'express';
import { LeagueController } from '../controllers/league.controller';
import { authenticateAdmin } from '../middleware/auth';

export const adminLeagueRouter = Router();
export const publicLeagueRouter = Router();

// ================= ADMIN LEAGUE MANAGEMENT =================
// Leagues CRUD
adminLeagueRouter.get('/leagues', authenticateAdmin, LeagueController.getAdminLeagues);
adminLeagueRouter.post('/leagues', authenticateAdmin, LeagueController.createLeague);
adminLeagueRouter.put('/leagues/:leagueId', authenticateAdmin, LeagueController.updateLeague);

// Seasons CRUD
adminLeagueRouter.get('/seasons', authenticateAdmin, LeagueController.getAdminSeasons);
adminLeagueRouter.post('/seasons', authenticateAdmin, LeagueController.createSeason);
adminLeagueRouter.put('/seasons/:seasonId', authenticateAdmin, LeagueController.updateSeason);

// Automatic Round-Robin Fixtures Generator
adminLeagueRouter.post(
  '/seasons/:seasonId/generate-fixtures',
  authenticateAdmin,
  LeagueController.generateFixtures
);

// Fixtures Management
adminLeagueRouter.get('/fixtures', authenticateAdmin, LeagueController.getAdminFixtures);
adminLeagueRouter.post('/fixtures', authenticateAdmin, LeagueController.createManualFixture);
adminLeagueRouter.put('/fixtures/:fixtureId', authenticateAdmin, LeagueController.updateFixture);

// Match Results & Standings Recalculation
adminLeagueRouter.post(
  '/fixtures/:fixtureId/result',
  authenticateAdmin,
  LeagueController.saveMatchResult
);
adminLeagueRouter.post(
  '/fixtures/:fixtureId/confirm-result',
  authenticateAdmin,
  LeagueController.confirmMatchResult
);

// Player Match Statistics (Goals, Assists, Cards, Appearances)
adminLeagueRouter.post(
  '/fixtures/:fixtureId/player-stats',
  authenticateAdmin,
  LeagueController.recordPlayerStats
);

// ================= PUBLIC LEAGUE PORTAL (NO AUTH REQUIRED) =================
// Public Tournaments & Seasons
publicLeagueRouter.get('/leagues', LeagueController.getPublicLeagues);
publicLeagueRouter.get('/leagues/:leagueId', LeagueController.getPublicLeagueById);
publicLeagueRouter.get('/seasons/:seasonId', LeagueController.getPublicSeasonById);

// Public Fixtures & Match Details (Strictly sanitized - zero private contact data)
publicLeagueRouter.get('/fixtures', LeagueController.getPublicFixtures);
publicLeagueRouter.get('/fixtures/:fixtureId', LeagueController.getPublicFixtureById);

// Public Standings (Points Table)
publicLeagueRouter.get('/standings/:seasonId', LeagueController.getPublicStandings);

// Public Player Leaderboards (Golden Boot, Top Assists, Discipline)
publicLeagueRouter.get('/leaderboards/:seasonId', LeagueController.getPublicLeaderboards);

// Public Teams
publicLeagueRouter.get('/teams', LeagueController.getPublicTeams);

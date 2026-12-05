import { Request, Response } from 'express';
import { leagueRepository } from '../services/leagueRepository';
import { auctionRepository } from '../services/auctionRepository';
import { logger } from '../utils/logger';

export class LeagueController {
  // ================= ADMIN CONTROLLERS =================

  // 1. Get all leagues
  public static async getAdminLeagues(req: Request, res: Response): Promise<void> {
    try {
      const leagues = await leagueRepository.getLeagues();
      res.status(200).json({
        success: true,
        count: leagues.length,
        leagues,
      });
    } catch (err: any) {
      logger.error('Error fetching admin leagues:', err);
      res.status(500).json({ success: false, message: err.message || 'Internal server error' });
    }
  }

  // 2. Create league
  public static async createLeague(req: Request, res: Response): Promise<void> {
    try {
      const { name, logoUrl, description, status } = req.body;
      if (!name || typeof name !== 'string' || name.trim().length === 0) {
        res.status(400).json({ success: false, message: 'League name is required.' });
        return;
      }

      const league = await leagueRepository.createLeague({
        name: name.trim(),
        logoUrl: logoUrl || '🏆',
        description: description || '',
        status: status || 'active',
      });

      res.status(201).json({
        success: true,
        message: 'League created successfully',
        league,
      });
    } catch (err: any) {
      logger.error('Error creating league:', err);
      res.status(500).json({ success: false, message: err.message || 'Failed to create league' });
    }
  }

  // 3. Update league
  public static async updateLeague(req: Request, res: Response): Promise<void> {
    try {
      const leagueId = String(req.params.leagueId);
      const updated = await leagueRepository.updateLeague(leagueId, req.body);
      if (!updated) {
        res.status(404).json({ success: false, message: `League ${leagueId} not found.` });
        return;
      }
      res.status(200).json({
        success: true,
        message: 'League updated successfully',
        league: updated,
      });
    } catch (err: any) {
      logger.error('Error updating league:', err);
      res.status(500).json({ success: false, message: err.message || 'Failed to update league' });
    }
  }

  // 4. Get seasons
  public static async getAdminSeasons(req: Request, res: Response): Promise<void> {
    try {
      const leagueId = req.query.leagueId ? String(req.query.leagueId) : undefined;
      const seasons = await leagueRepository.getSeasons(leagueId);
      res.status(200).json({
        success: true,
        count: seasons.length,
        seasons,
      });
    } catch (err: any) {
      logger.error('Error fetching admin seasons:', err);
      res.status(500).json({ success: false, message: err.message || 'Internal server error' });
    }
  }

  // 5. Create season
  public static async createSeason(req: Request, res: Response): Promise<void> {
    try {
      const { leagueId, name, year, participatingTeamIds, format, pointsRules, status } = req.body;

      if (!name || !year) {
        res.status(400).json({ success: false, message: 'Season name and year are required.' });
        return;
      }

      const season = await leagueRepository.createSeason({
        leagueId: leagueId || 'league-2026',
        name: name.trim(),
        year: year.trim(),
        participatingTeamIds: participatingTeamIds || [],
        format: format || 'single-round-robin',
        pointsRules: pointsRules || { win: 3, draw: 1, loss: 0 },
        status: status || 'upcoming',
      });

      res.status(201).json({
        success: true,
        message: 'Season created successfully',
        season,
      });
    } catch (err: any) {
      logger.error('Error creating season:', err);
      res.status(500).json({ success: false, message: err.message || 'Failed to create season' });
    }
  }

  // 6. Update season (e.g. participating teams before fixtures finalized)
  public static async updateSeason(req: Request, res: Response): Promise<void> {
    try {
      const seasonId = String(req.params.seasonId);
      const existing = await leagueRepository.getSeasonById(seasonId);
      if (!existing) {
        res.status(404).json({ success: false, message: `Season ${seasonId} not found.` });
        return;
      }

      if (req.body.participatingTeamIds && existing.isFixturesFinalized) {
        if (!req.body.force) {
          res.status(400).json({
            success: false,
            message: 'Fixtures are already finalized for this season. Regenerate fixtures to change teams.',
          });
          return;
        }
      }

      const updated = await leagueRepository.updateSeason(seasonId, req.body);
      res.status(200).json({
        success: true,
        message: 'Season updated successfully',
        season: updated,
      });
    } catch (err: any) {
      logger.error('Error updating season:', err);
      res.status(500).json({ success: false, message: err.message || 'Failed to update season' });
    }
  }

  // 7. Automatic Fixture Generation
  public static async generateFixtures(req: Request, res: Response): Promise<void> {
    try {
      const seasonId = String(req.params.seasonId);
      const { format } = req.body;

      const fixtures = await leagueRepository.generateRoundRobinFixtures(
        seasonId,
        format || 'single-round-robin'
      );

      res.status(200).json({
        success: true,
        message: `Generated ${fixtures.length} round-robin fixtures successfully`,
        count: fixtures.length,
        fixtures,
      });
    } catch (err: any) {
      logger.error('Error generating fixtures:', err);
      res.status(400).json({ success: false, message: err.message || 'Failed to generate fixtures' });
    }
  }

  // 8. Manual Fixture Creation
  public static async createManualFixture(req: Request, res: Response): Promise<void> {
    try {
      const { seasonId, homeTeamId, awayTeamId, round, venue, matchDate, kickoffTime } = req.body;

      if (!homeTeamId || !awayTeamId) {
        res.status(400).json({ success: false, message: 'homeTeamId and awayTeamId are required.' });
        return;
      }

      if (homeTeamId === awayTeamId) {
        res.status(400).json({ success: false, message: 'A team cannot play against itself.' });
        return;
      }

      const fixture = await leagueRepository.createManualFixture({
        seasonId: seasonId || 'season-2026',
        homeTeamId,
        awayTeamId,
        round: Number(round) || 1,
        venue,
        matchDate,
        kickoffTime,
      });

      res.status(201).json({
        success: true,
        message: 'Fixture created successfully',
        fixture,
      });
    } catch (err: any) {
      logger.error('Error creating manual fixture:', err);
      res.status(400).json({ success: false, message: err.message || 'Failed to create fixture' });
    }
  }

  // 9. Get Fixtures (admin)
  public static async getAdminFixtures(req: Request, res: Response): Promise<void> {
    try {
      const { seasonId, leagueId, round, status, teamId } = req.query;
      const fixtures = await leagueRepository.getFixtures({
        seasonId: seasonId ? String(seasonId) : undefined,
        leagueId: leagueId ? String(leagueId) : undefined,
        round: round ? Number(round) : undefined,
        status: status ? String(status) : undefined,
        teamId: teamId ? String(teamId) : undefined,
      });

      res.status(200).json({
        success: true,
        count: fixtures.length,
        fixtures,
      });
    } catch (err: any) {
      logger.error('Error fetching admin fixtures:', err);
      res.status(500).json({ success: false, message: err.message || 'Internal server error' });
    }
  }

  // 10. Update Fixture (reschedule, postpone, cancel, complete)
  public static async updateFixture(req: Request, res: Response): Promise<void> {
    try {
      const fixtureId = String(req.params.fixtureId);
      const updated = await leagueRepository.updateFixture(fixtureId, req.body);
      if (!updated) {
        res.status(404).json({ success: false, message: `Fixture ${fixtureId} not found.` });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Fixture updated successfully',
        fixture: updated,
      });
    } catch (err: any) {
      logger.error('Error updating fixture:', err);
      res.status(500).json({ success: false, message: err.message || 'Failed to update fixture' });
    }
  }

  // 11. Save Match Result (Draft or Confirmed)
  public static async saveMatchResult(req: Request, res: Response): Promise<void> {
    try {
      const fixtureId = String(req.params.fixtureId);
      const { homeScore, awayScore, status, notes } = req.body;

      if (homeScore === undefined || awayScore === undefined) {
        res.status(400).json({ success: false, message: 'homeScore and awayScore are required.' });
        return;
      }

      const result = await leagueRepository.saveMatchResult(fixtureId, {
        homeScore: Number(homeScore),
        awayScore: Number(awayScore),
        status: status || 'draft',
        notes,
      });

      res.status(200).json({
        success: true,
        message: 'Match result saved successfully',
        result,
      });
    } catch (err: any) {
      logger.error('Error saving match result:', err);
      res.status(400).json({ success: false, message: err.message || 'Failed to save match result' });
    }
  }

  // 12. Confirm Match Result (Updates standings automatically)
  public static async confirmMatchResult(req: Request, res: Response): Promise<void> {
    try {
      const fixtureId = String(req.params.fixtureId);
      const { homeScore, awayScore } = req.body;

      let scoreOverride = undefined;
      if (homeScore !== undefined && awayScore !== undefined) {
        scoreOverride = {
          homeScore: Number(homeScore),
          awayScore: Number(awayScore),
        };
      }

      const outcome = await leagueRepository.confirmMatchResult(
        fixtureId,
        'Admin Commissioner',
        scoreOverride
      );

      res.status(200).json({
        success: true,
        message: 'Match result confirmed and standings recalculated successfully',
        fixture: outcome.fixture,
        standings: outcome.standings,
      });
    } catch (err: any) {
      logger.error('Error confirming match result:', err);
      res.status(400).json({ success: false, message: err.message || 'Failed to confirm match result' });
    }
  }

  // 13. Record Player Match Statistics
  public static async recordPlayerStats(req: Request, res: Response): Promise<void> {
    try {
      const fixtureId = String(req.params.fixtureId);
      const { stats } = req.body;

      if (!Array.isArray(stats)) {
        res.status(400).json({ success: false, message: 'stats must be an array of player statistics.' });
        return;
      }

      const recorded = await leagueRepository.recordPlayerStats(fixtureId, stats);

      res.status(200).json({
        success: true,
        message: `Recorded statistics for ${recorded.length} players`,
        stats: recorded,
      });
    } catch (err: any) {
      logger.error('Error recording player match stats:', err);
      res.status(400).json({ success: false, message: err.message || 'Failed to record statistics' });
    }
  }

  // ================= PUBLIC PORTAL CONTROLLERS =================

  // 14. Get Public Leagues
  public static async getPublicLeagues(req: Request, res: Response): Promise<void> {
    try {
      const leagues = await leagueRepository.getLeagues();
      const publicLeagues = leagues.filter((l) => l.status === 'active');
      res.status(200).json({
        success: true,
        count: publicLeagues.length,
        leagues: publicLeagues,
      });
    } catch (err: any) {
      logger.error('Error fetching public leagues:', err);
      res.status(500).json({ success: false, message: 'Failed to load leagues' });
    }
  }

  // 15. Get Public League by ID
  public static async getPublicLeagueById(req: Request, res: Response): Promise<void> {
    try {
      const leagueId = String(req.params.leagueId);
      const league = await leagueRepository.getLeagueById(leagueId);
      if (!league) {
        res.status(404).json({ success: false, message: 'League not found.' });
        return;
      }

      const seasons = await leagueRepository.getSeasons(league._id || league.id);

      res.status(200).json({
        success: true,
        league,
        seasons,
      });
    } catch (err: any) {
      logger.error('Error fetching public league:', err);
      res.status(500).json({ success: false, message: 'Failed to load league' });
    }
  }

  // 16. Get Public Season by ID
  public static async getPublicSeasonById(req: Request, res: Response): Promise<void> {
    try {
      const seasonId = String(req.params.seasonId);
      const season = await leagueRepository.getSeasonById(seasonId);
      if (!season) {
        res.status(404).json({ success: false, message: 'Season not found.' });
        return;
      }

      res.status(200).json({
        success: true,
        season,
      });
    } catch (err: any) {
      logger.error('Error fetching public season:', err);
      res.status(500).json({ success: false, message: 'Failed to load season' });
    }
  }

  // 17. Get Public Fixtures
  public static async getPublicFixtures(req: Request, res: Response): Promise<void> {
    try {
      const { seasonId, round, status, teamId } = req.query;
      const targetSeason = seasonId ? String(seasonId) : 'season-2026';

      const fixtures = await leagueRepository.getFixtures({
        seasonId: targetSeason,
        round: round ? Number(round) : undefined,
        status: status ? String(status) : undefined,
        teamId: teamId ? String(teamId) : undefined,
      });

      res.status(200).json({
        success: true,
        count: fixtures.length,
        fixtures,
      });
    } catch (err: any) {
      logger.error('Error fetching public fixtures:', err);
      res.status(500).json({ success: false, message: 'Failed to load fixtures' });
    }
  }

  // 18. Get Public Fixture by ID (with match result and player stats - NO PRIVATE CONTACT DATA)
  public static async getPublicFixtureById(req: Request, res: Response): Promise<void> {
    try {
      const fixtureId = String(req.params.fixtureId);
      const fixture = await leagueRepository.getFixtureById(fixtureId);
      if (!fixture) {
        res.status(404).json({ success: false, message: 'Fixture not found.' });
        return;
      }

      const playerStats = await leagueRepository.getPlayerStatsForFixture(fixtureId);

      // Public sanitization: ensure playerStats only contain sports performance data
      const sanitizedStats = playerStats.map((s) => ({
        playerId: s.playerId,
        playerName: s.playerName,
        playerPhotoUrl: s.playerPhotoUrl,
        teamId: s.teamId,
        teamName: s.teamName,
        goals: s.goals,
        assists: s.assists,
        appearances: s.appearances,
        yellowCards: s.yellowCards,
        redCards: s.redCards,
      }));

      res.status(200).json({
        success: true,
        fixture,
        playerStats: sanitizedStats,
      });
    } catch (err: any) {
      logger.error('Error fetching public fixture by id:', err);
      res.status(500).json({ success: false, message: 'Failed to load fixture details' });
    }
  }

  // 19. Get Public Standings
  public static async getPublicStandings(req: Request, res: Response): Promise<void> {
    try {
      const seasonId = req.params.seasonId ? String(req.params.seasonId) : 'season-2026';
      const standings = await leagueRepository.calculateStandings(seasonId);

      res.status(200).json({
        success: true,
        seasonId,
        standings,
      });
    } catch (err: any) {
      logger.error('Error fetching public standings:', err);
      res.status(500).json({ success: false, message: 'Failed to calculate standings' });
    }
  }

  // 20. Get Public Leaderboards (Top Scorers, Assists, Cards)
  public static async getPublicLeaderboards(req: Request, res: Response): Promise<void> {
    try {
      const seasonId = req.params.seasonId ? String(req.params.seasonId) : 'season-2026';
      const leaderboards = await leagueRepository.getSeasonPlayerLeaderboards(seasonId);

      res.status(200).json({
        success: true,
        seasonId,
        leaderboards,
      });
    } catch (err: any) {
      logger.error('Error fetching public leaderboards:', err);
      res.status(500).json({ success: false, message: 'Failed to load leaderboards' });
    }
  }

  // 21. Get Public Teams & Squads (Sanitized: NO PHONE, NO EMAIL, NO ADDRESS)
  public static async getPublicTeams(req: Request, res: Response): Promise<void> {
    try {
      const teams = await auctionRepository.getTeams();
      const sanitizedTeams = teams.map((t) => ({
        id: t._id || t.id,
        name: t.name,
        shortCode: t.shortCode,
        logoUrl: t.logoUrl,
        city: t.city,
        stadium: t.stadium,
        primaryColor: t.primaryColor,
      }));

      res.status(200).json({
        success: true,
        teams: sanitizedTeams,
      });
    } catch (err: any) {
      logger.error('Error fetching public teams:', err);
      res.status(500).json({ success: false, message: 'Failed to load teams' });
    }
  }
}

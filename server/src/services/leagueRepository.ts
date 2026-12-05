import mongoose from 'mongoose';
import { getDbStatus } from '../config/db';
import { League, ILeague } from '../models/League';
import { Season, ISeason, LeagueFormat } from '../models/Season';
import { Fixture, IFixture, FixtureStatus } from '../models/Fixture';
import { MatchResult, IMatchResult } from '../models/MatchResult';
import {
  PlayerMatchStatistics,
  IPlayerMatchStatistics,
} from '../models/PlayerMatchStatistics';
import { auctionRepository, DEFAULT_TEAMS_DATA } from './auctionRepository';
import { logger } from '../utils/logger';

// Default Seed Data
const DEFAULT_LEAGUE = {
  _id: 'league-2026',
  id: 'league-2026',
  name: 'Premier Football League',
  logoUrl: '🏆',
  description: 'The elite division of franchise football championships.',
  status: 'active' as const,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
};

const DEFAULT_SEASON = {
  _id: 'season-2026',
  id: 'season-2026',
  leagueId: 'league-2026',
  name: 'Season 2026-27',
  year: '2026-27',
  participatingTeamIds: DEFAULT_TEAMS_DATA.map((t) => t.id),
  format: 'single-round-robin' as LeagueFormat,
  pointsRules: { win: 3, draw: 1, loss: 0 },
  status: 'active' as const,
  isFixturesFinalized: true,
  createdAt: new Date('2026-01-15'),
  updatedAt: new Date('2026-01-15'),
};

export interface StandingsRow {
  position: number;
  teamId: string;
  teamName: string;
  teamShortCode: string;
  teamLogoUrl?: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  form: ('W' | 'D' | 'L')[];
}

class LeagueRepository {
  // In-Memory Fallback Collections
  private inMemoryLeagues: any[] = [{ ...DEFAULT_LEAGUE }];
  private inMemorySeasons: any[] = [{ ...DEFAULT_SEASON }];
  private inMemoryFixtures: any[] = [];
  private inMemoryResults: any[] = [];
  private inMemoryPlayerStats: any[] = [];

  constructor() {
    this.seedInitialFixtures();
  }

  // Initial fixture generation for immediate viewing
  private seedInitialFixtures() {
    if (this.inMemoryFixtures.length === 0) {
      const teams = DEFAULT_TEAMS_DATA;
      // Pre-seed Matchday 1 fixtures
      const m1 = [
        {
          _id: 'fix-seed-01',
          id: 'fix-seed-01',
          leagueId: 'league-2026',
          seasonId: 'season-2026',
          round: 1,
          matchNumber: 1,
          homeTeamId: teams[0].id,
          awayTeamId: teams[1].id,
          homeTeamName: teams[0].name,
          awayTeamName: teams[1].name,
          homeTeamLogo: teams[0].logoUrl,
          awayTeamLogo: teams[1].logoUrl,
          matchDate: new Date('2026-11-28T20:00:00Z'),
          kickoffTime: '20:00',
          venue: `${teams[0].city} Stadium`,
          status: 'completed' as FixtureStatus,
          isBye: false,
          score: { home: 3, away: 1 },
          isConfirmed: true,
          confirmedAt: new Date('2026-11-28T22:00:00Z'),
          referee: 'Michael Oliver',
        },
        {
          _id: 'fix-seed-02',
          id: 'fix-seed-02',
          leagueId: 'league-2026',
          seasonId: 'season-2026',
          round: 1,
          matchNumber: 2,
          homeTeamId: teams[2].id,
          awayTeamId: teams[3].id,
          homeTeamName: teams[2].name,
          awayTeamName: teams[3].name,
          homeTeamLogo: teams[2].logoUrl,
          awayTeamLogo: teams[3].logoUrl,
          matchDate: new Date('2026-11-29T15:00:00Z'),
          kickoffTime: '15:00',
          venue: `${teams[2].city} Arena`,
          status: 'completed' as FixtureStatus,
          isBye: false,
          score: { home: 2, away: 2 },
          isConfirmed: true,
          confirmedAt: new Date('2026-11-29T17:00:00Z'),
          referee: 'Anthony Taylor',
        },
        {
          _id: 'fix-seed-03',
          id: 'fix-seed-03',
          leagueId: 'league-2026',
          seasonId: 'season-2026',
          round: 1,
          matchNumber: 3,
          homeTeamId: teams[4].id,
          awayTeamId: teams[5].id,
          homeTeamName: teams[4].name,
          awayTeamName: teams[5].name,
          homeTeamLogo: teams[4].logoUrl,
          awayTeamLogo: teams[5].logoUrl,
          matchDate: new Date('2026-11-29T17:30:00Z'),
          kickoffTime: '17:30',
          venue: `${teams[4].city} Park`,
          status: 'scheduled' as FixtureStatus,
          isBye: false,
          score: { home: 0, away: 0 },
          isConfirmed: false,
          referee: 'Paul Tierney',
        },
        {
          _id: 'fix-seed-04',
          id: 'fix-seed-04',
          leagueId: 'league-2026',
          seasonId: 'season-2026',
          round: 1,
          matchNumber: 4,
          homeTeamId: teams[6].id,
          awayTeamId: teams[7].id,
          homeTeamName: teams[6].name,
          awayTeamName: teams[7].name,
          homeTeamLogo: teams[6].logoUrl,
          awayTeamLogo: teams[7].logoUrl,
          matchDate: new Date('2026-11-30T20:00:00Z'),
          kickoffTime: '20:00',
          venue: `${teams[6].city} Grounds`,
          status: 'scheduled' as FixtureStatus,
          isBye: false,
          score: { home: 0, away: 0 },
          isConfirmed: false,
          referee: 'Chris Kavanagh',
        },
      ];

      this.inMemoryFixtures.push(...m1);

      // Seed match results for confirmed matches
      this.inMemoryResults.push({
        _id: 'res-seed-01',
        fixtureId: 'fix-seed-01',
        seasonId: 'season-2026',
        homeScore: 3,
        awayScore: 1,
        status: 'confirmed',
        confirmedAt: new Date('2026-11-28T22:00:00Z'),
      });
      this.inMemoryResults.push({
        _id: 'res-seed-02',
        fixtureId: 'fix-seed-02',
        seasonId: 'season-2026',
        homeScore: 2,
        awayScore: 2,
        status: 'confirmed',
        confirmedAt: new Date('2026-11-29T17:00:00Z'),
      });

      // Seed player statistics for match 1
      this.inMemoryPlayerStats.push(
        {
          _id: 'stat-01',
          fixtureId: 'fix-seed-01',
          seasonId: 'season-2026',
          playerId: 'squad-TSFC-01',
          playerName: 'Mateo Rossi',
          teamId: teams[0].id,
          teamName: teams[0].name,
          goals: 2,
          assists: 1,
          appearances: 1,
          yellowCards: 0,
          redCards: 0,
        },
        {
          _id: 'stat-02',
          fixtureId: 'fix-seed-01',
          seasonId: 'season-2026',
          playerId: 'squad-TSFC-02',
          playerName: 'Julian Draxler',
          teamId: teams[0].id,
          teamName: teams[0].name,
          goals: 1,
          assists: 1,
          appearances: 1,
          yellowCards: 1,
          redCards: 0,
        },
        {
          _id: 'stat-03',
          fixtureId: 'fix-seed-01',
          seasonId: 'season-2026',
          playerId: 'squad-APEX-01',
          playerName: 'APEX Captain Alex',
          teamId: teams[1].id,
          teamName: teams[1].name,
          goals: 1,
          assists: 0,
          appearances: 1,
          yellowCards: 0,
          redCards: 0,
        }
      );
    }
  }

  // Seed MongoDB collections on startup when connected
  public async ensureSeeded(): Promise<void> {
    const dbStatus = getDbStatus();
    if (!dbStatus.isReady) return;

    try {
      let defaultLeague = await League.findOne({ name: DEFAULT_LEAGUE.name });
      if (!defaultLeague) {
        const leagueCount = await League.countDocuments();
        if (leagueCount === 0) {
          defaultLeague = await League.create({
            name: DEFAULT_LEAGUE.name,
            logoUrl: DEFAULT_LEAGUE.logoUrl,
            description: DEFAULT_LEAGUE.description,
            status: DEFAULT_LEAGUE.status,
          });
          logger.info('🏆 Seeded Premier Football League into MongoDB');
        }
      }

      let defaultSeason = await Season.findOne({ name: DEFAULT_SEASON.name });
      const teams = await auctionRepository.getTeams();
      const teamIds = teams.map((t) => String(t._id || t.id));

      if (!defaultSeason && defaultLeague) {
        const seasonCount = await Season.countDocuments();
        if (seasonCount === 0) {
          defaultSeason = await Season.create({
            leagueId: String(defaultLeague._id),
            name: DEFAULT_SEASON.name,
            year: DEFAULT_SEASON.year,
            participatingTeamIds: teamIds,
            format: DEFAULT_SEASON.format,
            pointsRules: DEFAULT_SEASON.pointsRules,
            status: DEFAULT_SEASON.status,
            isFixturesFinalized: true,
          });
          logger.info('📅 Seeded Season 2026-27 into MongoDB');
        }
      }

      if (defaultLeague && defaultSeason && teams.length >= 8) {
        const fixCount = await Fixture.countDocuments({ seasonId: String(defaultSeason._id) });
        if (fixCount === 0) {
          const tIds = teams.map((t) => String(t._id || t.id));
          const seedFixtures = [
            {
              leagueId: String(defaultLeague._id),
              seasonId: String(defaultSeason._id),
              round: 1,
              matchNumber: 1,
              homeTeamId: tIds[0],
              awayTeamId: tIds[1],
              homeTeamName: teams[0].name,
              awayTeamName: teams[1].name,
              homeTeamLogo: teams[0].logoUrl,
              awayTeamLogo: teams[1].logoUrl,
              matchDate: new Date('2026-11-28T20:00:00Z'),
              kickoffTime: '20:00',
              venue: `${teams[0].city || 'Manchester'} Stadium`,
              status: 'completed' as FixtureStatus,
              isBye: false,
              score: { home: 3, away: 1 },
              isConfirmed: true,
              confirmedAt: new Date('2026-11-28T22:00:00Z'),
              referee: 'Michael Oliver',
            },
            {
              leagueId: String(defaultLeague._id),
              seasonId: String(defaultSeason._id),
              round: 1,
              matchNumber: 2,
              homeTeamId: tIds[2],
              awayTeamId: tIds[3],
              homeTeamName: teams[2].name,
              awayTeamName: teams[3].name,
              homeTeamLogo: teams[2].logoUrl,
              awayTeamLogo: teams[3].logoUrl,
              matchDate: new Date('2026-11-29T15:00:00Z'),
              kickoffTime: '15:00',
              venue: `${teams[2].city || 'Birmingham'} Arena`,
              status: 'completed' as FixtureStatus,
              isBye: false,
              score: { home: 2, away: 2 },
              isConfirmed: true,
              confirmedAt: new Date('2026-11-29T17:00:00Z'),
              referee: 'Anthony Taylor',
            },
            {
              leagueId: String(defaultLeague._id),
              seasonId: String(defaultSeason._id),
              round: 1,
              matchNumber: 3,
              homeTeamId: tIds[4],
              awayTeamId: tIds[5],
              homeTeamName: teams[4].name,
              awayTeamName: teams[5].name,
              homeTeamLogo: teams[4].logoUrl,
              awayTeamLogo: teams[5].logoUrl,
              matchDate: new Date('2026-11-29T17:30:00Z'),
              kickoffTime: '17:30',
              venue: `${teams[4].city || 'Dublin'} Park`,
              status: 'scheduled' as FixtureStatus,
              isBye: false,
              score: { home: 0, away: 0 },
              isConfirmed: false,
              referee: 'Paul Tierney',
            },
            {
              leagueId: String(defaultLeague._id),
              seasonId: String(defaultSeason._id),
              round: 1,
              matchNumber: 4,
              homeTeamId: tIds[6],
              awayTeamId: tIds[7],
              homeTeamName: teams[6].name,
              awayTeamName: teams[7].name,
              homeTeamLogo: teams[6].logoUrl,
              awayTeamLogo: teams[7].logoUrl,
              matchDate: new Date('2026-11-30T20:00:00Z'),
              kickoffTime: '20:00',
              venue: `${teams[6].city || 'Newcastle'} Grounds`,
              status: 'scheduled' as FixtureStatus,
              isBye: false,
              score: { home: 0, away: 0 },
              isConfirmed: false,
              referee: 'Chris Kavanagh',
            },
          ];

          const createdFixes = await Fixture.insertMany(seedFixtures);
          if (createdFixes[0]) {
            await MatchResult.create({
              fixtureId: String(createdFixes[0]._id),
              seasonId: String(defaultSeason._id),
              homeScore: 3,
              awayScore: 1,
              status: 'confirmed',
              confirmedAt: new Date('2026-11-28T22:00:00Z'),
            });
            await PlayerMatchStatistics.insertMany([
              {
                fixtureId: String(createdFixes[0]._id),
                seasonId: String(defaultSeason._id),
                playerId: 'squad-TSFC-01',
                playerName: 'Mateo Rossi',
                teamId: tIds[0],
                teamName: teams[0].name,
                goals: 2,
                assists: 1,
                appearances: 1,
                yellowCards: 0,
                redCards: 0,
              },
              {
                fixtureId: String(createdFixes[0]._id),
                seasonId: String(defaultSeason._id),
                playerId: 'squad-TSFC-02',
                playerName: 'Julian Draxler',
                teamId: tIds[0],
                teamName: teams[0].name,
                goals: 1,
                assists: 1,
                appearances: 1,
                yellowCards: 1,
                redCards: 0,
              },
              {
                fixtureId: String(createdFixes[0]._id),
                seasonId: String(defaultSeason._id),
                playerId: 'squad-APEX-01',
                playerName: 'APEX Captain Alex',
                teamId: tIds[1],
                teamName: teams[1].name,
                goals: 1,
                assists: 0,
                appearances: 1,
                yellowCards: 0,
                redCards: 0,
              },
            ]);
          }
          if (createdFixes[1]) {
            await MatchResult.create({
              fixtureId: String(createdFixes[1]._id),
              seasonId: String(defaultSeason._id),
              homeScore: 2,
              awayScore: 2,
              status: 'confirmed',
              confirmedAt: new Date('2026-11-29T17:00:00Z'),
            });
          }
          logger.info('⚽ Seeded Matchday 1 fixtures & player stats into MongoDB');
        }
      }
    } catch (err) {
      logger.warn('League ensureSeeded deferred:', err);
    }
  }

  // ================= 1. LEAGUES =================
  public async getLeagues(): Promise<any[]> {
    const dbStatus = getDbStatus();
    if (dbStatus.isReady) {
      try {
        const leagues = await League.find().sort({ createdAt: -1 });
        if (leagues.length > 0) {
          return leagues.map((l) => (l.toObject ? l.toObject() : l));
        }
      } catch (err) {
        logger.warn('getLeagues fallback to memory:', err);
      }
    }
    return this.inMemoryLeagues;
  }

  public async getLeagueById(leagueId: string): Promise<any> {
    const dbStatus = getDbStatus();
    if (dbStatus.isReady) {
      try {
        if (mongoose.Types.ObjectId.isValid(leagueId)) {
          const l = await League.findById(leagueId);
          if (l) return l.toObject ? l.toObject() : l;
        }
        const searchName = leagueId === 'league-2026' ? DEFAULT_LEAGUE.name : leagueId;
        const byName = await League.findOne({ name: searchName });
        if (byName) return byName.toObject ? byName.toObject() : byName;
      } catch (err) {
        logger.warn('getLeagueById fallback to memory:', err);
      }
    }
    return (
      this.inMemoryLeagues.find(
        (l) => l._id === leagueId || l.id === leagueId || l.name === leagueId
      ) || null
    );
  }

  public async createLeague(data: any): Promise<any> {
    const dbStatus = getDbStatus();
    if (dbStatus.isReady) {
      try {
        const { _id, id, ...cleanData } = data;
        const league = await League.create(cleanData);
        return league.toObject ? league.toObject() : league;
      } catch (err) {
        logger.warn('createLeague fallback to memory:', err);
      }
    }

    const genId = `league-${Date.now()}`;
    const newLeague = {
      _id: genId,
      id: genId,
      ...data,
      status: data.status || 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.inMemoryLeagues.unshift(newLeague);
    return newLeague;
  }

  public async updateLeague(leagueId: string, updateData: any): Promise<any> {
    const dbStatus = getDbStatus();
    if (dbStatus.isReady) {
      try {
        const { _id, id, ...cleanUpdate } = updateData;
        if (mongoose.Types.ObjectId.isValid(leagueId)) {
          const updated = await League.findByIdAndUpdate(leagueId, cleanUpdate, {
            new: true,
          });
          if (updated) return updated.toObject ? updated.toObject() : updated;
        } else if (leagueId === 'league-2026') {
          const updated = await League.findOneAndUpdate(
            { name: DEFAULT_LEAGUE.name },
            cleanUpdate,
            { new: true }
          );
          if (updated) return updated.toObject ? updated.toObject() : updated;
        }
      } catch (err) {
        logger.warn('updateLeague fallback to memory:', err);
      }
    }

    const idx = this.inMemoryLeagues.findIndex(
      (l) => l._id === leagueId || l.id === leagueId
    );
    if (idx !== -1) {
      this.inMemoryLeagues[idx] = {
        ...this.inMemoryLeagues[idx],
        ...updateData,
        updatedAt: new Date(),
      };
      return this.inMemoryLeagues[idx];
    }
    return null;
  }

  // ================= 2. SEASONS =================
  public async getSeasons(leagueId?: string): Promise<any[]> {
    const dbStatus = getDbStatus();
    if (dbStatus.isReady) {
      try {
        const query: any = {};
        if (leagueId) query.leagueId = leagueId;
        const seasons = await Season.find(query).sort({ year: -1, createdAt: -1 });
        if (seasons.length > 0) {
          return seasons.map((s) => (s.toObject ? s.toObject() : s));
        }
      } catch (err) {
        logger.warn('getSeasons fallback to memory:', err);
      }
    }
    if (leagueId) {
      return this.inMemorySeasons.filter((s) => s.leagueId === leagueId);
    }
    return this.inMemorySeasons;
  }

  public async getSeasonById(seasonId: string): Promise<any> {
    const dbStatus = getDbStatus();
    if (dbStatus.isReady) {
      try {
        if (mongoose.Types.ObjectId.isValid(seasonId)) {
          const s = await Season.findById(seasonId);
          if (s) return s.toObject ? s.toObject() : s;
        }
        const searchKey = seasonId === 'season-2026' ? DEFAULT_SEASON.name : seasonId;
        const byYear = await Season.findOne({
          $or: [{ year: searchKey }, { name: searchKey }],
        });
        if (byYear) return byYear.toObject ? byYear.toObject() : byYear;
      } catch (err) {
        logger.warn('getSeasonById fallback to memory:', err);
      }
    }
    return (
      this.inMemorySeasons.find(
        (s) =>
          s._id === seasonId ||
          s.id === seasonId ||
          s.year === seasonId ||
          s.name === seasonId
      ) || null
    );
  }

  public async createSeason(data: any): Promise<any> {
    const dbStatus = getDbStatus();
    if (dbStatus.isReady) {
      try {
        const { _id, id, ...cleanData } = data;
        const season = await Season.create(cleanData);
        return season.toObject ? season.toObject() : season;
      } catch (err) {
        logger.warn('createSeason fallback to memory:', err);
      }
    }

    const genId = `season-${Date.now()}`;
    const newSeason = {
      _id: genId,
      id: genId,
      ...data,
      pointsRules: data.pointsRules || { win: 3, draw: 1, loss: 0 },
      format: data.format || 'single-round-robin',
      status: data.status || 'upcoming',
      isFixturesFinalized: false,
      participatingTeamIds: data.participatingTeamIds || [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.inMemorySeasons.unshift(newSeason);
    return newSeason;
  }

  public async updateSeason(seasonId: string, updateData: any): Promise<any> {
    const { _id, id, force, ...cleanUpdate } = updateData;
    const dbStatus = getDbStatus();
    if (dbStatus.isReady) {
      try {
        if (mongoose.Types.ObjectId.isValid(seasonId)) {
          const updated = await Season.findByIdAndUpdate(seasonId, cleanUpdate, {
            new: true,
          });
          if (updated) return updated.toObject ? updated.toObject() : updated;
        } else if (seasonId === 'season-2026') {
          const updated = await Season.findOneAndUpdate(
            { name: DEFAULT_SEASON.name },
            cleanUpdate,
            { new: true }
          );
          if (updated) return updated.toObject ? updated.toObject() : updated;
        }
      } catch (err) {
        logger.warn('updateSeason fallback to memory:', err);
      }
    }

    const idx = this.inMemorySeasons.findIndex(
      (s) => s._id === seasonId || s.id === seasonId
    );
    if (idx !== -1) {
      this.inMemorySeasons[idx] = {
        ...this.inMemorySeasons[idx],
        ...cleanUpdate,
        updatedAt: new Date(),
      };
      return this.inMemorySeasons[idx];
    }
    return null;
  }

  // ================= 3. FIXTURE ROUND-ROBIN GENERATOR =================
  public async generateRoundRobinFixtures(
    seasonId: string,
    format: LeagueFormat = 'single-round-robin'
  ): Promise<any[]> {
    const season = await this.getSeasonById(seasonId);
    if (!season) {
      throw new Error(`Season with ID ${seasonId} not found.`);
    }

    const teamIds: string[] = season.participatingTeamIds || [];
    if (teamIds.length < 2) {
      throw new Error('At least 2 teams are required to generate round-robin fixtures.');
    }

    // Resolve team objects
    const allTeams = await auctionRepository.getTeams();
    const teamMap = new Map<string, any>();
    allTeams.forEach((t) => teamMap.set(String(t._id || t.id), t));

    // Valid team pool
    const teamsList: (string | 'BYE')[] = [...teamIds];

    // Odd number of teams: Introduce a dummy BYE team so Berger table can pair perfectly
    const hasBye = teamsList.length % 2 !== 0;
    if (hasBye) {
      teamsList.push('BYE');
    }

    const n = teamsList.length;
    const roundsCount = n - 1;
    const matchesPerRound = n / 2;

    const generatedFixtures: any[] = [];
    let matchCounter = 1;

    // Start scheduling from next Saturday 15:00
    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() + ((6 - baseDate.getDay() + 7) % 7 || 7));
    baseDate.setHours(15, 0, 0, 0);

    // Standard Berger / Polygon Rotation Algorithm
    const rotationPool = [...teamsList];

    for (let round = 1; round <= roundsCount; round++) {
      const roundDate = new Date(baseDate.getTime() + (round - 1) * 7 * 86400000);

      for (let i = 0; i < matchesPerRound; i++) {
        const teamA = rotationPool[i];
        const teamB = rotationPool[n - 1 - i];

        if (teamA === 'BYE' || teamB === 'BYE') {
          // One of the teams gets a BYE this round
          const activeTeamId = teamA === 'BYE' ? teamB : teamA;
          const activeTeam = teamMap.get(activeTeamId);

          generatedFixtures.push({
            _id: `fix-bye-${seasonId}-r${round}-${activeTeamId}`,
            id: `fix-bye-${seasonId}-r${round}-${activeTeamId}`,
            leagueId: season.leagueId,
            seasonId: String(season._id || season.id),
            round,
            matchNumber: matchCounter++,
            homeTeamId: activeTeamId,
            awayTeamId: 'BYE',
            homeTeamName: activeTeam?.name || 'Franchise Team',
            awayTeamName: 'BYE ROUND',
            homeTeamLogo: activeTeam?.logoUrl || '⚽',
            awayTeamLogo: '🛌',
            venue: 'NO MATCH (BYE)',
            matchDate: roundDate,
            kickoffTime: '—',
            status: 'completed' as FixtureStatus,
            isBye: true,
            score: { home: 0, away: 0 },
            isConfirmed: true,
            referee: '—',
          });
          continue;
        }

        // Prevent team from playing itself
        if (teamA === teamB) continue;

        // Alternate home/away based on round + match index to balance travel
        const isHomeA = (round + i) % 2 === 0;
        const homeId = isHomeA ? teamA : teamB;
        const awayId = isHomeA ? teamB : teamA;

        const homeTeam = teamMap.get(homeId);
        const awayTeam = teamMap.get(awayId);

        // Kickoff times: 15:00, 17:30, 20:00
        const kickoffs = ['15:00', '17:30', '20:00', '12:30'];
        const kickoff = kickoffs[i % kickoffs.length];

        generatedFixtures.push({
          _id: `fix-${seasonId}-r${round}-m${matchCounter}`,
          id: `fix-${seasonId}-r${round}-m${matchCounter}`,
          leagueId: season.leagueId,
          seasonId: String(season._id || season.id),
          round,
          matchNumber: matchCounter++,
          homeTeamId: homeId,
          awayTeamId: awayId,
          homeTeamName: homeTeam?.name || 'Home Franchise',
          awayTeamName: awayTeam?.name || 'Away Franchise',
          homeTeamLogo: homeTeam?.logoUrl || '⚽',
          awayTeamLogo: awayTeam?.logoUrl || '⚽',
          venue: `${homeTeam?.city || homeTeam?.name || 'Stadium'} Arena`,
          matchDate: roundDate,
          kickoffTime: kickoff,
          status: 'scheduled' as FixtureStatus,
          isBye: false,
          score: { home: 0, away: 0 },
          isConfirmed: false,
          referee: 'Official Match Referee',
        });
      }

      // Rotate pool: keep index 0 fixed, rotate others
      const fixed = rotationPool[0];
      const last = rotationPool.pop()!;
      rotationPool.splice(1, 0, last);
    }

    // Double Round-Robin: Duplicate rounds with home & away reversed
    if (format === 'double-round-robin') {
      const singleRounds = [...generatedFixtures];
      const secondHalfOffset = roundsCount;

      singleRounds.forEach((fix) => {
        if (fix.isBye) {
          generatedFixtures.push({
            ...fix,
            _id: `fix-bye-${seasonId}-r${fix.round + secondHalfOffset}-${fix.homeTeamId}`,
            id: `fix-bye-${seasonId}-r${fix.round + secondHalfOffset}-${fix.homeTeamId}`,
            round: fix.round + secondHalfOffset,
            matchNumber: matchCounter++,
            matchDate: new Date(fix.matchDate.getTime() + secondHalfOffset * 7 * 86400000),
          });
        } else {
          // Reverse home & away
          const homeTeam = teamMap.get(fix.awayTeamId);
          const awayTeam = teamMap.get(fix.homeTeamId);

          generatedFixtures.push({
            _id: `fix-${seasonId}-r${fix.round + secondHalfOffset}-m${matchCounter}`,
            id: `fix-${seasonId}-r${fix.round + secondHalfOffset}-m${matchCounter}`,
            leagueId: season.leagueId,
            seasonId: String(season._id || season.id),
            round: fix.round + secondHalfOffset,
            matchNumber: matchCounter++,
            homeTeamId: fix.awayTeamId,
            awayTeamId: fix.homeTeamId,
            homeTeamName: homeTeam?.name || 'Home Franchise',
            awayTeamName: awayTeam?.name || 'Away Franchise',
            homeTeamLogo: homeTeam?.logoUrl || '⚽',
            awayTeamLogo: awayTeam?.logoUrl || '⚽',
            venue: `${homeTeam?.city || homeTeam?.name || 'Stadium'} Arena`,
            matchDate: new Date(fix.matchDate.getTime() + secondHalfOffset * 7 * 86400000),
            kickoffTime: fix.kickoffTime,
            status: 'scheduled' as FixtureStatus,
            isBye: false,
            score: { home: 0, away: 0 },
            isConfirmed: false,
            referee: 'Official Match Referee',
          });
        }
      });
    }

    // Save to database / memory
    const targetSeasonId = String(season._id || season.id);
    const dbStatus = getDbStatus();
    if (dbStatus.isReady) {
      try {
        await Fixture.deleteMany({ seasonId: targetSeasonId });
        const mongoPayload = generatedFixtures.map(({ _id, id, ...rest }) => rest);
        const insertedDocs = await Fixture.insertMany(mongoPayload);
        if (mongoose.Types.ObjectId.isValid(targetSeasonId)) {
          await Season.findByIdAndUpdate(targetSeasonId, {
            isFixturesFinalized: true,
            format,
          });
        }
        const docs = insertedDocs.map((d) => (d.toObject ? d.toObject() : d));
        logger.info(
          `📅 Generated ${docs.length} fixtures for Season ${season.name} (${format})`
        );
        return docs;
      } catch (err) {
        logger.warn('Failed to persist fixtures in Mongo, using memory:', err);
      }
    }

    // Remove old memory fixtures for this season & store new
    this.inMemoryFixtures = this.inMemoryFixtures.filter(
      (f) => f.seasonId !== targetSeasonId
    );
    this.inMemoryFixtures.push(...generatedFixtures);

    // Update season in memory
    const sIdx = this.inMemorySeasons.findIndex(
      (s) => s._id === targetSeasonId || s.id === targetSeasonId
    );
    if (sIdx !== -1) {
      this.inMemorySeasons[sIdx].isFixturesFinalized = true;
      this.inMemorySeasons[sIdx].format = format;
    }

    logger.info(
      `📅 Generated ${generatedFixtures.length} fixtures for Season ${season.name} (${format})`
    );
    return generatedFixtures;
  }

  private async resolveMongoSeasonId(seasonId?: string): Promise<string | undefined> {
    if (!seasonId) return undefined;
    if (seasonId === 'season-2026') {
      const def = await Season.findOne({ name: DEFAULT_SEASON.name });
      if (def) return String(def._id);
    }
    return seasonId;
  }

  // ================= 4. FIXTURES MANAGEMENT =================
  public async getFixtures(filter: {
    seasonId?: string;
    leagueId?: string;
    round?: any;
    status?: string;
    teamId?: string;
  }): Promise<any[]> {
    const dbStatus = getDbStatus();
    if (dbStatus.isReady) {
      try {
        const query: any = {};
        if (filter.seasonId) {
          query.seasonId = await this.resolveMongoSeasonId(filter.seasonId);
        }
        if (filter.leagueId) {
          if (filter.leagueId === 'league-2026') {
            const defL = await League.findOne({ name: DEFAULT_LEAGUE.name });
            query.leagueId = defL ? String(defL._id) : filter.leagueId;
          } else {
            query.leagueId = filter.leagueId;
          }
        }
        if (filter.round !== undefined) query.round = filter.round;
        if (filter.status) query.status = filter.status;
        if (filter.teamId) {
          query.$or = [{ homeTeamId: filter.teamId }, { awayTeamId: filter.teamId }];
        }

        const fixtures = await Fixture.find(query).sort({ matchNumber: 1, matchDate: 1 });
        if (fixtures.length > 0) {
          return fixtures.map((f) => (f.toObject ? f.toObject() : f));
        }
      } catch (err) {
        logger.warn('getFixtures fallback to memory:', err);
      }
    }

    return this.inMemoryFixtures.filter((f) => {
      if (filter.seasonId && f.seasonId !== filter.seasonId) return false;
      if (filter.leagueId && f.leagueId !== filter.leagueId) return false;
      if (filter.round !== undefined && String(f.round) !== String(filter.round)) return false;
      if (filter.status && f.status !== filter.status) return false;
      if (
        filter.teamId &&
        f.homeTeamId !== filter.teamId &&
        f.awayTeamId !== filter.teamId
      ) {
        return false;
      }
      return true;
    });
  }

  public async getFixtureById(fixtureId: string): Promise<any> {
    const dbStatus = getDbStatus();
    if (dbStatus.isReady) {
      try {
        if (mongoose.Types.ObjectId.isValid(fixtureId)) {
          const f = await Fixture.findById(fixtureId);
          if (f) return f.toObject ? f.toObject() : f;
        }
      } catch (err) {
        logger.warn('getFixtureById fallback to memory:', err);
      }
    }
    return (
      this.inMemoryFixtures.find((f) => f._id === fixtureId || f.id === fixtureId) || null
    );
  }

  public async createManualFixture(data: any): Promise<any> {
    // Validation: prevent team playing against itself
    if (data.homeTeamId === data.awayTeamId) {
      throw new Error('A team cannot play against itself.');
    }

    // Validation: prevent duplicate fixture in same round
    const existingInRound = await this.getFixtures({
      seasonId: data.seasonId,
      round: data.round,
    });
    const duplicate = existingInRound.find(
      (f) =>
        (f.homeTeamId === data.homeTeamId && f.awayTeamId === data.awayTeamId) ||
        (f.homeTeamId === data.awayTeamId && f.awayTeamId === data.homeTeamId)
    );
    if (duplicate) {
      throw new Error(
        `Duplicate fixture: Teams are already scheduled to play each other in Round ${data.round}.`
      );
    }

    // Resolve team names & logos
    const allTeams = await auctionRepository.getTeams();
    const homeTeam = allTeams.find((t) => String(t._id || t.id) === String(data.homeTeamId));
    const awayTeam = allTeams.find((t) => String(t._id || t.id) === String(data.awayTeamId));

    const totalFixtures = await this.getFixtures({ seasonId: data.seasonId });
    const matchNumber = data.matchNumber || totalFixtures.length + 1;

    const genId = `fix-${Date.now()}`;
    const fixtureRecord = {
      _id: genId,
      id: genId,
      leagueId: data.leagueId || 'league-2026',
      seasonId: data.seasonId || 'season-2026',
      round: data.round || 1,
      matchNumber,
      homeTeamId: data.homeTeamId,
      awayTeamId: data.awayTeamId,
      homeTeamName: homeTeam?.name || 'Home Team',
      awayTeamName: awayTeam?.name || 'Away Team',
      homeTeamLogo: homeTeam?.logoUrl || '⚽',
      awayTeamLogo: awayTeam?.logoUrl || '⚽',
      venue: data.venue || `${homeTeam?.city || 'Home'} Stadium`,
      matchDate: data.matchDate ? new Date(data.matchDate) : new Date(),
      kickoffTime: data.kickoffTime || '19:00',
      status: (data.status as FixtureStatus) || 'scheduled',
      isBye: false,
      score: { home: 0, away: 0 },
      isConfirmed: false,
      referee: data.referee || 'Official Referee',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const dbStatus = getDbStatus();
    if (dbStatus.isReady) {
      try {
        const { _id, id, ...mongoData } = fixtureRecord;
        const doc = await Fixture.create(mongoData);
        return doc.toObject ? doc.toObject() : doc;
      } catch (err) {
        logger.warn('createManualFixture fallback to memory:', err);
      }
    }

    this.inMemoryFixtures.push(fixtureRecord);
    return fixtureRecord;
  }

  public async updateFixture(fixtureId: string, updateData: any): Promise<any> {
    const dbStatus = getDbStatus();
    if (dbStatus.isReady) {
      try {
        if (mongoose.Types.ObjectId.isValid(fixtureId)) {
          const { _id, id, ...cleanUpdate } = updateData;
          const updated = await Fixture.findByIdAndUpdate(fixtureId, cleanUpdate, {
            new: true,
          });
          if (updated) return updated.toObject ? updated.toObject() : updated;
        }
      } catch (err) {
        logger.warn('updateFixture fallback to memory:', err);
      }
    }

    const idx = this.inMemoryFixtures.findIndex(
      (f) => f._id === fixtureId || f.id === fixtureId
    );
    if (idx !== -1) {
      this.inMemoryFixtures[idx] = {
        ...this.inMemoryFixtures[idx],
        ...updateData,
        updatedAt: new Date(),
      };
      return this.inMemoryFixtures[idx];
    }
    return null;
  }

  // ================= 5. MATCH RESULTS & RECALCULATION =================
  public async saveMatchResult(
    fixtureId: string,
    data: { homeScore: number; awayScore: number; status?: 'draft' | 'confirmed'; notes?: string }
  ): Promise<any> {
    const fixture = await this.getFixtureById(fixtureId);
    if (!fixture) {
      throw new Error(`Fixture ${fixtureId} not found.`);
    }

    const homeScore = Math.max(0, Number(data.homeScore) || 0);
    const awayScore = Math.max(0, Number(data.awayScore) || 0);
    const status = data.status || 'draft';

    const resultData = {
      fixtureId: String(fixture._id || fixture.id),
      seasonId: String(fixture.seasonId || 'season-2026'),
      homeScore,
      awayScore,
      status,
      notes: data.notes || null,
      updatedAt: new Date(),
    };

    // Update in MongoDB
    const dbStatus = getDbStatus();
    if (dbStatus.isReady) {
      try {
        await MatchResult.findOneAndUpdate(
          { fixtureId: String(fixture._id || fixture.id) },
          resultData,
          { upsert: true, new: true }
        );
      } catch (err) {
        logger.warn('saveMatchResult fallback to memory:', err);
      }
    }

    // Update memory
    const existingIdx = this.inMemoryResults.findIndex(
      (r) => r.fixtureId === String(fixture._id || fixture.id)
    );
    if (existingIdx !== -1) {
      this.inMemoryResults[existingIdx] = {
        ...this.inMemoryResults[existingIdx],
        ...resultData,
      };
    } else {
      this.inMemoryResults.push({
        _id: `res-${Date.now()}`,
        ...resultData,
        createdAt: new Date(),
      });
    }

    // Also update scores on fixture
    await this.updateFixture(fixtureId, {
      score: { home: homeScore, away: awayScore },
    });

    return resultData;
  }

  public async confirmMatchResult(
    fixtureId: string,
    confirmedBy: string = 'Admin Commissioner',
    updatedScores?: { homeScore: number; awayScore: number }
  ): Promise<{ fixture: any; standings: StandingsRow[] }> {
    const fixture = await this.getFixtureById(fixtureId);
    if (!fixture) {
      throw new Error(`Fixture ${fixtureId} not found.`);
    }

    if (fixture.isBye) {
      throw new Error('Cannot confirm result for a BYE fixture.');
    }

    let homeScore = fixture.score?.home ?? 0;
    let awayScore = fixture.score?.away ?? 0;

    if (updatedScores) {
      homeScore = Math.max(0, Number(updatedScores.homeScore) || 0);
      awayScore = Math.max(0, Number(updatedScores.awayScore) || 0);
    }

    // 1. Mark Result as Confirmed
    await this.saveMatchResult(fixtureId, {
      homeScore,
      awayScore,
      status: 'confirmed',
    });

    // 2. Mark Fixture as Completed and Confirmed
    const confirmedFixture = await this.updateFixture(fixtureId, {
      status: 'completed',
      isConfirmed: true,
      confirmedAt: new Date(),
      score: { home: homeScore, away: awayScore },
    });

    // 3. Recalculate Standings from all confirmed results
    const seasonId = String(fixture.seasonId || 'season-2026');
    const standings = await this.calculateStandings(seasonId);

    logger.info(
      `🏆 Confirmed Result: ${fixture.homeTeamName} ${homeScore} - ${awayScore} ${fixture.awayTeamName}. Standings updated.`
    );

    return { fixture: confirmedFixture, standings };
  }

  // ================= 6. AUTOMATIC STANDINGS CALCULATION =================
  public async calculateStandings(seasonId: string): Promise<StandingsRow[]> {
    const season = await this.getSeasonById(seasonId);
    const pointsRules = season?.pointsRules || { win: 3, draw: 1, loss: 0 };

    // Get all tournament teams
    const allTeams = await auctionRepository.getTeams();
    const participatingIds: string[] =
      season?.participatingTeamIds && season.participatingTeamIds.length > 0
        ? season.participatingTeamIds.map(String)
        : allTeams.map((t) => String(t._id || t.id));

    // Map of team stats initialized
    const statsMap = new Map<string, StandingsRow>();

    participatingIds.forEach((id) => {
      const team = allTeams.find((t) => String(t._id || t.id) === id);
      statsMap.set(id, {
        position: 0,
        teamId: id,
        teamName: team?.name || `Team ${id}`,
        teamShortCode: team?.shortCode || 'TM',
        teamLogoUrl: team?.logoUrl,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0,
        form: [],
      });
    });

    // Query all confirmed fixtures for this season (excludes scheduled, postponed, cancelled, draft)
    const confirmedFixtures = await this.getFixtures({
      seasonId,
      status: 'completed',
    });

    const officialMatches = confirmedFixtures.filter(
      (f) => f.isConfirmed && !f.isBye && f.score
    );

    // Sort by match date ascending so form history reflects actual timeline
    officialMatches.sort(
      (a, b) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime()
    );

    // Compute stats
    officialMatches.forEach((match) => {
      const homeId = String(match.homeTeamId);
      const awayId = String(match.awayTeamId);
      const hScore = Number(match.score?.home) || 0;
      const aScore = Number(match.score?.away) || 0;

      const homeStats = statsMap.get(homeId);
      const awayStats = statsMap.get(awayId);

      if (homeStats) {
        homeStats.played += 1;
        homeStats.goalsFor += hScore;
        homeStats.goalsAgainst += aScore;
        homeStats.goalDifference = homeStats.goalsFor - homeStats.goalsAgainst;

        if (hScore > aScore) {
          homeStats.won += 1;
          homeStats.points += pointsRules.win;
          homeStats.form.push('W');
        } else if (hScore === aScore) {
          homeStats.drawn += 1;
          homeStats.points += pointsRules.draw;
          homeStats.form.push('D');
        } else {
          homeStats.lost += 1;
          homeStats.points += pointsRules.loss;
          homeStats.form.push('L');
        }
      }

      if (awayStats) {
        awayStats.played += 1;
        awayStats.goalsFor += aScore;
        awayStats.goalsAgainst += hScore;
        awayStats.goalDifference = awayStats.goalsFor - awayStats.goalsAgainst;

        if (aScore > hScore) {
          awayStats.won += 1;
          awayStats.points += pointsRules.win;
          awayStats.form.push('W');
        } else if (aScore === hScore) {
          awayStats.drawn += 1;
          awayStats.points += pointsRules.draw;
          awayStats.form.push('D');
        } else {
          awayStats.lost += 1;
          awayStats.points += pointsRules.loss;
          awayStats.form.push('L');
        }
      }
    });

    // Convert to array and keep last 5 form matches
    const standingsList: StandingsRow[] = Array.from(statsMap.values()).map((row) => ({
      ...row,
      form: row.form.slice(-5),
    }));

    // Multi-criteria ranking order:
    // 1. Total points (descending)
    // 2. Goal difference (descending)
    // 3. Goals scored (descending)
    // 4. Alphabetical by name
    standingsList.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
      if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
      return a.teamName.localeCompare(b.teamName);
    });

    // Assign final position ranks 1..N
    standingsList.forEach((row, idx) => {
      row.position = idx + 1;
    });

    return standingsList;
  }

  // ================= 7. PLAYER MATCH STATISTICS =================
  public async recordPlayerStats(
    fixtureId: string,
    statsList: any[]
  ): Promise<any[]> {
    const fixture = await this.getFixtureById(fixtureId);
    if (!fixture) {
      throw new Error(`Fixture ${fixtureId} not found.`);
    }

    const seasonId = String(fixture.seasonId || 'season-2026');

    const formattedList = statsList.map((stat) => ({
      _id: `stat-${fixtureId}-${stat.playerId}`,
      fixtureId,
      seasonId,
      playerId: String(stat.playerId),
      playerName: stat.playerName,
      playerPhotoUrl: stat.playerPhotoUrl || null,
      teamId: String(stat.teamId),
      teamName: stat.teamName,
      goals: Number(stat.goals) || 0,
      assists: Number(stat.assists) || 0,
      appearances: stat.appearances !== undefined ? Number(stat.appearances) : 1,
      yellowCards: Number(stat.yellowCards) || 0,
      redCards: Number(stat.redCards) || 0,
      minutesPlayed: Number(stat.minutesPlayed) || 90,
      updatedAt: new Date(),
    }));

    const dbStatus = getDbStatus();
    if (dbStatus.isReady) {
      try {
        for (const item of formattedList) {
          const { _id, ...cleanStat } = item;
          await PlayerMatchStatistics.findOneAndUpdate(
            { fixtureId, playerId: item.playerId },
            cleanStat,
            { upsert: true, new: true }
          );
        }
      } catch (err) {
        logger.warn('recordPlayerStats fallback to memory:', err);
      }
    }

    // Memory update
    formattedList.forEach((newItem) => {
      const idx = this.inMemoryPlayerStats.findIndex(
        (s) => s.fixtureId === fixtureId && s.playerId === newItem.playerId
      );
      if (idx !== -1) {
        this.inMemoryPlayerStats[idx] = { ...this.inMemoryPlayerStats[idx], ...newItem };
      } else {
        this.inMemoryPlayerStats.push(newItem);
      }
    });

    return formattedList;
  }

  public async getPlayerStatsForFixture(fixtureId: string): Promise<any[]> {
    const dbStatus = getDbStatus();
    if (dbStatus.isReady) {
      try {
        const stats = await PlayerMatchStatistics.find({ fixtureId });
        if (stats.length > 0) return stats.map((s) => (s.toObject ? s.toObject() : s));
      } catch (err) {
        logger.warn('getPlayerStatsForFixture fallback to memory:', err);
      }
    }
    return this.inMemoryPlayerStats.filter((s) => s.fixtureId === fixtureId);
  }

  // Leaderboard Aggregations (Top Scorers, Top Assists, Cards)
  public async getSeasonPlayerLeaderboards(seasonId: string): Promise<{
    topScorers: any[];
    topAssists: any[];
    appearances: any[];
    discipline: any[];
  }> {
    let allStats: any[] = [];
    const dbStatus = getDbStatus();

    if (dbStatus.isReady) {
      try {
        const resolvedSeasonId = await this.resolveMongoSeasonId(seasonId);
        const docs = await PlayerMatchStatistics.find({ seasonId: resolvedSeasonId });
        if (docs.length > 0) {
          allStats = docs.map((d) => (d.toObject ? d.toObject() : d));
        }
      } catch (err) {
        logger.warn('getSeasonPlayerLeaderboards fallback to memory:', err);
      }
    }

    if (allStats.length === 0) {
      allStats = this.inMemoryPlayerStats.filter((s) => s.seasonId === seasonId);
    }

    // Aggregate by Player ID
    const aggregated = new Map<string, any>();

    allStats.forEach((entry) => {
      const pId = String(entry.playerId);
      if (!aggregated.has(pId)) {
        aggregated.set(pId, {
          playerId: pId,
          playerName: entry.playerName,
          playerPhotoUrl: entry.playerPhotoUrl,
          teamId: entry.teamId,
          teamName: entry.teamName,
          goals: 0,
          assists: 0,
          appearances: 0,
          yellowCards: 0,
          redCards: 0,
        });
      }
      const agg = aggregated.get(pId);
      agg.goals += Number(entry.goals) || 0;
      agg.assists += Number(entry.assists) || 0;
      agg.appearances += Number(entry.appearances) || 0;
      agg.yellowCards += Number(entry.yellowCards) || 0;
      agg.redCards += Number(entry.redCards) || 0;
    });

    const playerList = Array.from(aggregated.values());

    // 1. Top Scorers (goals > 0)
    const topScorers = [...playerList]
      .filter((p) => p.goals > 0)
      .sort((a, b) => b.goals - a.goals || a.playerName.localeCompare(b.playerName))
      .slice(0, 15);

    // 2. Top Assists (assists > 0)
    const topAssists = [...playerList]
      .filter((p) => p.assists > 0)
      .sort((a, b) => b.assists - a.assists || a.playerName.localeCompare(b.playerName))
      .slice(0, 15);

    // 3. Appearances
    const appearances = [...playerList]
      .sort((a, b) => b.appearances - a.appearances)
      .slice(0, 15);

    // 4. Discipline (cards)
    const discipline = [...playerList]
      .filter((p) => p.yellowCards > 0 || p.redCards > 0)
      .sort((a, b) => b.redCards * 2 + b.yellowCards - (a.redCards * 2 + a.yellowCards))
      .slice(0, 15);

    return {
      topScorers,
      topAssists,
      appearances,
      discipline,
    };
  }
}

export const leagueRepository = new LeagueRepository();

import { request } from './api';
import {
  League,
  Season,
  FixtureItem,
  StandingsRow,
  SeasonLeaderboards,
  PlayerMatchStat,
} from '../types/league';

export const leagueService = {
  // ================= ADMIN SERVICES =================

  // 1. Get leagues
  async getAdminLeagues(): Promise<League[]> {
    const res = await request<{ leagues: League[] }>('/admin/leagues');
    return (res as any).leagues || res.data?.leagues || [];
  },

  // 2. Create league
  async createLeague(data: Partial<League>): Promise<League> {
    const res = await request<{ league: League }>('/admin/leagues', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return (res as any).league || res.data?.league!;
  },

  // 3. Update league
  async updateLeague(leagueId: string, data: Partial<League>): Promise<League> {
    const res = await request<{ league: League }>(`/admin/leagues/${leagueId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return (res as any).league || res.data?.league!;
  },

  // 4. Get seasons
  async getAdminSeasons(leagueId?: string): Promise<Season[]> {
    const query = leagueId ? `?leagueId=${encodeURIComponent(leagueId)}` : '';
    const res = await request<{ seasons: Season[] }>(`/admin/seasons${query}`);
    return (res as any).seasons || res.data?.seasons || [];
  },

  // 5. Create season
  async createSeason(data: Partial<Season>): Promise<Season> {
    const res = await request<{ season: Season }>('/admin/seasons', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return (res as any).season || res.data?.season!;
  },

  // 6. Update season
  async updateSeason(seasonId: string, data: Partial<Season>): Promise<Season> {
    const res = await request<{ season: Season }>(`/admin/seasons/${seasonId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return (res as any).season || res.data?.season!;
  },

  // 7. Automatic Fixture Generator (Berger Round-Robin)
  async generateFixtures(
    seasonId: string,
    format: 'single-round-robin' | 'double-round-robin' = 'single-round-robin'
  ): Promise<FixtureItem[]> {
    const res = await request<{ fixtures: FixtureItem[]; message: string }>(
      `/admin/seasons/${seasonId}/generate-fixtures`,
      {
        method: 'POST',
        body: JSON.stringify({ format }),
      }
    );
    return (res as any).fixtures || res.data?.fixtures || [];
  },

  // 8. Get admin fixtures
  async getAdminFixtures(filters: {
    seasonId?: string;
    leagueId?: string;
    round?: number;
    status?: string;
    teamId?: string;
  } = {}): Promise<FixtureItem[]> {
    const params = new URLSearchParams();
    if (filters.seasonId) params.append('seasonId', filters.seasonId);
    if (filters.leagueId) params.append('leagueId', filters.leagueId);
    if (filters.round) params.append('round', String(filters.round));
    if (filters.status) params.append('status', filters.status);
    if (filters.teamId) params.append('teamId', filters.teamId);

    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await request<{ fixtures: FixtureItem[] }>(`/admin/fixtures${query}`);
    return (res as any).fixtures || res.data?.fixtures || [];
  },

  // 9. Manual fixture creation
  async createManualFixture(data: {
    seasonId: string;
    homeTeamId: string;
    awayTeamId: string;
    round: number;
    venue?: string;
    matchDate?: string;
    kickoffTime?: string;
  }): Promise<FixtureItem> {
    const res = await request<{ fixture: FixtureItem }>('/admin/fixtures', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return (res as any).fixture || res.data?.fixture!;
  },

  // 10. Update fixture (status, date, kickoff, venue)
  async updateFixture(
    fixtureId: string,
    data: Partial<FixtureItem>
  ): Promise<FixtureItem> {
    const res = await request<{ fixture: FixtureItem }>(`/admin/fixtures/${fixtureId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return (res as any).fixture || res.data?.fixture!;
  },

  // 11. Save draft or preliminary score
  async saveMatchResult(
    fixtureId: string,
    payload: { homeScore: number; awayScore: number; status?: 'draft' | 'confirmed'; notes?: string }
  ): Promise<any> {
    const res = await request(`/admin/fixtures/${fixtureId}/result`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return (res as any).result || res.data;
  },

  // 12. Confirm match result & recalculate standings
  async confirmMatchResult(
    fixtureId: string,
    payload?: { homeScore: number; awayScore: number }
  ): Promise<{ fixture: FixtureItem; standings: StandingsRow[] }> {
    const res = await request<{ fixture: FixtureItem; standings: StandingsRow[] }>(
      `/admin/fixtures/${fixtureId}/confirm-result`,
      {
        method: 'POST',
        body: JSON.stringify(payload || {}),
      }
    );
    return res as any;
  },

  // 13. Record player match statistics
  async recordPlayerStats(
    fixtureId: string,
    stats: Partial<PlayerMatchStat>[]
  ): Promise<PlayerMatchStat[]> {
    const res = await request<{ stats: PlayerMatchStat[] }>(
      `/admin/fixtures/${fixtureId}/player-stats`,
      {
        method: 'POST',
        body: JSON.stringify({ stats }),
      }
    );
    return (res as any).stats || res.data?.stats || [];
  },

  // ================= PUBLIC PORTAL SERVICES =================

  // 14. Public leagues
  async getPublicLeagues(): Promise<League[]> {
    const res = await request<{ leagues: League[] }>('/public/leagues');
    return (res as any).leagues || res.data?.leagues || [];
  },

  // 15. Public league details
  async getPublicLeagueById(leagueId: string): Promise<{ league: League; seasons: Season[] }> {
    const res = await request<{ league: League; seasons: Season[] }>(`/public/leagues/${leagueId}`);
    return res as any;
  },

  // 16. Public season details
  async getPublicSeasonById(seasonId: string): Promise<Season> {
    const res = await request<{ season: Season }>(`/public/seasons/${seasonId}`);
    return (res as any).season || res.data?.season!;
  },

  // 17. Public fixtures
  async getPublicFixtures(filters: {
    seasonId?: string;
    round?: number;
    status?: string;
    teamId?: string;
  } = {}): Promise<FixtureItem[]> {
    const params = new URLSearchParams();
    if (filters.seasonId) params.append('seasonId', filters.seasonId);
    if (filters.round) params.append('round', String(filters.round));
    if (filters.status) params.append('status', filters.status);
    if (filters.teamId) params.append('teamId', filters.teamId);

    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await request<{ fixtures: FixtureItem[] }>(`/public/fixtures${query}`);
    return (res as any).fixtures || res.data?.fixtures || [];
  },

  // 18. Public fixture details & player stats (strictly zero private contact data)
  async getPublicFixtureById(fixtureId: string): Promise<{ fixture: FixtureItem; playerStats: PlayerMatchStat[] }> {
    const res = await request<{ fixture: FixtureItem; playerStats: PlayerMatchStat[] }>(
      `/public/fixtures/${fixtureId}`
    );
    return res as any;
  },

  // 19. Public standings
  async getPublicStandings(seasonId: string = 'season-2026'): Promise<StandingsRow[]> {
    const res = await request<{ standings: StandingsRow[] }>(`/public/standings/${seasonId}`);
    return (res as any).standings || res.data?.standings || [];
  },

  // 20. Public leaderboards (Golden Boot, Assists, Cards)
  async getPublicLeaderboards(seasonId: string = 'season-2026'): Promise<SeasonLeaderboards> {
    const res = await request<{ leaderboards: SeasonLeaderboards }>(
      `/public/leaderboards/${seasonId}`
    );
    return (res as any).leaderboards || res.data?.leaderboards || {
      topScorers: [],
      topAssists: [],
      appearances: [],
      discipline: [],
    };
  },

  // 21. Public teams
  async getPublicTeams(): Promise<any[]> {
    const res = await request<{ teams: any[] }>('/public/teams');
    return (res as any).teams || res.data?.teams || [];
  },
};

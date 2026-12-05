export type LeagueFormat = 'single-round-robin' | 'double-round-robin';

export type FixtureStatus =
  | 'scheduled'
  | 'live'
  | 'completed'
  | 'postponed'
  | 'cancelled';

export interface PointsRules {
  win: number;
  draw: number;
  loss: number;
}

export interface League {
  _id?: string;
  id?: string;
  name: string;
  logoUrl?: string;
  description?: string;
  status: 'active' | 'archived';
  createdAt?: string;
  updatedAt?: string;
}

export interface Season {
  _id?: string;
  id?: string;
  leagueId: string;
  name: string;
  year: string;
  participatingTeamIds: string[];
  format: LeagueFormat;
  pointsRules: PointsRules;
  status: 'upcoming' | 'active' | 'completed';
  isFixturesFinalized: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface FixtureScore {
  home: number;
  away: number;
}

export interface FixtureItem {
  _id: string;
  id?: string;
  leagueId: string;
  seasonId: string;
  round: number;
  matchNumber: number;
  homeTeamId: string;
  awayTeamId: string;
  homeTeamName: string;
  awayTeamName: string;
  homeTeamLogo?: string;
  awayTeamLogo?: string;
  matchDate: string;
  kickoffTime: string;
  venue: string;
  status: FixtureStatus;
  isBye: boolean;
  score?: FixtureScore;
  isConfirmed: boolean;
  confirmedAt?: string;
  referee?: string;
  createdAt?: string;
  updatedAt?: string;
}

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

export interface PlayerStatLeader {
  playerId: string;
  playerName: string;
  playerPhotoUrl?: string;
  teamId: string;
  teamName: string;
  goals: number;
  assists: number;
  appearances: number;
  yellowCards: number;
  redCards: number;
}

export interface PlayerMatchStat {
  _id?: string;
  fixtureId: string;
  seasonId?: string;
  playerId: string;
  playerName: string;
  playerPhotoUrl?: string;
  teamId: string;
  teamName: string;
  goals: number;
  assists: number;
  appearances?: number;
  yellowCards: number;
  redCards: number;
  minutesPlayed?: number;
}

export interface SeasonLeaderboards {
  topScorers: PlayerStatLeader[];
  topAssists: PlayerStatLeader[];
  appearances: PlayerStatLeader[];
  discipline: PlayerStatLeader[];
}

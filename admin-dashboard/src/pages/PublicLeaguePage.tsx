import React, { useState, useEffect } from 'react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { leagueService } from '../services/leagueService';
import {
  League,
  Season,
  FixtureItem,
  StandingsRow,
  SeasonLeaderboards,
  PlayerMatchStat,
} from '../types/league';
import {
  Calendar,
  ListOrdered,
  Flame,
  TrendingUp,
  Shield,
  MapPin,
  ChevronRight,
  ArrowLeft,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';

export const PublicLeaguePage: React.FC = () => {
  const { leagueId } = useParams<{ leagueId?: string }>();
  const [activeLeague, setActiveLeague] = useState<League | null>(null);
  const [activeSeason, setActiveSeason] = useState<Season | null>(null);

  const [standings, setStandings] = useState<StandingsRow[]>([]);
  const [fixtures, setFixtures] = useState<FixtureItem[]>([]);
  const [leaderboards, setLeaderboards] = useState<SeasonLeaderboards>({
    topScorers: [],
    topAssists: [],
    appearances: [],
    discipline: [],
  });
  const [teams, setTeams] = useState<any[]>([]);

  const [selectedTab, setSelectedTab] = useState<'standings' | 'fixtures' | 'leaders' | 'teams'>('standings');
  const [selectedRound, setSelectedRound] = useState<string>('all');
  const [activeMatchModal, setActiveMatchModal] = useState<{
    fixture: FixtureItem;
    playerStats: PlayerMatchStat[];
  } | null>(null);

  useEffect(() => {
    const initPublicPortal = async () => {
      try {
        const [leaguesData, teamsData] = await Promise.all([
          leagueService.getPublicLeagues(),
          leagueService.getPublicTeams(),
        ]);

        setTeams(teamsData);

        const currentLeague =
          (leagueId ? leaguesData.find((l) => (l._id || l.id) === leagueId) : leaguesData[0]) ||
          leaguesData[0];
        setActiveLeague(currentLeague);

        if (currentLeague) {
          const leagueDetails = await leagueService.getPublicLeagueById(
            String(currentLeague._id || currentLeague.id)
          );

          const currentSeason =
            leagueDetails.seasons && leagueDetails.seasons.length > 0
              ? leagueDetails.seasons[0]
              : null;
          setActiveSeason(currentSeason);

          const seasonId = currentSeason ? String(currentSeason._id || currentSeason.id) : 'season-2026';

          const [standingsData, fixturesData, leadersData] = await Promise.all([
            leagueService.getPublicStandings(seasonId),
            leagueService.getPublicFixtures({ seasonId }),
            leagueService.getPublicLeaderboards(seasonId),
          ]);

          setStandings(standingsData);
          setFixtures(fixturesData);
          setLeaderboards(leadersData);
        }
      } catch (err) {
        console.error('Failed to load public portal:', err);
      }
    };

    initPublicPortal();
  }, [leagueId]);

  const handleMatchClick = async (fixture: FixtureItem) => {
    try {
      const fixId = String(fixture._id || fixture.id);
      const details = await leagueService.getPublicFixtureById(fixId);
      setActiveMatchModal(details);
    } catch {
      setActiveMatchModal({ fixture, playerStats: [] });
    }
  };

  const roundsList = Array.from(new Set(fixtures.map((f) => f.round))).sort((a, b) => a - b);
  const filteredFixtures = fixtures.filter((f) => {
    if (selectedRound !== 'all' && String(f.round) !== selectedRound) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-pitch-darkest text-slate-100 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="border-b border-pitch-border bg-pitch-darker/90 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500 text-slate-950 font-black text-xl flex items-center justify-center shadow-pitch-glow">
              ⚽
            </div>
            <div>
              <span className="font-black text-base tracking-wide text-white block leading-tight">
                {activeLeague?.name || 'PREMIER FOOTBALL LEAGUE'}
              </span>
              <span className="text-[10px] font-bold text-orange-400 uppercase tracking-widest">
                OFFICIAL TOURNAMENT HUB
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/">
              <Button variant="outline" size="sm" icon={ArrowLeft}>
                Admin Deck
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Tournament Jumbotron */}
      <div className="bg-gradient-to-b from-pitch-darker to-pitch-darkest border-b border-pitch-border py-8 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <span className="text-5xl p-3 rounded-2xl bg-orange-500/10 border border-orange-500/30">
              {activeLeague?.logoUrl || '🏆'}
            </span>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-black text-white tracking-tight">
                  {activeLeague?.name || 'Premier Football League'}
                </h1>
                <Badge variant="green">OFFICIAL SEASON</Badge>
              </div>
              <p className="text-xs text-slate-400 mt-1 max-w-xl">
                {activeLeague?.description || 'The pinnacle of competitive franchise football. Follow official fixtures, live match results, standings, and top scorer leaderboards.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-pitch-darker p-3 rounded-2xl border border-pitch-border text-center">
            <div className="px-4 border-r border-pitch-border">
              <span className="block text-[10px] font-bold text-slate-400 uppercase">Season</span>
              <span className="text-sm font-bold text-white">{activeSeason?.year || '2026-27'}</span>
            </div>
            <div className="px-4 border-r border-pitch-border">
              <span className="block text-[10px] font-bold text-slate-400 uppercase">Franchises</span>
              <span className="text-sm font-bold text-orange-400">{teams.length} Clubs</span>
            </div>
            <div className="px-4">
              <span className="block text-[10px] font-bold text-slate-400 uppercase">Matches</span>
              <span className="text-sm font-bold text-white">{fixtures.length} Fixtures</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-6">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-pitch-border pb-3">
          <button
            onClick={() => setSelectedTab('standings')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              selectedTab === 'standings'
                ? 'bg-orange-500 text-slate-950 shadow-pitch-glow'
                : 'bg-pitch-dark text-slate-400 hover:text-white border border-pitch-border'
            }`}
          >
            <ListOrdered className="w-4 h-4" />
            Standings Table
          </button>
          <button
            onClick={() => setSelectedTab('fixtures')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              selectedTab === 'fixtures'
                ? 'bg-orange-500 text-slate-950 shadow-pitch-glow'
                : 'bg-pitch-dark text-slate-400 hover:text-white border border-pitch-border'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Fixtures & Results
          </button>
          <button
            onClick={() => setSelectedTab('leaders')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              selectedTab === 'leaders'
                ? 'bg-orange-500 text-slate-950 shadow-pitch-glow'
                : 'bg-pitch-dark text-slate-400 hover:text-white border border-pitch-border'
            }`}
          >
            <Flame className="w-4 h-4" />
            Leaderboards
          </button>
          <button
            onClick={() => setSelectedTab('teams')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              selectedTab === 'teams'
                ? 'bg-orange-500 text-slate-950 shadow-pitch-glow'
                : 'bg-pitch-dark text-slate-400 hover:text-white border border-pitch-border'
            }`}
          >
            <Shield className="w-4 h-4" />
            Tournament Clubs
          </button>
        </div>

        {/* TAB 1: STANDINGS */}
        {selectedTab === 'standings' && (
          <Card className="border-pitch-border bg-pitch-darker overflow-hidden shadow-pitch-card">
            <div className="p-4 border-b border-pitch-border bg-pitch-dark/60 flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2">
                <ListOrdered className="w-4 h-4" />
                Tournament Standings ({standings.length} Teams)
              </h2>
              <span className="text-xs text-slate-400">Official Ranking (Pts &gt; GD &gt; GF &gt; Name)</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-pitch-border bg-pitch-dark/80 text-[11px] font-extrabold uppercase text-slate-400 tracking-wider">
                    <th className="py-3 px-4 text-center w-12">Pos</th>
                    <th className="py-3 px-4">Club</th>
                    <th className="py-3 px-3 text-center">P</th>
                    <th className="py-3 px-3 text-center">W</th>
                    <th className="py-3 px-3 text-center">D</th>
                    <th className="py-3 px-3 text-center">L</th>
                    <th className="py-3 px-3 text-center">GF</th>
                    <th className="py-3 px-3 text-center">GA</th>
                    <th className="py-3 px-3 text-center">GD</th>
                    <th className="py-3 px-4 text-center font-black text-orange-400">PTS</th>
                    <th className="py-3 px-4 text-center">Form</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pitch-border/50 text-slate-200">
                  {standings.map((row) => {
                    const isLeader = row.position === 1;
                    const isTop4 = row.position <= 4;

                    return (
                      <tr
                        key={row.teamId}
                        className={`hover:bg-pitch-card/40 transition-colors ${
                          isLeader ? 'bg-orange-500/5' : ''
                        }`}
                      >
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`inline-flex items-center justify-center w-6 h-6 rounded-lg font-black text-xs ${
                              isLeader
                                ? 'bg-orange-500 text-slate-950 shadow-pitch-glow'
                                : isTop4
                                ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/30'
                                : 'text-slate-400'
                            }`}
                          >
                            {row.position}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <span className="text-xl">{row.teamLogoUrl || '⚽'}</span>
                            <span className="font-bold text-white text-sm">{row.teamName}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-center font-semibold text-slate-300">
                          {row.played}
                        </td>
                        <td className="py-3.5 px-3 text-center text-emerald-400 font-bold">
                          {row.won}
                        </td>
                        <td className="py-3.5 px-3 text-center text-amber-400">{row.drawn}</td>
                        <td className="py-3.5 px-3 text-center text-rose-400">{row.lost}</td>
                        <td className="py-3.5 px-3 text-center text-slate-300">{row.goalsFor}</td>
                        <td className="py-3.5 px-3 text-center text-slate-300">{row.goalsAgainst}</td>
                        <td className="py-3.5 px-3 text-center font-bold">
                          <span
                            className={
                              row.goalDifference > 0
                                ? 'text-emerald-400'
                                : row.goalDifference < 0
                                ? 'text-rose-400'
                                : 'text-slate-400'
                            }
                          >
                            {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="text-base font-black text-orange-400 bg-orange-950/30 px-2.5 py-1 rounded-lg border border-orange-500/30">
                            {row.points}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-1">
                            {row.form.length === 0 ? (
                              <span className="text-slate-600">—</span>
                            ) : (
                              row.form.map((res, i) => (
                                <span
                                  key={i}
                                  className={`w-5 h-5 rounded-md text-[10px] font-black flex items-center justify-center uppercase ${
                                    res === 'W'
                                      ? 'bg-emerald-500 text-slate-950'
                                      : res === 'D'
                                      ? 'bg-amber-400 text-slate-950'
                                      : 'bg-rose-500 text-white'
                                  }`}
                                >
                                  {res}
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* TAB 2: FIXTURES & RESULTS */}
        {selectedTab === 'fixtures' && (
          <div className="space-y-4">
            {/* Round filter selector */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              <button
                onClick={() => setSelectedRound('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  selectedRound === 'all'
                    ? 'bg-orange-500 text-slate-950'
                    : 'bg-pitch-darker border border-pitch-border text-slate-400 hover:text-white'
                }`}
              >
                All Matchdays
              </button>
              {roundsList.map((r) => (
                <button
                  key={r}
                  onClick={() => setSelectedRound(String(r))}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                    selectedRound === String(r)
                      ? 'bg-orange-500 text-slate-950'
                      : 'bg-pitch-darker border border-pitch-border text-slate-400 hover:text-white'
                  }`}
                >
                  Matchday {r}
                </button>
              ))}
            </div>

            {/* Fixture cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredFixtures.map((fixture) => {
                const isBye = fixture.isBye;
                const isConfirmed = fixture.status === 'completed' && fixture.isConfirmed;

                return (
                  <div
                    key={fixture._id || fixture.id}
                    onClick={() => !isBye && handleMatchClick(fixture)}
                    className={`bg-pitch-darker border border-pitch-border rounded-2xl p-5 transition-all shadow-pitch-card cursor-pointer hover:border-orange-500/50 ${
                      isBye ? 'opacity-70 cursor-default' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                      <span className="font-bold text-orange-400 uppercase">Matchday {fixture.round}</span>
                      <span>
                        {new Date(fixture.matchDate).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                        })} • {fixture.kickoffTime}
                      </span>
                    </div>

                    <div className="grid grid-cols-7 items-center text-center">
                      <div className="col-span-3 flex items-center justify-end gap-2.5">
                        <span className="text-xs font-bold text-white truncate">{fixture.homeTeamName}</span>
                        <span className="text-2xl">{fixture.homeTeamLogo || '⚽'}</span>
                      </div>

                      <div className="col-span-1 flex justify-center">
                        {isBye ? (
                          <span className="text-[10px] font-bold text-amber-400 bg-amber-950/40 px-2 py-0.5 rounded">
                            BYE
                          </span>
                        ) : isConfirmed ? (
                          <span className="text-base font-black text-white px-2.5 py-0.5 rounded-lg bg-orange-950/40 border border-orange-500/40">
                            {fixture.score?.home} - {fixture.score?.away}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500 font-bold">VS</span>
                        )}
                      </div>

                      <div className="col-span-3 flex items-center justify-start gap-2.5">
                        <span className="text-2xl">{fixture.awayTeamLogo || '⚽'}</span>
                        <span className="text-xs font-bold text-white truncate">{fixture.awayTeamName}</span>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-pitch-border/50 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="truncate max-w-[200px] flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-orange-400" />
                        {fixture.venue}
                      </span>
                      {!isBye && (
                        <span className="text-orange-400 flex items-center gap-1 font-semibold">
                          Match Center <ChevronRight className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: LEADERBOARDS */}
        {selectedTab === 'leaders' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Top Scorers */}
            <Card className="p-5 border-pitch-border bg-pitch-darker shadow-pitch-card">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2 mb-4">
                <Flame className="w-4 h-4 text-orange-400" />
                Golden Boot Leaderboard
              </h3>
              <div className="divide-y divide-pitch-border/50">
                {leaderboards.topScorers.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">No goals recorded yet.</p>
                ) : (
                  leaderboards.topScorers.map((p, idx) => (
                    <div key={p.playerId} className="py-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center bg-pitch-dark text-slate-400">
                          {idx + 1}
                        </span>
                        <div>
                          <span className="text-sm font-bold text-white block">{p.playerName}</span>
                          <span className="text-[10px] text-slate-400">{p.teamName}</span>
                        </div>
                      </div>
                      <span className="text-base font-black text-emerald-400">⚽ {p.goals}</span>
                    </div>
                  ))
                )}
              </div>
            </Card>

            {/* Top Assists */}
            <Card className="p-5 border-pitch-border bg-pitch-darker shadow-pitch-card">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2 mb-4">
                <TrendingUp className="w-4 h-4 text-orange-400" />
                Top Playmakers (Assists)
              </h3>
              <div className="divide-y divide-pitch-border/50">
                {leaderboards.topAssists.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">No assists recorded yet.</p>
                ) : (
                  leaderboards.topAssists.map((p, idx) => (
                    <div key={p.playerId} className="py-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center bg-pitch-dark text-slate-400">
                          {idx + 1}
                        </span>
                        <div>
                          <span className="text-sm font-bold text-white block">{p.playerName}</span>
                          <span className="text-[10px] text-slate-400">{p.teamName}</span>
                        </div>
                      </div>
                      <span className="text-base font-black text-blue-400">🎯 {p.assists}</span>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        )}

        {/* TAB 4: TOURNAMENT CLUBS */}
        {selectedTab === 'teams' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {teams.map((t) => (
              <Card
                key={t.id}
                className="p-5 border-pitch-border bg-pitch-darker text-center hover:border-orange-500/40 transition-colors shadow-pitch-card"
              >
                <span className="text-4xl block mb-2">{t.logoUrl || '⚽'}</span>
                <h3 className="text-sm font-bold text-white">{t.name}</h3>
                <p className="text-[11px] text-orange-400 font-semibold">{t.city}</p>
                <p className="text-[10px] text-slate-400 mt-1">{t.stadium || 'Home Ground'}</p>
              </Card>
            ))}
          </div>
        )}
      </main>

      {/* MATCH DETAILS MODAL (STRICTLY SANITIZED - ZERO PRIVATE CONTACT DATA) */}
      <Modal
        isOpen={Boolean(activeMatchModal)}
        onClose={() => setActiveMatchModal(null)}
        title="Official Match Center"
      >
        {activeMatchModal && (
          <div className="space-y-5">
            {/* Scoreboard */}
            <div className="grid grid-cols-7 items-center text-center p-4 rounded-xl bg-pitch-dark border border-pitch-border">
              <div className="col-span-3 flex flex-col items-center">
                <span className="text-3xl mb-1">{activeMatchModal.fixture.homeTeamLogo || '⚽'}</span>
                <h4 className="text-xs font-bold text-white">{activeMatchModal.fixture.homeTeamName}</h4>
              </div>

              <div className="col-span-1">
                {activeMatchModal.fixture.isConfirmed && activeMatchModal.fixture.score ? (
                  <span className="text-2xl font-black text-orange-400">
                    {activeMatchModal.fixture.score.home} - {activeMatchModal.fixture.score.away}
                  </span>
                ) : (
                  <span className="text-sm font-bold text-slate-400">VS</span>
                )}
              </div>

              <div className="col-span-3 flex flex-col items-center">
                <span className="text-3xl mb-1">{activeMatchModal.fixture.awayTeamLogo || '⚽'}</span>
                <h4 className="text-xs font-bold text-white">{activeMatchModal.fixture.awayTeamName}</h4>
              </div>
            </div>

            {/* Match Information */}
            <div className="grid grid-cols-2 gap-3 text-xs text-slate-300">
              <div className="p-3 rounded-lg bg-pitch-dark border border-pitch-border">
                <span className="block text-[10px] text-slate-500 uppercase font-bold">Venue</span>
                <span className="font-semibold text-white">{activeMatchModal.fixture.venue}</span>
              </div>
              <div className="p-3 rounded-lg bg-pitch-dark border border-pitch-border">
                <span className="block text-[10px] text-slate-500 uppercase font-bold">Kickoff Date & Time</span>
                <span className="font-semibold text-white">
                  {new Date(activeMatchModal.fixture.matchDate).toLocaleDateString('en-GB')} •{' '}
                  {activeMatchModal.fixture.kickoffTime}
                </span>
              </div>
            </div>

            {/* Scorers & Player Events */}
            <div>
              <h4 className="text-xs font-extrabold uppercase text-orange-400 mb-2">
                Recorded Match Performance
              </h4>
              {activeMatchModal.playerStats.length === 0 ? (
                <p className="text-xs text-slate-500 p-3 rounded-lg bg-pitch-dark text-center">
                  No individual player events recorded for this match.
                </p>
              ) : (
                <div className="divide-y divide-pitch-border/50 border border-pitch-border rounded-xl bg-pitch-dark overflow-hidden">
                  {activeMatchModal.playerStats.map((st, i) => (
                    <div key={i} className="p-2.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-white">{st.playerName}</span>{' '}
                        <span className="text-[10px] text-slate-400">({st.teamName})</span>
                      </div>
                      <div className="flex items-center gap-3">
                        {st.goals! > 0 && (
                          <span className="text-emerald-400 font-bold">⚽ {st.goals} Goal(s)</span>
                        )}
                        {st.assists! > 0 && (
                          <span className="text-blue-400 font-bold">🎯 {st.assists} Assist(s)</span>
                        )}
                        {st.yellowCards! > 0 && <span className="text-amber-400">🟨 {st.yellowCards}</span>}
                        {st.redCards! > 0 && <span className="text-rose-500">🟥 {st.redCards}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="ghost" onClick={() => setActiveMatchModal(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Footer */}
      <footer className="border-t border-pitch-border bg-pitch-darker py-6 text-center text-xs text-slate-500">
        <p>© 2026 Premier Football League System • Official Tournament Hub</p>
      </footer>
    </div>
  );
};

export default PublicLeaguePage;

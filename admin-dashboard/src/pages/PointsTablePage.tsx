import React, { useState, useEffect } from 'react';
import { Card } from '../components/common/Card';
import { leagueService } from '../services/leagueService';
import { StandingsRow, SeasonLeaderboards, Season } from '../types/league';
import {
  ListOrdered,
  Flame,
  Shield,
  TrendingUp,
} from 'lucide-react';

export const PointsTablePage: React.FC = () => {
  const [standings, setStandings] = useState<StandingsRow[]>([]);
  const [leaderboards, setLeaderboards] = useState<SeasonLeaderboards>({
    topScorers: [],
    topAssists: [],
    appearances: [],
    discipline: [],
  });
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>('season-2026');
  const [activeTab, setActiveTab] = useState<'table' | 'scorers' | 'assists' | 'cards'>('table');

  const loadData = async (seasonId: string) => {
    try {
      const [standingsData, leaderboardsData] = await Promise.all([
        leagueService.getPublicStandings(seasonId),
        leagueService.getPublicLeaderboards(seasonId),
      ]);

      setStandings(standingsData);
      setLeaderboards(leaderboardsData);
    } catch (err: any) {
      console.error('Error loading standings:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const seasonsData = await leagueService.getAdminSeasons();
        setSeasons(seasonsData);
        const targetId =
          seasonsData.length > 0 ? String(seasonsData[0]._id || seasonsData[0].id) : 'season-2026';
        setSelectedSeasonId(targetId);
        await loadData(targetId);
      } catch (err) {
        console.error(err);
      }
    };
    init();
  }, []);

  const handleSeasonChange = (id: string) => {
    setSelectedSeasonId(id);
    loadData(id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-pitch-darker border border-pitch-border rounded-2xl p-6 shadow-pitch-card">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center font-bold text-xl border border-orange-500/30">
              📊
            </div>
            <div>
              <h1 className="text-2xl font-black text-white tracking-wide">
                League Standings & Leaderboards
              </h1>
              <p className="text-xs text-slate-400">
                Phase 6: Automatic points engine, goal difference calculation, form telemetry, and individual Golden Boot leaderboards.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedSeasonId}
            onChange={(e) => handleSeasonChange(e.target.value)}
            className="bg-pitch-dark border border-pitch-border rounded-xl px-4 py-2 text-white text-xs focus:border-orange-500 focus:outline-none"
          >
            {seasons.map((s) => (
              <option key={s._id || s.id} value={String(s._id || s.id)}>
                {s.name} ({s.year})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-pitch-border pb-2">
        <button
          onClick={() => setActiveTab('table')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'table'
              ? 'bg-orange-500 text-slate-950 shadow-pitch-glow'
              : 'text-slate-400 hover:text-white bg-pitch-dark border border-pitch-border'
          }`}
        >
          <ListOrdered className="w-4 h-4" />
          Points Table ({standings.length} Teams)
        </button>

        <button
          onClick={() => setActiveTab('scorers')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'scorers'
              ? 'bg-orange-500 text-slate-950 shadow-pitch-glow'
              : 'text-slate-400 hover:text-white bg-pitch-dark border border-pitch-border'
          }`}
        >
          <Flame className="w-4 h-4" />
          Golden Boot (Top Scorers)
        </button>

        <button
          onClick={() => setActiveTab('assists')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'assists'
              ? 'bg-orange-500 text-slate-950 shadow-pitch-glow'
              : 'text-slate-400 hover:text-white bg-pitch-dark border border-pitch-border'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Top Playmakers (Assists)
        </button>

        <button
          onClick={() => setActiveTab('cards')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'cards'
              ? 'bg-orange-500 text-slate-950 shadow-pitch-glow'
              : 'text-slate-400 hover:text-white bg-pitch-dark border border-pitch-border'
          }`}
        >
          <Shield className="w-4 h-4" />
          Discipline & Fair Play
        </button>
      </div>

      {/* TAB 1: POINTS TABLE */}
      {activeTab === 'table' && (
        <Card className="border-pitch-border bg-pitch-darker overflow-hidden shadow-pitch-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-pitch-border bg-pitch-dark/80 text-[11px] font-extrabold uppercase text-slate-400 tracking-wider">
                  <th className="py-3.5 px-4 text-center w-12">Pos</th>
                  <th className="py-3.5 px-4">Club</th>
                  <th className="py-3.5 px-3 text-center">P</th>
                  <th className="py-3.5 px-3 text-center">W</th>
                  <th className="py-3.5 px-3 text-center">D</th>
                  <th className="py-3.5 px-3 text-center">L</th>
                  <th className="py-3.5 px-3 text-center">GF</th>
                  <th className="py-3.5 px-3 text-center">GA</th>
                  <th className="py-3.5 px-3 text-center">GD</th>
                  <th className="py-3.5 px-4 text-center font-black text-orange-400">PTS</th>
                  <th className="py-3.5 px-4 text-center">Form (Last 5)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pitch-border/50 text-slate-200">
                {standings.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-8 text-center text-slate-500">
                      No standings computed yet. Confirm match results to activate points table.
                    </td>
                  </tr>
                ) : (
                  standings.map((row) => {
                    const isTop4 = row.position <= 4;
                    const isLeader = row.position === 1;

                    return (
                      <tr
                        key={row.teamId}
                        className={`hover:bg-pitch-card/40 transition-colors ${
                          isLeader ? 'bg-orange-500/5' : ''
                        }`}
                      >
                        {/* Position */}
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

                        {/* Club */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <span className="text-xl shrink-0">{row.teamLogoUrl || '⚽'}</span>
                            <div>
                              <span className="font-bold text-white text-sm">{row.teamName}</span>
                              <span className="text-[10px] text-slate-500 ml-2 font-mono">
                                {row.teamShortCode}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Stats */}
                        <td className="py-3.5 px-3 text-center font-semibold text-slate-300">
                          {row.played}
                        </td>
                        <td className="py-3.5 px-3 text-center text-emerald-400 font-bold">
                          {row.won}
                        </td>
                        <td className="py-3.5 px-3 text-center text-amber-400 font-medium">
                          {row.drawn}
                        </td>
                        <td className="py-3.5 px-3 text-center text-rose-400 font-medium">
                          {row.lost}
                        </td>
                        <td className="py-3.5 px-3 text-center text-slate-300">{row.goalsFor}</td>
                        <td className="py-3.5 px-3 text-center text-slate-300">
                          {row.goalsAgainst}
                        </td>

                        {/* Goal Difference */}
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

                        {/* Points */}
                        <td className="py-3.5 px-4 text-center">
                          <span className="text-base font-black text-orange-400 bg-orange-950/30 px-2.5 py-1 rounded-lg border border-orange-500/30">
                            {row.points}
                          </span>
                        </td>

                        {/* Form */}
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
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="p-3 border-t border-pitch-border bg-pitch-dark/50 flex items-center justify-between text-[11px] text-slate-400">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-emerald-500 inline-block"></span> Championship Zone (Top 4)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-orange-500 inline-block"></span> Title Leader
              </span>
            </div>
            <span>Rules: Points &gt; GD &gt; GF &gt; Alphabetical</span>
          </div>
        </Card>
      )}

      {/* TAB 2: TOP SCORERS (GOLDEN BOOT) */}
      {activeTab === 'scorers' && (
        <Card className="p-5 border-pitch-border bg-pitch-darker shadow-pitch-card">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2 mb-4">
            <Flame className="w-4 h-4 text-orange-400" />
            Golden Boot Leaderboard (Top Scorers)
          </h3>

          <div className="divide-y divide-pitch-border/50">
            {leaderboards.topScorers.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No goals recorded yet. Record goalscorers in Match Results.
              </p>
            ) : (
              leaderboards.topScorers.map((player, idx) => (
                <div key={player.playerId} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center ${
                        idx === 0
                          ? 'bg-orange-500 text-slate-950 shadow-pitch-glow'
                          : 'text-slate-400 bg-pitch-dark'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-white">{player.playerName}</h4>
                      <p className="text-[10px] text-slate-400">{player.teamName}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs">
                    <span className="text-slate-400">{player.appearances} Apps</span>
                    <span className="text-base font-black text-emerald-400 bg-emerald-950/40 px-3 py-1 rounded-xl border border-emerald-500/30">
                      ⚽ {player.goals} Goals
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      )}

      {/* TAB 3: TOP ASSISTS */}
      {activeTab === 'assists' && (
        <Card className="p-5 border-pitch-border bg-pitch-darker shadow-pitch-card">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-orange-400" />
            Top Playmakers (Assists)
          </h3>

          <div className="divide-y divide-pitch-border/50">
            {leaderboards.topAssists.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">No assists recorded yet.</p>
            ) : (
              leaderboards.topAssists.map((player, idx) => (
                <div key={player.playerId} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center text-slate-400 bg-pitch-dark">
                      {idx + 1}
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-white">{player.playerName}</h4>
                      <p className="text-[10px] text-slate-400">{player.teamName}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs">
                    <span className="text-slate-400">{player.appearances} Apps</span>
                    <span className="text-base font-black text-blue-400 bg-blue-950/40 px-3 py-1 rounded-xl border border-blue-500/30">
                      🎯 {player.assists} Assists
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      )}

      {/* TAB 4: DISCIPLINE */}
      {activeTab === 'cards' && (
        <Card className="p-5 border-pitch-border bg-pitch-darker shadow-pitch-card">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2 mb-4">
            <Shield className="w-4 h-4 text-orange-400" />
            Discipline & Card Records
          </h3>

          <div className="divide-y divide-pitch-border/50">
            {leaderboards.discipline.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">No cards issued yet. Clean game!</p>
            ) : (
              leaderboards.discipline.map((player, idx) => (
                <div key={player.playerId} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center text-slate-400 bg-pitch-dark">
                      {idx + 1}
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-white">{player.playerName}</h4>
                      <p className="text-[10px] text-slate-400">{player.teamName}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs font-bold">
                    {player.yellowCards > 0 && (
                      <span className="px-2 py-0.5 rounded bg-amber-950/50 border border-amber-500/40 text-amber-400">
                        🟨 {player.yellowCards}
                      </span>
                    )}
                    {player.redCards > 0 && (
                      <span className="px-2 py-0.5 rounded bg-rose-950/50 border border-rose-500/40 text-rose-400">
                        🟥 {player.redCards}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      )}
    </div>
  );
};

export default PointsTablePage;

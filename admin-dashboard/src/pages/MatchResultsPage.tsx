import React, { useState, useEffect } from 'react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { leagueService } from '../services/leagueService';
import { FixtureItem, PlayerMatchStat, Season } from '../types/league';
import {
  Award,
  CheckCircle2,
  AlertCircle,
  Plus,
  Save,
  Check,
  Edit,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const MatchResultsPage: React.FC = () => {
  const [fixtures, setFixtures] = useState<FixtureItem[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>('season-2026');
  const [selectedRound, setSelectedRound] = useState<string>('all');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Active Score Modal
  const [activeFixture, setActiveFixture] = useState<FixtureItem | null>(null);
  const [homeScore, setHomeScore] = useState<number>(0);
  const [awayScore, setAwayScore] = useState<number>(0);
  const [playerStats, setPlayerStats] = useState<Partial<PlayerMatchStat>[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // New player stat row form
  const [newStat, setNewStat] = useState({
    playerName: '',
    teamType: 'home' as 'home' | 'away',
    goals: 1,
    assists: 0,
    yellowCards: 0,
    redCards: 0,
  });

  const loadData = async () => {
    try {
      const seasonsData = await leagueService.getAdminSeasons();
      setSeasons(seasonsData);

      const targetSeason = seasonsData.length > 0 ? String(seasonsData[0]._id || seasonsData[0].id) : 'season-2026';
      setSelectedSeasonId(targetSeason);

      const fixturesData = await leagueService.getAdminFixtures({
        seasonId: targetSeason,
      });
      setFixtures(fixturesData);
    } catch (err: any) {
      console.error('Error loading match results:', err);
      setFeedback({ type: 'error', message: err.message || 'Failed to load fixtures' });
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSeasonChange = async (seasonId: string) => {
    setSelectedSeasonId(seasonId);
    try {
      const data = await leagueService.getAdminFixtures({ seasonId });
      setFixtures(data);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to filter by season' });
    }
  };

  // Open Score Modal
  const openScoreModal = async (fixture: FixtureItem) => {
    setActiveFixture(fixture);
    setHomeScore(fixture.score?.home ?? 0);
    setAwayScore(fixture.score?.away ?? 0);

    // Load existing stats
    try {
      const fixId = String(fixture._id || fixture.id);
      const res = await leagueService.getPublicFixtureById(fixId);
      if (res.playerStats) {
        setPlayerStats(res.playerStats);
      } else {
        setPlayerStats([]);
      }
    } catch {
      setPlayerStats([]);
    }
  };

  // Add player stat to list
  const handleAddPlayerStat = () => {
    if (!newStat.playerName.trim() || !activeFixture) return;

    const isHome = newStat.teamType === 'home';
    const teamId = isHome ? activeFixture.homeTeamId : activeFixture.awayTeamId;
    const teamName = isHome ? activeFixture.homeTeamName : activeFixture.awayTeamName;

    const row: Partial<PlayerMatchStat> = {
      playerId: `p-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      playerName: newStat.playerName.trim(),
      teamId,
      teamName,
      goals: Number(newStat.goals) || 0,
      assists: Number(newStat.assists) || 0,
      yellowCards: Number(newStat.yellowCards) || 0,
      redCards: Number(newStat.redCards) || 0,
      appearances: 1,
    };

    setPlayerStats([...playerStats, row]);
    setNewStat({
      playerName: '',
      teamType: 'home',
      goals: 1,
      assists: 0,
      yellowCards: 0,
      redCards: 0,
    });
  };

  const handleRemoveStat = (index: number) => {
    setPlayerStats(playerStats.filter((_, i) => i !== index));
  };

  // Save Draft Score
  const handleSaveDraft = async () => {
    if (!activeFixture) return;
    try {
      setSubmitting(true);
      const fixId = String(activeFixture._id || activeFixture.id);
      await leagueService.saveMatchResult(fixId, {
        homeScore: Number(homeScore),
        awayScore: Number(awayScore),
        status: 'draft',
      });

      // Save player stats if entered
      if (playerStats.length > 0) {
        await leagueService.recordPlayerStats(fixId, playerStats);
      }

      setFeedback({ type: 'success', message: 'Match score saved as draft.' });
      setActiveFixture(null);
      // Reload fixtures
      const updated = await leagueService.getAdminFixtures({ seasonId: selectedSeasonId });
      setFixtures(updated);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to save draft' });
    } finally {
      setSubmitting(false);
    }
  };

  // Confirm Official Result (triggers standings calculation)
  const handleConfirmResult = async () => {
    if (!activeFixture) return;
    try {
      setSubmitting(true);
      const fixId = String(activeFixture._id || activeFixture.id);

      // Confirm match and recalculate standings
      await leagueService.confirmMatchResult(fixId, {
        homeScore: Number(homeScore),
        awayScore: Number(awayScore),
      });

      // Save player stats
      if (playerStats.length > 0) {
        await leagueService.recordPlayerStats(fixId, playerStats);
      }

      setFeedback({
        type: 'success',
        message: `Match result confirmed (${homeScore} - ${awayScore})! Points table recalculated instantly.`,
      });
      setActiveFixture(null);

      // Reload fixtures
      const updated = await leagueService.getAdminFixtures({ seasonId: selectedSeasonId });
      setFixtures(updated);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to confirm result' });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredFixtures = fixtures.filter((f) => {
    if (f.isBye) return false;
    if (selectedRound !== 'all' && String(f.round) !== selectedRound) return false;
    return true;
  });

  const roundsList = Array.from(new Set(fixtures.map((f) => f.round))).sort((a, b) => a - b);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-pitch-darker border border-pitch-border rounded-2xl p-6 shadow-pitch-card">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center font-bold text-xl border border-orange-500/30">
              ⚽
            </div>
            <div>
              <h1 className="text-2xl font-black text-white tracking-wide">Match Results & Standings Engine</h1>
              <p className="text-xs text-slate-400">
                Phase 6: Record official scores, manage draft states, log goalscorers & cards, and recalculate points tables automatically.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/standings">
            <Button variant="primary" size="sm" icon={Award}>
              View Points Table
            </Button>
          </Link>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between p-4 rounded-xl text-sm border ${
            feedback.type === 'success'
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-white font-bold ml-4">
            ✕
          </button>
        </div>
      )}

      {/* Season & Round Filter */}
      <Card className="p-4 border-pitch-border bg-pitch-darker flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Season</label>
            <select
              value={selectedSeasonId}
              onChange={(e) => handleSeasonChange(e.target.value)}
              className="bg-pitch-dark border border-pitch-border rounded-xl px-3 py-2 text-white text-xs focus:border-orange-500 focus:outline-none"
            >
              {seasons.map((s) => (
                <option key={s._id || s.id} value={String(s._id || s.id)}>
                  {s.name} ({s.year})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Round Filter</label>
            <select
              value={selectedRound}
              onChange={(e) => setSelectedRound(e.target.value)}
              className="bg-pitch-dark border border-pitch-border rounded-xl px-3 py-2 text-white text-xs focus:border-orange-500 focus:outline-none"
            >
              <option value="all">All Matchdays</option>
              {roundsList.map((r) => (
                <option key={r} value={String(r)}>
                  Matchday {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-400 flex items-center gap-2">
          <span>Total Matches: <strong className="text-white">{filteredFixtures.length}</strong></span>
          <span>•</span>
          <span>
            Confirmed:{' '}
            <strong className="text-emerald-400">
              {filteredFixtures.filter((f) => f.status === 'completed' && f.isConfirmed).length}
            </strong>
          </span>
        </div>
      </Card>

      {/* Match Cards List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredFixtures.map((fixture) => {
          const isConfirmed = fixture.status === 'completed' && fixture.isConfirmed;
          const hasScore = fixture.score !== undefined;

          return (
            <Card
              key={fixture._id || fixture.id}
              className="p-5 border-pitch-border bg-pitch-darker hover:border-orange-500/40 transition-all space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase text-orange-400 tracking-wider">
                  Matchday {fixture.round} • #{fixture.matchNumber}
                </span>
                <Badge variant={isConfirmed ? 'green' : fixture.status === 'live' ? 'red' : 'slate'}>
                  {isConfirmed ? 'CONFIRMED' : fixture.status.toUpperCase()}
                </Badge>
              </div>

              {/* Score Display Area */}
              <div className="grid grid-cols-7 items-center text-center py-2">
                {/* Home */}
                <div className="col-span-3 flex flex-col items-center">
                  <span className="text-2xl mb-1">{fixture.homeTeamLogo || '⚽'}</span>
                  <h4 className="text-xs font-bold text-white line-clamp-1">{fixture.homeTeamName}</h4>
                </div>

                {/* Score */}
                <div className="col-span-1 flex flex-col items-center">
                  {hasScore ? (
                    <div
                      className={`text-xl font-black px-2.5 py-1 rounded-xl border ${
                        isConfirmed
                          ? 'bg-orange-950/40 border-orange-500/40 text-white shadow-pitch-glow'
                          : 'bg-pitch-dark border-pitch-border text-slate-300'
                      }`}
                    >
                      {fixture.score?.home} - {fixture.score?.away}
                    </div>
                  ) : (
                    <span className="text-xs font-black text-slate-500">VS</span>
                  )}
                </div>

                {/* Away */}
                <div className="col-span-3 flex flex-col items-center">
                  <span className="text-2xl mb-1">{fixture.awayTeamLogo || '⚽'}</span>
                  <h4 className="text-xs font-bold text-white line-clamp-1">{fixture.awayTeamName}</h4>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-pitch-border/50">
                <span className="truncate max-w-[180px]">{fixture.venue}</span>
                <Button
                  variant={isConfirmed ? 'outline' : 'primary'}
                  size="sm"
                  icon={Edit}
                  onClick={() => openScoreModal(fixture)}
                >
                  {isConfirmed ? 'Correct Score' : 'Enter Score'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* SCORE ENTRY & PLAYER STATS MODAL */}
      <Modal
        isOpen={Boolean(activeFixture)}
        onClose={() => setActiveFixture(null)}
        title={`Enter Result: ${activeFixture?.homeTeamName} vs ${activeFixture?.awayTeamName}`}
      >
        <div className="space-y-6">
          {/* Teams and Score Inputs */}
          <div className="grid grid-cols-7 items-center text-center p-4 rounded-xl bg-pitch-dark border border-pitch-border">
            <div className="col-span-3 flex flex-col items-center">
              <span className="text-3xl mb-1">{activeFixture?.homeTeamLogo || '⚽'}</span>
              <p className="text-xs font-bold text-white line-clamp-1">{activeFixture?.homeTeamName}</p>
              <input
                type="number"
                min="0"
                value={homeScore}
                onChange={(e) => setHomeScore(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-16 h-12 text-center text-2xl font-black bg-pitch-card border-2 border-orange-500 rounded-xl text-white mt-2"
              />
            </div>

            <div className="col-span-1 text-slate-400 font-black text-xl">VS</div>

            <div className="col-span-3 flex flex-col items-center">
              <span className="text-3xl mb-1">{activeFixture?.awayTeamLogo || '⚽'}</span>
              <p className="text-xs font-bold text-white line-clamp-1">{activeFixture?.awayTeamName}</p>
              <input
                type="number"
                min="0"
                value={awayScore}
                onChange={(e) => setAwayScore(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-16 h-12 text-center text-2xl font-black bg-pitch-card border-2 border-orange-500 rounded-xl text-white mt-2"
              />
            </div>
          </div>

          {/* Goalscorers & Discipline Records Section */}
          <div className="space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center justify-between">
              <span>Goalscorers, Assists & Discipline</span>
              <span className="text-slate-500 text-[10px]">Leaderboard Feed</span>
            </h4>

            {/* Quick Add Row */}
            <div className="p-3 rounded-xl bg-pitch-dark border border-pitch-border space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Player full name (e.g. Mateo Rossi)"
                  value={newStat.playerName}
                  onChange={(e) => setNewStat({ ...newStat, playerName: e.target.value })}
                  className="bg-pitch-card border border-pitch-border rounded-lg px-3 py-1.5 text-xs text-white"
                />
                <select
                  value={newStat.teamType}
                  onChange={(e) => setNewStat({ ...newStat, teamType: e.target.value as 'home' | 'away' })}
                  className="bg-pitch-card border border-pitch-border rounded-lg px-3 py-1.5 text-xs text-white"
                >
                  <option value="home">{activeFixture?.homeTeamName} (Home)</option>
                  <option value="away">{activeFixture?.awayTeamName} (Away)</option>
                </select>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-3 text-xs text-slate-300">
                  <label className="flex items-center gap-1">
                    <span>Goals:</span>
                    <input
                      type="number"
                      min="0"
                      value={newStat.goals}
                      onChange={(e) => setNewStat({ ...newStat, goals: Number(e.target.value) })}
                      className="w-12 bg-pitch-card border border-pitch-border rounded px-1.5 py-0.5 text-center text-white"
                    />
                  </label>
                  <label className="flex items-center gap-1">
                    <span>Assists:</span>
                    <input
                      type="number"
                      min="0"
                      value={newStat.assists}
                      onChange={(e) => setNewStat({ ...newStat, assists: Number(e.target.value) })}
                      className="w-12 bg-pitch-card border border-pitch-border rounded px-1.5 py-0.5 text-center text-white"
                    />
                  </label>
                  <label className="flex items-center gap-1">
                    <span>🟨:</span>
                    <input
                      type="number"
                      min="0"
                      max="2"
                      value={newStat.yellowCards}
                      onChange={(e) => setNewStat({ ...newStat, yellowCards: Number(e.target.value) })}
                      className="w-10 bg-pitch-card border border-pitch-border rounded px-1 py-0.5 text-center text-white"
                    />
                  </label>
                  <label className="flex items-center gap-1">
                    <span>🟥:</span>
                    <input
                      type="number"
                      min="0"
                      max="1"
                      value={newStat.redCards}
                      onChange={(e) => setNewStat({ ...newStat, redCards: Number(e.target.value) })}
                      className="w-10 bg-pitch-card border border-pitch-border rounded px-1 py-0.5 text-center text-white"
                    />
                  </label>
                </div>

                <Button variant="outline" size="sm" icon={Plus} onClick={handleAddPlayerStat}>
                  Add
                </Button>
              </div>
            </div>

            {/* Added Stats List */}
            {playerStats.length > 0 && (
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {playerStats.map((st, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded-lg bg-pitch-dark/80 border border-pitch-border text-xs text-white"
                  >
                    <div>
                      <span className="font-bold">{st.playerName}</span>{' '}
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
                      <button
                        onClick={() => handleRemoveStat(idx)}
                        className="text-slate-500 hover:text-rose-400 font-bold ml-2"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-pitch-border">
            <Button variant="ghost" onClick={() => setActiveFixture(null)}>
              Cancel
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="secondary" icon={Save} isLoading={submitting} onClick={handleSaveDraft}>
                Save Draft
              </Button>
              <Button variant="primary" icon={Check} isLoading={submitting} onClick={handleConfirmResult}>
                Confirm Result & Recalculate
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default MatchResultsPage;

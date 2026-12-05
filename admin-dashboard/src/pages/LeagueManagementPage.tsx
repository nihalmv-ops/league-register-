import React, { useState, useEffect } from 'react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { leagueService } from '../services/leagueService';
import { posterService } from '../services/posterService';
import { League, Season, LeagueFormat } from '../types/league';
import { PosterTeam } from '../types/poster';
import {
  Trophy,
  Calendar,
  Shield,
  Plus,
  CheckCircle2,
  Sparkles,
  AlertCircle,
  Edit2,
} from 'lucide-react';

export const LeagueManagementPage: React.FC = () => {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [teams, setTeams] = useState<PosterTeam[]>([]);
  const [selectedSeason, setSelectedSeason] = useState<Season | null>(null);
  const [generating, setGenerating] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals
  const [isLeagueModalOpen, setIsLeagueModalOpen] = useState(false);
  const [editingLeague, setEditingLeague] = useState<League | null>(null);
  const [isSeasonModalOpen, setIsSeasonModalOpen] = useState(false);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);

  // Form states
  const [leagueForm, setLeagueForm] = useState({
    name: '',
    logoUrl: '🏆',
    description: '',
    status: 'active' as 'active' | 'archived',
  });

  const [seasonForm, setSeasonForm] = useState({
    name: '',
    year: '2026-27',
    format: 'single-round-robin' as LeagueFormat,
    participatingTeamIds: [] as string[],
    winPoints: 3,
    drawPoints: 1,
    lossPoints: 0,
  });

  const [genFormat, setGenFormat] = useState<LeagueFormat>('single-round-robin');

  const loadData = async () => {
    try {
      const [leaguesData, seasonsData, teamsData] = await Promise.all([
        leagueService.getAdminLeagues(),
        leagueService.getAdminSeasons(),
        posterService.getTeams(),
      ]);

      setLeagues(leaguesData);
      setSeasons(seasonsData);
      setTeams(teamsData);

      if (seasonsData.length > 0 && !selectedSeason) {
        setSelectedSeason(seasonsData[0]);
      }
    } catch (err: any) {
      console.error('Error loading league data:', err);
      setFeedback({ type: 'error', message: err.message || 'Failed to load tournament data' });
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Handle Create or Update League
  const handleSaveLeague = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leagueForm.name.trim()) return;

    try {
      if (editingLeague) {
        const targetId = String(editingLeague._id || editingLeague.id);
        const updated = await leagueService.updateLeague(targetId, leagueForm);
        setLeagues(leagues.map((l) => (String(l._id || l.id) === targetId ? updated : l)));
        setEditingLeague(null);
        setIsLeagueModalOpen(false);
        setFeedback({ type: 'success', message: `Tournament ${updated.name} updated successfully!` });
      } else {
        const created = await leagueService.createLeague(leagueForm);
        setLeagues([created, ...leagues]);
        setIsLeagueModalOpen(false);
        setFeedback({ type: 'success', message: `Tournament ${created.name} created successfully!` });
      }
      setLeagueForm({ name: '', logoUrl: '🏆', description: '', status: 'active' });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to save league' });
    }
  };

  // Handle Toggle Team Participation before fixtures are finalized
  const handleToggleTeamParticipation = async (teamId: string) => {
    if (!selectedSeason || selectedSeason.isFixturesFinalized) return;

    try {
      const seasonId = String(selectedSeason._id || selectedSeason.id);
      const currentList = selectedSeason.participatingTeamIds || [];
      const exists = currentList.includes(teamId);
      const nextList = exists
        ? currentList.filter((id) => id !== teamId)
        : [...currentList, teamId];

      const updated = await leagueService.updateSeason(seasonId, {
        participatingTeamIds: nextList,
      });
      setSeasons(seasons.map((s) => (String(s._id || s.id) === seasonId ? updated : s)));
      setSelectedSeason(updated);
      setFeedback({
        type: 'success',
        message: `${exists ? 'Removed' : 'Added'} team ${exists ? 'from' : 'to'} ${selectedSeason.name}`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to update participating teams' });
    }
  };

  // Handle Create Season
  const handleCreateSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seasonForm.name.trim()) return;

    try {
      const activeLeagueId = leagues[0]?._id || leagues[0]?.id || 'league-2026';
      const created = await leagueService.createSeason({
        leagueId: activeLeagueId,
        name: seasonForm.name.trim(),
        year: seasonForm.year.trim(),
        format: seasonForm.format,
        participatingTeamIds:
          seasonForm.participatingTeamIds.length > 0
            ? seasonForm.participatingTeamIds
            : teams.map((t) => t.id),
        pointsRules: {
          win: Number(seasonForm.winPoints) || 3,
          draw: Number(seasonForm.drawPoints) || 1,
          loss: Number(seasonForm.lossPoints) || 0,
        },
        status: 'upcoming',
      });

      setSeasons([created, ...seasons]);
      setSelectedSeason(created);
      setIsSeasonModalOpen(false);
      setFeedback({ type: 'success', message: `Season ${created.name} initialized!` });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to create season' });
    }
  };

  // Handle Automatic Round-Robin Generation
  const handleGenerateFixtures = async () => {
    if (!selectedSeason) return;
    try {
      setGenerating(true);
      const seasonId = String(selectedSeason._id || selectedSeason.id);
      const fixtures = await leagueService.generateFixtures(seasonId, genFormat);

      // Refresh seasons
      const updatedSeasons = await leagueService.getAdminSeasons();
      setSeasons(updatedSeasons);
      const current = updatedSeasons.find((s) => String(s._id || s.id) === seasonId);
      if (current) setSelectedSeason(current);

      setIsGenerateModalOpen(false);
      setFeedback({
        type: 'success',
        message: `Successfully generated ${fixtures.length} fixtures (${genFormat}) with Berger table rotation!`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to generate fixtures' });
    } finally {
      setGenerating(false);
    }
  };

  // Toggle season status
  const handleToggleStatus = async (season: Season, newStatus: 'upcoming' | 'active' | 'completed') => {
    try {
      const seasonId = String(season._id || season.id);
      const updated = await leagueService.updateSeason(seasonId, { status: newStatus });
      setSeasons(seasons.map((s) => (String(s._id || s.id) === seasonId ? updated : s)));
      if (String(selectedSeason?._id || selectedSeason?.id) === seasonId) {
        setSelectedSeason(updated);
      }
      setFeedback({ type: 'success', message: `Season status updated to ${newStatus.toUpperCase()}` });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to update status' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-pitch-darker border border-pitch-border rounded-2xl p-6 shadow-pitch-card">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center font-bold text-xl border border-orange-500/30">
              🏆
            </div>
            <div>
              <h1 className="text-2xl font-black text-white tracking-wide">
                League & Season Management
              </h1>
              <p className="text-xs text-slate-400">
                Phase 6: Oversee tournaments, configure seasons, assign franchises, and generate automated round-robin fixtures.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            icon={Plus}
            size="sm"
            onClick={() => {
              setEditingLeague(null);
              setLeagueForm({ name: '', logoUrl: '🏆', description: '', status: 'active' });
              setIsLeagueModalOpen(true);
            }}
          >
            New League
          </Button>
          <Button
            variant="primary"
            icon={Plus}
            size="sm"
            onClick={() => {
              setSeasonForm((prev) => ({
                ...prev,
                participatingTeamIds: teams.map((t) => t.id),
              }));
              setIsSeasonModalOpen(true);
            }}
          >
            New Season
          </Button>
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
          <button
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-white font-bold ml-4"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Grid: Leagues & Seasons */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Tournaments & Seasons Roster */}
        <div className="space-y-6">
          <Card className="p-5 border-pitch-border bg-pitch-darker">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2 mb-4">
              <Trophy className="w-4 h-4 text-orange-400" />
              Tournament Leagues
            </h2>

            <div className="space-y-3">
              {leagues.map((league) => (
                <div
                  key={league._id || league.id}
                  className="p-3.5 rounded-xl border border-pitch-border bg-pitch-dark/70 hover:border-orange-500/50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-2xl shrink-0">{league.logoUrl || '🏆'}</span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-white truncate">{league.name}</h3>
                        <p className="text-xs text-slate-400 line-clamp-1">{league.description || 'Premier Championship'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={league.status === 'active' ? 'green' : 'slate'}>
                        {league.status.toUpperCase()}
                      </Badge>
                      <button
                        type="button"
                        title="Edit league details"
                        onClick={() => {
                          setEditingLeague(league);
                          setLeagueForm({
                            name: league.name,
                            logoUrl: league.logoUrl || '🏆',
                            description: league.description || '',
                            status: league.status || 'active',
                          });
                          setIsLeagueModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-orange-400 hover:bg-pitch-card transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 border-pitch-border bg-pitch-darker">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2 mb-4">
              <Calendar className="w-4 h-4 text-orange-400" />
              Seasons Roster
            </h2>

            <div className="space-y-2.5">
              {seasons.map((season) => {
                const isSelected =
                  selectedSeason &&
                  String(selectedSeason._id || selectedSeason.id) === String(season._id || season.id);
                return (
                  <button
                    key={season._id || season.id}
                    onClick={() => setSelectedSeason(season)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                      isSelected
                        ? 'border-orange-500 bg-orange-950/20 shadow-pitch-glow'
                        : 'border-pitch-border bg-pitch-dark/50 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-bold text-white">{season.name}</span>
                      <Badge
                        variant={
                          season.status === 'active'
                            ? 'green'
                            : season.status === 'completed'
                            ? 'blue'
                            : 'yellow'
                        }
                      >
                        {season.status.toUpperCase()}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>Year: {season.year}</span>
                      <span>{season.participatingTeamIds?.length || teams.length} Teams</span>
                      <span>{season.isFixturesFinalized ? '✅ Fixtures' : '⏳ Pending'}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Right 2 Columns: Season Details & Action Center */}
        <div className="lg:col-span-2 space-y-6">
          {selectedSeason ? (
            <>
              {/* Season Dashboard Card */}
              <Card className="p-6 border-pitch-border bg-pitch-darker space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-pitch-border pb-5">
                  <div>
                    <div className="flex items-center gap-3">
                      <h2 className="text-2xl font-black text-white">{selectedSeason.name}</h2>
                      <Badge
                        variant={
                          selectedSeason.status === 'active'
                            ? 'green'
                            : selectedSeason.status === 'completed'
                            ? 'blue'
                            : 'yellow'
                        }
                      >
                        {selectedSeason.status.toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Tournament Year: <strong className="text-slate-200">{selectedSeason.year}</strong> | Format:{' '}
                      <strong className="text-orange-400 capitalize">
                        {selectedSeason.format.replace(/-/g, ' ')}
                      </strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      icon={Sparkles}
                      onClick={() => {
                        setGenFormat(selectedSeason.format);
                        setIsGenerateModalOpen(true);
                      }}
                    >
                      {selectedSeason.isFixturesFinalized ? 'Regenerate Fixtures' : 'Generate Fixtures'}
                    </Button>
                  </div>
                </div>

                {/* Configuration Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-3.5 rounded-xl border border-pitch-border bg-pitch-dark/60">
                    <span className="text-[11px] font-semibold uppercase text-slate-400">Format</span>
                    <p className="text-sm font-bold text-white capitalize mt-0.5">
                      {selectedSeason.format.replace(/-/g, ' ')}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl border border-pitch-border bg-pitch-dark/60">
                    <span className="text-[11px] font-semibold uppercase text-slate-400">Points Rules</span>
                    <p className="text-sm font-bold text-orange-400 mt-0.5">
                      Win: {selectedSeason.pointsRules?.win || 3} | Draw: {selectedSeason.pointsRules?.draw || 1} | Loss:{' '}
                      {selectedSeason.pointsRules?.loss || 0}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl border border-pitch-border bg-pitch-dark/60">
                    <span className="text-[11px] font-semibold uppercase text-slate-400">Fixtures Status</span>
                    <p className="text-sm font-bold text-emerald-400 mt-0.5">
                      {selectedSeason.isFixturesFinalized ? 'Fixtures Finalized' : 'Not Finalized'}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl border border-pitch-border bg-pitch-dark/60">
                    <span className="text-[11px] font-semibold uppercase text-slate-400">Status Control</span>
                    <div className="flex gap-1.5 mt-1">
                      {(['upcoming', 'active', 'completed'] as const).map((st) => (
                        <button
                          key={st}
                          onClick={() => handleToggleStatus(selectedSeason, st)}
                          className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase transition-colors ${
                            selectedSeason.status === st
                              ? 'bg-orange-500 text-slate-950'
                              : 'bg-pitch-card text-slate-400 hover:text-white'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Participating Franchises */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                      <Shield className="w-4 h-4 text-orange-400" />
                      Participating Teams ({selectedSeason.participatingTeamIds?.length || teams.length})
                    </h3>
                    <span className="text-[10px] text-slate-400">
                      {selectedSeason.isFixturesFinalized
                        ? 'Locked (Fixtures Finalized)'
                        : 'Click a team card to add or remove before fixtures are generated'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {teams.map((team) => {
                      const isParticipating =
                        !selectedSeason.participatingTeamIds ||
                        selectedSeason.participatingTeamIds.length === 0 ||
                        selectedSeason.participatingTeamIds.includes(team.id);

                      return (
                        <button
                          key={team.id}
                          type="button"
                          disabled={selectedSeason.isFixturesFinalized}
                          onClick={() => handleToggleTeamParticipation(team.id)}
                          className={`w-full text-left flex items-center justify-between p-3 rounded-xl border transition-all ${
                            isParticipating
                              ? 'border-pitch-border bg-pitch-dark/60 text-white'
                              : 'border-pitch-border/40 bg-pitch-dark/20 text-slate-500 opacity-60'
                          } ${
                            selectedSeason.isFixturesFinalized
                              ? 'cursor-default'
                              : 'hover:border-orange-500/60 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-xl shrink-0">{team.logoUrl || '⚽'}</span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold truncate">{team.name}</p>
                              <p className="text-[10px] text-slate-400">{team.city || 'Franchise'}</p>
                            </div>
                          </div>
                          <Badge variant={isParticipating ? 'green' : 'slate'}>
                            {isParticipating ? 'IN' : 'OUT'}
                          </Badge>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </Card>
            </>
          ) : (
            <Card className="p-12 text-center border-pitch-border bg-pitch-darker">
              <Calendar className="w-12 h-12 text-orange-400/40 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-white">Select a Season</h3>
              <p className="text-xs text-slate-400 mt-1">Choose a season from the left or create a new one.</p>
            </Card>
          )}
        </div>
      </div>

      {/* CREATE / EDIT LEAGUE MODAL */}
      <Modal
        isOpen={isLeagueModalOpen}
        onClose={() => {
          setIsLeagueModalOpen(false);
          setEditingLeague(null);
        }}
        title={editingLeague ? `Edit League: ${editingLeague.name}` : 'Create New Tournament League'}
      >
        <form onSubmit={handleSaveLeague} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase mb-1">League Name</label>
            <input
              type="text"
              required
              value={leagueForm.name}
              onChange={(e) => setLeagueForm({ ...leagueForm, name: e.target.value })}
              placeholder="e.g. Champions Super Cup"
              className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-4 py-2.5 text-white text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Logo Emoji / Icon</label>
              <input
                type="text"
                value={leagueForm.logoUrl}
                onChange={(e) => setLeagueForm({ ...leagueForm, logoUrl: e.target.value })}
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-4 py-2.5 text-white text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Status</label>
              <select
                value={leagueForm.status}
                onChange={(e) => setLeagueForm({ ...leagueForm, status: e.target.value as 'active' | 'archived' })}
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-4 py-2.5 text-white text-sm focus:border-orange-500 focus:outline-none"
              >
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Description</label>
            <textarea
              rows={3}
              value={leagueForm.description}
              onChange={(e) => setLeagueForm({ ...leagueForm, description: e.target.value })}
              placeholder="Tournament description and eligibility..."
              className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-4 py-2.5 text-white text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-pitch-border">
            <Button
              variant="ghost"
              type="button"
              onClick={() => {
                setIsLeagueModalOpen(false);
                setEditingLeague(null);
              }}
            >
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {editingLeague ? 'Save Changes' : 'Create League'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* CREATE SEASON MODAL */}
      <Modal
        isOpen={isSeasonModalOpen}
        onClose={() => setIsSeasonModalOpen(false)}
        title="Initialize New Tournament Season"
      >
        <form onSubmit={handleCreateSeason} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Season Name</label>
              <input
                type="text"
                required
                value={seasonForm.name}
                onChange={(e) => setSeasonForm({ ...seasonForm, name: e.target.value })}
                placeholder="e.g. Season 2026-27"
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-4 py-2.5 text-white text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Year / Tag</label>
              <input
                type="text"
                required
                value={seasonForm.year}
                onChange={(e) => setSeasonForm({ ...seasonForm, year: e.target.value })}
                placeholder="e.g. 2026-27"
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-4 py-2.5 text-white text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Competition Format</label>
            <select
              value={seasonForm.format}
              onChange={(e) => setSeasonForm({ ...seasonForm, format: e.target.value as LeagueFormat })}
              className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-4 py-2.5 text-white text-sm focus:border-orange-500 focus:outline-none"
            >
              <option value="single-round-robin">Single Round-Robin (Each team plays once)</option>
              <option value="double-round-robin">Double Round-Robin (Home & Away matches)</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Win Points</label>
              <input
                type="number"
                min="0"
                value={seasonForm.winPoints}
                onChange={(e) => setSeasonForm({ ...seasonForm, winPoints: Number(e.target.value) })}
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3 py-2 text-white text-sm text-center"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Draw Points</label>
              <input
                type="number"
                min="0"
                value={seasonForm.drawPoints}
                onChange={(e) => setSeasonForm({ ...seasonForm, drawPoints: Number(e.target.value) })}
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3 py-2 text-white text-sm text-center"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Loss Points</label>
              <input
                type="number"
                min="0"
                value={seasonForm.lossPoints}
                onChange={(e) => setSeasonForm({ ...seasonForm, lossPoints: Number(e.target.value) })}
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3 py-2 text-white text-sm text-center"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase mb-2">
              Select Participating Teams ({seasonForm.participatingTeamIds.length} selected)
            </label>
            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-2 border border-pitch-border rounded-xl bg-pitch-dark">
              {teams.map((team) => {
                const checked = seasonForm.participatingTeamIds.includes(team.id);
                return (
                  <label
                    key={team.id}
                    className="flex items-center gap-2 p-1.5 text-xs text-slate-200 hover:text-white cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSeasonForm({
                            ...seasonForm,
                            participatingTeamIds: [...seasonForm.participatingTeamIds, team.id],
                          });
                        } else {
                          setSeasonForm({
                            ...seasonForm,
                            participatingTeamIds: seasonForm.participatingTeamIds.filter((id) => id !== team.id),
                          });
                        }
                      }}
                      className="rounded bg-pitch-card border-slate-700 text-orange-500 focus:ring-0"
                    />
                    <span className="truncate">{team.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-pitch-border">
            <Button variant="ghost" type="button" onClick={() => setIsSeasonModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Season
            </Button>
          </div>
        </form>
      </Modal>

      {/* GENERATE FIXTURES CONFIRMATION MODAL */}
      <Modal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        title="Generate Round-Robin Fixtures"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-orange-950/30 border border-orange-500/30 text-xs text-orange-200 space-y-2">
            <p className="font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-orange-400" />
              Automated Berger Table Scheduling Algorithm
            </p>
            <p>
              This generator computes round pairings, avoids self-matches, balances travel, and schedules automatic BYE rounds if an odd number of teams is entered.
            </p>
            {selectedSeason?.isFixturesFinalized && (
              <p className="text-amber-300 font-semibold">
                ⚠️ Fixtures are already generated for this season. Regenerating will replace existing fixture schedule.
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Choose Tournament Format</label>
            <select
              value={genFormat}
              onChange={(e) => setGenFormat(e.target.value as LeagueFormat)}
              className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-4 py-2.5 text-white text-sm focus:border-orange-500 focus:outline-none"
            >
              <option value="single-round-robin">Single Round-Robin (All teams play each other once)</option>
              <option value="double-round-robin">Double Round-Robin (Home and Away 2-leg matches)</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-pitch-border">
            <Button variant="ghost" onClick={() => setIsGenerateModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" isLoading={generating} onClick={handleGenerateFixtures}>
              Confirm & Generate
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default LeagueManagementPage;

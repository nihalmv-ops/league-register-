import React, { useState, useEffect } from 'react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { leagueService } from '../services/leagueService';
import { posterService } from '../services/posterService';
import { FixtureItem, FixtureStatus, Season } from '../types/league';
import { PosterTeam } from '../types/poster';
import {
  Calendar,
  MapPin,
  Clock,
  Plus,
  CheckCircle2,
  AlertCircle,
  Edit,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const FixturesPage: React.FC = () => {
  const [fixtures, setFixtures] = useState<FixtureItem[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [teams, setTeams] = useState<PosterTeam[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>('season-2026');
  const [selectedRound, setSelectedRound] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedTeam, setSelectedTeam] = useState<string>('all');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [editingFixture, setEditingFixture] = useState<FixtureItem | null>(null);

  // Manual fixture form
  const [manualForm, setManualForm] = useState({
    homeTeamId: '',
    awayTeamId: '',
    round: 1,
    venue: '',
    matchDate: new Date().toISOString().split('T')[0],
    kickoffTime: '18:00',
  });

  // Edit fixture form
  const [editForm, setEditForm] = useState({
    venue: '',
    matchDate: '',
    kickoffTime: '',
    referee: '',
    status: 'scheduled' as FixtureStatus,
  });

  const loadData = async () => {
    try {
      const [seasonsData, teamsData] = await Promise.all([
        leagueService.getAdminSeasons(),
        posterService.getTeams(),
      ]);

      setSeasons(seasonsData);
      setTeams(teamsData);

      const targetSeasonId =
        seasonsData.length > 0 ? String(seasonsData[0]._id || seasonsData[0].id) : 'season-2026';
      setSelectedSeasonId(targetSeasonId);

      const fixturesData = await leagueService.getAdminFixtures({
        seasonId: targetSeasonId,
      });
      setFixtures(fixturesData);
    } catch (err: any) {
      console.error('Error loading fixtures:', err);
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

  // Create manual fixture
  const handleCreateManualFixture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualForm.homeTeamId || !manualForm.awayTeamId) {
      setFeedback({ type: 'error', message: 'Please select both home and away teams.' });
      return;
    }
    if (manualForm.homeTeamId === manualForm.awayTeamId) {
      setFeedback({ type: 'error', message: 'A team cannot play against itself.' });
      return;
    }

    try {
      const created = await leagueService.createManualFixture({
        seasonId: selectedSeasonId,
        homeTeamId: manualForm.homeTeamId,
        awayTeamId: manualForm.awayTeamId,
        round: Number(manualForm.round) || 1,
        venue: manualForm.venue,
        matchDate: manualForm.matchDate,
        kickoffTime: manualForm.kickoffTime,
      });

      setFixtures([created, ...fixtures]);
      setIsManualModalOpen(false);
      setFeedback({ type: 'success', message: 'Manual fixture scheduled successfully!' });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to schedule fixture' });
    }
  };

  // Edit fixture
  const handleSaveEditFixture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFixture) return;

    try {
      const fixtureId = String(editingFixture._id || editingFixture.id);
      const updated = await leagueService.updateFixture(fixtureId, {
        venue: editForm.venue,
        matchDate: editForm.matchDate ? new Date(editForm.matchDate).toISOString() : undefined,
        kickoffTime: editForm.kickoffTime,
        referee: editForm.referee,
        status: editForm.status,
      });

      setFixtures(fixtures.map((f) => (String(f._id || f.id) === fixtureId ? updated : f)));
      setEditingFixture(null);
      setFeedback({ type: 'success', message: 'Fixture updated successfully!' });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to update fixture' });
    }
  };

  // Open edit modal
  const openEditModal = (fixture: FixtureItem) => {
    setEditingFixture(fixture);
    setEditForm({
      venue: fixture.venue || '',
      matchDate: fixture.matchDate ? fixture.matchDate.split('T')[0] : '',
      kickoffTime: fixture.kickoffTime || '18:00',
      referee: fixture.referee || '',
      status: fixture.status || 'scheduled',
    });
  };

  // Filtered fixtures
  const filteredFixtures = fixtures.filter((f) => {
    if (selectedRound !== 'all' && String(f.round) !== selectedRound) return false;
    if (selectedStatus !== 'all' && f.status !== selectedStatus) return false;
    if (
      selectedTeam !== 'all' &&
      f.homeTeamId !== selectedTeam &&
      f.awayTeamId !== selectedTeam
    ) {
      return false;
    }
    return true;
  });

  // Calculate unique rounds
  const roundsList = Array.from(new Set(fixtures.map((f) => f.round))).sort((a, b) => a - b);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-pitch-darker border border-pitch-border rounded-2xl p-6 shadow-pitch-card">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center font-bold text-xl border border-orange-500/30">
              📅
            </div>
            <div>
              <h1 className="text-2xl font-black text-white tracking-wide">Fixture Management</h1>
              <p className="text-xs text-slate-400">
                Phase 6: Automatic Berger rotation & manual scheduling, reschedule matches, manage venues and BYE rounds.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/leagues">
            <Button variant="outline" size="sm" icon={Sparkles}>
              Round-Robin Generator
            </Button>
          </Link>
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => {
              if (teams.length >= 2) {
                setManualForm({
                  homeTeamId: teams[0].id,
                  awayTeamId: teams[1].id,
                  round: roundsList.length > 0 ? roundsList[roundsList.length - 1] + 1 : 1,
                  venue: `${teams[0].city || 'Main'} Stadium`,
                  matchDate: new Date().toISOString().split('T')[0],
                  kickoffTime: '19:00',
                });
              }
              setIsManualModalOpen(true);
            }}
          >
            Add Fixture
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
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-white font-bold ml-4">
            ✕
          </button>
        </div>
      )}

      {/* Filters Bar */}
      <Card className="p-4 border-pitch-border bg-pitch-darker">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {/* Season select */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Season</label>
            <select
              value={selectedSeasonId}
              onChange={(e) => handleSeasonChange(e.target.value)}
              className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3 py-2 text-white text-xs focus:border-orange-500 focus:outline-none"
            >
              {seasons.map((s) => (
                <option key={s._id || s.id} value={String(s._id || s.id)}>
                  {s.name} ({s.year})
                </option>
              ))}
            </select>
          </div>

          {/* Round select */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Matchday / Round</label>
            <select
              value={selectedRound}
              onChange={(e) => setSelectedRound(e.target.value)}
              className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3 py-2 text-white text-xs focus:border-orange-500 focus:outline-none"
            >
              <option value="all">All Matchdays</option>
              {roundsList.map((r) => (
                <option key={r} value={String(r)}>
                  Matchday {r}
                </option>
              ))}
            </select>
          </div>

          {/* Status select */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3 py-2 text-white text-xs focus:border-orange-500 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="scheduled">Scheduled</option>
              <option value="live">Live</option>
              <option value="completed">Completed</option>
              <option value="postponed">Postponed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {/* Team filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Team Filter</label>
            <select
              value={selectedTeam}
              onChange={(e) => setSelectedTeam(e.target.value)}
              className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3 py-2 text-white text-xs focus:border-orange-500 focus:outline-none"
            >
              <option value="all">All Teams</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Fixtures List */}
      <div className="space-y-4">
        {filteredFixtures.length === 0 ? (
          <Card className="p-12 text-center border-pitch-border bg-pitch-darker">
            <Calendar className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">No fixtures found</h3>
            <p className="text-xs text-slate-400 mt-1">
              No matches match the selected filter. Try generating fixtures in League Management.
            </p>
          </Card>
        ) : (
          filteredFixtures.map((fixture) => {
            const isBye = fixture.isBye;
            const isCompleted = fixture.status === 'completed';

            return (
              <div
                key={fixture._id || fixture.id}
                className="bg-pitch-darker border border-pitch-border rounded-2xl p-5 hover:border-orange-500/40 transition-all shadow-pitch-card"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Round & Meta */}
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-black tracking-wider uppercase px-2.5 py-1 rounded-lg bg-orange-500/10 text-orange-400 border border-orange-500/20">
                      Matchday {fixture.round}
                    </span>
                    <span className="text-xs text-slate-400">Match #{fixture.matchNumber}</span>
                    {isBye ? (
                      <Badge variant="yellow">BYE ROUND</Badge>
                    ) : (
                      <Badge
                        variant={
                          fixture.status === 'completed'
                            ? 'green'
                            : fixture.status === 'live'
                            ? 'red'
                            : fixture.status === 'postponed'
                            ? 'yellow'
                            : 'blue'
                        }
                      >
                        {fixture.status.toUpperCase()}
                      </Badge>
                    )}
                  </div>

                  {/* Date, Time & Venue */}
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-orange-400" />
                      {new Date(fixture.matchDate).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-orange-400" />
                      {fixture.kickoffTime}
                    </span>
                    <span className="flex items-center gap-1.5 truncate max-w-xs">
                      <MapPin className="w-3.5 h-3.5 text-orange-400" />
                      {fixture.venue}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {!isBye && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Edit}
                        onClick={() => openEditModal(fixture)}
                      >
                        Edit
                      </Button>
                    )}
                    <Link to="/results">
                      <Button variant="outline" size="sm">
                        {isCompleted ? 'View Result' : 'Enter Score'}
                      </Button>
                    </Link>
                  </div>
                </div>

                {/* Match Box */}
                <div className="mt-4 pt-4 border-t border-pitch-border/60 grid grid-cols-7 items-center text-center">
                  {/* Home Team */}
                  <div className="col-span-3 flex items-center justify-end gap-3 text-right">
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-white truncate">{fixture.homeTeamName}</h4>
                      <p className="text-[10px] text-slate-400">Home Franchise</p>
                    </div>
                    <span className="text-2xl shrink-0">{fixture.homeTeamLogo || '⚽'}</span>
                  </div>

                  {/* Score / VS Center */}
                  <div className="col-span-1 flex flex-col items-center justify-center">
                    {isBye ? (
                      <span className="text-xs font-extrabold text-amber-400 uppercase tracking-widest px-2 py-1 bg-amber-950/40 rounded-lg border border-amber-500/30">
                        BYE
                      </span>
                    ) : fixture.score && fixture.isConfirmed ? (
                      <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-orange-950/30 border border-orange-500/40 shadow-pitch-glow">
                        <span className="text-lg font-black text-white">{fixture.score.home}</span>
                        <span className="text-xs text-orange-400 font-bold">-</span>
                        <span className="text-lg font-black text-white">{fixture.score.away}</span>
                      </div>
                    ) : (
                      <span className="text-xs font-black text-slate-400 px-3 py-1 rounded-lg bg-pitch-dark border border-pitch-border">
                        VS
                      </span>
                    )}
                  </div>

                  {/* Away Team */}
                  <div className="col-span-3 flex items-center justify-start gap-3 text-left">
                    <span className="text-2xl shrink-0">{fixture.awayTeamLogo || '⚽'}</span>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-white truncate">{fixture.awayTeamName}</h4>
                      <p className="text-[10px] text-slate-400">{isBye ? 'Exempt' : 'Away Franchise'}</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* MANUAL FIXTURE MODAL */}
      <Modal
        isOpen={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        title="Schedule Manual Fixture"
      >
        <form onSubmit={handleCreateManualFixture} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Home Team</label>
              <select
                required
                value={manualForm.homeTeamId}
                onChange={(e) => setManualForm({ ...manualForm, homeTeamId: e.target.value })}
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3 py-2 text-white text-xs"
              >
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Away Team</label>
              <select
                required
                value={manualForm.awayTeamId}
                onChange={(e) => setManualForm({ ...manualForm, awayTeamId: e.target.value })}
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3 py-2 text-white text-xs"
              >
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Round #</label>
              <input
                type="number"
                min="1"
                value={manualForm.round}
                onChange={(e) => setManualForm({ ...manualForm, round: Number(e.target.value) })}
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3 py-2 text-white text-xs text-center"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Match Date</label>
              <input
                type="date"
                value={manualForm.matchDate}
                onChange={(e) => setManualForm({ ...manualForm, matchDate: e.target.value })}
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3 py-2 text-white text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Kickoff Time</label>
              <input
                type="text"
                value={manualForm.kickoffTime}
                onChange={(e) => setManualForm({ ...manualForm, kickoffTime: e.target.value })}
                placeholder="19:00"
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3 py-2 text-white text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Venue</label>
            <input
              type="text"
              value={manualForm.venue}
              onChange={(e) => setManualForm({ ...manualForm, venue: e.target.value })}
              placeholder="e.g. Olympic Grand Stadium"
              className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-4 py-2 text-white text-xs"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-pitch-border">
            <Button variant="ghost" type="button" onClick={() => setIsManualModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Schedule Fixture
            </Button>
          </div>
        </form>
      </Modal>

      {/* EDIT FIXTURE MODAL */}
      <Modal
        isOpen={Boolean(editingFixture)}
        onClose={() => setEditingFixture(null)}
        title={`Edit Fixture: ${editingFixture?.homeTeamName} vs ${editingFixture?.awayTeamName}`}
      >
        <form onSubmit={handleSaveEditFixture} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Status</label>
              <select
                value={editForm.status}
                onChange={(e) => setEditForm({ ...editForm, status: e.target.value as FixtureStatus })}
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3 py-2 text-white text-xs"
              >
                <option value="scheduled">Scheduled</option>
                <option value="live">Live</option>
                <option value="completed">Completed</option>
                <option value="postponed">Postponed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Kickoff Time</label>
              <input
                type="text"
                value={editForm.kickoffTime}
                onChange={(e) => setEditForm({ ...editForm, kickoffTime: e.target.value })}
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3 py-2 text-white text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Match Date</label>
            <input
              type="date"
              value={editForm.matchDate}
              onChange={(e) => setEditForm({ ...editForm, matchDate: e.target.value })}
              className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3 py-2 text-white text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Venue</label>
            <input
              type="text"
              value={editForm.venue}
              onChange={(e) => setEditForm({ ...editForm, venue: e.target.value })}
              className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-4 py-2 text-white text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Official Referee</label>
            <input
              type="text"
              value={editForm.referee}
              onChange={(e) => setEditForm({ ...editForm, referee: e.target.value })}
              placeholder="e.g. Michael Oliver"
              className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-4 py-2 text-white text-xs"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-pitch-border">
            <Button variant="ghost" type="button" onClick={() => setEditingFixture(null)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default FixturesPage;

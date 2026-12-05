import React, { useState, useEffect, useCallback } from 'react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { SearchBar } from '../components/common/SearchBar';
import { Modal } from '../components/common/Modal';
import { EmptyState } from '../components/common/EmptyState';
import { StatCardSkeleton } from '../components/common/LoadingSkeleton';
import {
  teamService,
  FranchiseTeam,
  FranchiseManagerItem,
} from '../services/teamService';
import { resolveMediaUrl } from '../services/api';
import {
  MapPin,
  Users,
  ChevronRight,
  Plus,
  Edit2,
  Upload,
  KeyRound,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Shield,
} from 'lucide-react';

const formatCurrency = (val: number) => `$${val.toLocaleString()}`;

const isImageLogo = (logo?: string) =>
  Boolean(logo && (logo.startsWith('http') || logo.startsWith('/uploads')));

export const TeamsPage: React.FC = () => {
  const [teams, setTeams] = useState<FranchiseTeam[]>([]);
  const [managers, setManagers] = useState<FranchiseManagerItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [selectedTeam, setSelectedTeam] = useState<FranchiseTeam | null>(null);
  const [activeTab, setActiveTab] = useState<'teams' | 'managers'>('teams');

  // Create / Edit Team modal
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<FranchiseTeam | null>(null);
  const [teamForm, setTeamForm] = useState({
    name: '',
    shortCode: '',
    city: 'London',
    stadium: '',
    logoUrl: '⚽',
    totalBudget: 1500000,
    remainingBudget: 1500000,
    maxSquadSize: 15,
    coach: '',
    owner: '',
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [savingTeam, setSavingTeam] = useState(false);

  // Create Manager modal
  const [isManagerModalOpen, setIsManagerModalOpen] = useState(false);
  const [managerForm, setManagerForm] = useState({
    name: '',
    email: '',
    password: '',
    teamId: '',
  });
  const [savingManager, setSavingManager] = useState(false);

  // Reset Manager Password modal
  const [resetTargetManager, setResetTargetManager] = useState<FranchiseManagerItem | null>(null);
  const [newManagerPassword, setNewManagerPassword] = useState('');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [teamsData, managersData] = await Promise.all([
        teamService.getFranchises(),
        teamService.getManagers(),
      ]);
      setTeams(teamsData);
      setManagers(managersData);
    } catch (err: any) {
      setError(err.message || 'Failed to load franchises');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateTeamModal = () => {
    setEditingTeam(null);
    setTeamForm({
      name: '',
      shortCode: '',
      city: 'Manchester',
      stadium: '',
      logoUrl: '⚽',
      totalBudget: 1500000,
      remainingBudget: 1500000,
      maxSquadSize: 15,
      coach: '',
      owner: '',
    });
    setLogoFile(null);
    setIsTeamModalOpen(true);
  };

  const openEditTeamModal = (team: FranchiseTeam) => {
    setEditingTeam(team);
    setTeamForm({
      name: team.name,
      shortCode: team.shortCode,
      city: team.city || '',
      stadium: team.stadium || '',
      logoUrl: team.logoUrl || '⚽',
      totalBudget: team.totalBudget,
      remainingBudget: team.remainingBudget,
      maxSquadSize: team.maxSquadSize,
      coach: team.coach || '',
      owner: team.owner || '',
    });
    setLogoFile(null);
    setIsTeamModalOpen(true);
  };

  const handleSaveTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingTeam(true);
      let savedTeam: FranchiseTeam;

      if (editingTeam) {
        savedTeam = await teamService.updateTeam(editingTeam.id, {
          name: teamForm.name,
          shortCode: teamForm.shortCode,
          city: teamForm.city,
          stadium: teamForm.stadium,
          logoUrl: teamForm.logoUrl,
          totalBudget: Number(teamForm.totalBudget),
          remainingBudget: Number(teamForm.remainingBudget),
          maxSquadSize: Number(teamForm.maxSquadSize),
          coach: teamForm.coach,
          owner: teamForm.owner,
        });
      } else {
        savedTeam = await teamService.createTeam({
          name: teamForm.name,
          shortCode: teamForm.shortCode,
          city: teamForm.city,
          stadium: teamForm.stadium,
          logoUrl: teamForm.logoUrl,
          totalBudget: Number(teamForm.totalBudget),
          maxSquadSize: Number(teamForm.maxSquadSize),
          coach: teamForm.coach,
          owner: teamForm.owner,
        });
      }

      if (logoFile) {
        const targetId = String((savedTeam as any)._id || savedTeam.id || editingTeam?.id);
        await teamService.uploadTeamLogo(targetId, logoFile);
      }

      setIsTeamModalOpen(false);
      setFeedback({
        type: 'success',
        message: editingTeam
          ? `Franchise "${teamForm.name}" updated successfully.`
          : `Franchise "${teamForm.name}" created successfully.`,
      });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to save franchise' });
    } finally {
      setSavingTeam(false);
    }
  };

  const handleCreateManager = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingManager(true);
      const created = await teamService.createManager(managerForm);
      setIsManagerModalOpen(false);
      setManagerForm({ name: '', email: '', password: '', teamId: '' });
      setFeedback({
        type: 'success',
        message: `Manager account "${created.email}" assigned to ${created.teamName}.`,
      });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to create manager account' });
    } finally {
      setSavingManager(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTargetManager) return;
    try {
      const mId = String(resetTargetManager._id || resetTargetManager.id);
      await teamService.resetManagerPassword(mId, newManagerPassword);
      setResetTargetManager(null);
      setNewManagerPassword('');
      setFeedback({
        type: 'success',
        message: `Password reset successfully for ${resetTargetManager.email}.`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to reset password' });
    }
  };

  const filteredTeams = teams.filter(
    (team) =>
      team.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      team.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      team.shortCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      team.coach.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalCombinedBudget = teams.reduce((acc, t) => acc + t.totalBudget, 0);
  const totalRemainingBudget = teams.reduce((acc, t) => acc + t.remainingBudget, 0);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-pitch-darker border border-pitch-border rounded-2xl p-6 shadow-pitch-card">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <span>Teams & Manager Management</span>
            <span className="text-xs font-mono text-orange-400 bg-orange-500/10 px-2.5 py-0.5 rounded-md border border-orange-500/20">
              {teams.length} Clubs
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Create clubs, upload team logos, allocate budgets, and manage franchise manager credentials.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            icon={UserPlus}
            onClick={() => {
              setManagerForm({
                name: '',
                email: '',
                password: '',
                teamId: teams[0]?.id || '',
              });
              setIsManagerModalOpen(true);
            }}
          >
            Add Manager
          </Button>
          <Button variant="primary" size="sm" icon={Plus} onClick={openCreateTeamModal}>
            Create Team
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
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-white font-bold ml-4">
            ✕
          </button>
        </div>
      )}

      {/* Summary & Search Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('teams')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'teams'
                ? 'bg-orange-500 text-slate-950 shadow-pitch-glow'
                : 'bg-pitch-darker border border-pitch-border text-slate-400 hover:text-white'
            }`}
          >
            Franchise Clubs ({teams.length})
          </button>
          <button
            onClick={() => setActiveTab('managers')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'managers'
                ? 'bg-orange-500 text-slate-950 shadow-pitch-glow'
                : 'bg-pitch-darker border border-pitch-border text-slate-400 hover:text-white'
            }`}
          >
            Team Managers ({managers.length})
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full md:w-auto">
          <div className="bg-pitch-darker border border-pitch-border rounded-xl px-4 py-2 flex items-center gap-4 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px]">Total Pool</span>
              <span className="font-bold text-white font-mono">{formatCurrency(totalCombinedBudget)}</span>
            </div>
            <div className="h-6 w-px bg-pitch-border" />
            <div>
              <span className="text-slate-400 block text-[10px]">Remaining Purse</span>
              <span className="font-bold text-orange-400 font-mono">
                {formatCurrency(totalRemainingBudget)}
              </span>
            </div>
          </div>

          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search team, city, or coach..."
            className="w-full sm:w-64"
          />
        </div>
      </div>

      {error && (
        <Card className="p-6 border-rose-500/40 bg-rose-950/30 text-center space-y-3">
          <p className="text-sm text-rose-300">{error}</p>
          <Button variant="outline" size="sm" onClick={loadData}>
            Retry
          </Button>
        </Card>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
      ) : activeTab === 'teams' ? (
        filteredTeams.length === 0 ? (
          <EmptyState
            title="No franchises match your filter"
            description="Adjust your search query or create a new franchise club."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredTeams.map((team) => {
              const spentPercent =
                team.totalBudget > 0
                  ? Math.min(100, Math.round((team.spentBudget / team.totalBudget) * 100))
                  : 0;
              const squadPercent =
                team.maxSquadSize > 0
                  ? Math.min(100, Math.round((team.playersCount / team.maxSquadSize) * 100))
                  : 0;

              return (
                <Card
                  key={team.id}
                  hover
                  className="flex flex-col justify-between group border-pitch-border hover:border-orange-500/40"
                >
                  <div>
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl border border-white/10 shadow-inner shrink-0 overflow-hidden"
                          style={{
                            background: `linear-gradient(135deg, ${team.primaryColor}33, ${team.secondaryColor}88)`,
                          }}
                        >
                          {isImageLogo(team.logoUrl) ? (
                            <img
                              src={resolveMediaUrl(team.logoUrl)}
                              alt={team.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            team.logoUrl || '⚽'
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-black font-mono text-slate-400">
                              {team.shortCode}
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-white group-hover:text-orange-300 transition-colors leading-tight truncate">
                            {team.name}
                          </h3>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openEditTeamModal(team)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-orange-400 hover:bg-pitch-dark transition-colors"
                        title="Edit team details & budget"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-400 mb-4 bg-pitch-darker/60 p-3 rounded-xl border border-pitch-border/60">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate">{team.city || 'League City'}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] pt-1 border-t border-pitch-border/40">
                        <span className="text-slate-400">Coach:</span>
                        <span className="text-slate-200 font-semibold truncate max-w-[140px]">
                          {team.coach}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Owner:</span>
                        <span className="text-slate-200 font-semibold truncate max-w-[140px]">
                          {team.owner}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 mb-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400 font-medium">Purse Remaining</span>
                        <span className="font-mono font-bold text-orange-400">
                          {formatCurrency(team.remainingBudget)}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{
                            width: `${Math.max(4, spentPercent)}%`,
                            backgroundColor: team.primaryColor,
                          }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                        <span>Spent: {formatCurrency(team.spentBudget)}</span>
                        <span>{spentPercent}% utilized</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-pitch-border/80 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-bold text-white font-mono">
                        {team.playersCount}
                        <span className="text-slate-500">/{team.maxSquadSize}</span>
                      </span>
                      <span className="text-[11px] text-slate-400">({squadPercent}%)</span>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs px-2 py-1 text-orange-400"
                      onClick={() => setSelectedTeam(team)}
                      icon={ChevronRight}
                      iconPosition="right"
                    >
                      Inspect
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      ) : (
        <Card className="border-pitch-border bg-pitch-darker overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-pitch-border bg-pitch-dark/80 text-[11px] font-bold uppercase text-slate-400">
                  <th className="py-3 px-4">Manager Name</th>
                  <th className="py-3 px-4">Email Login</th>
                  <th className="py-3 px-4">Assigned Franchise</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4 text-right">Security</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pitch-border/50 text-slate-200">
                {managers.map((mgr) => (
                  <tr key={mgr._id || mgr.id || mgr.email} className="hover:bg-pitch-card/40">
                    <td className="py-3.5 px-4 font-bold text-white">{mgr.name}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">{mgr.email}</td>
                    <td className="py-3.5 px-4">
                      <Badge variant="orange" size="sm">
                        {mgr.teamName}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge variant="blue" size="sm">
                        TEAM_MANAGER
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={KeyRound}
                        onClick={() => {
                          setResetTargetManager(mgr);
                          setNewManagerPassword('');
                        }}
                      >
                        Reset Password
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* INSPECT FRANCHISE MODAL */}
      <Modal
        isOpen={Boolean(selectedTeam)}
        onClose={() => setSelectedTeam(null)}
        title="Franchise Profile & Governance"
        maxWidth="md"
      >
        {selectedTeam && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-pitch-dark border border-pitch-border">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center text-4xl shadow-lg overflow-hidden">
                  {isImageLogo(selectedTeam.logoUrl) ? (
                    <img
                      src={resolveMediaUrl(selectedTeam.logoUrl)}
                      alt={selectedTeam.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    selectedTeam.logoUrl
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-black text-white">{selectedTeam.name}</h3>
                    <Badge variant="green" size="sm">
                      {selectedTeam.shortCode}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{selectedTeam.stadium}</p>
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                icon={Edit2}
                onClick={() => {
                  const target = selectedTeam;
                  setSelectedTeam(null);
                  openEditTeamModal(target);
                }}
              >
                Edit
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-pitch-card border border-pitch-border">
                <span className="text-slate-400 text-[11px] block">Head Coach</span>
                <span className="font-bold text-white text-sm">{selectedTeam.coach}</span>
              </div>
              <div className="p-3 rounded-xl bg-pitch-card border border-pitch-border">
                <span className="text-slate-400 text-[11px] block">Ownership Group</span>
                <span className="font-bold text-white text-sm">{selectedTeam.owner}</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-pitch-darker border border-pitch-border space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Allocated Total Budget</span>
                <span className="font-mono font-bold text-white">
                  {formatCurrency(selectedTeam.totalBudget)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Auction Capital Spent</span>
                <span className="font-mono font-bold text-amber-400">
                  {formatCurrency(selectedTeam.spentBudget)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-pitch-border">
                <span className="text-slate-200 font-bold">Remaining Purse</span>
                <span className="font-mono font-extrabold text-orange-400 text-sm">
                  {formatCurrency(selectedTeam.remainingBudget)}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* CREATE / EDIT TEAM MODAL */}
      <Modal
        isOpen={isTeamModalOpen}
        onClose={() => setIsTeamModalOpen(false)}
        title={editingTeam ? `Edit Franchise: ${editingTeam.name}` : 'Create New Franchise Team'}
      >
        <form onSubmit={handleSaveTeam} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Team Name</label>
              <input
                type="text"
                required
                value={teamForm.name}
                onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
                placeholder="e.g. Royal United FC"
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3.5 py-2 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Short Code</label>
              <input
                type="text"
                required
                maxLength={4}
                value={teamForm.shortCode}
                onChange={(e) => setTeamForm({ ...teamForm, shortCode: e.target.value.toUpperCase() })}
                placeholder="RUFC"
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3.5 py-2 text-white text-sm uppercase font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">City</label>
              <input
                type="text"
                value={teamForm.city}
                onChange={(e) => setTeamForm({ ...teamForm, city: e.target.value })}
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3.5 py-2 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Stadium</label>
              <input
                type="text"
                value={teamForm.stadium}
                onChange={(e) => setTeamForm({ ...teamForm, stadium: e.target.value })}
                placeholder="e.g. Crown Stadium"
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3.5 py-2 text-white text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Total Budget ($)</label>
              <input
                type="number"
                min={0}
                value={teamForm.totalBudget}
                onChange={(e) => setTeamForm({ ...teamForm, totalBudget: Number(e.target.value) })}
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3.5 py-2 text-white text-sm font-mono"
              />
            </div>
            {editingTeam ? (
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                  Remaining Purse ($)
                </label>
                <input
                  type="number"
                  min={0}
                  value={teamForm.remainingBudget}
                  onChange={(e) =>
                    setTeamForm({ ...teamForm, remainingBudget: Number(e.target.value) })
                  }
                  className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3.5 py-2 text-white text-sm font-mono"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Max Squad Size</label>
                <input
                  type="number"
                  min={1}
                  max={35}
                  value={teamForm.maxSquadSize}
                  onChange={(e) => setTeamForm({ ...teamForm, maxSquadSize: Number(e.target.value) })}
                  className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3.5 py-2 text-white text-sm font-mono"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Coach</label>
              <input
                type="text"
                value={teamForm.coach}
                onChange={(e) => setTeamForm({ ...teamForm, coach: e.target.value })}
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3.5 py-2 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Owner</label>
              <input
                type="text"
                value={teamForm.owner}
                onChange={(e) => setTeamForm({ ...teamForm, owner: e.target.value })}
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3.5 py-2 text-white text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 items-end">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                Logo Emoji / Image URL
              </label>
              <input
                type="text"
                value={teamForm.logoUrl}
                onChange={(e) => setTeamForm({ ...teamForm, logoUrl: e.target.value })}
                className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3.5 py-2 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                Or Upload Crest (JPG/PNG)
              </label>
              <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-orange-500/50 bg-pitch-dark text-xs text-orange-400 cursor-pointer hover:bg-orange-950/20">
                <Upload className="w-4 h-4" />
                <span className="truncate">{logoFile ? logoFile.name : 'Choose Logo File'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/jpg"
                  className="hidden"
                  onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-pitch-border">
            <Button variant="ghost" type="button" onClick={() => setIsTeamModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={savingTeam}>
              {editingTeam ? 'Save Franchise Changes' : 'Create Franchise'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* CREATE MANAGER MODAL */}
      <Modal
        isOpen={isManagerModalOpen}
        onClose={() => setIsManagerModalOpen(false)}
        title="Assign New Team Manager Account"
      >
        <form onSubmit={handleCreateManager} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Manager Full Name</label>
            <input
              type="text"
              required
              value={managerForm.name}
              onChange={(e) => setManagerForm({ ...managerForm, name: e.target.value })}
              placeholder="e.g. Marco Silva"
              className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3.5 py-2 text-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Login Email</label>
            <input
              type="email"
              required
              value={managerForm.email}
              onChange={(e) => setManagerForm({ ...managerForm, email: e.target.value })}
              placeholder="manager.club@football.league"
              className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3.5 py-2 text-white text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Initial Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={managerForm.password}
              onChange={(e) => setManagerForm({ ...managerForm, password: e.target.value })}
              placeholder="Min 6 characters"
              className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3.5 py-2 text-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Assigned Franchise</label>
            <select
              required
              value={managerForm.teamId}
              onChange={(e) => setManagerForm({ ...managerForm, teamId: e.target.value })}
              className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3.5 py-2 text-white text-sm"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.shortCode})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-pitch-border">
            <Button variant="ghost" type="button" onClick={() => setIsManagerModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={savingManager} icon={Shield}>
              Create Manager Account
            </Button>
          </div>
        </form>
      </Modal>

      {/* RESET MANAGER PASSWORD MODAL */}
      <Modal
        isOpen={Boolean(resetTargetManager)}
        onClose={() => setResetTargetManager(null)}
        title={`Reset Password: ${resetTargetManager?.name}`}
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <p className="text-xs text-slate-400">
            Assign a new password for <span className="font-mono text-white">{resetTargetManager?.email}</span>.
          </p>
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={newManagerPassword}
              onChange={(e) => setNewManagerPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full bg-pitch-dark border border-pitch-border rounded-xl px-3.5 py-2 text-white text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-pitch-border">
            <Button variant="ghost" type="button" onClick={() => setResetTargetManager(null)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Update Password
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

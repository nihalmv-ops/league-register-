import React, { useState, useEffect } from 'react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { StatCardSkeleton } from '../components/common/LoadingSkeleton';
import {
  teamService,
  FranchiseTeam,
  SquadPlayerItem,
} from '../services/teamService';
import { resolveMediaUrl } from '../services/api';

const posShort: Record<string, string> = {
  Goalkeeper: 'GK',
  Defender: 'DEF',
  Midfielder: 'MID',
  Forward: 'FWD',
};

const posBadgeVariant: Record<string, 'yellow' | 'blue' | 'green' | 'red'> = {
  Goalkeeper: 'yellow',
  Defender: 'blue',
  Midfielder: 'green',
  Forward: 'red',
};

const isImageLogo = (logo?: string) =>
  Boolean(logo && (logo.startsWith('http') || logo.startsWith('/uploads')));

export const TeamSquadsPage: React.FC = () => {
  const [teams, setTeams] = useState<FranchiseTeam[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [activeTeam, setActiveTeam] = useState<FranchiseTeam | null>(null);
  const [squadPlayers, setSquadPlayers] = useState<SquadPlayerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadTeams = async () => {
      try {
        setLoading(true);
        const list = await teamService.getFranchises();
        setTeams(list);
        if (list.length > 0) {
          setSelectedTeamId(list[0].id);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load franchises');
      } finally {
        setLoading(false);
      }
    };
    loadTeams();
  }, []);

  useEffect(() => {
    if (!selectedTeamId) return;
    let mounted = true;
    const loadSquad = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await teamService.getTeamSquad(selectedTeamId);
        if (!mounted) return;
        setActiveTeam(data.team);
        setSquadPlayers(data.players);
      } catch (err: any) {
        if (mounted) setError(err.message || 'Failed to load squad');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadSquad();
    return () => {
      mounted = false;
    };
  }, [selectedTeamId]);

  const spentTotal = squadPlayers.reduce((sum, p) => sum + (p.soldPrice || 0), 0);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <span>Team Squads & Purchased Rosters</span>
            <span className="text-xs font-mono text-orange-400 bg-orange-500/10 px-2.5 py-0.5 rounded-md border border-orange-500/20">
              {squadPlayers.length} Players
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Live synchronized rosters built from the player auction and team management database.
          </p>
        </div>

        {/* Team Selector */}
        <div className="flex flex-wrap items-center gap-2">
          {teams.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelectedTeamId(t.id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedTeamId === t.id
                  ? 'bg-football-accent text-slate-950 shadow-pitch-glow'
                  : 'bg-pitch-darker text-slate-300 hover:text-white border border-pitch-border'
              }`}
            >
              <span>{isImageLogo(t.logoUrl) ? '🛡️' : t.logoUrl}</span>
              <span>{t.shortCode}</span>
            </button>
          ))}
        </div>
      </div>

      {error && (
        <Card className="p-6 border-rose-500/40 bg-rose-950/30 text-center space-y-3">
          <p className="text-sm text-rose-300">{error}</p>
          <Button variant="outline" size="sm" onClick={() => setSelectedTeamId((prev) => prev)}>
            Retry
          </Button>
        </Card>
      )}

      {loading && !activeTeam ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        activeTeam && (
          <>
            {/* Team Profile Banner */}
            <Card glow className="bg-gradient-to-r from-pitch-card via-pitch-darker to-slate-900">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-pitch-darkest border border-pitch-border flex items-center justify-center text-3xl shadow-pitch-glow overflow-hidden">
                    {isImageLogo(activeTeam.logoUrl) ? (
                      <img
                        src={resolveMediaUrl(activeTeam.logoUrl)}
                        alt={activeTeam.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      activeTeam.logoUrl || '⚽'
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-black text-white">{activeTeam.name}</h3>
                      <Badge variant="green" size="sm">
                        {activeTeam.shortCode}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 font-mono">
                      Coach: {activeTeam.coach} • Remaining Purse:{' '}
                      <span className="text-orange-400 font-bold">
                        ${activeTeam.remainingBudget.toLocaleString()}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-6 text-xs bg-pitch-darkest/80 px-4 py-2.5 rounded-xl border border-pitch-border">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Roster Capacity</span>
                    <span className="font-bold text-white text-sm font-mono">
                      {squadPlayers.length} / {activeTeam.maxSquadSize}
                    </span>
                  </div>
                  <div className="h-6 w-px bg-pitch-border" />
                  <div>
                    <span className="text-slate-400 block text-[10px]">Squad Valuation</span>
                    <span className="font-bold text-orange-400 text-sm font-mono">
                      ${spentTotal.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-6 w-px bg-pitch-border" />
                  <div>
                    <span className="text-slate-400 block text-[10px]">Avg Rating</span>
                    <span className="font-bold text-amber-400 text-sm font-mono">
                      {squadPlayers.length > 0
                        ? Math.round(
                            squadPlayers.reduce((a, b) => a + b.overallRating, 0) /
                              squadPlayers.length
                          )
                        : '—'}
                    </span>
                  </div>
                </div>
              </div>
            </Card>

            {/* Position Groups */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {(['Goalkeeper', 'Defender', 'Midfielder', 'Forward'] as const).map((pos) => {
                const posPlayers = squadPlayers.filter((p) => p.playingPosition === pos);
                return (
                  <Card key={pos} className="space-y-4">
                    <div className="flex items-center justify-between border-b border-pitch-border pb-3">
                      <div className="flex items-center gap-2">
                        <Badge variant={posBadgeVariant[pos]} size="sm">
                          {posShort[pos]}
                        </Badge>
                        <h4 className="text-sm font-bold text-white">{pos}s</h4>
                      </div>
                      <span className="text-xs font-mono text-slate-400">
                        {posPlayers.length} players
                      </span>
                    </div>

                    {posPlayers.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        No {pos.toLowerCase()}s drafted yet.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {posPlayers.map((player) => (
                          <div
                            key={player.id}
                            className="p-3 rounded-xl bg-pitch-darker/80 border border-pitch-border/80 flex items-center justify-between hover:border-orange-500/30 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={resolveMediaUrl(player.photoUrl)}
                                alt={player.fullName}
                                className="w-10 h-10 rounded-lg object-cover border border-pitch-border bg-pitch-dark shrink-0"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src =
                                    'https://images.unsplash.com/photo-1517466787929-bc90951d0974?auto=format&fit=crop&w=150&q=60';
                                }}
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-bold text-white truncate">
                                    {player.fullName}
                                  </span>
                                  {player.jerseyNumber !== null && (
                                    <span className="text-[10px] font-mono text-slate-400">
                                      #{player.jerseyNumber}
                                    </span>
                                  )}
                                  {player.isCaptain && (
                                    <Badge variant="orange" size="sm">
                                      Captain
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 text-[11px] text-slate-400">
                                  <span>Age: {player.age}</span>
                                  <span>•</span>
                                  <span className="text-orange-400 font-mono">
                                    Sold: ${player.soldPrice.toLocaleString()}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0 ml-2">
                              <span className="text-xs font-bold text-slate-300 font-mono block">
                                OVR {player.overallRating}
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono">
                                {player.registrationId}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          </>
        )
      )}
    </div>
  );
};

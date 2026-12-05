import React, { useState, useEffect, useCallback } from 'react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { SearchBar } from '../components/common/SearchBar';
import { Modal } from '../components/common/Modal';
import { EmptyState } from '../components/common/EmptyState';
import { StatCardSkeleton } from '../components/common/LoadingSkeleton';
import {
  playerService,
  PlayerApplication,
  PlayingPosition,
} from '../services/playerService';
import { resolveMediaUrl } from '../services/api';
import {
  Grid,
  List,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const calculateAge = (dob?: string): number => {
  if (!dob) return 22;
  const birth = new Date(dob);
  if (isNaN(birth.getTime())) return 22;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return Math.max(15, age);
};

export const PlayersPage: React.FC = () => {
  const [players, setPlayers] = useState<PlayerApplication[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [positionFilter, setPositionFilter] = useState<PlayingPosition | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerApplication | null>(null);

  const loadPlayers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await playerService.getPlayers({
        search: searchQuery.trim() || undefined,
        position: positionFilter !== 'ALL' ? positionFilter : undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        page,
        limit: 12,
      });
      setPlayers(res.players);
      setTotalPages(Math.max(1, res.pagination.pages));
      setTotalCount(res.pagination.total);
    } catch (err: any) {
      setError(err.message || 'Failed to load players database');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, positionFilter, statusFilter, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPlayers();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadPlayers]);

  const getPositionBadge = (pos: PlayingPosition) => {
    switch (pos) {
      case 'Goalkeeper':
        return <Badge variant="yellow" size="sm">GK</Badge>;
      case 'Defender':
        return <Badge variant="blue" size="sm">DEF</Badge>;
      case 'Midfielder':
        return <Badge variant="green" size="sm">MID</Badge>;
      case 'Forward':
        return <Badge variant="red" size="sm">FWD</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <Badge variant="green" size="sm" dot>APPROVED</Badge>;
      case 'PENDING':
        return <Badge variant="yellow" size="sm" dot>PENDING</Badge>;
      case 'REJECTED':
        return <Badge variant="red" size="sm">REJECTED</Badge>;
      default:
        return <Badge variant="slate" size="sm">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <span>Players Scouting Database</span>
            <span className="text-xs font-mono text-orange-400 bg-orange-500/10 px-2.5 py-0.5 rounded-md border border-orange-500/20">
              {totalCount} Players
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Search verified candidates, filter by position and clearance status, and inspect profiles.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-pitch-darker p-1 rounded-xl border border-pitch-border">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              viewMode === 'grid'
                ? 'bg-football-accent text-slate-950 shadow-pitch-glow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Grid</span>
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              viewMode === 'table'
                ? 'bg-football-accent text-slate-950 shadow-pitch-glow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Table</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <Card padding="sm" className="bg-pitch-darker/80">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <SearchBar
            value={searchQuery}
            onChange={(val) => {
              setSearchQuery(val);
              setPage(1);
            }}
            placeholder="Search by player name, Registration ID, or email..."
            className="lg:w-80"
          />

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 bg-pitch-dark p-1 rounded-xl border border-pitch-border">
              {(['ALL', 'Goalkeeper', 'Defender', 'Midfielder', 'Forward'] as const).map((pos) => (
                <button
                  key={pos}
                  onClick={() => {
                    setPositionFilter(pos);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    positionFilter === pos
                      ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {pos === 'ALL' ? 'All Pos' : pos.slice(0, 3).toUpperCase()}
                </button>
              ))}
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as any);
                setPage(1);
              }}
              className="bg-pitch-dark border border-pitch-border rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-200 focus:outline-none focus:border-football-accent"
            >
              <option value="ALL">All Statuses</option>
              <option value="APPROVED">Approved Only</option>
              <option value="PENDING">Pending Only</option>
              <option value="REJECTED">Rejected Only</option>
            </select>
          </div>
        </div>
      </Card>

      {error && (
        <Card className="p-6 border-rose-500/40 bg-rose-950/30 text-center space-y-3">
          <p className="text-sm text-rose-300">{error}</p>
          <Button variant="outline" size="sm" onClick={loadPlayers}>
            Retry
          </Button>
        </Card>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
      ) : players.length === 0 ? (
        <EmptyState
          title="No players matched your filters"
          description="Try resetting search terms or filtering across all positions."
          actionText="Clear All Filters"
          onAction={() => {
            setSearchQuery('');
            setPositionFilter('ALL');
            setStatusFilter('ALL');
            setPage(1);
          }}
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {players.map((player) => (
            <Card
              key={player._id}
              hover
              className="flex flex-col justify-between group border-pitch-border hover:border-orange-500/40"
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={resolveMediaUrl(player.photoUrl)}
                      alt={player.fullName}
                      className="w-12 h-12 rounded-xl object-cover border border-pitch-border bg-pitch-darker shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-white group-hover:text-orange-300 transition-colors truncate">
                        {player.fullName}
                      </h3>
                      <p className="text-[11px] text-slate-400 font-mono truncate">
                        {player.registrationId}
                      </p>
                    </div>
                  </div>
                  {getPositionBadge(player.playingPosition)}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs p-2.5 rounded-xl bg-pitch-darker border border-pitch-border mb-3">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Age</span>
                    <span className="font-bold text-white">{calculateAge(player.dateOfBirth)} yrs</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Auction Status</span>
                    <span className="font-bold text-orange-400 uppercase text-[11px]">
                      {player.auctionStatus || 'upcoming'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-pitch-border/70 flex items-center justify-between">
                {getStatusBadge(player.status)}
                <Button variant="ghost" size="sm" onClick={() => setSelectedPlayer(player)}>
                  Inspect
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-pitch-border bg-pitch-darker text-[11px] font-bold text-slate-400 uppercase">
                  <th className="py-3.5 px-4">Player</th>
                  <th className="py-3.5 px-3">Pos</th>
                  <th className="py-3.5 px-3">Age</th>
                  <th className="py-3.5 px-3">Reg ID</th>
                  <th className="py-3.5 px-3">Approval</th>
                  <th className="py-3.5 px-3">Auction Pool</th>
                  <th className="py-3.5 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pitch-border/60 text-slate-300">
                {players.map((p) => (
                  <tr key={p._id} className="hover:bg-pitch-darker/50">
                    <td className="py-3 px-4 flex items-center gap-3">
                      <img
                        src={resolveMediaUrl(p.photoUrl)}
                        alt={p.fullName}
                        className="w-8 h-8 rounded-lg object-cover border border-pitch-border"
                      />
                      <span className="font-bold text-white">{p.fullName}</span>
                    </td>
                    <td className="py-3 px-3">{getPositionBadge(p.playingPosition)}</td>
                    <td className="py-3 px-3">{calculateAge(p.dateOfBirth)}</td>
                    <td className="py-3 px-3 font-mono">{p.registrationId}</td>
                    <td className="py-3 px-3">{getStatusBadge(p.status)}</td>
                    <td className="py-3 px-3 uppercase font-mono text-orange-400">
                      {p.auctionStatus || 'upcoming'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button variant="ghost" size="sm" onClick={() => setSelectedPlayer(p)}>
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-slate-400">
            Page <strong className="text-white">{page}</strong> of{' '}
            <strong className="text-white">{totalPages}</strong> ({totalCount} total)
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              icon={ChevronLeft}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              icon={ChevronRight}
              iconPosition="right"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Player Modal */}
      <Modal
        isOpen={Boolean(selectedPlayer)}
        onClose={() => setSelectedPlayer(null)}
        title="Player Scouting Profile"
      >
        {selectedPlayer && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-4 p-4 rounded-xl bg-pitch-darker border border-pitch-border">
              <img
                src={resolveMediaUrl(selectedPlayer.photoUrl)}
                alt={selectedPlayer.fullName}
                className="w-16 h-16 rounded-2xl object-cover border border-pitch-border"
              />
              <div>
                <h3 className="text-lg font-black text-white">{selectedPlayer.fullName}</h3>
                <p className="text-slate-400 font-mono">{selectedPlayer.registrationId}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  {getPositionBadge(selectedPlayer.playingPosition)}
                  {getStatusBadge(selectedPlayer.status)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-pitch-card border border-pitch-border">
                <span className="text-slate-400 block text-[10px]">Date of Birth</span>
                <span className="font-bold text-white">
                  {new Date(selectedPlayer.dateOfBirth).toLocaleDateString()} ({calculateAge(selectedPlayer.dateOfBirth)} yrs)
                </span>
              </div>
              <div className="p-3 rounded-xl bg-pitch-card border border-pitch-border">
                <span className="text-slate-400 block text-[10px]">Contact</span>
                <span className="font-bold text-white font-mono">{selectedPlayer.phoneNumber}</span>
              </div>
              <div className="p-3 rounded-xl bg-pitch-card border border-pitch-border">
                <span className="text-slate-400 block text-[10px]">Base Price</span>
                <span className="font-bold text-orange-400 font-mono">
                  ${(selectedPlayer.basePrice || 50000).toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-pitch-card border border-pitch-border">
                <span className="text-slate-400 block text-[10px]">Auction Pool Status</span>
                <span className="font-bold text-white uppercase">
                  {selectedPlayer.auctionStatus || 'upcoming'}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

'use client';

import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Ban,
  CheckCircle2,
  Coins,
  Download,
  Eye,
  Gift,
  KeyRound,
  RotateCcw,
  Save,
  Search,
  X,
} from 'lucide-react';
import {
  adminAdjustPlayerCoins,
  AdminDatasetBundle,
  adminFetchPlayerActivity,
  adminGrantPlayerReward,
  adminResetPlayerProgress,
  adminSendPlayerPasswordReset,
  adminToggleUserSuspended,
  adminUpdatePlayerInfo,
} from '@/lib/firebase/service';
import { OUTFIT_LIST } from '@/lib/game/outfits';
import {
  AccountStatus,
  CoinTransactionRecord,
  GameSessionRecord,
  LoginHistoryRecord,
  MissionProgressRecord,
  OutfitId,
  ScoreRecord,
  UserAccountRecord,
  WeaponId,
} from '@/lib/game/types';
import { WEAPON_ORDER, WEAPONS } from '@/lib/game/weapons';
import {
  DEFAULT_AVATAR_URL,
  derivePlayerId,
  formatDuration,
  resolveAccountStatus,
  sanitizeCsvCell,
  toMillis,
} from '@/lib/platform/analytics';

interface AdminPlayersViewProps {
  actor: User;
  data: AdminDatasetBundle;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'ok' | 'err') => void;
}

type SortKey = 'newest' | 'score' | 'coins' | 'games';
type ActivityTab = 'logins' | 'sessions' | 'missions' | 'scores' | 'coins';

interface PlayerActivityState {
  loading: boolean;
  logins: LoginHistoryRecord[];
  sessions: GameSessionRecord[];
  missionProgress: MissionProgressRecord[];
  scores: ScoreRecord[];
  coinTransactions: CoinTransactionRecord[];
}

function formatDateTime(ts: unknown): string {
  const ms = toMillis(ts);
  if (!ms) return '—';
  return new Date(ms).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const AdminPlayersView: React.FC<AdminPlayersViewProps> = ({
  actor,
  data,
  onRefresh,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [sortKey, setSortKey] = useState<SortKey>('newest');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [activityTab, setActivityTab] = useState<ActivityTab>('sessions');
  const [activity, setActivity] = useState<PlayerActivityState>({
    loading: false,
    logins: [],
    sessions: [],
    missionProgress: [],
    scores: [],
    coinTransactions: [],
  });

  // Editable player drawer fields
  const [editUsername, setEditUsername] = useState('');
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editStatus, setEditStatus] = useState<AccountStatus>('active');
  const [coinDelta, setCoinDelta] = useState('100');
  const [coinReason, setCoinReason] = useState('Admin event reward');
  const [rewardWeapon, setRewardWeapon] = useState<WeaponId | ''>('');
  const [rewardOutfit, setRewardOutfit] = useState<OutfitId | ''>('');
  const [rewardBonusCoins, setRewardBonusCoins] = useState('0');
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Confirmation modal state
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    run: () => Promise<void>;
  } | null>(null);

  const profileMap = useMemo(() => new Map(data.profiles.map((p) => [p.uid, p])), [data.profiles]);
  const statsMap = useMemo(() => new Map(data.stats.map((s) => [s.uid, s])), [data.stats]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.users
      .map((u) => {
        const prof = profileMap.get(u.uid);
        const st = statsMap.get(u.uid);
        const status = resolveAccountStatus(u);
        const totalScore = Math.max(st?.totalScore || 0, prof?.bestScore || 0);
        const coins = prof?.coins ?? st?.totalCoins ?? 0;
        const gamesPlayed = Math.max(st?.gamesPlayed || 0, prof?.gamesPlayed || 0);
        const lastActiveMs = Math.max(
          toMillis(st?.lastActiveAt),
          toMillis(u.lastLoginAt),
          toMillis(u.updatedAt),
          toMillis(u.createdAt)
        );
        return {
          user: u,
          profile: prof,
          stats: st,
          status,
          playerId: u.playerId || derivePlayerId(u.uid),
          username: u.username || u.displayName || 'Ranger',
          avatar: u.avatar || DEFAULT_AVATAR_URL,
          totalScore,
          coins,
          gamesPlayed,
          lastActiveMs,
          createdMs: toMillis(u.createdAt),
        };
      })
      .filter((r) => {
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        if (!q) return true;
        return (
          r.username.toLowerCase().includes(q) ||
          (r.user.email || '').toLowerCase().includes(q) ||
          r.playerId.toLowerCase().includes(q) ||
          r.user.uid.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortKey === 'score') return b.totalScore - a.totalScore;
        if (sortKey === 'coins') return b.coins - a.coins;
        if (sortKey === 'games') return b.gamesPlayed - a.gamesPlayed;
        return b.createdMs - a.createdMs;
      });
  }, [data.users, profileMap, statsMap, search, statusFilter, sortKey]);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const selectedRow = useMemo(
    () => rows.find((r) => r.user.uid === selectedUid) || null,
    [rows, selectedUid]
  );

  const openPlayerDetail = async (userRec: UserAccountRecord) => {
    setSelectedUid(userRec.uid);
    setEditUsername(userRec.username || userRec.displayName || 'Ranger');
    setEditDisplayName(userRec.displayName || userRec.username || 'Ranger');
    setEditStatus(resolveAccountStatus(userRec));
    setActivityTab('sessions');
    setActivity((prev) => ({ ...prev, loading: true }));
    try {
      const res = await adminFetchPlayerActivity(userRec.uid);
      setActivity({ loading: false, ...res });
    } catch {
      setActivity({
        loading: false,
        logins: [],
        sessions: [],
        missionProgress: [],
        scores: [],
        coinTransactions: [],
      });
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Player ID',
      'Username',
      'Email',
      'Status',
      'Total Score',
      'Coins',
      'Games Played',
      'Registered',
      'Last Active',
    ];
    const lines = [
      header.map(sanitizeCsvCell).join(','),
      ...rows.map((r) =>
        [
          r.playerId,
          r.username,
          r.user.email,
          r.status,
          r.totalScore,
          r.coins,
          r.gamesPlayed,
          formatDateTime(r.createdMs),
          formatDateTime(r.lastActiveMs),
        ]
          .map(sanitizeCsvCell)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `khmer-warrior-players-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onNotify(`Exported ${rows.length} player records to CSV.`);
  };

  const runConfirmed = async () => {
    if (!confirmAction) return;
    setBusyAction('confirm');
    try {
      await confirmAction.run();
      await onRefresh();
      if (selectedRow) {
        const res = await adminFetchPlayerActivity(selectedRow.user.uid);
        setActivity({ loading: false, ...res });
      }
      setConfirmAction(null);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Admin action failed.', 'err');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-purple-900/50 bg-[#130c22] p-4">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
            <input
              type="search"
              aria-label="Search players"
              placeholder="Search username, email, or KW-ID..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full border border-purple-900/70 bg-[#0a0613] pl-9 pr-3 py-2 text-xs text-stone-100 placeholder:text-stone-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | AccountStatus);
              setPage(1);
            }}
            className="border border-purple-900/70 bg-[#0a0613] px-3 py-2 text-xs text-stone-200 focus:border-amber-400 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="banned">Banned</option>
          </select>

          <select
            aria-label="Sort players"
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            className="border border-purple-900/70 bg-[#0a0613] px-3 py-2 text-xs text-stone-200 focus:border-amber-400 focus:outline-none"
          >
            <option value="newest">Sort: Newest</option>
            <option value="score">Sort: Highest Score</option>
            <option value="coins">Sort: Most Coins</option>
            <option value="games">Sort: Most Games</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 border border-amber-500/60 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500 hover:text-stone-950 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV ({rows.length})
        </button>
      </div>

      {/* Players Table */}
      <div className="overflow-x-auto border border-purple-900/50 bg-[#130c22]">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-purple-900/60 bg-[#0d0818] text-[11px] uppercase tracking-wider text-stone-400">
              <th className="px-4 py-3">Player</th>
              <th className="px-4 py-3">Player ID</th>
              <th className="px-4 py-3">Registered</th>
              <th className="px-4 py-3">Last Active</th>
              <th className="px-4 py-3 text-right">Total Score</th>
              <th className="px-4 py-3 text-right">Coins</th>
              <th className="px-4 py-3 text-right">Games</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-purple-950/60">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-stone-500">
                  No player accounts match your filters yet.
                </td>
              </tr>
            ) : (
              pageRows.map((r) => (
                <tr key={r.user.uid} className="hover:bg-[#19102c] transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={r.avatar}
                        alt={r.username}
                        className="h-8 w-8 shrink-0 border border-purple-700/70 object-cover bg-[#0a0613]"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-stone-100 truncate max-w-[160px]">
                          {r.username}
                        </div>
                        <div className="text-[11px] text-stone-400 truncate max-w-[180px]">
                          {r.user.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-amber-300">{r.playerId}</td>
                  <td className="px-4 py-3 text-stone-400 whitespace-nowrap">
                    {formatDateTime(r.createdMs)}
                  </td>
                  <td className="px-4 py-3 text-stone-400 whitespace-nowrap">
                    {formatDateTime(r.lastActiveMs)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-stone-100">
                    {r.totalScore.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-400">
                    {r.coins.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-stone-200">
                    {r.gamesPlayed}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
                        r.status === 'banned'
                          ? 'border-red-500/60 bg-red-950/60 text-red-300'
                          : r.status === 'inactive'
                          ? 'border-stone-600 bg-stone-900 text-stone-400'
                          : 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openPlayerDetail(r.user)}
                        className="inline-flex items-center gap-1 border border-amber-500/60 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500 hover:text-stone-950 transition-colors cursor-pointer"
                      >
                        <Eye className="h-3 w-3" />
                        Inspect
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({
                            title: r.status === 'banned' ? 'Unban Player Account' : 'Ban Player Account',
                            description:
                              r.status === 'banned'
                                ? `Restore full gameplay and leaderboard access for ${r.username}?`
                                : `Ban ${r.username} (${r.user.email}) from deploying in Khmer Warrior?`,
                            confirmLabel: r.status === 'banned' ? 'Unban Player' : 'Confirm Ban',
                            danger: r.status !== 'banned',
                            run: async () => {
                              await adminToggleUserSuspended(
                                r.user.uid,
                                r.status !== 'banned',
                                actor,
                                r.username
                              );
                              onNotify(
                                r.status === 'banned'
                                  ? `Unbanned ${r.username}.`
                                  : `Banned ${r.username}.`
                              );
                            },
                          })
                        }
                        className={`inline-flex items-center gap-1 border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                          r.status === 'banned'
                            ? 'border-emerald-500/60 text-emerald-300 hover:bg-emerald-500 hover:text-stone-950'
                            : 'border-red-500/60 text-red-300 hover:bg-red-600 hover:text-white'
                        }`}
                      >
                        {r.status === 'banned' ? 'Unban' : 'Ban'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs text-stone-400">
        <span>
          Showing {rows.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
          {Math.min(safePage * pageSize, rows.length)} of {rows.length} players
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="border border-purple-900/70 bg-[#130c22] px-3 py-1.5 text-stone-200 disabled:opacity-40 hover:border-amber-400 cursor-pointer disabled:cursor-not-allowed"
          >
            Prev
          </button>
          <span className="font-mono tabular-nums">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="border border-purple-900/70 bg-[#130c22] px-3 py-1.5 text-stone-200 disabled:opacity-40 hover:border-amber-400 cursor-pointer disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      </div>

      {/* Player Detail Drawer */}
      {selectedRow && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Player details for ${selectedRow.username}`}
          className="fixed inset-0 z-50 flex justify-end bg-black/75"
        >
          <div className="flex h-full w-full max-w-2xl flex-col border-l border-amber-500/40 bg-[#0d0818] shadow-2xl">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-purple-900/60 px-6 py-4 bg-[#130c22]">
              <div className="flex items-center gap-3">
                <img
                  src={selectedRow.avatar}
                  alt={selectedRow.username}
                  className="h-11 w-11 border border-amber-400/70 object-cover"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-2xl font-bold text-stone-100">
                      {selectedRow.username}
                    </h3>
                    <span className="font-mono text-xs text-amber-400">{selectedRow.playerId}</span>
                  </div>
                  <div className="text-xs text-stone-400">{selectedRow.user.email}</div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close player detail"
                onClick={() => setSelectedUid(null)}
                className="flex h-9 w-9 items-center justify-center border border-purple-800 text-stone-300 hover:border-amber-400 hover:text-amber-300 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Game Stats Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="border border-purple-900/50 bg-[#130c22] p-3">
                  <div className="text-[10px] uppercase text-stone-400">Total Score</div>
                  <div className="mt-1 font-mono text-lg font-bold text-stone-100 tabular-nums">
                    {selectedRow.totalScore.toLocaleString()}
                  </div>
                </div>
                <div className="border border-purple-900/50 bg-[#130c22] p-3">
                  <div className="text-[10px] uppercase text-stone-400">Coins</div>
                  <div className="mt-1 font-mono text-lg font-bold text-amber-400 tabular-nums">
                    {selectedRow.coins.toLocaleString()}
                  </div>
                </div>
                <div className="border border-purple-900/50 bg-[#130c22] p-3">
                  <div className="text-[10px] uppercase text-stone-400">Missions Cleared</div>
                  <div className="mt-1 font-mono text-lg font-bold text-emerald-400 tabular-nums">
                    {selectedRow.profile?.completedMissions.length ?? 0} / 5
                  </div>
                </div>
                <div className="border border-purple-900/50 bg-[#130c22] p-3">
                  <div className="text-[10px] uppercase text-stone-400">Playtime</div>
                  <div className="mt-1 font-mono text-lg font-bold text-stone-100 tabular-nums">
                    {formatDuration(selectedRow.stats?.totalPlaytimeSec || 0)}
                  </div>
                </div>
              </div>

              {/* Account Info Edit Form */}
              <div className="border border-purple-900/50 bg-[#130c22] p-4 space-y-3">
                <h4 className="font-display text-lg font-bold tracking-wide text-amber-300">
                  ACCOUNT INFORMATION &amp; ACTIONS
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-stone-400">Username</span>
                    <input
                      type="text"
                      value={editUsername}
                      onChange={(e) => setEditUsername(e.target.value)}
                      className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-1.5 text-stone-100"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-stone-400">Display Name</span>
                    <input
                      type="text"
                      value={editDisplayName}
                      onChange={(e) => setEditDisplayName(e.target.value)}
                      className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-1.5 text-stone-100"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-stone-400">Account Status</span>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as AccountStatus)}
                      className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-1.5 text-stone-100"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="banned">Banned</option>
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={async () => {
                      setBusyAction('save_info');
                      try {
                        await adminUpdatePlayerInfo(actor, selectedRow.user, {
                          username: editUsername,
                          displayName: editDisplayName,
                          status: editStatus,
                        });
                        await onRefresh();
                        onNotify(`Updated account info for ${editUsername}.`);
                      } catch (err) {
                        onNotify(err instanceof Error ? err.message : 'Save failed.', 'err');
                      } finally {
                        setBusyAction(null);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 bg-amber-500 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-amber-400 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Profile
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setConfirmAction({
                        title: 'Send Password Reset Email',
                        description: `Send a Firebase password reset link to ${selectedRow.user.email}?`,
                        confirmLabel: 'Send Reset Email',
                        run: async () => {
                          await adminSendPlayerPasswordReset(actor, selectedRow.user);
                          onNotify(`Password reset email sent to ${selectedRow.user.email}.`);
                        },
                      })
                    }
                    className="inline-flex items-center gap-1.5 border border-purple-700 bg-[#1b1230] px-3 py-1.5 text-xs font-semibold text-stone-200 hover:border-amber-400 cursor-pointer"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-amber-400" />
                    Reset Password
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setConfirmAction({
                        title: 'Reset Player Campaign Progress',
                        description: `Reset missions, coins, armory upgrades, and stats for ${selectedRow.username} back to defaults? This cannot be undone.`,
                        confirmLabel: 'Reset Progress',
                        danger: true,
                        run: async () => {
                          await adminResetPlayerProgress(
                            actor,
                            selectedRow.user.uid,
                            selectedRow.username
                          );
                          onNotify(`Reset progress for ${selectedRow.username}.`);
                        },
                      })
                    }
                    className="inline-flex items-center gap-1.5 border border-red-500/60 bg-red-950/40 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-600 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Progress
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setConfirmAction({
                        title:
                          selectedRow.status === 'banned'
                            ? 'Unban Player Account'
                            : 'Ban Player Account',
                        description:
                          selectedRow.status === 'banned'
                            ? `Restore account access for ${selectedRow.username}?`
                            : `Ban ${selectedRow.username} from playing Khmer Warrior?`,
                        confirmLabel: selectedRow.status === 'banned' ? 'Unban' : 'Ban Account',
                        danger: selectedRow.status !== 'banned',
                        run: async () => {
                          await adminToggleUserSuspended(
                            selectedRow.user.uid,
                            selectedRow.status !== 'banned',
                            actor,
                            selectedRow.username
                          );
                          onNotify(
                            selectedRow.status === 'banned'
                              ? `Unbanned ${selectedRow.username}.`
                              : `Banned ${selectedRow.username}.`
                          );
                        },
                      })
                    }
                    className="inline-flex items-center gap-1.5 border border-red-500/60 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-600 hover:text-white cursor-pointer"
                  >
                    {selectedRow.status === 'banned' ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        Unban Account
                      </>
                    ) : (
                      <>
                        <Ban className="h-3.5 w-3.5" />
                        Ban Account
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Coins & Rewards Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border border-purple-900/50 bg-[#130c22] p-4 space-y-2.5 text-xs">
                  <div className="flex items-center gap-1.5 font-display text-base font-bold text-amber-300">
                    <Coins className="h-4 w-4" />
                    ADJUST COINS
                  </div>
                  <input
                    type="number"
                    aria-label="Coin amount"
                    value={coinDelta}
                    onChange={(e) => setCoinDelta(e.target.value)}
                    className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-1.5 font-mono text-stone-100"
                  />
                  <input
                    type="text"
                    aria-label="Coin adjustment reason"
                    value={coinReason}
                    onChange={(e) => setCoinReason(e.target.value)}
                    placeholder="Reason for audit log"
                    className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-1.5 text-stone-100"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const amount = Math.abs(Number(coinDelta) || 0);
                        if (amount <= 0) return;
                        setConfirmAction({
                          title: `Grant +${amount} Coins`,
                          description: `Add ${amount} coins to ${selectedRow.username}? Reason: ${coinReason}`,
                          confirmLabel: 'Grant Coins',
                          run: async () => {
                            await adminAdjustPlayerCoins(
                              actor,
                              selectedRow.user.uid,
                              selectedRow.username,
                              amount,
                              coinReason
                            );
                            onNotify(`Granted +${amount} coins to ${selectedRow.username}.`);
                          },
                        });
                      }}
                      className="flex-1 bg-emerald-600 py-1.5 font-bold text-white hover:bg-emerald-500 cursor-pointer"
                    >
                      + Grant
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const amount = Math.abs(Number(coinDelta) || 0);
                        if (amount <= 0) return;
                        setConfirmAction({
                          title: `Remove -${amount} Coins`,
                          description: `Deduct ${amount} coins from ${selectedRow.username}? Reason: ${coinReason}`,
                          confirmLabel: 'Remove Coins',
                          danger: true,
                          run: async () => {
                            await adminAdjustPlayerCoins(
                              actor,
                              selectedRow.user.uid,
                              selectedRow.username,
                              -amount,
                              coinReason
                            );
                            onNotify(`Deducted ${amount} coins from ${selectedRow.username}.`);
                          },
                        });
                      }}
                      className="flex-1 bg-red-600 py-1.5 font-bold text-white hover:bg-red-500 cursor-pointer"
                    >
                      - Remove
                    </button>
                  </div>
                </div>

                <div className="border border-purple-900/50 bg-[#130c22] p-4 space-y-2.5 text-xs">
                  <div className="flex items-center gap-1.5 font-display text-base font-bold text-amber-300">
                    <Gift className="h-4 w-4" />
                    GRANT REWARD
                  </div>
                  <select
                    aria-label="Grant weapon"
                    value={rewardWeapon}
                    onChange={(e) => setRewardWeapon(e.target.value as WeaponId | '')}
                    className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-1.5 text-stone-100"
                  >
                    <option value="">No weapon</option>
                    {WEAPON_ORDER.map((w) => (
                      <option key={w} value={w}>
                        Unlock {WEAPONS[w].name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Grant outfit"
                    value={rewardOutfit}
                    onChange={(e) => setRewardOutfit(e.target.value as OutfitId | '')}
                    className="w-full border border-purple-900/70 bg-[#0a0613] px-2.5 py-1.5 text-stone-100"
                  >
                    <option value="">No uniform</option>
                    {OUTFIT_LIST.map((o) => (
                      <option key={o.id} value={o.id}>
                        Unlock {o.name}
                      </option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={0}
                      aria-label="Bonus coins"
                      value={rewardBonusCoins}
                      onChange={(e) => setRewardBonusCoins(e.target.value)}
                      placeholder="Bonus coins"
                      className="w-24 border border-purple-900/70 bg-[#0a0613] px-2 py-1.5 font-mono text-stone-100"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const bonus = Math.max(0, Number(rewardBonusCoins) || 0);
                        if (!rewardWeapon && !rewardOutfit && bonus <= 0) return;
                        setConfirmAction({
                          title: 'Grant Reward Package',
                          description: `Grant selected items/coins to ${selectedRow.username}?`,
                          confirmLabel: 'Confirm Grant',
                          run: async () => {
                            await adminGrantPlayerReward(
                              actor,
                              selectedRow.user.uid,
                              selectedRow.username,
                              {
                                weaponId: rewardWeapon || undefined,
                                outfitId: rewardOutfit || undefined,
                                bonusCoins: bonus,
                              }
                            );
                            setRewardWeapon('');
                            setRewardOutfit('');
                            setRewardBonusCoins('0');
                            onNotify(`Granted reward to ${selectedRow.username}.`);
                          },
                        });
                      }}
                      className="flex-1 bg-amber-500 py-1.5 font-bold text-stone-950 hover:bg-amber-400 cursor-pointer"
                    >
                      Grant Reward
                    </button>
                  </div>
                </div>
              </div>

              {/* Player Activity History Tabs */}
              <div className="border border-purple-900/50 bg-[#130c22] p-4">
                <h4 className="font-display text-lg font-bold tracking-wide text-amber-300">
                  PLAYER ACTIVITY HISTORY
                </h4>
                <div className="mt-3 flex flex-wrap gap-1.5 border-b border-purple-900/60 pb-3">
                  {(
                    [
                      ['sessions', `Game Sessions (${activity.sessions.length})`],
                      ['logins', `Login History (${activity.logins.length})`],
                      ['missions', `Missions (${activity.missionProgress.length})`],
                      ['scores', `Scores (${activity.scores.length})`],
                      ['coins', `Coin Ledger (${activity.coinTransactions.length})`],
                    ] as [ActivityTab, string][]
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActivityTab(id)}
                      className={`px-2.5 py-1 text-[11px] font-semibold border cursor-pointer ${
                        activityTab === id
                          ? 'border-amber-400 bg-amber-500 text-stone-950 font-bold'
                          : 'border-purple-900/60 bg-[#0a0613] text-stone-300 hover:border-amber-500/50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {activity.loading ? (
                  <p className="py-6 text-center text-xs text-stone-400">Loading activity logs...</p>
                ) : (
                  <div className="mt-3 space-y-2 text-xs max-h-64 overflow-y-auto">
                    {activityTab === 'sessions' &&
                      (activity.sessions.length === 0 ? (
                        <p className="py-4 text-center text-stone-500">No recorded sessions yet.</p>
                      ) : (
                        activity.sessions.map((s) => (
                          <div
                            key={s.id}
                            className="flex items-center justify-between border border-purple-950 bg-[#0a0613] px-3 py-2"
                          >
                            <div>
                              <span className="font-semibold text-stone-100">
                                M{s.missionId} · {s.missionName}
                              </span>
                              <div className="text-[11px] text-stone-400">
                                {s.outcome.toUpperCase()} · {formatDuration(s.durationSec)} ·{' '}
                                {s.weaponId} · {s.deviceType}
                              </div>
                            </div>
                            <div className="text-right font-mono tabular-nums">
                              <div className="text-amber-300 font-bold">
                                {s.score.toLocaleString()} pts
                              </div>
                              <div className="text-[11px] text-stone-500">
                                {formatDateTime(s.createdAt)}
                              </div>
                            </div>
                          </div>
                        ))
                      ))}

                    {activityTab === 'logins' &&
                      (activity.logins.length === 0 ? (
                        <p className="py-4 text-center text-stone-500">No login records yet.</p>
                      ) : (
                        activity.logins.map((l) => (
                          <div
                            key={l.id}
                            className="flex items-center justify-between border border-purple-950 bg-[#0a0613] px-3 py-2"
                          >
                            <div>
                              <span className="font-semibold text-stone-100 uppercase">
                                {l.provider}
                              </span>
                              <span className="ml-2 text-stone-400">{l.deviceType}</span>
                            </div>
                            <span className="text-stone-400">{formatDateTime(l.createdAt)}</span>
                          </div>
                        ))
                      ))}

                    {activityTab === 'missions' &&
                      (activity.missionProgress.length === 0 ? (
                        <p className="py-4 text-center text-stone-500">
                          No mission progress recorded yet.
                        </p>
                      ) : (
                        activity.missionProgress.map((mp) => (
                          <div
                            key={mp.id}
                            className="flex items-center justify-between border border-purple-950 bg-[#0a0613] px-3 py-2"
                          >
                            <div>
                              <div className="font-semibold text-stone-100">
                                Mission {mp.missionId} · {mp.missionName}
                              </div>
                              <div className="text-[11px] text-stone-400">
                                {mp.completions} clears / {mp.attempts} attempts · {mp.deaths} deaths
                              </div>
                            </div>
                            <div className="text-right font-mono tabular-nums text-amber-300">
                              Best {mp.bestScore.toLocaleString()}
                            </div>
                          </div>
                        ))
                      ))}

                    {activityTab === 'scores' &&
                      (activity.scores.length === 0 ? (
                        <p className="py-4 text-center text-stone-500">No score history yet.</p>
                      ) : (
                        activity.scores.map((sc) => (
                          <div
                            key={sc.id}
                            className="flex items-center justify-between border border-purple-950 bg-[#0a0613] px-3 py-2"
                          >
                            <div>
                              <span className="font-semibold text-stone-100">
                                M{sc.missionId} · {sc.missionName}
                              </span>
                              <div className="text-[11px] text-stone-400">
                                {sc.kills} kills · {formatDuration(sc.clearTimeSec)}
                              </div>
                            </div>
                            <div className="text-right font-mono tabular-nums">
                              <div className="font-bold text-amber-300">
                                {sc.score.toLocaleString()}
                              </div>
                              <div className="text-[11px] text-stone-500">
                                {formatDateTime(sc.createdAt)}
                              </div>
                            </div>
                          </div>
                        ))
                      ))}

                    {activityTab === 'coins' &&
                      (activity.coinTransactions.length === 0 ? (
                        <p className="py-4 text-center text-stone-500">
                          No coin transactions recorded yet.
                        </p>
                      ) : (
                        activity.coinTransactions.map((tx) => (
                          <div
                            key={tx.id}
                            className="flex items-center justify-between border border-purple-950 bg-[#0a0613] px-3 py-2"
                          >
                            <div>
                              <div className="font-semibold text-stone-100">{tx.reason}</div>
                              <div className="text-[11px] text-stone-500">
                                {tx.type} · {formatDateTime(tx.createdAt)}
                              </div>
                            </div>
                            <div className="text-right font-mono tabular-nums">
                              <div
                                className={`font-bold ${
                                  tx.amount >= 0 ? 'text-emerald-400' : 'text-red-400'
                                }`}
                              >
                                {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                              </div>
                              <div className="text-[11px] text-stone-500">
                                Bal {tx.balanceAfter.toLocaleString()}
                              </div>
                            </div>
                          </div>
                        ))
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={confirmAction.title}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4"
        >
          <div className="w-full max-w-md border border-amber-500/50 bg-[#130c22] p-6 shadow-2xl">
            <h3 className="font-display text-2xl font-bold text-stone-100">
              {confirmAction.title}
            </h3>
            <p className="mt-2 text-xs text-stone-300 leading-relaxed">
              {confirmAction.description}
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => setConfirmAction(null)}
                className="border border-purple-800 px-4 py-2 text-xs font-semibold text-stone-300 hover:border-amber-400 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={runConfirmed}
                className={`px-4 py-2 text-xs font-bold cursor-pointer ${
                  confirmAction.danger
                    ? 'bg-red-600 text-white hover:bg-red-500'
                    : 'bg-amber-500 text-stone-950 hover:bg-amber-400'
                }`}
              >
                {busyAction ? 'Applying...' : confirmAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

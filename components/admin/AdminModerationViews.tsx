'use client';

import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { CheckCircle2, Flag, ShieldAlert, Trash2 } from 'lucide-react';
import {
  AdminDatasetBundle,
  adminDeleteLeaderboardEntry,
  adminResolveReport,
  adminToggleLeaderboardFlag,
} from '@/lib/firebase/service';
import { ReportRecord } from '@/lib/game/types';
import {
  DEFAULT_AVATAR_URL,
  filterLeaderboardByPeriod,
  formatDuration,
  LeaderboardPeriod,
  toMillis,
} from '@/lib/platform/analytics';

interface ModerationViewProps {
  actor: User;
  data: AdminDatasetBundle;
  nowTick: number;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'ok' | 'err') => void;
}

export const AdminLeaderboardView: React.FC<ModerationViewProps> = ({
  actor,
  data,
  nowTick,
  onRefresh,
  onNotify,
}) => {
  const [period, setPeriod] = useState<LeaderboardPeriod>('all');
  const [missionFilter, setMissionFilter] = useState<number | 'all'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(
    () => filterLeaderboardByPeriod(data.leaderboard, period, missionFilter, nowTick, true),
    [data.leaderboard, period, missionFilter, nowTick]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-purple-900/50 bg-[#130c22] p-4">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Leaderboard timeframe">
          {(
            [
              ['daily', 'Daily'],
              ['weekly', 'Weekly'],
              ['monthly', 'Monthly'],
              ['all', 'All Time'],
            ] as [LeaderboardPeriod, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPeriod(id)}
              className={`px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                period === id
                  ? 'border-amber-400 bg-amber-500 text-stone-950 font-bold'
                  : 'border-purple-900/60 bg-[#0a0613] text-stone-300 hover:border-amber-500/50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter leaderboard by mission"
          value={missionFilter}
          onChange={(e) =>
            setMissionFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
          }
          className="border border-purple-900/70 bg-[#0a0613] px-3 py-1.5 text-xs text-stone-200"
        >
          <option value="all">All Missions</option>
          {[1, 2, 3, 4, 5].map((m) => (
            <option key={m} value={m}>
              Mission {m}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto border border-purple-900/50 bg-[#130c22]">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-purple-900/60 bg-[#0d0818] text-[11px] uppercase tracking-wider text-stone-400">
              <th className="px-4 py-3">Rank</th>
              <th className="px-4 py-3">Player</th>
              <th className="px-4 py-3">Mission</th>
              <th className="px-4 py-3 text-right">Score</th>
              <th className="px-4 py-3 text-right">Kills</th>
              <th className="px-4 py-3 text-right">Clear Time</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Moderation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-purple-950/60">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-stone-500">
                  No leaderboard scores match this timeframe yet.
                </td>
              </tr>
            ) : (
              filtered.map((entry, idx) => (
                <tr
                  key={entry.id}
                  className={entry.flagged ? 'bg-red-950/20' : 'hover:bg-[#19102c]'}
                >
                  <td className="px-4 py-3 font-mono font-bold text-amber-400">#{idx + 1}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={entry.avatar || DEFAULT_AVATAR_URL}
                        alt={entry.displayName}
                        className="h-7 w-7 border border-purple-800 object-cover"
                      />
                      <span className="font-semibold text-stone-100">{entry.displayName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-stone-300">
                    M{entry.missionId} · {entry.missionName}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-amber-300">
                    {entry.score.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-stone-200">
                    {entry.kills}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-stone-400">
                    {formatDuration(entry.clearTimeSec)}
                  </td>
                  <td className="px-4 py-3">
                    {entry.flagged ? (
                      <span className="inline-flex border border-red-500/60 bg-red-950/60 px-2 py-0.5 text-[10px] font-bold uppercase text-red-300">
                        Flagged
                      </span>
                    ) : (
                      <span className="inline-flex border border-emerald-500/50 bg-emerald-950/50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                        Verified
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === entry.id}
                        onClick={async () => {
                          setBusyId(entry.id);
                          try {
                            await adminToggleLeaderboardFlag(actor, entry, !entry.flagged);
                            await onRefresh();
                            onNotify(
                              entry.flagged
                                ? `Cleared flag on ${entry.displayName}'s score.`
                                : `Flagged ${entry.displayName}'s score.`
                            );
                          } catch (err) {
                            onNotify(err instanceof Error ? err.message : 'Action failed.', 'err');
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1 border border-amber-500/60 px-2 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500 hover:text-stone-950 cursor-pointer"
                      >
                        <Flag className="h-3 w-3" />
                        {entry.flagged ? 'Unflag' : 'Flag'}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === entry.id}
                        onClick={async () => {
                          setBusyId(entry.id);
                          try {
                            await adminDeleteLeaderboardEntry(entry.id, actor);
                            await onRefresh();
                            onNotify(`Deleted leaderboard entry for ${entry.displayName}.`);
                          } catch (err) {
                            onNotify(err instanceof Error ? err.message : 'Delete failed.', 'err');
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        aria-label={`Delete score by ${entry.displayName}`}
                        className="inline-flex items-center gap-1 border border-red-500/60 px-2 py-1 text-[11px] font-semibold text-red-300 hover:bg-red-600 hover:text-white cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminReportsView: React.FC<ModerationViewProps> = ({
  actor,
  data,
  onRefresh,
  onNotify,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | ReportRecord['status']>('all');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const reports = useMemo(() => {
    return [...data.reports]
      .filter((r) => statusFilter === 'all' || r.status === statusFilter)
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  }, [data.reports, statusFilter]);

  const handleUpdateStatus = async (
    reportId: string,
    status: 'investigating' | 'resolved' | 'dismissed'
  ) => {
    const report = data.reports.find((r) => r.id === reportId);
    if (!report) return;
    setBusyId(reportId);
    try {
      await adminResolveReport(actor, report, status, notes[reportId] ?? report.resolutionNote ?? '');
      await onRefresh();
      onNotify(`Report marked as ${status}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update report.', 'err');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-purple-900/50 bg-[#130c22] p-4">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="h-5 w-5 text-red-400" />
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-stone-100">
              PLAYER REPORTS &amp; MODERATION QUEUE
            </h2>
            <p className="text-xs text-stone-400">
              Every resolution writes an immutable entry to admin_logs
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'open', 'investigating', 'resolved', 'dismissed'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 text-xs font-semibold uppercase border cursor-pointer ${
                statusFilter === s
                  ? 'border-amber-400 bg-amber-500 text-stone-950 font-bold'
                  : 'border-purple-900/60 bg-[#0a0613] text-stone-300 hover:border-amber-500/50'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {reports.length === 0 ? (
        <div className="border border-purple-900/50 bg-[#130c22] py-14 text-center text-xs text-stone-500">
          No reports in this moderation queue.
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((r) => (
            <div key={r.id} className="border border-purple-900/50 bg-[#130c22] p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="border border-red-500/50 bg-red-950/50 px-2 py-0.5 text-[10px] font-bold uppercase text-red-300">
                    {r.category}
                  </span>
                  <span className="font-semibold text-stone-100">
                    Target: {r.targetUsername}
                  </span>
                  <span className="text-stone-500">Reported by {r.reporterUsername}</span>
                </div>
                <span className="font-mono text-[11px] uppercase text-amber-300">{r.status}</span>
              </div>

              <p className="text-stone-300 leading-relaxed">{r.reason}</p>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  aria-label="Resolution note"
                  placeholder="Add resolution note..."
                  value={notes[r.id] ?? r.resolutionNote ?? ''}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [r.id]: e.target.value }))}
                  className="flex-1 min-w-[200px] border border-purple-900/70 bg-[#0a0613] px-3 py-1.5 text-stone-100"
                />
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => handleUpdateStatus(r.id, 'investigating')}
                  className="border border-amber-500/60 px-3 py-1.5 font-semibold text-amber-300 hover:bg-amber-500 hover:text-stone-950 cursor-pointer"
                >
                  Investigate
                </button>
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => handleUpdateStatus(r.id, 'resolved')}
                  className="inline-flex items-center gap-1 bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Resolve
                </button>
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => handleUpdateStatus(r.id, 'dismissed')}
                  className="border border-stone-700 px-3 py-1.5 font-semibold text-stone-400 hover:border-red-500 hover:text-red-300 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

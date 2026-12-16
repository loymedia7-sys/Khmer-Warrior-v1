'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  Ban,
  Clock,
  Coins,
  Flag,
  Gamepad2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import { getLocalizedMission } from '@/lib/i18n/translations';
import { AdminDatasetBundle } from '@/lib/firebase/service';
import { LivePlayerRecord } from '@/lib/game/types';
import {
  buildDailySeries,
  computeMissionAnalytics,
  computeOverviewMetrics,
  DateFilterPreset,
  formatDuration,
  getDateRangeBounds,
  mergeCatalogs,
} from '@/lib/platform/analytics';
import { DailyLineChart, HorizontalBarChart } from './AdminCharts';

interface AdminOverviewViewProps {
  data: AdminDatasetBundle;
  livePlayers: LivePlayerRecord[];
  nowTick: number;
}

export const AdminOverviewView: React.FC<AdminOverviewViewProps> = ({
  data,
  livePlayers,
  nowTick,
}) => {
  const { locale, t } = useLanguage();
  const [preset, setPreset] = useState<DateFilterPreset>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const datePresets: { id: DateFilterPreset; label: string }[] = [
    { id: 'today', label: t.admin.overview.today },
    { id: 'yesterday', label: t.admin.overview.yesterday },
    { id: '7d', label: t.admin.overview.last7d },
    { id: '30d', label: t.admin.overview.last30d },
    { id: 'month', label: t.admin.overview.thisMonth },
    { id: 'all', label: t.admin.overview.allTime },
    { id: 'custom', label: t.admin.overview.custom },
  ];

  const bounds = useMemo(
    () => getDateRangeBounds(preset, customStart, customEnd, nowTick),
    [preset, customStart, customEnd, nowTick]
  );

  const metrics = useMemo(
    () =>
      computeOverviewMetrics({
        users: data.users,
        stats: data.stats,
        livePlayers,
        sessions: data.sessions,
        missionProgress: data.missionProgress,
        coinTransactions: data.coinTransactions,
        startMs: bounds.startMs,
        endMs: bounds.endMs,
        nowMs: nowTick,
      }),
    [data, livePlayers, bounds, nowTick]
  );

  const dailyDays = preset === '30d' || preset === 'month' || preset === 'all' ? 14 : 7;
  const dailySeries = useMemo(
    () =>
      buildDailySeries({
        users: data.users,
        sessions: data.sessions,
        days: dailyDays,
        nowMs: nowTick,
      }),
    [data.users, data.sessions, dailyDays, nowTick]
  );

  const missionRows = useMemo(() => {
    const merged = mergeCatalogs(
      data.missionOverrides,
      data.weaponOverrides,
      data.outfitOverrides
    );
    return computeMissionAnalytics(merged.missions, data.sessions, data.missionProgress);
  }, [data]);

  const kpis = [
    {
      id: 'totalPlayers',
      label: t.admin.overview.totalPlayers,
      value: metrics.totalPlayers.toLocaleString(),
      sub: `${metrics.newPlayersInRange} in filter`,
      icon: Users,
      accent: 'text-amber-400',
    },
    {
      id: 'onlinePlayers',
      label: t.admin.overview.onlinePlayers,
      value: metrics.onlinePlayers.toLocaleString(),
      sub: '45s live heartbeat',
      icon: Activity,
      accent: 'text-emerald-400',
    },
    {
      id: 'newPlayersToday',
      label: t.admin.overview.newPlayersToday,
      value: metrics.newPlayersToday.toLocaleString(),
      sub: t.admin.overview.today,
      icon: UserPlus,
      accent: 'text-amber-300',
    },
    {
      id: 'totalGamesPlayed',
      label: t.admin.overview.totalGamesPlayed,
      value: metrics.totalGamesPlayed.toLocaleString(),
      sub: `${t.admin.overview.avgPlaytime}: ${formatDuration(metrics.avgPlaytimeSec)}`,
      icon: Gamepad2,
      accent: 'text-purple-300',
    },
    {
      id: 'totalPlaytime',
      label: t.admin.overview.totalPlaytime,
      value: formatDuration(metrics.totalPlaytimeSec),
      sub: t.admin.overview.totalPlaytime,
      icon: Clock,
      accent: 'text-amber-400',
    },
    {
      id: 'totalCoinsEarned',
      label: t.admin.overview.totalCoinsEarned,
      value: metrics.totalCoinsEarned.toLocaleString(),
      sub: t.common.coins,
      icon: Coins,
      accent: 'text-yellow-400',
    },
    {
      id: 'missionsCompleted',
      label: t.admin.overview.missionsCompleted,
      value: metrics.missionsCompleted.toLocaleString(),
      sub: t.missionsModal.cleared,
      icon: Flag,
      accent: 'text-emerald-400',
    },
    {
      id: 'bannedPlayers',
      label: t.admin.overview.bannedPlayers,
      value: metrics.bannedPlayers.toLocaleString(),
      sub: t.admin.settings.restricted,
      icon: Ban,
      accent: 'text-red-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Date Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-purple-900/50 bg-[#130c22] p-4">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Date range filter">
          {datePresets.map((item) => {
            const active = preset === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setPreset(item.id)}
                className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-amber-400 bg-amber-500 text-stone-950 font-bold'
                    : 'border-purple-900/60 bg-[#0c0716] text-stone-300 hover:border-amber-500/50 hover:text-amber-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {preset === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1.5 text-stone-400">
              {t.admin.overview.from}
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="border border-purple-800/70 bg-[#0a0613] px-2.5 py-1 text-stone-100"
              />
            </label>
            <label className="flex items-center gap-1.5 text-stone-400">
              {t.admin.overview.to}
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="border border-purple-800/70 bg-[#0a0613] px-2.5 py-1 text-stone-100"
              />
            </label>
          </div>
        )}
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.id}
              className="border border-purple-900/50 bg-[#130c22] p-5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                  {kpi.label}
                </span>
                <Icon className={`h-4 w-4 ${kpi.accent}`} />
              </div>
              <div className="mt-3 font-mono text-3xl font-bold tabular-nums text-stone-100">
                {kpi.value}
              </div>
              <div className="mt-1 text-xs text-stone-500">{kpi.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Engagement Strip: DAU / WAU / MAU / Avg Playtime / Retention */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 border border-purple-900/50 bg-[#130c22] p-4">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-stone-400">
            {t.admin.overview.dau}
          </div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-300">
            {metrics.dau.toLocaleString()}
          </div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-wider text-stone-400">
            {t.admin.overview.wau}
          </div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-300">
            {metrics.wau.toLocaleString()}
          </div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-wider text-stone-400">
            {t.admin.overview.mau}
          </div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-300">
            {metrics.mau.toLocaleString()}
          </div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-wider text-stone-400">
            {t.admin.overview.avgPlaytime}
          </div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-stone-100">
            {formatDuration(metrics.avgPlaytimeSec)}
          </div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-wider text-stone-400">
            {t.admin.overview.retention}
          </div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-400">
            {metrics.retentionPercent}%
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <DailyLineChart
          title={t.admin.overview.chartSessionsTitle}
          subtitle={`${dailyDays}d · Cloud Firestore`}
          data={dailySeries}
          series={[
            { key: 'sessions', label: 'Daily Sessions', color: '#eab308' },
            { key: 'registrations', label: 'New Registrations', color: '#dc2626' },
            { key: 'activePlayers', label: 'Active Players', color: '#a855f7' },
          ]}
        />

        <HorizontalBarChart
          title={t.admin.overview.chartMissionsTitle}
          subtitle={t.nav.missions}
          barColor="#eab308"
          items={missionRows.map((m) => ({
            id: String(m.missionId),
            label: `${m.code} · ${getLocalizedMission(locale, m.missionId, m).name}`,
            sublabel: `${m.completionRate}%`,
            value: m.plays,
            valueLabel: `${m.plays}`,
          }))}
          emptyMessage="No mission runs recorded yet."
        />
      </div>
    </div>
  );
};

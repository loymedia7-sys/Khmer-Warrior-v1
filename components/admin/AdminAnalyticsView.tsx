'use client';

import React, { useMemo } from 'react';
import { AdminDatasetBundle } from '@/lib/firebase/service';
import {
  buildDailySeries,
  computeMissionAnalytics,
  computeOutfitUsage,
  computeWeaponUsage,
  formatDuration,
  mergeCatalogs,
} from '@/lib/platform/analytics';
import { DailyLineChart, HorizontalBarChart } from './AdminCharts';

interface AdminAnalyticsViewProps {
  data: AdminDatasetBundle;
  nowTick: number;
}

export const AdminAnalyticsView: React.FC<AdminAnalyticsViewProps> = ({ data, nowTick }) => {
  const merged = useMemo(
    () => mergeCatalogs(data.missionOverrides, data.weaponOverrides, data.outfitOverrides),
    [data.missionOverrides, data.weaponOverrides, data.outfitOverrides]
  );

  const missionRows = useMemo(
    () => computeMissionAnalytics(merged.missions, data.sessions, data.missionProgress),
    [merged.missions, data.sessions, data.missionProgress]
  );

  const weaponUsage = useMemo(
    () => computeWeaponUsage(data.stats, data.sessions),
    [data.stats, data.sessions]
  );

  const outfitUsage = useMemo(
    () => computeOutfitUsage(data.stats, data.sessions),
    [data.stats, data.sessions]
  );

  const dailySeries = useMemo(
    () =>
      buildDailySeries({
        users: data.users,
        sessions: data.sessions,
        days: 14,
        nowMs: nowTick,
      }),
    [data.users, data.sessions, nowTick]
  );

  const progressionDistribution = useMemo(() => {
    const buckets = [1, 2, 3, 4, 5].map((lvl) => ({
      id: `m-${lvl}`,
      label: `Reached Mission ${lvl}`,
      value: data.profiles.filter(
        (p) => Math.max(p.currentMission, ...p.completedMissions, 1) >= lvl
      ).length,
    }));
    return buckets;
  }, [data.profiles]);

  return (
    <div className="space-y-6">
      {/* Mission Performance & Difficulty Balance Table */}
      <section className="border border-purple-900/50 bg-[#130c22]">
        <div className="border-b border-purple-900/60 px-5 py-4">
          <h2 className="font-display text-2xl font-bold tracking-wide text-stone-100">
            MISSION TELEMETRY &amp; COMPLETION RATES
          </h2>
          <p className="text-xs text-stone-400">
            Live gameplay performance across all 5 campaign operations
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-purple-900/60 bg-[#0d0818] text-[11px] uppercase tracking-wider text-stone-400">
                <th className="px-4 py-3">Mission</th>
                <th className="px-4 py-3 text-right">Plays</th>
                <th className="px-4 py-3 text-right">Clears</th>
                <th className="px-4 py-3 text-right">Clear Rate</th>
                <th className="px-4 py-3 text-right">Death Rate</th>
                <th className="px-4 py-3 text-right">Abandon Rate</th>
                <th className="px-4 py-3 text-right">Avg Duration</th>
                <th className="px-4 py-3 text-right">Top Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-950/60">
              {missionRows.map((m) => (
                <tr key={m.missionId} className="hover:bg-[#19102c]">
                  <td className="px-4 py-3">
                    <span className="font-mono font-bold text-amber-400">{m.code}</span>{' '}
                    <span className="font-semibold text-stone-100">{m.name}</span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-stone-200">
                    {m.plays}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-400">
                    {m.completions}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-300">
                    {m.completionRate}%
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-red-400">
                    {m.deathRate}%
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-stone-400">
                    {m.abandonmentRate}%
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-stone-300">
                    {formatDuration(m.avgDurationSec)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-amber-300">
                    {m.bestScore.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Weapon & Outfit Usage Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <HorizontalBarChart
          title="WEAPON USAGE DISTRIBUTION"
          subtitle="Recorded primary weapons across player runs"
          barColor="#eab308"
          items={weaponUsage.map((w) => ({
            id: w.weaponId,
            label: w.name,
            value: w.count,
            valueLabel: `${w.count} runs`,
          }))}
          emptyMessage="No weapon telemetry recorded yet."
        />

        <HorizontalBarChart
          title="UNIFORM & OUTFIT USAGE"
          subtitle="Equipped Khmer tactical uniforms in completed runs"
          barColor="#a855f7"
          items={outfitUsage.map((o) => ({
            id: o.outfitId,
            label: o.name,
            value: o.count,
            valueLabel: `${o.count} runs`,
          }))}
          emptyMessage="No uniform telemetry recorded yet."
        />
      </div>

      {/* Progression Funnel & Daily Engagement */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <HorizontalBarChart
          title="CAMPAIGN PROGRESSION FUNNEL"
          subtitle="Players reaching each mission tier"
          barColor="#dc2626"
          items={progressionDistribution.map((p) => ({
            id: p.id,
            label: p.label,
            value: p.value,
            valueLabel: `${p.value} players`,
          }))}
          emptyMessage="No player profiles registered yet."
        />

        <DailyLineChart
          title="DAILY ENGAGEMENT & PLAYTIME (MIN)"
          subtitle="Last 14 days of active players & total minutes played"
          data={dailySeries}
          series={[
            { key: 'playtimeMin', label: 'Playtime (min)', color: '#eab308' },
            { key: 'activePlayers', label: 'Active Players', color: '#22c55e' },
          ]}
        />
      </div>
    </div>
  );
};

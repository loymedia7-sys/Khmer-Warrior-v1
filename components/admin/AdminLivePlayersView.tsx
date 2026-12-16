'use client';

import React, { useMemo } from 'react';
import { Monitor, Radio, Smartphone, Tablet } from 'lucide-react';
import { LivePlayerRecord } from '@/lib/game/types';
import {
  DEFAULT_AVATAR_URL,
  formatDuration,
  isPlayerOnline,
  toMillis,
} from '@/lib/platform/analytics';

interface AdminLivePlayersViewProps {
  livePlayers: LivePlayerRecord[];
  nowTick: number;
}

export const AdminLivePlayersView: React.FC<AdminLivePlayersViewProps> = ({
  livePlayers,
  nowTick,
}) => {
  const onlineList = useMemo(() => {
    return livePlayers
      .filter((lp) => isPlayerOnline(lp.lastSeenAt, nowTick))
      .sort((a, b) => toMillis(b.lastSeenAt) - toMillis(a.lastSeenAt));
  }, [livePlayers, nowTick]);

  const DeviceIcon = ({ type }: { type: string }) => {
    if (type === 'Mobile') return <Smartphone className="h-3.5 w-3.5 text-amber-400" />;
    if (type === 'Tablet') return <Tablet className="h-3.5 w-3.5 text-purple-300" />;
    return <Monitor className="h-3.5 w-3.5 text-stone-300" />;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-purple-900/50 bg-[#130c22] p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center border border-emerald-500/50 bg-emerald-950/50 text-emerald-400">
            <Radio className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-stone-100">
              LIVE ACTIVE SESSIONS
            </h2>
            <p className="text-xs text-stone-400">
              Real-time Firestore presence listener · players timeout automatically after 45s of
              inactivity
            </p>
          </div>
        </div>
        <div className="border border-emerald-500/40 bg-emerald-950/40 px-4 py-2 text-right">
          <div className="text-[10px] uppercase tracking-widest text-emerald-300">Online Now</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-emerald-400">
            {onlineList.length}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto border border-purple-900/50 bg-[#130c22]">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-purple-900/60 bg-[#0d0818] text-[11px] uppercase tracking-wider text-stone-400">
              <th className="px-4 py-3">Player</th>
              <th className="px-4 py-3">Mission</th>
              <th className="px-4 py-3">State</th>
              <th className="px-4 py-3 text-right">Live Score</th>
              <th className="px-4 py-3">Session ID</th>
              <th className="px-4 py-3">Session Age</th>
              <th className="px-4 py-3">Last Heartbeat</th>
              <th className="px-4 py-3">Device</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-purple-950/60">
            {onlineList.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-stone-500">
                  No players currently broadcasting an active gameplay heartbeat.
                </td>
              </tr>
            ) : (
              onlineList.map((lp) => {
                const startedMs = toMillis(lp.sessionStartedAt);
                const seenMs = toMillis(lp.lastSeenAt);
                const ageSec = startedMs ? Math.max(0, Math.round((nowTick - startedMs) / 1000)) : 0;
                const seenAgoSec = seenMs ? Math.max(0, Math.round((nowTick - seenMs) / 1000)) : 0;
                return (
                  <tr key={lp.uid} className="hover:bg-[#19102c] transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={lp.avatar || DEFAULT_AVATAR_URL}
                          alt={lp.username}
                          className="h-8 w-8 border border-emerald-500/60 object-cover"
                        />
                        <div>
                          <div className="font-semibold text-stone-100">{lp.username}</div>
                          <div className="font-mono text-[10px] text-amber-400">{lp.playerId}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-stone-200">
                      <span className="font-mono text-amber-300">M{lp.currentMission}</span> ·{' '}
                      {lp.missionName}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                        {lp.state}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-stone-100">
                      {(lp.currentScore || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-stone-400">
                      {lp.sessionId}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-stone-300">
                      {formatDuration(ageSec)}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-emerald-400">
                      {seenAgoSec}s ago
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-stone-300">
                        <DeviceIcon type={lp.deviceType} />
                        {lp.deviceType}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

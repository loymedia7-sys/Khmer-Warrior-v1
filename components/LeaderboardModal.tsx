'use client';

import React, { useEffect, useState } from 'react';
import { LogIn, RefreshCw, Trophy, X } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import { fetchLeaderboard } from '@/lib/firebase/service';
import { MISSIONS } from '@/lib/game/levels';
import { LeaderboardRecord } from '@/lib/game/types';
import { getLocalizedMission } from '@/lib/i18n/translations';

interface LeaderboardModalProps {
  isSignedIn: boolean;
  onSignIn: () => void;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  isSignedIn,
  onSignIn,
  onClose,
}) => {
  const { locale, t } = useLanguage();
  const [filter, setFilter] = useState<number | 'all'>('all');
  const [refreshTick, setRefreshTick] = useState(0);
  const [records, setRecords] = useState<LeaderboardRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchLeaderboard(filter)
      .then((data) => {
        if (!active) return;
        setRecords(data);
        setErrorMsg(null);
      })
      .catch(() => {
        if (!active) return;
        setErrorMsg('err');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter, refreshTick]);

  const handleSelectFilter = (next: number | 'all') => {
    setLoading(true);
    setErrorMsg(null);
    setFilter(next);
  };

  const handleRefresh = () => {
    setLoading(true);
    setErrorMsg(null);
    setRefreshTick((tTick) => tTick + 1);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.leaderboardModal.title}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col border border-amber-500/50 bg-[#0e1a14] shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-6 w-6 text-amber-400" />
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-amber-300 leading-snug">
              {t.leaderboardModal.title}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={t.common.refresh}
              onClick={handleRefresh}
              className="flex h-9 w-9 items-center justify-center border border-stone-700 text-stone-300 hover:border-amber-400 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              aria-label={t.common.close}
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center border border-stone-700 text-stone-300 hover:border-amber-400 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Mission Filter */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-stone-800 bg-[#0b1410] px-6 py-3">
          <button
            type="button"
            onClick={() => handleSelectFilter('all')}
            className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
              filter === 'all'
                ? 'border-amber-400 bg-amber-500 text-stone-950 font-bold'
                : 'border-stone-700 text-stone-300 hover:border-amber-500/60'
            }`}
          >
            {t.leaderboardModal.allMissions}
          </button>
          {MISSIONS.map((m) => {
            const loc = getLocalizedMission(locale, m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSelectFilter(m.id)}
                className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                  filter === m.id
                    ? 'border-amber-400 bg-amber-500 text-stone-950 font-bold'
                    : 'border-stone-700 text-stone-300 hover:border-amber-500/60'
                }`}
              >
                M{m.id}: {loc.name}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {!isSignedIn && (
            <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-amber-500/40 bg-[#14231b] p-3.5 text-xs text-stone-200">
              <span>{t.leaderboardModal.signInPrompt}</span>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center justify-center gap-1.5 bg-amber-500 px-3.5 py-2 font-bold text-stone-950 hover:bg-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5" />
                {t.common.signIn}
              </button>
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-sm text-stone-400">
              {t.leaderboardModal.loading}
            </div>
          ) : errorMsg ? (
            <div className="py-12 text-center text-sm text-red-400">{t.leaderboardModal.error}</div>
          ) : records.length === 0 ? (
            <div className="py-12 text-center text-sm text-stone-400">
              {t.leaderboardModal.empty}
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-800 text-xs text-stone-400">
                  <th className="py-2 pr-3">{t.leaderboardModal.colRank}</th>
                  <th className="py-2 pr-3">{t.leaderboardModal.colWarrior}</th>
                  <th className="py-2 pr-3">{t.leaderboardModal.colMission}</th>
                  <th className="py-2 pr-3 text-right">{t.leaderboardModal.colKills}</th>
                  <th className="py-2 text-right">{t.leaderboardModal.colScore}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/70">
                {records.map((r, idx) => {
                  const locMission = getLocalizedMission(locale, r.missionId, { name: r.missionName });
                  return (
                    <tr key={r.id} className="hover:bg-[#14231b]">
                      <td className="py-2.5 pr-3 font-mono font-bold tabular-nums text-amber-400">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold text-stone-100">
                        {r.displayName}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-stone-400">
                        M{r.missionId} · {locMission.name}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-stone-300">
                        {r.kills}
                      </td>
                      <td className="py-2.5 text-right font-mono font-bold tabular-nums text-amber-300">
                        {r.score.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

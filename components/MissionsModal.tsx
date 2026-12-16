'use client';

import React from 'react';
import { Check, Lock, Play, X } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import { MISSIONS } from '@/lib/game/levels';
import { PlayerProgressData } from '@/lib/game/types';
import { getLocalizedMission } from '@/lib/i18n/translations';
import { MergedMissionItem } from '@/lib/platform/analytics';

interface MissionsModalProps {
  progress: PlayerProgressData;
  missions?: MergedMissionItem[];
  onSelectMission: (missionId: number) => void;
  onClose: () => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  progress,
  missions,
  onSelectMission,
  onClose,
}) => {
  const { locale, t } = useLanguage();
  const list: MergedMissionItem[] =
    missions && missions.length > 0
      ? missions
      : MISSIONS.map((m) => ({ ...m, enabled: true }));

  const highestUnlocked = Math.max(
    1,
    progress.currentMission,
    ...progress.completedMissions.map((m) => Math.min(5, m + 1))
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.missionsModal.title}
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="flex max-h-[88%] w-full max-w-3xl flex-col border border-amber-500/50 bg-[#0e1a14] shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-800 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-amber-300 leading-snug">
              {t.missionsModal.title}
            </h2>
            <p className="text-xs text-stone-400">
              {t.missionsModal.subtitle}
            </p>
          </div>
          <button
            type="button"
            aria-label={t.common.close}
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center border border-stone-700 text-stone-300 hover:border-amber-400 hover:text-amber-300 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {list.map((mission) => {
            const unlocked = mission.enabled && mission.id <= highestUnlocked;
            const completed = progress.completedMissions.includes(mission.id);
            const loc = getLocalizedMission(locale, mission.id, mission);
            return (
              <div
                key={mission.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 border p-4 transition-colors ${
                  unlocked
                    ? 'border-stone-700 bg-[#14231b] hover:border-amber-500/60'
                    : 'border-stone-800/80 bg-[#0c1410] opacity-65'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-stone-400">
                    <span className="font-mono font-bold text-amber-400">{mission.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{loc.subtitle}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-emerald-400">
                      +{mission.rewardCoins} {t.common.coins}
                    </span>
                    {!mission.enabled && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-red-400">{t.missionsModal.disabledByCommand}</span>
                      </>
                    )}
                    {completed && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                          <Check className="h-3.5 w-3.5" /> {t.missionsModal.cleared}
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-1 font-display text-2xl font-bold text-stone-100 leading-snug">
                    {loc.name}
                  </h3>
                  <p className="mt-1 text-xs text-stone-300 leading-relaxed">
                    {loc.description}
                  </p>
                  <div className="mt-2 text-xs text-stone-400">
                    {t.missionsModal.boss}: <span className="font-semibold text-red-300">{loc.bossName}</span>
                    <span aria-hidden="true" className="mx-2">·</span>
                    {t.missionsModal.villagers}: <span className="font-mono">{mission.villagers.length}</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectMission(mission.id)}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold whitespace-nowrap shrink-0 ${
                    unlocked
                      ? 'bg-amber-500 text-stone-950 hover:bg-amber-400 cursor-pointer'
                      : 'border border-stone-700 bg-stone-900 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  {unlocked ? (
                    <>
                      <Play className="h-4 w-4 fill-stone-950" />
                      {t.missionsModal.deploy}
                    </>
                  ) : !mission.enabled ? (
                    <>
                      <Lock className="h-4 w-4" />
                      {t.missionsModal.disabled}
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      {t.missionsModal.locked}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

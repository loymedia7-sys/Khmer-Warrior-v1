'use client';

import React from 'react';
import { Award, Home, Map, Play, RotateCcw, ShieldAlert } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import { RunSummary } from '@/lib/game/types';
import { getLocalizedMission } from '@/lib/i18n/translations';

interface PauseModalProps {
  missionId: number;
  missionName: string;
  onResume: () => void;
  onRestart: () => void;
  onOpenMissions: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  missionId,
  missionName,
  onResume,
  onRestart,
  onOpenMissions,
  onReturnTitle,
}) => {
  const { locale, t } = useLanguage();
  const locMission = getLocalizedMission(locale, missionId, { name: missionName });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.pause.paused}
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-sm border-2 border-amber-500/60 bg-[#0e1a14] p-6 shadow-2xl">
        <div className="text-xs font-bold tracking-widest text-amber-400 uppercase">
          {t.title.missionPrefix} {missionId} · {locMission.name}
        </div>
        <h2 className="mt-1 font-display text-4xl font-bold tracking-wide text-stone-100 leading-snug">
          {t.pause.paused}
        </h2>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex w-full items-center justify-center gap-2 bg-amber-500 py-3 font-display text-xl font-bold tracking-wider text-stone-950 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            <Play className="h-5 w-5 fill-stone-950" />
            {t.pause.resume}
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="flex w-full items-center justify-center gap-2 border border-stone-600 bg-[#15241c] py-2.5 text-sm font-semibold text-stone-100 hover:border-amber-400 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-amber-400" />
            {t.pause.restartMission}
          </button>
          <button
            type="button"
            onClick={onOpenMissions}
            className="flex w-full items-center justify-center gap-2 border border-stone-600 bg-[#15241c] py-2.5 text-sm font-semibold text-stone-100 hover:border-amber-400 transition-colors cursor-pointer"
          >
            <Map className="h-4 w-4 text-amber-400" />
            {t.pause.selectMission}
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="flex w-full items-center justify-center gap-2 border border-stone-700 bg-transparent py-2.5 text-sm font-semibold text-stone-300 hover:text-stone-100 hover:border-stone-500 transition-colors cursor-pointer"
          >
            <Home className="h-4 w-4" />
            {t.pause.mainTitle}
          </button>
        </div>
      </div>
    </div>
  );
};

interface RunOutcomeModalProps {
  summary: RunSummary;
  hasNextMission: boolean;
  onRetry: () => void;
  onNextMission: () => void;
  onOpenArmory: () => void;
  onReturnTitle: () => void;
}

export const RunOutcomeModal: React.FC<RunOutcomeModalProps> = ({
  summary,
  hasNextMission,
  onRetry,
  onNextMission,
  onOpenArmory,
  onReturnTitle,
}) => {
  const { locale, t } = useLanguage();
  const isVictory = summary.victory;
  const locMission = getLocalizedMission(locale, summary.missionId, { name: summary.missionName });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isVictory ? t.outcome.missionComplete : t.outcome.missionFailed}
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4"
    >
      <div
        className={`w-full max-w-md border-2 bg-[#0e1a14] p-6 shadow-2xl ${
          isVictory ? 'border-amber-400' : 'border-red-500/80'
        }`}
      >
        <div className="flex items-center gap-3">
          {isVictory ? (
            <Award className="h-8 w-8 text-amber-400 shrink-0" />
          ) : (
            <ShieldAlert className="h-8 w-8 text-red-500 shrink-0" />
          )}
          <div>
            <div className="text-xs font-bold tracking-widest text-stone-400 uppercase">
              {t.title.missionPrefix} {summary.missionId} · {locMission.name}
            </div>
            <h2
              className={`font-display text-3xl sm:text-4xl font-bold tracking-wide leading-snug ${
                isVictory ? 'text-amber-300' : 'text-red-400'
              }`}
            >
              {isVictory ? t.outcome.missionComplete : t.outcome.missionFailed}
            </h2>
          </div>
        </div>

        {/* 3 Focused Tabular Stat Tiles */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <div className="border border-stone-700 bg-[#14221b] p-3">
            <div className="text-[11px] font-semibold text-stone-400">{t.outcome.score}</div>
            <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-stone-100">
              {summary.score.toLocaleString()}
            </div>
            <div className="font-mono text-[11px] tabular-nums text-stone-400">
              {t.outcome.best} {summary.bestScore.toLocaleString()}
            </div>
          </div>

          <div className="border border-stone-700 bg-[#14221b] p-3">
            <div className="text-[11px] font-semibold text-stone-400">
              {isVictory ? t.outcome.clearTime : t.outcome.progress}
            </div>
            <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-amber-300">
              {isVictory ? `${summary.clearTimeSec}s` : `${summary.progressPercent}%`}
            </div>
            <div className="font-mono text-[11px] tabular-nums text-stone-400">
              {isVictory
                ? `${t.outcome.villagers} ${summary.villagersRescued}/${summary.totalVillagers}`
                : `${t.outcome.bossHp} ${summary.bossHpPercent}%`}
            </div>
          </div>

          <div className="border border-stone-700 bg-[#14221b] p-3">
            <div className="text-[11px] font-semibold text-stone-400">{t.outcome.coinsEarned}</div>
            <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-emerald-400">
              +{summary.coinsEarned}
            </div>
            <div className="font-mono text-[11px] tabular-nums text-stone-400">
              {summary.kills} {t.outcome.kills}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          {isVictory && hasNextMission ? (
            <button
              type="button"
              data-start="true"
              onClick={onNextMission}
              className="flex w-full items-center justify-center gap-2 bg-amber-500 py-3 font-display text-xl font-bold tracking-wider text-stone-950 hover:bg-amber-400 transition-colors cursor-pointer"
            >
              <Play className="h-5 w-5 fill-stone-950" />
              {t.outcome.nextMission}
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRetry}
              className="flex w-full items-center justify-center gap-2 bg-amber-500 py-3 font-display text-xl font-bold tracking-wider text-stone-950 hover:bg-amber-400 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-5 w-5" />
              {isVictory ? t.outcome.playAgain : t.outcome.tryAgain}
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenArmory}
              className="border border-stone-600 bg-[#15241c] py-2.5 text-sm font-semibold text-stone-100 hover:border-amber-400 transition-colors cursor-pointer"
            >
              {t.outcome.upgradeArmory}
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="border border-stone-700 bg-transparent py-2.5 text-sm font-semibold text-stone-300 hover:text-stone-100 hover:border-stone-500 transition-colors cursor-pointer"
            >
              {t.outcome.mainTitle}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

'use client';

import React from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { LanguageToggle, useLanguage } from './LanguageProvider';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  muted: boolean;
  volume: number;
  showTouchControls: boolean;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
  onToggleTouchControls: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  muted,
  volume,
  showTouchControls,
  onToggleMute,
  onVolumeChange,
  onToggleTouchControls,
  onClose,
}) => {
  const { t } = useLanguage();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.settingsModal.title}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="w-full max-w-lg border border-amber-500/50 bg-[#0e1a14] shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-800 px-6 py-4">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-amber-300 leading-snug">
            {t.settingsModal.title}
          </h2>
          <button
            type="button"
            aria-label={t.common.close}
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center border border-stone-700 text-stone-300 hover:border-amber-400 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6 text-sm">
          {/* Language Switcher */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-stone-100">{t.settingsModal.languageTitle}</div>
              <div className="text-xs text-stone-400">{t.settingsModal.languageDesc}</div>
            </div>
            <LanguageToggle />
          </div>

          {/* Audio */}
          <div className="border-t border-stone-800 pt-4">
            <div className="flex items-center justify-between">
              <label htmlFor="sfx-volume" className="font-semibold text-stone-100">
                {t.settingsModal.sfxVolume}
              </label>
              <button
                type="button"
                onClick={onToggleMute}
                className="inline-flex items-center gap-1.5 border border-stone-700 bg-[#14231b] px-3 py-1.5 text-xs font-semibold text-stone-200 hover:border-amber-400 cursor-pointer"
              >
                {muted ? <VolumeX className="h-3.5 w-3.5 text-red-400" /> : <Volume2 className="h-3.5 w-3.5 text-amber-400" />}
                {muted ? t.settingsModal.muted : t.settingsModal.active}
              </button>
            </div>
            <input
              id="sfx-volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              className="mt-2 w-full accent-amber-500 cursor-pointer"
            />
          </div>

          {/* Mobile Touch Overlay */}
          <div className="flex items-center justify-between border-t border-stone-800 pt-4">
            <div>
              <div className="font-semibold text-stone-100">{t.settingsModal.touchControls}</div>
              <div className="text-xs text-stone-400">
                {t.settingsModal.touchControlsDesc}
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleTouchControls}
              className={`px-3.5 py-2 text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
                showTouchControls
                  ? 'border-amber-400 bg-amber-500 text-stone-950'
                  : 'border-stone-700 bg-[#14231b] text-stone-300'
              }`}
            >
              {showTouchControls ? t.settingsModal.enabled : t.settingsModal.disabled}
            </button>
          </div>

          {/* Controls Cheat Sheet */}
          <div className="border-t border-stone-800 pt-4">
            <div className="font-semibold text-stone-100 mb-2">{t.settingsModal.keyboardTitle}</div>
            <div className="grid grid-cols-2 gap-2 text-xs text-stone-300">
              <div><strong className="font-mono text-amber-300">A / D</strong> {t.settingsModal.keyMove}</div>
              <div><strong className="font-mono text-amber-300">W / Space</strong> {t.settingsModal.keyJump}</div>
              <div><strong className="font-mono text-amber-300">S</strong> {t.settingsModal.keyCrouch}</div>
              <div><strong className="font-mono text-amber-300">J / Click</strong> {t.settingsModal.keyShoot}</div>
              <div><strong className="font-mono text-amber-300">K</strong> {t.settingsModal.keyGrenade}</div>
              <div><strong className="font-mono text-amber-300">Q / E / 1-5</strong> {t.settingsModal.keySwitch}</div>
              <div><strong className="font-mono text-amber-300">R</strong> {t.settingsModal.keyReload}</div>
              <div><strong className="font-mono text-amber-300">Esc / P</strong> {t.settingsModal.keyPause}</div>
            </div>
          </div>

          {/* PWA Install */}
          <div className="flex items-center justify-between border-t border-stone-800 pt-4">
            <div className="text-xs text-stone-400">
              {t.settingsModal.pwaPrompt}
            </div>
            <PWAInstallButton />
          </div>
        </div>
      </div>
    </div>
  );
};

'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Check, Lock, X } from 'lucide-react';
import { HAIR_LIST, OUTFIT_LIST } from '@/lib/game/outfits';
import { drawKhmerHero } from '@/lib/game/renderer';
import { HairId, OutfitId, PlayerProgressData, WeaponId, WeaponSkinId } from '@/lib/game/types';
import {
  getEffectiveWeaponStats,
  getWeaponUpgradeCost,
  WEAPON_ORDER,
  WEAPON_SKINS,
  WEAPONS,
} from '@/lib/game/weapons';

interface ArmoryModalProps {
  progress: PlayerProgressData;
  onUpdateProgress: (next: PlayerProgressData) => void;
  onClose: () => void;
}

export const ArmoryModal: React.FC<ArmoryModalProps> = ({
  progress,
  onUpdateProgress,
  onClose,
}) => {
  const [tab, setTab] = useState<'weapons' | 'hero'>('weapons');
  const [previewWeapon, setPreviewWeapon] = useState<WeaponId>('rifle');
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Live animated Khmer Hero showcase canvas
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const start = performance.now();
    let lastDraw = -100;

    const draw = (now: number) => {
      if (now - lastDraw >= 42) {
        lastDraw = now;
        const t = (now - start) / 1000;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Warm jungle pedestal gradient
        const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
        bg.addColorStop(0, '#12261e');
        bg.addColorStop(1, '#0b1410');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#25392c';
        ctx.fillRect(0, 152, canvas.width, 48);

        ctx.save();
        ctx.scale(1.8, 1.8);
        drawKhmerHero(ctx, {
          cx: canvas.width / 3.6,
          bottomY: 88,
          facing: 1,
          anim: Math.floor(t / 2.2) % 2 === 0 ? 'run' : 'idle',
          walkCycle: t * 9,
          scaleX: 1,
          scaleY: 1,
          weaponId: previewWeapon,
          outfitId: progress.equippedOutfit,
          hairId: progress.equippedHair,
          skinId: progress.equippedWeaponSkin,
          muzzleFlash: Math.floor(t * 6) % 9 === 0,
          hurtFlash: false,
          time: t,
        });
        ctx.restore();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [progress.equippedOutfit, progress.equippedHair, progress.equippedWeaponSkin, previewWeapon]);

  const handleUnlockWeapon = (id: WeaponId) => {
    const cost = WEAPONS[id].unlockCost;
    if (progress.coins < cost || progress.unlockedWeapons.includes(id)) return;
    onUpdateProgress({
      ...progress,
      coins: progress.coins - cost,
      unlockedWeapons: [...progress.unlockedWeapons, id],
    });
    setPreviewWeapon(id);
  };

  const handleUpgradeWeapon = (id: WeaponId) => {
    const level = progress.weaponLevels[id] || 1;
    if (level >= 5) return;
    const cost = getWeaponUpgradeCost(id, level);
    if (progress.coins < cost) return;
    onUpdateProgress({
      ...progress,
      coins: progress.coins - cost,
      weaponLevels: { ...progress.weaponLevels, [id]: level + 1 },
    });
  };

  const handleSelectOrBuyOutfit = (id: OutfitId, cost: number) => {
    if (progress.unlockedOutfits.includes(id)) {
      onUpdateProgress({ ...progress, equippedOutfit: id });
      return;
    }
    if (progress.coins < cost) return;
    onUpdateProgress({
      ...progress,
      coins: progress.coins - cost,
      unlockedOutfits: [...progress.unlockedOutfits, id],
      equippedOutfit: id,
    });
  };

  const handleSelectHair = (hairId: HairId) => {
    onUpdateProgress({ ...progress, equippedHair: hairId });
  };

  const handleSelectSkin = (skinId: WeaponSkinId, cost: number) => {
    if (progress.equippedWeaponSkin === skinId) return;
    if (cost > 0 && progress.coins < cost && skinId !== 'tactical') return;
    onUpdateProgress({
      ...progress,
      coins: skinId === 'tactical' ? progress.coins : Math.max(0, progress.coins - cost),
      equippedWeaponSkin: skinId,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Armory and Hero Customization"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col border border-amber-500/50 bg-[#0e1a14] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-800 px-6 py-4">
          <div className="flex items-center gap-4">
            <h2 className="font-display text-3xl font-bold tracking-wide text-amber-300">
              ARMORY &amp; HERO
            </h2>
            <span className="font-mono text-sm font-bold tabular-nums text-amber-400">
              {progress.coins.toLocaleString()} Coins
            </span>
          </div>
          <button
            type="button"
            aria-label="Close armory"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center border border-stone-700 text-stone-300 hover:border-amber-400 hover:text-amber-300 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 md:grid-cols-[240px_1fr] overflow-hidden">
          {/* Left Hero Live Preview */}
          <div className="flex flex-col border-b md:border-b-0 md:border-r border-stone-800 p-4 bg-[#0b1410]">
            <canvas
              ref={previewCanvasRef}
              width={210}
              height={180}
              className="w-full border border-stone-700 bg-[#0b1410]"
            />
            <div className="mt-3 text-xs text-stone-400">
              Equipped Uniform
              <div className="text-sm font-bold text-stone-100">
                {OUTFIT_LIST.find((o) => o.id === progress.equippedOutfit)?.name}
              </div>
            </div>
            <div className="mt-4 flex md:flex-col gap-2">
              <button
                type="button"
                onClick={() => setTab('weapons')}
                className={`flex-1 px-3 py-2 text-left text-sm font-semibold border transition-colors cursor-pointer ${
                  tab === 'weapons'
                    ? 'border-amber-400 bg-amber-500 text-stone-950 font-bold'
                    : 'border-stone-700 bg-[#14231b] text-stone-200 hover:border-amber-500/60'
                }`}
              >
                Weapons &amp; Upgrades
              </button>
              <button
                type="button"
                onClick={() => setTab('hero')}
                className={`flex-1 px-3 py-2 text-left text-sm font-semibold border transition-colors cursor-pointer ${
                  tab === 'hero'
                    ? 'border-amber-400 bg-amber-500 text-stone-950 font-bold'
                    : 'border-stone-700 bg-[#14231b] text-stone-200 hover:border-amber-500/60'
                }`}
              >
                Khmer Outfits &amp; Gear
              </button>
            </div>
          </div>

          {/* Right Scrollable Content */}
          <div className="overflow-y-auto p-5">
            {tab === 'weapons' ? (
              <div className="space-y-3">
                {WEAPON_ORDER.map((id) => {
                  const unlocked = progress.unlockedWeapons.includes(id);
                  const level = progress.weaponLevels[id] || 1;
                  const stats = getEffectiveWeaponStats(id, level);
                  const upgradeCost = getWeaponUpgradeCost(id, level);
                  const canAffordUnlock = progress.coins >= stats.unlockCost;
                  const canAffordUpgrade = progress.coins >= upgradeCost;

                  return (
                    <div
                      key={id}
                      onMouseEnter={() => setPreviewWeapon(id)}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-stone-700/90 bg-[#14231b] p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-2xl font-bold text-stone-100">
                            {stats.name}
                          </h3>
                          <span className="font-mono text-xs text-amber-400">
                            Lv.{level}/5
                          </span>
                        </div>
                        <div className="text-xs text-stone-400">{stats.role}</div>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-stone-300 tabular-nums">
                          <span>DMG {stats.damage}</span>
                          <span>MAG {stats.magSize}</span>
                          <span>ROF {Math.round(1000 / stats.fireRateMs)}/s</span>
                          <span>RELOAD {(stats.reloadMs / 1000).toFixed(1)}s</span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {!unlocked ? (
                          <button
                            type="button"
                            disabled={!canAffordUnlock}
                            onClick={() => handleUnlockWeapon(id)}
                            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold whitespace-nowrap ${
                              canAffordUnlock
                                ? 'bg-amber-500 text-stone-950 hover:bg-amber-400 cursor-pointer'
                                : 'border border-stone-700 bg-stone-900 text-stone-500 cursor-not-allowed'
                            }`}
                          >
                            <Lock className="h-3.5 w-3.5" />
                            Unlock · {stats.unlockCost} Coins
                          </button>
                        ) : level < 5 ? (
                          <button
                            type="button"
                            disabled={!canAffordUpgrade}
                            onClick={() => handleUpgradeWeapon(id)}
                            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold whitespace-nowrap ${
                              canAffordUpgrade
                                ? 'bg-emerald-500 text-stone-950 hover:bg-emerald-400 cursor-pointer'
                                : 'border border-stone-700 bg-stone-900 text-stone-500 cursor-not-allowed'
                            }`}
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                            Upgrade · {upgradeCost} Coins
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300">
                            <Check className="h-4 w-4" /> Max Level
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-6">
                {/* Outfits */}
                <div>
                  <h3 className="font-display text-xl font-bold tracking-wide text-amber-300">
                    KHMER TACTICAL UNIFORMS
                  </h3>
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {OUTFIT_LIST.map((o) => {
                      const unlocked = progress.unlockedOutfits.includes(o.id);
                      const equipped = progress.equippedOutfit === o.id;
                      return (
                        <div
                          key={o.id}
                          className={`border p-3.5 ${
                            equipped
                              ? 'border-amber-400 bg-[#192c22]'
                              : 'border-stone-700 bg-[#14231b]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-stone-100">{o.name}</span>
                            <span className="flex gap-1">
                              <span
                                className="inline-block h-3.5 w-3.5 border border-black"
                                style={{ backgroundColor: o.tunicColor }}
                              />
                              <span
                                className="inline-block h-3.5 w-3.5 border border-black"
                                style={{ backgroundColor: o.kramaPrimary }}
                              />
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-stone-400">{o.description}</p>
                          <button
                            type="button"
                            disabled={!unlocked && progress.coins < o.unlockCost}
                            onClick={() => handleSelectOrBuyOutfit(o.id, o.unlockCost)}
                            className={`mt-3 w-full py-2 text-xs font-bold ${
                              equipped
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/60'
                                : unlocked
                                ? 'bg-amber-500 text-stone-950 hover:bg-amber-400 cursor-pointer'
                                : progress.coins >= o.unlockCost
                                ? 'bg-emerald-500 text-stone-950 hover:bg-emerald-400 cursor-pointer'
                                : 'bg-stone-900 text-stone-500 border border-stone-700 cursor-not-allowed'
                            }`}
                          >
                            {equipped
                              ? 'Equipped'
                              : unlocked
                              ? 'Equip Uniform'
                              : `Unlock · ${o.unlockCost} Coins`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Headgear & Hair */}
                <div>
                  <h3 className="font-display text-xl font-bold tracking-wide text-amber-300">
                    HEADGEAR &amp; KRAMA STYLE
                  </h3>
                  <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {HAIR_LIST.map((h) => {
                      const active = progress.equippedHair === h.id;
                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => handleSelectHair(h.id)}
                          className={`border p-3 text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-amber-400 bg-[#192c22]'
                              : 'border-stone-700 bg-[#14231b] hover:border-amber-500/60'
                          }`}
                        >
                          <div className="text-sm font-bold text-stone-100">{h.name}</div>
                          <div className="mt-1 text-xs text-stone-400">{h.description}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Weapon Skins */}
                <div>
                  <h3 className="font-display text-xl font-bold tracking-wide text-amber-300">
                    WEAPON FINISHES
                  </h3>
                  <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {Object.values(WEAPON_SKINS).map((skin) => {
                      const active = progress.equippedWeaponSkin === skin.id;
                      const affordable = skin.unlockCost === 0 || progress.coins >= skin.unlockCost;
                      return (
                        <button
                          key={skin.id}
                          type="button"
                          disabled={!active && !affordable}
                          onClick={() => handleSelectSkin(skin.id, skin.unlockCost)}
                          className={`border p-3 text-left transition-colors ${
                            active
                              ? 'border-amber-400 bg-[#192c22]'
                              : affordable
                              ? 'border-stone-700 bg-[#14231b] hover:border-amber-500/60 cursor-pointer'
                              : 'border-stone-800 bg-stone-950 opacity-60 cursor-not-allowed'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-stone-100">{skin.name}</span>
                            <span
                              className="h-3.5 w-6 border border-black"
                              style={{ backgroundColor: skin.trimColor }}
                            />
                          </div>
                          <div className="mt-1 text-xs text-stone-400">
                            {active
                              ? 'Active'
                              : skin.unlockCost === 0
                              ? 'Standard Issue'
                              : `${skin.unlockCost} Coins`}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

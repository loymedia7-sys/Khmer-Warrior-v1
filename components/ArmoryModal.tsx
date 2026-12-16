'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Check, Lock, X } from 'lucide-react';
import { HAIR_LIST, OUTFIT_LIST } from '@/lib/game/outfits';
import { drawKhmerHero } from '@/lib/game/renderer';
import { drawWeaponShowcaseArt, onSpritesReady, preloadGameSprites } from '@/lib/game/sprites';
import {
  HairId,
  HeroAnimState,
  OutfitId,
  PlayerProgressData,
  WeaponId,
  WeaponSkinId,
} from '@/lib/game/types';
import {
  getEffectiveWeaponStats,
  getWeaponUpgradeCost,
  WEAPON_ORDER,
  WEAPON_SKINS,
} from '@/lib/game/weapons';
import { MergedOutfitItem, MergedWeaponItem } from '@/lib/platform/analytics';

interface ArmoryModalProps {
  progress: PlayerProgressData;
  weaponCatalog?: Record<WeaponId, MergedWeaponItem>;
  outfitCatalog?: MergedOutfitItem[];
  onUpdateProgress: (next: PlayerProgressData) => void;
  onCoinSpent?: (amount: number, reason: string, balanceAfter: number) => void;
  onClose: () => void;
}

const WeaponThumb: React.FC<{ weaponId: WeaponId; skinId: WeaponSkinId }> = ({
  weaponId,
  skinId,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    preloadGameSprites();
    const render = () => {
      const canvas = ref.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      drawWeaponShowcaseArt(ctx, weaponId, skinId, canvas.width, canvas.height);
    };
    render();
    return onSpritesReady(render);
  }, [weaponId, skinId]);

  return (
    <canvas
      ref={ref}
      width={128}
      height={58}
      className="h-[58px] w-[128px] shrink-0 border border-stone-800 bg-[#0b1510]"
    />
  );
};

type PreviewAnimMode = 'idle' | 'walk' | 'run' | 'shoot' | 'jump' | 'crouch' | 'grenade' | 'reload';

const PREVIEW_ANIM_OPTIONS: { id: PreviewAnimMode; label: string }[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'walk', label: 'Walk' },
  { id: 'run', label: 'Run' },
  { id: 'shoot', label: 'Shoot' },
  { id: 'jump', label: 'Jump' },
  { id: 'crouch', label: 'Crouch' },
  { id: 'grenade', label: 'Throw' },
  { id: 'reload', label: 'Reload' },
];

export const ArmoryModal: React.FC<ArmoryModalProps> = ({
  progress,
  weaponCatalog,
  outfitCatalog,
  onUpdateProgress,
  onCoinSpent,
  onClose,
}) => {
  const [tab, setTab] = useState<'weapons' | 'hero'>('weapons');
  const [previewWeapon, setPreviewWeapon] = useState<WeaponId>('rifle');
  const [previewAnim, setPreviewAnim] = useState<PreviewAnimMode>('run');
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const highestMissionReached = Math.max(
    1,
    progress.currentMission,
    ...progress.completedMissions.map((m) => Math.min(5, m + 1))
  );

  const outfits: MergedOutfitItem[] =
    outfitCatalog && outfitCatalog.length > 0
      ? outfitCatalog
      : OUTFIT_LIST.map((o) => ({ ...o, requiredMission: 1, enabled: true }));

  useEffect(() => {
    preloadGameSprites();
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const start = performance.now();
    let lastDraw = -100;

    const drawFrame = (t: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
      bg.addColorStop(0, '#162f24');
      bg.addColorStop(1, '#0b1410');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
      ctx.beginPath();
      ctx.arc(canvas.width / 2, 92, 66, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#25392c';
      ctx.fillRect(0, 166, canvas.width, 44);
      ctx.fillStyle = '#3b5c42';
      ctx.fillRect(0, 166, canvas.width, 3);

      let anim: HeroAnimState = 'idle';
      let bottomY = 103;
      let walkCycle = 0;
      let muzzleFlash = false;
      let shootIntensity = 0;
      let reloading = false;
      let reloadProgress: number | undefined;

      if (previewAnim === 'walk') {
        anim = 'walk';
        walkCycle = t * 5.2;
      } else if (previewAnim === 'run') {
        anim = 'run';
        walkCycle = t * 9.5;
        const shotCycle = (t * 4.5) % 1;
        shootIntensity = shotCycle < 0.55 ? 1 - shotCycle / 0.55 : 0;
        muzzleFlash = shootIntensity > 0.62;
      } else if (previewAnim === 'shoot') {
        anim = 'shoot';
        const shotCycle = (t * 6.2) % 1;
        shootIntensity = Math.max(0.15, 1 - shotCycle);
        muzzleFlash = shotCycle < 0.36;
      } else if (previewAnim === 'jump') {
        const cycle = (t * 1.15) % 1;
        if (cycle < 0.72) {
          const p = cycle / 0.72;
          bottomY = 103 - Math.sin(p * Math.PI) * 26;
          anim = p < 0.5 ? 'jump' : 'fall';
        } else if (cycle < 0.84) {
          anim = 'land';
        } else {
          anim = 'idle';
        }
      } else if (previewAnim === 'crouch') {
        anim = 'crouch_shoot';
        const shotCycle = (t * 5.2) % 1;
        shootIntensity = Math.max(0.12, 1 - shotCycle);
        muzzleFlash = shotCycle < 0.34;
      } else if (previewAnim === 'grenade') {
        anim = Math.floor(t * 2.1) % 2 === 0 ? 'grenade' : 'idle';
      } else if (previewAnim === 'reload') {
        anim = 'reload';
        reloading = true;
        reloadProgress = (t * 0.75) % 1;
      }

      ctx.save();
      ctx.scale(1.68, 1.68);
      drawKhmerHero(ctx, {
        cx: canvas.width / 3.36,
        bottomY,
        facing: 1,
        anim,
        walkCycle,
        scaleX: 1,
        scaleY: 1,
        weaponId: previewWeapon,
        outfitId: progress.equippedOutfit,
        hairId: progress.equippedHair,
        skinId: progress.equippedWeaponSkin,
        muzzleFlash,
        shootIntensity,
        hurtFlash: false,
        reloading,
        reloadProgress,
        time: t,
      });
      ctx.restore();
    };

    const draw = (now: number) => {
      if (now - lastDraw >= 40) {
        lastDraw = now;
        drawFrame((now - start) / 1000);
      }
      raf = requestAnimationFrame(draw);
    };
    const unsub = onSpritesReady(() => drawFrame((performance.now() - start) / 1000));
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      unsub();
    };
  }, [
    progress.equippedOutfit,
    progress.equippedHair,
    progress.equippedWeaponSkin,
    previewWeapon,
    previewAnim,
  ]);

  const handleUnlockWeapon = (id: WeaponId, cost: number, name: string) => {
    if (progress.coins < cost || progress.unlockedWeapons.includes(id)) return;
    const balanceAfter = progress.coins - cost;
    onUpdateProgress({
      ...progress,
      coins: balanceAfter,
      unlockedWeapons: [...progress.unlockedWeapons, id],
    });
    if (cost > 0) onCoinSpent?.(cost, `Unlocked weapon: ${name}`, balanceAfter);
    setPreviewWeapon(id);
  };

  const handleUpgradeWeapon = (id: WeaponId, cost: number, name: string) => {
    const level = progress.weaponLevels[id] || 1;
    if (level >= 5 || progress.coins < cost) return;
    const balanceAfter = progress.coins - cost;
    onUpdateProgress({
      ...progress,
      coins: balanceAfter,
      weaponLevels: { ...progress.weaponLevels, [id]: level + 1 },
    });
    if (cost > 0) onCoinSpent?.(cost, `Upgraded ${name} to Lv.${level + 1}`, balanceAfter);
  };

  const handleSelectOrBuyOutfit = (id: OutfitId, cost: number, name: string) => {
    if (progress.unlockedOutfits.includes(id)) {
      onUpdateProgress({ ...progress, equippedOutfit: id });
      return;
    }
    if (progress.coins < cost) return;
    const balanceAfter = progress.coins - cost;
    onUpdateProgress({
      ...progress,
      coins: balanceAfter,
      unlockedOutfits: [...progress.unlockedOutfits, id],
      equippedOutfit: id,
    });
    if (cost > 0) onCoinSpent?.(cost, `Unlocked uniform: ${name}`, balanceAfter);
  };

  const handleSelectHair = (hairId: HairId) => {
    onUpdateProgress({ ...progress, equippedHair: hairId });
  };

  const handleSelectSkin = (skinId: WeaponSkinId, cost: number, name: string) => {
    if (progress.equippedWeaponSkin === skinId) return;
    if (cost > 0 && progress.coins < cost && skinId !== 'tactical') return;
    const spend = skinId === 'tactical' ? 0 : cost;
    const balanceAfter = Math.max(0, progress.coins - spend);
    onUpdateProgress({
      ...progress,
      coins: balanceAfter,
      equippedWeaponSkin: skinId,
    });
    if (spend > 0) onCoinSpent?.(spend, `Applied weapon finish: ${name}`, balanceAfter);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Armory and Hero Customization"
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="flex max-h-[90%] w-full max-w-4xl flex-col border border-amber-500/50 bg-[#0e1a14] shadow-2xl">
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
              width={220}
              height={200}
              className="w-full border border-stone-700 bg-[#0b1410]"
            />
            <div className="mt-2.5 grid grid-cols-4 gap-1" role="group" aria-label="Hero animation preview">
              {PREVIEW_ANIM_OPTIONS.map((opt) => {
                const active = previewAnim === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPreviewAnim(opt.id)}
                    className={`border py-1 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-500 text-stone-950'
                        : 'border-stone-700 bg-[#14231b] text-stone-300 hover:border-amber-500/60 hover:text-amber-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 text-xs text-stone-400">
              Equipped Uniform
              <div className="text-sm font-bold text-stone-100">
                {outfits.find((o) => o.id === progress.equippedOutfit)?.name}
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
                  const baseStats = getEffectiveWeaponStats(id, level);
                  const ov = weaponCatalog?.[id];
                  const enabled = ov ? ov.enabled : true;
                  const requiredMission = ov?.requiredMission ?? 1;
                  const meetsMission = highestMissionReached >= requiredMission;
                  const displayName = ov?.name ?? baseStats.name;
                  const displayRole = ov?.role ?? baseStats.role;
                  const unlockCost = ov ? ov.unlockCost : baseStats.unlockCost;
                  const upgradeCost = ov
                    ? Math.round(ov.upgradeCostBase * level)
                    : getWeaponUpgradeCost(id, level);
                  const displayDamage = ov
                    ? Math.round(ov.damage * (1 + (level - 1) * 0.16))
                    : baseStats.damage;
                  const canAffordUnlock = enabled && meetsMission && progress.coins >= unlockCost;
                  const canAffordUpgrade = enabled && progress.coins >= upgradeCost;

                  return (
                    <div
                      key={id}
                      onMouseEnter={() => setPreviewWeapon(id)}
                      onClick={() => setPreviewWeapon(id)}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border p-4 transition-colors cursor-pointer ${
                        !enabled
                          ? 'border-stone-800 bg-[#0c1410] opacity-60'
                          : previewWeapon === id
                          ? 'border-amber-400/90 bg-[#182b21]'
                          : 'border-stone-700/90 bg-[#14231b] hover:border-amber-500/50'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <WeaponThumb weaponId={id} skinId={progress.equippedWeaponSkin} />
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-display text-2xl font-bold text-stone-100">
                              {displayName}
                            </h3>
                            <span className="font-mono text-xs text-amber-400">
                              Lv.{level}/5
                            </span>
                            {!enabled && (
                              <span className="text-[11px] font-semibold text-red-400">
                                Disabled
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-stone-400">{displayRole}</div>
                          <div className="mt-1.5 flex flex-wrap gap-x-3.5 gap-y-1 font-mono text-xs text-stone-300 tabular-nums">
                            <span>DMG {displayDamage}</span>
                            <span>MAG {baseStats.magSize}</span>
                            <span>ROF {Math.round(1000 / baseStats.fireRateMs)}/s</span>
                            <span>RELOAD {(baseStats.reloadMs / 1000).toFixed(1)}s</span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {!enabled ? (
                          <span className="inline-flex items-center gap-1 border border-stone-800 bg-stone-950 px-3 py-2 text-xs font-semibold text-stone-500">
                            <Lock className="h-3.5 w-3.5" /> Unavailable
                          </span>
                        ) : !unlocked ? (
                          <button
                            type="button"
                            disabled={!canAffordUnlock}
                            onClick={() => handleUnlockWeapon(id, unlockCost, displayName)}
                            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold whitespace-nowrap ${
                              canAffordUnlock
                                ? 'bg-amber-500 text-stone-950 hover:bg-amber-400 cursor-pointer'
                                : 'border border-stone-700 bg-stone-900 text-stone-500 cursor-not-allowed'
                            }`}
                          >
                            <Lock className="h-3.5 w-3.5" />
                            {!meetsMission
                              ? `Requires Mission ${requiredMission}`
                              : `Unlock · ${unlockCost} Coins`}
                          </button>
                        ) : level < 5 ? (
                          <button
                            type="button"
                            disabled={!canAffordUpgrade}
                            onClick={() => handleUpgradeWeapon(id, upgradeCost, displayName)}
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
                    {outfits.map((o) => {
                      const unlocked = progress.unlockedOutfits.includes(o.id);
                      const equipped = progress.equippedOutfit === o.id;
                      const meetsMission = highestMissionReached >= o.requiredMission;
                      const canBuy = o.enabled && meetsMission && progress.coins >= o.unlockCost;
                      return (
                        <div
                          key={o.id}
                          className={`border p-3.5 ${
                            !o.enabled && !unlocked
                              ? 'border-stone-800 bg-[#0c1410] opacity-60'
                              : equipped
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
                            disabled={!unlocked && !canBuy}
                            onClick={() => handleSelectOrBuyOutfit(o.id, o.unlockCost, o.name)}
                            className={`mt-3 w-full py-2 text-xs font-bold ${
                              equipped
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/60'
                                : unlocked
                                ? 'bg-amber-500 text-stone-950 hover:bg-amber-400 cursor-pointer'
                                : canBuy
                                ? 'bg-emerald-500 text-stone-950 hover:bg-emerald-400 cursor-pointer'
                                : 'bg-stone-900 text-stone-500 border border-stone-700 cursor-not-allowed'
                            }`}
                          >
                            {equipped
                              ? 'Equipped'
                              : unlocked
                              ? 'Equip Uniform'
                              : !o.enabled
                              ? 'Unavailable'
                              : !meetsMission
                              ? `Requires Mission ${o.requiredMission}`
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
                          onClick={() => handleSelectSkin(skin.id, skin.unlockCost, skin.name)}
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

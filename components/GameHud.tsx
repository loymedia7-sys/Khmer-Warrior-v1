'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import { Flame, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import heroPortrait from '@/src/assets/images/khmer_hero_portrait_1797322058454.jpg';
import { HudSnapshot, WeaponId } from '@/lib/game/types';
import { WEAPON_ORDER, WEAPONS } from '@/lib/game/weapons';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  showTouchControls: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onSelectWeapon: (slot: number) => void;
  onReload: () => void;
  onTouchJoystick: (nx: number, ny: number) => void;
  onTouchShoot: (held: boolean) => void;
  onTouchJump: (held: boolean) => void;
  onTouchGrenade: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  showTouchControls,
  onToggleMute,
  onPause,
  onRestart,
  onSelectWeapon,
  onReload,
  onTouchJoystick,
  onTouchShoot,
  onTouchJump,
  onTouchGrenade,
}) => {
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const trailPct = Math.max(hpPct, Math.min(100, (hud.displayHp / Math.max(1, hud.maxHp)) * 100));
  const bossPct = Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100));
  const activeWeapon = WEAPONS[hud.weaponId];

  // Virtual joystick touch tracking
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyTouchId = useRef<number | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });

  const updateJoystickFromPoint = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.42;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;
    setJoyKnob({ x: kx, y: ky });
    onTouchJoystick(kx / maxR, ky / maxR);
  };

  const resetJoystick = () => {
    joyTouchId.current = null;
    setJoyKnob({ x: 0, y: 0 });
    onTouchJoystick(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* TOP BAR: 3 Compact World-Matched Clusters (Zero backdrop-blur) */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Hero Portrait + Vitality Bar + Grenades */}
        <div className="flex items-center gap-2 sm:gap-2.5 border border-amber-500/40 bg-[#0d1813]/92 p-1.5 sm:p-2 shadow-[0_4px_16px_rgba(0,0,0,0.7)]">
          <div className="relative h-9 w-9 sm:h-11 sm:w-11 shrink-0 overflow-hidden border border-amber-400/70 bg-stone-900">
            <Image
              src={heroPortrait}
              alt="Khmer Warrior portrait"
              fill
              sizes="44px"
              referrerPolicy="no-referrer"
              className="object-cover"
            />
          </div>
          <div className="min-w-[108px] sm:min-w-[180px]">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] font-bold tracking-wider text-amber-300 uppercase">
                HP
              </span>
              <span
                data-testid="hud-hp"
                className="font-mono text-xs sm:text-sm font-bold tabular-nums text-stone-100"
              >
                {hud.hp}/{hud.maxHp}
              </span>
            </div>
            {/* Vitality bar with delayed damage trail */}
            <div className="relative mt-1 h-2.5 sm:h-3 w-full overflow-hidden border border-stone-700 bg-stone-950">
              <div
                className="absolute inset-y-0 left-0 bg-amber-300/80 transition-all duration-150"
                style={{ width: `${trailPct}%` }}
              />
              <div
                className={`absolute inset-y-0 left-0 ${
                  hpPct <= 30 ? 'bg-red-600' : hpPct <= 60 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
            <div className="mt-1 flex items-center justify-between text-[10px] sm:text-[11px] text-stone-300">
              <span className="font-mono tabular-nums">
                Grn: <strong className="text-orange-300">{hud.grenades}</strong>
              </span>
              <span className="font-mono tabular-nums text-stone-400">
                {hud.progressPercent}%
              </span>
            </div>
          </div>
        </div>

        {/* Top-Center: Mission Objective + Boss Bar */}
        <div className="hidden md:flex flex-col items-center max-w-md">
          <div className="border border-stone-700/80 bg-[#0d1813]/90 px-4 py-1.5 text-center shadow-[0_4px_14px_rgba(0,0,0,0.65)]">
            <div className="text-[10px] font-bold tracking-widest text-amber-400 uppercase">
              Mission {hud.missionId} · {hud.missionName}
            </div>
            <div className="text-xs font-semibold text-stone-100">{hud.objectiveText}</div>
          </div>
          {hud.bossActive && (
            <div className="mt-2 w-72 border border-red-500/70 bg-[#1a0d0e]/95 p-2 shadow-[0_6px_18px_rgba(0,0,0,0.8)]">
              <div className="flex items-center justify-between text-xs font-bold text-red-300">
                <span className="uppercase tracking-wide">{hud.bossName}</span>
                <span className="font-mono tabular-nums">
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="mt-1 h-2.5 w-full bg-stone-950 border border-red-900">
                <div
                  className="h-full bg-red-600 transition-all duration-100"
                  style={{ width: `${bossPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Score, Coins & Utility Buttons */}
        <div className="flex items-start gap-1.5 sm:gap-2">
          <div className="border border-stone-700/80 bg-[#0d1813]/92 px-2 sm:px-3 py-1 sm:py-1.5 text-right shadow-[0_4px_14px_rgba(0,0,0,0.65)]">
            <div className="text-[9px] sm:text-[10px] font-bold tracking-widest text-stone-400 uppercase">
              Score
            </div>
            <div
              data-testid="hud-score"
              className="font-mono text-sm sm:text-lg leading-tight font-bold tabular-nums text-stone-100"
            >
              {hud.score.toLocaleString()}
            </div>
            <div className="font-mono text-[10px] sm:text-[11px] font-semibold tabular-nums text-amber-400">
              {hud.coins.toLocaleString()} c
            </div>
          </div>

          <div className="pointer-events-auto flex gap-1 sm:gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center border border-stone-600 bg-[#0d1813]/95 text-stone-200 hover:border-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Restart mission"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="hidden sm:flex h-9 w-9 items-center justify-center border border-stone-600 bg-[#0d1813]/95 text-stone-200 hover:border-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause game"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center border border-amber-500/70 bg-[#1a2820]/95 text-amber-300 hover:bg-amber-500 hover:text-stone-950 transition-colors cursor-pointer"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Boss HP Banner */}
      {hud.bossActive && (
        <div className="md:hidden mx-auto mt-1 w-64 border border-red-500/70 bg-[#1a0d0e]/95 p-1.5">
          <div className="flex justify-between text-[11px] font-bold text-red-300">
            <span>{hud.bossName}</span>
            <span className="font-mono tabular-nums">{Math.round(bossPct)}%</span>
          </div>
          <div className="mt-1 h-2 w-full bg-stone-950">
            <div className="h-full bg-red-600" style={{ width: `${bossPct}%` }} />
          </div>
        </div>
      )}

      {/* BOTTOM AREA: Responsive Weapon Dock + Multitouch Controls */}
      <div className="flex flex-col gap-2">
        {/* Compact Weapon Bar on Mobile (< md) above touch controls so there is zero horizontal overflow */}
        <div className="pointer-events-auto flex md:hidden flex-col items-center gap-1">
          <div className="flex items-center gap-2 border border-stone-700/90 bg-[#0d1813]/92 px-2.5 py-0.5 text-[11px]">
            <span className="font-bold text-amber-300">{activeWeapon.shortName}</span>
            <span aria-hidden="true" className="text-stone-600">·</span>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onReload();
              }}
              className="font-mono font-bold tabular-nums text-stone-100 hover:text-amber-300 cursor-pointer"
            >
              {hud.reloading
                ? `RELOAD ${Math.round(hud.reloadProgress * 100)}%`
                : `${hud.ammo}/${hud.magSize}`}
            </button>
          </div>
          <div className="flex flex-wrap justify-center items-center gap-1 max-w-full">
            {WEAPON_ORDER.map((id: WeaponId, index: number) => {
              const unlocked = hud.unlockedWeapons.includes(id);
              const selected = hud.weaponId === id;
              const def = WEAPONS[id];
              return (
                <button
                  key={id}
                  type="button"
                  tabIndex={-1}
                  disabled={!unlocked}
                  aria-label={`Select ${def.shortName}`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectWeapon(index + 1);
                  }}
                  className={`px-2 py-1 text-[10px] font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                    selected
                      ? 'border-amber-400 bg-amber-500 text-stone-950 font-bold'
                      : unlocked
                      ? 'border-stone-700 bg-[#0d1813]/92 text-stone-200 hover:border-amber-500/60 cursor-pointer'
                      : 'border-stone-800 bg-stone-950/80 text-stone-600 cursor-not-allowed'
                  }`}
                >
                  <span className="font-mono opacity-75">{index + 1}</span>{' '}
                  {def.shortName}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-end justify-between gap-2">
          {/* Bottom-Left: Multitouch Virtual Joystick */}
          <div className="w-28 sm:w-36 shrink-0">
            {showTouchControls && (
              <div
                ref={joyBaseRef}
                aria-label="Movement joystick"
                onTouchStart={(e) => {
                  if (joyTouchId.current !== null) return;
                  const t = e.changedTouches[0];
                  joyTouchId.current = t.identifier;
                  updateJoystickFromPoint(t.clientX, t.clientY);
                }}
                onTouchMove={(e) => {
                  for (let i = 0; i < e.changedTouches.length; i++) {
                    const t = e.changedTouches[i];
                    if (t.identifier === joyTouchId.current) {
                      updateJoystickFromPoint(t.clientX, t.clientY);
                      break;
                    }
                  }
                }}
                onTouchEnd={(e) => {
                  for (let i = 0; i < e.changedTouches.length; i++) {
                    if (e.changedTouches[i].identifier === joyTouchId.current) {
                      resetJoystick();
                      break;
                    }
                  }
                }}
                onTouchCancel={resetJoystick}
                onPointerDown={(e) => {
                  if (e.pointerType === 'mouse') {
                    updateJoystickFromPoint(e.clientX, e.clientY);
                  }
                }}
                onPointerMove={(e) => {
                  if (e.pointerType === 'mouse' && e.buttons === 1) {
                    updateJoystickFromPoint(e.clientX, e.clientY);
                  }
                }}
                onPointerUp={resetJoystick}
                onPointerLeave={resetJoystick}
                className="pointer-events-auto relative h-24 w-24 sm:h-28 sm:w-28 rounded-full border-2 border-amber-400/50 bg-[#0b1410]/70 touch-none flex items-center justify-center"
              >
                <div
                  className="h-11 w-11 sm:h-12 sm:w-12 rounded-full border-2 border-amber-300 bg-amber-500/80 shadow-lg"
                  style={{
                    transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
                  }}
                />
              </div>
            )}
          </div>

          {/* Bottom-Center: Desktop Weapon Selection & Ammo Dock */}
          <div className="pointer-events-auto hidden md:flex flex-col items-center gap-1.5">
            <div className="flex items-center gap-2 border border-stone-700/90 bg-[#0d1813]/92 px-3 py-1 text-xs">
              <span className="font-bold text-amber-300">{activeWeapon.name}</span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span className="text-stone-400">{activeWeapon.role}</span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onReload();
                }}
                className="font-mono font-bold tabular-nums text-stone-100 hover:text-amber-300 cursor-pointer"
              >
                {hud.reloading
                  ? `RELOAD ${Math.round(hud.reloadProgress * 100)}%`
                  : `${hud.ammo}/${hud.magSize}`}
              </button>
            </div>

            <div className="flex items-center gap-1">
              {WEAPON_ORDER.map((id: WeaponId, index: number) => {
                const unlocked = hud.unlockedWeapons.includes(id);
                const selected = hud.weaponId === id;
                const def = WEAPONS[id];
                return (
                  <button
                    key={id}
                    type="button"
                    tabIndex={-1}
                    disabled={!unlocked}
                    aria-label={`Select ${def.shortName}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectWeapon(index + 1);
                    }}
                    className={`px-2.5 py-1.5 text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'border-amber-400 bg-amber-500 text-stone-950 font-bold'
                        : unlocked
                        ? 'border-stone-700 bg-[#0d1813]/92 text-stone-200 hover:border-amber-500/60 cursor-pointer'
                        : 'border-stone-800 bg-stone-950/80 text-stone-600 cursor-not-allowed'
                    }`}
                  >
                    <span className="font-mono opacity-75">{index + 1}</span>{' '}
                    {def.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom-Right: Multitouch Action Controls (Shoot, Jump, Grenade) */}
          <div className="flex w-36 sm:w-44 shrink-0 justify-end">
            {showTouchControls && (
              <div className="pointer-events-auto flex items-end gap-2 touch-none">
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Throw grenade"
                    onTouchStart={(e) => {
                      e.preventDefault();
                      onTouchGrenade();
                    }}
                    onClick={onTouchGrenade}
                    className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-orange-400 bg-orange-600/85 text-white font-bold shadow-lg active:scale-95"
                  >
                    <Flame className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Jump"
                    onTouchStart={(e) => {
                      e.preventDefault();
                      onTouchJump(true);
                    }}
                    onTouchEnd={(e) => {
                      e.preventDefault();
                      onTouchJump(false);
                    }}
                    onTouchCancel={() => onTouchJump(false)}
                    onMouseDown={() => onTouchJump(true)}
                    onMouseUp={() => onTouchJump(false)}
                    className="flex h-13 w-13 items-center justify-center rounded-full border-2 border-emerald-400 bg-emerald-700/85 text-[11px] font-bold text-white shadow-lg active:scale-95"
                  >
                    JUMP
                  </button>
                </div>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Shoot weapon"
                  onTouchStart={(e) => {
                    e.preventDefault();
                    onTouchShoot(true);
                  }}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    onTouchShoot(false);
                  }}
                  onTouchCancel={() => onTouchShoot(false)}
                  onMouseDown={() => onTouchShoot(true)}
                  onMouseUp={() => onTouchShoot(false)}
                  className="flex h-18 w-18 sm:h-20 sm:w-20 items-center justify-center rounded-full border-2 border-amber-300 bg-red-700/90 font-display text-lg sm:text-xl font-bold tracking-wider text-white shadow-xl active:scale-95"
                >
                  FIRE
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

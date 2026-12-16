'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Crosshair,
  Home,
  LogIn,
  LogOut,
  Map,
  Play,
  Settings,
  Shield,
  Trophy,
} from 'lucide-react';
import titleBackdrop from '@/src/assets/images/khmer_title_backdrop_1797322051774.jpg';
import { AnnouncementRecord, PlayerProgressData } from '@/lib/game/types';
import { getMissionById } from '@/lib/game/levels';

interface TitleScreenProps {
  progress: PlayerProgressData;
  userEmail: string | null;
  userName: string | null;
  isAdmin: boolean;
  announcements: AnnouncementRecord[];
  activeMissionOverride?: { id: number; name: string; subtitle: string };
  onPlay: () => void;
  onOpenMissions: () => void;
  onOpenArmory: () => void;
  onOpenLeaderboard: () => void;
  onOpenSettings: () => void;
  onOpenAdmin: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  progress,
  userEmail,
  userName,
  isAdmin,
  announcements,
  activeMissionOverride,
  onPlay,
  onOpenMissions,
  onOpenArmory,
  onOpenLeaderboard,
  onOpenSettings,
  onSignIn,
  onSignOut,
}) => {
  const baseMission = getMissionById(progress.currentMission);
  const activeMission = activeMissionOverride ?? {
    id: baseMission.id,
    name: baseMission.name,
    subtitle: baseMission.subtitle,
  };

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between overflow-hidden bg-[#0b130f]">
      {/* Illustrated Key-Art Backdrop with calm left negative space */}
      <div className="pointer-events-none absolute inset-0">
        <Image
          src={titleBackdrop}
          alt="Khmer Warrior standing in golden Cambodian rainforest overlooking Angkor spires"
          fill
          priority
          referrerPolicy="no-referrer"
          className="object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#09120e]/95 via-[#09120e]/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09120e]/90 via-transparent to-[#09120e]/40" />
      </div>

      {/* Top utility corner: Home Link + Coins + Account */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-3 sm:px-10 sm:pt-6">
        <div className="flex items-center gap-2.5 sm:gap-3 text-xs font-medium text-stone-300">
          <Link
            href="/home"
            className="inline-flex items-center gap-1.5 border border-stone-700/80 bg-[#121e18]/90 px-2.5 py-1.5 text-xs font-semibold text-stone-200 hover:border-amber-500/60 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
          >
            <Home className="h-3.5 w-3.5 text-amber-400" />
            Home
          </Link>
          <span className="font-mono tabular-nums text-amber-400 font-bold">
            {progress.coins.toLocaleString()} Coins
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-stone-600">·</span>
          <span className="hidden sm:inline font-mono tabular-nums text-stone-300">
            Best {progress.bestScore.toLocaleString()}
          </span>
          <span aria-hidden="true" className="hidden md:inline text-stone-600">·</span>
          <span className="hidden md:inline text-stone-400">
            Missions {progress.completedMissions.length}/5
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 border border-red-500/60 bg-[#1d1112]/90 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-950/90 transition-colors whitespace-nowrap shrink-0"
            >
              <Shield className="h-3.5 w-3.5" />
              Admin
            </Link>
          )}
          {userEmail ? (
            <button
              type="button"
              onClick={onSignOut}
              aria-label={`Sign out ${userName || userEmail}`}
              className="inline-flex items-center gap-1.5 border border-stone-700 bg-[#121e18]/90 px-3 py-2 text-xs font-semibold text-stone-200 hover:border-amber-500/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 text-amber-400" />
              <span className="max-w-[120px] truncate">{userName || 'Soldier'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 border border-amber-500/50 bg-[#121e18]/90 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </button>
          )}
        </div>
      </div>

      {/* Main Left-Third Title Emblem & Primary CTA */}
      <main className="relative z-10 flex flex-1 flex-col justify-center px-6 sm:px-12 lg:px-16 max-w-xl">
        <svg
          viewBox="0 0 460 150"
          role="img"
          aria-label="Khmer Warrior"
          className="w-full max-w-[360px] sm:max-w-[430px] drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)]"
        >
          <path
            d="M28 24 L38 6 L48 24 L56 14 L62 28 L14 28 L20 14 Z"
            fill="#eab308"
            stroke="#1c1917"
            strokeWidth="2"
          />
          <rect x="74" y="16" width="140" height="6" fill="#b91c1c" />
          <rect x="90" y="16" width="14" height="6" fill="#f8fafc" />
          <rect x="118" y="16" width="14" height="6" fill="#f8fafc" />
          <rect x="146" y="16" width="14" height="6" fill="#f8fafc" />
          <rect x="174" y="16" width="14" height="6" fill="#f8fafc" />
          <rect x="202" y="16" width="12" height="6" fill="#f8fafc" />

          <text
            x="10"
            y="84"
            fontFamily="var(--font-display), 'Barlow Condensed', sans-serif"
            fontWeight="700"
            fontSize="74"
            letterSpacing="3"
            fill="#fef3c7"
            stroke="#0b130f"
            strokeWidth="7"
            paintOrder="stroke fill"
          >
            KHMER
          </text>
          <text
            x="10"
            y="140"
            fontFamily="var(--font-display), 'Barlow Condensed', sans-serif"
            fontWeight="700"
            fontSize="64"
            letterSpacing="4"
            fill="#eab308"
            stroke="#0b130f"
            strokeWidth="7"
            paintOrder="stroke fill"
          >
            WARRIOR
          </text>
        </svg>

        <p className="mt-2 text-sm text-stone-300 max-w-md leading-relaxed">
          Mission {activeMission.id}: <span className="font-semibold text-amber-200">{activeMission.name}</span>
          <span aria-hidden="true" className="mx-2 text-stone-500">·</span>
          <span>{activeMission.subtitle}</span>
        </p>

        {announcements.length > 0 && (
          <div className="mt-3 border-b border-amber-500/30 pb-2 text-xs text-amber-200/90 max-w-md">
            <span className="font-bold text-amber-400">{announcements[0].title}:</span>{' '}
            {announcements[0].body}
          </div>
        )}

        {/* Primary CTA + Compact Action Row */}
        <div className="mt-5 sm:mt-6 flex flex-col gap-2.5 sm:gap-3 max-w-sm">
          <button
            type="button"
            data-start="true"
            onClick={onPlay}
            className="flex w-full items-center justify-center gap-3 border-2 border-amber-300 bg-amber-500 px-6 py-3 sm:py-3.5 font-display text-2xl font-bold tracking-wider text-stone-950 shadow-[0_8px_24px_rgba(0,0,0,0.65)] hover:bg-amber-400 active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
          >
            <Play className="h-6 w-6 fill-stone-950" />
            {progress.completedMissions.length > 0 ? `Continue Mission ${activeMission.id}` : 'Play Mission 1'}
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenMissions}
              className="flex items-center justify-center gap-2 border border-stone-600/80 bg-[#121e18]/92 px-4 py-2 sm:py-2.5 text-sm font-semibold text-stone-100 hover:border-amber-400 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Map className="h-4 w-4 text-amber-400" />
              Missions
            </button>
            <button
              type="button"
              onClick={onOpenArmory}
              className="flex items-center justify-center gap-2 border border-stone-600/80 bg-[#121e18]/92 px-4 py-2 sm:py-2.5 text-sm font-semibold text-stone-100 hover:border-amber-400 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Crosshair className="h-4 w-4 text-amber-400" />
              Armory &amp; Hero
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="flex items-center justify-center gap-2 border border-stone-600/80 bg-[#121e18]/92 px-4 py-2 sm:py-2.5 text-sm font-semibold text-stone-100 hover:border-amber-400 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trophy className="h-4 w-4 text-amber-400" />
              Leaderboard
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center justify-center gap-2 border border-stone-600/80 bg-[#121e18]/92 px-4 py-2 sm:py-2.5 text-sm font-semibold text-stone-100 hover:border-amber-400 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Settings className="h-4 w-4 text-amber-400" />
              Settings
            </button>
          </div>
        </div>
      </main>

      {/* Flat Borderless Control Hint in Bottom Safe Margin */}
      <div className="relative z-10 px-10 pb-3 sm:px-16 sm:pb-5 text-center text-xs text-stone-400">
        <span className="hidden sm:inline">
          A / D Move · W / Space Jump · S Crouch · J / Click Shoot · K Grenade · Q / E Weapon · R Reload · Esc Pause
        </span>
        <span className="sm:hidden">
          Touch Joystick Move · Tap Fire, Jump &amp; Grenade · Auto-Landscape Active
        </span>
      </div>
    </div>
  );
};

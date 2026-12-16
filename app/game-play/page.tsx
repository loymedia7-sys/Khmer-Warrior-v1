'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Ban, Home, Loader2, LogOut } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { KhmerWarriorApp } from '@/components/KhmerWarriorApp';

export default function GamePlayPage() {
  const router = useRouter();
  const { authReady, profileReady, user, banned, needsOnboarding, signOutUser } = useAuth();

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      const qs = typeof window !== 'undefined' ? window.location.search : '';
      const nextTarget = `/game-play${qs}`;
      router.replace(`/login?next=${encodeURIComponent(nextTarget)}`);
      return;
    }
    if (profileReady && needsOnboarding) {
      router.replace('/login?next=/game-play');
    }
  }, [authReady, profileReady, user, needsOnboarding, router]);

  if (!authReady || !user || !profileReady || needsOnboarding) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#080f0c] px-6 text-center text-stone-100">
        <div className="flex flex-col items-center gap-4 border border-amber-500/40 bg-[#0d1813] px-10 py-8 shadow-2xl">
          <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
          <div>
            <div className="font-display text-3xl font-bold tracking-wider text-amber-300">
              KHMER WARRIOR
            </div>
            <p className="mt-1 text-xs text-stone-400">
              {!authReady
                ? 'Verifying operative session...'
                : !user
                ? 'Redirecting to player login...'
                : 'Loading tactical profile & armory...'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (banned) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#080510] px-6 text-center text-stone-100">
        <div className="max-w-md border border-red-500/60 bg-[#140b18] p-8 shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center border border-red-500/60 bg-red-950/60 text-red-400">
            <Ban className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-wide text-red-300">
            ACCOUNT SUSPENDED
          </h1>
          <p className="mt-2 text-sm text-stone-300 leading-relaxed">
            Your Khmer Warrior account has been restricted by an administrator. Gameplay deployment
            and leaderboard submissions are currently disabled.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/home"
              className="inline-flex items-center gap-2 border border-stone-700 bg-[#1b1228] px-4 py-2 text-xs font-semibold text-stone-200 hover:border-amber-400 hover:text-amber-300 transition-colors"
            >
              <Home className="h-4 w-4" />
              Return Home
            </Link>
            <button
              type="button"
              onClick={() => signOutUser().then(() => router.push('/home'))}
              className="inline-flex items-center gap-2 bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <KhmerWarriorApp />;
}

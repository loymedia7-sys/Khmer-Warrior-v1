'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Crosshair,
  Flag,
  Gamepad2,
  Home,
  LayoutDashboard,
  Loader2,
  LogOut,
  Map,
  Menu,
  Radio,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { LanguageToggle, useLanguage } from '@/components/LanguageProvider';
import { AdminAnalyticsView } from '@/components/admin/AdminAnalyticsView';
import { AdminMissionsView, AdminWeaponsItemsView } from '@/components/admin/AdminCatalogViews';
import { AdminLivePlayersView } from '@/components/admin/AdminLivePlayersView';
import { AdminLeaderboardView, AdminReportsView } from '@/components/admin/AdminModerationViews';
import { AdminOverviewView } from '@/components/admin/AdminOverviewView';
import { AdminPlayersView } from '@/components/admin/AdminPlayersView';
import { AdminSettingsView } from '@/components/admin/AdminSettingsView';
import {
  AdminDatasetBundle,
  adminFetchDashboardBundle,
  subscribeLivePlayers,
} from '@/lib/firebase/service';
import { LivePlayerRecord } from '@/lib/game/types';
import { AUTHORIZED_ADMIN_EMAIL, isAuthorizedAdminEmail } from '@/lib/platform/adminAccess';
import { isPlayerOnline } from '@/lib/platform/analytics';

type AdminSection =
  | 'overview'
  | 'players'
  | 'live_players'
  | 'analytics'
  | 'missions'
  | 'weapons_items'
  | 'leaderboard'
  | 'reports'
  | 'settings';

const NAV_ITEMS: {
  id: AdminSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'players', label: 'Players', icon: Users },
  { id: 'live_players', label: 'Live Players', icon: Radio },
  { id: 'analytics', label: 'Game Analytics', icon: BarChart3 },
  { id: 'missions', label: 'Missions', icon: Map },
  { id: 'weapons_items', label: 'Weapons & Items', icon: Crosshair },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { id: 'reports', label: 'Reports', icon: Flag },
  { id: 'settings', label: 'Admin Settings', icon: Settings },
];

export default function AdminDashboardPage() {
  const router = useRouter();
  const { authReady, profileReady, user, isAdmin, isSuperAdmin, signOutUser } = useAuth();
  const { locale, t } = useLanguage();

  const [section, setSection] = useState<AdminSection>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bundle, setBundle] = useState<AdminDatasetBundle | null>(null);
  const [livePlayers, setLivePlayers] = useState<LivePlayerRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  const showNotice = useCallback((text: string, tone: 'ok' | 'err' = 'ok') => {
    setNotice({ text, tone });
    window.setTimeout(() => {
      setNotice((cur) => (cur?.text === text ? null : cur));
    }, 4500);
  }, []);

  const loadBundle = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const next = await adminFetchDashboardBundle();
      setBundle(next);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Failed to query Firestore admin collections. Check verified admin rules.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const hasAdminAccess = Boolean(
    user && isAdmin && isAuthorizedAdminEmail(user.email, user.emailVerified)
  );

  // Load admin dataset & subscribe to real-time live_players only for verified authorized admin
  useEffect(() => {
    if (!authReady || !profileReady || !hasAdminAccess) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadBundle();
    });
    const unsub = subscribeLivePlayers(
      (rows) => setLivePlayers(rows),
      () => {
        // Presence subscription error handled gracefully
      }
    );
    const timer = window.setInterval(() => setNowTick(Date.now()), 5000);
    return () => {
      active = false;
      unsub();
      window.clearInterval(timer);
    };
  }, [authReady, profileReady, hasAdminAccess, loadBundle]);

  const handleLogout = async () => {
    await signOutUser();
    router.push('/home');
  };

  // Loading auth state
  if (!authReady || (user && !profileReady)) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#080510] px-6 text-stone-100">
        <div className="flex flex-col items-center gap-3 border border-purple-900/60 bg-[#130c22] px-10 py-8">
          <Loader2 className="h-7 w-7 animate-spin text-amber-400" />
          <p className="text-xs text-stone-300">{t.admin.verifying}</p>
        </div>
      </div>
    );
  }

  // Unauthenticated gate -> prompt to sign in (no public admin signup!)
  if (!user) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#080510] px-6 text-center text-stone-100">
        <div className="max-w-md border border-purple-900/60 bg-[#130c22] p-8 shadow-2xl">
          <div className="mb-4 flex justify-end">
            <LanguageToggle />
          </div>
          <div className="mx-auto flex h-12 w-12 items-center justify-center border border-amber-400/60 bg-amber-500/10 text-amber-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1
            className={`mt-4 font-display text-3xl font-bold tracking-wide text-amber-300 ${
              locale === 'km' ? 'leading-snug' : ''
            }`}
          >
            {t.admin.commandAccessTitle}
          </h1>
          <p className="mt-2 text-xs text-stone-300 leading-relaxed">
            {t.admin.commandAccessDesc}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/login?next=/admin"
              className="bg-amber-500 px-5 py-2.5 text-xs font-bold text-stone-950 hover:bg-amber-400 transition-colors"
            >
              {t.admin.signInAsAdmin}
            </Link>
            <Link
              href="/home"
              className="border border-purple-800 bg-[#0d0818] px-4 py-2.5 text-xs font-semibold text-stone-200 hover:border-amber-400 transition-colors"
            >
              {t.common.backToHome}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated non-admin gate (blocks every email other than verified loymedia7@gmail.com)
  if (!hasAdminAccess) {
    const isUnverifiedOwnerEmail =
      user.email?.trim().toLowerCase() === AUTHORIZED_ADMIN_EMAIL && !user.emailVerified;
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#080510] px-6 text-center text-stone-100">
        <div className="max-w-md border border-red-500/60 bg-[#140b18] p-8 shadow-2xl">
          <div className="mb-4 flex justify-end">
            <LanguageToggle />
          </div>
          <div className="mx-auto flex h-12 w-12 items-center justify-center border border-red-500/60 bg-red-950/50 text-red-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1
            className={`mt-4 font-display text-3xl font-bold tracking-wide text-red-300 ${
              locale === 'km' ? 'leading-snug' : ''
            }`}
          >
            {t.admin.accessRestrictedTitle}
          </h1>
          <p className="mt-2 text-xs text-stone-300 leading-relaxed">
            {isUnverifiedOwnerEmail ? (
              <>
                {t.admin.unverifiedEmailPrefix}{' '}
                <strong className="text-stone-100">{user.email}</strong>,{' '}
                {t.admin.unverifiedEmailSuffix}
              </>
            ) : (
              <>
                {t.admin.nonAdminPrefix}{' '}
                <strong className="text-stone-100">{user.email}</strong>.{' '}
                {t.admin.nonAdminSuffix}
              </>
            )}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/game-play"
              className="inline-flex items-center gap-1.5 bg-amber-500 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-400"
            >
              <Gamepad2 className="h-4 w-4" />
              {t.admin.playKhmerWarrior}
            </Link>
            <Link
              href="/home"
              className="inline-flex items-center gap-1.5 border border-purple-800 px-4 py-2 text-xs font-semibold text-stone-200 hover:border-amber-400"
            >
              <Home className="h-4 w-4" />
              {t.common.home}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 border border-red-500/60 px-4 py-2 text-xs font-semibold text-red-300 hover:bg-red-600 hover:text-white cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              {t.common.signOut}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const onlineCount = livePlayers.filter((lp) => isPlayerOnline(lp.lastSeenAt, nowTick)).length;
  const openReportsCount = bundle
    ? bundle.reports.filter((r) => r.status === 'open' || r.status === 'investigating').length
    : 0;
  const activeNav = NAV_ITEMS.find((n) => n.id === section)!;

  return (
    <div className="flex min-h-dvh bg-[#080510] text-stone-100">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/75 lg:hidden"
        />
      )}

      {/* Left Sidebar (Exact 10-Item Admin Navigation) */}
      <aside
        aria-label="Admin dashboard navigation"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-purple-900/60 bg-[#110a1f] transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-purple-900/60 px-5 py-4">
          <Link href="/home" className="flex items-center gap-2.5">
            <img
              src="/avatars/emblem.jpg"
              alt="Khmer Warrior Crest"
              className="h-9 w-9 border border-amber-400/70 object-cover"
            />
            <div>
              <div
                className={`font-display text-xl font-bold tracking-wider text-amber-300 ${
                  locale === 'km' ? 'leading-snug' : 'leading-none'
                }`}
              >
                {t.common.brandTitle}
              </div>
              <div className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-red-400">
                {isSuperAdmin ? t.admin.superAdmin : t.admin.adminConsole}
              </div>
            </div>
          </Link>
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-stone-400 hover:text-amber-300 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'border-amber-400/80 bg-amber-500 text-stone-950 font-bold'
                    : 'border-transparent text-stone-300 hover:border-purple-800/80 hover:bg-[#19102d] hover:text-amber-200'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {t.admin.nav[item.id]}
                </span>
                {item.id === 'live_players' && onlineCount > 0 && (
                  <span
                    className={`font-mono text-[10px] font-bold px-1.5 py-0.5 ${
                      active
                        ? 'bg-stone-950 text-amber-300'
                        : 'bg-emerald-950 text-emerald-300 border border-emerald-500/50'
                    }`}
                  >
                    {onlineCount}
                  </span>
                )}
                {item.id === 'reports' && openReportsCount > 0 && (
                  <span
                    className={`font-mono text-[10px] font-bold px-1.5 py-0.5 ${
                      active
                        ? 'bg-stone-950 text-amber-300'
                        : 'bg-red-950 text-red-300 border border-red-500/50'
                    }`}
                  >
                    {openReportsCount}
                  </span>
                )}
              </button>
            );
          })}

          {/* 10th Sidebar Item: Logout */}
          <div className="pt-3 mt-3 border-t border-purple-900/50">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 border border-transparent px-3.5 py-2.5 text-left text-xs font-semibold text-red-300 hover:border-red-500/50 hover:bg-red-950/40 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {t.common.logout}
            </button>
          </div>
        </nav>

        {/* Bottom quick links */}
        <div className="border-t border-purple-900/60 p-4 text-[11px] text-stone-400 space-y-2">
          <div className="truncate font-mono text-stone-300">{user.email}</div>
          <div className="flex gap-2">
            <Link
              href="/game-play"
              className="flex-1 border border-purple-800 bg-[#0a0613] py-1.5 text-center font-semibold text-amber-300 hover:border-amber-400"
            >
              {t.admin.openGame}
            </Link>
            <Link
              href="/home"
              className="flex-1 border border-purple-800 bg-[#0a0613] py-1.5 text-center font-semibold text-stone-300 hover:border-amber-400"
            >
              {t.admin.landing}
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-purple-900/60 bg-[#0c0716]/95 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setSidebarOpen(true)}
              className="flex h-9 w-9 items-center justify-center border border-purple-800 bg-[#130c22] text-stone-200 lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1
                className={`font-display text-2xl sm:text-3xl font-bold tracking-wide text-stone-100 truncate ${
                  locale === 'km' ? 'leading-snug' : 'leading-none'
                }`}
              >
                {locale === 'km'
                  ? t.admin.nav[activeNav.id]
                  : t.admin.nav[activeNav.id].toUpperCase()}
              </h1>
              <p className="mt-0.5 text-[11px] text-stone-400 hidden sm:block">
                {t.admin.headerSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle />
            <button
              type="button"
              disabled={loading}
              onClick={loadBundle}
              className="inline-flex items-center gap-1.5 border border-purple-800 bg-[#130c22] px-3 py-2 text-xs font-semibold text-stone-200 hover:border-amber-400 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              {t.common.refresh}
            </button>
          </div>
        </header>

        {/* Feedback Toast / Error */}
        <main className="flex-1 p-4 sm:p-6 space-y-5 max-w-[1440px] w-full mx-auto">
          {notice && (
            <div
              role="status"
              className={`border px-4 py-2.5 text-xs font-medium ${
                notice.tone === 'err'
                  ? 'border-red-500/70 bg-red-950/60 text-red-200'
                  : 'border-emerald-500/60 bg-emerald-950/50 text-emerald-200'
              }`}
            >
              {notice.text}
            </div>
          )}

          {loadError && (
            <div className="border border-red-500/60 bg-red-950/40 p-4 text-xs text-red-200">
              {loadError}
            </div>
          )}

          {!bundle && loading ? (
            <div className="flex h-64 items-center justify-center border border-purple-900/50 bg-[#130c22]">
              <div className="flex items-center gap-2.5 text-xs text-stone-300">
                <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
                {t.admin.loadingRecords}
              </div>
            </div>
          ) : bundle ? (
            <>
              {section === 'overview' && (
                <AdminOverviewView data={bundle} livePlayers={livePlayers} nowTick={nowTick} />
              )}
              {section === 'players' && (
                <AdminPlayersView
                  actor={user}
                  data={bundle}
                  onRefresh={loadBundle}
                  onNotify={showNotice}
                />
              )}
              {section === 'live_players' && (
                <AdminLivePlayersView livePlayers={livePlayers} nowTick={nowTick} />
              )}
              {section === 'analytics' && (
                <AdminAnalyticsView data={bundle} nowTick={nowTick} />
              )}
              {section === 'missions' && (
                <AdminMissionsView
                  actor={user}
                  data={bundle}
                  onRefresh={loadBundle}
                  onNotify={showNotice}
                />
              )}
              {section === 'weapons_items' && (
                <AdminWeaponsItemsView
                  actor={user}
                  data={bundle}
                  onRefresh={loadBundle}
                  onNotify={showNotice}
                />
              )}
              {section === 'leaderboard' && (
                <AdminLeaderboardView
                  actor={user}
                  data={bundle}
                  nowTick={nowTick}
                  onRefresh={loadBundle}
                  onNotify={showNotice}
                />
              )}
              {section === 'reports' && (
                <AdminReportsView
                  actor={user}
                  data={bundle}
                  nowTick={nowTick}
                  onRefresh={loadBundle}
                  onNotify={showNotice}
                />
              )}
              {section === 'settings' && (
                <AdminSettingsView
                  actor={user}
                  isSuperAdmin={isSuperAdmin}
                  data={bundle}
                  onRefresh={loadBundle}
                  onNotify={showNotice}
                />
              )}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}

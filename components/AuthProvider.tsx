'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, logOut } from '@/lib/firebase/firebase';
import {
  DEFAULT_PLAYER_PROGRESS,
  ensurePlatformPlayerRecords,
  loadLocalProgress,
  removeLivePlayerHeartbeat,
  updatePlayerOnboardingProfile,
} from '@/lib/firebase/service';
import {
  PlayerProgressData,
  PlayerStatsRecord,
  UserAccountRecord,
  UserRole,
} from '@/lib/game/types';
import { evaluateAdminAccess } from '@/lib/platform/adminAccess';

interface AuthContextValue {
  authReady: boolean;
  profileReady: boolean;
  user: User | null;
  account: UserAccountRecord | null;
  progress: PlayerProgressData;
  stats: PlayerStatsRecord | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  role: UserRole;
  banned: boolean;
  needsOnboarding: boolean;
  syncError: string | null;
  refreshPlayerState: () => Promise<void>;
  completeOnboarding: (username: string, avatar: string) => Promise<void>;
  setProgressLocal: (next: PlayerProgressData) => void;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [account, setAccount] = useState<UserAccountRecord | null>(null);
  const [progress, setProgress] = useState<PlayerProgressData>(() => DEFAULT_PLAYER_PROGRESS);
  const [stats, setStats] = useState<PlayerStatsRecord | null>(null);
  const [banned, setBanned] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const hydrationIdRef = useRef(0);

  // Strictly derived synchronously from the active Firebase Auth user so
  // ONLY verified loymedia7@gmail.com can ever have admin access, with zero stale state.
  const adminAccess = useMemo(() => evaluateAdminAccess(user), [user]);

  const hydrateUser = useCallback(async (nextUser: User | null) => {
    const reqId = ++hydrationIdRef.current;

    if (!nextUser) {
      setAccount(null);
      setStats(null);
      setBanned(false);
      setNeedsOnboarding(false);
      setSyncError(null);
      setProgress(loadLocalProgress());
      setProfileReady(true);
      return;
    }

    setProfileReady(false);
    setAccount(null);
    setStats(null);
    setBanned(false);
    setNeedsOnboarding(false);
    setSyncError(null);

    try {
      const local = loadLocalProgress();
      const result = await ensurePlatformPlayerRecords(nextUser, { localFallback: local });
      if (hydrationIdRef.current !== reqId) return;
      setAccount(result.account);
      setProgress(result.progress);
      setStats(result.stats);
      setBanned(result.suspended);
      setNeedsOnboarding(result.needsOnboarding);
      setSyncError(null);
    } catch {
      if (hydrationIdRef.current !== reqId) return;
      setSyncError('Cloud sync paused — check connection and retry.');
    } finally {
      if (hydrationIdRef.current === reqId) {
        setProfileReady(true);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) setProgress(loadLocalProgress());
    });
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      await hydrateUser(nextUser);
    });
    return () => {
      active = false;
      unsub();
    };
  }, [hydrateUser]);

  const refreshPlayerState = useCallback(async () => {
    await hydrateUser(auth.currentUser);
  }, [hydrateUser]);

  const completeOnboarding = useCallback(async (username: string, avatar: string) => {
    const active = auth.currentUser;
    if (!active) return;
    const result = await updatePlayerOnboardingProfile(active, username, avatar);
    setAccount(result.account);
    setProgress(result.progress);
    setStats(result.stats);
    setBanned(result.suspended);
    setNeedsOnboarding(false);
  }, []);

  const signOutUser = useCallback(async () => {
    if (auth.currentUser) {
      await removeLivePlayerHeartbeat(auth.currentUser.uid);
    }
    await logOut();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        profileReady,
        user,
        account,
        progress,
        stats,
        isAdmin: adminAccess.isAdmin,
        isSuperAdmin: adminAccess.isSuperAdmin,
        role: adminAccess.role,
        banned,
        needsOnboarding,
        syncError,
        refreshPlayerState,
        completeOnboarding,
        setProgressLocal: setProgress,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

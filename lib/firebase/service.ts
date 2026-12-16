'use client';

import { sendPasswordResetEmail, User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { DEFAULT_GAME_CONFIG } from '../game/rules';
import {
  AccountStatus,
  AdminLogRecord,
  AdminRole,
  AdminUserRecord,
  AnnouncementRecord,
  CoinTransactionRecord,
  CoinTransactionType,
  GameSessionRecord,
  GameState,
  GlobalGameConfig,
  HairId,
  LeaderboardRecord,
  LivePlayerRecord,
  LoginHistoryRecord,
  MissionCatalogOverride,
  MissionProgressRecord,
  OutfitCatalogOverride,
  OutfitId,
  PlayerProgressData,
  PlayerStatsRecord,
  ReportRecord,
  RunSummary,
  ScoreRecord,
  UserAccountRecord,
  UserRole,
  WeaponCatalogOverride,
  WeaponId,
  WeaponSkinId,
} from '../game/types';
import {
  DEFAULT_AVATAR_URL,
  derivePlayerId,
  detectDeviceType,
  resolveAccountStatus,
} from '../platform/analytics';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';

const LOCAL_STORAGE_KEY = 'khmer_warrior_progress_v1';

export const DEFAULT_PLAYER_PROGRESS: PlayerProgressData = {
  displayName: 'Khmer Ranger',
  coins: 150,
  bestScore: 0,
  currentMission: 1,
  completedMissions: [],
  unlockedWeapons: ['pistol', 'rifle', 'shotgun'],
  weaponLevels: { pistol: 1, rifle: 1, shotgun: 1, mg: 1, rocket: 1 },
  unlockedOutfits: ['ranger'],
  equippedOutfit: 'ranger',
  equippedHair: 'krama',
  equippedWeaponSkin: 'tactical',
  totalKills: 0,
  villagersRescued: 0,
  gamesPlayed: 0,
};

const VALID_WEAPONS: WeaponId[] = ['pistol', 'rifle', 'shotgun', 'mg', 'rocket'];
const VALID_OUTFITS: OutfitId[] = ['ranger', 'angkor', 'mekong', 'lotus'];
const VALID_HAIRS: HairId[] = ['krama', 'boonie', 'crew'];
const VALID_SKINS: WeaponSkinId[] = ['tactical', 'gold_angkor', 'jade_jungle'];

export function sanitizeString(val: string, maxLen: number, fallback = ''): string {
  const trimmed = (val || '').trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function sanitizeUsername(val: string, fallback = 'Ranger'): string {
  const cleaned = sanitizeString(val, 32, fallback);
  return cleaned.length >= 2 ? cleaned : `${cleaned}_1`.slice(0, 32);
}

export function sanitizeProgress(raw: Partial<PlayerProgressData>): PlayerProgressData {
  const unlockedWeapons = Array.isArray(raw.unlockedWeapons)
    ? raw.unlockedWeapons.filter((w): w is WeaponId => VALID_WEAPONS.includes(w)).slice(0, 6)
    : DEFAULT_PLAYER_PROGRESS.unlockedWeapons;
  if (!unlockedWeapons.includes('pistol')) unlockedWeapons.unshift('pistol');

  const unlockedOutfits = Array.isArray(raw.unlockedOutfits)
    ? raw.unlockedOutfits.filter((o): o is OutfitId => VALID_OUTFITS.includes(o)).slice(0, 6)
    : DEFAULT_PLAYER_PROGRESS.unlockedOutfits;
  if (!unlockedOutfits.includes('ranger')) unlockedOutfits.unshift('ranger');

  const completedMissions = Array.isArray(raw.completedMissions)
    ? Array.from(new Set(raw.completedMissions.filter((m) => typeof m === 'number' && m >= 1 && m <= 5))).slice(0, 5)
    : [];

  const weaponLevels: Record<WeaponId, number> = {
    pistol: Math.max(1, Math.min(5, Math.round(raw.weaponLevels?.pistol ?? 1))),
    rifle: Math.max(1, Math.min(5, Math.round(raw.weaponLevels?.rifle ?? 1))),
    shotgun: Math.max(1, Math.min(5, Math.round(raw.weaponLevels?.shotgun ?? 1))),
    mg: Math.max(1, Math.min(5, Math.round(raw.weaponLevels?.mg ?? 1))),
    rocket: Math.max(1, Math.min(5, Math.round(raw.weaponLevels?.rocket ?? 1))),
  };

  return {
    displayName: sanitizeString(raw.displayName || '', 60, 'Khmer Ranger'),
    coins: Math.max(0, Math.min(10_000_000, Math.round(raw.coins ?? DEFAULT_PLAYER_PROGRESS.coins))),
    bestScore: Math.max(0, Math.min(100_000_000, Math.round(raw.bestScore ?? 0))),
    currentMission: Math.max(1, Math.min(5, Math.round(raw.currentMission ?? 1))),
    completedMissions,
    unlockedWeapons,
    weaponLevels,
    unlockedOutfits,
    equippedOutfit: VALID_OUTFITS.includes(raw.equippedOutfit as OutfitId)
      ? (raw.equippedOutfit as OutfitId)
      : 'ranger',
    equippedHair: VALID_HAIRS.includes(raw.equippedHair as HairId)
      ? (raw.equippedHair as HairId)
      : 'krama',
    equippedWeaponSkin: VALID_SKINS.includes(raw.equippedWeaponSkin as WeaponSkinId)
      ? (raw.equippedWeaponSkin as WeaponSkinId)
      : 'tactical',
    totalKills: Math.max(0, Math.round(raw.totalKills ?? 0)),
    villagersRescued: Math.max(0, Math.round(raw.villagersRescued ?? 0)),
    gamesPlayed: Math.max(0, Math.round(raw.gamesPlayed ?? 0)),
  };
}

export function loadLocalProgress(): PlayerProgressData {
  if (typeof window === 'undefined') return { ...DEFAULT_PLAYER_PROGRESS };
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PLAYER_PROGRESS };
    return sanitizeProgress(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PLAYER_PROGRESS };
  }
}

export function saveLocalProgress(progress: PlayerProgressData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(sanitizeProgress(progress)));
  } catch {
    // ignore storage quota errors
  }
}

export interface AdminAccessInfo {
  isAdmin: boolean;
  isSuperAdmin: boolean;
  role: UserRole;
}

export async function checkAdminAccess(user: User | null): Promise<AdminAccessInfo> {
  if (!user) return { isAdmin: false, isSuperAdmin: false, role: 'player' };
  if (user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return { isAdmin: true, isSuperAdmin: true, role: 'super_admin' };
  }
  if (!user.emailVerified) {
    return { isAdmin: false, isSuperAdmin: false, role: 'player' };
  }
  try {
    const adminUserSnap = await getDoc(doc(db, 'admin_users', user.uid));
    if (adminUserSnap.exists()) {
      const role = (adminUserSnap.data().role as AdminRole) || 'admin';
      return {
        isAdmin: true,
        isSuperAdmin: role === 'super_admin',
        role,
      };
    }
    const legacySnap = await getDoc(doc(db, 'admins', user.uid));
    if (legacySnap.exists()) {
      return { isAdmin: true, isSuperAdmin: false, role: 'admin' };
    }
  } catch {
    return { isAdmin: false, isSuperAdmin: false, role: 'player' };
  }
  return { isAdmin: false, isSuperAdmin: false, role: 'player' };
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  const access = await checkAdminAccess(user);
  return access.isAdmin;
}

export interface EnsurePlayerResult {
  account: UserAccountRecord;
  progress: PlayerProgressData;
  stats: PlayerStatsRecord;
  suspended: boolean;
  needsOnboarding: boolean;
}

export async function ensurePlatformPlayerRecords(
  user: User,
  options?: {
    localFallback?: PlayerProgressData;
    username?: string;
    avatar?: string;
    acceptedTerms?: boolean;
    recordLogin?: boolean;
  }
): Promise<EnsurePlayerResult> {
  const fallback = options?.localFallback ?? loadLocalProgress();
  const userPath = `users/${user.uid}`;
  const profilePath = `player_profiles/${user.uid}`;
  const statsPath = `player_stats/${user.uid}`;

  const playerId = derivePlayerId(user.uid);
  const defaultUsername = sanitizeUsername(
    options?.username || user.displayName || user.email?.split('@')[0] || fallback.displayName,
    'KhmerRanger'
  );
  const safeDisplayName = sanitizeString(
    options?.username || user.displayName || fallback.displayName,
    60,
    defaultUsername
  );
  const safeEmail = sanitizeString(user.email || '', 160, 'unknown@example.com');
  const safeAvatar = sanitizeString(
    options?.avatar || user.photoURL || DEFAULT_AVATAR_URL,
    240,
    DEFAULT_AVATAR_URL
  );

  let account: UserAccountRecord = {
    id: user.uid,
    uid: user.uid,
    playerId,
    username: defaultUsername,
    displayName: safeDisplayName,
    email: safeEmail,
    avatar: safeAvatar,
    role: 'player',
    status: 'active',
    suspended: false,
  };
  let needsOnboarding = false;

  try {
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        playerId,
        username: defaultUsername,
        displayName: safeDisplayName,
        email: safeEmail,
        avatar: safeAvatar,
        role: 'player',
        status: 'active',
        suspended: false,
        lastLoginAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (options?.acceptedTerms) {
        payload.acceptedTermsAt = serverTimestamp();
      } else {
        needsOnboarding = true;
      }
      await setDoc(userRef, payload);
      account = {
        ...account,
        acceptedTermsAt: options?.acceptedTerms ? new Date() : undefined,
      };
    } else {
      const existing = userSnap.data() as Partial<UserAccountRecord>;
      const resolvedStatus = resolveAccountStatus({
        status: existing.status,
        suspended: Boolean(existing.suspended),
      });
      const migratedUsername = sanitizeUsername(
        options?.username || existing.username || existing.displayName || defaultUsername,
        'KhmerRanger'
      );
      const migratedDisplayName = sanitizeString(
        options?.username || existing.displayName || migratedUsername,
        60,
        migratedUsername
      );
      const migratedAvatar = sanitizeString(
        options?.avatar || existing.avatar || safeAvatar,
        240,
        DEFAULT_AVATAR_URL
      );

      if (!existing.suspended && !existing.playerId) {
        await updateDoc(userRef, {
          playerId,
          username: migratedUsername,
          displayName: migratedDisplayName,
          avatar: migratedAvatar,
          status: resolvedStatus,
          lastLoginAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (!existing.suspended) {
        await updateDoc(userRef, {
          username: migratedUsername,
          displayName: migratedDisplayName,
          avatar: migratedAvatar,
          lastLoginAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      account = {
        id: user.uid,
        uid: user.uid,
        playerId: existing.playerId || playerId,
        username: migratedUsername,
        displayName: migratedDisplayName,
        email: existing.email || safeEmail,
        avatar: migratedAvatar,
        role: existing.role || 'player',
        status: resolvedStatus,
        suspended: Boolean(existing.suspended) || resolvedStatus === 'banned',
        acceptedTermsAt: existing.acceptedTermsAt,
        lastLoginAt: existing.lastLoginAt,
        createdAt: existing.createdAt,
        updatedAt: existing.updatedAt,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  let progress: PlayerProgressData = { ...fallback, displayName: account.displayName };
  try {
    const profileRef = doc(db, 'player_profiles', user.uid);
    const profileSnap = await getDoc(profileRef);
    if (!profileSnap.exists()) {
      progress = sanitizeProgress({
        ...fallback,
        displayName: account.displayName,
      });
      await setDoc(profileRef, {
        uid: user.uid,
        ...progress,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      saveLocalProgress(progress);
    } else {
      progress = sanitizeProgress(profileSnap.data() as Partial<PlayerProgressData>);
      if (options?.username && !account.suspended && progress.displayName !== account.displayName) {
        progress = { ...progress, displayName: account.displayName };
        await updateDoc(profileRef, {
          displayName: account.displayName,
          updatedAt: serverTimestamp(),
        });
      }
      saveLocalProgress(progress);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  let stats: PlayerStatsRecord = {
    id: user.uid,
    uid: user.uid,
    playerId: account.playerId || playerId,
    username: account.username || defaultUsername,
    avatar: account.avatar || DEFAULT_AVATAR_URL,
    totalPlaytimeSec: 0,
    totalScore: progress.bestScore,
    totalCoins: progress.coins,
    currentLevel: progress.currentMission,
    completedMissions: progress.completedMissions,
    highestMission: Math.max(progress.currentMission, ...progress.completedMissions, 1),
    deaths: 0,
    selectedOutfit: progress.equippedOutfit,
    selectedWeapon: progress.unlockedWeapons.includes('rifle') ? 'rifle' : 'pistol',
    gamesPlayed: progress.gamesPlayed,
    totalKills: progress.totalKills,
    villagersRescued: progress.villagersRescued,
    weaponUsage: { pistol: 0, rifle: 0, shotgun: 0, mg: 0, rocket: 0 },
    outfitUsage: { ranger: 0, angkor: 0, mekong: 0, lotus: 0 },
  };

  try {
    const statsRef = doc(db, 'player_stats', user.uid);
    const statsSnap = await getDoc(statsRef);
    if (!statsSnap.exists()) {
      await setDoc(statsRef, {
        uid: stats.uid,
        playerId: stats.playerId,
        username: stats.username,
        avatar: stats.avatar,
        totalPlaytimeSec: stats.totalPlaytimeSec,
        totalScore: stats.totalScore,
        totalCoins: stats.totalCoins,
        currentLevel: stats.currentLevel,
        completedMissions: stats.completedMissions,
        highestMission: stats.highestMission,
        deaths: stats.deaths,
        selectedOutfit: stats.selectedOutfit,
        selectedWeapon: stats.selectedWeapon,
        gamesPlayed: stats.gamesPlayed,
        totalKills: stats.totalKills,
        villagersRescued: stats.villagersRescued,
        weaponUsage: stats.weaponUsage,
        outfitUsage: stats.outfitUsage,
        lastActiveAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingStats = statsSnap.data() as Omit<PlayerStatsRecord, 'id'>;
      stats = {
        id: statsSnap.id,
        ...existingStats,
        username: account.username || existingStats.username,
        avatar: account.avatar || existingStats.avatar,
      };
      if (!account.suspended) {
        await updateDoc(statsRef, {
          username: stats.username,
          avatar: stats.avatar,
          lastActiveAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, statsPath);
  }

  if (options?.recordLogin && !account.suspended) {
    const providerId = user.providerData.some((p) => p.providerId === 'google.com')
      ? 'google'
      : 'password';
    addDoc(collection(db, 'login_history'), {
      uid: user.uid,
      email: safeEmail,
      provider: providerId,
      deviceType: detectDeviceType(),
      createdAt: serverTimestamp(),
    }).catch(() => {});
  }

  return {
    account,
    progress,
    stats,
    suspended: account.suspended,
    needsOnboarding,
  };
}

export async function ensureUserAccountAndProfile(
  user: User,
  localFallback: PlayerProgressData
): Promise<{ progress: PlayerProgressData; suspended: boolean }> {
  const res = await ensurePlatformPlayerRecords(user, { localFallback });
  return { progress: res.progress, suspended: res.suspended };
}

export async function updatePlayerOnboardingProfile(
  user: User,
  username: string,
  avatar: string
): Promise<EnsurePlayerResult> {
  return ensurePlatformPlayerRecords(user, {
    username,
    avatar,
    acceptedTerms: true,
    recordLogin: true,
  });
}

export async function saveCloudProgress(user: User | null, progress: PlayerProgressData): Promise<void> {
  const clean = sanitizeProgress(progress);
  saveLocalProgress(clean);
  if (!user) return;
  const path = `player_profiles/${user.uid}`;
  try {
    const profileRef = doc(db, 'player_profiles', user.uid);
    await updateDoc(profileRef, {
      displayName: clean.displayName,
      coins: clean.coins,
      bestScore: clean.bestScore,
      currentMission: clean.currentMission,
      completedMissions: clean.completedMissions,
      unlockedWeapons: clean.unlockedWeapons,
      weaponLevels: clean.weaponLevels,
      unlockedOutfits: clean.unlockedOutfits,
      equippedOutfit: clean.equippedOutfit,
      equippedHair: clean.equippedHair,
      equippedWeaponSkin: clean.equippedWeaponSkin,
      totalKills: clean.totalKills,
      villagersRescued: clean.villagersRescued,
      gamesPlayed: clean.gamesPlayed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordCoinTransaction(params: {
  uid: string;
  type: CoinTransactionType;
  amount: number;
  balanceAfter: number;
  reason: string;
  actorUid: string;
}): Promise<void> {
  const path = 'coin_transactions';
  try {
    await addDoc(collection(db, path), {
      uid: params.uid,
      type: params.type,
      amount: Math.max(-10_000_000, Math.min(10_000_000, Math.round(params.amount))),
      balanceAfter: Math.max(0, Math.min(10_000_000, Math.round(params.balanceAfter))),
      reason: sanitizeString(params.reason, 200, 'Gameplay coin update'),
      actorUid: params.actorUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function upsertLivePlayerHeartbeat(params: {
  user: User;
  playerId: string;
  username: string;
  avatar: string;
  currentMission: number;
  missionName: string;
  currentScore: number;
  sessionId: string;
  state: GameState;
  isInitial: boolean;
}): Promise<void> {
  const path = `live_players/${params.user.uid}`;
  const docRef = doc(db, 'live_players', params.user.uid);
  const safeMission = Math.max(1, Math.min(5, Math.round(params.currentMission || 1)));
  const payloadBase = {
    username: sanitizeString(params.username, 60, 'Khmer Ranger'),
    avatar: sanitizeString(params.avatar, 240, DEFAULT_AVATAR_URL),
    currentMission: safeMission,
    missionName: sanitizeString(params.missionName, 60, 'Jungle Rescue'),
    currentScore: Math.max(0, Math.min(100_000_000, Math.round(params.currentScore || 0))),
    sessionId: sanitizeString(params.sessionId.replace(/[^a-zA-Z0-9_-]/g, '_'), 128, 'sess_default'),
    lastSeenAt: serverTimestamp(),
    deviceType: detectDeviceType(),
    state: params.state,
  };

  try {
    if (params.isInitial) {
      await setDoc(docRef, {
        uid: params.user.uid,
        playerId: sanitizeString(params.playerId, 32, derivePlayerId(params.user.uid)),
        sessionStartedAt: serverTimestamp(),
        ...payloadBase,
      });
    } else {
      try {
        await updateDoc(docRef, payloadBase);
      } catch {
        await setDoc(docRef, {
          uid: params.user.uid,
          playerId: sanitizeString(params.playerId, 32, derivePlayerId(params.user.uid)),
          sessionStartedAt: serverTimestamp(),
          ...payloadBase,
        });
      }
    }
  } catch {
    // Heartbeats are best-effort so transient disconnects do not interrupt gameplay
  }
}

export async function removeLivePlayerHeartbeat(uid: string): Promise<void> {
  if (!uid) return;
  try {
    await deleteDoc(doc(db, 'live_players', uid));
  } catch {
    // Ignore cleanup errors on unload
  }
}

export async function recordCompletedGameplayRun(params: {
  user: User;
  account: UserAccountRecord;
  previousProgress: PlayerProgressData;
  updatedProgress: PlayerProgressData;
  summary: RunSummary;
  startedAtMs: number;
  weaponId: WeaponId;
  outcome?: 'victory' | 'defeat' | 'abandoned';
}): Promise<void> {
  const { user, account, updatedProgress, summary } = params;
  const playerId = account.playerId || derivePlayerId(user.uid);
  const username = sanitizeUsername(account.username || updatedProgress.displayName, 'KhmerRanger');
  const avatar = sanitizeString(account.avatar || DEFAULT_AVATAR_URL, 240, DEFAULT_AVATAR_URL);
  const deviceType = detectDeviceType();
  const outcome = params.outcome ?? (summary.victory ? 'victory' : 'defeat');
  const weaponUsed = summary.weaponUsed || params.weaponId || 'rifle';
  const outfitUsed = updatedProgress.equippedOutfit || 'ranger';
  const clearTimeSec = Math.max(1, Math.min(7200, Math.round(summary.clearTimeSec || 1)));
  const durationSec = Math.max(1, Math.min(14400, Math.round(summary.clearTimeSec || 1)));

  // 1. Update player_profiles
  await saveCloudProgress(user, updatedProgress).catch(() => {});

  // 2. Update player_stats
  try {
    const statsRef = doc(db, 'player_stats', user.uid);
    const statsSnap = await getDoc(statsRef);
    const existing = statsSnap.exists() ? (statsSnap.data() as Partial<PlayerStatsRecord>) : null;
    const prevWeaponUsage = existing?.weaponUsage || { pistol: 0, rifle: 0, shotgun: 0, mg: 0, rocket: 0 };
    const prevOutfitUsage = existing?.outfitUsage || { ranger: 0, angkor: 0, mekong: 0, lotus: 0 };
    const nextStats = {
      uid: user.uid,
      playerId,
      username,
      avatar,
      totalPlaytimeSec: Math.min(100_000_000, (existing?.totalPlaytimeSec || 0) + durationSec),
      totalScore: Math.min(1_000_000_000, (existing?.totalScore || 0) + Math.max(0, Math.round(summary.score))),
      totalCoins: updatedProgress.coins,
      currentLevel: updatedProgress.currentMission,
      completedMissions: updatedProgress.completedMissions,
      highestMission: Math.max(
        existing?.highestMission || 1,
        updatedProgress.currentMission,
        ...updatedProgress.completedMissions
      ),
      deaths: Math.min(1_000_000, (existing?.deaths || 0) + (outcome === 'defeat' ? 1 : 0)),
      selectedOutfit: outfitUsed,
      selectedWeapon: weaponUsed,
      gamesPlayed: updatedProgress.gamesPlayed,
      totalKills: updatedProgress.totalKills,
      villagersRescued: updatedProgress.villagersRescued,
      weaponUsage: {
        pistol: (prevWeaponUsage.pistol || 0) + (weaponUsed === 'pistol' ? 1 : 0),
        rifle: (prevWeaponUsage.rifle || 0) + (weaponUsed === 'rifle' ? 1 : 0),
        shotgun: (prevWeaponUsage.shotgun || 0) + (weaponUsed === 'shotgun' ? 1 : 0),
        mg: (prevWeaponUsage.mg || 0) + (weaponUsed === 'mg' ? 1 : 0),
        rocket: (prevWeaponUsage.rocket || 0) + (weaponUsed === 'rocket' ? 1 : 0),
      },
      outfitUsage: {
        ranger: (prevOutfitUsage.ranger || 0) + (outfitUsed === 'ranger' ? 1 : 0),
        angkor: (prevOutfitUsage.angkor || 0) + (outfitUsed === 'angkor' ? 1 : 0),
        mekong: (prevOutfitUsage.mekong || 0) + (outfitUsed === 'mekong' ? 1 : 0),
        lotus: (prevOutfitUsage.lotus || 0) + (outfitUsed === 'lotus' ? 1 : 0),
      },
      lastActiveAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (!statsSnap.exists()) {
      await setDoc(statsRef, { ...nextStats, createdAt: serverTimestamp() });
    } else {
      await updateDoc(statsRef, nextStats);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `player_stats/${user.uid}`);
  }

  // 3. Log game_sessions
  try {
    await addDoc(collection(db, 'game_sessions'), {
      uid: user.uid,
      playerId,
      username,
      missionId: Math.max(1, Math.min(5, summary.missionId)),
      missionName: sanitizeString(summary.missionName, 60, 'Jungle Rescue'),
      weaponId: weaponUsed,
      outfitId: outfitUsed,
      score: Math.max(0, Math.min(100_000_000, Math.round(summary.score))),
      coinsEarned: Math.max(0, Math.min(100_000, Math.round(summary.coinsEarned))),
      kills: Math.max(0, Math.min(10_000, Math.round(summary.kills))),
      deaths: outcome === 'defeat' ? 1 : 0,
      villagersRescued: Math.max(0, Math.min(100, Math.round(summary.villagersRescued))),
      durationSec,
      outcome,
      deviceType,
      startedAt: Timestamp.fromMillis(params.startedAtMs || Date.now() - durationSec * 1000),
      endedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal
  }

  // 4. Update mission_progress
  try {
    const mpId = `${user.uid}_m${summary.missionId}`;
    const mpRef = doc(db, 'mission_progress', mpId);
    const mpSnap = await getDoc(mpRef);
    const prev = mpSnap.exists() ? (mpSnap.data() as Partial<MissionProgressRecord>) : null;
    const prevBestTime = prev?.bestClearTimeSec || 0;
    const nextBestTime =
      outcome === 'victory'
        ? prevBestTime > 0
          ? Math.min(prevBestTime, clearTimeSec)
          : clearTimeSec
        : prevBestTime;
    const payload = {
      uid: user.uid,
      missionId: Math.max(1, Math.min(5, summary.missionId)),
      missionName: sanitizeString(summary.missionName, 60, 'Jungle Rescue'),
      attempts: Math.min(1_000_000, (prev?.attempts || 0) + 1),
      completions: Math.min(1_000_000, (prev?.completions || 0) + (outcome === 'victory' ? 1 : 0)),
      deaths: Math.min(1_000_000, (prev?.deaths || 0) + (outcome === 'defeat' ? 1 : 0)),
      bestScore: Math.max(prev?.bestScore || 0, Math.round(summary.score)),
      bestClearTimeSec: Math.min(14400, nextBestTime),
      lastPlayedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (!mpSnap.exists()) {
      await setDoc(mpRef, { ...payload, createdAt: serverTimestamp() });
    } else {
      await updateDoc(mpRef, payload);
    }
  } catch {
    // Non-fatal
  }

  // 5. Log score_records & leaderboard if score > 0
  if (summary.score > 0 && outcome !== 'abandoned') {
    addDoc(collection(db, 'score_records'), {
      uid: user.uid,
      username,
      avatar,
      missionId: Math.max(1, Math.min(5, summary.missionId)),
      missionName: sanitizeString(summary.missionName, 60, 'Jungle Rescue'),
      score: Math.max(0, Math.min(100_000_000, Math.round(summary.score))),
      coinsEarned: Math.max(0, Math.min(100_000, Math.round(summary.coinsEarned))),
      kills: Math.max(0, Math.min(10_000, Math.round(summary.kills))),
      clearTimeSec,
      weaponId: weaponUsed,
      outfitId: outfitUsed,
      flagged: false,
      createdAt: serverTimestamp(),
    }).catch(() => {});

    submitLeaderboardEntry(user, updatedProgress.displayName, summary, outfitUsed, avatar).catch(() => {});
  }

  // 6. Log coin_transactions if coins earned
  if (summary.coinsEarned > 0) {
    recordCoinTransaction({
      uid: user.uid,
      type: outcome === 'victory' ? 'mission_reward' : 'pickup',
      amount: summary.coinsEarned,
      balanceAfter: updatedProgress.coins,
      reason: `Mission ${summary.missionId} (${summary.missionName}) ${outcome}`,
      actorUid: user.uid,
    }).catch(() => {});
  }
}

export async function submitLeaderboardEntry(
  user: User,
  displayName: string,
  summary: RunSummary,
  outfitId: OutfitId,
  avatar?: string
): Promise<void> {
  const path = 'leaderboard';
  try {
    await addDoc(collection(db, path), {
      uid: user.uid,
      displayName: sanitizeString(displayName, 60, 'Khmer Ranger'),
      avatar: sanitizeString(avatar || user.photoURL || DEFAULT_AVATAR_URL, 240, DEFAULT_AVATAR_URL),
      score: Math.max(0, Math.min(100_000_000, Math.round(summary.score))),
      missionId: Math.max(1, Math.min(5, Math.round(summary.missionId))),
      missionName: sanitizeString(summary.missionName, 60, 'Jungle Rescue'),
      kills: Math.max(0, Math.min(10_000, Math.round(summary.kills))),
      villagersRescued: Math.max(0, Math.min(100, Math.round(summary.villagersRescued))),
      clearTimeSec: Math.max(1, Math.min(7200, Math.round(summary.clearTimeSec))),
      outfitId,
      isPublic: true,
      flagged: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchLeaderboard(
  missionFilter: number | 'all',
  maxRows = 100
): Promise<LeaderboardRecord[]> {
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      orderBy('score', 'desc'),
      limit(maxRows)
    );
    const snap = await getDocs(q);
    const rows: LeaderboardRecord[] = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<LeaderboardRecord, 'id'>),
    }));
    const unflagged = rows.filter((r) => !r.flagged);
    return missionFilter === 'all'
      ? unflagged
      : unflagged.filter((r) => r.missionId === missionFilter);
  } catch {
    try {
      const fallbackQ = query(
        collection(db, path),
        where('isPublic', '==', true),
        limit(maxRows)
      );
      const snap = await getDocs(fallbackQ);
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<LeaderboardRecord, 'id'>) }))
        .filter((r) => !r.flagged && (missionFilter === 'all' || r.missionId === missionFilter))
        .sort((a, b) => b.score - a.score);
    } catch (innerError) {
      handleFirestoreError(innerError, OperationType.LIST, path);
    }
  }
}

export async function fetchGlobalGameConfig(): Promise<GlobalGameConfig> {
  try {
    const snap = await getDoc(doc(db, 'game_config', 'global'));
    if (!snap.exists()) return { ...DEFAULT_GAME_CONFIG };
    const d = snap.data();
    return {
      difficultyMultiplier: Number(d.difficultyMultiplier ?? DEFAULT_GAME_CONFIG.difficultyMultiplier),
      startingCoins: Number(d.startingCoins ?? DEFAULT_GAME_CONFIG.startingCoins),
      heroMaxHp: Number(d.heroMaxHp ?? DEFAULT_GAME_CONFIG.heroMaxHp),
      startingGrenades: Number(d.startingGrenades ?? DEFAULT_GAME_CONFIG.startingGrenades),
      weaponDamageScale: Number(d.weaponDamageScale ?? DEFAULT_GAME_CONFIG.weaponDamageScale),
    };
  } catch {
    return { ...DEFAULT_GAME_CONFIG };
  }
}

export async function fetchActiveAnnouncements(): Promise<AnnouncementRecord[]> {
  try {
    const q = query(collection(db, 'announcements'), where('active', '==', true), limit(5));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AnnouncementRecord, 'id'>),
    }));
  } catch {
    return [];
  }
}

export async function fetchCatalogOverrides(): Promise<{
  missions: MissionCatalogOverride[];
  weapons: WeaponCatalogOverride[];
  outfits: OutfitCatalogOverride[];
}> {
  const [mSnap, wSnap, oSnap] = await Promise.all([
    getDocs(query(collection(db, 'missions'), limit(20))).catch(() => null),
    getDocs(query(collection(db, 'weapons'), limit(20))).catch(() => null),
    getDocs(query(collection(db, 'outfits'), limit(20))).catch(() => null),
  ]);

  return {
    missions: mSnap
      ? mSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MissionCatalogOverride, 'id'>) }))
      : [],
    weapons: wSnap
      ? wSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WeaponCatalogOverride, 'id'>) }))
      : [],
    outfits: oSnap
      ? oSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OutfitCatalogOverride, 'id'>) }))
      : [],
  };
}

// --- ADMIN OPERATIONS (Enforced server-side by firestore.rules isAdmin() / isSuperAdmin()) ---

export async function writeAdminLog(
  actor: User,
  action: string,
  targetUid: string,
  targetLabel: string,
  details: string
): Promise<void> {
  try {
    await addDoc(collection(db, 'admin_logs'), {
      actorUid: actor.uid,
      actorEmail: sanitizeString(actor.email || '', 160, 'admin@khmerwarrior'),
      action: sanitizeString(action, 80, 'admin_action'),
      targetUid: sanitizeString(targetUid, 128, ''),
      targetLabel: sanitizeString(targetLabel, 120, 'System'),
      details: sanitizeString(details, 400, ''),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Best-effort audit logging
  }
}

export interface AdminDatasetBundle {
  users: UserAccountRecord[];
  profiles: (PlayerProgressData & { id: string; uid: string })[];
  stats: PlayerStatsRecord[];
  sessions: GameSessionRecord[];
  missionProgress: MissionProgressRecord[];
  scoreRecords: ScoreRecord[];
  coinTransactions: CoinTransactionRecord[];
  leaderboard: LeaderboardRecord[];
  reports: ReportRecord[];
  announcements: AnnouncementRecord[];
  adminUsers: AdminUserRecord[];
  adminLogs: AdminLogRecord[];
  gameConfig: GlobalGameConfig;
  missionOverrides: MissionCatalogOverride[];
  weaponOverrides: WeaponCatalogOverride[];
  outfitOverrides: OutfitCatalogOverride[];
}

export async function adminFetchDashboardBundle(): Promise<AdminDatasetBundle> {
  const [
    usersSnap,
    profilesSnap,
    statsSnap,
    sessionsSnap,
    mpSnap,
    scoresSnap,
    txSnap,
    lbSnap,
    reportsSnap,
    annSnap,
    adminUsersSnap,
    logsSnap,
    config,
    catalogs,
  ] = await Promise.all([
    getDocs(query(collection(db, 'users'), limit(200))),
    getDocs(query(collection(db, 'player_profiles'), limit(200))),
    getDocs(query(collection(db, 'player_stats'), limit(200))),
    getDocs(query(collection(db, 'game_sessions'), limit(300))),
    getDocs(query(collection(db, 'mission_progress'), limit(300))),
    getDocs(query(collection(db, 'score_records'), limit(300))),
    getDocs(query(collection(db, 'coin_transactions'), limit(300))),
    getDocs(query(collection(db, 'leaderboard'), limit(200))),
    getDocs(query(collection(db, 'reports'), limit(150))),
    getDocs(query(collection(db, 'announcements'), limit(50))),
    getDocs(query(collection(db, 'admin_users'), limit(50))),
    getDocs(query(collection(db, 'admin_logs'), limit(150))),
    fetchGlobalGameConfig(),
    fetchCatalogOverrides(),
  ]);

  return {
    users: usersSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserAccountRecord, 'id'>) })),
    profiles: profilesSnap.docs.map((d) => ({
      id: d.id,
      uid: d.id,
      ...sanitizeProgress(d.data() as Partial<PlayerProgressData>),
    })),
    stats: statsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PlayerStatsRecord, 'id'>) })),
    sessions: sessionsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GameSessionRecord, 'id'>) })),
    missionProgress: mpSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MissionProgressRecord, 'id'>) })),
    scoreRecords: scoresSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ScoreRecord, 'id'>) })),
    coinTransactions: txSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CoinTransactionRecord, 'id'>) })),
    leaderboard: lbSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LeaderboardRecord, 'id'>) })),
    reports: reportsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReportRecord, 'id'>) })),
    announcements: annSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnnouncementRecord, 'id'>) })),
    adminUsers: adminUsersSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminUserRecord, 'id'>) })),
    adminLogs: logsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminLogRecord, 'id'>) })),
    gameConfig: config,
    missionOverrides: catalogs.missions,
    weaponOverrides: catalogs.weapons,
    outfitOverrides: catalogs.outfits,
  };
}

export function subscribeLivePlayers(
  onData: (players: LivePlayerRecord[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const q = query(collection(db, 'live_players'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<LivePlayerRecord, 'id'>),
      }));
      onData(rows);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function adminFetchPlayerActivity(uid: string): Promise<{
  logins: LoginHistoryRecord[];
  sessions: GameSessionRecord[];
  missionProgress: MissionProgressRecord[];
  scores: ScoreRecord[];
  coinTransactions: CoinTransactionRecord[];
}> {
  const [lSnap, sSnap, mpSnap, scSnap, txSnap] = await Promise.all([
    getDocs(query(collection(db, 'login_history'), where('uid', '==', uid), limit(50))),
    getDocs(query(collection(db, 'game_sessions'), where('uid', '==', uid), limit(50))),
    getDocs(query(collection(db, 'mission_progress'), where('uid', '==', uid), limit(20))),
    getDocs(query(collection(db, 'score_records'), where('uid', '==', uid), limit(50))),
    getDocs(query(collection(db, 'coin_transactions'), where('uid', '==', uid), limit(50))),
  ]);

  return {
    logins: lSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LoginHistoryRecord, 'id'>) })),
    sessions: sSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GameSessionRecord, 'id'>) })),
    missionProgress: mpSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MissionProgressRecord, 'id'>) })),
    scores: scSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ScoreRecord, 'id'>) })),
    coinTransactions: txSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CoinTransactionRecord, 'id'>) })),
  };
}

export async function adminFetchUsers(): Promise<UserAccountRecord[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<UserAccountRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdatePlayerInfo(
  actor: User,
  target: UserAccountRecord,
  updates: { username: string; displayName: string; status: AccountStatus; avatar?: string }
): Promise<void> {
  const cleanUsername = sanitizeUsername(updates.username, target.username || 'Ranger');
  const cleanDisplay = sanitizeString(updates.displayName, 60, cleanUsername);
  const isBanned = updates.status === 'banned';
  const cleanAvatar = sanitizeString(updates.avatar || target.avatar || DEFAULT_AVATAR_URL, 240, DEFAULT_AVATAR_URL);

  try {
    await updateDoc(doc(db, 'users', target.uid), {
      playerId: target.playerId || derivePlayerId(target.uid),
      username: cleanUsername,
      displayName: cleanDisplay,
      avatar: cleanAvatar,
      status: updates.status,
      suspended: isBanned,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'player_profiles', target.uid), {
      displayName: cleanDisplay,
      updatedAt: serverTimestamp(),
    }).catch(() => {});
    await updateDoc(doc(db, 'player_stats', target.uid), {
      username: cleanUsername,
      avatar: cleanAvatar,
      updatedAt: serverTimestamp(),
    }).catch(() => {});
    await writeAdminLog(
      actor,
      'update_player',
      target.uid,
      cleanUsername,
      `Updated profile info and status to ${updates.status}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${target.uid}`);
  }
}

export async function adminToggleUserSuspended(
  userId: string,
  suspended: boolean,
  actor?: User | null,
  targetLabel?: string
): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      suspended,
      status: suspended ? 'banned' : 'active',
      updatedAt: serverTimestamp(),
    });
    if (actor) {
      await writeAdminLog(
        actor,
        suspended ? 'ban_player' : 'unban_player',
        userId,
        targetLabel || userId,
        suspended ? 'Banned player account' : 'Restored player account'
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminSendPlayerPasswordReset(
  actor: User,
  target: UserAccountRecord
): Promise<void> {
  await sendPasswordResetEmail(auth, target.email);
  await writeAdminLog(
    actor,
    'password_reset',
    target.uid,
    target.username || target.displayName,
    `Sent password reset email to ${target.email}`
  );
}

export async function adminAdjustPlayerCoins(
  actor: User,
  targetUid: string,
  targetLabel: string,
  delta: number,
  reason: string
): Promise<number> {
  const profileRef = doc(db, 'player_profiles', targetUid);
  const profileSnap = await getDoc(profileRef);
  const current = profileSnap.exists()
    ? sanitizeProgress(profileSnap.data() as Partial<PlayerProgressData>)
    : { ...DEFAULT_PLAYER_PROGRESS, displayName: targetLabel };
  const nextCoins = Math.max(0, Math.min(10_000_000, current.coins + Math.round(delta)));
  const applied = nextCoins - current.coins;

  await updateDoc(profileRef, {
    coins: nextCoins,
    updatedAt: serverTimestamp(),
  });
  await updateDoc(doc(db, 'player_stats', targetUid), {
    totalCoins: nextCoins,
    updatedAt: serverTimestamp(),
  }).catch(() => {});

  await recordCoinTransaction({
    uid: targetUid,
    type: delta >= 0 ? 'admin_grant' : 'admin_deduct',
    amount: applied,
    balanceAfter: nextCoins,
    reason: sanitizeString(reason, 200, delta >= 0 ? 'Admin coin grant' : 'Admin coin deduction'),
    actorUid: actor.uid,
  });

  await writeAdminLog(
    actor,
    delta >= 0 ? 'grant_coins' : 'remove_coins',
    targetUid,
    targetLabel,
    `${applied >= 0 ? '+' : ''}${applied} coins (${reason}). New balance: ${nextCoins}`
  );

  return nextCoins;
}

export async function adminGrantPlayerReward(
  actor: User,
  targetUid: string,
  targetLabel: string,
  options: { weaponId?: WeaponId; outfitId?: OutfitId; bonusCoins?: number }
): Promise<PlayerProgressData> {
  const profileRef = doc(db, 'player_profiles', targetUid);
  const profileSnap = await getDoc(profileRef);
  const current = profileSnap.exists()
    ? sanitizeProgress(profileSnap.data() as Partial<PlayerProgressData>)
    : { ...DEFAULT_PLAYER_PROGRESS, displayName: targetLabel };

  const unlockedWeapons = [...current.unlockedWeapons];
  if (options.weaponId && !unlockedWeapons.includes(options.weaponId)) {
    unlockedWeapons.push(options.weaponId);
  }
  const unlockedOutfits = [...current.unlockedOutfits];
  if (options.outfitId && !unlockedOutfits.includes(options.outfitId)) {
    unlockedOutfits.push(options.outfitId);
  }
  const bonus = Math.max(0, Math.round(options.bonusCoins || 0));
  const nextCoins = Math.min(10_000_000, current.coins + bonus);

  const updated = sanitizeProgress({
    ...current,
    coins: nextCoins,
    unlockedWeapons,
    unlockedOutfits,
  });

  await updateDoc(profileRef, {
    coins: updated.coins,
    unlockedWeapons: updated.unlockedWeapons,
    unlockedOutfits: updated.unlockedOutfits,
    updatedAt: serverTimestamp(),
  });

  if (bonus > 0) {
    await recordCoinTransaction({
      uid: targetUid,
      type: 'admin_grant',
      amount: bonus,
      balanceAfter: updated.coins,
      reason: 'Admin reward grant',
      actorUid: actor.uid,
    });
  }

  await writeAdminLog(
    actor,
    'grant_reward',
    targetUid,
    targetLabel,
    `Granted ${[
      options.weaponId ? `weapon:${options.weaponId}` : '',
      options.outfitId ? `outfit:${options.outfitId}` : '',
      bonus > 0 ? `${bonus} coins` : '',
    ]
      .filter(Boolean)
      .join(', ')}`
  );

  return updated;
}

export async function adminResetPlayerProgress(
  actor: User,
  targetUid: string,
  targetLabel: string
): Promise<void> {
  const reset = sanitizeProgress({
    ...DEFAULT_PLAYER_PROGRESS,
    displayName: targetLabel,
  });
  await updateDoc(doc(db, 'player_profiles', targetUid), {
    coins: reset.coins,
    bestScore: 0,
    currentMission: 1,
    completedMissions: [],
    unlockedWeapons: reset.unlockedWeapons,
    weaponLevels: reset.weaponLevels,
    unlockedOutfits: reset.unlockedOutfits,
    equippedOutfit: 'ranger',
    equippedHair: 'krama',
    equippedWeaponSkin: 'tactical',
    totalKills: 0,
    villagersRescued: 0,
    gamesPlayed: 0,
    updatedAt: serverTimestamp(),
  });
  await updateDoc(doc(db, 'player_stats', targetUid), {
    totalPlaytimeSec: 0,
    totalScore: 0,
    totalCoins: reset.coins,
    currentLevel: 1,
    completedMissions: [],
    highestMission: 1,
    deaths: 0,
    selectedOutfit: 'ranger',
    selectedWeapon: 'rifle',
    gamesPlayed: 0,
    totalKills: 0,
    villagersRescued: 0,
    weaponUsage: { pistol: 0, rifle: 0, shotgun: 0, mg: 0, rocket: 0 },
    outfitUsage: { ranger: 0, angkor: 0, mekong: 0, lotus: 0 },
    updatedAt: serverTimestamp(),
  }).catch(() => {});

  await recordCoinTransaction({
    uid: targetUid,
    type: 'progress_reset',
    amount: 0,
    balanceAfter: reset.coins,
    reason: 'Progress reset by Admin',
    actorUid: actor.uid,
  });

  await writeAdminLog(actor, 'reset_progress', targetUid, targetLabel, 'Reset campaign & inventory progress');
}

export async function adminSaveMissionOverride(
  actor: User,
  mission: MissionCatalogOverride
): Promise<void> {
  const id = String(mission.missionId);
  await setDoc(doc(db, 'missions', id), {
    missionId: Math.max(1, Math.min(5, mission.missionId)),
    code: sanitizeString(mission.code, 20, `OP-0${mission.missionId}`),
    name: sanitizeString(mission.name, 80, 'Mission'),
    subtitle: sanitizeString(mission.subtitle, 80, 'Sector'),
    description: sanitizeString(mission.description, 400, 'Campaign mission.'),
    objectiveText: sanitizeString(mission.objectiveText, 140, 'Complete the operation.'),
    rewardCoins: Math.max(0, Math.min(100_000, Math.round(mission.rewardCoins))),
    difficulty: Math.max(0.5, Math.min(4.0, Number(mission.difficulty))),
    enabled: Boolean(mission.enabled),
    updatedBy: actor.uid,
    updatedAt: serverTimestamp(),
  });
  await writeAdminLog(
    actor,
    'update_mission',
    id,
    mission.name,
    `Enabled=${mission.enabled}, Reward=${mission.rewardCoins}, Difficulty=${mission.difficulty}`
  );
}

export async function adminSaveWeaponOverride(
  actor: User,
  weapon: WeaponCatalogOverride
): Promise<void> {
  await setDoc(doc(db, 'weapons', weapon.weaponId), {
    weaponId: weapon.weaponId,
    name: sanitizeString(weapon.name, 60, weapon.weaponId),
    shortName: sanitizeString(weapon.shortName, 40, weapon.weaponId),
    role: sanitizeString(weapon.role, 120, 'Combat weapon'),
    unlockCost: Math.max(0, Math.min(1_000_000, Math.round(weapon.unlockCost))),
    upgradeCostBase: Math.max(10, Math.min(1_000_000, Math.round(weapon.upgradeCostBase))),
    damage: Math.max(1, Math.min(2000, Math.round(weapon.damage))),
    requiredMission: Math.max(1, Math.min(5, Math.round(weapon.requiredMission))),
    enabled: Boolean(weapon.enabled),
    updatedBy: actor.uid,
    updatedAt: serverTimestamp(),
  });
  await writeAdminLog(
    actor,
    'update_weapon',
    weapon.weaponId,
    weapon.name,
    `Enabled=${weapon.enabled}, Cost=${weapon.unlockCost}, DMG=${weapon.damage}, ReqM=${weapon.requiredMission}`
  );
}

export async function adminSaveOutfitOverride(
  actor: User,
  outfit: OutfitCatalogOverride
): Promise<void> {
  await setDoc(doc(db, 'outfits', outfit.outfitId), {
    outfitId: outfit.outfitId,
    name: sanitizeString(outfit.name, 60, outfit.outfitId),
    description: sanitizeString(outfit.description, 240, 'Tactical uniform'),
    unlockCost: Math.max(0, Math.min(1_000_000, Math.round(outfit.unlockCost))),
    requiredMission: Math.max(1, Math.min(5, Math.round(outfit.requiredMission))),
    enabled: Boolean(outfit.enabled),
    updatedBy: actor.uid,
    updatedAt: serverTimestamp(),
  });
  await writeAdminLog(
    actor,
    'update_outfit',
    outfit.outfitId,
    outfit.name,
    `Enabled=${outfit.enabled}, Cost=${outfit.unlockCost}, ReqM=${outfit.requiredMission}`
  );
}

export async function adminToggleLeaderboardFlag(
  actor: User,
  entry: LeaderboardRecord,
  flagged: boolean
): Promise<void> {
  await updateDoc(doc(db, 'leaderboard', entry.id), {
    flagged,
    isPublic: true,
  });
  await writeAdminLog(
    actor,
    flagged ? 'flag_score' : 'unflag_score',
    entry.uid,
    entry.displayName,
    `${flagged ? 'Flagged' : 'Cleared'} score ${entry.score} in M${entry.missionId}`
  );
}

export async function adminResolveReport(
  actor: User,
  report: ReportRecord,
  status: 'investigating' | 'resolved' | 'dismissed',
  resolutionNote: string
): Promise<void> {
  await updateDoc(doc(db, 'reports', report.id), {
    status,
    resolutionNote: sanitizeString(resolutionNote, 400, ''),
    resolvedBy: actor.uid,
    updatedAt: serverTimestamp(),
  });
  await writeAdminLog(
    actor,
    'resolve_report',
    report.targetUid,
    report.targetUsername,
    `Report ${report.id} set to ${status}: ${resolutionNote}`
  );
}

export async function submitPlayerReport(params: {
  reporter: User;
  reporterUsername: string;
  targetUid: string;
  targetUsername: string;
  category: 'score_anomaly' | 'cheating' | 'harassment' | 'other';
  reason: string;
}): Promise<void> {
  await addDoc(collection(db, 'reports'), {
    targetUid: params.targetUid,
    targetUsername: sanitizeString(params.targetUsername, 60, 'Player'),
    reporterUid: params.reporter.uid,
    reporterUsername: sanitizeString(params.reporterUsername, 60, 'Player'),
    category: params.category,
    reason: sanitizeString(params.reason, 400, 'Flagged for review'),
    status: 'open',
    resolutionNote: '',
    resolvedBy: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function superAdminUpsertAdmin(
  actor: User,
  target: { uid: string; email: string; username: string; role: AdminRole }
): Promise<void> {
  const cleanUid = sanitizeString(target.uid, 128, '');
  if (!cleanUid) throw new Error('Target UID is required');
  await setDoc(doc(db, 'admin_users', cleanUid), {
    uid: cleanUid,
    email: sanitizeString(target.email, 160, 'admin@example.com'),
    username: sanitizeString(target.username, 60, 'Admin'),
    role: target.role,
    grantedBy: actor.uid,
    grantedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await setDoc(doc(db, 'admins', cleanUid), {
    uid: cleanUid,
    grantedAt: serverTimestamp(),
  });
  await writeAdminLog(
    actor,
    'upsert_admin',
    cleanUid,
    target.username,
    `Granted ${target.role} privileges to ${target.email}`
  );
}

export async function superAdminRevokeAdmin(
  actor: User,
  adminRecord: AdminUserRecord
): Promise<void> {
  await deleteDoc(doc(db, 'admin_users', adminRecord.uid));
  await deleteDoc(doc(db, 'admins', adminRecord.uid)).catch(() => {});
  await writeAdminLog(
    actor,
    'revoke_admin',
    adminRecord.uid,
    adminRecord.username,
    `Revoked admin privileges for ${adminRecord.email}`
  );
}

export async function adminSaveGameConfig(user: User, config: GlobalGameConfig): Promise<void> {
  const path = 'game_config/global';
  try {
    await setDoc(doc(db, 'game_config', 'global'), {
      difficultyMultiplier: Math.max(0.5, Math.min(3, Number(config.difficultyMultiplier))),
      startingCoins: Math.max(0, Math.min(10000, Math.round(config.startingCoins))),
      heroMaxHp: Math.max(50, Math.min(500, Math.round(config.heroMaxHp))),
      startingGrenades: Math.max(1, Math.min(20, Math.round(config.startingGrenades))),
      weaponDamageScale: Math.max(0.5, Math.min(3, Number(config.weaponDamageScale))),
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
    await writeAdminLog(
      user,
      'save_game_config',
      'global',
      'Global Config',
      `Diff=${config.difficultyMultiplier}x, HP=${config.heroMaxHp}, DmgScale=${config.weaponDamageScale}x`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminFetchAllAnnouncements(): Promise<AnnouncementRecord[]> {
  const path = 'announcements';
  try {
    const q = query(collection(db, path), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AnnouncementRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminCreateAnnouncement(
  user: User,
  title: string,
  body: string
): Promise<void> {
  const path = 'announcements';
  try {
    await addDoc(collection(db, path), {
      title: sanitizeString(title, 120, 'Update'),
      body: sanitizeString(body, 500, 'Mission briefing updated.'),
      active: true,
      authorUid: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await writeAdminLog(user, 'create_announcement', 'announcements', title, body);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminToggleAnnouncementActive(
  user: User,
  ann: AnnouncementRecord,
  active: boolean
): Promise<void> {
  await updateDoc(doc(db, 'announcements', ann.id), {
    active,
    updatedAt: serverTimestamp(),
  });
  await writeAdminLog(user, 'toggle_announcement', ann.id, ann.title, `Set active=${active}`);
}

export async function adminDeleteAnnouncement(id: string, actor?: User | null): Promise<void> {
  const path = `announcements/${id}`;
  try {
    await deleteDoc(doc(db, 'announcements', id));
    if (actor) {
      await writeAdminLog(actor, 'delete_announcement', id, id, 'Deleted announcement');
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminDeleteLeaderboardEntry(id: string, actor?: User | null): Promise<void> {
  const path = `leaderboard/${id}`;
  try {
    await deleteDoc(doc(db, 'leaderboard', id));
    if (actor) {
      await writeAdminLog(actor, 'delete_leaderboard_entry', id, id, 'Removed leaderboard entry');
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

'use client';

import { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { DEFAULT_GAME_CONFIG } from '../game/rules';
import {
  AnnouncementRecord,
  GlobalGameConfig,
  HairId,
  LeaderboardRecord,
  OutfitId,
  PlayerProgressData,
  RunSummary,
  UserAccountRecord,
  WeaponId,
  WeaponSkinId,
} from '../game/types';
import { BOOTSTRAPPED_ADMIN_EMAIL, db } from './firebase';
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
    // ignore storage quota issues
  }
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user) return false;
  if (user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensureUserAccountAndProfile(
  user: User,
  localFallback: PlayerProgressData
): Promise<{ progress: PlayerProgressData; suspended: boolean }> {
  const userPath = `users/${user.uid}`;
  const profilePath = `player_profiles/${user.uid}`;
  const safeName = sanitizeString(user.displayName || localFallback.displayName, 60, 'Khmer Ranger');
  let suspended = false;

  try {
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName: safeName,
        email: sanitizeString(user.email || '', 160, 'unknown@example.com'),
        avatar: sanitizeString(user.photoURL || '', 200, ''),
        role: 'player',
        suspended: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = userSnap.data();
      suspended = Boolean(data.suspended);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  try {
    const profileRef = doc(db, 'player_profiles', user.uid);
    const profileSnap = await getDoc(profileRef);
    if (!profileSnap.exists()) {
      const merged = sanitizeProgress({
        ...localFallback,
        displayName: safeName,
      });
      await setDoc(profileRef, {
        uid: user.uid,
        ...merged,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      saveLocalProgress(merged);
      return { progress: merged, suspended };
    }
    const cloud = sanitizeProgress(profileSnap.data() as Partial<PlayerProgressData>);
    saveLocalProgress(cloud);
    return { progress: cloud, suspended };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }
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

export async function submitLeaderboardEntry(
  user: User,
  displayName: string,
  summary: RunSummary,
  outfitId: OutfitId
): Promise<void> {
  const path = 'leaderboard';
  try {
    await addDoc(collection(db, path), {
      uid: user.uid,
      displayName: sanitizeString(displayName, 60, 'Khmer Ranger'),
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

export async function fetchLeaderboard(missionFilter: number | 'all'): Promise<LeaderboardRecord[]> {
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      orderBy('score', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    const rows: LeaderboardRecord[] = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<LeaderboardRecord, 'id'>),
    }));
    const unflagged = rows.filter((r) => !r.flagged);
    return missionFilter === 'all'
      ? unflagged.slice(0, 20)
      : unflagged.filter((r) => r.missionId === missionFilter).slice(0, 20);
  } catch (error) {
    // If index not yet built or offline, try simpler bounded query
    try {
      const fallbackQ = query(
        collection(db, path),
        where('isPublic', '==', true),
        limit(40)
      );
      const snap = await getDocs(fallbackQ);
      const rows = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<LeaderboardRecord, 'id'>) }))
        .filter((r) => !r.flagged && (missionFilter === 'all' || r.missionId === missionFilter))
        .sort((a, b) => b.score - a.score)
        .slice(0, 20);
      return rows;
    } catch (innerError) {
      handleFirestoreError(innerError, OperationType.LIST, path);
    }
  }
}

export async function fetchGlobalGameConfig(): Promise<GlobalGameConfig> {
  const path = 'game_config/global';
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
  const path = 'announcements';
  try {
    const q = query(collection(db, path), where('active', '==', true), limit(5));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AnnouncementRecord, 'id'>),
    }));
  } catch {
    return [];
  }
}

// --- ADMIN OPERATIONS (Enforced server-side by firestore.rules isAdmin()) ---

export async function adminFetchUsers(): Promise<UserAccountRecord[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<UserAccountRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminToggleUserSuspended(userId: string, suspended: boolean): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      suspended,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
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
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminDeleteAnnouncement(id: string): Promise<void> {
  const path = `announcements/${id}`;
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminDeleteLeaderboardEntry(id: string): Promise<void> {
  const path = `leaderboard/${id}`;
  try {
    await deleteDoc(doc(db, 'leaderboard', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

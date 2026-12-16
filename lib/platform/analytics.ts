import { MISSIONS } from '../game/levels';
import { OUTFIT_LIST } from '../game/outfits';
import {
  AccountStatus,
  CoinTransactionRecord,
  DeviceType,
  GameSessionRecord,
  LeaderboardRecord,
  LivePlayerRecord,
  MissionCatalogOverride,
  MissionDef,
  MissionProgressRecord,
  OutfitCatalogOverride,
  OutfitDef,
  OutfitId,
  PlayerStatsRecord,
  UserAccountRecord,
  WeaponCatalogOverride,
  WeaponDef,
  WeaponId,
} from '../game/types';
import { WEAPON_ORDER, WEAPONS } from '../game/weapons';

export interface AvatarOption {
  id: string;
  label: string;
  src: string;
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  { id: 'ranger', label: 'Jungle Ranger', src: '/avatars/ranger.jpg' },
  { id: 'emblem', label: 'Khmer Crest', src: '/avatars/emblem.jpg' },
  { id: 'marksman', label: 'Field Marksman', src: '/avatars/marksman.jpg' },
  { id: 'striker', label: 'Vanguard Striker', src: '/avatars/striker.jpg' },
  { id: 'guardian', label: 'Village Guardian', src: '/avatars/guardian.jpg' },
  { id: 'raider', label: 'Recon Raider', src: '/avatars/raider.jpg' },
];

export const DEFAULT_AVATAR_URL = AVATAR_OPTIONS[0].src;
export const ONLINE_HEARTBEAT_TIMEOUT_MS = 45_000;

export type DateFilterPreset = 'today' | 'yesterday' | '7d' | '30d' | 'month' | 'all' | 'custom';
export type LeaderboardPeriod = 'daily' | 'weekly' | 'monthly' | 'all';

export function derivePlayerId(uid: string): string {
  const cleaned = (uid || 'PLAYER').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const suffix = (cleaned.slice(0, 6) || '000001').padEnd(6, '0');
  return `KW-${suffix}`;
}

export function toMillis(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof value === 'object') {
    const maybe = value as { toMillis?: () => number; seconds?: number; nanoseconds?: number };
    if (typeof maybe.toMillis === 'function') {
      try {
        return maybe.toMillis();
      } catch {
        return 0;
      }
    }
    if (typeof maybe.seconds === 'number') {
      return maybe.seconds * 1000 + Math.round((maybe.nanoseconds || 0) / 1_000_000);
    }
  }
  return 0;
}

export function detectDeviceType(): DeviceType {
  if (typeof window === 'undefined') return 'Desktop';
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const width = window.innerWidth || 1280;
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (width >= 640 && width < 1024 && 'ontouchstart' in window)) {
    return 'Tablet';
  }
  if (/Mobi|Android|iPhone|iPod/i.test(ua) || width < 640) {
    return 'Mobile';
  }
  return 'Desktop';
}

export function isPlayerOnline(
  lastSeenAt: unknown,
  nowMs: number = Date.now(),
  timeoutMs: number = ONLINE_HEARTBEAT_TIMEOUT_MS
): boolean {
  const seenMs = toMillis(lastSeenAt);
  if (!seenMs) return false;
  return nowMs - seenMs <= timeoutMs;
}

export function resolveAccountStatus(user: Pick<UserAccountRecord, 'status' | 'suspended'>): AccountStatus {
  if (user.suspended || user.status === 'banned') return 'banned';
  if (user.status === 'inactive') return 'inactive';
  return 'active';
}

export function getDateRangeBounds(
  preset: DateFilterPreset,
  customStart?: string,
  customEnd?: string,
  nowMs: number = Date.now()
): { startMs: number; endMs: number } {
  const d = new Date(nowMs);
  const startOfToday = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dayMs = 86_400_000;

  if (preset === 'today') {
    return { startMs: startOfToday, endMs: nowMs + 1 };
  }
  if (preset === 'yesterday') {
    return { startMs: startOfToday - dayMs, endMs: startOfToday };
  }
  if (preset === '7d') {
    return { startMs: startOfToday - 6 * dayMs, endMs: nowMs + 1 };
  }
  if (preset === '30d') {
    return { startMs: startOfToday - 29 * dayMs, endMs: nowMs + 1 };
  }
  if (preset === 'month') {
    const monthStart = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    return { startMs: monthStart, endMs: nowMs + 1 };
  }
  if (preset === 'custom') {
    const startParsed = customStart ? Date.parse(customStart) : 0;
    const endParsed = customEnd ? Date.parse(customEnd) + dayMs - 1 : nowMs + 1;
    return {
      startMs: Number.isFinite(startParsed) ? startParsed : 0,
      endMs: Number.isFinite(endParsed) ? endParsed : nowMs + 1,
    };
  }
  return { startMs: 0, endMs: nowMs + 1 };
}

export interface OverviewMetrics {
  totalPlayers: number;
  onlinePlayers: number;
  newPlayersToday: number;
  newPlayersInRange: number;
  totalGamesPlayed: number;
  totalPlaytimeSec: number;
  totalCoinsEarned: number;
  missionsCompleted: number;
  bannedPlayers: number;
  dau: number;
  wau: number;
  mau: number;
  avgPlaytimeSec: number;
  retentionPercent: number;
}

export function computeOverviewMetrics(params: {
  users: UserAccountRecord[];
  stats: PlayerStatsRecord[];
  livePlayers: LivePlayerRecord[];
  sessions: GameSessionRecord[];
  missionProgress: MissionProgressRecord[];
  coinTransactions: CoinTransactionRecord[];
  startMs: number;
  endMs: number;
  nowMs?: number;
}): OverviewMetrics {
  const nowMs = params.nowMs ?? Date.now();
  const d = new Date(nowMs);
  const startOfToday = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dayMs = 86_400_000;

  const statsMap = new Map(params.stats.map((s) => [s.uid, s]));
  const totalPlayers = params.users.length;
  const bannedPlayers = params.users.filter((u) => resolveAccountStatus(u) === 'banned').length;
  const onlinePlayers = params.livePlayers.filter((lp) => isPlayerOnline(lp.lastSeenAt, nowMs)).length;

  let newPlayersToday = 0;
  let newPlayersInRange = 0;
  for (const u of params.users) {
    const cMs = toMillis(u.createdAt);
    if (cMs >= startOfToday) newPlayersToday += 1;
    if (cMs >= params.startMs && cMs < params.endMs) newPlayersInRange += 1;
  }

  const sessionsInRange = params.sessions.filter((s) => {
    const t = toMillis(s.createdAt) || toMillis(s.endedAt);
    return t >= params.startMs && t < params.endMs;
  });

  const useAllTime = params.startMs === 0;
  const totalGamesPlayed = useAllTime
    ? Math.max(
        params.sessions.length,
        params.stats.reduce((acc, s) => acc + (s.gamesPlayed || 0), 0)
      )
    : sessionsInRange.length;

  const totalPlaytimeSec = useAllTime
    ? Math.max(
        params.sessions.reduce((acc, s) => acc + (s.durationSec || 0), 0),
        params.stats.reduce((acc, s) => acc + (s.totalPlaytimeSec || 0), 0)
      )
    : sessionsInRange.reduce((acc, s) => acc + (s.durationSec || 0), 0);

  const coinsFromTx = params.coinTransactions
    .filter((tx) => {
      if (tx.amount <= 0) return false;
      const t = toMillis(tx.createdAt);
      return t >= params.startMs && t < params.endMs;
    })
    .reduce((acc, tx) => acc + tx.amount, 0);

  const coinsFromSessions = sessionsInRange.reduce((acc, s) => acc + (s.coinsEarned || 0), 0);
  const totalCoinsEarned = useAllTime
    ? Math.max(
        coinsFromTx,
        coinsFromSessions,
        params.stats.reduce((acc, s) => acc + (s.totalCoins || 0), 0)
      )
    : Math.max(coinsFromTx, coinsFromSessions);

  const missionsCompleted = useAllTime
    ? Math.max(
        params.missionProgress.reduce((acc, m) => acc + (m.completions || 0), 0),
        params.sessions.filter((s) => s.outcome === 'victory').length
      )
    : sessionsInRange.filter((s) => s.outcome === 'victory').length;

  // DAU / WAU / MAU across login/active/session activity
  const activeTimestampsByUid = new Map<string, number>();
  const bumpActivity = (uid: string, ts: number) => {
    if (!uid || !ts) return;
    const prev = activeTimestampsByUid.get(uid) || 0;
    if (ts > prev) activeTimestampsByUid.set(uid, ts);
  };
  for (const u of params.users) {
    bumpActivity(u.uid, Math.max(toMillis(u.lastLoginAt), toMillis(u.updatedAt), toMillis(u.createdAt)));
  }
  for (const s of params.stats) {
    bumpActivity(s.uid, Math.max(toMillis(s.lastActiveAt), toMillis(s.updatedAt)));
  }
  for (const sess of params.sessions) {
    bumpActivity(sess.uid, toMillis(sess.endedAt) || toMillis(sess.createdAt));
  }
  for (const lp of params.livePlayers) {
    bumpActivity(lp.uid, toMillis(lp.lastSeenAt));
  }

  let dau = 0;
  let wau = 0;
  let mau = 0;
  for (const lastTs of activeTimestampsByUid.values()) {
    const age = nowMs - lastTs;
    if (age <= dayMs) dau += 1;
    if (age <= 7 * dayMs) wau += 1;
    if (age <= 30 * dayMs) mau += 1;
  }

  const avgPlaytimeSec = totalGamesPlayed > 0 ? Math.round(totalPlaytimeSec / totalGamesPlayed) : 0;

  // Player retention: % of players active > 24h after account creation OR played >= 2 games
  let retainedCount = 0;
  for (const u of params.users) {
    const createdMs = toMillis(u.createdAt);
    const lastMs = activeTimestampsByUid.get(u.uid) || createdMs;
    const st = statsMap.get(u.uid);
    if ((lastMs - createdMs >= dayMs) || (st && st.gamesPlayed >= 2)) {
      retainedCount += 1;
    }
  }
  const retentionPercent = totalPlayers > 0 ? Math.round((retainedCount / totalPlayers) * 100) : 0;

  return {
    totalPlayers,
    onlinePlayers,
    newPlayersToday,
    newPlayersInRange,
    totalGamesPlayed,
    totalPlaytimeSec,
    totalCoinsEarned,
    missionsCompleted,
    bannedPlayers,
    dau,
    wau,
    mau,
    avgPlaytimeSec,
    retentionPercent,
  };
}

export interface DailySeriesPoint {
  dateKey: string;
  label: string;
  registrations: number;
  sessions: number;
  activePlayers: number;
  playtimeMin: number;
}

export function buildDailySeries(params: {
  users: UserAccountRecord[];
  sessions: GameSessionRecord[];
  days?: number;
  nowMs?: number;
}): DailySeriesPoint[] {
  const days = Math.max(7, Math.min(30, params.days ?? 14));
  const nowMs = params.nowMs ?? Date.now();
  const dayMs = 86_400_000;
  const endDate = new Date(nowMs);
  const todayStart = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()).getTime();

  const buckets: DailySeriesPoint[] = [];
  const bucketMap = new Map<string, DailySeriesPoint>();
  const activeUidSets = new Map<string, Set<string>>();

  const fmtKey = (ms: number): string => {
    const dt = new Date(ms);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  for (let i = days - 1; i >= 0; i--) {
    const ms = todayStart - i * dayMs;
    const dt = new Date(ms);
    const key = fmtKey(ms);
    const pt: DailySeriesPoint = {
      dateKey: key,
      label: `${dt.getMonth() + 1}/${dt.getDate()}`,
      registrations: 0,
      sessions: 0,
      activePlayers: 0,
      playtimeMin: 0,
    };
    buckets.push(pt);
    bucketMap.set(key, pt);
    activeUidSets.set(key, new Set());
  }

  for (const u of params.users) {
    const ms = toMillis(u.createdAt);
    if (!ms) continue;
    const key = fmtKey(ms);
    const b = bucketMap.get(key);
    if (b) {
      b.registrations += 1;
      activeUidSets.get(key)?.add(u.uid);
    }
    const lastMs = toMillis(u.lastLoginAt);
    if (lastMs) {
      const lastKey = fmtKey(lastMs);
      activeUidSets.get(lastKey)?.add(u.uid);
    }
  }

  for (const s of params.sessions) {
    const ms = toMillis(s.createdAt) || toMillis(s.endedAt);
    if (!ms) continue;
    const key = fmtKey(ms);
    const b = bucketMap.get(key);
    if (b) {
      b.sessions += 1;
      b.playtimeMin += Math.round((s.durationSec || 0) / 60);
      activeUidSets.get(key)?.add(s.uid);
    }
  }

  for (const b of buckets) {
    b.activePlayers = activeUidSets.get(b.dateKey)?.size ?? 0;
  }

  return buckets;
}

export interface MissionAnalyticsRow {
  missionId: number;
  code: string;
  name: string;
  plays: number;
  completions: number;
  deaths: number;
  abandonments: number;
  completionRate: number;
  deathRate: number;
  abandonmentRate: number;
  avgDurationSec: number;
  bestScore: number;
}

export function computeMissionAnalytics(
  missions: MissionDef[],
  sessions: GameSessionRecord[],
  missionProgress: MissionProgressRecord[]
): MissionAnalyticsRow[] {
  return missions.map((m) => {
    const mSessions = sessions.filter((s) => s.missionId === m.id);
    const mProgress = missionProgress.filter((mp) => mp.missionId === m.id);

    const sessionPlays = mSessions.length;
    const progressAttempts = mProgress.reduce((acc, p) => acc + (p.attempts || 0), 0);
    const plays = Math.max(sessionPlays, progressAttempts);

    const sessionWins = mSessions.filter((s) => s.outcome === 'victory').length;
    const progressWins = mProgress.reduce((acc, p) => acc + (p.completions || 0), 0);
    const completions = Math.max(sessionWins, progressWins);

    const sessionDeaths = mSessions.reduce((acc, s) => acc + (s.deaths || (s.outcome === 'defeat' ? 1 : 0)), 0);
    const progressDeaths = mProgress.reduce((acc, p) => acc + (p.deaths || 0), 0);
    const deaths = Math.max(sessionDeaths, progressDeaths);

    const abandonments = mSessions.filter((s) => s.outcome === 'abandoned').length;
    const totalDuration = mSessions.reduce((acc, s) => acc + (s.durationSec || 0), 0);
    const avgDurationSec = sessionPlays > 0 ? Math.round(totalDuration / sessionPlays) : 0;

    const bestScore = Math.max(
      0,
      ...mSessions.map((s) => s.score || 0),
      ...mProgress.map((p) => p.bestScore || 0)
    );

    const denom = Math.max(1, plays);
    return {
      missionId: m.id,
      code: m.code,
      name: m.name,
      plays,
      completions,
      deaths,
      abandonments,
      completionRate: plays > 0 ? Math.min(100, Math.round((completions / denom) * 100)) : 0,
      deathRate: plays > 0 ? Math.min(100, Math.round((deaths / denom) * 100)) : 0,
      abandonmentRate: plays > 0 ? Math.min(100, Math.round((abandonments / denom) * 100)) : 0,
      avgDurationSec,
      bestScore,
    };
  });
}

export function computeWeaponUsage(
  stats: PlayerStatsRecord[],
  sessions: GameSessionRecord[]
): { weaponId: WeaponId; name: string; count: number }[] {
  const counts: Record<WeaponId, number> = {
    pistol: 0,
    rifle: 0,
    shotgun: 0,
    mg: 0,
    rocket: 0,
  };
  for (const st of stats) {
    if (st.weaponUsage) {
      for (const w of WEAPON_ORDER) {
        counts[w] += st.weaponUsage[w] || 0;
      }
    }
  }
  const hasStatsUsage = Object.values(counts).some((v) => v > 0);
  if (!hasStatsUsage) {
    for (const s of sessions) {
      if (s.weaponId && counts[s.weaponId] !== undefined) {
        counts[s.weaponId] += 1;
      }
    }
  }
  return WEAPON_ORDER.map((id) => ({
    weaponId: id,
    name: WEAPONS[id].name,
    count: counts[id],
  }));
}

export function computeOutfitUsage(
  stats: PlayerStatsRecord[],
  sessions: GameSessionRecord[]
): { outfitId: OutfitId; name: string; count: number }[] {
  const counts: Record<OutfitId, number> = {
    ranger: 0,
    angkor: 0,
    mekong: 0,
    lotus: 0,
  };
  for (const st of stats) {
    if (st.outfitUsage) {
      for (const o of OUTFIT_LIST) {
        counts[o.id] += st.outfitUsage[o.id] || 0;
      }
    }
  }
  const hasStatsUsage = Object.values(counts).some((v) => v > 0);
  if (!hasStatsUsage) {
    for (const s of sessions) {
      if (s.outfitId && counts[s.outfitId] !== undefined) {
        counts[s.outfitId] += 1;
      }
    }
  }
  return OUTFIT_LIST.map((o) => ({
    outfitId: o.id,
    name: o.name,
    count: counts[o.id],
  }));
}

export function filterLeaderboardByPeriod(
  records: LeaderboardRecord[],
  period: LeaderboardPeriod,
  missionFilter: number | 'all',
  nowMs: number = Date.now(),
  includeFlagged: boolean = false
): LeaderboardRecord[] {
  const dayMs = 86_400_000;
  let cutoff = 0;
  if (period === 'daily') cutoff = nowMs - dayMs;
  else if (period === 'weekly') cutoff = nowMs - 7 * dayMs;
  else if (period === 'monthly') cutoff = nowMs - 30 * dayMs;

  return records
    .filter((r) => (includeFlagged ? true : !r.flagged))
    .filter((r) => missionFilter === 'all' || r.missionId === missionFilter)
    .filter((r) => {
      if (cutoff === 0) return true;
      const ms = toMillis(r.createdAt);
      return ms >= cutoff;
    })
    .sort((a, b) => b.score - a.score);
}

export interface MergedMissionItem extends MissionDef {
  enabled: boolean;
}

export interface MergedWeaponItem extends WeaponDef {
  requiredMission: number;
  enabled: boolean;
}

export interface MergedOutfitItem extends OutfitDef {
  requiredMission: number;
  enabled: boolean;
}

export function mergeCatalogs(
  missionOverrides: MissionCatalogOverride[] = [],
  weaponOverrides: WeaponCatalogOverride[] = [],
  outfitOverrides: OutfitCatalogOverride[] = []
): {
  missions: MergedMissionItem[];
  weapons: Record<WeaponId, MergedWeaponItem>;
  outfits: MergedOutfitItem[];
} {
  const mMap = new Map(missionOverrides.map((m) => [m.missionId, m]));
  const wMap = new Map(weaponOverrides.map((w) => [w.weaponId, w]));
  const oMap = new Map(outfitOverrides.map((o) => [o.outfitId, o]));

  const missions: MergedMissionItem[] = MISSIONS.map((base) => {
    const ov = mMap.get(base.id);
    if (!ov) return { ...base, enabled: true };
    return {
      ...base,
      code: ov.code || base.code,
      name: ov.name || base.name,
      subtitle: ov.subtitle || base.subtitle,
      description: ov.description || base.description,
      objectiveText: ov.objectiveText || base.objectiveText,
      rewardCoins: typeof ov.rewardCoins === 'number' ? ov.rewardCoins : base.rewardCoins,
      difficulty: typeof ov.difficulty === 'number' ? ov.difficulty : base.difficulty,
      enabled: typeof ov.enabled === 'boolean' ? ov.enabled : true,
    };
  });

  const weapons = {} as Record<WeaponId, MergedWeaponItem>;
  for (const id of WEAPON_ORDER) {
    const base = WEAPONS[id];
    const ov = wMap.get(id);
    weapons[id] = ov
      ? {
          ...base,
          name: ov.name || base.name,
          shortName: ov.shortName || base.shortName,
          role: ov.role || base.role,
          unlockCost: typeof ov.unlockCost === 'number' ? ov.unlockCost : base.unlockCost,
          upgradeCostBase: typeof ov.upgradeCostBase === 'number' ? ov.upgradeCostBase : base.upgradeCostBase,
          damage: typeof ov.damage === 'number' ? ov.damage : base.damage,
          requiredMission: typeof ov.requiredMission === 'number' ? ov.requiredMission : 1,
          enabled: typeof ov.enabled === 'boolean' ? ov.enabled : true,
        }
      : { ...base, requiredMission: 1, enabled: true };
  }

  const outfits: MergedOutfitItem[] = OUTFIT_LIST.map((base) => {
    const ov = oMap.get(base.id);
    return ov
      ? {
          ...base,
          name: ov.name || base.name,
          description: ov.description || base.description,
          unlockCost: typeof ov.unlockCost === 'number' ? ov.unlockCost : base.unlockCost,
          requiredMission: typeof ov.requiredMission === 'number' ? ov.requiredMission : 1,
          enabled: typeof ov.enabled === 'boolean' ? ov.enabled : true,
        }
      : { ...base, requiredMission: 1, enabled: true };
  });

  return { missions, weapons, outfits };
}

export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const trimmed = str.replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  const remS = s % 60;
  if (mins < 60) return `${mins}m ${remS}s`;
  const hrs = Math.floor(mins / 60);
  const remM = mins % 60;
  return `${hrs}h ${remM}m`;
}

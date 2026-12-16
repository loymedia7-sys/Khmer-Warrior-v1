import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDailySeries,
  computeMissionAnalytics,
  computeOverviewMetrics,
  derivePlayerId,
  filterLeaderboardByPeriod,
  getDateRangeBounds,
  isPlayerOnline,
  mergeCatalogs,
  sanitizeCsvCell,
} from './analytics';
import { MISSIONS } from '../game/levels';
import { GameSessionRecord, LeaderboardRecord, PlayerStatsRecord, UserAccountRecord } from '../game/types';

test('derivePlayerId formats deterministic short IDs', () => {
  assert.equal(derivePlayerId('abc123456789'), 'KW-ABC123');
  assert.equal(derivePlayerId('x'), 'KW-X00000');
});

test('isPlayerOnline respects 45s heartbeat window', () => {
  const now = 1_700_000_100_000;
  assert.equal(isPlayerOnline(now - 10_000, now, 45_000), true);
  assert.equal(isPlayerOnline(now - 45_000, now, 45_000), true);
  assert.equal(isPlayerOnline(now - 46_000, now, 45_000), false);
  assert.equal(isPlayerOnline(null, now, 45_000), false);
});

test('computeOverviewMetrics and buildDailySeries aggregate real DB data cleanly', () => {
  const now = new Date('2026-12-15T12:00:00Z').getTime();
  const users: UserAccountRecord[] = [
    {
      id: 'u1',
      uid: 'u1',
      playerId: 'KW-U10000',
      username: 'Sovann',
      displayName: 'Sovann',
      email: 'sovann@example.com',
      role: 'player',
      status: 'active',
      suspended: false,
      createdAt: now - 2 * 86_400_000,
      lastLoginAt: now - 1_000,
    },
    {
      id: 'u2',
      uid: 'u2',
      playerId: 'KW-U20000',
      username: 'Bopha',
      displayName: 'Bopha',
      email: 'bopha@example.com',
      role: 'player',
      status: 'banned',
      suspended: true,
      createdAt: now - 10_000,
      lastLoginAt: now - 5_000,
    },
  ];
  const stats: PlayerStatsRecord[] = [
    {
      id: 'u1',
      uid: 'u1',
      playerId: 'KW-U10000',
      username: 'Sovann',
      avatar: '/avatars/ranger.jpg',
      totalPlaytimeSec: 320,
      totalScore: 4500,
      totalCoins: 500,
      currentLevel: 2,
      completedMissions: [1],
      highestMission: 2,
      deaths: 1,
      selectedOutfit: 'ranger',
      selectedWeapon: 'rifle',
      gamesPlayed: 3,
      totalKills: 28,
      villagersRescued: 3,
      weaponUsage: { pistol: 0, rifle: 3, shotgun: 0, mg: 0, rocket: 0 },
      outfitUsage: { ranger: 3, angkor: 0, mekong: 0, lotus: 0 },
      lastActiveAt: now - 1_000,
    },
  ];
  const sessions: GameSessionRecord[] = [
    {
      id: 's1',
      uid: 'u1',
      playerId: 'KW-U10000',
      username: 'Sovann',
      missionId: 1,
      missionName: 'Jungle Rescue',
      weaponId: 'rifle',
      outfitId: 'ranger',
      score: 2100,
      coinsEarned: 240,
      kills: 15,
      deaths: 0,
      villagersRescued: 3,
      durationSec: 180,
      outcome: 'victory',
      deviceType: 'Desktop',
      createdAt: now - 3_600_000,
    },
  ];

  const { startMs, endMs } = getDateRangeBounds('all', undefined, undefined, now);
  const kpi = computeOverviewMetrics({
    users,
    stats,
    livePlayers: [
      {
        id: 'u1',
        uid: 'u1',
        playerId: 'KW-U10000',
        username: 'Sovann',
        avatar: '/avatars/ranger.jpg',
        currentMission: 2,
        missionName: 'Village Defense',
        currentScore: 1200,
        sessionId: 'sess_1',
        lastSeenAt: now - 5_000,
        deviceType: 'Desktop',
        state: 'playing',
      },
    ],
    sessions,
    missionProgress: [],
    coinTransactions: [],
    startMs,
    endMs,
    nowMs: now,
  });

  assert.equal(kpi.totalPlayers, 2);
  assert.equal(kpi.bannedPlayers, 1);
  assert.equal(kpi.onlinePlayers, 1);
  assert.equal(kpi.newPlayersToday, 1);
  assert.equal(kpi.dau, 2);
  assert.equal(kpi.totalGamesPlayed, 3);
  assert.equal(kpi.missionsCompleted, 1);
  assert.equal(kpi.retentionPercent, 50);

  const series = buildDailySeries({ users, sessions, days: 7, nowMs: now });
  assert.equal(series.length, 7);
  assert.equal(series[6].registrations, 1);
  assert.equal(series[6].sessions, 1);
});

test('computeMissionAnalytics, filterLeaderboardByPeriod, mergeCatalogs, and sanitizeCsvCell', () => {
  const analytics = computeMissionAnalytics(
    MISSIONS,
    [
      {
        id: 's1',
        uid: 'u1',
        playerId: 'KW-1',
        username: 'A',
        missionId: 1,
        missionName: 'Jungle Rescue',
        weaponId: 'rifle',
        outfitId: 'ranger',
        score: 2000,
        coinsEarned: 240,
        kills: 10,
        deaths: 0,
        villagersRescued: 3,
        durationSec: 120,
        outcome: 'victory',
        deviceType: 'Desktop',
      },
      {
        id: 's2',
        uid: 'u1',
        playerId: 'KW-1',
        username: 'A',
        missionId: 1,
        missionName: 'Jungle Rescue',
        weaponId: 'rifle',
        outfitId: 'ranger',
        score: 400,
        coinsEarned: 40,
        kills: 4,
        deaths: 1,
        villagersRescued: 1,
        durationSec: 60,
        outcome: 'defeat',
        deviceType: 'Desktop',
      },
    ],
    []
  );
  assert.equal(analytics[0].plays, 2);
  assert.equal(analytics[0].completions, 1);
  assert.equal(analytics[0].completionRate, 50);
  assert.equal(analytics[0].avgDurationSec, 90);

  const now = 1_700_000_000_000;
  const rows: LeaderboardRecord[] = [
    { id: '1', uid: 'u1', displayName: 'One', score: 1000, missionId: 1, missionName: 'M1', kills: 5, villagersRescued: 1, clearTimeSec: 60, outfitId: 'ranger', flagged: false, createdAt: now - 1000 },
    { id: '2', uid: 'u2', displayName: 'Two', score: 9000, missionId: 1, missionName: 'M1', kills: 5, villagersRescued: 1, clearTimeSec: 60, outfitId: 'ranger', flagged: true, createdAt: now - 1000 },
    { id: '3', uid: 'u3', displayName: 'Three', score: 2500, missionId: 2, missionName: 'M2', kills: 8, villagersRescued: 2, clearTimeSec: 90, outfitId: 'angkor', flagged: false, createdAt: now - 15 * 86_400_000 },
  ];
  assert.equal(filterLeaderboardByPeriod(rows, 'daily', 'all', now).length, 1);
  assert.equal(filterLeaderboardByPeriod(rows, 'monthly', 'all', now).map((r) => r.id).join(','), '3,1');

  const merged = mergeCatalogs(
    [{ missionId: 1, code: 'OP-01', name: 'Cardamom Op', subtitle: 'Sub', description: 'Desc', objectiveText: 'Obj', rewardCoins: 500, difficulty: 1.5, enabled: true, updatedBy: 'admin1' }],
    [],
    []
  );
  assert.equal(merged.missions[0].name, 'Cardamom Op');
  assert.equal(merged.missions[0].rewardCoins, 500);

  assert.equal(sanitizeCsvCell('=CMD|calc'), `"'=CMD|calc"`);
  assert.equal(sanitizeCsvCell('Normal "Name"'), `"Normal ""Name"""`);
});

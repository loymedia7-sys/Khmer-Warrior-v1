'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  fetchActiveAnnouncements,
  fetchCatalogOverrides,
  fetchGlobalGameConfig,
  recordCoinTransaction,
  recordCompletedGameplayRun,
  removeLivePlayerHeartbeat,
  saveCloudProgress,
  saveLocalProgress,
  upsertLivePlayerHeartbeat,
} from '@/lib/firebase/service';
import { signInWithGoogle } from '@/lib/firebase/firebase';
import { audioManager } from '@/lib/game/audio';
import { KhmerGameEngine } from '@/lib/game/engine';
import { getMissionById } from '@/lib/game/levels';
import { DEFAULT_GAME_CONFIG } from '@/lib/game/rules';
import {
  AnnouncementRecord,
  GameState,
  GlobalGameConfig,
  HudSnapshot,
  PlayerProgressData,
  RunSummary,
} from '@/lib/game/types';
import {
  DEFAULT_AVATAR_URL,
  derivePlayerId,
  mergeCatalogs,
  MergedMissionItem,
  MergedOutfitItem,
  MergedWeaponItem,
} from '@/lib/platform/analytics';
import { AdminModal } from './AdminModal';
import { ArmoryModal } from './ArmoryModal';
import { useAuth } from './AuthProvider';
import { ErrorBoundary } from './ErrorBoundary';
import { GameCanvas } from './GameCanvas';
import { GameHud } from './GameHud';
import { LeaderboardModal } from './LeaderboardModal';
import { MissionsModal } from './MissionsModal';
import { OfflineIndicator } from './PWAInstallButton';
import { SettingsModal } from './SettingsModal';
import { PauseModal, RunOutcomeModal } from './StatusModals';
import { TitleScreen } from './TitleScreen';
import { useLanguage } from './LanguageProvider';

type ActiveModal = 'none' | 'missions' | 'armory' | 'leaderboard' | 'settings' | 'admin';

const INITIAL_HUD: HudSnapshot = {
  state: 'title',
  hp: 100,
  maxHp: 100,
  displayHp: 100,
  score: 0,
  coins: 150,
  kills: 0,
  weaponId: 'rifle',
  ammo: 30,
  magSize: 30,
  reloading: false,
  reloadProgress: 1,
  grenades: 5,
  missionId: 1,
  missionName: 'Jungle Rescue',
  objectiveText: 'Rescue villagers and defeat the Raider APC',
  villagersRescued: 0,
  totalVillagers: 3,
  progressPercent: 0,
  checkpointReached: false,
  bossActive: false,
  bossName: 'Raider Jungle APC',
  bossHp: 720,
  bossMaxHp: 720,
  elapsedSec: 0,
  unlockedWeapons: ['pistol', 'rifle', 'shotgun'],
  runSummary: null,
};

export const KhmerWarriorApp: React.FC = () => {
  const router = useRouter();
  const {
    user,
    account,
    progress,
    isAdmin,
    banned,
    setProgressLocal,
    signOutUser,
  } = useAuth();
  const { t } = useLanguage();

  const engineRef = useRef<KhmerGameEngine | null>(null);
  const [gameState, setGameState] = useState<GameState>('title');
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);

  const [gameConfig, setGameConfig] = useState<GlobalGameConfig>(DEFAULT_GAME_CONFIG);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [catalogMissions, setCatalogMissions] = useState<MergedMissionItem[] | undefined>(undefined);
  const [catalogWeapons, setCatalogWeapons] = useState<Record<string, MergedWeaponItem> | undefined>(
    undefined
  );
  const [catalogOutfits, setCatalogOutfits] = useState<MergedOutfitItem[] | undefined>(undefined);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.65);
  const [showTouchControls, setShowTouchControls] = useState(false);
  const [isMobilePortrait, setIsMobilePortrait] = useState(false);

  const progressRef = useRef(progress);
  const configRef = useRef(gameConfig);
  const userRef = useRef(user);
  const accountRef = useRef(account);
  const gameStateRef = useRef(gameState);
  const hudRef = useRef(hud);
  const runStartedAtRef = useRef<number>(0);
  const sessionIdRef = useRef<string>('');

  useEffect(() => {
    progressRef.current = progress;
    engineRef.current?.updateProgressAndConfig(progress, configRef.current);
  }, [progress]);

  useEffect(() => {
    configRef.current = gameConfig;
    engineRef.current?.updateProgressAndConfig(progressRef.current, gameConfig);
  }, [gameConfig]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    accountRef.current = account;
  }, [account]);

  useEffect(() => {
    hudRef.current = hud;
  }, [hud]);

  useEffect(() => {
    gameStateRef.current = gameState;
    if (typeof document !== 'undefined') {
      document.body.dataset.state = gameState;
    }
  }, [gameState]);

  // Detect touch devices + mobile portrait auto-landscape orientation state
  useEffect(() => {
    const syncViewport = () => {
      const coarse =
        window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 900;
      setShowTouchControls(coarse);
      const portraitPhone =
        (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768) &&
        window.innerHeight > window.innerWidth &&
        window.innerWidth < 768;
      setIsMobilePortrait(portraitPhone);
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
    };
  }, []);

  // Load global config, announcements, catalog overrides, and ?autostart=1
  useEffect(() => {
    let active = true;
    document.body.dataset.state = 'title';

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      document.body.dataset.state = 'playing';
      runStartedAtRef.current = Date.now();
      Promise.resolve().then(() => {
        if (!active) return;
        setGameState('playing');
        setTimeout(() => {
          engineRef.current?.loadMission(
            progressRef.current.currentMission || 1,
            progressRef.current,
            configRef.current,
            true
          );
        }, 0);
      });
    }

    fetchGlobalGameConfig().then((cfg) => {
      if (!active) return;
      setGameConfig(cfg);
    });
    fetchActiveAnnouncements().then((items) => {
      if (active) setAnnouncements(items);
    });
    fetchCatalogOverrides().then((overrides) => {
      if (!active) return;
      const merged = mergeCatalogs(overrides.missions, overrides.weapons, overrides.outfits);
      setCatalogMissions(merged.missions);
      setCatalogWeapons(merged.weapons);
      setCatalogOutfits(merged.outfits);
    });

    return () => {
      active = false;
    };
  }, []);

  // Real-time Live Player Heartbeat (15s interval + unload cleanup)
  useEffect(() => {
    if (!user || banned) return;
    if (!sessionIdRef.current) {
      sessionIdRef.current = `sess_${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 7)}`;
    }
    if (!runStartedAtRef.current) {
      runStartedAtRef.current = Date.now();
    }
    const uid = user.uid;
    const sendBeat = (isInitial: boolean) => {
      const curHud = hudRef.current;
      const acc = accountRef.current;
      const missionId = curHud.missionId || progressRef.current.currentMission || 1;
      const missionName = curHud.missionName || getMissionById(missionId).name;
      upsertLivePlayerHeartbeat({
        user,
        playerId: acc?.playerId || derivePlayerId(uid),
        username: acc?.username || progressRef.current.displayName || user.displayName || 'Khmer Ranger',
        avatar: acc?.avatar || user.photoURL || DEFAULT_AVATAR_URL,
        currentMission: missionId,
        missionName,
        currentScore: curHud.score || 0,
        sessionId: sessionIdRef.current,
        state: gameStateRef.current,
        isInitial,
      }).catch(() => {});
    };

    sendBeat(true);
    const interval = window.setInterval(() => sendBeat(false), 15_000);
    const handleLeave = () => {
      removeLivePlayerHeartbeat(uid).catch(() => {});
    };
    window.addEventListener('pagehide', handleLeave);
    window.addEventListener('beforeunload', handleLeave);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('pagehide', handleLeave);
      window.removeEventListener('beforeunload', handleLeave);
      removeLivePlayerHeartbeat(uid).catch(() => {});
    };
  }, [user, banned]);

  // Immediate heartbeat sync when game state or mission changes
  useEffect(() => {
    if (!user || banned) return;
    const acc = accountRef.current;
    const missionId = hud.missionId || progressRef.current.currentMission || 1;
    upsertLivePlayerHeartbeat({
      user,
      playerId: acc?.playerId || derivePlayerId(user.uid),
      username: acc?.username || progressRef.current.displayName || user.displayName || 'Khmer Ranger',
      avatar: acc?.avatar || user.photoURL || DEFAULT_AVATAR_URL,
      currentMission: missionId,
      missionName: hud.missionName || getMissionById(missionId).name,
      currentScore: hudRef.current.score || 0,
      sessionId: sessionIdRef.current || 'sess_live',
      state: gameState,
      isInitial: false,
    }).catch(() => {});
  }, [user, banned, gameState, hud.missionId, hud.missionName]);

  const tryLockLandscape = useCallback(() => {
    if (typeof window === 'undefined') return;
    const coarse = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 900;
    if (!coarse) return;
    try {
      const orientation = window.screen?.orientation as
        | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
        | undefined;
      if (orientation && typeof orientation.lock === 'function') {
        orientation.lock('landscape').catch(() => {});
      }
    } catch {
      // CSS auto-landscape fallback handles browsers that disallow orientation.lock
    }
  }, []);

  const startMission = useCallback(
    (missionId: number) => {
      tryLockLandscape();
      const clampedId = Math.max(1, Math.min(5, missionId));
      document.body.dataset.state = 'playing';
      setActiveModal('none');
      setRunSummary(null);
      setGameState('playing');
      runStartedAtRef.current = Date.now();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      engineRef.current?.loadMission(clampedId, progressRef.current, configRef.current, true);
    },
    [tryLockLandscape]
  );

  // Title Enter / Space Start Handshake
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameStateRef.current !== 'title' || activeModal !== 'none') return;
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        startMission(progressRef.current.currentMission || 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, startMission]);

  // Global Mute [M] shortcut during gameplay
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'KeyM' && gameStateRef.current === 'playing') {
        setMuted((prev) => {
          audioManager.setMuted(!prev);
          return !prev;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleTogglePause = useCallback(() => {
    setGameState((prev) => {
      if (prev === 'playing') {
        document.body.dataset.state = 'paused';
        engineRef.current?.setGameState('paused');
        return 'paused';
      }
      if (prev === 'paused') {
        document.body.dataset.state = 'playing';
        engineRef.current?.setGameState('playing');
        return 'playing';
      }
      return prev;
    });
  }, []);

  const handleRunFinished = useCallback(
    (summary: RunSummary) => {
      document.body.dataset.state = 'gameover';
      setRunSummary(summary);
      setGameState('gameover');

      const prev = progressRef.current;
      const completed = summary.victory
        ? Array.from(new Set([...prev.completedMissions, summary.missionId])).sort((a, b) => a - b)
        : prev.completedMissions;
      const nextMission = summary.victory
        ? Math.min(5, Math.max(prev.currentMission, summary.missionId + 1))
        : prev.currentMission;

      const updated: PlayerProgressData = {
        ...prev,
        coins: prev.coins + summary.coinsEarned,
        bestScore: Math.max(prev.bestScore, summary.score),
        currentMission: nextMission,
        completedMissions: completed,
        totalKills: prev.totalKills + summary.kills,
        villagersRescued: prev.villagersRescued + summary.villagersRescued,
        gamesPlayed: prev.gamesPlayed + 1,
      };

      setProgressLocal(updated);
      progressRef.current = updated;
      saveLocalProgress(updated);

      const activeUser = userRef.current;
      const activeAccount = accountRef.current;
      if (activeUser && !banned) {
        const accountPayload = activeAccount ?? {
          id: activeUser.uid,
          uid: activeUser.uid,
          playerId: derivePlayerId(activeUser.uid),
          username: updated.displayName,
          displayName: updated.displayName,
          email: activeUser.email || '',
          avatar: activeUser.photoURL || DEFAULT_AVATAR_URL,
          role: 'player' as const,
          status: 'active' as const,
          suspended: false,
        };
        recordCompletedGameplayRun({
          user: activeUser,
          account: accountPayload,
          previousProgress: prev,
          updatedProgress: updated,
          summary,
          startedAtMs: runStartedAtRef.current,
          weaponId: summary.weaponUsed || hudRef.current.weaponId || 'rifle',
        }).catch(() => {});
      }
    },
    [banned, setProgressLocal]
  );

  const handleUpdateProgress = useCallback(
    (next: PlayerProgressData) => {
      setProgressLocal(next);
      progressRef.current = next;
      engineRef.current?.updateProgressAndConfig(next, configRef.current);
      saveCloudProgress(userRef.current, next).catch(() => {});
    },
    [setProgressLocal]
  );

  const handleCoinSpent = useCallback((amount: number, reason: string, balanceAfter: number) => {
    const activeUser = userRef.current;
    if (!activeUser || amount <= 0) return;
    recordCoinTransaction({
      uid: activeUser.uid,
      type: 'armory_purchase',
      amount: -Math.abs(amount),
      balanceAfter,
      reason,
      actorUid: activeUser.uid,
    }).catch(() => {});
  }, []);

  const handleSignIn = useCallback(async () => {
    setAuthNotice(null);
    try {
      await signInWithGoogle();
    } catch {
      setAuthNotice(t.hud.signInCanceledNotice);
    }
  }, [t.hud.signInCanceledNotice]);

  const handleSignOut = useCallback(async () => {
    await signOutUser();
    setAuthNotice(null);
    router.push('/home');
  }, [router, signOutUser]);

  const handleReturnTitle = useCallback(() => {
    document.body.dataset.state = 'title';
    setGameState('title');
    setActiveModal('none');
    setRunSummary(null);
    engineRef.current?.setGameState('title');
  }, []);

  const currentMissionDef = getMissionById(hud.missionId);
  const activeMissionOverride = useMemo(() => {
    if (!catalogMissions) return undefined;
    const match = catalogMissions.find((m) => m.id === (progress.currentMission || 1));
    return match ? { id: match.id, name: match.name, subtitle: match.subtitle } : undefined;
  }, [catalogMissions, progress.currentMission]);

  return (
    <ErrorBoundary>
      <div
        data-mobile-landscape={isMobilePortrait ? 'true' : 'false'}
        className="relative h-dvh w-screen overflow-hidden select-none bg-[#080f0c]"
      >
        {/* Auto-Landscape Wrapper for Mobile Portrait Devices */}
        <div
          className={
            isMobilePortrait
              ? 'fixed left-0 top-0 h-[100dvw] w-[100dvh] origin-top-left rotate-90 translate-x-[100dvw] overflow-hidden bg-[#080f0c]'
              : 'relative h-full w-full overflow-hidden bg-[#080f0c]'
          }
        >
          {/* Persistent Isolated Game Canvas (mounted once) */}
          <GameCanvas
            initialMissionId={progress.currentMission || 1}
            progress={progress}
            config={gameConfig}
            engineRef={engineRef}
            onHudUpdate={setHud}
            onRunFinished={handleRunFinished}
            onTogglePause={handleTogglePause}
          />

          {/* Title Screen */}
          {gameState === 'title' && (
            <TitleScreen
              progress={progress}
              userEmail={user?.email ?? null}
              userName={account?.username || user?.displayName || null}
              isAdmin={isAdmin}
              announcements={announcements}
              activeMissionOverride={activeMissionOverride}
              onPlay={() => startMission(progress.currentMission || 1)}
              onOpenMissions={() => setActiveModal('missions')}
              onOpenArmory={() => setActiveModal('armory')}
              onOpenLeaderboard={() => setActiveModal('leaderboard')}
              onOpenSettings={() => setActiveModal('settings')}
              onOpenAdmin={() => router.push('/admin')}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
            />
          )}

          {/* Active Gameplay HUD */}
          {(gameState === 'playing' || gameState === 'paused') && (
            <GameHud
              hud={hud}
              muted={muted}
              showTouchControls={showTouchControls}
              rotatedLandscape={isMobilePortrait}
              onToggleMute={() => {
                setMuted((prev) => {
                  audioManager.setMuted(!prev);
                  return !prev;
                });
              }}
              onPause={handleTogglePause}
              onRestart={() => startMission(hud.missionId)}
              onSelectWeapon={(slot) => engineRef.current?.triggerWeaponSlot(slot)}
              onReload={() => engineRef.current?.triggerReload()}
              onTouchJoystick={(nx, ny) => engineRef.current?.setTouchJoystick(nx, ny)}
              onTouchShoot={(held) => engineRef.current?.setTouchShoot(held)}
              onTouchJump={(held) => engineRef.current?.setTouchJump(held)}
              onTouchGrenade={() => engineRef.current?.triggerGrenade()}
            />
          )}

          {/* Pause Modal */}
          {gameState === 'paused' && activeModal === 'none' && (
            <PauseModal
              missionId={hud.missionId}
              missionName={currentMissionDef.name}
              onResume={handleTogglePause}
              onRestart={() => startMission(hud.missionId)}
              onOpenMissions={() => setActiveModal('missions')}
              onReturnTitle={handleReturnTitle}
            />
          )}

          {/* Victory / Game Over Modal */}
          {gameState === 'gameover' && runSummary && activeModal === 'none' && (
            <RunOutcomeModal
              summary={runSummary}
              hasNextMission={runSummary.missionId < 5}
              onRetry={() => startMission(runSummary.missionId)}
              onNextMission={() => startMission(Math.min(5, runSummary.missionId + 1))}
              onOpenArmory={() => setActiveModal('armory')}
              onReturnTitle={handleReturnTitle}
            />
          )}

          {/* Feature Modals */}
          {activeModal === 'missions' && (
            <MissionsModal
              progress={progress}
              missions={catalogMissions}
              onSelectMission={(id) => startMission(id)}
              onClose={() => setActiveModal('none')}
            />
          )}

          {activeModal === 'armory' && (
            <ArmoryModal
              progress={progress}
              weaponCatalog={catalogWeapons as Record<
                'pistol' | 'rifle' | 'shotgun' | 'mg' | 'rocket',
                MergedWeaponItem
              >}
              outfitCatalog={catalogOutfits}
              onUpdateProgress={handleUpdateProgress}
              onCoinSpent={handleCoinSpent}
              onClose={() => setActiveModal('none')}
            />
          )}

          {activeModal === 'leaderboard' && (
            <LeaderboardModal
              isSignedIn={Boolean(user)}
              onSignIn={handleSignIn}
              onClose={() => setActiveModal('none')}
            />
          )}

          {activeModal === 'settings' && (
            <SettingsModal
              muted={muted}
              volume={volume}
              showTouchControls={showTouchControls}
              onToggleMute={() => {
                setMuted((prev) => {
                  audioManager.setMuted(!prev);
                  return !prev;
                });
              }}
              onVolumeChange={(v) => {
                setVolume(v);
                audioManager.setVolume(v);
              }}
              onToggleTouchControls={() => setShowTouchControls((prev) => !prev)}
              onClose={() => setActiveModal('none')}
            />
          )}

          {activeModal === 'admin' && isAdmin && (
            <AdminModal
              user={user}
              isAdmin={isAdmin}
              gameConfig={gameConfig}
              onConfigUpdated={(cfg) => {
                setGameConfig(cfg);
              }}
              onAnnouncementsUpdated={() => {
                fetchActiveAnnouncements().then(setAnnouncements);
              }}
              onClose={() => setActiveModal('none')}
            />
          )}

          {/* Suspended or Auth notice */}
          {banned && (
            <div className="absolute bottom-4 right-4 z-50 border border-red-500 bg-[#1a0d0e] px-4 py-2 text-xs text-red-200 shadow-lg">
              {t.hud.bannedNotice}
            </div>
          )}
          {authNotice && !banned && (
            <div className="absolute bottom-4 right-4 z-50 border border-amber-500/60 bg-[#121e18] px-4 py-2 text-xs text-amber-200 shadow-lg">
              {authNotice}
            </div>
          )}
        </div>

        <OfflineIndicator />
      </div>
    </ErrorBoundary>
  );
};

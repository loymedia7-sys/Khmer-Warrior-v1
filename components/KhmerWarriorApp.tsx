'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  checkIsAdmin,
  DEFAULT_PLAYER_PROGRESS,
  ensureUserAccountAndProfile,
  fetchActiveAnnouncements,
  fetchGlobalGameConfig,
  loadLocalProgress,
  saveCloudProgress,
  saveLocalProgress,
  submitLeaderboardEntry,
} from '@/lib/firebase/service';
import { auth, logOut, signInWithGoogle } from '@/lib/firebase/firebase';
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
import { AdminModal } from './AdminModal';
import { ArmoryModal } from './ArmoryModal';
import { ErrorBoundary } from './ErrorBoundary';
import { GameCanvas } from './GameCanvas';
import { GameHud } from './GameHud';
import { LeaderboardModal } from './LeaderboardModal';
import { MissionsModal } from './MissionsModal';
import { OfflineIndicator } from './PWAInstallButton';
import { SettingsModal } from './SettingsModal';
import { PauseModal, RunOutcomeModal } from './StatusModals';
import { TitleScreen } from './TitleScreen';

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
  const engineRef = useRef<KhmerGameEngine | null>(null);
  const [gameState, setGameState] = useState<GameState>('title');
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);

  const [progress, setProgress] = useState<PlayerProgressData>(() => DEFAULT_PLAYER_PROGRESS);
  const [gameConfig, setGameConfig] = useState<GlobalGameConfig>(DEFAULT_GAME_CONFIG);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);

  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [suspended, setSuspended] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.65);
  const [showTouchControls, setShowTouchControls] = useState(false);

  const progressRef = useRef(progress);
  const configRef = useRef(gameConfig);
  const userRef = useRef(user);
  const gameStateRef = useRef(gameState);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);
  useEffect(() => {
    configRef.current = gameConfig;
  }, [gameConfig]);
  useEffect(() => {
    userRef.current = user;
  }, [user]);
  useEffect(() => {
    gameStateRef.current = gameState;
    if (typeof document !== 'undefined') {
      document.body.dataset.state = gameState;
    }
  }, [gameState]);

  // Initial local progress, touch detection, global config, announcements, and ?autostart=1
  useEffect(() => {
    let active = true;
    document.body.dataset.state = 'title';
    const local = loadLocalProgress();
    progressRef.current = local;

    Promise.resolve().then(() => {
      if (!active) return;
      setProgress(local);
      const coarse =
        window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 900;
      setShowTouchControls(coarse);

      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        document.body.dataset.state = 'playing';
        setGameState('playing');
        setTimeout(() => {
          engineRef.current?.loadMission(local.currentMission || 1, local, configRef.current, true);
        }, 0);
      }
    });

    fetchGlobalGameConfig().then((cfg) => {
      if (!active) return;
      setGameConfig(cfg);
      configRef.current = cfg;
      engineRef.current?.updateProgressAndConfig(progressRef.current, cfg);
    });
    fetchActiveAnnouncements().then((items) => {
      if (active) setAnnouncements(items);
    });

    return () => {
      active = false;
    };
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      userRef.current = nextUser;
      if (!nextUser) {
        setIsAdmin(false);
        setSuspended(false);
        return;
      }
      try {
        const [adminFlag, result] = await Promise.all([
          checkIsAdmin(nextUser),
          ensureUserAccountAndProfile(nextUser, progressRef.current),
        ]);
        setIsAdmin(adminFlag);
        setSuspended(result.suspended);
        setProgress(result.progress);
        progressRef.current = result.progress;
        engineRef.current?.updateProgressAndConfig(result.progress, configRef.current);
      } catch {
        setAuthNotice('Signed in locally — cloud sync will retry automatically.');
      }
    });
    return unsub;
  }, []);

  const startMission = useCallback((missionId: number) => {
    const clampedId = Math.max(1, Math.min(5, missionId));
    document.body.dataset.state = 'playing';
    setActiveModal('none');
    setRunSummary(null);
    setGameState('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    engineRef.current?.loadMission(clampedId, progressRef.current, configRef.current, true);
  }, []);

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

  const handleRunFinished = useCallback((summary: RunSummary) => {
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

    setProgress(updated);
    progressRef.current = updated;
    saveLocalProgress(updated);

    const activeUser = userRef.current;
    if (activeUser && !suspended) {
      saveCloudProgress(activeUser, updated).catch(() => {});
      if (summary.score > 0) {
        submitLeaderboardEntry(activeUser, updated.displayName, summary, updated.equippedOutfit).catch(
          () => {}
        );
      }
    }
  }, [suspended]);

  const handleUpdateProgress = useCallback((next: PlayerProgressData) => {
    setProgress(next);
    progressRef.current = next;
    engineRef.current?.updateProgressAndConfig(next, configRef.current);
    saveCloudProgress(userRef.current, next).catch(() => {});
  }, []);

  const handleSignIn = useCallback(async () => {
    setAuthNotice(null);
    try {
      await signInWithGoogle();
    } catch {
      setAuthNotice('Sign-in was canceled or blocked by popup settings.');
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await logOut();
    setAuthNotice(null);
  }, []);

  const handleReturnTitle = useCallback(() => {
    document.body.dataset.state = 'title';
    setGameState('title');
    setActiveModal('none');
    setRunSummary(null);
    engineRef.current?.setGameState('title');
  }, []);

  const currentMissionDef = getMissionById(hud.missionId);

  return (
    <ErrorBoundary>
      <div className="relative h-dvh w-screen overflow-hidden bg-[#080f0c]">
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
            userName={user?.displayName ?? null}
            isAdmin={isAdmin}
            announcements={announcements}
            onPlay={() => startMission(progress.currentMission || 1)}
            onOpenMissions={() => setActiveModal('missions')}
            onOpenArmory={() => setActiveModal('armory')}
            onOpenLeaderboard={() => setActiveModal('leaderboard')}
            onOpenSettings={() => setActiveModal('settings')}
            onOpenAdmin={() => setActiveModal('admin')}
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
            onSelectMission={(id) => startMission(id)}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'armory' && (
          <ArmoryModal
            progress={progress}
            onUpdateProgress={handleUpdateProgress}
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

        {activeModal === 'admin' && (
          <AdminModal
            user={user}
            isAdmin={isAdmin}
            gameConfig={gameConfig}
            onConfigUpdated={(cfg) => {
              setGameConfig(cfg);
              configRef.current = cfg;
              engineRef.current?.updateProgressAndConfig(progressRef.current, cfg);
            }}
            onAnnouncementsUpdated={() => {
              fetchActiveAnnouncements().then(setAnnouncements);
            }}
            onClose={() => setActiveModal('none')}
          />
        )}

        {/* Suspended or Auth notice */}
        {suspended && (
          <div className="fixed bottom-4 right-4 z-50 border border-red-500 bg-[#1a0d0e] px-4 py-2 text-xs text-red-200 shadow-lg">
            Account restricted — leaderboard submissions disabled.
          </div>
        )}
        {authNotice && !suspended && (
          <div className="fixed bottom-4 right-4 z-50 border border-amber-500/60 bg-[#121e18] px-4 py-2 text-xs text-amber-200 shadow-lg">
            {authNotice}
          </div>
        )}

        <OfflineIndicator />
      </div>
    </ErrorBoundary>
  );
};

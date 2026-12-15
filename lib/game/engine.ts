import { audioManager } from './audio';
import { getMissionById } from './levels';
import { renderWorld, VIEWPORT_H, VIEWPORT_W } from './renderer';
import { createWorldSim, DEFAULT_GAME_CONFIG, stepWorldSim, WorldSim } from './rules';
import { onSpritesReady, preloadGameSprites } from './sprites';
import {
  GameState,
  GlobalGameConfig,
  HudSnapshot,
  InputState,
  PlayerProgressData,
  RunSummary,
} from './types';
import { getEffectiveWeaponStats } from './weapons';

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onRunFinished: (summary: RunSummary) => void;
  onTogglePause: () => void;
}

export class KhmerGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sim: WorldSim;
  private callbacks: EngineCallbacks;
  private rafId: number | null = null;
  private lastTs = 0;
  private hudThrottle = 0;
  private state: GameState = 'title';
  private resizeObserver: ResizeObserver | null = null;
  private unsubSprites: (() => void) | null = null;

  private keysHeld = new Set<string>();
  private jumpJustPressed = false;
  private shootJustPressed = false;
  private grenadeJustPressed = false;
  private reloadJustPressed = false;
  private prevWeaponJustPressed = false;
  private nextWeaponJustPressed = false;
  private selectWeaponSlot: number | null = null;
  private mouseShootHeld = false;

  // Virtual touch controls state (multitouch safe)
  private touchJoyX = 0;
  private touchJoyY = 0;
  private touchShootHeld = false;
  private touchJumpHeld = false;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundBlur: () => void;
  private boundVisibility: () => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseUp: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    missionId: number,
    progress: PlayerProgressData,
    config: GlobalGameConfig,
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not acquire 2D canvas context');
    this.ctx = context;
    this.callbacks = callbacks;

    this.canvas.width = VIEWPORT_W;
    this.canvas.height = VIEWPORT_H;

    this.sim = createWorldSim(getMissionById(missionId), progress, config || DEFAULT_GAME_CONFIG);

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundBlur = this.clearAllInputs.bind(this);
    this.boundVisibility = () => {
      if (document.hidden) this.clearAllInputs();
    };
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundMouseUp = () => {
      this.mouseShootHeld = false;
    };

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
    document.addEventListener('visibilitychange', this.boundVisibility);
    this.canvas.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mouseup', this.boundMouseUp);

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => {
        this.renderCurrentFrame();
      });
      this.resizeObserver.observe(this.canvas.parentElement);
    }

    preloadGameSprites();
    this.unsubSprites = onSpritesReady(() => {
      if (this.state !== 'playing') {
        this.renderCurrentFrame();
      }
    });

    this.renderCurrentFrame();
    this.emitHud();
  }

  private timeoutId: ReturnType<typeof setTimeout> | null = null;

  public startLoop(): void {
    if (this.state !== 'playing' || this.rafId !== null || this.timeoutId !== null) return;
    this.lastTs = performance.now();
    const tick = (now: number) => {
      this.rafId = null;
      if (this.state !== 'playing') {
        return;
      }
      const frameStart = performance.now();
      const rawDt = (now - this.lastTs) / 1000;
      this.lastTs = now;

      const input = this.consumeInput();
      stepWorldSim(this.sim, rawDt, input);
      audioManager.playEvents(this.sim.events);

      this.hudThrottle += rawDt;
      if (this.hudThrottle >= 0.06 || this.sim.finished || this.sim.events.length > 0) {
        this.hudThrottle = 0;
        this.emitHud();
      }

      this.renderCurrentFrame();

      if (this.sim.finished && this.sim.runSummary) {
        this.state = 'gameover';
        this.clearAllInputs();
        this.emitHud();
        this.callbacks.onRunFinished(this.sim.runSummary);
        return;
      }

      const elapsedMs = performance.now() - frameStart;
      if (elapsedMs > 10) {
        this.timeoutId = setTimeout(() => {
          this.timeoutId = null;
          if (this.state === 'playing') {
            this.rafId = requestAnimationFrame(tick);
          }
        }, 18);
      } else {
        this.rafId = requestAnimationFrame(tick);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.timeoutId !== null) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  public setGameState(next: GameState): void {
    this.state = next;
    this.clearAllInputs();
    if (next === 'playing') {
      this.canvas.focus?.();
      this.startLoop();
    } else {
      this.stopLoop();
      this.renderCurrentFrame();
    }
    this.emitHud();
  }

  public loadMission(
    missionId: number,
    progress: PlayerProgressData,
    config: GlobalGameConfig,
    autoPlay: boolean
  ): void {
    this.sim = createWorldSim(getMissionById(missionId), progress, config);
    this.clearAllInputs();
    this.state = autoPlay ? 'playing' : 'title';
    this.renderCurrentFrame();
    if (autoPlay) {
      this.canvas.focus?.();
      this.startLoop();
    } else {
      this.stopLoop();
    }
    this.emitHud();
  }

  public updateProgressAndConfig(progress: PlayerProgressData, config: GlobalGameConfig): void {
    this.sim.progress = progress;
    this.sim.config = config;
    this.emitHud();
  }

  // Touch & UI HUD controls bridge
  public setTouchJoystick(nx: number, ny: number): void {
    this.touchJoyX = Math.max(-1, Math.min(1, nx));
    this.touchJoyY = Math.max(-1, Math.min(1, ny));
  }

  public setTouchShoot(held: boolean): void {
    if (held && !this.touchShootHeld) this.shootJustPressed = true;
    this.touchShootHeld = held;
  }

  public setTouchJump(held: boolean): void {
    if (held && !this.touchJumpHeld) this.jumpJustPressed = true;
    this.touchJumpHeld = held;
  }

  public triggerGrenade(): void {
    this.grenadeJustPressed = true;
  }

  public triggerReload(): void {
    this.reloadJustPressed = true;
  }

  public triggerWeaponCycle(delta: -1 | 1): void {
    if (delta < 0) this.prevWeaponJustPressed = true;
    else this.nextWeaponJustPressed = true;
  }

  public triggerWeaponSlot(slot: number): void {
    this.selectWeaponSlot = slot;
  }

  public clearAllInputs(): void {
    this.keysHeld.clear();
    this.mouseShootHeld = false;
    this.touchJoyX = 0;
    this.touchJoyY = 0;
    this.touchShootHeld = false;
    this.touchJumpHeld = false;
    this.jumpJustPressed = false;
    this.shootJustPressed = false;
    this.grenadeJustPressed = false;
    this.reloadJustPressed = false;
    this.prevWeaponJustPressed = false;
    this.nextWeaponJustPressed = false;
    this.selectWeaponSlot = null;
  }

  public destroy(): void {
    this.stopLoop();
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    document.removeEventListener('visibilitychange', this.boundVisibility);
    this.canvas.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mouseup', this.boundMouseUp);
    this.resizeObserver?.disconnect();
    this.unsubSprites?.();
  }

  private renderCurrentFrame(): void {
    renderWorld(this.ctx, this.sim);
  }

  private handleMouseDown(e: MouseEvent): void {
    if (this.state !== 'playing' || e.button !== 0) return;
    this.mouseShootHeld = true;
    this.shootJustPressed = true;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    // Ignore typing inside form inputs/textareas
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
      return;
    }

    if (e.code === 'Escape' || (e.code === 'KeyP' && (this.state === 'playing' || this.state === 'paused'))) {
      if (this.state === 'playing' || this.state === 'paused') {
        e.preventDefault();
        this.callbacks.onTogglePause();
      }
      return;
    }

    if (this.state !== 'playing') return;

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }

    const firstPress = !this.keysHeld.has(e.code);
    this.keysHeld.add(e.code);

    if (firstPress) {
      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
        this.jumpJustPressed = true;
      } else if (e.code === 'KeyJ') {
        this.shootJustPressed = true;
      } else if (e.code === 'KeyK') {
        this.grenadeJustPressed = true;
      } else if (e.code === 'KeyR') {
        this.reloadJustPressed = true;
      } else if (e.code === 'KeyQ') {
        this.prevWeaponJustPressed = true;
      } else if (e.code === 'KeyE') {
        this.nextWeaponJustPressed = true;
      } else if (e.code >= 'Digit1' && e.code <= 'Digit5') {
        this.selectWeaponSlot = Number(e.code.replace('Digit', ''));
      }
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keysHeld.delete(e.code);
  }

  private consumeInput(): InputState {
    const input: InputState = {
      left: this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft'),
      right: this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight'),
      up: this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp'),
      down: this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown'),
      jumpHeld:
        this.keysHeld.has('Space') ||
        this.keysHeld.has('KeyW') ||
        this.keysHeld.has('ArrowUp') ||
        this.touchJumpHeld,
      jumpJustPressed: this.jumpJustPressed,
      shootHeld: this.keysHeld.has('KeyJ') || this.mouseShootHeld || this.touchShootHeld,
      shootJustPressed: this.shootJustPressed,
      grenadeJustPressed: this.grenadeJustPressed,
      reloadJustPressed: this.reloadJustPressed,
      prevWeaponJustPressed: this.prevWeaponJustPressed,
      nextWeaponJustPressed: this.nextWeaponJustPressed,
      selectWeaponSlot: this.selectWeaponSlot,
      joyX: this.touchJoyX,
      joyY: this.touchJoyY,
      walkHeld: this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight'),
    };

    // Reset single-frame edges
    this.jumpJustPressed = false;
    this.shootJustPressed = false;
    this.grenadeJustPressed = false;
    this.reloadJustPressed = false;
    this.prevWeaponJustPressed = false;
    this.nextWeaponJustPressed = false;
    this.selectWeaponSlot = null;

    return input;
  }

  private emitHud(): void {
    const hero = this.sim.hero;
    const stats = getEffectiveWeaponStats(
      hero.weaponId,
      this.sim.progress.weaponLevels[hero.weaponId] || 1,
      this.sim.config.weaponDamageScale
    );
    const boss = this.sim.enemies.find((e) => e.isBoss);
    const rescued = this.sim.villagers.filter((v) => v.rescued).length;
    const totalVillagers = this.sim.villagers.length;
    const progressPercent = Math.min(
      100,
      Math.max(0, Math.round((hero.x / (this.sim.mission.worldWidth - 200)) * 100))
    );

    let objectiveText = this.sim.mission.objectiveText;
    if (this.sim.bossEngaged && boss && boss.hp > 0) {
      objectiveText = `Defeat ${this.sim.mission.bossName}`;
    } else if (totalVillagers > 0 && rescued < totalVillagers) {
      objectiveText = `Rescue Villagers ${rescued}/${totalVillagers} · Advance East`;
    }

    this.callbacks.onHudUpdate({
      state: this.state,
      hp: Math.round(hero.hp),
      maxHp: Math.round(hero.maxHp),
      displayHp: Math.round(hero.displayHp),
      score: Math.round(this.sim.score),
      coins: Math.round(this.sim.progress.coins + this.sim.coinsEarned),
      kills: this.sim.kills,
      weaponId: hero.weaponId,
      ammo: hero.ammo[hero.weaponId] ?? 0,
      magSize: stats.magSize,
      reloading: hero.reloading,
      reloadProgress: hero.reloading
        ? Math.max(0, Math.min(1, 1 - hero.reloadTimer / (stats.reloadMs / 1000)))
        : 1,
      grenades: hero.grenades,
      missionId: this.sim.mission.id,
      missionName: this.sim.mission.name,
      objectiveText,
      villagersRescued: rescued,
      totalVillagers,
      progressPercent,
      checkpointReached: hero.checkpointReached,
      bossActive: Boolean(this.sim.bossEngaged && boss && boss.active && boss.hp > 0),
      bossName: this.sim.mission.bossName,
      bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
      bossMaxHp: boss ? Math.round(boss.maxHp) : 1,
      elapsedSec: Math.round(this.sim.elapsedSec),
      unlockedWeapons: this.sim.progress.unlockedWeapons,
      runSummary: this.sim.runSummary,
    });
  }
}

import {
  CrateEntity,
  EnemyEntity,
  EnemySpawnDef,
  EnemyType,
  GlobalGameConfig,
  GrenadeEntity,
  HeroState,
  InputState,
  MissionDef,
  Particle,
  PickupEntity,
  PlayerProgressData,
  Projectile,
  RunSummary,
  VillagerEntity,
  WeaponId,
} from './types';
import { getEffectiveWeaponStats, WEAPON_ORDER } from './weapons';

export const GRAVITY = 1580;
export const HERO_SPEED = 295;
export const HERO_CROUCH_SPEED = 125;
export const HERO_JUMP_VELOCITY = -620;
export const COYOTE_TIME = 0.11;
export const JUMP_BUFFER_TIME = 0.12;
export const MAX_CONCURRENT_ATTACKERS = 3;

export const DEFAULT_GAME_CONFIG: GlobalGameConfig = {
  difficultyMultiplier: 1.0,
  startingCoins: 150,
  heroMaxHp: 100,
  startingGrenades: 5,
  weaponDamageScale: 1.0,
};

export interface WorldSim {
  mission: MissionDef;
  config: GlobalGameConfig;
  progress: PlayerProgressData;
  hero: HeroState;
  enemies: EnemyEntity[];
  projectiles: Projectile[];
  grenades: GrenadeEntity[];
  villagers: VillagerEntity[];
  crates: CrateEntity[];
  pickups: PickupEntity[];
  particles: Particle[];
  particleCursor: number;
  score: number;
  coinsEarned: number;
  kills: number;
  damageTaken: number;
  elapsedSec: number;
  cameraX: number;
  trauma: number;
  hitstopTimer: number;
  bossEngaged: boolean;
  bossDefeated: boolean;
  victoryTimer: number;
  finished: boolean;
  runSummary: RunSummary | null;
  events: SimEvent[];
}

export type SimEvent =
  | { type: 'shoot'; weaponId: WeaponId }
  | { type: 'jump' }
  | { type: 'land' }
  | { type: 'grenade_throw' }
  | { type: 'explosion'; heavy: boolean }
  | { type: 'enemy_hit'; heavy: boolean }
  | { type: 'enemy_kill'; isBoss: boolean }
  | { type: 'hero_hurt' }
  | { type: 'pickup'; kind: string }
  | { type: 'rescue' }
  | { type: 'telegraph' }
  | { type: 'victory' }
  | { type: 'defeat' };

export function createEnemyFromSpawn(
  spawn: EnemySpawnDef,
  difficulty: number
): EnemyEntity {
  const specs: Record<
    EnemyType,
    {
      w: number;
      h: number;
      hp: number;
      speed: number;
      damage: number;
      score: number;
      coins: number;
      isBoss: boolean;
      shielded: boolean;
    }
  > = {
    soldier: { w: 36, h: 58, hp: 52, speed: 110, damage: 11, score: 120, coins: 12, isBoss: false, shielded: false },
    scout: { w: 34, h: 52, hp: 38, speed: 215, damage: 14, score: 150, coins: 15, isBoss: false, shielded: false },
    armored: { w: 44, h: 64, hp: 115, speed: 78, damage: 16, score: 220, coins: 22, isBoss: false, shielded: true },
    heavy: { w: 48, h: 66, hp: 145, speed: 62, damage: 18, score: 280, coins: 28, isBoss: false, shielded: false },
    drone: { w: 42, h: 32, hp: 62, speed: 150, damage: 13, score: 200, coins: 20, isBoss: false, shielded: false },
    boss_apc: { w: 148, h: 92, hp: 720, speed: 78, damage: 20, score: 1500, coins: 120, isBoss: true, shielded: false },
    boss_gunship: { w: 156, h: 78, hp: 860, speed: 125, damage: 22, score: 1800, coins: 150, isBoss: true, shielded: false },
    boss_temple: { w: 136, h: 132, hp: 1020, speed: 84, damage: 24, score: 2200, coins: 180, isBoss: true, shielded: false },
    boss_tank: { w: 164, h: 98, hp: 1180, speed: 68, damage: 26, score: 2600, coins: 210, isBoss: true, shielded: false },
    boss_warlord: { w: 154, h: 144, hp: 1420, speed: 95, damage: 28, score: 3500, coins: 300, isBoss: true, shielded: false },
  };
  const s = specs[spawn.type];
  const scaledHp = Math.round(s.hp * difficulty);
  const scaledDmg = Math.round(s.damage * (0.85 + difficulty * 0.15));
  return {
    id: spawn.id,
    type: spawn.type,
    isBoss: s.isBoss,
    x: spawn.x,
    y: spawn.y - s.h,
    vx: 0,
    vy: 0,
    w: s.w,
    h: s.h,
    facing: -1,
    hp: scaledHp,
    maxHp: scaledHp,
    speed: s.speed,
    damage: scaledDmg,
    scoreValue: s.score,
    coinValue: s.coins,
    patrolMinX: spawn.patrolMinX,
    patrolMaxX: spawn.patrolMaxX,
    baseY: spawn.y - s.h,
    aiState: 'patrol',
    aiTimer: 0.4,
    attackCooldown: s.isBoss ? 1.4 : 0.9,
    hitFlashTimer: 0,
    walkCycle: 0,
    phase: 1,
    koTimer: 0,
    shielded: s.shielded,
    telegraphTargetX: spawn.x - 160,
    telegraphTargetY: spawn.y - 30,
    active: true,
  };
}

export function createWorldSim(
  mission: MissionDef,
  progress: PlayerProgressData,
  config: GlobalGameConfig = DEFAULT_GAME_CONFIG
): WorldSim {
  const diff = mission.difficulty * config.difficultyMultiplier;
  const maxHp = Math.max(50, config.heroMaxHp);
  const ammo: Record<WeaponId, number> = {
    pistol: getEffectiveWeaponStats('pistol', progress.weaponLevels.pistol || 1, config.weaponDamageScale).magSize,
    rifle: getEffectiveWeaponStats('rifle', progress.weaponLevels.rifle || 1, config.weaponDamageScale).magSize,
    shotgun: getEffectiveWeaponStats('shotgun', progress.weaponLevels.shotgun || 1, config.weaponDamageScale).magSize,
    mg: getEffectiveWeaponStats('mg', progress.weaponLevels.mg || 1, config.weaponDamageScale).magSize,
    rocket: getEffectiveWeaponStats('rocket', progress.weaponLevels.rocket || 1, config.weaponDamageScale).magSize,
  };
  const startWeapon: WeaponId = progress.unlockedWeapons.includes('rifle')
    ? 'rifle'
    : 'pistol';

  const particles: Particle[] = Array.from({ length: 220 }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 4,
    color: '#fff',
    alpha: 1,
    life: 0,
    maxLife: 0.4,
    gravity: 0,
    kind: 'spark',
  }));

  const projectiles: Projectile[] = Array.from({ length: 120 }, () => ({
    active: false,
    fromPlayer: true,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    damage: 10,
    radius: 4,
    distanceTraveled: 0,
    maxRange: 600,
    splashRadius: 0,
    color: '#fbbf24',
    isRocket: false,
  }));

  const grenades: GrenadeEntity[] = Array.from({ length: 24 }, () => ({
    active: false,
    fromPlayer: true,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    fuseTimer: 0,
    damage: 90,
    splashRadius: 110,
    rotation: 0,
  }));

  return {
    mission,
    config,
    progress,
    hero: {
      x: 130,
      y: mission.groundY - 62,
      vx: 0,
      vy: 0,
      w: 36,
      h: 62,
      facing: 1,
      aimAngle: 0,
      hp: maxHp,
      maxHp,
      displayHp: maxHp,
      grounded: true,
      crouching: false,
      coyoteTimer: COYOTE_TIME,
      jumpBufferTimer: 0,
      invulnTimer: 0,
      hurtTimer: 0,
      landTimer: 0,
      shootAnimTimer: 0,
      grenadeAnimTimer: 0,
      walkCycleDist: 0,
      scaleX: 1,
      scaleY: 1,
      anim: 'idle',
      weaponId: startWeapon,
      ammo,
      reloading: false,
      reloadTimer: 0,
      fireCooldown: 0,
      grenades: config.startingGrenades,
      grenadeCooldown: 0,
      checkpointX: 130,
      checkpointReached: false,
      dead: false,
      deathTimer: 0,
    },
    enemies: mission.enemies.map((e) => createEnemyFromSpawn(e, diff)),
    projectiles,
    grenades,
    villagers: mission.villagers.map((v) => ({
      id: v.id,
      x: v.x,
      y: v.y - 54,
      rescued: false,
      cheerTimer: 0,
      cageHp: 35,
    })),
    crates: mission.crates.map((c) => ({
      id: c.id,
      x: c.x,
      y: c.y - 36,
      w: 36,
      h: 36,
      hp: 30,
      broken: false,
      loot: c.loot,
    })),
    pickups: [],
    particles,
    particleCursor: 0,
    score: 0,
    coinsEarned: 0,
    kills: 0,
    damageTaken: 0,
    elapsedSec: 0,
    cameraX: 0,
    trauma: 0,
    hitstopTimer: 0,
    bossEngaged: false,
    bossDefeated: false,
    victoryTimer: 0,
    finished: false,
    runSummary: null,
    events: [],
  };
}

export function spawnParticle(
  sim: WorldSim,
  opts: Partial<Particle> & { x: number; y: number }
): void {
  const p = sim.particles[sim.particleCursor];
  sim.particleCursor = (sim.particleCursor + 1) % sim.particles.length;
  p.active = true;
  p.x = opts.x;
  p.y = opts.y;
  p.vx = opts.vx ?? 0;
  p.vy = opts.vy ?? 0;
  p.size = opts.size ?? 4;
  p.color = opts.color ?? '#fbbf24';
  p.alpha = opts.alpha ?? 1;
  p.life = opts.maxLife ?? 0.35;
  p.maxLife = opts.maxLife ?? 0.35;
  p.gravity = opts.gravity ?? 0;
  p.kind = opts.kind ?? 'spark';
  p.text = opts.text;
}

export function spawnExplosion(
  sim: WorldSim,
  x: number,
  y: number,
  radius: number,
  damage: number,
  fromPlayer: boolean
): void {
  sim.trauma = Math.min(1, sim.trauma + (radius > 90 ? 0.55 : 0.32));
  sim.hitstopTimer = Math.max(sim.hitstopTimer, 0.045);
  sim.events.push({ type: 'explosion', heavy: radius > 90 });

  // Primary 6-frame animated pixel-art explosion sprite
  spawnParticle(sim, {
    x,
    y,
    size: Math.max(112, radius * 1.95),
    color: '#fb923c',
    maxLife: radius > 90 ? 0.56 : 0.46,
    kind: 'boom',
  });
  spawnParticle(sim, {
    x,
    y,
    size: radius * 0.92,
    color: '#fb923c',
    maxLife: 0.24,
    kind: 'ring',
  });
  // Crisp flying hot embers around the animated fireball (keeping the sprite center unobstructed)
  for (let i = 0; i < 10; i++) {
    const ang = (Math.PI * 2 * i) / 10 + (i % 3) * 0.18;
    const spd = 110 + ((i * 41) % 210);
    spawnParticle(sim, {
      x: x + Math.cos(ang) * 12,
      y: y + Math.sin(ang) * 12,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 70,
      size: 2.8 + (i % 3),
      color: i % 2 === 0 ? '#fde047' : '#f97316',
      maxLife: 0.34 + (i % 3) * 0.08,
      gravity: 390,
      kind: 'spark',
    });
  }

  if (fromPlayer) {
    for (const enemy of sim.enemies) {
      if (!enemy.active || enemy.aiState === 'ko') continue;
      const ex = enemy.x + enemy.w / 2;
      const ey = enemy.y + enemy.h / 2;
      const dist = Math.hypot(ex - x, ey - y);
      if (dist <= radius + Math.max(enemy.w, enemy.h) * 0.35) {
        const falloff = Math.max(0.45, 1 - dist / (radius + 60));
        damageEnemy(sim, enemy, Math.round(damage * falloff), true, ex >= x ? 1 : -1);
      }
    }
    for (const crate of sim.crates) {
      if (crate.broken) continue;
      const dist = Math.hypot(crate.x + crate.w / 2 - x, crate.y + crate.h / 2 - y);
      if (dist <= radius + 24) {
        damageCrate(sim, crate, damage);
      }
    }
    for (const v of sim.villagers) {
      if (v.rescued) continue;
      const dist = Math.hypot(v.x + 18 - x, v.y + 27 - y);
      if (dist <= radius + 28) {
        rescueVillager(sim, v);
      }
    }
  } else {
    const hero = sim.hero;
    const dist = Math.hypot(hero.x + hero.w / 2 - x, hero.y + hero.h / 2 - y);
    if (dist <= radius + 20) {
      damageHero(sim, damage, hero.x + hero.w / 2 >= x ? 1 : -1);
    }
  }
}

export function spawnProjectile(
  sim: WorldSim,
  opts: Omit<Projectile, 'active' | 'distanceTraveled'>
): void {
  const slot = sim.projectiles.find((p) => !p.active);
  if (!slot) return;
  slot.active = true;
  slot.fromPlayer = opts.fromPlayer;
  slot.x = opts.x;
  slot.y = opts.y;
  slot.vx = opts.vx;
  slot.vy = opts.vy;
  slot.damage = opts.damage;
  slot.radius = opts.radius;
  slot.distanceTraveled = 0;
  slot.maxRange = opts.maxRange;
  slot.splashRadius = opts.splashRadius;
  slot.color = opts.color;
  slot.isRocket = opts.isRocket;
}

export function spawnGrenade(
  sim: WorldSim,
  fromPlayer: boolean,
  x: number,
  y: number,
  vx: number,
  vy: number,
  damage: number
): void {
  const slot = sim.grenades.find((g) => !g.active);
  if (!slot) return;
  slot.active = true;
  slot.fromPlayer = fromPlayer;
  slot.x = x;
  slot.y = y;
  slot.vx = vx;
  slot.vy = vy;
  slot.fuseTimer = 1.05;
  slot.damage = damage;
  slot.splashRadius = 115;
  slot.rotation = 0;
}

export function damageHero(sim: WorldSim, amount: number, knockDir: 1 | -1): void {
  const hero = sim.hero;
  if (hero.dead || hero.invulnTimer > 0 || sim.bossDefeated) return;
  const dmg = Math.max(1, Math.round(amount));
  hero.hp = Math.max(0, hero.hp - dmg);
  sim.damageTaken += dmg;
  hero.invulnTimer = 0.72;
  hero.hurtTimer = 0.22;
  hero.vx = knockDir * 170;
  hero.vy = Math.min(hero.vy, -190);
  sim.trauma = Math.min(1, sim.trauma + 0.42);
  sim.hitstopTimer = Math.max(sim.hitstopTimer, 0.04);
  sim.events.push({ type: 'hero_hurt' });

  spawnParticle(sim, {
    x: hero.x + hero.w / 2,
    y: hero.y + 8,
    vy: -55,
    color: '#ef4444',
    maxLife: 0.65,
    kind: 'text',
    text: `-${dmg}`,
  });

  if (hero.hp <= 0) {
    hero.dead = true;
    hero.deathTimer = 0.65;
    hero.anim = 'death';
    sim.events.push({ type: 'defeat' });
  }
}

export function damageEnemy(
  sim: WorldSim,
  enemy: EnemyEntity,
  amount: number,
  explosive: boolean,
  hitDir: 1 | -1
): void {
  if (!enemy.active || enemy.aiState === 'ko') return;
  // Armored enemies reduce frontal non-explosive gunfire by 50%
  let finalDamage = amount;
  if (enemy.shielded && !explosive && hitDir !== enemy.facing) {
    finalDamage = Math.max(4, Math.round(amount * 0.5));
  }
  enemy.hp = Math.max(0, enemy.hp - finalDamage);
  enemy.hitFlashTimer = 0.075;
  if (!enemy.isBoss) {
    enemy.x += hitDir * (explosive ? 14 : 5);
  }
  sim.events.push({ type: 'enemy_hit', heavy: explosive || enemy.isBoss });

  spawnParticle(sim, {
    x: enemy.x + enemy.w / 2,
    y: enemy.y + 10,
    vx: hitDir * 24,
    vy: -65,
    color: explosive ? '#fb923c' : '#fef08a',
    maxLife: 0.55,
    kind: 'text',
    text: `${finalDamage}`,
  });

  // Boss Phase 2 transition at 50% HP
  if (enemy.isBoss && enemy.phase === 1 && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.5) {
    enemy.phase = 2;
    sim.hitstopTimer = Math.max(sim.hitstopTimer, 0.06);
    sim.trauma = Math.min(1, sim.trauma + 0.5);
    sim.events.push({ type: 'telegraph' });
    spawnParticle(sim, {
      x: enemy.x + enemy.w / 2,
      y: enemy.y - 12,
      vy: -40,
      color: '#ef4444',
      maxLife: 1.0,
      kind: 'text',
      text: 'PHASE II!',
    });
  }

  if (enemy.hp <= 0) {
    enemy.aiState = 'ko';
    enemy.koTimer = enemy.isBoss ? 0.9 : 0.36;
    enemy.vx = hitDir * (enemy.isBoss ? 0 : 120);
    enemy.vy = enemy.isBoss ? 0 : -180;
    sim.kills += 1;
    sim.score += enemy.scoreValue;
    sim.coinsEarned += enemy.coinValue;
    sim.hitstopTimer = Math.max(sim.hitstopTimer, enemy.isBoss ? 0.08 : 0.035);
    sim.trauma = Math.min(1, sim.trauma + (enemy.isBoss ? 0.75 : 0.2));
    sim.events.push({ type: 'enemy_kill', isBoss: enemy.isBoss });

    if (enemy.isBoss) {
      sim.bossDefeated = true;
      sim.victoryTimer = 1.25;
      sim.score += sim.mission.rewardCoins * 4;
      sim.coinsEarned += sim.mission.rewardCoins;
      sim.hero.anim = 'victory';
      sim.events.push({ type: 'victory' });
      spawnExplosion(sim, enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, 130, 0, true);
      // Secondary hull blasts for dramatic boss destruction
      spawnParticle(sim, {
        x: enemy.x + enemy.w * 0.25,
        y: enemy.y + enemy.h * 0.35,
        size: 155,
        maxLife: 0.62,
        kind: 'boom',
      });
      spawnParticle(sim, {
        x: enemy.x + enemy.w * 0.78,
        y: enemy.y + enemy.h * 0.62,
        size: 145,
        maxLife: 0.72,
        kind: 'boom',
      });
    } else {
      if (enemy.type === 'drone') {
        spawnParticle(sim, {
          x: enemy.x + enemy.w / 2,
          y: enemy.y + enemy.h / 2,
          size: 86,
          maxLife: 0.46,
          kind: 'boom',
        });
        sim.events.push({ type: 'explosion', heavy: false });
      }
      if (sim.kills % 3 === 0) {
        sim.pickups.push({
          active: true,
          x: enemy.x + enemy.w / 2,
          y: enemy.y + enemy.h - 18,
          vy: -200,
          kind: sim.hero.hp < sim.hero.maxHp * 0.65 ? 'medkit' : 'coins',
          value: sim.hero.hp < sim.hero.maxHp * 0.65 ? 28 : 25,
          lifeTimer: 16,
        });
      }
    }
  }
}

export function damageCrate(sim: WorldSim, crate: CrateEntity, amount: number): void {
  if (crate.broken) return;
  crate.hp -= amount;
  for (let i = 0; i < 4; i++) {
    spawnParticle(sim, {
      x: crate.x + crate.w / 2,
      y: crate.y + crate.h / 2,
      vx: (i - 1.5) * 75,
      vy: -120 - (i % 2) * 50,
      size: 5,
      color: '#b45309',
      maxLife: 0.35,
      gravity: 500,
      kind: 'spark',
    });
  }
  if (crate.hp <= 0) {
    crate.broken = true;
    const valueMap = { medkit: 35, ammo: 1, grenade: 2, coins: 45 };
    sim.pickups.push({
      active: true,
      x: crate.x + crate.w / 2,
      y: crate.y + 8,
      vy: -220,
      kind: crate.loot,
      value: valueMap[crate.loot],
      lifeTimer: 22,
    });
  }
}

export function rescueVillager(sim: WorldSim, v: VillagerEntity): void {
  if (v.rescued) return;
  v.rescued = true;
  v.cheerTimer = 2.0;
  sim.score += 350;
  sim.coinsEarned += 40;
  sim.events.push({ type: 'rescue' });
  spawnParticle(sim, {
    x: v.x + 18,
    y: v.y - 8,
    vy: -45,
    color: '#22c55e',
    maxLife: 1.0,
    kind: 'text',
    text: 'RESCUED +350',
  });
}

export function switchWeapon(sim: WorldSim, delta: number): void {
  const unlocked = WEAPON_ORDER.filter((id) => sim.progress.unlockedWeapons.includes(id));
  if (unlocked.length <= 1) return;
  const idx = unlocked.indexOf(sim.hero.weaponId);
  const nextIdx = (idx + delta + unlocked.length) % unlocked.length;
  sim.hero.weaponId = unlocked[nextIdx];
  sim.hero.reloading = false;
  sim.hero.reloadTimer = 0;
}

export function selectWeaponBySlot(sim: WorldSim, slot: number): void {
  const id = WEAPON_ORDER[slot - 1];
  if (!id || !sim.progress.unlockedWeapons.includes(id)) return;
  if (sim.hero.weaponId === id) return;
  sim.hero.weaponId = id;
  sim.hero.reloading = false;
  sim.hero.reloadTimer = 0;
}

export function startReload(sim: WorldSim): void {
  const hero = sim.hero;
  const stats = getEffectiveWeaponStats(
    hero.weaponId,
    sim.progress.weaponLevels[hero.weaponId] || 1,
    sim.config.weaponDamageScale
  );
  if (hero.reloading || hero.ammo[hero.weaponId] >= stats.magSize) return;
  hero.reloading = true;
  hero.reloadTimer = stats.reloadMs / 1000;
  // Drop spent magazine particle
  spawnParticle(sim, {
    x: hero.x + hero.w / 2 + hero.facing * 8,
    y: hero.y + 30,
    vx: -hero.facing * 35,
    vy: -60,
    size: 4,
    color: '#475569',
    maxLife: 0.45,
    gravity: 680,
    kind: 'casing',
  });
}

export function fireHeroWeapon(sim: WorldSim): boolean {
  const hero = sim.hero;
  if (hero.dead || hero.reloading || hero.fireCooldown > 0) return false;

  const stats = getEffectiveWeaponStats(
    hero.weaponId,
    sim.progress.weaponLevels[hero.weaponId] || 1,
    sim.config.weaponDamageScale
  );

  if (hero.ammo[hero.weaponId] <= 0) {
    startReload(sim);
    return false;
  }

  hero.ammo[hero.weaponId] -= 1;
  hero.fireCooldown = stats.fireRateMs / 1000;
  hero.shootAnimTimer = 0.24;
  const heavyKick = hero.weaponId === 'shotgun' || hero.weaponId === 'rocket' || hero.weaponId === 'mg';
  hero.scaleX = heavyKick ? 1.08 : 1.045;
  hero.scaleY = heavyKick ? 0.94 : 0.965;
  sim.trauma = Math.min(1, sim.trauma + stats.recoil * 0.015);
  sim.events.push({ type: 'shoot', weaponId: hero.weaponId });

  const muzzleX = hero.x + (hero.facing === 1 ? hero.w + 14 : -14);
  const muzzleY = hero.y + (hero.crouching ? 21 : 19);
  const baseAngle = hero.facing === 1 ? 0 : Math.PI;

  for (let i = 0; i < stats.pellets; i++) {
    const spreadOffset =
      stats.pellets === 1
        ? (((sim.elapsedSec * 97) % 1) - 0.5) * stats.spreadRad
        : ((i / (stats.pellets - 1)) - 0.5) * stats.spreadRad * 2;
    const ang = baseAngle + spreadOffset;
    spawnProjectile(sim, {
      fromPlayer: true,
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(ang) * stats.projectileSpeed,
      vy: Math.sin(ang) * stats.projectileSpeed,
      damage: stats.damage,
      radius: hero.weaponId === 'rocket' ? 7 : 4,
      maxRange: stats.range,
      splashRadius: stats.splashRadius,
      color: stats.accentColor,
      isRocket: hero.weaponId === 'rocket',
    });
  }

  // Muzzle spark, gunsmoke wisp & ejecting brass shell casing
  for (let i = 0; i < 4; i++) {
    spawnParticle(sim, {
      x: muzzleX,
      y: muzzleY,
      vx: hero.facing * (110 + i * 50),
      vy: (i - 1.5) * 45,
      size: 3 + (i % 3),
      color: i % 2 === 0 ? '#fef08a' : '#fb923c',
      maxLife: 0.1,
      kind: 'spark',
    });
  }
  spawnParticle(sim, {
    x: muzzleX + hero.facing * 4,
    y: muzzleY - 2,
    vx: hero.facing * 32,
    vy: -26,
    size: heavyKick ? 7 : 4.5,
    color: '#cbd5e1',
    maxLife: 0.24,
    gravity: -22,
    kind: 'smoke',
  });
  if (hero.weaponId !== 'rocket') {
    spawnParticle(sim, {
      x: hero.x + hero.w / 2 + hero.facing * 4,
      y: muzzleY - 1,
      vx: -hero.facing * (65 + ((sim.elapsedSec * 100) % 55)),
      vy: -145,
      size: 3.2,
      color: '#facc15',
      maxLife: 0.44,
      gravity: 660,
      kind: 'casing',
    });
  }

  if (hero.ammo[hero.weaponId] <= 0) {
    startReload(sim);
  }
  return true;
}

export function throwHeroGrenade(sim: WorldSim): boolean {
  const hero = sim.hero;
  if (hero.dead || hero.grenades <= 0 || hero.grenadeCooldown > 0) return false;
  hero.grenades -= 1;
  hero.grenadeCooldown = 0.55;
  hero.grenadeAnimTimer = 0.34;
  const dmg = Math.round(115 * sim.config.weaponDamageScale);
  spawnGrenade(
    sim,
    true,
    hero.x + hero.w / 2 + hero.facing * 12,
    hero.y + 18,
    hero.facing * 340 + hero.vx * 0.3,
    -350,
    dmg
  );
  sim.events.push({ type: 'grenade_throw' });
  return true;
}

export function buildRunSummary(sim: WorldSim, victory: boolean): RunSummary {
  const boss = sim.enemies.find((e) => e.isBoss);
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round((sim.hero.x / (sim.mission.worldWidth - 200)) * 100))
  );
  const bossHpPercent = boss
    ? Math.max(0, Math.round((boss.hp / Math.max(1, boss.maxHp)) * 100))
    : 0;
  const bestScore = Math.max(sim.progress.bestScore, sim.score);
  return {
    victory,
    missionId: sim.mission.id,
    missionName: sim.mission.name,
    score: sim.score,
    bestScore,
    coinsEarned: sim.coinsEarned,
    kills: sim.kills,
    villagersRescued: sim.villagers.filter((v) => v.rescued).length,
    totalVillagers: sim.villagers.length,
    clearTimeSec: Math.max(1, Math.round(sim.elapsedSec)),
    progressPercent: victory ? 100 : progressPercent,
    bossHpPercent: victory ? 0 : bossHpPercent,
    damageTaken: sim.damageTaken,
    weaponUsed: sim.hero.weaponId,
  };
}

export function stepWorldSim(sim: WorldSim, rawDt: number, input: InputState): void {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  sim.events.length = 0;

  // Visual timers tick in real dt even during hitstop
  sim.trauma = Math.max(0, sim.trauma - dt * 1.9);
  sim.hero.displayHp += (sim.hero.hp - sim.hero.displayHp) * Math.min(1, dt * 6);
  for (const e of sim.enemies) {
    if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
  }
  updateParticles(sim, dt);

  if (sim.finished) return;

  if (sim.hitstopTimer > 0) {
    sim.hitstopTimer = Math.max(0, sim.hitstopTimer - dt);
    return;
  }

  sim.elapsedSec += dt;
  const hero = sim.hero;

  // Handle victory celebration beat
  if (sim.bossDefeated) {
    sim.victoryTimer -= dt;
    hero.vx *= 0.85;
    hero.anim = 'victory';
    if (sim.victoryTimer <= 0 && !sim.finished) {
      sim.finished = true;
      sim.runSummary = buildRunSummary(sim, true);
    }
    return;
  }

  // Handle hero death beat
  if (hero.dead) {
    hero.deathTimer -= dt;
    hero.vx *= 0.9;
    hero.vy += GRAVITY * dt;
    hero.y = Math.min(sim.mission.groundY - hero.h, hero.y + hero.vy * dt);
    if (hero.deathTimer <= 0 && !sim.finished) {
      sim.finished = true;
      sim.runSummary = buildRunSummary(sim, false);
    }
    return;
  }

  // Weapon switching & reload
  if (input.prevWeaponJustPressed) switchWeapon(sim, -1);
  if (input.nextWeaponJustPressed) switchWeapon(sim, 1);
  if (input.selectWeaponSlot !== null) selectWeaponBySlot(sim, input.selectWeaponSlot);
  if (input.reloadJustPressed) startReload(sim);

  // Timers
  if (hero.invulnTimer > 0) hero.invulnTimer = Math.max(0, hero.invulnTimer - dt);
  if (hero.hurtTimer > 0) hero.hurtTimer = Math.max(0, hero.hurtTimer - dt);
  if (hero.landTimer > 0) hero.landTimer = Math.max(0, hero.landTimer - dt);
  if (hero.shootAnimTimer > 0) hero.shootAnimTimer = Math.max(0, hero.shootAnimTimer - dt);
  if (hero.grenadeAnimTimer > 0) hero.grenadeAnimTimer = Math.max(0, hero.grenadeAnimTimer - dt);
  if (hero.fireCooldown > 0) hero.fireCooldown = Math.max(0, hero.fireCooldown - dt);
  if (hero.grenadeCooldown > 0) hero.grenadeCooldown = Math.max(0, hero.grenadeCooldown - dt);

  if (hero.reloading) {
    hero.reloadTimer -= dt;
    if (hero.reloadTimer <= 0) {
      hero.reloading = false;
      const stats = getEffectiveWeaponStats(
        hero.weaponId,
        sim.progress.weaponLevels[hero.weaponId] || 1,
        sim.config.weaponDamageScale
      );
      hero.ammo[hero.weaponId] = stats.magSize;
    }
  }

  // Squash-and-stretch recovery
  hero.scaleX += (1 - hero.scaleX) * Math.min(1, dt * 14);
  hero.scaleY += (1 - hero.scaleY) * Math.min(1, dt * 14);

  // Horizontal movement & crouch
  const moveAxis =
    Math.abs(input.joyX) > 0.15
      ? input.joyX
      : (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const wantsCrouch = (input.down || input.joyY > 0.55) && hero.grounded;
  const prevCrouch = hero.crouching;
  hero.crouching = wantsCrouch;
  const targetH = hero.crouching ? 44 : 62;
  if (hero.h !== targetH) {
    hero.y += hero.h - targetH;
    hero.h = targetH;
  }
  if (!prevCrouch && hero.crouching) {
    hero.scaleX = 1.14;
    hero.scaleY = 0.86;
  }

  if (moveAxis > 0.1) hero.facing = 1;
  else if (moveAxis < -0.1) hero.facing = -1;

  const speedScale = input.walkHeld && !hero.crouching ? 0.55 : 1;
  const maxSpeed = (hero.crouching ? HERO_CROUCH_SPEED : HERO_SPEED) * speedScale;
  if (hero.hurtTimer <= 0.05) {
    hero.vx = moveAxis * maxSpeed;
  }
  const prevWalkDist = hero.walkCycleDist;
  hero.walkCycleDist += Math.abs(hero.vx * dt);

  // Subtle footstep dust puffs on sprint strides
  if (
    hero.grounded &&
    !hero.crouching &&
    Math.abs(hero.vx) > HERO_SPEED * 0.72 &&
    Math.floor(prevWalkDist / 52) !== Math.floor(hero.walkCycleDist / 52)
  ) {
    spawnParticle(sim, {
      x: hero.x + hero.w / 2 - hero.facing * 8,
      y: hero.y + hero.h - 2,
      vx: -hero.facing * 45,
      vy: -22,
      size: 4.5,
      color: '#a8a29e',
      maxLife: 0.24,
      kind: 'smoke',
    });
  }

  // Coyote time & jump buffer
  if (hero.grounded) {
    hero.coyoteTimer = COYOTE_TIME;
  } else {
    hero.coyoteTimer = Math.max(0, hero.coyoteTimer - dt);
  }
  if (input.jumpJustPressed) {
    hero.jumpBufferTimer = JUMP_BUFFER_TIME;
  } else {
    hero.jumpBufferTimer = Math.max(0, hero.jumpBufferTimer - dt);
  }

  if (hero.jumpBufferTimer > 0 && hero.coyoteTimer > 0) {
    hero.vy = HERO_JUMP_VELOCITY;
    hero.grounded = false;
    hero.coyoteTimer = 0;
    hero.jumpBufferTimer = 0;
    hero.crouching = false;
    hero.scaleX = 0.85;
    hero.scaleY = 1.18;
    sim.events.push({ type: 'jump' });
    for (let i = 0; i < 5; i++) {
      spawnParticle(sim, {
        x: hero.x + hero.w / 2 + (i - 2) * 6,
        y: hero.y + hero.h,
        vx: (i - 2) * 38,
        vy: -25 - (i % 2) * 20,
        size: 4,
        color: '#a8a29e',
        maxLife: 0.25,
        kind: 'smoke',
      });
    }
  }

  // Variable jump height cut on early release
  if (!input.jumpHeld && hero.vy < -220) {
    hero.vy *= Math.pow(0.45, dt * 18);
  }

  // Gravity & platform collision
  const prevBottom = hero.y + hero.h;
  hero.vy = Math.min(920, hero.vy + GRAVITY * dt);
  const minX = sim.bossEngaged ? sim.mission.bossArenaX - 60 : 20;
  const maxX = sim.mission.worldWidth - hero.w - 20;
  hero.x = Math.max(minX, Math.min(maxX, hero.x + hero.vx * dt));
  hero.y += hero.vy * dt;

  let landed = false;
  const newBottom = hero.y + hero.h;
  if (hero.vy >= 0) {
    for (const plat of sim.mission.platforms) {
      const withinX = hero.x + hero.w - 6 > plat.x && hero.x + 6 < plat.x + plat.w;
      if (withinX && prevBottom <= plat.y + 8 && newBottom >= plat.y) {
        if (!hero.grounded && hero.vy > 180) {
          hero.scaleX = 1.2;
          hero.scaleY = 0.8;
          hero.landTimer = 0.1;
          sim.events.push({ type: 'land' });
          for (let i = 0; i < 4; i++) {
            spawnParticle(sim, {
              x: hero.x + hero.w / 2 + (i - 1.5) * 8,
              y: plat.y - 2,
              vx: (i - 1.5) * 48,
              vy: -24,
              size: 4.5,
              color: '#a8a29e',
              maxLife: 0.22,
              kind: 'smoke',
            });
          }
        }
        hero.y = plat.y - hero.h;
        hero.vy = 0;
        landed = true;
        break;
      }
    }
  }
  hero.grounded = landed;

  // Shooting & grenades
  const isSemiAuto = hero.weaponId === 'pistol' || hero.weaponId === 'shotgun' || hero.weaponId === 'rocket';
  if ((isSemiAuto ? input.shootJustPressed || input.shootHeld : input.shootHeld) && !hero.reloading) {
    fireHeroWeapon(sim);
  }
  if (input.grenadeJustPressed) {
    throwHeroGrenade(sim);
  }

  // Hero animation state machine (supports walk, run, run+shoot, jump, fall, crouch, reload, grenade, hurt, death)
  const absVx = Math.abs(hero.vx);
  if (hero.hurtTimer > 0) hero.anim = 'hurt';
  else if (hero.grenadeAnimTimer > 0) hero.anim = 'grenade';
  else if (!hero.grounded) hero.anim = hero.vy < 0 ? 'jump' : 'fall';
  else if (hero.landTimer > 0) hero.anim = 'land';
  else if (hero.crouching) hero.anim = hero.shootAnimTimer > 0 ? 'crouch_shoot' : 'crouch';
  else if (absVx > HERO_SPEED * 0.72) hero.anim = 'run';
  else if (absVx > 15) hero.anim = 'walk';
  else if (hero.reloading) hero.anim = 'reload';
  else if (hero.shootAnimTimer > 0) hero.anim = 'shoot';
  else hero.anim = 'idle';

  // Checkpoint & boss arena trigger
  if (!hero.checkpointReached && hero.x >= sim.mission.checkpointX) {
    hero.checkpointReached = true;
    hero.checkpointX = sim.mission.checkpointX;
    sim.score += 200;
    spawnParticle(sim, {
      x: hero.x + hero.w / 2,
      y: hero.y - 16,
      vy: -35,
      color: '#eab308',
      maxLife: 1.1,
      kind: 'text',
      text: 'CHECKPOINT',
    });
  }
  if (!sim.bossEngaged && hero.x >= sim.mission.bossArenaX) {
    sim.bossEngaged = true;
    sim.events.push({ type: 'telegraph' });
  }

  // Hazards
  for (const h of sim.mission.hazards) {
    if (
      hero.x + hero.w - 6 > h.x &&
      hero.x + 6 < h.x + h.w &&
      hero.y + hero.h > h.y &&
      hero.y < h.y + h.h
    ) {
      damageHero(sim, h.damage, hero.facing === 1 ? -1 : 1);
    }
  }

  // Villager proximity rescue
  for (const v of sim.villagers) {
    if (v.rescued) {
      if (v.cheerTimer > 0) v.cheerTimer = Math.max(0, v.cheerTimer - dt);
      continue;
    }
    const dist = Math.hypot(hero.x + hero.w / 2 - (v.x + 18), hero.y + hero.h / 2 - (v.y + 27));
    if (dist < 62) {
      rescueVillager(sim, v);
    }
  }

  // Pickups
  for (const p of sim.pickups) {
    if (!p.active) continue;
    p.lifeTimer -= dt;
    if (p.lifeTimer <= 0) {
      p.active = false;
      continue;
    }
    p.vy = Math.min(720, p.vy + GRAVITY * 0.8 * dt);
    p.y += p.vy * dt;
    for (const plat of sim.mission.platforms) {
      if (p.x > plat.x && p.x < plat.x + plat.w && p.y + 12 >= plat.y && p.y - 12 <= plat.y) {
        p.y = plat.y - 12;
        p.vy = 0;
        break;
      }
    }
    if (Math.hypot(hero.x + hero.w / 2 - p.x, hero.y + hero.h / 2 - p.y) < 42) {
      p.active = false;
      sim.events.push({ type: 'pickup', kind: p.kind });
      if (p.kind === 'medkit') {
        hero.hp = Math.min(hero.maxHp, hero.hp + p.value);
        spawnParticle(sim, { x: p.x, y: p.y - 8, vy: -45, color: '#22c55e', maxLife: 0.8, kind: 'text', text: `+${p.value} HP` });
      } else if (p.kind === 'ammo') {
        const stats = getEffectiveWeaponStats(hero.weaponId, sim.progress.weaponLevels[hero.weaponId] || 1, sim.config.weaponDamageScale);
        hero.ammo[hero.weaponId] = stats.magSize;
        hero.reloading = false;
        spawnParticle(sim, { x: p.x, y: p.y - 8, vy: -45, color: '#fbbf24', maxLife: 0.8, kind: 'text', text: 'MAX AMMO' });
      } else if (p.kind === 'grenade') {
        hero.grenades += p.value;
        spawnParticle(sim, { x: p.x, y: p.y - 8, vy: -45, color: '#f97316', maxLife: 0.8, kind: 'text', text: `+${p.value} GRENADE` });
      } else {
        sim.coinsEarned += p.value;
        sim.score += p.value * 5;
        spawnParticle(sim, { x: p.x, y: p.y - 8, vy: -45, color: '#facc15', maxLife: 0.8, kind: 'text', text: `+${p.value} COINS` });
      }
    }
  }

  // Update enemies with distinct AI policies + attack token pool
  updateEnemies(sim, dt);

  // Update projectiles & grenades
  updateProjectiles(sim, dt);
  updateGrenades(sim, dt);

  // Smooth camera tracking
  const targetCamX = sim.bossEngaged
    ? Math.min(sim.mission.worldWidth - 960, Math.max(sim.mission.bossArenaX - 60, hero.x - 320))
    : Math.max(0, Math.min(sim.mission.worldWidth - 960, hero.x - 310));
  sim.cameraX += (targetCamX - sim.cameraX) * Math.min(1, dt * 7);
}

function updateEnemies(sim: WorldSim, dt: number): void {
  const hero = sim.hero;
  const heroCx = hero.x + hero.w / 2;
  const heroCy = hero.y + hero.h / 2;

  let activeAttackers = sim.enemies.filter(
    (e) => e.active && !e.isBoss && (e.aiState === 'windup' || e.aiState === 'attack')
  ).length;

  for (const e of sim.enemies) {
    if (!e.active) continue;

    if (e.aiState === 'ko') {
      e.koTimer -= dt;
      e.x += e.vx * dt;
      e.vy += GRAVITY * 0.7 * dt;
      e.y = Math.min(sim.mission.groundY - e.h, e.y + e.vy * dt);
      if (e.koTimer <= 0) e.active = false;
      continue;
    }

    const ex = e.x + e.w / 2;
    const ey = e.y + e.h / 2;
    const dx = heroCx - ex;
    const dy = heroCy - ey;
    const dist = Math.hypot(dx, dy);

    // Activate boss only when boss arena engaged or within sight
    if (e.isBoss && !sim.bossEngaged && dist > 620) continue;

    if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);

    // Distinct AI Policy 1: Flying Drone & Gunship (Orbiter / Aerial Strafe)
    if (e.type === 'drone' || e.type === 'boss_gunship') {
      e.facing = dx >= 0 ? 1 : -1;
      const desiredX = heroCx + (ex > heroCx ? 220 : -220);
      const clampedX = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, desiredX));
      const moveDir = Math.sign(clampedX - e.x);
      e.x += moveDir * e.speed * (e.phase === 2 ? 1.25 : 1) * dt;
      e.y = e.baseY + Math.sin(sim.elapsedSec * 2.8 + e.x * 0.02) * 26;
      e.walkCycle += dt * 6;

      if (e.aiState === 'windup') {
        e.aiTimer -= dt;
        e.telegraphTargetX = heroCx;
        e.telegraphTargetY = heroCy;
        if (e.aiTimer <= 0) {
          e.aiState = 'attack';
          const burst = e.isBoss ? (e.phase === 2 ? 3 : 2) : 1;
          const ang = Math.atan2(heroCy - ey, heroCx - ex);
          for (let i = 0; i < burst; i++) {
            const spread = (i - (burst - 1) / 2) * 0.16;
            spawnProjectile(sim, {
              fromPlayer: false,
              x: ex,
              y: ey + 10,
              vx: Math.cos(ang + spread) * 430,
              vy: Math.sin(ang + spread) * 430,
              damage: e.damage,
              radius: e.isBoss ? 7 : 5,
              maxRange: 720,
              splashRadius: e.isBoss ? 48 : 0,
              color: '#f43f5e',
              isRocket: e.isBoss,
            });
          }
          e.attackCooldown = e.isBoss ? (e.phase === 2 ? 1.15 : 1.6) : 1.85;
          e.aiState = 'patrol';
        }
      } else if (dist < 560 && e.attackCooldown <= 0 && (e.isBoss || activeAttackers < MAX_CONCURRENT_ATTACKERS)) {
        e.aiState = 'windup';
        e.aiTimer = e.isBoss ? 0.45 : 0.35;
        e.telegraphTargetX = heroCx;
        e.telegraphTargetY = heroCy;
        if (!e.isBoss) activeAttackers++;
        sim.events.push({ type: 'telegraph' });
      }
      continue;
    }

    // Distinct AI Policy 2: Fast Scout (Aggressive Chaser / Melee Rusher)
    if (e.type === 'scout') {
      if (dist < 460) {
        e.facing = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) > 34) {
          e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + e.facing * e.speed * dt));
          e.walkCycle += e.speed * dt * 0.06;
        } else if (e.attackCooldown <= 0) {
          if (Math.abs(dy) < 52) {
            damageHero(sim, e.damage, e.facing);
          }
          e.attackCooldown = 1.1;
        }
      } else {
        patrolHorizontal(e, dt);
      }
      continue;
    }

    // Distinct AI Policy 3: Ground Bosses (Multi-phase Heavy Artillery & Charge)
    if (e.isBoss) {
      e.facing = dx >= 0 ? 1 : -1;
      const desiredRange = e.type === 'boss_temple' ? 230 : 320;
      if (e.aiState === 'windup') {
        e.aiTimer -= dt;
        e.telegraphTargetX = heroCx;
        e.telegraphTargetY = heroCy;
        if (e.aiTimer <= 0) {
          const shots = e.phase === 2 ? 3 : 2;
          const baseAng = Math.atan2(heroCy - (e.y + 34), heroCx - ex);
          for (let i = 0; i < shots; i++) {
            const offset = (i - (shots - 1) / 2) * 0.14;
            spawnProjectile(sim, {
              fromPlayer: false,
              x: ex + e.facing * (e.w * 0.45),
              y: e.y + 34,
              vx: Math.cos(baseAng + offset) * (e.phase === 2 ? 500 : 420),
              vy: Math.sin(baseAng + offset) * (e.phase === 2 ? 500 : 420),
              damage: e.damage,
              radius: 8,
              maxRange: 820,
              splashRadius: 56,
              color: '#fb7185',
              isRocket: true,
            });
          }
          if (e.phase === 2) {
            spawnGrenade(sim, false, ex, e.y + 18, e.facing * 260, -420, Math.round(e.damage * 0.9));
          }
          e.attackCooldown = e.phase === 2 ? 1.25 : 1.75;
          e.aiState = 'chase';
        }
      } else {
        if (Math.abs(dx) > desiredRange) {
          e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + e.facing * e.speed * (e.phase === 2 ? 1.25 : 1) * dt));
          e.walkCycle += e.speed * dt * 0.04;
        }
        if (dist < 680 && e.attackCooldown <= 0) {
          e.aiState = 'windup';
          e.aiTimer = e.phase === 2 ? 0.45 : 0.62;
          e.telegraphTargetX = heroCx;
          e.telegraphTargetY = heroCy;
          sim.events.push({ type: 'telegraph' });
        }
      }
      continue;
    }

    // Distinct AI Policy 4: Ranged Soldier, Armored Shielded & Heavy Gunner (Kiter / Suppressor with Telegraph)
    if (e.aiState === 'windup') {
      e.aiTimer -= dt;
      e.facing = dx >= 0 ? 1 : -1;
      if (e.aiTimer <= 0) {
        const burstCount = e.type === 'heavy' ? 2 : 1;
        for (let i = 0; i < burstCount; i++) {
          spawnProjectile(sim, {
            fromPlayer: false,
            x: ex + e.facing * 20,
            y: e.y + 24 + i * 5,
            vx: e.facing * (e.type === 'heavy' ? 420 : 380),
            vy: (i - (burstCount - 1) / 2) * 35,
            damage: e.damage,
            radius: e.type === 'heavy' ? 6 : 4.5,
            maxRange: 560,
            splashRadius: 0,
            color: '#fb7185',
            isRocket: false,
          });
        }
        e.attackCooldown = e.type === 'heavy' ? 1.75 : 1.45;
        e.aiState = 'patrol';
      }
    } else if (dist < 480) {
      e.facing = dx >= 0 ? 1 : -1;
      const preferredDist = e.type === 'armored' ? 140 : 250;
      if (Math.abs(dx) > preferredDist + 35) {
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + e.facing * e.speed * dt));
        e.walkCycle += e.speed * dt * 0.05;
      } else if (e.type === 'soldier' && Math.abs(dx) < 130) {
        // Kiter backs away slightly
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x - e.facing * e.speed * 0.7 * dt));
        e.walkCycle += e.speed * dt * 0.04;
      }
      if (e.attackCooldown <= 0 && Math.abs(dy) < 110 && activeAttackers < MAX_CONCURRENT_ATTACKERS) {
        e.aiState = 'windup';
        e.aiTimer = e.type === 'heavy' ? 0.45 : 0.32;
        activeAttackers++;
        if (e.type === 'heavy') sim.events.push({ type: 'telegraph' });
      }
    } else {
      patrolHorizontal(e, dt);
    }
  }
}

function patrolHorizontal(e: EnemyEntity, dt: number): void {
  e.x += e.facing * e.speed * 0.55 * dt;
  e.walkCycle += e.speed * 0.55 * dt * 0.05;
  if (e.x <= e.patrolMinX) {
    e.x = e.patrolMinX;
    e.facing = 1;
  } else if (e.x >= e.patrolMaxX) {
    e.x = e.patrolMaxX;
    e.facing = -1;
  }
}

function updateProjectiles(sim: WorldSim, dt: number): void {
  const hero = sim.hero;
  for (const p of sim.projectiles) {
    if (!p.active) continue;
    const stepX = p.vx * dt;
    const stepY = p.vy * dt;
    p.x += stepX;
    p.y += stepY;
    p.distanceTraveled += Math.hypot(stepX, stepY);

    if (p.isRocket) {
      spawnParticle(sim, {
        x: p.x,
        y: p.y,
        vx: -p.vx * 0.08,
        vy: -15,
        size: 5,
        color: '#94a3b8',
        maxLife: 0.2,
        kind: 'smoke',
      });
    }

    if (
      p.distanceTraveled >= p.maxRange ||
      p.x < 0 ||
      p.x > sim.mission.worldWidth ||
      p.y > sim.mission.groundY
    ) {
      if (p.splashRadius > 0) {
        spawnExplosion(sim, p.x, Math.min(p.y, sim.mission.groundY), p.splashRadius, p.damage, p.fromPlayer);
      }
      p.active = false;
      continue;
    }

    if (p.fromPlayer) {
      let hit = false;
      for (const e of sim.enemies) {
        if (!e.active || e.aiState === 'ko') continue;
        if (p.x + p.radius > e.x && p.x - p.radius < e.x + e.w && p.y + p.radius > e.y && p.y - p.radius < e.y + e.h) {
          if (p.splashRadius > 0) {
            spawnExplosion(sim, p.x, p.y, p.splashRadius, p.damage, true);
          } else {
            damageEnemy(sim, e, p.damage, false, p.vx >= 0 ? 1 : -1);
          }
          p.active = false;
          hit = true;
          break;
        }
      }
      if (hit) continue;

      for (const c of sim.crates) {
        if (c.broken) continue;
        if (p.x > c.x && p.x < c.x + c.w && p.y > c.y && p.y < c.y + c.h) {
          damageCrate(sim, c, p.damage);
          p.active = false;
          hit = true;
          break;
        }
      }
      if (hit) continue;

      for (const v of sim.villagers) {
        if (v.rescued) continue;
        if (p.x > v.x - 6 && p.x < v.x + 42 && p.y > v.y && p.y < v.y + 54) {
          v.cageHp -= p.damage;
          p.active = false;
          if (v.cageHp <= 0) rescueVillager(sim, v);
          break;
        }
      }
    } else {
      if (
        !hero.dead &&
        p.x + p.radius > hero.x + 4 &&
        p.x - p.radius < hero.x + hero.w - 4 &&
        p.y + p.radius > hero.y + 4 &&
        p.y - p.radius < hero.y + hero.h
      ) {
        if (p.splashRadius > 0) {
          spawnExplosion(sim, p.x, p.y, p.splashRadius, p.damage, false);
        } else {
          damageHero(sim, p.damage, p.vx >= 0 ? 1 : -1);
        }
        p.active = false;
      }
    }
  }
}

function updateGrenades(sim: WorldSim, dt: number): void {
  for (const g of sim.grenades) {
    if (!g.active) continue;
    g.fuseTimer -= dt;
    g.vy += GRAVITY * 0.88 * dt;
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    g.rotation += g.vx * dt * 0.03;

    // Bounce off ground & platforms
    for (const plat of sim.mission.platforms) {
      if (g.x > plat.x && g.x < plat.x + plat.w && g.y + 7 >= plat.y && g.y - 7 <= plat.y + 14 && g.vy > 0) {
        g.y = plat.y - 7;
        g.vy = -g.vy * 0.45;
        g.vx *= 0.72;
        break;
      }
    }

    // Direct contact detonation against enemies if player grenade
    if (g.fromPlayer) {
      for (const e of sim.enemies) {
        if (!e.active || e.aiState === 'ko') continue;
        if (g.x > e.x && g.x < e.x + e.w && g.y > e.y && g.y < e.y + e.h) {
          g.fuseTimer = 0;
          break;
        }
      }
    }

    if (g.fuseTimer <= 0) {
      g.active = false;
      spawnExplosion(sim, g.x, g.y, g.splashRadius, g.damage, g.fromPlayer);
    }
  }
}

function updateParticles(sim: WorldSim, dt: number): void {
  for (const p of sim.particles) {
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.alpha = Math.max(0, p.life / p.maxLife);
  }
}

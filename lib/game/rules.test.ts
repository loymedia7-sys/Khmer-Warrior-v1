import test from 'node:test';
import assert from 'node:assert/strict';
import { getMissionById } from './levels';
import {
  createWorldSim,
  damageEnemy,
  damageHero,
  DEFAULT_GAME_CONFIG,
  fireHeroWeapon,
  stepWorldSim,
  switchWeapon,
  throwHeroGrenade,
} from './rules';
import { InputState, PlayerProgressData } from './types';

function emptyInput(): InputState {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    jumpHeld: false,
    jumpJustPressed: false,
    shootHeld: false,
    shootJustPressed: false,
    grenadeJustPressed: false,
    reloadJustPressed: false,
    prevWeaponJustPressed: false,
    nextWeaponJustPressed: false,
    selectWeaponSlot: null,
    joyX: 0,
    joyY: 0,
  };
}

function defaultProgress(): PlayerProgressData {
  return {
    displayName: 'Khmer Ranger',
    coins: 200,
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
}

test('hero survives opening seconds without input on clear spawn path', () => {
  const sim = createWorldSim(getMissionById(1), defaultProgress(), DEFAULT_GAME_CONFIG);
  const startHp = sim.hero.hp;
  for (let i = 0; i < 180; i++) {
    stepWorldSim(sim, 1 / 60, emptyInput());
  }
  assert.equal(sim.hero.hp, startHp);
  assert.equal(sim.hero.dead, false);
  assert.equal(sim.hero.facing, 1);
});

test('hero movement, jump physics, crouch, and landing work deterministically', () => {
  const sim = createWorldSim(getMissionById(1), defaultProgress(), DEFAULT_GAME_CONFIG);
  const startX = sim.hero.x;

  // Move right
  for (let i = 0; i < 30; i++) {
    stepWorldSim(sim, 1 / 60, { ...emptyInput(), right: true });
  }
  assert.ok(sim.hero.x > startX + 100, 'Hero should advance right');
  assert.equal(sim.hero.anim, 'run');

  // Jump
  stepWorldSim(sim, 1 / 60, { ...emptyInput(), jumpHeld: true, jumpJustPressed: true });
  assert.equal(sim.hero.grounded, false);
  assert.ok(sim.hero.vy < 0, 'Hero should gain upward jump velocity');

  // Settle back to ground
  for (let i = 0; i < 80; i++) {
    stepWorldSim(sim, 1 / 60, emptyInput());
  }
  assert.equal(sim.hero.grounded, true);

  // Crouch reduces hitbox height cleanly
  const standingH = sim.hero.h;
  stepWorldSim(sim, 1 / 60, { ...emptyInput(), down: true });
  assert.equal(sim.hero.crouching, true);
  assert.ok(sim.hero.h < standingH);
});

test('weapons fire projectiles, consume ammo, reload, and switch cleanly', () => {
  const sim = createWorldSim(getMissionById(1), defaultProgress(), DEFAULT_GAME_CONFIG);
  assert.equal(sim.hero.weaponId, 'rifle');
  const startAmmo = sim.hero.ammo.rifle;

  const fired = fireHeroWeapon(sim);
  assert.equal(fired, true);
  assert.equal(sim.hero.ammo.rifle, startAmmo - 1);
  assert.ok(sim.projectiles.some((p) => p.active && p.fromPlayer));

  // Switch weapon to shotgun
  switchWeapon(sim, 1);
  assert.equal(sim.hero.weaponId, 'shotgun');

  // Shotgun fires 5 pellets
  sim.hero.fireCooldown = 0;
  for (const p of sim.projectiles) p.active = false;
  fireHeroWeapon(sim);
  const activePellets = sim.projectiles.filter((p) => p.active && p.fromPlayer).length;
  assert.equal(activePellets, 5);
});

test('grenade throw arcs and explodes damaging nearby enemies', () => {
  const sim = createWorldSim(getMissionById(1), defaultProgress(), DEFAULT_GAME_CONFIG);
  const target = sim.enemies[0];
  target.x = sim.hero.x + 220;
  target.patrolMinX = target.x - 15;
  target.patrolMaxX = target.x + 15;
  target.y = sim.mission.groundY - target.h;
  const startHp = target.hp;
  const startGrenades = sim.hero.grenades;

  assert.equal(throwHeroGrenade(sim), true);
  assert.equal(sim.hero.grenades, startGrenades - 1);

  for (let i = 0; i < 90; i++) {
    stepWorldSim(sim, 1 / 60, emptyInput());
  }
  assert.ok(target.hp < startHp, 'Enemy should take splash damage from grenade');
});

test('villager proximity rescue awards score and updates rescued count', () => {
  const sim = createWorldSim(getMissionById(1), defaultProgress(), DEFAULT_GAME_CONFIG);
  const villager = sim.villagers[0];
  sim.hero.x = villager.x - 10;
  sim.hero.y = villager.y;
  stepWorldSim(sim, 1 / 60, emptyInput());
  assert.equal(villager.rescued, true);
  assert.ok(sim.score >= 350);
});

test('boss transitions to phase 2 and defeating boss triggers victory summary', () => {
  const sim = createWorldSim(getMissionById(1), defaultProgress(), DEFAULT_GAME_CONFIG);
  const boss = sim.enemies.find((e) => e.isBoss);
  assert.ok(boss, 'Mission 1 must contain a boss');

  damageEnemy(sim, boss, Math.ceil(boss.maxHp * 0.6), true, 1);
  assert.equal(boss.phase, 2, 'Boss must enter Phase 2 below 50% HP');

  damageEnemy(sim, boss, boss.hp + 50, true, 1);
  assert.equal(sim.bossDefeated, true);

  for (let i = 0; i < 120; i++) {
    stepWorldSim(sim, 1 / 60, emptyInput());
  }
  assert.equal(sim.finished, true);
  assert.equal(sim.runSummary?.victory, true);
});

test('hero defeat is reachable and emits defeat summary', () => {
  const sim = createWorldSim(getMissionById(1), defaultProgress(), DEFAULT_GAME_CONFIG);
  damageHero(sim, sim.hero.maxHp + 50, -1);
  assert.equal(sim.hero.dead, true);
  assert.equal(sim.hero.hp, 0);

  for (let i = 0; i < 60; i++) {
    stepWorldSim(sim, 1 / 60, emptyInput());
  }
  assert.equal(sim.finished, true);
  assert.equal(sim.runSummary?.victory, false);
});

test('hero animation state transitions cleanly through walk, run, shoot, jump, crouch, reload, and grenade', () => {
  const sim = createWorldSim(getMissionById(1), defaultProgress(), DEFAULT_GAME_CONFIG);

  // Idle
  stepWorldSim(sim, 1 / 60, emptyInput());
  assert.equal(sim.hero.anim, 'idle');

  // Walk (Shift + Right)
  stepWorldSim(sim, 1 / 60, { ...emptyInput(), right: true, walkHeld: true });
  assert.equal(sim.hero.anim, 'walk');

  // Run (Full Right)
  stepWorldSim(sim, 1 / 60, { ...emptyInput(), right: true });
  assert.equal(sim.hero.anim, 'run');

  // Shoot while standing
  stepWorldSim(sim, 1 / 60, { ...emptyInput(), shootHeld: true, shootJustPressed: true });
  assert.equal(sim.hero.anim, 'shoot');

  // Reload while standing
  stepWorldSim(sim, 1 / 60, { ...emptyInput(), reloadJustPressed: true });
  assert.equal(sim.hero.anim, 'reload');

  // Crouch & Crouch-Shoot (after reload & shoot muzzle timer finish)
  sim.hero.reloading = false;
  sim.hero.fireCooldown = 0;
  sim.hero.shootAnimTimer = 0;
  stepWorldSim(sim, 1 / 60, { ...emptyInput(), down: true });
  assert.equal(sim.hero.anim, 'crouch');
  stepWorldSim(sim, 1 / 60, { ...emptyInput(), down: true, shootHeld: true, shootJustPressed: true });
  assert.equal(sim.hero.anim, 'crouch_shoot');

  // Grenade throw
  stepWorldSim(sim, 1 / 60, { ...emptyInput(), grenadeJustPressed: true });
  assert.equal(sim.hero.anim, 'grenade');

  // Jump
  sim.hero.grenadeAnimTimer = 0;
  stepWorldSim(sim, 1 / 60, { ...emptyInput(), jumpHeld: true, jumpJustPressed: true });
  assert.equal(sim.hero.anim, 'jump');
});

test('explosions, drone KOs, and boss defeats emit animated boom particles', () => {
  const sim = createWorldSim(getMissionById(1), defaultProgress(), DEFAULT_GAME_CONFIG);
  const drone = sim.enemies.find((e) => e.type === 'drone');
  assert.ok(drone, 'Mission 1 should contain a recon drone');

  damageEnemy(sim, drone, drone.hp + 10, false, 1);
  assert.ok(
    sim.particles.some((p) => p.active && p.kind === 'boom'),
    'Destroying a recon drone should emit a boom explosion particle'
  );

  for (const p of sim.particles) p.active = false;
  const boss = sim.enemies.find((e) => e.isBoss);
  assert.ok(boss, 'Mission 1 should contain a boss');
  damageEnemy(sim, boss, boss.hp + 50, true, 1);
  const bossBoomCount = sim.particles.filter((p) => p.active && p.kind === 'boom').length;
  assert.ok(bossBoomCount >= 3, 'Defeating a boss should emit multiple boom explosions');
});


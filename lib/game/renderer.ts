import { OUTFITS } from './outfits';
import { WorldSim } from './rules';
import {
  getGameSprite,
  getStageBackground,
  getTintedSprite,
  getWeaponTrimmedHeroCanvas,
  SpriteKey,
  StageBgKey,
} from './sprites';
import {
  CrateEntity,
  EnemyEntity,
  EnvironmentTheme,
  HairId,
  HeroAnimState,
  HeroState,
  OutfitId,
  PickupEntity,
  PlatformDef,
  VillagerEntity,
  WeaponId,
  WeaponSkinId,
} from './types';
import { WEAPON_SKINS, WEAPONS } from './weapons';

export const VIEWPORT_W = 960;
export const VIEWPORT_H = 540;

interface ThemePalette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunColor: string;
  farHill: string;
  midHill: string;
  groundTop: string;
  groundBody: string;
  foliage: string;
  accent: string;
}

const PALETTES: Record<EnvironmentTheme, ThemePalette> = {
  jungle: {
    skyTop: '#0d2622',
    skyMid: '#1f4e3d',
    skyBottom: '#d99a4e',
    sunColor: '#fde68a',
    farHill: '#133129',
    midHill: '#1a4232',
    groundTop: '#3e6b2c',
    groundBody: '#2d2318',
    foliage: '#215435',
    accent: '#eab308',
  },
  village: {
    skyTop: '#1f1b38',
    skyMid: '#7c3a32',
    skyBottom: '#f2a452',
    sunColor: '#fed7aa',
    farHill: '#2f2238',
    midHill: '#422c2c',
    groundTop: '#6b532f',
    groundBody: '#332418',
    foliage: '#2d4728',
    accent: '#f59e0b',
  },
  temple: {
    skyTop: '#121c1d',
    skyMid: '#243c39',
    skyBottom: '#9e8451',
    sunColor: '#fef08a',
    farHill: '#1a2725',
    midHill: '#2b3831',
    groundTop: '#75684d',
    groundBody: '#393226',
    foliage: '#284d32',
    accent: '#fbbf24',
  },
  mountain: {
    skyTop: '#0f172a',
    skyMid: '#26384f',
    skyBottom: '#64748b',
    sunColor: '#e2e8f0',
    farHill: '#172233',
    midHill: '#243140',
    groundTop: '#475569',
    groundBody: '#1e293b',
    foliage: '#283d36',
    accent: '#38bdf8',
  },
  citadel: {
    skyTop: '#160c14',
    skyMid: '#3a1a22',
    skyBottom: '#9a3412',
    sunColor: '#fca5a5',
    farHill: '#1f1018',
    midHill: '#2f1920',
    groundTop: '#524444',
    groundBody: '#241b1c',
    foliage: '#2b2429',
    accent: '#ef4444',
  },
};

const backdropCache: Partial<Record<EnvironmentTheme, HTMLCanvasElement>> = {};
const stageTileCache: Partial<Record<StageBgKey, HTMLCanvasElement>> = {};

interface StageBgConfig {
  key: StageBgKey;
  cropBottomRatio: number;
  tintColor: string;
  contrastScrim: string;
  groundStyle: 'angkor' | 'sunset';
}

const THEME_STAGE_BG: Record<EnvironmentTheme, StageBgConfig> = {
  jungle: {
    key: 'angkorJungle',
    cropBottomRatio: 0.785,
    tintColor: 'rgba(12, 26, 18, 0.08)',
    contrastScrim: 'rgba(8, 18, 12, 0.2)',
    groundStyle: 'angkor',
  },
  village: {
    key: 'sunsetStage',
    cropBottomRatio: 0.84,
    tintColor: 'rgba(20, 10, 28, 0.06)',
    contrastScrim: 'rgba(14, 10, 22, 0.18)',
    groundStyle: 'sunset',
  },
  temple: {
    key: 'angkorJungle',
    cropBottomRatio: 0.785,
    tintColor: 'rgba(180, 125, 35, 0.16)',
    contrastScrim: 'rgba(14, 18, 12, 0.24)',
    groundStyle: 'angkor',
  },
  mountain: {
    key: 'sunsetStage',
    cropBottomRatio: 0.84,
    tintColor: 'rgba(15, 45, 90, 0.34)',
    contrastScrim: 'rgba(10, 18, 30, 0.24)',
    groundStyle: 'sunset',
  },
  citadel: {
    key: 'sunsetStage',
    cropBottomRatio: 0.84,
    tintColor: 'rgba(120, 18, 28, 0.36)',
    contrastScrim: 'rgba(18, 8, 12, 0.26)',
    groundStyle: 'sunset',
  },
};

/**
 * Builds a seamless 2x-wide mirrored parallax canvas tile ([normal][horizontally-flipped])
 * scaled cleanly so the artwork horizon & walkable path land right on WORLD_GROUND_Y (480).
 */
function getSeamlessStageTile(key: StageBgKey, cropBottomRatio: number): HTMLCanvasElement | null {
  const existing = stageTileCache[key];
  if (existing) return existing;
  if (typeof document === 'undefined') return null;
  const img = getStageBackground(key);
  if (!img || !img.naturalWidth || !img.naturalHeight) return null;

  const targetH = 492; // Extends 12px under WORLD_GROUND_Y=480 so zero seam ever peeks through
  const srcH = Math.round(img.naturalHeight * cropBottomRatio);
  const singleW = Math.round(targetH * (img.naturalWidth / srcH));

  const tile = document.createElement('canvas');
  tile.width = singleW * 2;
  tile.height = targetH;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  // Left half: original artwork
  tctx.drawImage(img, 0, 0, img.naturalWidth, srcH, 0, 0, singleW, targetH);

  // Right half: horizontally mirrored artwork for 100% seamless infinite side-scrolling
  tctx.save();
  tctx.translate(singleW * 2, 0);
  tctx.scale(-1, 1);
  tctx.drawImage(img, 0, 0, img.naturalWidth, srcH, 0, 0, singleW, targetH);
  tctx.restore();

  stageTileCache[key] = tile;
  return tile;
}

function getCachedBackdrop(theme: EnvironmentTheme, pal: ThemePalette): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const existing = backdropCache[theme];
  if (existing) return existing;

  const off = document.createElement('canvas');
  off.width = VIEWPORT_W;
  off.height = VIEWPORT_H;
  const octx = off.getContext('2d');
  if (!octx) return null;

  const sky = octx.createLinearGradient(0, 0, 0, VIEWPORT_H);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(0.52, pal.skyMid);
  sky.addColorStop(0.88, pal.skyBottom);
  sky.addColorStop(1, pal.farHill);
  octx.fillStyle = sky;
  octx.fillRect(0, 0, VIEWPORT_W, VIEWPORT_H);

  // Golden Angkor sun + subtle warm sunbeams
  const sunX = 710;
  const sunY = theme === 'village' ? 215 : 148;
  const sunGlow = octx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 195);
  sunGlow.addColorStop(0, pal.sunColor);
  sunGlow.addColorStop(0.28, 'rgba(251, 191, 36, 0.34)');
  sunGlow.addColorStop(0.65, 'rgba(217, 119, 6, 0.1)');
  sunGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  octx.fillStyle = sunGlow;
  octx.beginPath();
  octx.arc(sunX, sunY, 195, 0, Math.PI * 2);
  octx.fill();

  // Warm crisp sun disc
  octx.fillStyle = pal.sunColor;
  octx.globalAlpha = 0.85;
  octx.beginPath();
  octx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  octx.fill();
  octx.globalAlpha = 1;

  // Soft diagonal atmospheric sunbeams
  octx.fillStyle = 'rgba(253, 230, 138, 0.055)';
  for (let b = 0; b < 4; b++) {
    const bx = 560 + b * 78;
    octx.beginPath();
    octx.moveTo(bx, 0);
    octx.lineTo(bx + 42, 0);
    octx.lineTo(bx - 160, VIEWPORT_H);
    octx.lineTo(bx - 215, VIEWPORT_H);
    octx.closePath();
    octx.fill();
  }

  // Soft horizon clouds
  octx.fillStyle = 'rgba(254, 243, 199, 0.08)';
  const clouds = [
    [130, 92, 110, 18],
    [390, 128, 135, 20],
    [620, 82, 95, 16],
    [840, 118, 120, 18],
  ];
  for (const [cx, cy, rw, rh] of clouds) {
    octx.beginPath();
    octx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
    octx.fill();
  }

  backdropCache[theme] = off;
  return off;
}

export function renderWorld(ctx: CanvasRenderingContext2D, sim: WorldSim): void {
  const pal = PALETTES[sim.mission.theme];

  // Camera shake from trauma^2
  const shakeMag = sim.trauma * sim.trauma * 14;
  const shakeX = shakeMag > 0.2 ? Math.sin(sim.elapsedSec * 97) * shakeMag : 0;
  const shakeY = shakeMag > 0.2 ? Math.cos(sim.elapsedSec * 123) * shakeMag * 0.7 : 0;

  ctx.save();
  drawParallaxBackground(ctx, sim.mission.theme, pal, sim.cameraX, sim.elapsedSec);

  ctx.translate(-Math.round(sim.cameraX) + shakeX, shakeY);

  // Platforms & terrain
  for (const plat of sim.mission.platforms) {
    if (plat.x + plat.w < sim.cameraX - 80 || plat.x > sim.cameraX + VIEWPORT_W + 80) continue;
    drawPlatform(ctx, plat, sim.mission.theme);
  }

  // Checkpoint Khmer flag
  drawCheckpointBanner(ctx, sim.mission.checkpointX, sim.mission.groundY, sim.hero.checkpointReached, sim.elapsedSec);

  // Hazards
  for (const h of sim.mission.hazards) {
    if (h.x + h.w < sim.cameraX - 40 || h.x > sim.cameraX + VIEWPORT_W + 40) continue;
    drawHazard(ctx, h.x, h.y, h.w, h.h, h.kind, sim.elapsedSec);
  }

  // Villagers
  for (const v of sim.villagers) {
    if (v.x < sim.cameraX - 80 || v.x > sim.cameraX + VIEWPORT_W + 80) continue;
    drawVillager(ctx, v, sim.elapsedSec);
  }

  // Crates
  for (const c of sim.crates) {
    if (c.broken) continue;
    if (c.x < sim.cameraX - 60 || c.x > sim.cameraX + VIEWPORT_W + 60) continue;
    drawCrate(ctx, c);
  }

  // Pickups
  for (const p of sim.pickups) {
    if (!p.active) continue;
    drawPickup(ctx, p, sim.elapsedSec);
  }

  // Enemies & Boss
  for (const e of sim.enemies) {
    if (!e.active) continue;
    if (e.x + e.w < sim.cameraX - 180 || e.x > sim.cameraX + VIEWPORT_W + 180) continue;
    drawEnemy(ctx, e, sim.elapsedSec);
  }

  // Hero
  drawHeroInWorld(ctx, sim.hero, sim.progress.equippedOutfit, sim.progress.equippedHair, sim.progress.equippedWeaponSkin, sim.elapsedSec);

  // Grenades (using custom Cambodian Krama-ribbon frag grenade sprite!)
  const grenadeSprite = getGameSprite('grenade');
  for (const g of sim.grenades) {
    if (!g.active) continue;
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.rotation);
    if (grenadeSprite) {
      const gh = 24;
      const gw = gh * (grenadeSprite.width / grenadeSprite.height);
      const imgCanvas =
        g.fuseTimer < 0.35 && Math.floor(sim.elapsedSec * 24) % 2 === 0
          ? getTintedSprite(grenadeSprite, '#ef4444', 0.45)
          : grenadeSprite.canvas;
      ctx.drawImage(imgCanvas, -gw / 2, -gh / 2, gw, gh);
    } else {
      ctx.fillStyle = '#365314';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = g.fuseTimer < 0.35 ? '#ef4444' : '#facc15';
      ctx.fillRect(-2.5, -10, 5, 4.5);
    }
    ctx.restore();
  }

  // Projectiles with custom flaming RPG warhead sprite & bright arcade tracer streaks
  const rocketAmmoSprite = getGameSprite('rocketAmmo');
  for (const p of sim.projectiles) {
    if (!p.active) continue;
    ctx.save();
    const ang = Math.atan2(p.vy, p.vx);
    ctx.translate(p.x, p.y);
    ctx.rotate(ang);
    if (p.isRocket) {
      if (rocketAmmoSprite) {
        const rw = 44;
        const rh = rw * (rocketAmmoSprite.height / rocketAmmoSprite.width);
        ctx.drawImage(rocketAmmoSprite.canvas, -rw * 0.65, -rh / 2, rw, rh);
      } else {
        ctx.fillStyle = 'rgba(249, 115, 22, 0.35)';
        ctx.fillRect(-34, -4, 24, 8);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-11, -3.5, 16, 7);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(5, -4.5);
        ctx.lineTo(13, 0);
        ctx.lineTo(5, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(-12, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = p.fromPlayer ? 'rgba(253, 224, 71, 0.35)' : 'rgba(248, 113, 113, 0.35)';
      ctx.fillRect(-22, -2.5, 16, 5);
      ctx.fillStyle = p.color;
      ctx.fillRect(-8, -2.2, 16, 4.4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, -1.2, 6, 2.4);
    }
    ctx.restore();
  }

  // Particles
  drawParticles(ctx, sim);

  ctx.restore();

  // Critical low-HP peripheral border pulse (fast, zero per-frame radial gradient)
  if (sim.hero.hp > 0 && sim.hero.hp <= sim.hero.maxHp * 0.3) {
    const pulse = 0.24 + Math.sin(sim.elapsedSec * 7) * 0.1;
    ctx.strokeStyle = `rgba(220, 38, 38, ${pulse})`;
    ctx.lineWidth = 24;
    ctx.strokeRect(0, 0, VIEWPORT_W, VIEWPORT_H);
  }
}

function drawSugarPalm(
  ctx: CanvasRenderingContext2D,
  x: number,
  topY: number,
  trunkH: number,
  lean: number,
  sway: number
): void {
  // Curved trunk
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#12291f';
  ctx.beginPath();
  ctx.moveTo(x, topY + trunkH);
  ctx.quadraticCurveTo(x + lean * 0.5, topY + trunkH * 0.5, x + lean, topY);
  ctx.stroke();

  // Iconic Cambodian Thnot fan fronds
  const cx = x + lean;
  const cy = topY;
  const frondAngles = [-2.55, -2.1, -1.6, -1.1, -0.55, -0.1, 0.35, 2.95];
  ctx.lineWidth = 4;
  for (let i = 0; i < frondAngles.length; i++) {
    const ang = frondAngles[i] + sway * 0.04;
    const len = i % 2 === 0 ? 44 : 34;
    const ex = cx + Math.cos(ang) * len;
    const ey = cy + Math.sin(ang) * len + 10;
    const midX = cx + Math.cos(ang) * (len * 0.55);
    const midY = cy + Math.sin(ang) * (len * 0.55) - 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(midX, midY, ex, ey);
    ctx.stroke();
  }
  ctx.fillStyle = '#153626';
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.fill();
}

function drawParallaxBackground(
  ctx: CanvasRenderingContext2D,
  theme: EnvironmentTheme,
  pal: ThemePalette,
  cameraX: number,
  t: number
): void {
  // Prefer high-craft illustrated Cambodian stage background with seamless mirrored parallax
  const stageCfg = THEME_STAGE_BG[theme];
  const stageTile = getSeamlessStageTile(stageCfg.key, stageCfg.cropBottomRatio);
  if (stageTile) {
    const tileW = stageTile.width;
    const rawOffset = -((cameraX * 0.24) % tileW);
    const startX = rawOffset > 0 ? rawOffset - tileW : rawOffset;
    for (let x = startX; x < VIEWPORT_W; x += tileW) {
      ctx.drawImage(stageTile, Math.round(x), 0);
    }

    // Subtle biome atmospheric glaze so all 5 missions have distinct mood
    ctx.fillStyle = stageCfg.tintColor;
    ctx.fillRect(0, 0, VIEWPORT_W, VIEWPORT_H);

    // Subtle foreground action contrast band near the ground plane so characters & bullets pop cleanly
    const scrim = ctx.createLinearGradient(0, 290, 0, 488);
    scrim.addColorStop(0, 'rgba(0, 0, 0, 0)');
    scrim.addColorStop(1, stageCfg.contrastScrim);
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 290, VIEWPORT_W, 198);

    // Subtle citadel lightning flash on Mission 5
    if (theme === 'citadel' && Math.sin(t * 3.1) > 0.96) {
      ctx.fillStyle = 'rgba(254, 226, 226, 0.16)';
      ctx.fillRect(0, 0, VIEWPORT_W, VIEWPORT_H);
    }
    return;
  }

  const cached = getCachedBackdrop(theme, pal);
  if (cached) {
    ctx.drawImage(cached, 0, 0);
  } else {
    ctx.fillStyle = pal.skyMid;
    ctx.fillRect(0, 0, VIEWPORT_W, VIEWPORT_H);
  }

  // Far Cardamom mountain ridge & iconic 5-tower Angkor Wat silhouette (0.12x parallax)
  const farOffset = -(cameraX * 0.12) % 520;
  ctx.fillStyle = pal.farHill;
  for (let i = -1; i <= 3; i++) {
    const bx = farOffset + i * 520;
    ctx.beginPath();
    ctx.moveTo(bx, VIEWPORT_H);
    ctx.lineTo(bx, 338);
    ctx.lineTo(bx + 75, 290);
    ctx.lineTo(bx + 150, 318);
    ctx.lineTo(bx + 205, 304);
    // Angkor Wat stepped causeway + 5 lotus spires
    ctx.lineTo(bx + 225, 294);
    ctx.lineTo(bx + 234, 266);
    ctx.lineTo(bx + 244, 292);
    ctx.lineTo(bx + 258, 286);
    ctx.lineTo(bx + 269, 246);
    ctx.lineTo(bx + 281, 282);
    ctx.lineTo(bx + 294, 276);
    ctx.lineTo(bx + 308, 214); // Central lotus spire
    ctx.lineTo(bx + 322, 276);
    ctx.lineTo(bx + 335, 282);
    ctx.lineTo(bx + 347, 246);
    ctx.lineTo(bx + 358, 286);
    ctx.lineTo(bx + 372, 292);
    ctx.lineTo(bx + 382, 266);
    ctx.lineTo(bx + 391, 294);
    ctx.lineTo(bx + 440, 312);
    ctx.lineTo(bx + 520, 338);
    ctx.lineTo(bx + 520, VIEWPORT_H);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle warm golden horizon mist separating far & mid layers
  ctx.fillStyle = 'rgba(234, 179, 8, 0.08)';
  ctx.fillRect(0, 315, VIEWPORT_W, 85);

  // Midground Cambodian biome props (0.30x parallax)
  const midOffset = -(cameraX * 0.3) % 340;
  const sway = Math.sin(t * 1.8);
  for (let i = -1; i <= 4; i++) {
    const mx = midOffset + i * 340;
    if (theme === 'jungle') {
      // Layered tropical rainforest canopy mounds
      ctx.fillStyle = pal.midHill;
      ctx.beginPath();
      ctx.moveTo(mx, VIEWPORT_H);
      ctx.lineTo(mx, 392);
      ctx.arc(mx + 68, 392, 68, Math.PI, 0);
      ctx.arc(mx + 185, 382, 74, Math.PI, 0);
      ctx.arc(mx + 295, 396, 60, Math.PI, 0);
      ctx.lineTo(mx + 340, VIEWPORT_H);
      ctx.closePath();
      ctx.fill();

      // Ancient mossy Khmer sandstone ruin pillar peeking from jungle
      ctx.fillStyle = '#2c3d2f';
      ctx.fillRect(mx + 225, 315, 28, 165);
      ctx.fillRect(mx + 219, 308, 40, 10);
      ctx.fillStyle = '#3f5a3c';
      ctx.fillRect(mx + 228, 326, 22, 6);

      // Authentic Cambodian sugar palms (Thnot trees)
      drawSugarPalm(ctx, mx + 72, 224, 246, 14, sway + i);
      drawSugarPalm(ctx, mx + 178, 258, 212, -10, sway - i * 0.7);
    } else if (theme === 'village') {
      // Khmer stilt houses over warm Mekong river haze
      ctx.fillStyle = pal.midHill;
      ctx.fillRect(mx + 42, 368, 7, 112);
      ctx.fillRect(mx + 132, 368, 7, 112);
      ctx.fillRect(mx + 86, 376, 6, 104);
      ctx.fillRect(mx + 32, 316, 116, 56);
      // Curved Khmer pitched roof
      ctx.beginPath();
      ctx.moveTo(mx + 18, 320);
      ctx.quadraticCurveTo(mx + 56, 294, mx + 90, 268);
      ctx.quadraticCurveTo(mx + 124, 294, mx + 162, 320);
      ctx.closePath();
      ctx.fill();
      // Warm lantern window glow
      ctx.fillStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.fillRect(mx + 74, 336, 16, 18);
      ctx.fillRect(mx + 96, 336, 16, 18);
      drawSugarPalm(ctx, mx + 245, 232, 240, 12, sway + i);
    } else if (theme === 'temple') {
      // Sandstone Bayon columns, carved lintels, hanging vines & fire braziers
      ctx.fillStyle = pal.midHill;
      ctx.fillRect(mx + 36, 216, 38, 264);
      ctx.fillRect(mx + 196, 234, 36, 246);
      ctx.fillRect(mx + 24, 204, 220, 26);
      ctx.fillStyle = '#3f4f3c';
      ctx.fillRect(mx + 42, 226, 26, 10);
      ctx.fillRect(mx + 202, 244, 24, 10);
      // Hanging jungle vines
      ctx.strokeStyle = '#1f4228';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(mx + 105, 230);
      ctx.quadraticCurveTo(mx + 114 + sway * 5, 290, mx + 102, 345);
      ctx.stroke();
      // Glowing temple brazier
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(mx + 134, 380 + Math.sin(t * 9 + i) * 2.5, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(mx + 134, 380, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme === 'mountain') {
      // Fortified concrete watchtowers & sweeping searchlights
      ctx.fillStyle = pal.midHill;
      ctx.fillRect(mx + 50, 248, 76, 232);
      ctx.fillRect(mx + 36, 234, 104, 22);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(mx + 66, 242, 42, 6);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.beginPath();
      ctx.moveTo(mx + 87, 250);
      ctx.lineTo(mx + 195 + Math.sin(t + i) * 65, 480);
      ctx.lineTo(mx + 105 + Math.sin(t + i) * 65, 480);
      ctx.closePath();
      ctx.fill();
    } else {
      // Storm citadel battlements & lightning flashes
      ctx.fillStyle = pal.midHill;
      ctx.fillRect(mx + 28, 210, 72, 270);
      ctx.fillRect(mx + 172, 246, 94, 234);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(mx + 46, 236, 12, 26);
      ctx.fillRect(mx + 70, 236, 12, 26);
      if (Math.sin(t * 3.1 + i * 2) > 0.96) {
        ctx.fillStyle = 'rgba(254, 226, 226, 0.16)';
        ctx.fillRect(0, 0, VIEWPORT_W, VIEWPORT_H);
      }
    }
  }

  // Ground-level atmospheric shadow band (fast solid fill, no gradient alloc)
  ctx.fillStyle = 'rgba(10, 18, 14, 0.28)';
  ctx.fillRect(0, 412, VIEWPORT_W, 70);
}

function drawPlatform(
  ctx: CanvasRenderingContext2D,
  p: PlatformDef,
  theme: EnvironmentTheme
): void {
  const isAngkor = theme === 'jungle' || theme === 'temple';

  if (p.kind === 'ground') {
    // Rich hand-crafted Angkor mossy sandstone & cobblestone ledge matching the painted stage artwork
    ctx.fillStyle = isAngkor ? '#3b2e22' : '#4a2e1f';
    ctx.fillRect(p.x, p.y, p.w, p.h);

    // Carved stone retaining blocks (2 staggered rows with warm bevels & dark mortar seams)
    const blockW = 44;
    const rowH = 26;
    for (let row = 0; row < 2; row++) {
      const by = p.y + 12 + row * rowH;
      const offset = row % 2 === 0 ? 0 : blockW / 2;
      for (let bx = p.x - offset; bx < p.x + p.w; bx += blockW) {
        const shade = ((Math.floor(bx / blockW) + row) % 3);
        ctx.fillStyle = isAngkor
          ? shade === 0
            ? '#64543e'
            : shade === 1
            ? '#524432'
            : '#463a2b'
          : shade === 0
          ? '#7c5338'
          : shade === 1
          ? '#69442d'
          : '#5a3925';
        ctx.fillRect(bx + 2, by + 1, blockW - 4, rowH - 3);

        // Warm top stone highlight rim
        ctx.fillStyle = 'rgba(254, 243, 199, 0.14)';
        ctx.fillRect(bx + 3, by + 2, blockW - 6, 3);

        // Dark carved border
        ctx.strokeStyle = '#1f1610';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(bx + 2, by + 1, blockW - 4, rowH - 3);
      }
    }

    // Walkable sunlit path / lush vibrant grass cap along top of ground plane
    if (isAngkor) {
      // Sunlit golden-ochre Cambodian dirt jungle trail + lush green mossy verge
      ctx.fillStyle = '#c28b42';
      ctx.fillRect(p.x, p.y, p.w, 10);
      ctx.fillStyle = '#e5b869';
      ctx.fillRect(p.x, p.y, p.w, 3.5);
      ctx.fillStyle = '#3f7d20';
      ctx.fillRect(p.x, p.y + 9, p.w, 5);
    } else {
      // Vibrant sunlit emerald platformer turf matching the sunset cobblestone stage
      ctx.fillStyle = '#4d9c1f';
      ctx.fillRect(p.x, p.y, p.w, 11);
      ctx.fillStyle = '#a3e635';
      ctx.fillRect(p.x, p.y, p.w, 4);
      ctx.fillStyle = '#2c5e14';
      ctx.fillRect(p.x, p.y + 10, p.w, 3);
    }

    // Crisp dark top outline + periodic grass tufts & hanging moss vines
    ctx.fillStyle = '#141a10';
    ctx.fillRect(p.x, p.y - 1, p.w, 1.5);
    for (let x = p.x; x < p.x + p.w; x += 48) {
      // Grass blades
      ctx.fillStyle = isAngkor ? '#65a30d' : '#84cc16';
      ctx.beginPath();
      ctx.moveTo(x + 12, p.y);
      ctx.lineTo(x + 15, p.y - 6);
      ctx.lineTo(x + 19, p.y);
      ctx.lineTo(x + 22, p.y - 5);
      ctx.lineTo(x + 25, p.y);
      ctx.closePath();
      ctx.fill();

      // Hanging moss drape over the stone bricks
      if ((Math.floor(x / 48) % 2) === 0) {
        ctx.fillStyle = isAngkor ? '#365314' : '#3f7d20';
        ctx.beginPath();
        ctx.moveTo(x + 28, p.y + 11);
        ctx.lineTo(x + 33, p.y + 26);
        ctx.lineTo(x + 38, p.y + 11);
        ctx.closePath();
        ctx.fill();
      }
    }
    return;
  }

  if (p.kind === 'bridge' || p.kind === 'stone') {
    // Grass-topped carved mossy cobblestone floating platform matching the sunset & Angkor art
    ctx.fillStyle = isAngkor ? '#5b4c38' : '#734b32';
    ctx.fillRect(p.x, p.y + 5, p.w, p.h - 5);

    const tileW = 28;
    for (let x = p.x; x < p.x + p.w - 4; x += tileW) {
      const w = Math.min(tileW - 2, p.x + p.w - x - 2);
      ctx.fillStyle = ((Math.floor(x / tileW) % 2) === 0)
        ? isAngkor
          ? '#6f5d44'
          : '#84563a'
        : isAngkor
        ? '#554734'
        : '#69432c';
      ctx.fillRect(x + 1, p.y + 6, w, p.h - 7);
      ctx.strokeStyle = '#1c140e';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 1, p.y + 6, w, p.h - 7);
    }

    // Lush bright green turf cap on top of floating ledge
    ctx.fillStyle = isAngkor ? '#4d8c22' : '#5bb524';
    ctx.fillRect(p.x, p.y, p.w, 7);
    ctx.fillStyle = isAngkor ? '#84cc16' : '#a3e635';
    ctx.fillRect(p.x, p.y, p.w, 3);
    ctx.strokeStyle = '#141a10';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(p.x, p.y, p.w, p.h);

    // Small moss hangs underneath
    for (let x = p.x + 16; x < p.x + p.w - 16; x += 52) {
      ctx.fillStyle = '#3f7d20';
      ctx.beginPath();
      ctx.moveTo(x, p.y + 6);
      ctx.lineTo(x + 4, p.y + 13);
      ctx.lineTo(x + 8, p.y + 6);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#334155';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(p.x, p.y, p.w, 5);
    ctx.fillStyle = '#eab308';
    for (let x = p.x + 10; x < p.x + p.w - 12; x += 36) {
      ctx.fillRect(x, p.y + 8, 12, 4);
    }
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
  }
}

function drawCheckpointBanner(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  reached: boolean,
  t: number
): void {
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(x, groundY - 82, 5, 82);
  const wave = Math.sin(t * 7) * 4;
  ctx.fillStyle = reached ? '#16a34a' : '#b91c1c';
  ctx.beginPath();
  ctx.moveTo(x + 5, groundY - 80);
  ctx.lineTo(x + 48, groundY - 70 + wave);
  ctx.lineTo(x + 5, groundY - 52);
  ctx.closePath();
  ctx.fill();
  // Gold Angkor diamond on flag
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(x + 20, groundY - 67 + wave * 0.4, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawHazard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: 'spikes' | 'mine',
  t: number
): void {
  if (kind === 'spikes') {
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    const count = Math.max(3, Math.floor(w / 14));
    const sw = w / count;
    for (let i = 0; i < count; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * sw, y + h);
      ctx.lineTo(x + i * sw + sw / 2, y);
      ctx.lineTo(x + (i + 1) * sw, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 6, y + 4, w - 12, h - 4);
    ctx.fillStyle = Math.sin(t * 10) > 0 ? '#ef4444' : '#7f1d1d';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 4, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawVillager(ctx: CanvasRenderingContext2D, v: VillagerEntity, t: number): void {
  ctx.save();
  const bounce = v.rescued ? Math.abs(Math.sin(t * 10)) * 8 : Math.sin(t * 3.5) * 1.2;
  ctx.translate(v.x, v.y - bounce);

  const sprite = getGameSprite('villager');
  if (sprite) {
    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.ellipse(18, 52, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    const targetH = 62;
    const drawW = targetH * (sprite.width / sprite.height);
    ctx.drawImage(sprite.canvas, 18 - drawW / 2, 54 - targetH, drawW, targetH);
  } else {
    // Fallback villager figure while sprite decodes
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(10, 28, 16, 24);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(9, 14, 18, 16);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(10, 14, 16, 4);
    ctx.fillStyle = '#d99b66';
    ctx.beginPath();
    ctx.arc(18, 8, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(11, 1, 14, 5);
  }

  if (!v.rescued) {
    // Bamboo cage bars in front of captured villager
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 3;
    ctx.strokeRect(-2, -10, 40, 64);
    for (let bx = 8; bx < 38; bx += 10) {
      ctx.beginPath();
      ctx.moveTo(bx, -10);
      ctx.lineTo(bx, 54);
      ctx.stroke();
    }
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1;
    ctx.strokeRect(-2, -10, 40, 8);
    // Help indicator
    ctx.font = '800 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#090d0b';
    ctx.lineWidth = 3;
    ctx.strokeText('HELP!', 18, -16 + Math.sin(t * 6) * 3);
    ctx.fillStyle = '#facc15';
    ctx.fillText('HELP!', 18, -16 + Math.sin(t * 6) * 3);
  }
  ctx.restore();
}

function drawCrate(ctx: CanvasRenderingContext2D, c: CrateEntity): void {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.fillStyle = '#92400e';
  ctx.fillRect(0, 0, c.w, c.h);
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(0, 0, c.w, c.h);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(c.w, c.h);
  ctx.moveTo(c.w, 0);
  ctx.lineTo(0, c.h);
  ctx.stroke();
  // Loot emblem
  ctx.fillStyle =
    c.loot === 'medkit'
      ? '#22c55e'
      : c.loot === 'ammo'
      ? '#facc15'
      : c.loot === 'grenade'
      ? '#f97316'
      : '#fde047';
  ctx.fillRect(c.w / 2 - 6, c.h / 2 - 6, 12, 12);
  ctx.restore();
}

function drawPickup(ctx: CanvasRenderingContext2D, p: PickupEntity, t: number): void {
  ctx.save();
  const bob = Math.sin(t * 6 + p.x) * 3;
  ctx.translate(p.x, p.y + bob);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  if (p.kind === 'medkit') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-11, -9, 22, 18);
    ctx.strokeRect(-11, -9, 22, 18);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-3, -6, 6, 12);
    ctx.fillRect(-6, -3, 12, 6);
  } else if (p.kind === 'ammo') {
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-10, -8, 20, 16);
    ctx.strokeRect(-10, -8, 20, 16);
    ctx.fillStyle = '#422006';
    ctx.fillRect(-6, -4, 3, 8);
    ctx.fillRect(0, -4, 3, 8);
    ctx.fillRect(5, -4, 3, 8);
  } else if (p.kind === 'grenade') {
    const grSprite = getGameSprite('grenade');
    if (grSprite) {
      const gh = 26;
      const gw = gh * (grSprite.width / grSprite.height);
      ctx.drawImage(grSprite.canvas, -gw / 2, -gh / 2, gw, gh);
    } else {
      ctx.fillStyle = '#4d7c0f';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-3, -11, 6, 4);
    }
  } else {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a16207';
    ctx.fillRect(-2, -5, 4, 10);
  }
  ctx.restore();
}

export function drawHeroInWorld(
  ctx: CanvasRenderingContext2D,
  hero: HeroState,
  outfitId: OutfitId,
  hairId: HairId,
  skinId: WeaponSkinId,
  t: number
): void {
  const blink = hero.invulnTimer > 0 && Math.floor(t * 20) % 2 === 0;
  const baseReloadSec = Math.max(0.2, (WEAPONS[hero.weaponId]?.reloadMs ?? 1200) / 1000);
  const reloadProgress = hero.reloading
    ? Math.max(0, Math.min(1, 1 - hero.reloadTimer / baseReloadSec))
    : undefined;
  const shootIntensity = Math.max(0, Math.min(1, hero.shootAnimTimer / 0.24));

  ctx.save();
  if (blink && !hero.dead) ctx.globalAlpha = 0.5;
  drawKhmerHero(ctx, {
    cx: hero.x + hero.w / 2,
    bottomY: hero.y + hero.h,
    facing: hero.facing,
    anim: hero.anim,
    walkCycle: hero.walkCycleDist * 0.085,
    scaleX: hero.scaleX,
    scaleY: hero.scaleY,
    weaponId: hero.weaponId,
    outfitId,
    hairId,
    skinId,
    muzzleFlash: hero.shootAnimTimer > 0.14,
    shootIntensity,
    hurtFlash: hero.hurtTimer > 0.12,
    reloading: hero.reloading,
    reloadProgress,
    time: t,
  });
  ctx.restore();
}

export interface HeroRenderParams {
  cx: number;
  bottomY: number;
  facing: 1 | -1;
  anim: HeroAnimState;
  walkCycle: number;
  scaleX: number;
  scaleY: number;
  weaponId: WeaponId;
  outfitId: OutfitId;
  hairId: HairId;
  skinId: WeaponSkinId;
  muzzleFlash: boolean;
  shootIntensity?: number;
  hurtFlash: boolean;
  reloading?: boolean;
  reloadProgress?: number;
  time: number;
}

const HERO_RUN_FRAMES: SpriteKey[] = ['heroRunA', 'hero', 'heroJump', 'heroRunB'];
const HERO_RUN_SHOOT_FRAMES: SpriteKey[] = ['heroRunA', 'heroShootRecoil', 'heroJump', 'heroRunB'];
const HERO_WALK_FRAMES: SpriteKey[] = ['hero', 'heroRunB', 'hero', 'heroRunA'];
const HERO_WALK_SHOOT_FRAMES: SpriteKey[] = ['heroShootAim', 'heroRunB', 'heroShootAim', 'heroRunA'];

export function drawKhmerHero(ctx: CanvasRenderingContext2D, p: HeroRenderParams): void {
  const outfit = OUTFITS[p.outfitId] || OUTFITS.ranger;
  const skin = WEAPON_SKINS[p.skinId] || WEAPON_SKINS.tactical;

  ctx.save();
  ctx.translate(p.cx, p.bottomY);
  ctx.scale(p.facing * p.scaleX, p.scaleY);

  const isCrouch = p.anim === 'crouch' || p.anim === 'crouch_shoot';
  const isRun = p.anim === 'run';
  const isWalk = p.anim === 'walk';
  const isJump = p.anim === 'jump' || p.anim === 'fall';
  const isLand = p.anim === 'land';
  const isShoot = p.anim === 'shoot';
  const isGrenade = p.anim === 'grenade';
  const isReload = p.anim === 'reload' || Boolean(p.reloading);
  const isDead = p.anim === 'death';
  const isVictory = p.anim === 'victory';

  const shootIntensity = p.shootIntensity ?? (p.muzzleFlash ? 0.95 : isShoot || p.anim === 'crouch_shoot' ? 0.35 : 0);
  const isActivelyShooting = shootIntensity > 0.05 || p.muzzleFlash || isShoot || p.anim === 'crouch_shoot';
  const kick = !isDead && !isGrenade ? Math.pow(shootIntensity, 1.45) : 0;

  // Select the best illustrated pose frame for the active animation state
  let poseKey: SpriteKey = 'hero';
  if (isDead) {
    poseKey = 'heroDeath';
  } else if (isGrenade) {
    poseKey = 'heroGrenade';
  } else if (isCrouch) {
    poseKey = 'heroCrouch';
  } else if (isJump) {
    poseKey = 'heroJump';
  } else if (isVictory) {
    poseKey = Math.floor(p.time * 4.5) % 2 === 0 ? 'heroJump' : 'heroGrenade';
  } else if (isRun) {
    const frames = isActivelyShooting ? HERO_RUN_SHOOT_FRAMES : HERO_RUN_FRAMES;
    const idx = Math.floor(Math.abs(p.walkCycle) * 1.15) % frames.length;
    poseKey = frames[idx];
  } else if (isWalk) {
    const frames = isActivelyShooting ? HERO_WALK_SHOOT_FRAMES : HERO_WALK_FRAMES;
    const idx = Math.floor(Math.abs(p.walkCycle) * 0.75) % frames.length;
    poseKey = frames[idx];
  } else if (isShoot) {
    // Raised braced aim stance for precision fire; fierce battle-cry hip-fire brace on heavy weapons
    const heavyHipFire = p.weaponId === 'shotgun' || p.weaponId === 'mg';
    poseKey = heavyHipFire && shootIntensity > 0.45 ? 'heroShootRecoil' : 'heroShootAim';
  }

  const exactSprite = getGameSprite(poseKey);
  const heroSprite = exactSprite ?? getGameSprite('hero');
  const usingDedicatedPose = Boolean(exactSprite);

  if (heroSprite) {
    // Ground contact shadow
    if (!isDead) {
      ctx.fillStyle = isJump ? 'rgba(0, 0, 0, 0.22)' : 'rgba(0, 0, 0, 0.4)';
      ctx.beginPath();
      ctx.ellipse(0, -2, isCrouch ? 25 : isJump ? 14 : 21, isJump ? 3.5 : 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const stride = isRun
      ? Math.sin(p.walkCycle)
      : isWalk
      ? Math.sin(p.walkCycle * 0.85)
      : 0;
    const bounce = isRun
      ? Math.abs(stride) * 4.2
      : isWalk
      ? Math.abs(stride) * 2.0
      : isVictory
      ? Math.abs(Math.sin(p.time * 7.5)) * 10
      : isReload
      ? Math.abs(Math.sin(p.time * 12)) * 1.4
      : isCrouch
      ? Math.sin(p.time * 4.2) * 0.6
      : isJump
      ? 0
      : isShoot
      ? Math.sin(p.time * 18) * 0.6 + kick * 1.6
      : Math.sin(p.time * 4.0) * 1.1;

    const recoilStrength =
      p.weaponId === 'rocket' ? 9.5 : p.weaponId === 'shotgun' ? 8.5 : p.weaponId === 'mg' ? 6.5 : 6.0;
    const recoilX = -recoilStrength * kick;
    const muzzleClimb = -0.078 * kick;

    ctx.save();
    if (isDead) {
      if (!usingDedicatedPose) {
        ctx.translate(0, -16);
        ctx.rotate(-Math.PI * 0.48);
      }
    } else {
      ctx.translate(recoilX, -bounce);
      if (isCrouch && !usingDedicatedPose) {
        ctx.scale(1.12, 0.72);
      } else if (isLand) {
        ctx.scale(1.07, 0.92);
      } else if (isRun) {
        ctx.rotate(0.055 + stride * 0.032 + muzzleClimb * 0.55);
      } else if (isWalk) {
        ctx.rotate(0.02 + stride * 0.018 + muzzleClimb * 0.65);
      } else if (isJump) {
        if (p.anim === 'jump') {
          ctx.scale(0.97, 1.04);
          ctx.rotate(-0.065 + muzzleClimb * 0.5);
        } else {
          ctx.scale(1.02, 0.98);
          ctx.rotate(0.085 + muzzleClimb * 0.5);
        }
      } else if (isGrenade) {
        ctx.rotate(-0.05);
      } else if (isReload) {
        ctx.rotate(-0.07 + Math.sin(p.time * 13) * 0.05);
      } else if (isShoot || p.anim === 'crouch_shoot') {
        ctx.rotate(muzzleClimb);
      }
    }

    // Per-pose proportions and ground alignment
    let drawW: number;
    let drawH: number;
    let drawX: number;
    let drawY: number;

    if (isDead && usingDedicatedPose) {
      drawW = 98;
      drawH = drawW * (heroSprite.height / heroSprite.width);
      drawX = -drawW * 0.5;
      drawY = -drawH + 2;
    } else if (isCrouch && usingDedicatedPose) {
      drawH = 66;
      drawW = drawH * (heroSprite.width / heroSprite.height);
      drawX = -drawW * 0.44;
      drawY = -drawH + 1;
    } else if (isGrenade && usingDedicatedPose) {
      drawH = 84;
      drawW = drawH * (heroSprite.width / heroSprite.height);
      drawX = -drawW * 0.54;
      drawY = -drawH;
    } else if ((poseKey === 'heroShootAim' || poseKey === 'heroShootRecoil') && usingDedicatedPose) {
      drawH = 83;
      drawW = drawH * (heroSprite.width / heroSprite.height);
      drawX = -drawW * 0.48;
      drawY = -drawH;
    } else {
      drawH = 82;
      drawW = drawH * (heroSprite.width / heroSprite.height);
      drawX = -drawW * 0.44;
      drawY = -drawH;
    }

    let spriteCanvas = heroSprite.canvas;
    let cacheTag = 'base';
    if (p.hurtFlash) {
      spriteCanvas = heroSprite.flashCanvas;
      cacheTag = 'hurt';
    } else if (p.outfitId === 'angkor') {
      spriteCanvas = getTintedSprite(heroSprite, '#f59e0b', 0.22);
      cacheTag = 'angkor';
    } else if (p.outfitId === 'mekong') {
      spriteCanvas = getTintedSprite(heroSprite, '#1d4ed8', 0.25);
      cacheTag = 'mekong';
    } else if (p.outfitId === 'lotus') {
      spriteCanvas = getTintedSprite(heroSprite, '#dc2626', 0.22);
      cacheTag = 'lotus';
    }

    const activeWeaponSprite = !isDead && !isGrenade ? getGameSprite(p.weaponId) : null;
    const renderBodyCanvas = activeWeaponSprite
      ? getWeaponTrimmedHeroCanvas(heroSprite, spriteCanvas, poseKey, cacheTag)
      : spriteCanvas;

    ctx.drawImage(renderBodyCanvas, drawX, drawY, drawW, drawH);

    // Optional boonie hat overlay when user equips Jungle Boonie headgear
    if (p.hairId === 'boonie' && !p.hurtFlash && !isDead) {
      const hatOffsetY = isCrouch && usingDedicatedPose ? 4 : 6;
      ctx.fillStyle = outfit.tunicColor;
      ctx.strokeStyle = '#090d0b';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-10, drawY + hatOffsetY, 26, 4);
      ctx.strokeRect(-10, drawY + hatOffsetY, 26, 4);
      ctx.fillRect(-6, drawY + hatOffsetY - 5, 18, 6);
      ctx.strokeRect(-6, drawY + hatOffsetY - 5, 18, 6);
    }

    // Per-pose hand mount anchor & weapon angle so EVERY equipped weapon changes visibly on the hero!
    const isHighAimPose =
      usingDedicatedPose && (poseKey === 'heroCrouch' || poseKey === 'heroShootAim');
    let muzzleX = isHighAimPose
      ? drawX + drawW * 0.99
      : poseKey === 'heroShootRecoil' && usingDedicatedPose
      ? drawX + drawW * 0.98
      : drawX + drawW * 0.95;
    let muzzleY = isHighAimPose
      ? drawY + drawH * 0.27
      : poseKey === 'heroShootRecoil' && usingDedicatedPose
      ? drawY + drawH * 0.54
      : drawY + drawH * 0.51;

    if (activeWeaponSprite && !isDead && !isGrenade) {
      const weapCanvas = p.hurtFlash
        ? activeWeaponSprite.flashCanvas
        : p.skinId === 'tactical'
        ? activeWeaponSprite.canvas
        : getTintedSprite(activeWeaponSprite, skin.trimColor, 0.24);

      // Pose-specific weapon anchor (shoulder/chest/hands pivot) and barrel pitch
      const anchorX = isHighAimPose ? 8 : poseKey === 'heroJump' ? 5 : 4;
      const anchorY = isHighAimPose
        ? drawY + drawH * 0.29
        : poseKey === 'heroShootRecoil' && usingDedicatedPose
        ? drawY + drawH * 0.45
        : drawY + drawH * 0.43;
      const poseTilt = isHighAimPose
        ? 0
        : isRun || isWalk
        ? 0.06
        : poseKey === 'heroShootRecoil'
        ? 0.14
        : 0.1;

      // Weapon-specific visual size, grip offset, and muzzle barrel alignment
      let weapW = 54;
      let offsetX = -10;
      let offsetYRatio = -0.34;
      let barrelYRatio = 0.27;

      if (p.weaponId === 'pistol') {
        weapW = 24;
        offsetX = 11;
        offsetYRatio = -0.44;
        barrelYRatio = 0.24;
      } else if (p.weaponId === 'rifle') {
        weapW = 56;
        offsetX = -11;
        offsetYRatio = -0.36;
        barrelYRatio = 0.28;
      } else if (p.weaponId === 'shotgun') {
        weapW = 58;
        offsetX = -13;
        offsetYRatio = -0.4;
        barrelYRatio = 0.26;
      } else if (p.weaponId === 'mg') {
        weapW = 64;
        offsetX = -15;
        offsetYRatio = -0.4;
        barrelYRatio = 0.48;
      } else if (p.weaponId === 'rocket') {
        weapW = 68;
        offsetX = -24;
        offsetYRatio = -0.58;
        barrelYRatio = 0.44;
      }

      const weapH = weapW * (activeWeaponSprite.height / activeWeaponSprite.width);
      const weapKickX = -3.2 * kick;
      const weapKickAng = -0.055 * kick;
      const totalAngle = poseTilt + weapKickAng;

      ctx.save();
      ctx.translate(anchorX + weapKickX, anchorY);
      ctx.rotate(totalAngle);
      ctx.drawImage(weapCanvas, offsetX, weapH * offsetYRatio, weapW, weapH);
      ctx.restore();

      // Compute exact world-local muzzle tip from rotated weapon barrel end
      const localTipX = offsetX + weapW * 0.99;
      const localTipY = weapH * (offsetYRatio + barrelYRatio);
      const cosA = Math.cos(totalAngle);
      const sinA = Math.sin(totalAngle);
      muzzleX = anchorX + weapKickX + localTipX * cosA - localTipY * sinA;
      muzzleY = anchorY + localTipX * sinA + localTipY * cosA;
    }

    // Animated shooting VFX: 3-layer explosive muzzle blast, spark streaks, rising barrel smoke, and brass casing arc
    if (shootIntensity > 0.08 && !isDead && !isGrenade) {
      const smokeAlpha = Math.max(0, (1 - shootIntensity) * 0.42);
      if (smokeAlpha > 0.04) {
        ctx.save();
        ctx.fillStyle = `rgba(226, 232, 240, ${smokeAlpha})`;
        ctx.beginPath();
        ctx.arc(muzzleX + 6 + (1 - shootIntensity) * 10, muzzleY - (1 - shootIntensity) * 12, 4 + (1 - shootIntensity) * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Ejecting golden brass shell casing arcing upward from rifle chamber
      if (p.weaponId !== 'rocket' && shootIntensity > 0.25) {
        const ejectT = 1 - shootIntensity;
        const cx = muzzleX - 24 - ejectT * 18;
        const cy = muzzleY - 4 - Math.sin(ejectT * Math.PI) * 16;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ejectT * 9);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-3, -1.3, 6, 2.6);
        ctx.restore();
      }
    }

    if (p.muzzleFlash && !isDead && !isGrenade) {
      ctx.save();
      ctx.translate(muzzleX, muzzleY);
      const flashScale = p.weaponId === 'rocket' ? 1.65 : p.weaponId === 'shotgun' ? 1.45 : 1.18;
      const jitter = 0.92 + ((Math.floor(p.time * 40) % 3) * 0.1);
      ctx.scale(flashScale * jitter, flashScale * jitter);

      // Soft warm muzzle shock-ring glow
      ctx.fillStyle = 'rgba(251, 146, 60, 0.34)';
      ctx.beginPath();
      ctx.arc(8, 0, 14, 0, Math.PI * 2);
      ctx.fill();

      // Outer jagged orange fire crown
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(-2, -4);
      ctx.lineTo(14, -13);
      ctx.lineTo(10, -4);
      ctx.lineTo(27, 0);
      ctx.lineTo(10, 4);
      ctx.lineTo(14, 13);
      ctx.lineTo(-2, 4);
      ctx.closePath();
      ctx.fill();

      // Inner white-hot blast core
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.moveTo(0, -2.5);
      ctx.lineTo(12, -6);
      ctx.lineTo(9, -1);
      ctx.lineTo(20, 0);
      ctx.lineTo(9, 1.5);
      ctx.lineTo(11, 6);
      ctx.lineTo(0, 2.5);
      ctx.closePath();
      ctx.fill();

      // Crisp forward spark streaks
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(19, -6, 7, 1.8);
      ctx.fillRect(22, 4.5, 6, 1.8);
      ctx.restore();
    }

    ctx.restore();

    // Diegetic overhead reload progress gauge (unflipped so fill always reads left-to-right)
    if (isReload && !isDead) {
      const progress = p.reloadProgress ?? (p.time * 0.9) % 1;
      ctx.save();
      ctx.scale(p.facing, 1);
      const barW = 38;
      const barY = isCrouch ? -74 : -92;
      ctx.fillStyle = 'rgba(9, 13, 11, 0.82)';
      ctx.fillRect(-barW / 2 - 1, barY - 1, barW + 2, 7);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-barW / 2, barY, Math.max(2, barW * progress), 5);
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  if (isDead) {
    ctx.translate(0, -14);
    ctx.rotate(-Math.PI * 0.45);
  }

  const breath = Math.sin(p.time * 4.5) * 1.4;
  const stride = isRun ? Math.sin(p.walkCycle) : isWalk ? Math.sin(p.walkCycle * 0.85) * 0.65 : 0;
  const bodyY = isCrouch ? -30 : -44 + (isRun || isWalk ? Math.abs(stride) * -3.5 : breath);

  // Ground shadow
  if (!isDead) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, -2, 16, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fluttering traditional Cambodian checkered Krama scarf tail behind shoulder!
  const kramaWave1 = Math.sin(p.time * 10 + (isRun ? 2 : 0)) * (isRun ? 6 : 3);
  const kramaWave2 = Math.cos(p.time * 9) * (isRun ? 7 : 4);
  ctx.save();
  ctx.translate(-8, bodyY + 4);
  for (let seg = 0; seg < 4; seg++) {
    const sx = -seg * 6.5 - (isRun ? 4 : 0);
    const sy = seg * 1.8 + (seg % 2 === 0 ? kramaWave1 : kramaWave2) * 0.5;
    ctx.fillStyle = seg % 2 === 0 ? outfit.kramaPrimary : outfit.kramaSecondary;
    ctx.fillRect(sx - 6, sy, 7, 5);
    ctx.fillStyle = seg % 2 === 0 ? outfit.kramaSecondary : outfit.kramaPrimary;
    ctx.fillRect(sx - 6, sy + 5, 7, 4);
  }
  ctx.restore();

  // Legs & tactical combat boots
  const leftLegSwing = isJump ? -8 : stride * 12;
  const rightLegSwing = isJump ? 9 : -stride * 12;
  const legTopY = isCrouch ? -16 : -22;

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;

  // Back leg
  ctx.fillStyle = outfit.pantsColor;
  ctx.save();
  ctx.translate(-4, legTopY);
  ctx.rotate((leftLegSwing * Math.PI) / 180 * 2.2);
  ctx.fillRect(-5, 0, 10, isCrouch ? 12 : 18);
  ctx.fillStyle = '#1c1917'; // boot
  ctx.fillRect(-5, isCrouch ? 10 : 16, 13, 6);
  ctx.restore();

  // Front leg
  ctx.fillStyle = outfit.pantsColor;
  ctx.save();
  ctx.translate(4, legTopY);
  ctx.rotate((rightLegSwing * Math.PI) / 180 * 2.2);
  ctx.fillRect(-5, 0, 10, isCrouch ? 12 : 18);
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(-5, isCrouch ? 10 : 16, 13, 6);
  ctx.restore();

  // Torso (Khmer tactical tunic + armored vest + gold Angkor patch)
  ctx.fillStyle = p.hurtFlash ? '#ffffff' : outfit.tunicColor;
  ctx.fillRect(-11, bodyY, 22, 24);
  ctx.fillStyle = p.hurtFlash ? '#fecaca' : outfit.vestColor;
  ctx.fillRect(-10, bodyY + 2, 20, 19);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(-11, bodyY, 22, 24);

  // Chest magazine pouches & golden Angkor emblem
  ctx.fillStyle = outfit.accentGold;
  ctx.fillRect(2, bodyY + 5, 5, 4);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-8, bodyY + 13, 5, 7);
  ctx.fillRect(-1, bodyY + 13, 5, 7);

  // Woven Krama collar around neck
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? outfit.kramaPrimary : outfit.kramaSecondary;
    ctx.fillRect(-9 + i * 4.5, bodyY - 2, 4.5, 5);
  }

  // Head
  const headY = bodyY - 12;
  ctx.fillStyle = p.hurtFlash ? '#ffffff' : '#d28e5c';
  ctx.beginPath();
  ctx.arc(0, headY, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Determined eyes & brow
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(3, headY - 2, 3, 2.5);
  ctx.fillRect(1, headY - 5, 6, 1.8);

  // Hair & Headgear customization
  if (p.hairId === 'krama') {
    // Dark hair + iconic red-and-white checkered Krama headband
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(0, headY - 3, 10, Math.PI, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 === 0 ? outfit.kramaPrimary : outfit.kramaSecondary;
      ctx.fillRect(-10 + i * 4, headY - 7, 4, 4);
    }
  } else if (p.hairId === 'boonie') {
    // Jungle patrol boonie hat with Krama band
    ctx.fillStyle = outfit.tunicColor;
    ctx.fillRect(-15, headY - 7, 30, 3.5);
    ctx.fillRect(-10, headY - 14, 20, 8);
    ctx.fillStyle = outfit.kramaPrimary;
    ctx.fillRect(-10, headY - 9, 20, 2.5);
  } else {
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(-1, headY - 3, 10, Math.PI * 0.9, Math.PI * 2.05);
    ctx.fill();
  }

  // Arms & Weapon
  const recoilX = p.muzzleFlash ? -4 : 0;
  ctx.save();
  if (isVictory) {
    // Heroic raised-fist / weapon salute
    ctx.translate(4, bodyY + 4);
    ctx.rotate(-0.85);
  } else if (p.anim === 'grenade') {
    ctx.translate(4, bodyY + 6);
    ctx.rotate(-0.55);
  } else {
    ctx.translate(4 + recoilX, bodyY + 9);
  }

  // Front arm sleeve
  ctx.fillStyle = outfit.tunicColor;
  ctx.fillRect(-6, -3, 13, 7);
  ctx.fillStyle = '#d28e5c';
  ctx.fillRect(6, -2, 5, 5);

  // Weapon silhouette matching active weapon
  drawHeroWeapon(ctx, p.weaponId, skin.bodyColor, skin.trimColor, p.muzzleFlash);
  ctx.restore();

  ctx.restore();
}

function drawHeroWeapon(
  ctx: CanvasRenderingContext2D,
  weaponId: WeaponId,
  bodyColor: string,
  trimColor: string,
  muzzleFlash: boolean
): void {
  let barrelEnd = 22;
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;

  if (weaponId === 'pistol') {
    ctx.fillRect(6, -4, 14, 5);
    ctx.fillRect(7, 0, 5, 6);
    ctx.fillStyle = trimColor;
    ctx.fillRect(8, -3, 9, 2);
    barrelEnd = 21;
  } else if (weaponId === 'rifle') {
    ctx.fillRect(-2, -4, 28, 6);
    ctx.fillRect(10, 2, 5, 8);
    ctx.fillStyle = trimColor;
    ctx.fillRect(2, -3, 16, 2.5);
    barrelEnd = 27;
  } else if (weaponId === 'shotgun') {
    ctx.fillRect(-3, -4, 29, 6);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-5, -3, 9, 6);
    ctx.fillStyle = trimColor;
    ctx.fillRect(9, 1, 10, 3);
    barrelEnd = 27;
  } else if (weaponId === 'mg') {
    ctx.fillRect(-5, -6, 34, 9);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(8, 3, 9, 8);
    ctx.fillStyle = trimColor;
    ctx.fillRect(0, -4, 22, 3);
    barrelEnd = 30;
  } else {
    // Naga RPG-7 Rocket Launcher
    ctx.fillRect(-10, -7, 38, 9);
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(28, -9);
    ctx.lineTo(36, -2.5);
    ctx.lineTo(28, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = trimColor;
    ctx.fillRect(-13, -8, 5, 11);
    barrelEnd = 36;
  }

  if (muzzleFlash) {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(barrelEnd, -2);
    ctx.lineTo(barrelEnd + 14, -8);
    ctx.lineTo(barrelEnd + 10, -2);
    ctx.lineTo(barrelEnd + 16, 2);
    ctx.lineTo(barrelEnd + 9, 7);
    ctx.lineTo(barrelEnd, 2);
    ctx.closePath();
    ctx.fill();
  }
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyEntity, t: number): void {
  ctx.save();
  const flash = e.hitFlashTimer > 0;
  const cx = e.x + e.w / 2;
  const bottomY = e.y + e.h;

  // Telegraph sightline or windup warning before heavy/boss attack
  if (e.aiState === 'windup') {
    ctx.save();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
    ctx.lineWidth = e.isBoss ? 3 : 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(cx, e.y + e.h * 0.4);
    ctx.lineTo(e.telegraphTargetX, e.telegraphTargetY);
    ctx.stroke();
    ctx.fillStyle = 'rgba(239, 68, 68, 0.32)';
    ctx.beginPath();
    ctx.arc(cx, e.y - 12, 7 + Math.sin(t * 28) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.translate(cx, bottomY);
  if (e.aiState === 'ko') {
    ctx.globalAlpha = Math.max(0.15, e.koTimer / (e.isBoss ? 0.9 : 0.36));
    if (!e.isBoss) ctx.rotate(e.facing * -0.9);
  }
  ctx.scale(e.facing, 1);

  if (e.isBoss) {
    drawBossSprite(ctx, e, flash, t);
  } else if (e.type === 'drone') {
    const droneFrames: SpriteKey[] = ['droneIdle', 'droneHover1', 'droneIdle', 'droneHover2'];
    const frameIdx = Math.floor(t * 9 + e.x * 0.01) % droneFrames.length;
    const droneSprite = getGameSprite(droneFrames[frameIdx]) ?? getGameSprite('droneIdle');
    const hoverBob = Math.sin(t * 7 + e.x * 0.02) * 3;
    const justFired = e.attackCooldown > 1.7 && e.aiState !== 'ko';

    if (droneSprite) {
      const drawSize = 74;
      const imgCanvas = flash ? droneSprite.flashCanvas : droneSprite.canvas;
      ctx.drawImage(
        imgCanvas,
        -drawSize / 2,
        -e.h * 0.5 - drawSize * 0.5 + hoverBob,
        drawSize,
        drawSize
      );
      // Underslung turret muzzle flash when the drone fires
      if (justFired) {
        const mx = 27;
        const my = -e.h * 0.5 + 14 + hoverBob;
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(mx - 2, my - 3);
        ctx.lineTo(mx + 14, my - 6);
        ctx.lineTo(mx + 11, my);
        ctx.lineTo(mx + 15, my + 5);
        ctx.lineTo(mx - 2, my + 3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(mx + 5, my, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = flash ? '#ffffff' : '#334155';
      ctx.fillRect(-18, -24 + hoverBob, 36, 16);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(8, -16 + hoverBob, 4.5, 0, Math.PI * 2);
      ctx.fill();
      const rotorW = 14 + Math.sin(t * 45) * 6;
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-18 - rotorW / 2, -29 + hoverBob, rotorW, 3);
      ctx.fillRect(18 - rotorW / 2, -29 + hoverBob, rotorW, 3);
    }
  } else {
    // Illustrated humanoid enemy variants using articulated upper/lower HD raider sprite
    const enemySprite = getGameSprite('enemyRaider');
    if (enemySprite) {
      const targetH =
        e.type === 'heavy' ? 92 : e.type === 'armored' ? 82 : e.type === 'scout' ? 72 : 78;
      const drawW = targetH * (enemySprite.width / enemySprite.height);
      const moving = Math.abs(e.vx) > 12 && e.aiState !== 'ko';
      const strideSin = moving ? Math.sin(e.walkCycle) : 0;
      const strideBounce = moving ? Math.abs(strideSin) * 3.8 : Math.sin(t * 3.6 + e.x) * 0.8;
      const attacking = e.aiState === 'attack' && e.aiTimer < 0.14;
      const recoil = attacking ? -3.5 : 0;

      // Ground shadow
      if (e.aiState !== 'ko') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
        ctx.beginPath();
        ctx.ellipse(0, -2, drawW * 0.32, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      let imgCanvas = enemySprite.canvas;
      if (flash) {
        imgCanvas = enemySprite.flashCanvas;
      } else if (e.type === 'scout') {
        imgCanvas = getTintedSprite(enemySprite, '#b91c1c', 0.28);
      } else if (e.type === 'armored') {
        imgCanvas = getTintedSprite(enemySprite, '#1e3a5f', 0.28);
      } else if (e.type === 'heavy') {
        imgCanvas = getTintedSprite(enemySprite, '#450a0a', 0.34);
      }

      const drawX = -drawW * 0.45;
      const splitRatio = 0.57;
      const srcUpperH = Math.round(enemySprite.height * (splitRatio + 0.03));
      const srcLowerY = Math.round(enemySprite.height * splitRatio);
      const srcLowerH = enemySprite.height - srcLowerY;
      const dstUpperH = targetH * (splitRatio + 0.03);
      const dstLowerY = -targetH * (1 - splitRatio);
      const dstLowerH = targetH * (1 - splitRatio);

      // Articulated lower legs (shear & step bob while patrolling/chasing)
      ctx.save();
      ctx.translate(0, dstLowerY);
      if (moving) {
        ctx.transform(1, 0, strideSin * 0.22, 1, 0, -Math.abs(strideSin) * 1.5);
      }
      ctx.drawImage(
        imgCanvas,
        0,
        srcLowerY,
        enemySprite.width,
        srcLowerH,
        drawX,
        0,
        drawW,
        dstLowerH
      );
      ctx.restore();

      // Upper torso + aiming weapon
      ctx.save();
      ctx.translate(recoil, -strideBounce);
      if (moving) {
        ctx.rotate(0.045 + strideSin * 0.025);
      }
      ctx.drawImage(
        imgCanvas,
        0,
        0,
        enemySprite.width,
        srcUpperH,
        drawX,
        -targetH,
        drawW,
        dstUpperH
      );

      // Front riot shield overlay for Armored Shield Trooper
      if (e.shielded) {
        ctx.fillStyle = flash ? '#ffffff' : '#475569';
        ctx.strokeStyle = '#090d0b';
        ctx.lineWidth = 2.2;
        ctx.fillRect(14, -targetH * 0.78, 10, targetH * 0.56);
        ctx.strokeRect(14, -targetH * 0.78, 10, targetH * 0.56);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(16, -targetH * 0.62, 6, 12);
      }

      // Oversized rotary barrel accent for Heavy Gunner
      if (e.type === 'heavy' && !flash) {
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = '#090d0b';
        ctx.lineWidth = 1.8;
        ctx.fillRect(18, -targetH * 0.56, 22, 10);
        ctx.strokeRect(18, -targetH * 0.56, 22, 10);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(34, -targetH * 0.53, 5, 4);
      }

      // Crisp enemy muzzle flash when firing
      if (attacking && e.aiState !== 'ko') {
        const emx = drawX + drawW * 0.94;
        const emy = -targetH * 0.5;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(emx, emy - 3);
        ctx.lineTo(emx + 15, emy - 7);
        ctx.lineTo(emx + 11, emy);
        ctx.lineTo(emx + 17, emy + 3);
        ctx.lineTo(emx, emy + 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(emx + 5, emy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      // Fallback humanoid enemy while sprite decodes
      const stride = Math.sin(e.walkCycle) * 8;
      const bodyColors: Record<string, { body: string; helmet: string; gun: string }> = {
        soldier: { body: '#57534e', helmet: '#292524', gun: '#1f2937' },
        scout: { body: '#991b1b', helmet: '#450a0a', gun: '#f97316' },
        armored: { body: '#334155', helmet: '#0f172a', gun: '#475569' },
        heavy: { body: '#3f3f46', helmet: '#7f1d1d', gun: '#18181b' },
      };
      const col = bodyColors[e.type] || bodyColors.soldier;
      const hScale = e.type === 'heavy' ? 1.15 : e.type === 'scout' ? 0.92 : 1.0;
      ctx.scale(hScale, hScale);

      ctx.fillStyle = '#1c1917';
      ctx.fillRect(-7 + stride * 0.4, -20, 7, 20);
      ctx.fillRect(1 - stride * 0.4, -20, 7, 20);

      ctx.fillStyle = flash ? '#ffffff' : col.body;
      ctx.fillRect(-12, -44, 24, 25);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-12, -44, 24, 25);

      ctx.fillStyle = '#c28b60';
      ctx.beginPath();
      ctx.arc(0, -51, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col.helmet;
      ctx.beginPath();
      ctx.arc(0, -53, 9.5, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(2, -53, 5, 2.5);

      ctx.fillStyle = col.gun;
      ctx.fillRect(4, -36, e.type === 'heavy' ? 26 : 18, e.type === 'heavy' ? 8 : 5);
      if (e.shielded) {
        ctx.fillStyle = flash ? '#ffffff' : '#64748b';
        ctx.fillRect(13, -48, 7, 38);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(14, -36, 5, 8);
      }
    }
  }

  ctx.restore();

  // Enemy health bar (for wounded non-bosses)
  if (!e.isBoss && e.hp > 0 && e.hp < e.maxHp && e.aiState !== 'ko') {
    const bw = Math.max(32, e.w);
    const bx = cx - bw / 2;
    const by = e.y - 10;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(bx, by, bw, 5);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(bx + 1, by + 1, (bw - 2) * (e.hp / e.maxHp), 3);
  }
}

function drawBossSprite(
  ctx: CanvasRenderingContext2D,
  e: EnemyEntity,
  flash: boolean,
  t: number
): void {
  const hw = e.w / 2;
  const phaseGlow = e.phase === 2 ? '#ef4444' : '#f59e0b';
  const justFired =
    e.aiState !== 'ko' &&
    e.attackCooldown > (e.type === 'boss_gunship' ? (e.phase === 2 ? 1.0 : 1.44) : e.phase === 2 ? 1.1 : 1.6);

  const bossSpriteKey: SpriteKey =
    e.type === 'boss_apc'
      ? 'bossApc'
      : e.type === 'boss_gunship'
      ? 'bossGunship'
      : e.type === 'boss_temple'
      ? 'bossTemple'
      : e.type === 'boss_tank'
      ? 'bossTank'
      : 'bossWarlord';

  const bossSprite = getGameSprite(bossSpriteKey);
  if (bossSprite) {
    const isAerial = e.type === 'boss_gunship';
    const isWalker = e.type === 'boss_temple' || e.type === 'boss_warlord';

    let drawW: number;
    let drawH: number;
    if (isWalker) {
      drawH = e.h * 1.38;
      drawW = drawH * (bossSprite.width / bossSprite.height);
    } else if (isAerial) {
      drawW = e.w * 1.6;
      drawH = drawW * (bossSprite.height / bossSprite.width);
    } else {
      drawW = e.w * 1.46;
      drawH = drawW * (bossSprite.height / bossSprite.width);
    }

    const motionY = isAerial
      ? Math.sin(t * 5.2) * 5.5
      : isWalker
      ? -Math.abs(Math.sin(e.walkCycle)) * 4.5
      : Math.sin(t * 24) * 1.25;

    // Ground contact shadow (only for grounded bosses)
    if (!isAerial) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
      ctx.beginPath();
      ctx.ellipse(0, -2, drawW * 0.4, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    let spriteCanvas = bossSprite.canvas;
    if (flash) {
      spriteCanvas = bossSprite.flashCanvas;
    } else if (e.phase === 2) {
      spriteCanvas = getTintedSprite(bossSprite, '#dc2626', 0.16);
    }

    ctx.save();
    if (isAerial) {
      // Slight dynamic attack pitch tilt for Iron Wasp Gunship
      ctx.translate(0, -e.h * 0.5 + motionY);
      ctx.rotate(0.045 + Math.sin(t * 3.4) * 0.03);
      ctx.drawImage(spriteCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
    } else {
      ctx.drawImage(spriteCanvas, -drawW / 2, -drawH + 5 + motionY, drawW, drawH);
    }

    // Phase 2 reactor/overdrive pulse aura
    if (e.phase === 2 && !flash) {
      const auraX = isAerial ? drawW * 0.12 : 0;
      const auraY = isAerial ? 0 : -drawH * 0.56 + motionY;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
      ctx.beginPath();
      ctx.arc(auraX, auraY, 18 + Math.sin(t * 14) * 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp weapon barrel muzzle flash when boss fires a salvo
    if (justFired) {
      const mx = isAerial
        ? drawW * 0.48
        : isWalker
        ? drawW * 0.48
        : drawW * 0.46;
      const my = isAerial
        ? drawH * 0.28
        : isWalker
        ? -drawH * 0.44 + motionY
        : e.type === 'boss_apc'
        ? -drawH * 0.72 + motionY
        : -drawH * 0.64 + motionY;

      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(mx - 4, my - 7);
      ctx.lineTo(mx + 22, my - 14);
      ctx.lineTo(mx + 16, my - 2);
      ctx.lineTo(mx + 30, my);
      ctx.lineTo(mx + 16, my + 4);
      ctx.lineTo(mx + 22, my + 14);
      ctx.lineTo(mx - 4, my + 7);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(mx + 9, my, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  // Lightweight fallback silhouette while boss sprite decodes
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  ctx.fillStyle = flash ? '#ffffff' : '#334155';
  ctx.fillRect(-hw + 6, -e.h + 8, e.w - 12, e.h - 12);
  ctx.strokeRect(-hw + 6, -e.h + 8, e.w - 12, e.h - 12);
  ctx.fillStyle = phaseGlow;
  ctx.beginPath();
  ctx.arc(0, -e.h * 0.5, 14, 0, Math.PI * 2);
  ctx.fill();
}

const BOOM_FRAMES: SpriteKey[] = ['boom1', 'boom2', 'boom3', 'boom4', 'boom5', 'boom6'];

function drawParticles(ctx: CanvasRenderingContext2D, sim: WorldSim): void {
  for (const p of sim.particles) {
    if (!p.active) continue;
    ctx.save();
    if (p.kind === 'boom') {
      const progress = Math.max(0, Math.min(0.999, 1 - p.life / p.maxLife));
      const frameKey = BOOM_FRAMES[Math.min(BOOM_FRAMES.length - 1, Math.floor(progress * BOOM_FRAMES.length))];
      const boomSprite = getGameSprite(frameKey);
      ctx.globalAlpha = progress < 0.82 ? 1 : Math.max(0, (1 - progress) / 0.18);
      if (boomSprite) {
        const size = p.size * (0.94 + progress * 0.14);
        ctx.drawImage(boomSprite.canvas, p.x - size * 0.5, p.y - size * 0.58, size, size);
      } else {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.35 * (1 - progress * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      continue;
    }

    ctx.globalAlpha = p.alpha;
    if (p.kind === 'ring') {
      const progress = 1 - p.life / p.maxLife;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1, 5 * p.alpha);
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(4, p.size * progress), 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'text' && p.text) {
      ctx.font = '800 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#090d0b';
      ctx.lineWidth = 3;
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    } else if (p.kind === 'casing') {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 4, 2);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

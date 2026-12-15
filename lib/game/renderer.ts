import { OUTFITS } from './outfits';
import { WorldSim } from './rules';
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
import { WEAPON_SKINS } from './weapons';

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
    drawPlatform(ctx, plat, pal);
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

  // Grenades
  for (const g of sim.grenades) {
    if (!g.active) continue;
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.rotation);
    ctx.fillStyle = '#365314';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = g.fuseTimer < 0.35 ? '#ef4444' : '#facc15';
    ctx.fillRect(-2.5, -10, 5, 4.5);
    ctx.restore();
  }

  // Projectiles with bright arcade tracer streaks
  for (const p of sim.projectiles) {
    if (!p.active) continue;
    ctx.save();
    const ang = Math.atan2(p.vy, p.vx);
    ctx.translate(p.x, p.y);
    ctx.rotate(ang);
    if (p.isRocket) {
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

function drawPlatform(ctx: CanvasRenderingContext2D, p: PlatformDef, pal: ThemePalette): void {
  if (p.kind === 'ground') {
    ctx.fillStyle = pal.groundBody;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    // Rich topsoil band + brighter highlight rim
    ctx.fillStyle = pal.groundTop;
    ctx.fillRect(p.x, p.y, p.w, 15);
    ctx.fillStyle = 'rgba(254, 243, 199, 0.18)';
    ctx.fillRect(p.x, p.y, p.w, 3);
    // Subsoil stone strata & grass tufts
    for (let x = p.x; x < p.x + p.w; x += 48) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.fillRect(x + 8, p.y + 23, 24, 9);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(x + 36, p.y + 38, 18, 6);
      // Small grass blades along terrain surface
      ctx.fillStyle = pal.groundTop;
      ctx.beginPath();
      ctx.moveTo(x + 14, p.y);
      ctx.lineTo(x + 17, p.y - 6);
      ctx.lineTo(x + 21, p.y);
      ctx.lineTo(x + 24, p.y - 5);
      ctx.lineTo(x + 27, p.y);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }

  if (p.kind === 'bridge') {
    // Bamboo/wood Cambodian walkway with lashed rope ties
    ctx.fillStyle = '#78350f';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(p.x, p.y, p.w, 6);
    ctx.fillStyle = '#451a03';
    for (let x = p.x + 12; x < p.x + p.w - 10; x += 26) {
      ctx.fillRect(x, p.y, 4, p.h);
    }
    ctx.strokeStyle = '#291506';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
  } else if (p.kind === 'stone') {
    ctx.fillStyle = '#6b6352';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#b5ab90';
    ctx.fillRect(p.x, p.y, p.w, 6);
    ctx.fillStyle = '#3f5a38';
    ctx.fillRect(p.x + 10, p.y, 26, 4);
    ctx.strokeStyle = '#3f3a2e';
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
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
  const bounce = v.rescued ? Math.abs(Math.sin(t * 10)) * 7 : 0;
  ctx.translate(v.x, v.y - bounce);

  // Villager figure in traditional Cambodian sarong & krama
  ctx.fillStyle = '#7c2d12'; // sarong
  ctx.fillRect(10, 28, 16, 24);
  ctx.fillStyle = '#f8fafc'; // shirt
  ctx.fillRect(9, 14, 18, 16);
  ctx.fillStyle = '#b91c1c'; // red krama sash
  ctx.fillRect(10, 14, 16, 4);
  // Head
  ctx.fillStyle = '#d99b66';
  ctx.beginPath();
  ctx.arc(18, 8, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(11, 1, 14, 5);

  if (!v.rescued) {
    // Bamboo cage bars
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, -4, 36, 58);
    for (let bx = 9; bx < 36; bx += 9) {
      ctx.beginPath();
      ctx.moveTo(bx, -4);
      ctx.lineTo(bx, 54);
      ctx.stroke();
    }
    // Help indicator
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HELP!', 18, -10 + Math.sin(t * 6) * 3);
  } else {
    // Raised cheering arms
    ctx.strokeStyle = '#d99b66';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(9, 18);
    ctx.lineTo(2, 6);
    ctx.moveTo(27, 18);
    ctx.lineTo(34, 6);
    ctx.stroke();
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
    ctx.fillStyle = '#4d7c0f';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.fillRect(-3, -11, 6, 4);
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
    muzzleFlash: hero.shootAnimTimer > 0.1,
    hurtFlash: hero.hurtTimer > 0.12,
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
  hurtFlash: boolean;
  time: number;
}

export function drawKhmerHero(ctx: CanvasRenderingContext2D, p: HeroRenderParams): void {
  const outfit = OUTFITS[p.outfitId] || OUTFITS.ranger;
  const skin = WEAPON_SKINS[p.skinId] || WEAPON_SKINS.tactical;

  ctx.save();
  ctx.translate(p.cx, p.bottomY);
  ctx.scale(p.facing * p.scaleX, p.scaleY);

  const isCrouch = p.anim === 'crouch' || p.anim === 'crouch_shoot';
  const isRun = p.anim === 'run';
  const isJump = p.anim === 'jump' || p.anim === 'fall';
  const isDead = p.anim === 'death';
  const isVictory = p.anim === 'victory';

  if (isDead) {
    ctx.translate(0, -14);
    ctx.rotate(-Math.PI * 0.45);
  }

  const breath = Math.sin(p.time * 4.5) * 1.4;
  const stride = isRun ? Math.sin(p.walkCycle) : 0;
  const bodyY = isCrouch ? -30 : -44 + (isRun ? Math.abs(stride) * -3.5 : breath);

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
    ctx.fillStyle = flash ? '#ffffff' : '#334155';
    ctx.fillRect(-18, -24, 36, 16);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(8, -16, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Spinning rotors
    const rotorW = 14 + Math.sin(t * 45) * 6;
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-18 - rotorW / 2, -29, rotorW, 3);
    ctx.fillRect(18 - rotorW / 2, -29, rotorW, 3);
  } else {
    // Humanoid enemy variants (distinct silhouette + palette)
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

    // Legs
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(-7 + stride * 0.4, -20, 7, 20);
    ctx.fillRect(1 - stride * 0.4, -20, 7, 20);

    // Torso
    ctx.fillStyle = flash ? '#ffffff' : col.body;
    ctx.fillRect(-12, -44, 24, 25);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-12, -44, 24, 25);

    // Head & helmet
    ctx.fillStyle = '#c28b60';
    ctx.beginPath();
    ctx.arc(0, -51, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = col.helmet;
    ctx.beginPath();
    ctx.arc(0, -53, 9.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(2, -53, 5, 2.5); // visor

    // Weapon / Shield
    ctx.fillStyle = col.gun;
    ctx.fillRect(4, -36, e.type === 'heavy' ? 26 : 18, e.type === 'heavy' ? 8 : 5);
    if (e.shielded) {
      ctx.fillStyle = flash ? '#ffffff' : '#64748b';
      ctx.fillRect(13, -48, 7, 38);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(14, -36, 5, 8);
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
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;

  if (e.type === 'boss_gunship') {
    // Iron Wasp Attack Gunship
    ctx.fillStyle = flash ? '#ffffff' : '#334155';
    ctx.beginPath();
    ctx.moveTo(-hw + 12, -48);
    ctx.lineTo(hw - 6, -34);
    ctx.lineTo(hw - 20, -10);
    ctx.lineTo(-hw + 16, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cockpit glass
    ctx.fillStyle = phaseGlow;
    ctx.fillRect(14, -40, 32, 16);
    // Main rotor
    const rw = 65 + Math.sin(t * 50) * 18;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-rw, -66, rw * 2, 5);
    ctx.fillRect(-4, -64, 8, 18);
  } else if (e.type === 'boss_temple' || e.type === 'boss_warlord') {
    // Towering Stone Colossus or Iron Warlord Dreadnought Mech
    const primary = e.type === 'boss_temple' ? '#78716c' : '#27272a';
    const trim = e.type === 'boss_temple' ? '#eab308' : '#dc2626';
    const step = Math.sin(e.walkCycle) * 6;
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(-38, -42 + step, 24, 42 - step);
    ctx.fillRect(14, -42 - step, 24, 42 + step);

    ctx.fillStyle = flash ? '#ffffff' : primary;
    ctx.fillRect(-hw + 14, -e.h + 24, e.w - 28, e.h - 62);
    ctx.strokeRect(-hw + 14, -e.h + 24, e.w - 28, e.h - 62);

    // Shoulder armor & Angkor/Warlord crown
    ctx.fillStyle = trim;
    ctx.fillRect(-hw + 4, -e.h + 18, 28, 22);
    ctx.fillRect(hw - 32, -e.h + 18, 28, 22);
    ctx.fillRect(-20, -e.h + 4, 40, 20);

    // Glowing core reactor
    ctx.fillStyle = phaseGlow;
    ctx.beginPath();
    ctx.arc(0, -e.h + 62, 13 + Math.sin(t * 10) * 2, 0, Math.PI * 2);
    ctx.fill();

    // Heavy cannon arm
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(hw - 16, -e.h + 46, 38, 16);
  } else {
    // Raider APC / Obsidian Siege Tank
    const hull = e.type === 'boss_tank' ? '#1e293b' : '#3f4d36';
    // Treads / wheels
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-hw + 8, -24, e.w - 16, 24);
    ctx.fillStyle = '#475569';
    for (let wx = -hw + 20; wx <= hw - 20; wx += 28) {
      ctx.beginPath();
      ctx.arc(wx, -12, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    // Armored hull
    ctx.fillStyle = flash ? '#ffffff' : hull;
    ctx.fillRect(-hw + 4, -64, e.w - 8, 42);
    ctx.strokeRect(-hw + 4, -64, e.w - 8, 42);
    // Turret & heavy barrel
    ctx.fillStyle = flash ? '#fecaca' : '#27272a';
    ctx.fillRect(-34, -e.h + 4, 68, 30);
    ctx.strokeRect(-34, -e.h + 4, 68, 30);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(28, -e.h + 12, 54, 11);
    ctx.fillStyle = phaseGlow;
    ctx.fillRect(-10, -e.h + 12, 20, 10);
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, sim: WorldSim): void {
  for (const p of sim.particles) {
    if (!p.active) continue;
    ctx.save();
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

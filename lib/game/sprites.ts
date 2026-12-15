import villagerImg from '@/src/assets/images/cambodian_villager_character_1797329361985.jpg';
import enemyRaiderImg from '@/src/assets/images/enemy_raider_character_1797329363518.jpg';
import heroCrouchImg from '@/src/assets/images/hero_crouch_1797333613263.jpg';
import heroDeathImg from '@/src/assets/images/hero_death_1797333617314.jpg';
import heroGrenadeImg from '@/src/assets/images/hero_grenade_1797333614002.jpg';
import heroJumpImg from '@/src/assets/images/hero_jump_1797333610732.jpg';
import heroRunAImg from '@/src/assets/images/hero_run_a_1797333609957.jpg';
import heroRunBImg from '@/src/assets/images/hero_run_b_1797333623802.jpg';
import heroShootAimImg from '@/src/assets/images/hero_shoot_aim_1797334707476.jpg';
import heroShootRecoilImg from '@/src/assets/images/hero_shoot_recoil_1797334707744.jpg';
import khmerHeroImg from '@/src/assets/images/khmer_hero_body_1797329360022.jpg';
import khmerRocketImg from '@/src/assets/images/khmer_gun_rocket_1797329360548.jpg';
import { WeaponId, WeaponSkinId } from './types';
import { WEAPON_SKINS } from './weapons';

export type SpriteKey =
  | 'hero'
  | 'heroRunA'
  | 'heroRunB'
  | 'heroJump'
  | 'heroCrouch'
  | 'heroGrenade'
  | 'heroDeath'
  | 'heroShootAim'
  | 'heroShootRecoil'
  | 'pistol'
  | 'rifle'
  | 'shotgun'
  | 'mg'
  | 'rocket'
  | 'rocketAmmo'
  | 'grenade'
  | 'enemyRaider'
  | 'villager'
  | 'droneIdle'
  | 'droneHover1'
  | 'droneHover2'
  | 'bossApc'
  | 'bossGunship'
  | 'bossTemple'
  | 'bossTank'
  | 'bossWarlord'
  | 'boom1'
  | 'boom2'
  | 'boom3'
  | 'boom4'
  | 'boom5'
  | 'boom6';

export type StageBgKey = 'angkorJungle' | 'sunsetStage';

const STAGE_BG_SOURCES: Record<StageBgKey, string> = {
  angkorJungle: '/assets/aistudio/Misty_Angkor_Jungle_Ruins_d1b3aa67.png',
  sunsetStage: '/assets/aistudio/Sunset_Jungle_Platformer_Stage_3b48df27.png',
};

const stageBgCache = new Map<StageBgKey, HTMLImageElement>();
const loadingStageBgs = new Set<StageBgKey>();

export interface ProcessedSprite {
  canvas: HTMLCanvasElement;
  flashCanvas: HTMLCanvasElement;
  width: number;
  height: number;
  tinted: Map<string, HTMLCanvasElement>;
}

interface SpriteSourceDef {
  src: string;
  maxDim: number;
  flipX?: boolean;
  noCrop?: boolean;
  crop?: { sx: number; sy: number; sw: number; sh: number };
}

const SPRITE_SOURCES: Record<SpriteKey, SpriteSourceDef> = {
  hero: {
    src: khmerHeroImg.src,
    maxDim: 320,
  },
  heroRunA: {
    src: heroRunAImg.src,
    maxDim: 300,
  },
  heroRunB: {
    src: heroRunBImg.src,
    maxDim: 300,
  },
  heroJump: {
    src: heroJumpImg.src,
    maxDim: 300,
  },
  heroCrouch: {
    src: heroCrouchImg.src,
    maxDim: 300,
  },
  heroGrenade: {
    src: heroGrenadeImg.src,
    maxDim: 300,
  },
  heroDeath: {
    src: heroDeathImg.src,
    maxDim: 300,
  },
  heroShootAim: {
    src: heroShootAimImg.src,
    maxDim: 300,
  },
  heroShootRecoil: {
    src: heroShootRecoilImg.src,
    maxDim: 300,
  },
  pistol: {
    src: '/assets/aistudio/Gemini_Generated_Image_xor4pcxor4pcxor4_70a42463.png',
    maxDim: 260,
  },
  rifle: {
    src: '/assets/aistudio/Gemini_Generated_Image_xor4pcxor4pcxor4__1__c8932c77.png',
    maxDim: 320,
  },
  shotgun: {
    src: '/assets/aistudio/Gemini_Generated_Image_xor4pcxor4pcxor4__2__82ae6cf6.png',
    maxDim: 320,
  },
  mg: {
    src: '/assets/aistudio/Gemini_Generated_Image_xor4pcxor4pcxor4__3__481accde.png',
    maxDim: 340,
  },
  rocket: {
    src: khmerRocketImg.src,
    maxDim: 320,
    flipX: true, // Original faces left; flip horizontally so barrel points right
  },
  rocketAmmo: {
    src: '/assets/aistudio/Gemini_Generated_Image_xor4pcxor4pcxor4__5__f8501235.png',
    maxDim: 220,
  },
  grenade: {
    src: '/assets/aistudio/Gemini_Generated_Image_xor4pcxor4pcxor4__4__ad673d3a.png',
    maxDim: 200,
  },
  enemyRaider: {
    src: enemyRaiderImg.src,
    maxDim: 320,
  },
  villager: {
    src: villagerImg.src,
    maxDim: 320,
    // Crop strictly to the large centerpiece villager, removing border thumbnails
    crop: { sx: 0.24, sy: 0.08, sw: 0.54, sh: 0.77 },
  },
  // Recon Drone 3-frame hover cycle (natively faces left -> flipX normalizes to +X right)
  droneIdle: {
    src: '/assets/aistudio/recon_drone_01_idle_41d49a5f.png',
    maxDim: 160,
    flipX: true,
    noCrop: true,
  },
  droneHover1: {
    src: '/assets/aistudio/recon_drone_02_hover1_3f799b68.png',
    maxDim: 160,
    flipX: true,
    noCrop: true,
  },
  droneHover2: {
    src: '/assets/aistudio/recon_drone_03_hover2_6ae21066.png',
    maxDim: 160,
    flipX: true,
    noCrop: true,
  },
  // All 5 Mission Bosses (natively face left -> flipX normalizes to +X right)
  bossApc: {
    src: '/assets/aistudio/boss_01_raider_jungle_apc_79ba761c.png',
    maxDim: 400,
    flipX: true,
  },
  bossGunship: {
    src: '/assets/aistudio/boss_02_iron_wasp_gunship_3c7cf3d5.png',
    maxDim: 400,
    flipX: true,
  },
  bossTemple: {
    src: '/assets/aistudio/boss_03_bayon_stone_colossus_6ad480e3.png',
    maxDim: 400,
    flipX: true,
  },
  bossTank: {
    src: '/assets/aistudio/boss_04_obsidian_siege_tank_56e5753f.png',
    maxDim: 400,
    flipX: true,
  },
  bossWarlord: {
    src: '/assets/aistudio/boss_05_iron_warlord_dreadnought_6ec9cea6.png',
    maxDim: 400,
    flipX: true,
  },
  // 6-frame animated pixel-art explosion sequence (noCrop preserves natural expansion registration)
  boom1: {
    src: '/assets/aistudio/boom_01_a2b11776.png',
    maxDim: 220,
    noCrop: true,
  },
  boom2: {
    src: '/assets/aistudio/boom_02_8933a71d.png',
    maxDim: 220,
    noCrop: true,
  },
  boom3: {
    src: '/assets/aistudio/boom_03_990e404d.png',
    maxDim: 220,
    noCrop: true,
  },
  boom4: {
    src: '/assets/aistudio/boom_04_cd05fc66.png',
    maxDim: 220,
    noCrop: true,
  },
  boom5: {
    src: '/assets/aistudio/boom_05_f331d6c6.png',
    maxDim: 220,
    noCrop: true,
  },
  boom6: {
    src: '/assets/aistudio/boom_06_0e52aded.png',
    maxDim: 220,
    noCrop: true,
  },
};

const spriteCache = new Map<SpriteKey, ProcessedSprite>();
const loadingKeys = new Set<SpriteKey>();
const listeners = new Set<() => void>();

export function onSpritesReady(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function notifyListeners(): void {
  listeners.forEach((cb) => cb());
}

/**
 * Removes exterior pure-white background using 4-edge BFS flood fill so interior
 * white elements (Krama checkered squares, eyes, villager shirt) remain 100% intact.
 * Then tightly crops to opaque bounds and builds a white arcade hit-flash silhouette.
 */
function processImageToTransparentSprite(
  img: HTMLImageElement,
  def: SpriteSourceDef
): ProcessedSprite | null {
  if (typeof document === 'undefined') return null;

  const srcX = def.crop ? Math.floor(img.naturalWidth * def.crop.sx) : 0;
  const srcY = def.crop ? Math.floor(img.naturalHeight * def.crop.sy) : 0;
  const srcW = def.crop ? Math.floor(img.naturalWidth * def.crop.sw) : img.naturalWidth;
  const srcH = def.crop ? Math.floor(img.naturalHeight * def.crop.sh) : img.naturalHeight;

  const scale = Math.min(1, def.maxDim / Math.max(srcW, srcH));
  const w = Math.max(16, Math.round(srcW * scale));
  const h = Math.max(16, Math.round(srcH * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) return null;

  wctx.save();
  if (def.flipX) {
    wctx.translate(w, 0);
    wctx.scale(-1, 1);
  }
  wctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, w, h);
  wctx.restore();

  const imgData = wctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Auto-detect native transparent PNGs (all 4 corners transparent) to preserve delicate glow,
  // headlights, rotor motion blur, and dispersing smoke wisps losslessly.
  const hasNativeAlpha =
    data[3] < 20 &&
    data[(w - 1) * 4 + 3] < 20 &&
    data[((h - 1) * w) * 4 + 3] < 20 &&
    data[((h - 1) * w + (w - 1)) * 4 + 3] < 20;

  if (!hasNativeAlpha) {
    const total = w * h;
    const visited = new Uint8Array(total);
    const removed = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const isBackgroundWhite = (idx: number): boolean => {
      const p = idx * 4;
      if (data[p + 3] < 24) return true;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const max = r > g ? (r > b ? r : b) : g > b ? g : b;
      const min = r < g ? (r < b ? r : b) : g < b ? g : b;
      return r >= 228 && g >= 228 && b >= 228 && max - min <= 28;
    };

    const enqueue = (idx: number) => {
      if (visited[idx]) return;
      if (!isBackgroundWhite(idx)) return;
      visited[idx] = 1;
      queue[tail++] = idx;
    };

    // Seed all 4 border edges
    for (let x = 0; x < w; x++) {
      enqueue(x);
      enqueue((h - 1) * w + x);
    }
    for (let y = 0; y < h; y++) {
      enqueue(y * w);
      enqueue(y * w + (w - 1));
    }

    // BFS flood-fill through exterior white backdrop
    while (head < tail) {
      const idx = queue[head++];
      removed[idx] = 1;
      data[idx * 4 + 3] = 0;

      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0) enqueue(idx - 1);
      if (x < w - 1) enqueue(idx + 1);
      if (y > 0) enqueue(idx - w);
      if (y < h - 1) enqueue(idx + w);
    }

    // 1-pixel fringe de-halo along removed border to eliminate white JPEG edge fuzz
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (removed[idx]) continue;
        if (removed[idx - 1] || removed[idx + 1] || removed[idx - w] || removed[idx + w]) {
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const lum = (r + g + b) / 3;
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          if (lum > 185 && max - min < 36) {
            data[p + 3] = Math.round(Math.max(0, (242 - lum) / 57) * 190);
          }
        }
      }
    }

    wctx.putImageData(imgData, 0, 0);
  }

  // Tightly crop to non-transparent pixels unless frame-locked animation (noCrop: true)
  let cx = 0;
  let cy = 0;
  let cw = w;
  let ch = h;

  if (!def.noCrop) {
    let minX = w;
    let minY = h;
    let maxX = 0;
    let maxY = 0;
    let hasOpaque = false;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const alpha = data[(y * w + x) * 4 + 3];
        if (alpha > 36) {
          hasOpaque = true;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (!hasOpaque) return null;

    const pad = 2;
    cx = Math.max(0, minX - pad);
    cy = Math.max(0, minY - pad);
    cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
    ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);
  }

  const cropped = document.createElement('canvas');
  cropped.width = cw;
  cropped.height = ch;
  const cctx = cropped.getContext('2d');
  if (!cctx) return null;
  cctx.drawImage(work, cx, cy, cw, ch, 0, 0, cw, ch);

  // Pure white hit-flash silhouette canvas
  const flash = document.createElement('canvas');
  flash.width = cw;
  flash.height = ch;
  const fctx = flash.getContext('2d');
  if (fctx) {
    fctx.drawImage(cropped, 0, 0);
    fctx.globalCompositeOperation = 'source-atop';
    fctx.fillStyle = '#ffffff';
    fctx.fillRect(0, 0, cw, ch);
  }

  return {
    canvas: cropped,
    flashCanvas: flash,
    width: cw,
    height: ch,
    tinted: new Map<string, HTMLCanvasElement>(),
  };
}

export function getTintedSprite(
  sprite: ProcessedSprite,
  tintColor: string,
  alpha: number
): HTMLCanvasElement {
  const key = `${tintColor}_${alpha}`;
  const existing = sprite.tinted.get(key);
  if (existing) return existing;

  const off = document.createElement('canvas');
  off.width = sprite.width;
  off.height = sprite.height;
  const octx = off.getContext('2d');
  if (octx) {
    octx.drawImage(sprite.canvas, 0, 0);
    octx.globalCompositeOperation = 'source-atop';
    octx.fillStyle = tintColor;
    octx.globalAlpha = alpha;
    octx.fillRect(0, 0, sprite.width, sprite.height);
  }
  sprite.tinted.set(key, off);
  return off;
}

/**
 * Returns a cached copy of a hero pose canvas with only the protruding right-side default rifle
 * barrel cleanly masked out, so swapping between Pistol, Krama Rifle, Shotgun, Vulcan MG, and
 * Naga RPG-7 renders cleanly in the hero's hands with zero double-barrel overlap.
 */
export function getWeaponTrimmedHeroCanvas(
  sprite: ProcessedSprite,
  baseCanvas: HTMLCanvasElement,
  poseKey: SpriteKey,
  cacheTag: string
): HTMLCanvasElement {
  const key = `trim_${poseKey}_${cacheTag}`;
  const existing = sprite.tinted.get(key);
  if (existing) return existing;

  const off = document.createElement('canvas');
  off.width = sprite.width;
  off.height = sprite.height;
  const octx = off.getContext('2d');
  if (octx) {
    octx.drawImage(baseCanvas, 0, 0);
    // Pose-specific protruding barrel trim window (strictly right of front hand, never touching head/boots)
    if (poseKey === 'heroShootAim') {
      octx.clearRect(
        Math.round(sprite.width * 0.67),
        Math.round(sprite.height * 0.14),
        Math.round(sprite.width * 0.35),
        Math.round(sprite.height * 0.3)
      );
    } else if (poseKey === 'heroCrouch') {
      octx.clearRect(
        Math.round(sprite.width * 0.67),
        Math.round(sprite.height * 0.12),
        Math.round(sprite.width * 0.35),
        Math.round(sprite.height * 0.33)
      );
    } else if (poseKey === 'heroShootRecoil') {
      octx.clearRect(
        Math.round(sprite.width * 0.67),
        Math.round(sprite.height * 0.34),
        Math.round(sprite.width * 0.35),
        Math.round(sprite.height * 0.32)
      );
    } else if (
      poseKey === 'hero' ||
      poseKey === 'heroRunA' ||
      poseKey === 'heroRunB' ||
      poseKey === 'heroJump'
    ) {
      octx.clearRect(
        Math.round(sprite.width * 0.68),
        Math.round(sprite.height * 0.36),
        Math.round(sprite.width * 0.34),
        Math.round(sprite.height * 0.31)
      );
    }
  }
  sprite.tinted.set(key, off);
  return off;
}

export function getGameSprite(key: SpriteKey): ProcessedSprite | null {
  const cached = spriteCache.get(key);
  if (cached) return cached;
  if (typeof window === 'undefined' || loadingKeys.has(key)) return null;

  loadingKeys.add(key);
  const def = SPRITE_SOURCES[key];
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const processed = processImageToTransparentSprite(img, def);
    if (processed) {
      spriteCache.set(key, processed);
      notifyListeners();
    }
    loadingKeys.delete(key);
  };
  img.onerror = () => {
    loadingKeys.delete(key);
  };
  img.src = def.src;
  return null;
}

export function getStageBackground(key: StageBgKey): HTMLImageElement | null {
  const cached = stageBgCache.get(key);
  if (cached) return cached;
  if (typeof window === 'undefined' || loadingStageBgs.has(key)) return null;

  loadingStageBgs.add(key);
  const img = new Image();
  img.onload = () => {
    stageBgCache.set(key, img);
    loadingStageBgs.delete(key);
    notifyListeners();
  };
  img.onerror = () => {
    loadingStageBgs.delete(key);
  };
  img.src = STAGE_BG_SOURCES[key];
  return null;
}

export function preloadGameSprites(): void {
  if (typeof window === 'undefined') return;
  (Object.keys(SPRITE_SOURCES) as SpriteKey[]).forEach((k) => {
    getGameSprite(k);
  });
  (Object.keys(STAGE_BG_SOURCES) as StageBgKey[]).forEach((k) => {
    getStageBackground(k);
  });
}

/**
 * Renders high-craft arcade weapon artwork into an Armory thumbnail or weapon display box.
 * Uses our transparent illustrated sprites for Krama Carbine & Naga RPG-7 and matching
 * cel-shaded dark-ink weapon art for Mekong 9mm, Cardamom Trench, and Angkor Vulcan.
 */
export function drawWeaponShowcaseArt(
  ctx: CanvasRenderingContext2D,
  weaponId: WeaponId,
  skinId: WeaponSkinId,
  width: number,
  height: number
): void {
  ctx.clearRect(0, 0, width, height);
  const skin = WEAPON_SKINS[skinId] || WEAPON_SKINS.tactical;

  // Use transparent custom illustrated weapon sprites for ALL 5 weapons
  const sprite = getGameSprite(weaponId);
  if (sprite) {
    const imgCanvas =
      skinId === 'tactical'
        ? sprite.canvas
        : getTintedSprite(sprite, skin.trimColor, 0.24);
    const pad = 5;
    const scale = Math.min((width - pad * 2) / sprite.width, (height - pad * 2) / sprite.height);
    const dw = sprite.width * scale;
    const dh = sprite.height * scale;
    ctx.drawImage(imgCanvas, (width - dw) / 2, (height - dh) / 2, dw, dh);
    return;
  }

  // Cel-shaded bold-ink weapon illustrations matching the generated art style
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#090d0b';
  ctx.lineWidth = 2.4;

  const body = skin.bodyColor;
  const trim = skin.trimColor;

  if (weaponId === 'pistol') {
    // Mekong 9mm Tactical Sidearm
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.moveTo(-26, -1);
    ctx.lineTo(-10, -1);
    ctx.lineTo(-15, 22);
    ctx.lineTo(-30, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Slide & barrel
    ctx.fillStyle = body;
    ctx.fillRect(-30, -14, 58, 14);
    ctx.strokeRect(-30, -14, 58, 14);
    ctx.fillStyle = trim;
    ctx.fillRect(-22, -10, 32, 4);
    // Iron sights & trigger guard
    ctx.fillStyle = '#facc15';
    ctx.fillRect(22, -17, 4, 3);
    ctx.fillRect(-28, -17, 4, 3);
    ctx.strokeRect(-10, 0, 12, 10);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(28, -11, 8, 7);
    ctx.strokeRect(28, -11, 8, 7);
  } else if (weaponId === 'shotgun') {
    // Cardamom Trench Pump Shotgun with Krama wrap
    // Wooden stock
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.moveTo(-54, -4);
    ctx.lineTo(-22, -8);
    ctx.lineTo(-22, 5);
    ctx.lineTo(-50, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Red-white Krama wrap on stock
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#b91c1c' : '#f8fafc';
      ctx.fillRect(-44 + i * 5, -5, 5, 13);
    }
    ctx.strokeRect(-44, -5, 15, 13);
    // Receiver + double tube barrel
    ctx.fillStyle = body;
    ctx.fillRect(-22, -10, 32, 14);
    ctx.strokeRect(-22, -10, 32, 14);
    ctx.fillStyle = '#475569';
    ctx.fillRect(10, -10, 44, 6);
    ctx.strokeRect(10, -10, 44, 6);
    ctx.fillStyle = '#334155';
    ctx.fillRect(10, -3, 38, 6);
    ctx.strokeRect(10, -3, 38, 6);
    // Pump forend
    ctx.fillStyle = '#92400e';
    ctx.fillRect(16, -2, 22, 9);
    ctx.strokeRect(16, -2, 22, 9);
    // Gold Angkor crest on receiver
    ctx.fillStyle = trim;
    ctx.fillRect(-14, -6, 14, 5);
  } else if (weaponId === 'mg') {
    // Angkor Vulcan Heavy Machine Gun
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(-52, -8, 22, 14);
    ctx.strokeRect(-52, -8, 22, 14);
    // Heavy receiver
    ctx.fillStyle = body;
    ctx.fillRect(-32, -14, 48, 20);
    ctx.strokeRect(-32, -14, 48, 20);
    // Golden ammo drum box + bullet belt
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-14, 6, 22, 16);
    ctx.strokeRect(-14, 6, 22, 16);
    ctx.fillStyle = '#facc15';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(-11 + i * 5, 1, 3, 7);
    }
    // Cooling shroud & triple barrel
    ctx.fillStyle = '#334155';
    ctx.fillRect(16, -12, 30, 14);
    ctx.strokeRect(16, -12, 30, 14);
    ctx.fillStyle = trim;
    ctx.fillRect(-24, -10, 26, 4);
    ctx.fillStyle = '#475569';
    ctx.fillRect(46, -10, 12, 4);
    ctx.fillRect(46, -4, 12, 4);
    ctx.strokeRect(46, -10, 12, 10);
  } else {
    // Fallback rifle silhouette while image loads
    ctx.fillStyle = body;
    ctx.fillRect(-46, -8, 86, 12);
    ctx.strokeRect(-46, -8, 86, 12);
    ctx.fillStyle = trim;
    ctx.fillRect(-10, 4, 14, 16);
    ctx.strokeRect(-10, 4, 14, 16);
  }
  ctx.restore();
}

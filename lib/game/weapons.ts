import { WeaponDef, WeaponId, WeaponSkinDef, WeaponSkinId } from './types';

export const WEAPON_ORDER: WeaponId[] = ['pistol', 'rifle', 'shotgun', 'mg', 'rocket'];

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  pistol: {
    id: 'pistol',
    name: 'Mekong 9mm',
    shortName: 'Pistol',
    role: 'Reliable Sidearm · Fast Reload',
    damage: 20,
    fireRateMs: 240,
    magSize: 14,
    reloadMs: 700,
    projectileSpeed: 880,
    range: 700,
    pellets: 1,
    spreadRad: 0.02,
    splashRadius: 0,
    unlockCost: 0,
    upgradeCostBase: 100,
    recoil: 3,
    accentColor: '#fbbf24',
  },
  rifle: {
    id: 'rifle',
    name: 'Krama Carbine',
    shortName: 'Assault Rifle',
    role: 'Balanced Auto · Mid Range',
    damage: 24,
    fireRateMs: 135,
    magSize: 30,
    reloadMs: 1150,
    projectileSpeed: 980,
    range: 860,
    pellets: 1,
    spreadRad: 0.035,
    splashRadius: 0,
    unlockCost: 0,
    upgradeCostBase: 150,
    recoil: 4.5,
    accentColor: '#f59e0b',
  },
  shotgun: {
    id: 'shotgun',
    name: 'Cardamom Trench',
    shortName: 'Shotgun',
    role: '5-Pellet Spread · Close Burst',
    damage: 17,
    fireRateMs: 560,
    magSize: 8,
    reloadMs: 1350,
    projectileSpeed: 820,
    range: 430,
    pellets: 5,
    spreadRad: 0.16,
    splashRadius: 0,
    unlockCost: 0,
    upgradeCostBase: 180,
    recoil: 8,
    accentColor: '#f97316',
  },
  mg: {
    id: 'mg',
    name: 'Angkor Vulcan',
    shortName: 'Heavy MG',
    role: 'High Suppression · Large Mag',
    damage: 21,
    fireRateMs: 85,
    magSize: 60,
    reloadMs: 1850,
    projectileSpeed: 1040,
    range: 920,
    pellets: 1,
    spreadRad: 0.06,
    splashRadius: 0,
    unlockCost: 350,
    upgradeCostBase: 240,
    recoil: 5,
    accentColor: '#eab308',
  },
  rocket: {
    id: 'rocket',
    name: 'Naga RPG-7',
    shortName: 'Rocket',
    role: 'Explosive Blast · Anti-Armor',
    damage: 115,
    fireRateMs: 980,
    magSize: 4,
    reloadMs: 1950,
    projectileSpeed: 640,
    range: 950,
    pellets: 1,
    spreadRad: 0.01,
    splashRadius: 115,
    unlockCost: 600,
    upgradeCostBase: 320,
    recoil: 12,
    accentColor: '#ef4444',
  },
};

export const WEAPON_SKINS: Record<WeaponSkinId, WeaponSkinDef> = {
  tactical: {
    id: 'tactical',
    name: 'Jungle Matte',
    bodyColor: '#293038',
    trimColor: '#4b5563',
    unlockCost: 0,
  },
  gold_angkor: {
    id: 'gold_angkor',
    name: 'Angkor Gilded',
    bodyColor: '#3f3522',
    trimColor: '#eab308',
    unlockCost: 250,
  },
  jade_jungle: {
    id: 'jade_jungle',
    name: 'Cardamom Jade',
    bodyColor: '#1f3a2e',
    trimColor: '#34d399',
    unlockCost: 200,
  },
};

export function getEffectiveWeaponStats(
  id: WeaponId,
  level: number,
  damageScale = 1
): WeaponDef {
  const base = WEAPONS[id];
  const lvl = Math.max(1, Math.min(5, Math.floor(level || 1)));
  const bonus = lvl - 1;
  return {
    ...base,
    damage: Math.round(base.damage * (1 + bonus * 0.18) * damageScale),
    fireRateMs: Math.max(60, Math.round(base.fireRateMs * (1 - bonus * 0.06))),
    magSize: Math.round(base.magSize * (1 + bonus * 0.15)),
    reloadMs: Math.max(450, Math.round(base.reloadMs * (1 - bonus * 0.07))),
  };
}

export function getWeaponUpgradeCost(id: WeaponId, currentLevel: number): number {
  const base = WEAPONS[id].upgradeCostBase;
  return Math.round(base * Math.pow(1.65, Math.max(0, currentLevel - 1)));
}

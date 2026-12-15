import { HairDef, HairId, OutfitDef, OutfitId } from './types';

export const OUTFITS: Record<OutfitId, OutfitDef> = {
  ranger: {
    id: 'ranger',
    name: 'Jungle Ranger Krama',
    description: 'Classic olive Cambodian tactical uniform with signature red-and-white woven Krama scarf.',
    unlockCost: 0,
    tunicColor: '#3f5a36',
    vestColor: '#2a3c24',
    pantsColor: '#2e3f28',
    kramaPrimary: '#b91c1c',
    kramaSecondary: '#f8fafc',
    accentGold: '#eab308',
  },
  angkor: {
    id: 'angkor',
    name: 'Royal Angkor Guard',
    description: 'Ceremonial sandstone and royal crimson armor plate inspired by ancient Khmer guardians.',
    unlockCost: 300,
    tunicColor: '#5c2c2c',
    vestColor: '#3d281f',
    pantsColor: '#33241d',
    kramaPrimary: '#d97706',
    kramaSecondary: '#fef3c7',
    accentGold: '#facc15',
  },
  mekong: {
    id: 'mekong',
    name: 'Mekong Shadow Ops',
    description: 'Deep river-slate stealth fatigues with indigo checkered Krama for night raids.',
    unlockCost: 450,
    tunicColor: '#273545',
    vestColor: '#17212c',
    pantsColor: '#1e293b',
    kramaPrimary: '#1d4ed8',
    kramaSecondary: '#e2e8f0',
    accentGold: '#38bdf8',
  },
  lotus: {
    id: 'lotus',
    name: 'Golden Lotus Veteran',
    description: 'Elite emerald-and-gold Khmer commander fatigues forged for the Final Battle.',
    unlockCost: 700,
    tunicColor: '#1f4d3b',
    vestColor: '#143326',
    pantsColor: '#1a382c',
    kramaPrimary: '#dc2626',
    kramaSecondary: '#fde047',
    accentGold: '#fbbf24',
  },
};

export const OUTFIT_LIST: OutfitDef[] = [
  OUTFITS.ranger,
  OUTFITS.angkor,
  OUTFITS.mekong,
  OUTFITS.lotus,
];

export const HAIRS: Record<HairId, HairDef> = {
  krama: {
    id: 'krama',
    name: 'Krama Headband',
    description: 'Traditional checkered Krama tied around the brow with flowing tails.',
  },
  boonie: {
    id: 'boonie',
    name: 'Jungle Boonie Hat',
    description: 'Wide-brim Cambodian rainforest patrol hat with Krama band.',
  },
  crew: {
    id: 'crew',
    name: 'Tactical Cut',
    description: 'Close-cropped soldier cut with woven Krama wrapped around the neck.',
  },
};

export const HAIR_LIST: HairDef[] = [HAIRS.krama, HAIRS.boonie, HAIRS.crew];

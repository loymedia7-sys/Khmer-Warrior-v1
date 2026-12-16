import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS } from '../game/levels';
import { HAIR_LIST, OUTFIT_LIST } from '../game/outfits';
import { WEAPON_ORDER, WEAPON_SKINS } from '../game/weapons';
import {
  getLocalizedHair,
  getLocalizedMission,
  getLocalizedOutfit,
  getLocalizedWeapon,
  getLocalizedWeaponSkinName,
  HAIRS_KM,
  MISSIONS_KM,
  OUTFITS_KM,
  resolveLocale,
  TRANSLATIONS,
  WEAPON_SKINS_KM,
  WEAPONS_KM,
} from './translations';

const KHMER_CHAR_RE = /[\u1780-\u17FF]/;

function collectStrings(obj: Record<string, unknown>, prefix = ''): [string, string][] {
  const out: [string, string][] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') {
      out.push([path, v]);
    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
      out.push(...collectStrings(v as Record<string, unknown>, path));
    }
  }
  return out;
}

test('resolveLocale honors URL query first, then stored language, defaulting to en', () => {
  assert.equal(resolveLocale(null, null), 'en');
  assert.equal(resolveLocale('km', 'en'), 'km');
  assert.equal(resolveLocale('kh', null), 'km');
  assert.equal(resolveLocale('en', 'km'), 'en');
  assert.equal(resolveLocale(null, 'km'), 'km');
  assert.equal(resolveLocale('fr', 'unknown'), 'en');
});

test('TRANSLATIONS.en and TRANSLATIONS.km share identical keys and Khmer strings are non-empty', () => {
  const enEntries = collectStrings(TRANSLATIONS.en as unknown as Record<string, unknown>);
  const kmEntries = collectStrings(TRANSLATIONS.km as unknown as Record<string, unknown>);
  const enMap = new Map(enEntries);
  const kmMap = new Map(kmEntries);

  assert.equal(enMap.size, kmMap.size);
  for (const [key, enVal] of enMap.entries()) {
    assert.ok(enVal.trim().length > 0, `English key ${key} is empty`);
    const kmVal = kmMap.get(key);
    assert.ok(kmVal && kmVal.trim().length > 0, `Khmer key ${key} is missing or empty`);
    if (key !== 'common.english') {
      assert.match(kmVal, KHMER_CHAR_RE, `Khmer key ${key} must contain Khmer script characters`);
    }
  }
});

test('all 5 missions, 5 weapons, 3 skins, 4 outfits, and 3 headgears localize cleanly into Khmer', () => {
  for (const m of MISSIONS) {
    assert.ok(MISSIONS_KM[m.id], `Missing Khmer translation for mission ${m.id}`);
    const km = getLocalizedMission('km', m.id);
    assert.match(km.name, KHMER_CHAR_RE);
    assert.match(km.subtitle, KHMER_CHAR_RE);
    assert.match(km.description, KHMER_CHAR_RE);
    assert.match(km.objectiveText, KHMER_CHAR_RE);
    assert.match(km.bossName, KHMER_CHAR_RE);
    // Custom admin override preserves custom name
    const custom = getLocalizedMission('km', m.id, { name: 'Custom Op Alpha' });
    assert.equal(custom.name, 'Custom Op Alpha');
  }

  for (const wId of WEAPON_ORDER) {
    assert.ok(WEAPONS_KM[wId], `Missing Khmer translation for weapon ${wId}`);
    const km = getLocalizedWeapon('km', wId);
    assert.match(km.name, KHMER_CHAR_RE);
    assert.match(km.shortName, KHMER_CHAR_RE);
    assert.match(km.role, KHMER_CHAR_RE);
  }

  for (const skinId of Object.keys(WEAPON_SKINS) as (keyof typeof WEAPON_SKINS)[]) {
    assert.ok(WEAPON_SKINS_KM[skinId], `Missing Khmer translation for skin ${skinId}`);
    assert.match(getLocalizedWeaponSkinName('km', skinId), KHMER_CHAR_RE);
  }

  for (const outfit of OUTFIT_LIST) {
    assert.ok(OUTFITS_KM[outfit.id], `Missing Khmer translation for outfit ${outfit.id}`);
    const km = getLocalizedOutfit('km', outfit.id);
    assert.match(km.name, KHMER_CHAR_RE);
    assert.match(km.description, KHMER_CHAR_RE);
  }

  for (const hair of HAIR_LIST) {
    assert.ok(HAIRS_KM[hair.id], `Missing Khmer translation for hair ${hair.id}`);
    const km = getLocalizedHair('km', hair.id);
    assert.match(km.name, KHMER_CHAR_RE);
    assert.match(km.description, KHMER_CHAR_RE);
  }
});

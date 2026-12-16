'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Crosshair, Menu, Play, Shield, Smartphone, Trophy, X } from 'lucide-react';
import titleBackdrop from '@/src/assets/images/khmer_title_backdrop_1797322051774.jpg';
import heroPortrait from '@/src/assets/images/khmer_hero_portrait_1797322058454.jpg';
import { useAuth } from '@/components/AuthProvider';
import { LanguageToggle, useLanguage } from '@/components/LanguageProvider';
import { fetchActiveAnnouncements, fetchCatalogOverrides } from '@/lib/firebase/service';
import { AnnouncementRecord, WeaponId } from '@/lib/game/types';
import { WEAPON_ORDER } from '@/lib/game/weapons';
import {
  getLocalizedMission,
  getLocalizedOutfit,
  getLocalizedWeapon,
} from '@/lib/i18n/translations';
import { mergeCatalogs, MergedMissionItem, MergedOutfitItem, MergedWeaponItem } from '@/lib/platform/analytics';

const BOSS_ART_BY_MISSION: Record<number, string> = {
  1: '/assets/aistudio/boss_01_raider_jungle_apc_79ba761c.png',
  2: '/assets/aistudio/boss_02_iron_wasp_gunship_3c7cf3d5.png',
  3: '/assets/aistudio/boss_03_bayon_stone_colossus_6ad480e3.png',
  4: '/assets/aistudio/boss_04_obsidian_siege_tank_56e5753f.png',
  5: '/assets/aistudio/boss_05_iron_warlord_dreadnought_6ec9cea6.png',
};

const WEAPON_ART_BY_ID: Record<WeaponId, string> = {
  pistol: '/assets/aistudio/Gemini_Generated_Image_xor4pcxor4pcxor4_70a42463.png',
  rifle: '/assets/aistudio/Gemini_Generated_Image_xor4pcxor4pcxor4__1__c8932c77.png',
  shotgun: '/assets/aistudio/Gemini_Generated_Image_xor4pcxor4pcxor4__2__82ae6cf6.png',
  mg: '/assets/aistudio/Gemini_Generated_Image_xor4pcxor4pcxor4__3__481accde.png',
  rocket: '/avatars/rocket_launcher.jpg',
};

export const HomeLandingPage: React.FC = () => {
  const router = useRouter();
  const { authReady, user, account, progress, isAdmin, signOutUser } = useAuth();
  const { locale, t } = useLanguage();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [missions, setMissions] = useState<MergedMissionItem[]>(() => mergeCatalogs().missions);
  const [weapons, setWeapons] = useState<Record<WeaponId, MergedWeaponItem>>(() => mergeCatalogs().weapons);
  const [outfits, setOutfits] = useState<MergedOutfitItem[]>(() => mergeCatalogs().outfits);
  const [activeWeaponTab, setActiveWeaponTab] = useState<WeaponId>('rifle');

  useEffect(() => {
    let active = true;
    fetchActiveAnnouncements().then((items) => {
      if (active) setAnnouncements(items);
    });
    fetchCatalogOverrides().then((ov) => {
      if (!active) return;
      const merged = mergeCatalogs(ov.missions, ov.weapons, ov.outfits);
      setMissions(merged.missions);
      setWeapons(merged.weapons);
      setOutfits(merged.outfits);
    });
    return () => {
      active = false;
    };
  }, []);

  const handlePlayNow = () => {
    if (user) {
      router.push('/game-play');
    } else {
      router.push('/login?next=/game-play');
    }
  };

  const selectedWeapon = weapons[activeWeaponTab];
  const selectedWeaponLoc = getLocalizedWeapon(locale, selectedWeapon.id, selectedWeapon);

  return (
    <div className="min-h-screen bg-[#0a120e] text-stone-100">
      {/* Top Bar Contract: 3 zones (Brand | 4-5 nav links | 1 primary CTA) */}
      <header className="sticky top-0 z-30 border-b border-stone-800/90 bg-[#09110d]/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-5 sm:px-8">
          <Link
            href="/home"
            className="font-display text-2xl font-bold tracking-wider text-amber-400 whitespace-nowrap shrink-0"
          >
            {t.common.brandTitle}
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-300"
          >
            <a
              href="#story"
              className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.story}
            </a>
            <a
              href="#missions"
              className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.missions}
            </a>
            <a
              href="#arsenal"
              className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.arsenal}
            </a>
            <a
              href="#features"
              className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.features}
            </a>
            {isAdmin ? (
              <Link
                href="/admin"
                className="text-red-300 hover:text-red-200 transition-colors whitespace-nowrap shrink-0"
              >
                {t.common.admin}
              </Link>
            ) : !user ? (
              <Link
                href="/login"
                className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
              >
                {t.common.signIn}
              </Link>
            ) : null}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handlePlayNow}
              className="inline-flex items-center gap-2 bg-amber-500 px-5 py-2.5 text-sm font-bold text-stone-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-stone-950" />
              {t.home.playNow}
            </button>
            <button
              type="button"
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="flex h-10 w-10 items-center justify-center border border-stone-700 text-stone-200 md:hidden cursor-pointer"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-stone-800 bg-[#0c1611] px-6 py-4 md:hidden"
          >
            <div className="flex flex-col gap-3 text-sm font-semibold text-stone-200">
              <div className="flex items-center justify-between pb-2 border-b border-stone-800/80">
                <span className="text-xs text-stone-400">{t.common.languageLabel}</span>
                <LanguageToggle />
              </div>
              <a href="#story" onClick={() => setMobileNavOpen(false)} className="py-1 hover:text-amber-300">
                {t.nav.story}
              </a>
              <a href="#missions" onClick={() => setMobileNavOpen(false)} className="py-1 hover:text-amber-300">
                {t.nav.missions}
              </a>
              <a href="#arsenal" onClick={() => setMobileNavOpen(false)} className="py-1 hover:text-amber-300">
                {t.nav.arsenal}
              </a>
              <a href="#features" onClick={() => setMobileNavOpen(false)} className="py-1 hover:text-amber-300">
                {t.nav.features}
              </a>
              {isAdmin && (
                <Link href="/admin" onClick={() => setMobileNavOpen(false)} className="py-1 text-red-300">
                  {t.nav.adminDashboard}
                </Link>
              )}
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    signOutUser();
                  }}
                  className="py-1 text-left text-stone-400 hover:text-stone-200 cursor-pointer"
                >
                  {t.common.signOut} ({account?.username || user.displayName || t.title.soldier})
                </button>
              ) : (
                <Link href="/login" onClick={() => setMobileNavOpen(false)} className="py-1 text-amber-300">
                  {t.common.signIn} / {t.login.tabRegister}
                </Link>
              )}
            </div>
          </nav>
        )}
      </header>

      {/* Live Announcement Banner from Firestore (only rendered when active announcements exist) */}
      {announcements.length > 0 && (
        <div className="border-b border-amber-500/30 bg-[#14221a]">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-2.5 text-xs sm:px-8">
            <p className="text-amber-200">
              <strong className="font-bold text-amber-400">{announcements[0].title}</strong>
              <span aria-hidden="true" className="mx-2 text-stone-500">·</span>
              <span>{announcements[0].body}</span>
            </p>
            <button
              type="button"
              onClick={handlePlayNow}
              className="font-semibold text-amber-300 hover:text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.home.launchGame}
            </button>
          </div>
        </div>
      )}

      <main>
        {/* Cinematic Hero Section */}
        <section className="relative overflow-hidden border-b border-stone-800/80">
          <div className="pointer-events-none absolute inset-0">
            <Image
              src={titleBackdrop}
              alt="Khmer Warrior standing in golden Cambodian rainforest overlooking Angkor spires"
              fill
              priority
              referrerPolicy="no-referrer"
              className="object-cover object-right"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#09120e] via-[#09120e]/85 to-[#09120e]/25" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a120e] via-transparent to-[#09120e]/35" />
          </div>

          <div className="relative z-10 mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24 lg:py-28">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold tracking-wider text-amber-400">
                <span className="whitespace-nowrap">{t.home.heroKickerLeft}</span>
                <span aria-hidden="true" className="hidden sm:inline text-stone-600">·</span>
                <span className="whitespace-nowrap text-amber-300/90">{t.home.heroKickerRight}</span>
              </div>
              <LanguageToggle />
            </div>

            <div className="max-w-2xl">
              <h1
                className={`font-display font-bold tracking-tight text-stone-50 ${
                  locale === 'km' ? 'leading-[1.2]' : 'leading-[0.95]'
                }`}
                style={{ fontSize: locale === 'km' ? 'clamp(2.2rem, 4.8vw, 3.85rem)' : 'clamp(2.75rem, 6vw, 4.75rem)', textWrap: 'balance' }}
              >
                {t.home.heroTitle}
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-300">
                {t.home.heroDesc}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handlePlayNow}
                  className="inline-flex items-center gap-2.5 border-2 border-amber-300 bg-amber-500 px-7 py-3.5 font-display text-xl sm:text-2xl font-bold tracking-wider text-stone-950 shadow-[0_8px_24px_rgba(0,0,0,0.55)] hover:bg-amber-400 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Play className="h-5 w-5 fill-stone-950" />
                  {user ? t.home.continueCampaign : t.home.playNow}
                </button>
                <a
                  href="#missions"
                  className="inline-flex items-center gap-2 border border-stone-600 bg-[#101c16]/90 px-6 py-3.5 text-sm font-semibold text-stone-100 hover:border-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap"
                >
                  {t.home.exploreMissions}
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>

              {authReady && user && (
                <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-300">
                  <span>
                    {t.home.signedInAs}{' '}
                    <strong className="text-amber-300">{account?.username || user.displayName || t.title.soldier}</strong>
                  </span>
                  <span aria-hidden="true" className="text-stone-600">·</span>
                  <span className="font-mono tabular-nums">
                    {t.home.bestScore} {progress.bestScore.toLocaleString()}
                  </span>
                  <span aria-hidden="true" className="text-stone-600">·</span>
                  <span className="font-mono tabular-nums">
                    {progress.coins.toLocaleString()} {t.common.coins}
                  </span>
                  <span aria-hidden="true" className="text-stone-600">·</span>
                  <button
                    type="button"
                    onClick={signOutUser}
                    className="text-stone-400 underline hover:text-stone-200 cursor-pointer"
                  >
                    {t.common.signOut}
                  </button>
                </div>
              )}
            </div>

            {/* Quantified Campaign Metrics Strip */}
            <div className="mt-14 grid grid-cols-2 gap-4 border-t border-stone-800/90 pt-8 sm:grid-cols-4">
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums text-amber-400 sm:text-3xl">5</div>
                <div className="mt-1 text-xs text-stone-400">{t.home.statMissions}</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums text-amber-400 sm:text-3xl">5</div>
                <div className="mt-1 text-xs text-stone-400">{t.home.statWeapons}</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums text-amber-400 sm:text-3xl">5</div>
                <div className="mt-1 text-xs text-stone-400">{t.home.statBosses}</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums text-amber-400 sm:text-3xl">60 FPS</div>
                <div className="mt-1 text-xs text-stone-400">{t.home.statEngine}</div>
              </div>
            </div>
          </div>
        </section>

        {/* Story & Introduction */}
        <section id="story" className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-5">
              <div className="text-xs font-semibold tracking-wider text-amber-400">
                {t.home.storyEyebrow}
              </div>
              <h2
                className={`mt-2 font-display text-3xl font-bold tracking-tight text-stone-50 sm:text-5xl ${
                  locale === 'km' ? 'leading-snug' : ''
                }`}
                style={{ textWrap: 'balance' }}
              >
                {t.home.storyTitle}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-stone-300">
                {t.home.storyP1}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-stone-400">
                {t.home.storyP2}
              </p>

              <div className="mt-8 grid grid-cols-2 gap-6 border-t border-stone-800 pt-6">
                <div>
                  <div className="text-sm font-bold text-stone-100">{t.home.storyFeature1Title}</div>
                  <p className="mt-1 text-xs leading-relaxed text-stone-400">
                    {t.home.storyFeature1Desc}
                  </p>
                </div>
                <div>
                  <div className="text-sm font-bold text-stone-100">{t.home.storyFeature2Title}</div>
                  <p className="mt-1 text-xs leading-relaxed text-stone-400">
                    {t.home.storyFeature2Desc}
                  </p>
                </div>
              </div>
            </div>

            <div className="relative min-h-[280px] overflow-hidden border border-stone-800 bg-[#0f1c15] lg:col-span-7">
              <img
                src="/assets/aistudio/Misty_Angkor_Jungle_Ruins_d1b3aa67.png"
                alt="Misty Angkor jungle temple ruins stage artwork"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#09110d]/95 via-[#09110d]/40 to-transparent p-5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-stone-300">
                  <span className="font-semibold text-amber-300">{t.home.stagesHighlight}</span>
                  <span aria-hidden="true" className="text-stone-500">·</span>
                  <span>{t.home.stagesPlaces}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Mission Previews */}
        <section id="missions" className="border-y border-stone-800/80 bg-[#0d1712] py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <div className="text-xs font-semibold tracking-wider text-amber-400">
                  {t.home.missionsEyebrow}
                </div>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-stone-50 sm:text-5xl leading-snug">
                  {t.home.missionsTitle}
                </h2>
              </div>
              <p className="max-w-md text-sm text-stone-400">
                {t.home.missionsDesc}
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {missions.map((mission) => {
                const loc = getLocalizedMission(locale, mission.id, mission);
                return (
                  <article
                    key={mission.id}
                    className="flex flex-col justify-between border border-stone-800 bg-[#111f18] p-5 transition-colors hover:border-amber-500/50"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-stone-400">
                        <span className="font-mono font-bold text-amber-400">{mission.code}</span>
                        <span>{loc.subtitle}</span>
                      </div>

                      <h3 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-stone-100 leading-snug">
                        {loc.name}
                      </h3>

                      <div className="my-4 flex h-36 items-center justify-center border border-stone-800/80 bg-[#0b1410] p-3">
                        <img
                          src={BOSS_ART_BY_MISSION[mission.id] || BOSS_ART_BY_MISSION[1]}
                          alt={`${loc.bossName} boss artwork`}
                          referrerPolicy="no-referrer"
                          className="max-h-28 w-auto object-contain"
                        />
                      </div>

                      <p className="text-xs leading-relaxed text-stone-300">
                        {loc.description}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-stone-800 pt-3.5 text-xs">
                      <span className="text-red-300 font-semibold">{loc.bossName}</span>
                      <span className="font-mono font-bold tabular-nums text-emerald-400">
                        +{mission.rewardCoins} {t.common.coins}
                      </span>
                    </div>
                  </article>
                );
              })}

              {/* Sixth Grid Tile: Direct Campaign Launch */}
              <div className="flex flex-col justify-between border border-amber-500/40 bg-[#15241b] p-6">
                <div>
                  <div className="text-xs font-semibold text-amber-400">{t.home.campaignReady}</div>
                  <h3 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-stone-50 leading-snug">
                    {t.home.deployTitle}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-stone-300">
                    {t.home.deployDesc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handlePlayNow}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 bg-amber-500 px-5 py-3 font-display text-xl font-bold tracking-wider text-stone-950 hover:bg-amber-400 transition-colors cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-stone-950" />
                  {user ? t.home.openGamePlay : t.home.signInToPlay}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Character & Weapons Showcase */}
        <section id="arsenal" className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="text-xs font-semibold tracking-wider text-amber-400">
            {t.home.arsenalEyebrow}
          </div>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-stone-50 sm:text-5xl leading-snug">
            {t.home.arsenalTitle}
          </h2>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Hero Portrait & Outfits */}
            <div className="flex flex-col justify-between border border-stone-800 bg-[#101c16] p-6 lg:col-span-5">
              <div className="flex items-start gap-4">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden border border-amber-400/70 bg-stone-900">
                  <Image
                    src={heroPortrait}
                    alt="Khmer Warrior ranger portrait"
                    fill
                    sizes="96px"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
                <div>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-stone-100 leading-snug">
                    {t.home.rangerTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-stone-400">
                    {t.home.rangerDesc}
                  </p>
                </div>
              </div>

              <div className="mt-6 divide-y divide-stone-800/80 border-t border-stone-800">
                {outfits.map((outfit) => {
                  const locOutfit = getLocalizedOutfit(locale, outfit.id, outfit);
                  return (
                    <div key={outfit.id} className="flex items-center justify-between gap-3 py-3">
                      <div>
                        <div className="text-sm font-semibold text-stone-100">{locOutfit.name}</div>
                        <div className="text-xs text-stone-400">{locOutfit.description}</div>
                      </div>
                      <span className="font-mono text-xs font-bold tabular-nums text-amber-400 whitespace-nowrap shrink-0">
                        {outfit.unlockCost === 0
                          ? t.home.starter
                          : `${outfit.unlockCost} ${t.common.coinsShort}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Interactive Weapon Selector & Specs */}
            <div className="flex flex-col justify-between border border-stone-800 bg-[#101c16] p-6 lg:col-span-7">
              <div>
                <div className="flex flex-wrap gap-2" role="tablist" aria-label="Weapon showcase selector">
                  {WEAPON_ORDER.map((id) => {
                    const item = weapons[id];
                    const itemLoc = getLocalizedWeapon(locale, id, item);
                    const active = activeWeaponTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveWeaponTab(id)}
                        className={`px-3.5 py-2 text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-amber-400 bg-amber-500 text-stone-950'
                            : 'border-stone-700 bg-[#0b1410] text-stone-300 hover:border-amber-500/60'
                        }`}
                      >
                        {itemLoc.shortName}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 flex h-52 items-center justify-center border border-stone-800 bg-[#0b130f] p-6">
                  <img
                    src={WEAPON_ART_BY_ID[selectedWeapon.id]}
                    alt={`${selectedWeaponLoc.name} weapon artwork`}
                    referrerPolicy="no-referrer"
                    className="max-h-40 max-w-full object-contain"
                  />
                </div>

                <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-stone-100 leading-snug">
                      {selectedWeaponLoc.name}
                    </h3>
                    <p className="text-xs text-stone-400">{selectedWeaponLoc.role}</p>
                  </div>
                  <div className="font-mono text-sm font-bold tabular-nums text-amber-400">
                    {selectedWeapon.unlockCost === 0
                      ? t.home.standardIssue
                      : `${t.home.unlock} · ${selectedWeapon.unlockCost} ${t.common.coins}`}
                  </div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-stone-800 pt-5 sm:grid-cols-4">
                <div>
                  <div className="text-xs text-stone-400">{t.home.baseDamage}</div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-stone-100">
                    {selectedWeapon.damage}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-stone-400">{t.home.magazine}</div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-stone-100">
                    {selectedWeapon.magSize}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-stone-400">{t.home.fireRate}</div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-stone-100">
                    {Math.round(1000 / selectedWeapon.fireRateMs)}/s
                  </div>
                </div>
                <div>
                  <div className="text-xs text-stone-400">{t.home.reload}</div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-stone-100">
                    {(selectedWeapon.reloadMs / 1000).toFixed(1)}s
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Game Features Bento */}
        <section id="features" className="border-t border-stone-800/80 bg-[#0d1712] py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="text-xs font-semibold tracking-wider text-amber-400">
              {t.home.featuresEyebrow}
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-stone-50 sm:text-5xl leading-snug">
              {t.home.featuresTitle}
            </h2>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-12">
              <div className="border border-stone-800 bg-[#111f18] p-6 md:col-span-7">
                <Crosshair className="h-6 w-6 text-amber-400" />
                <h3 className="mt-4 font-display text-2xl font-bold text-stone-100 leading-snug">
                  {t.home.feature1Title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">
                  {t.home.feature1Desc}
                </p>
              </div>

              <div className="border border-stone-800 bg-[#111f18] p-6 md:col-span-5">
                <Smartphone className="h-6 w-6 text-amber-400" />
                <h3 className="mt-4 font-display text-2xl font-bold text-stone-100 leading-snug">
                  {t.home.feature2Title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">
                  {t.home.feature2Desc}
                </p>
              </div>

              <div className="border border-stone-800 bg-[#111f18] p-6 md:col-span-5">
                <Trophy className="h-6 w-6 text-amber-400" />
                <h3 className="mt-4 font-display text-2xl font-bold text-stone-100 leading-snug">
                  {t.home.feature3Title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">
                  {t.home.feature3Desc}
                </p>
              </div>

              <div className="border border-stone-800 bg-[#111f18] p-6 md:col-span-7">
                <Shield className="h-6 w-6 text-amber-400" />
                <h3 className="mt-4 font-display text-2xl font-bold text-stone-100 leading-snug">
                  {t.home.feature4Title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">
                  {t.home.feature4Desc}
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-stone-800 bg-[#080f0b]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 py-10 sm:flex-row sm:items-center sm:px-8">
          <div>
            <div className="font-display text-xl font-bold tracking-wider text-amber-400">
              {t.common.brandTitle}
            </div>
            <p className="mt-1 text-xs text-stone-400">
              {t.home.footerTagline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-stone-400">
            <Link href="/home" className="hover:text-amber-300 transition-colors">
              {t.common.home}
            </Link>
            <Link href="/login" className="hover:text-amber-300 transition-colors">
              {t.nav.playerLogin}
            </Link>
            <Link href="/game-play" className="hover:text-amber-300 transition-colors">
              {t.nav.playGame}
            </Link>
            <a
              href="https://youtube.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-amber-300 transition-colors"
            >
              YouTube
            </a>
            <a
              href="https://discord.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-amber-300 transition-colors"
            >
              Discord
            </a>
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-amber-300 transition-colors"
            >
              Facebook
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

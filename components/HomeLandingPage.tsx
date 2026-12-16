'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Crosshair, Menu, Play, Shield, Smartphone, Trophy, X } from 'lucide-react';
import titleBackdrop from '@/src/assets/images/khmer_title_backdrop_1797322051774.jpg';
import heroPortrait from '@/src/assets/images/khmer_hero_portrait_1797322058454.jpg';
import { useAuth } from '@/components/AuthProvider';
import { fetchActiveAnnouncements, fetchCatalogOverrides } from '@/lib/firebase/service';
import { AnnouncementRecord, WeaponId } from '@/lib/game/types';
import { WEAPON_ORDER } from '@/lib/game/weapons';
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

  return (
    <div className="min-h-screen bg-[#0a120e] text-stone-100">
      {/* Top Bar Contract: 3 zones (Brand | 4-5 nav links | 1 primary CTA) */}
      <header className="sticky top-0 z-30 border-b border-stone-800/90 bg-[#09110d]/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-5 sm:px-8">
          <Link
            href="/home"
            className="font-display text-2xl font-bold tracking-wider text-amber-400 whitespace-nowrap shrink-0"
          >
            KHMER WARRIOR
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-300"
          >
            <a
              href="#story"
              className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
            >
              Story
            </a>
            <a
              href="#missions"
              className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
            >
              Missions
            </a>
            <a
              href="#arsenal"
              className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
            >
              Arsenal
            </a>
            <a
              href="#features"
              className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            {isAdmin ? (
              <Link
                href="/admin"
                className="text-red-300 hover:text-red-200 transition-colors whitespace-nowrap shrink-0"
              >
                Admin
              </Link>
            ) : !user ? (
              <Link
                href="/login"
                className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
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
              Play Now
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
              <a href="#story" onClick={() => setMobileNavOpen(false)} className="py-1 hover:text-amber-300">
                Story
              </a>
              <a href="#missions" onClick={() => setMobileNavOpen(false)} className="py-1 hover:text-amber-300">
                Missions
              </a>
              <a href="#arsenal" onClick={() => setMobileNavOpen(false)} className="py-1 hover:text-amber-300">
                Arsenal
              </a>
              <a href="#features" onClick={() => setMobileNavOpen(false)} className="py-1 hover:text-amber-300">
                Features
              </a>
              {isAdmin && (
                <Link href="/admin" onClick={() => setMobileNavOpen(false)} className="py-1 text-red-300">
                  Admin Dashboard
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
                  Sign Out ({account?.username || user.displayName || 'Player'})
                </button>
              ) : (
                <Link href="/login" onClick={() => setMobileNavOpen(false)} className="py-1 text-amber-300">
                  Sign In / Create Account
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
              Launch Game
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

          <div className="relative z-10 mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28 lg:py-32">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold tracking-wider text-amber-400">
                <span className="whitespace-nowrap">Cambodian 2D Run-and-Gun Action</span>
                <span aria-hidden="true" className="hidden sm:inline text-stone-600">·</span>
                <span className="whitespace-nowrap text-amber-300/90">Browser &amp; Mobile Ready</span>
              </div>

              <h1
                className="mt-4 font-display font-bold leading-[0.95] tracking-tight text-stone-50"
                style={{ fontSize: 'clamp(2.75rem, 6vw, 4.75rem)', textWrap: 'balance' }}
              >
                Defend the Kingdom Across Five Frontlines
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-300">
                Step into the boots of an elite Khmer ranger armed with classic Krama gear and heavy
                firepower. Rescue captive villagers from Cardamom rainforest outposts to the Storm
                Citadel Spire and dismantle five armored war machines.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handlePlayNow}
                  className="inline-flex items-center gap-2.5 border-2 border-amber-300 bg-amber-500 px-7 py-3.5 font-display text-2xl font-bold tracking-wider text-stone-950 shadow-[0_8px_24px_rgba(0,0,0,0.55)] hover:bg-amber-400 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Play className="h-5 w-5 fill-stone-950" />
                  {user ? 'Continue Campaign' : 'Play Now'}
                </button>
                <a
                  href="#missions"
                  className="inline-flex items-center gap-2 border border-stone-600 bg-[#101c16]/90 px-6 py-3.5 text-sm font-semibold text-stone-100 hover:border-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap"
                >
                  Explore Missions
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>

              {authReady && user && (
                <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-300">
                  <span>
                    Signed in as <strong className="text-amber-300">{account?.username || user.displayName || 'Warrior'}</strong>
                  </span>
                  <span aria-hidden="true" className="text-stone-600">·</span>
                  <span className="font-mono tabular-nums">Best Score {progress.bestScore.toLocaleString()}</span>
                  <span aria-hidden="true" className="text-stone-600">·</span>
                  <span className="font-mono tabular-nums">{progress.coins.toLocaleString()} Coins</span>
                  <span aria-hidden="true" className="text-stone-600">·</span>
                  <button
                    type="button"
                    onClick={signOutUser}
                    className="text-stone-400 underline hover:text-stone-200 cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>

            {/* Quantified Campaign Metrics Strip */}
            <div className="mt-14 grid grid-cols-2 gap-4 border-t border-stone-800/90 pt-8 sm:grid-cols-4">
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums text-amber-400 sm:text-3xl">5</div>
                <div className="mt-1 text-xs text-stone-400">Cambodian Campaign Missions</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums text-amber-400 sm:text-3xl">5</div>
                <div className="mt-1 text-xs text-stone-400">Upgradeable Combat Weapons</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums text-amber-400 sm:text-3xl">5</div>
                <div className="mt-1 text-xs text-stone-400">Multi-Phase Armored Bosses</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums text-amber-400 sm:text-3xl">60 FPS</div>
                <div className="mt-1 text-xs text-stone-400">Desktop &amp; Mobile Landscape Engine</div>
              </div>
            </div>
          </div>
        </section>

        {/* Story & Introduction */}
        <section id="story" className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-5">
              <div className="text-xs font-semibold tracking-wider text-amber-400">
                01. Campaign Story
              </div>
              <h2
                className="mt-2 font-display text-4xl font-bold tracking-tight text-stone-50 sm:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                Reclaim the Jungle, River, and Ancient Temples
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-stone-300">
                Mercenary armored divisions have occupied five strategic corridors across Cambodia,
                caging villagers behind fortified checkpoints from the Cardamom canopy to the
                sandstone galleries of Angkor.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-stone-400">
                Armed with a woven red-and-white Krama and an upgradeable arsenal, you fight solo
                through patrol squads, recon drones, and heavy siege engines. Every rescued villager
                and cleared mission saves straight to your cloud profile and global leaderboard rank.
              </p>

              <div className="mt-8 grid grid-cols-2 gap-6 border-t border-stone-800 pt-6">
                <div>
                  <div className="text-sm font-bold text-stone-100">Precision Combat</div>
                  <p className="mt-1 text-xs leading-relaxed text-stone-400">
                    Walk, sprint, crouch-fire, coyote-time jumps, tactical reloads, and arcing hand
                    grenades.
                  </p>
                </div>
                <div>
                  <div className="text-sm font-bold text-stone-100">Cloud Progression</div>
                  <p className="mt-1 text-xs leading-relaxed text-stone-400">
                    Unlock weapons, level up barrels to Lv.5, and carry coins across desktop and phone.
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
                <div className="flex items-center gap-2 text-xs text-stone-300">
                  <span className="font-semibold text-amber-300">Handcrafted Stages</span>
                  <span aria-hidden="true" className="text-stone-500">·</span>
                  <span>Angkor Sandstone Ruins, Cardamom Jungle &amp; Mekong Twilight</span>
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
                  02. Campaign Operations
                </div>
                <h2 className="mt-2 font-display text-4xl font-bold tracking-tight text-stone-50 sm:text-5xl">
                  Five Missions &amp; Mechanical Bosses
                </h2>
              </div>
              <p className="max-w-md text-sm text-stone-400">
                Every sector culminates in a two-phase boss encounter with telegraphed barrages and
                coin bounties.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {missions.map((mission) => (
                <article
                  key={mission.id}
                  className="flex flex-col justify-between border border-stone-800 bg-[#111f18] p-5 transition-colors hover:border-amber-500/50"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-stone-400">
                      <span className="font-mono font-bold text-amber-400">{mission.code}</span>
                      <span>{mission.subtitle}</span>
                    </div>

                    <h3 className="mt-2 font-display text-3xl font-bold text-stone-100">
                      {mission.name}
                    </h3>

                    <div className="my-4 flex h-36 items-center justify-center border border-stone-800/80 bg-[#0b1410] p-3">
                      <img
                        src={BOSS_ART_BY_MISSION[mission.id] || BOSS_ART_BY_MISSION[1]}
                        alt={`${mission.bossName} boss artwork`}
                        referrerPolicy="no-referrer"
                        className="max-h-28 w-auto object-contain"
                      />
                    </div>

                    <p className="text-xs leading-relaxed text-stone-300">
                      {mission.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-stone-800 pt-3.5 text-xs">
                    <span className="text-red-300 font-semibold">{mission.bossName}</span>
                    <span className="font-mono font-bold tabular-nums text-emerald-400">
                      +{mission.rewardCoins} Coins
                    </span>
                  </div>
                </article>
              ))}

              {/* Sixth Grid Tile: Direct Campaign Launch */}
              <div className="flex flex-col justify-between border border-amber-500/40 bg-[#15241b] p-6">
                <div>
                  <div className="text-xs font-semibold text-amber-400">Campaign Ready</div>
                  <h3 className="mt-2 font-display text-3xl font-bold text-stone-50">
                    Deploy to the Frontline
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-stone-300">
                    Create your warrior profile or sign in with Google to track cleared missions,
                    rescue totals, and climb the live global rankings.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handlePlayNow}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 bg-amber-500 px-5 py-3 font-display text-xl font-bold tracking-wider text-stone-950 hover:bg-amber-400 transition-colors cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-stone-950" />
                  {user ? 'Open Game Play' : 'Sign In to Play'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Character & Weapons Showcase */}
        <section id="arsenal" className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="text-xs font-semibold tracking-wider text-amber-400">
            03. Warrior &amp; Arsenal
          </div>
          <h2 className="mt-2 font-display text-4xl font-bold tracking-tight text-stone-50 sm:text-5xl">
            Customize Your Ranger and Loadout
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
                  <h3 className="font-display text-3xl font-bold text-stone-100">
                    Khmer Special Ranger
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-stone-400">
                    Four tactical uniforms with authentic woven Krama patterns, three headgear styles,
                    and custom weapon finishes unlocked through combat coins.
                  </p>
                </div>
              </div>

              <div className="mt-6 divide-y divide-stone-800/80 border-t border-stone-800">
                {outfits.map((outfit) => (
                  <div key={outfit.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <div className="text-sm font-semibold text-stone-100">{outfit.name}</div>
                      <div className="text-xs text-stone-400">{outfit.description}</div>
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums text-amber-400 whitespace-nowrap shrink-0">
                      {outfit.unlockCost === 0 ? 'Starter' : `${outfit.unlockCost} c`}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Weapon Selector & Specs */}
            <div className="flex flex-col justify-between border border-stone-800 bg-[#101c16] p-6 lg:col-span-7">
              <div>
                <div className="flex flex-wrap gap-2" role="tablist" aria-label="Weapon showcase selector">
                  {WEAPON_ORDER.map((id) => {
                    const item = weapons[id];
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
                        {item.shortName}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 flex h-52 items-center justify-center border border-stone-800 bg-[#0b130f] p-6">
                  <img
                    src={WEAPON_ART_BY_ID[selectedWeapon.id]}
                    alt={`${selectedWeapon.name} weapon artwork`}
                    referrerPolicy="no-referrer"
                    className="max-h-40 max-w-full object-contain"
                  />
                </div>

                <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="font-display text-3xl font-bold text-stone-100">
                      {selectedWeapon.name}
                    </h3>
                    <p className="text-xs text-stone-400">{selectedWeapon.role}</p>
                  </div>
                  <div className="font-mono text-sm font-bold tabular-nums text-amber-400">
                    {selectedWeapon.unlockCost === 0
                      ? 'Standard Issue'
                      : `Unlock · ${selectedWeapon.unlockCost} Coins`}
                  </div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-stone-800 pt-5 sm:grid-cols-4">
                <div>
                  <div className="text-xs text-stone-400">Base Damage</div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-stone-100">
                    {selectedWeapon.damage}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-stone-400">Magazine</div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-stone-100">
                    {selectedWeapon.magSize}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-stone-400">Fire Rate</div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-stone-100">
                    {Math.round(1000 / selectedWeapon.fireRateMs)}/s
                  </div>
                </div>
                <div>
                  <div className="text-xs text-stone-400">Reload</div>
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
              04. Platform Capabilities
            </div>
            <h2 className="mt-2 font-display text-4xl font-bold tracking-tight text-stone-50 sm:text-5xl">
              Built for Fast Sessions Anywhere
            </h2>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-12">
              <div className="border border-stone-800 bg-[#111f18] p-6 md:col-span-7">
                <Crosshair className="h-6 w-6 text-amber-400" />
                <h3 className="mt-4 font-display text-2xl font-bold text-stone-100">
                  Responsive Run-and-Gun Combat Engine
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">
                  Full sprite animations for walking, sprinting, crouching, aiming, recoil, jumping,
                  grenade throws, and explosions—tuned with hitstop, screen trauma, and custom Web
                  Audio combat effects.
                </p>
              </div>

              <div className="border border-stone-800 bg-[#111f18] p-6 md:col-span-5">
                <Smartphone className="h-6 w-6 text-amber-400" />
                <h3 className="mt-4 font-display text-2xl font-bold text-stone-100">
                  Auto-Landscape Mobile Controls
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">
                  Play smoothly on phones and tablets with automatic landscape orientation, a
                  multitouch virtual joystick, quick weapon icon switching, and ergonomic action
                  buttons.
                </p>
              </div>

              <div className="border border-stone-800 bg-[#111f18] p-6 md:col-span-5">
                <Trophy className="h-6 w-6 text-amber-400" />
                <h3 className="mt-4 font-display text-2xl font-bold text-stone-100">
                  Global Leaderboards &amp; Cloud Sync
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">
                  Every cleared mission records your score, kills, clear time, and coin rewards in
                  real time so you never lose your upgrades between devices.
                </p>
              </div>

              <div className="border border-stone-800 bg-[#111f18] p-6 md:col-span-7">
                <Shield className="h-6 w-6 text-amber-400" />
                <h3 className="mt-4 font-display text-2xl font-bold text-stone-100">
                  Secure Accounts &amp; Live Operations
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">
                  Sign in with Google or Email &amp; Password with protected player profiles, live
                  campaign balancing, and verified anti-tamper score tracking.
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
              KHMER WARRIOR
            </div>
            <p className="mt-1 text-xs text-stone-400">
              Original Cambodian-inspired 2D action game platform.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-stone-400">
            <Link href="/home" className="hover:text-amber-300 transition-colors">
              Home
            </Link>
            <Link href="/login" className="hover:text-amber-300 transition-colors">
              Player Login
            </Link>
            <Link href="/game-play" className="hover:text-amber-300 transition-colors">
              Play Game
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

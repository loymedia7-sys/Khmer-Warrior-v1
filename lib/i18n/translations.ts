import { MISSIONS } from '@/lib/game/levels';
import { HAIRS, OUTFITS } from '@/lib/game/outfits';
import { HairId, OutfitId, WeaponId, WeaponSkinId } from '@/lib/game/types';
import { WEAPON_SKINS, WEAPONS } from '@/lib/game/weapons';

export type Locale = 'en' | 'km';

export const LANGUAGE_STORAGE_KEY = 'khmer_warrior_lang_v1';

export function resolveLocale(
  queryLang?: string | null,
  storedLang?: string | null
): Locale {
  if (queryLang === 'km' || queryLang === 'kh') return 'km';
  if (queryLang === 'en') return 'en';
  if (storedLang === 'km' || storedLang === 'kh') return 'km';
  return 'en';
}

export interface LocalizedMissionCopy {
  name: string;
  subtitle: string;
  description: string;
  objectiveText: string;
  bossName: string;
}

export interface LocalizedWeaponCopy {
  name: string;
  shortName: string;
  role: string;
}

export interface LocalizedNamedDescCopy {
  name: string;
  description: string;
}

export interface TranslationDict {
  common: {
    brandTitle: string;
    languageLabel: string;
    english: string;
    khmer: string;
    coins: string;
    coinsShort: string;
    loading: string;
    close: string;
    cancel: string;
    save: string;
    refresh: string;
    backToHome: string;
    home: string;
    admin: string;
    signIn: string;
    signOut: string;
    logout: string;
  };
  nav: {
    story: string;
    missions: string;
    arsenal: string;
    features: string;
    playerLogin: string;
    playGame: string;
    adminDashboard: string;
  };
  home: {
    heroKickerLeft: string;
    heroKickerRight: string;
    heroTitle: string;
    heroDesc: string;
    continueCampaign: string;
    playNow: string;
    exploreMissions: string;
    launchGame: string;
    signedInAs: string;
    bestScore: string;
    statMissions: string;
    statWeapons: string;
    statBosses: string;
    statEngine: string;
    storyEyebrow: string;
    storyTitle: string;
    storyP1: string;
    storyP2: string;
    storyFeature1Title: string;
    storyFeature1Desc: string;
    storyFeature2Title: string;
    storyFeature2Desc: string;
    stagesHighlight: string;
    stagesPlaces: string;
    missionsEyebrow: string;
    missionsTitle: string;
    missionsDesc: string;
    campaignReady: string;
    deployTitle: string;
    deployDesc: string;
    openGamePlay: string;
    signInToPlay: string;
    arsenalEyebrow: string;
    arsenalTitle: string;
    rangerTitle: string;
    rangerDesc: string;
    starter: string;
    standardIssue: string;
    unlock: string;
    baseDamage: string;
    magazine: string;
    fireRate: string;
    reload: string;
    featuresEyebrow: string;
    featuresTitle: string;
    feature1Title: string;
    feature1Desc: string;
    feature2Title: string;
    feature2Desc: string;
    feature3Title: string;
    feature3Desc: string;
    feature4Title: string;
    feature4Desc: string;
    footerTagline: string;
  };
  login: {
    loadingAuth: string;
    portalEyebrow: string;
    portalTitle: string;
    portalDesc: string;
    benefit1Title: string;
    benefit1Desc: string;
    benefit2Title: string;
    benefit2Desc: string;
    benefit3Title: string;
    benefit3Desc: string;
    verifyingSession: string;
    connectingProfile: string;
    suspendedTitle: string;
    suspendedBodyPrefix: string;
    suspendedBodySuffix: string;
    returnHome: string;
    createProfileTitle: string;
    createProfileDesc: string;
    warriorUsername: string;
    usernamePlaceholder: string;
    selectAvatar: string;
    chooseAvatar: string;
    termsOnboarding: string;
    savingProfile: string;
    enterGamePlay: string;
    tabSignIn: string;
    tabRegister: string;
    tabReset: string;
    continueWithGoogle: string;
    orEmail: string;
    emailAddress: string;
    password: string;
    passwordPlaceholder: string;
    forgotPassword: string;
    signingIn: string;
    signInAndPlay: string;
    confirmPassword: string;
    min6Chars: string;
    repeatPassword: string;
    termsRegister: string;
    creatingAccount: string;
    createWarriorAccount: string;
    resetIntro: string;
    accountEmail: string;
    sendingReset: string;
    sendResetEmail: string;
    resetSentInfo: string;
    errMissingCreds: string;
    errUsernameLength: string;
    errInvalidEmail: string;
    errWeakPassword: string;
    errPasswordMismatch: string;
    errAcceptTerms: string;
    errSaveProfile: string;
    errInvalidCredential: string;
    errUserNotFound: string;
    errEmailInUse: string;
    errOperationNotAllowed: string;
    errPopupClosed: string;
    errTooManyRequests: string;
    errGenericAuth: string;
  };
  gameGate: {
    verifyingSession: string;
    redirectingLogin: string;
    loadingProfile: string;
    suspendedTitle: string;
    suspendedDesc: string;
    returnHome: string;
  };
  title: {
    best: string;
    missionsCount: string;
    soldier: string;
    missionPrefix: string;
    continueMission: string;
    playMission1: string;
    missions: string;
    armoryHero: string;
    leaderboard: string;
    settings: string;
    desktopControls: string;
    mobileControls: string;
  };
  hud: {
    hp: string;
    grenadeShort: string;
    missionPrefix: string;
    score: string;
    reload: string;
    jump: string;
    fire: string;
    offlineMode: string;
    bannedNotice: string;
    signInCanceledNotice: string;
    muteAudio: string;
    unmuteAudio: string;
    restartMission: string;
    pauseGame: string;
  };
  pause: {
    paused: string;
    resume: string;
    restartMission: string;
    selectMission: string;
    mainTitle: string;
  };
  outcome: {
    missionComplete: string;
    missionFailed: string;
    score: string;
    best: string;
    clearTime: string;
    progress: string;
    villagers: string;
    bossHp: string;
    coinsEarned: string;
    kills: string;
    nextMission: string;
    playAgain: string;
    tryAgain: string;
    upgradeArmory: string;
    mainTitle: string;
  };
  missionsModal: {
    title: string;
    subtitle: string;
    disabledByCommand: string;
    cleared: string;
    boss: string;
    villagers: string;
    deploy: string;
    disabled: string;
    locked: string;
  };
  armoryModal: {
    title: string;
    equippedUniform: string;
    weaponsTab: string;
    heroTab: string;
    levelPrefix: string;
    disabled: string;
    dmg: string;
    mag: string;
    rof: string;
    reload: string;
    unavailable: string;
    requiresMission: string;
    unlock: string;
    upgrade: string;
    maxLevel: string;
    uniformsHeading: string;
    equipped: string;
    equipUniform: string;
    headgearHeading: string;
    finishesHeading: string;
    active: string;
    standardIssue: string;
    anims: {
      idle: string;
      walk: string;
      run: string;
      shoot: string;
      jump: string;
      crouch: string;
      grenade: string;
      reload: string;
    };
  };
  leaderboardModal: {
    title: string;
    allMissions: string;
    signInPrompt: string;
    loading: string;
    error: string;
    empty: string;
    colRank: string;
    colWarrior: string;
    colMission: string;
    colKills: string;
    colScore: string;
  };
  settingsModal: {
    title: string;
    languageTitle: string;
    languageDesc: string;
    sfxVolume: string;
    muted: string;
    active: string;
    touchControls: string;
    touchControlsDesc: string;
    enabled: string;
    disabled: string;
    keyboardTitle: string;
    keyMove: string;
    keyJump: string;
    keyCrouch: string;
    keyShoot: string;
    keyGrenade: string;
    keySwitch: string;
    keyReload: string;
    keyPause: string;
    pwaPrompt: string;
    installApp: string;
    installIos: string;
    iosModalTitle: string;
    iosStep1: string;
    iosStep2: string;
    iosStep3: string;
  };
  admin: {
    verifying: string;
    commandAccessTitle: string;
    commandAccessDesc: string;
    signInAsAdmin: string;
    accessRestrictedTitle: string;
    unverifiedEmailPrefix: string;
    unverifiedEmailSuffix: string;
    nonAdminPrefix: string;
    nonAdminSuffix: string;
    playKhmerWarrior: string;
    superAdmin: string;
    adminConsole: string;
    openGame: string;
    landing: string;
    headerSubtitle: string;
    loadingRecords: string;
    nav: {
      overview: string;
      players: string;
      live_players: string;
      analytics: string;
      missions: string;
      weapons_items: string;
      leaderboard: string;
      reports: string;
      settings: string;
    };
    overview: {
      today: string;
      yesterday: string;
      last7d: string;
      last30d: string;
      thisMonth: string;
      allTime: string;
      custom: string;
      from: string;
      to: string;
      totalPlayers: string;
      onlinePlayers: string;
      newPlayersToday: string;
      totalGamesPlayed: string;
      totalPlaytime: string;
      totalCoinsEarned: string;
      missionsCompleted: string;
      bannedPlayers: string;
      dau: string;
      wau: string;
      mau: string;
      avgPlaytime: string;
      retention: string;
      chartSessionsTitle: string;
      chartMissionsTitle: string;
    };
    settings: {
      policyTitle: string;
      policySub: string;
      authorizedActive: string;
      restricted: string;
      soleAdminLabel: string;
      enforcedNote: string;
      globalConfigTitle: string;
      globalConfigSub: string;
      saveConfig: string;
      saving: string;
      announcementsTitle: string;
      announcementsSub: string;
      publishAnnouncement: string;
      publishing: string;
      auditLogsTitle: string;
      auditLogsSub: string;
    };
  };
}

export const TRANSLATIONS: Record<Locale, TranslationDict> = {
  en: {
    common: {
      brandTitle: 'KHMER WARRIOR',
      languageLabel: 'Language',
      english: 'EN',
      khmer: 'ខ្មែរ',
      coins: 'Coins',
      coinsShort: 'c',
      loading: 'Loading...',
      close: 'Close',
      cancel: 'Cancel',
      save: 'Save',
      refresh: 'Refresh',
      backToHome: 'Back to Home',
      home: 'Home',
      admin: 'Admin',
      signIn: 'Sign In',
      signOut: 'Sign Out',
      logout: 'Logout',
    },
    nav: {
      story: 'Story',
      missions: 'Missions',
      arsenal: 'Arsenal',
      features: 'Features',
      playerLogin: 'Player Login',
      playGame: 'Play Game',
      adminDashboard: 'Admin Dashboard',
    },
    home: {
      heroKickerLeft: 'Cambodian 2D Run-and-Gun Action',
      heroKickerRight: 'Browser & Mobile Ready',
      heroTitle: 'Defend the Kingdom Across Five Frontlines',
      heroDesc:
        'Step into the boots of an elite Khmer ranger armed with classic Krama gear and heavy firepower. Rescue captive villagers from Cardamom rainforest outposts to the Storm Citadel Spire and dismantle five armored war machines.',
      continueCampaign: 'Continue Campaign',
      playNow: 'Play Now',
      exploreMissions: 'Explore Missions',
      launchGame: 'Launch Game',
      signedInAs: 'Signed in as',
      bestScore: 'Best Score',
      statMissions: 'Cambodian Campaign Missions',
      statWeapons: 'Upgradeable Combat Weapons',
      statBosses: 'Multi-Phase Armored Bosses',
      statEngine: 'Desktop & Mobile Landscape Engine',
      storyEyebrow: '01. Campaign Story',
      storyTitle: 'Reclaim the Jungle, River, and Ancient Temples',
      storyP1:
        'Mercenary armored divisions have occupied five strategic corridors across Cambodia, caging villagers behind fortified checkpoints from the Cardamom canopy to the sandstone galleries of Angkor.',
      storyP2:
        'Armed with a woven red-and-white Krama and an upgradeable arsenal, you fight solo through patrol squads, recon drones, and heavy siege engines. Every rescued villager and cleared mission saves straight to your cloud profile and global leaderboard rank.',
      storyFeature1Title: 'Precision Combat',
      storyFeature1Desc:
        'Walk, sprint, crouch-fire, coyote-time jumps, tactical reloads, and arcing hand grenades.',
      storyFeature2Title: 'Cloud Progression',
      storyFeature2Desc:
        'Unlock weapons, level up barrels to Lv.5, and carry coins across desktop and phone.',
      stagesHighlight: 'Handcrafted Stages',
      stagesPlaces: 'Angkor Sandstone Ruins, Cardamom Jungle & Mekong Twilight',
      missionsEyebrow: '02. Campaign Operations',
      missionsTitle: 'Five Missions & Mechanical Bosses',
      missionsDesc:
        'Every sector culminates in a two-phase boss encounter with telegraphed barrages and coin bounties.',
      campaignReady: 'Campaign Ready',
      deployTitle: 'Deploy to the Frontline',
      deployDesc:
        'Create your warrior profile or sign in with Google to track cleared missions, rescue totals, and climb the live global rankings.',
      openGamePlay: 'Open Game Play',
      signInToPlay: 'Sign In to Play',
      arsenalEyebrow: '03. Warrior & Arsenal',
      arsenalTitle: 'Customize Your Ranger and Loadout',
      rangerTitle: 'Khmer Special Ranger',
      rangerDesc:
        'Four tactical uniforms with authentic woven Krama patterns, three headgear styles, and custom weapon finishes unlocked through combat coins.',
      starter: 'Starter',
      standardIssue: 'Standard Issue',
      unlock: 'Unlock',
      baseDamage: 'Base Damage',
      magazine: 'Magazine',
      fireRate: 'Fire Rate',
      reload: 'Reload',
      featuresEyebrow: '04. Platform Capabilities',
      featuresTitle: 'Built for Fast Sessions Anywhere',
      feature1Title: 'Responsive Run-and-Gun Combat Engine',
      feature1Desc:
        'Full sprite animations for walking, sprinting, crouching, aiming, recoil, jumping, grenade throws, and explosions—tuned with hitstop, screen trauma, and custom Web Audio combat effects.',
      feature2Title: 'Auto-Landscape Mobile Controls',
      feature2Desc:
        'Play smoothly on phones and tablets with automatic landscape orientation, a multitouch virtual joystick, quick weapon icon switching, and ergonomic action buttons.',
      feature3Title: 'Global Leaderboards & Cloud Sync',
      feature3Desc:
        'Every cleared mission records your score, kills, clear time, and coin rewards in real time so you never lose your upgrades between devices.',
      feature4Title: 'Secure Accounts & Live Operations',
      feature4Desc:
        'Sign in with Google or Email & Password with protected player profiles, live campaign balancing, and verified anti-tamper score tracking.',
      footerTagline: 'Original Cambodian-inspired 2D action game platform.',
    },
    login: {
      loadingAuth: 'Loading authentication...',
      portalEyebrow: 'Player Account Portal',
      portalTitle: 'Save Your Armory & Climb the Rankings',
      portalDesc:
        'Your mission unlocks, Lv.5 weapon upgrades, Krama outfits, and coin balance stay synced automatically across desktop and mobile sessions.',
      benefit1Title: 'Persistent Cloud Saves',
      benefit1Desc: 'Resume any mission right where you left off.',
      benefit2Title: 'Verified Leaderboards',
      benefit2Desc: 'Publish clear times and combat scores globally.',
      benefit3Title: 'Cross-Device Play',
      benefit3Desc: 'Keyboard controls on PC, auto-landscape touch on mobile.',
      verifyingSession: 'Verifying Session...',
      connectingProfile: 'Connecting to your Khmer Warrior cloud profile.',
      suspendedTitle: 'Account Suspended',
      suspendedBodyPrefix: 'The account',
      suspendedBodySuffix:
        'is currently restricted from accessing Khmer Warrior gameplay. Contact an administrator if you believe this was a mistake.',
      returnHome: 'Return Home',
      createProfileTitle: 'Create Warrior Profile',
      createProfileDesc: 'Choose your public callsign and portrait before deploying.',
      warriorUsername: 'Warrior Username',
      usernamePlaceholder: 'e.g. AngkorRanger',
      selectAvatar: 'Select Profile Avatar',
      chooseAvatar: 'Choose Avatar',
      termsOnboarding:
        'I agree to the Khmer Warrior fair-play Terms and Privacy Policy (profile data is used only for cloud saves and leaderboard rankings).',
      savingProfile: 'Saving Profile...',
      enterGamePlay: 'Enter Game Play',
      tabSignIn: 'Sign In',
      tabRegister: 'Create Account',
      tabReset: 'Reset Password',
      continueWithGoogle: 'Continue with Google',
      orEmail: 'or continue with email',
      emailAddress: 'Email Address',
      password: 'Password',
      passwordPlaceholder: 'Enter password',
      forgotPassword: 'Forgot password?',
      signingIn: 'Signing In...',
      signInAndPlay: 'Sign In & Play',
      confirmPassword: 'Confirm Password',
      min6Chars: 'Min. 6 characters',
      repeatPassword: 'Repeat password',
      termsRegister:
        'I agree to the Terms of Play and Privacy Policy for Khmer Warrior cloud profiles and global leaderboards.',
      creatingAccount: 'Creating Account...',
      createWarriorAccount: 'Create Warrior Account',
      resetIntro:
        'Enter the email address linked to your Khmer Warrior account and we will send a secure password reset link.',
      accountEmail: 'Account Email',
      sendingReset: 'Sending Reset Link...',
      sendResetEmail: 'Send Password Reset Email',
      resetSentInfo: 'Password reset link sent. Check your inbox and spam folder.',
      errMissingCreds: 'Enter both your email and password.',
      errUsernameLength: 'Username must be between 2 and 32 characters.',
      errInvalidEmail: 'Enter a valid email address.',
      errWeakPassword: 'Password must be at least 6 characters.',
      errPasswordMismatch: 'Passwords do not match.',
      errAcceptTerms: 'Please agree to the Terms of Play and Privacy Policy to continue.',
      errSaveProfile: 'Could not save your warrior profile. Please retry.',
      errInvalidCredential:
        'Incorrect email or password. Please check your credentials and try again.',
      errUserNotFound: 'No player account was found with that email address.',
      errEmailInUse:
        'That email is already registered. Switch to Sign In or reset your password.',
      errOperationNotAllowed:
        'Email & Password sign-in is not yet enabled in Firebase Console. Sign in with Google or enable Email/Password under Authentication -> Sign-in method.',
      errPopupClosed: 'Google sign-in popup was closed before completing.',
      errTooManyRequests: 'Too many attempts. Please wait a moment before trying again.',
      errGenericAuth: 'Authentication failed. Please verify your details and try again.',
    },
    gameGate: {
      verifyingSession: 'Verifying operative session...',
      redirectingLogin: 'Redirecting to player login...',
      loadingProfile: 'Loading tactical profile & armory...',
      suspendedTitle: 'ACCOUNT SUSPENDED',
      suspendedDesc:
        'Your Khmer Warrior account has been restricted by an administrator. Gameplay deployment and leaderboard submissions are currently disabled.',
      returnHome: 'Return Home',
    },
    title: {
      best: 'Best',
      missionsCount: 'Missions',
      soldier: 'Soldier',
      missionPrefix: 'Mission',
      continueMission: 'Continue Mission',
      playMission1: 'Play Mission 1',
      missions: 'Missions',
      armoryHero: 'Armory & Hero',
      leaderboard: 'Leaderboard',
      settings: 'Settings',
      desktopControls:
        'A / D Move · W / Space Jump · S Crouch · J / Click Shoot · K Grenade · Q / E Weapon · R Reload · Esc Pause',
      mobileControls:
        'Touch Joystick Move · Tap Fire, Jump & Grenade · Auto-Landscape Active',
    },
    hud: {
      hp: 'HP',
      grenadeShort: 'Grn',
      missionPrefix: 'Mission',
      score: 'Score',
      reload: 'RELOAD',
      jump: 'JUMP',
      fire: 'FIRE',
      offlineMode: 'Offline Mode — Local progress saved',
      bannedNotice: 'Account restricted — leaderboard submissions disabled.',
      signInCanceledNotice: 'Sign-in was canceled or blocked by popup settings.',
      muteAudio: 'Mute audio',
      unmuteAudio: 'Unmute audio',
      restartMission: 'Restart mission',
      pauseGame: 'Pause game',
    },
    pause: {
      paused: 'PAUSED',
      resume: 'Resume',
      restartMission: 'Restart Mission',
      selectMission: 'Select Mission',
      mainTitle: 'Main Title',
    },
    outcome: {
      missionComplete: 'MISSION COMPLETE',
      missionFailed: 'MISSION FAILED',
      score: 'Score',
      best: 'Best',
      clearTime: 'Clear Time',
      progress: 'Progress',
      villagers: 'Villagers',
      bossHp: 'Boss HP',
      coinsEarned: 'Coins Earned',
      kills: 'Kills',
      nextMission: 'Next Mission',
      playAgain: 'Play Again',
      tryAgain: 'Try Again',
      upgradeArmory: 'Upgrade Armory',
      mainTitle: 'Main Title',
    },
    missionsModal: {
      title: 'CAMPAIGN MISSIONS',
      subtitle: 'Complete each sector to unlock the next Cambodian operation',
      disabledByCommand: 'Disabled by Command',
      cleared: 'Cleared',
      boss: 'Boss',
      villagers: 'Villagers',
      deploy: 'Deploy',
      disabled: 'Disabled',
      locked: 'Locked',
    },
    armoryModal: {
      title: 'ARMORY & HERO',
      equippedUniform: 'Equipped Uniform',
      weaponsTab: 'Weapons & Upgrades',
      heroTab: 'Khmer Outfits & Gear',
      levelPrefix: 'Lv.',
      disabled: 'Disabled',
      dmg: 'DMG',
      mag: 'MAG',
      rof: 'ROF',
      reload: 'RELOAD',
      unavailable: 'Unavailable',
      requiresMission: 'Requires Mission',
      unlock: 'Unlock',
      upgrade: 'Upgrade',
      maxLevel: 'Max Level',
      uniformsHeading: 'KHMER TACTICAL UNIFORMS',
      equipped: 'Equipped',
      equipUniform: 'Equip Uniform',
      headgearHeading: 'HEADGEAR & KRAMA STYLE',
      finishesHeading: 'WEAPON FINISHES',
      active: 'Active',
      standardIssue: 'Standard Issue',
      anims: {
        idle: 'Idle',
        walk: 'Walk',
        run: 'Run',
        shoot: 'Shoot',
        jump: 'Jump',
        crouch: 'Crouch',
        grenade: 'Throw',
        reload: 'Reload',
      },
    },
    leaderboardModal: {
      title: 'GLOBAL RANKINGS',
      allMissions: 'All Missions',
      signInPrompt: 'Sign in with Google to publish your mission scores to the global leaderboard.',
      loading: 'Loading verified scores...',
      error: 'Unable to load live rankings right now.',
      empty:
        'No scores recorded for this mission yet. Complete a mission while signed in to claim Rank #1.',
      colRank: '#',
      colWarrior: 'Warrior',
      colMission: 'Mission',
      colKills: 'Kills',
      colScore: 'Score',
    },
    settingsModal: {
      title: 'SETTINGS & CONTROLS',
      languageTitle: 'Display Language',
      languageDesc: 'Switch interface text between English and Khmer (ភាសាខ្មែរ)',
      sfxVolume: 'Sound Effects Volume',
      muted: 'Muted',
      active: 'Active',
      touchControls: 'On-Screen Touch Controls',
      touchControlsDesc: 'Show virtual joystick, Fire, Jump, and Grenade buttons',
      enabled: 'Enabled',
      disabled: 'Disabled',
      keyboardTitle: 'PC Keyboard Controls',
      keyMove: 'Move Left & Right',
      keyJump: 'Jump',
      keyCrouch: 'Crouch',
      keyShoot: 'Shoot',
      keyGrenade: 'Throw Grenade',
      keySwitch: 'Switch Weapon',
      keyReload: 'Reload',
      keyPause: 'Pause',
      pwaPrompt: 'Install Khmer Warrior for offline full-screen play',
      installApp: 'Install App',
      installIos: 'Install on iOS',
      iosModalTitle: 'Install on iPhone or iPad',
      iosStep1: '1. Tap the Share icon in Safari.',
      iosStep2: '2. Scroll down and select Add to Home Screen.',
      iosStep3: '3. Launch Khmer Warrior in full-screen landscape mode.',
    },
    admin: {
      verifying: 'Verifying administrator credentials...',
      commandAccessTitle: 'ADMIN COMMAND ACCESS',
      commandAccessDesc:
        'Sign in with a verified Khmer Warrior administrator account to access live player telemetry, moderation tools, and platform configuration.',
      signInAsAdmin: 'Sign In as Admin',
      accessRestrictedTitle: 'ACCESS RESTRICTED',
      unverifiedEmailPrefix: 'Signed in as',
      unverifiedEmailSuffix:
        'but your email is not verified yet. Sign in with Google or verify your email link to unlock Admin Command Access.',
      nonAdminPrefix: 'Signed in as',
      nonAdminSuffix:
        'Standard player accounts do not have admin access. This command console is restricted exclusively to the authorized administrator account.',
      playKhmerWarrior: 'Play Khmer Warrior',
      superAdmin: 'Super Admin',
      adminConsole: 'Admin Console',
      openGame: 'Open Game',
      landing: 'Landing',
      headerSubtitle: 'Khmer Warrior Live Platform Operations · Real-time Cloud Firestore',
      loadingRecords: 'Loading live platform records from Cloud Firestore...',
      nav: {
        overview: 'Overview',
        players: 'Players',
        live_players: 'Live Players',
        analytics: 'Game Analytics',
        missions: 'Missions',
        weapons_items: 'Weapons & Items',
        leaderboard: 'Leaderboard',
        reports: 'Reports',
        settings: 'Admin Settings',
      },
      overview: {
        today: 'Today',
        yesterday: 'Yesterday',
        last7d: 'Last 7 Days',
        last30d: 'Last 30 Days',
        thisMonth: 'This Month',
        allTime: 'All Time',
        custom: 'Custom',
        from: 'From',
        to: 'To',
        totalPlayers: 'Total Players',
        onlinePlayers: 'Online Players',
        newPlayersToday: 'New Players Today',
        totalGamesPlayed: 'Total Games Played',
        totalPlaytime: 'Total Playtime',
        totalCoinsEarned: 'Total Coins Earned',
        missionsCompleted: 'Missions Completed',
        bannedPlayers: 'Banned Players',
        dau: 'DAU (24h)',
        wau: 'WAU (7d)',
        mau: 'MAU (30d)',
        avgPlaytime: 'Avg Playtime',
        retention: 'Player Retention',
        chartSessionsTitle: 'REGISTRATIONS & DAILY SESSIONS',
        chartMissionsTitle: 'MOST POPULAR MISSIONS',
      },
      settings: {
        policyTitle: 'SINGLE-ADMIN ACCESS POLICY',
        policySub:
          'Admin access is strictly locked to the verified administrator email. All other signed-in players receive standard player access only.',
        authorizedActive: 'Authorized Admin Active',
        restricted: 'Restricted',
        soleAdminLabel: 'Sole Authorized Administrator',
        enforcedNote: 'Enforced at both UI and Cloud Firestore security rules level.',
        globalConfigTitle: 'GLOBAL GAMEPLAY CONFIG',
        globalConfigSub: 'Live balance parameters loaded by /game-play',
        saveConfig: 'Save Global Config',
        saving: 'Saving...',
        announcementsTitle: 'PLATFORM ANNOUNCEMENTS',
        announcementsSub: 'Broadcast messages shown on the Khmer Warrior title screen',
        publishAnnouncement: 'Publish Announcement',
        publishing: 'Publishing...',
        auditLogsTitle: 'IMMUTABLE ADMIN AUDIT LOGS',
        auditLogsSub: 'Append-only security record enforced by Cloud Firestore rules',
      },
    },
  },
  km: {
    common: {
      brandTitle: 'យុទ្ធជនខ្មែរ',
      languageLabel: 'ភាសា',
      english: 'EN',
      khmer: 'ខ្មែរ',
      coins: 'កាក់',
      coinsShort: 'កាក់',
      loading: 'កំពុងផ្ទុក...',
      close: 'បិទ',
      cancel: 'បោះបង់',
      save: 'រក្សាទុក',
      refresh: 'ផ្ទុកឡើងវិញ',
      backToHome: 'ត្រឡប់ទៅទំព័រដើម',
      home: 'ទំព័រដើម',
      admin: 'អ្នកគ្រប់គ្រង',
      signIn: 'ចូលគណនី',
      signOut: 'ចាកចេញ',
      logout: 'ចាកចេញ',
    },
    nav: {
      story: 'សាច់រឿង',
      missions: 'បេសកកម្ម',
      arsenal: 'ឃ្លាំងអាវុធ',
      features: 'លក្ខណៈពិសេស',
      playerLogin: 'ចូលលេង',
      playGame: 'លេងហ្គេម',
      adminDashboard: 'ផ្ទាំងគ្រប់គ្រង',
    },
    home: {
      heroKickerLeft: 'ហ្គេមបាញ់ប្រហារ 2D បែបខ្មែរ',
      heroKickerRight: 'លេងបានទាំងកុំព្យូទ័រ និងទូរស័ព្ទ',
      heroTitle: 'ការពារមាតុភូមិឆ្លងកាត់សមរភូមិទាំងប្រាំ',
      heroDesc:
        'ចូលប្រយុទ្ធក្នុងតួនាទីជាទាហានពិសេសខ្មែរ ជាមួយក្រមាប្រពៃណី និងអាវុធធុនធ្ងន់។ ជួយសង្គ្រោះអ្នកភូមិពីព្រៃក្រវាញរហូតដល់បន្ទាយកំពូលព្យុះ និងកម្ទេចគ្រឿងចក្រសង្គ្រាមទាំងប្រាំ។',
      continueCampaign: 'បន្តយុទ្ធនាការ',
      playNow: 'លេងឥឡូវនេះ',
      exploreMissions: 'មើលបេសកកម្ម',
      launchGame: 'ចូលលេងហ្គេម',
      signedInAs: 'បានចូលជា',
      bestScore: 'ពិន្ទុខ្ពស់បំផុត',
      statMissions: 'បេសកកម្មប្រយុទ្ធនៅកម្ពុជា',
      statWeapons: 'អាវុធអាចដំឡើងកម្រិតបាន',
      statBosses: 'មេគ្រឿងចក្រសត្រូវពហុដំណាក់កាល',
      statEngine: 'ម៉ាស៊ីនហ្គេមលឿនសម្រាប់កុំព្យូទ័រ និងទូរស័ព្ទ',
      storyEyebrow: '០១. សាច់រឿងយុទ្ធនាការ',
      storyTitle: 'ដណ្ដើមយកព្រៃភ្នំ ទន្លេ និងប្រាសាទបុរាណមកវិញ',
      storyP1:
        'កងពលរថពាសដែកសត្រូវបានកាន់កាប់ច្រកយុទ្ធសាស្ត្រទាំងប្រាំនៅកម្ពុជា ដោយឃុំឃាំងប្រជាជនស្លូតត្រង់នៅពីក្រោយបន្ទាយការពារ ចាប់ពីជួរភ្នំក្រវាញរហូតដល់ប្រាសាទអង្គរ។',
      storyP2:
        'បំពាក់ដោយក្រមាក្រហមស និងឃ្លាំងអាវុធទំនើប អ្នកត្រូវប្រយុទ្ធតែម្នាក់ឯងឆ្លងកាត់កងល្បាត ដ្រូនឈ្លបយកការណ៍ និងរថពាសដែក។ រាល់ការជួយសង្គ្រោះ និងជ័យជម្នះត្រូវបានរក្សាទុកក្នុងគណនី និងតារាងពិន្ទុពិភពលោក។',
      storyFeature1Title: 'ការប្រយុទ្ធជាក់លាក់',
      storyFeature1Desc:
        'ដើរ រត់ លុតជង្គង់បាញ់ លោតគេចគ្រាប់ បញ្ចូលគ្រាប់រហ័ស និងបោះគ្រាប់បែកដៃ។',
      storyFeature2Title: 'រក្សាទុកលើពពក',
      storyFeature2Desc:
        'ដោះសោអាវុធ ដំឡើងកម្រិតដល់ Lv.5 និងរក្សាទុកកាក់ឆ្លងឧបករណ៍គ្រប់ពេល។',
      stagesHighlight: 'តំបន់ប្រយុទ្ធសិល្បៈខ្មែរ',
      stagesPlaces: 'ប្រាសាទថ្មភក់អង្គរ ព្រៃក្រវាញ និងដងទន្លេមេគង្គពេលព្រលប់',
      missionsEyebrow: '០២. ប្រតិបត្តិការបេសកកម្ម',
      missionsTitle: 'បេសកកម្មទាំងប្រាំ និងមេសត្រូវយន្ត',
      missionsDesc:
        'គ្រប់តំបន់បញ្ចប់ដោយការប្រយុទ្ធជាមួយមេសត្រូវពីរដំណាក់កាល ដើម្បីទទួលបានរង្វាន់កាក់ដ៏ច្រើន។',
      campaignReady: 'ត្រៀមប្រយុទ្ធ',
      deployTitle: 'ចេញដំណើរទៅសមរភូមិ',
      deployDesc:
        'បង្កើតគណនីយុទ្ធជន ឬចូលដោយប្រើ Google ដើម្បីរក្សាទុកបេសកកម្ម ចំនួនអ្នកភូមិដែលបានជួយ និងឡើងចំណាត់ថ្នាក់ពិភពលោក។',
      openGamePlay: 'បើកទំព័រលេងហ្គេម',
      signInToPlay: 'ចូលគណនីដើម្បីលេង',
      arsenalEyebrow: '០៣. យុទ្ធជន និងឃ្លាំងអាវុធ',
      arsenalTitle: 'ប្តូរឈុតយុទ្ធជន និងអាវុធប្រយុទ្ធ',
      rangerTitle: 'កងរ៉េនជ័រពិសេសខ្មែរ',
      rangerDesc:
        'ឯកសណ្ឋានប្រយុទ្ធបួនម៉ូតជាមួយក្រមាខ្មែរ មួកបីម៉ូត និងពណ៌អាវុធពិសេសដែលអាចដោះសោដោយប្រើកាក់។',
      starter: 'ឈុតដំបូង',
      standardIssue: 'អាវុធស្តង់ដារ',
      unlock: 'ដោះសោ',
      baseDamage: 'កម្លាំងបាញ់',
      magazine: 'គ្រាប់ក្នុងបង់',
      fireRate: 'ល្បឿនបាញ់',
      reload: 'បញ្ចូលគ្រាប់',
      featuresEyebrow: '០៤. សមត្ថភាពវេទិកា',
      featuresTitle: 'រចនាឡើងសម្រាប់លេងរហ័សគ្រប់ទីកន្លែង',
      feature1Title: 'ម៉ាស៊ីនប្រយុទ្ធ 2D រស់រវើក',
      feature1Desc:
        'មានចលនាពេញលេញសម្រាប់ការដើរ រត់ លុតជង្គង់ បាញ់ លោត បោះគ្រាប់បែក និងផ្ទុះ ព្រមទាំងសំឡេងប្រយុទ្ធដ៏រំភើប។',
      feature2Title: 'បញ្ជាលើទូរស័ព្ទបែបផ្ដេកស្វ័យប្រវត្តិ',
      feature2Desc:
        'លេងយ៉ាងរលូនលើទូរស័ព្ទ និងថេប្លេត ជាមួយប៊ូតុងចលនាផ្ដេកស្វ័យប្រវត្តិ និងប្តូរអាវុធដោយចុចរូបភាពរហ័ស។',
      feature3Title: 'តារាងពិន្ទុពិភពលោក និង Cloud Sync',
      feature3Desc:
        'រាល់បេសកកម្មដែលបានបញ្ចប់នឹងកត់ត្រាពិន្ទុ ចំនួនកម្ចាត់សត្រូវ និងរង្វាន់កាក់ដោយស្វ័យប្រវត្តិ។',
      feature4Title: 'គណនីមានសុវត្ថិភាពខ្ពស់',
      feature4Desc:
        'ចូលដោយប្រើ Google ឬអ៊ីមែល និងពាក្យសម្ងាត់ ជាមួយការការពារទិន្នន័យ និងការផ្ទៀងផ្ទាត់ពិន្ទុត្រឹមត្រូវ។',
      footerTagline: 'វេទិកាហ្គេមប្រយុទ្ធ 2D បំផុសគំនិតពីវប្បធម៌ខ្មែរ។',
    },
    login: {
      loadingAuth: 'កំពុងផ្ទុកប្រព័ន្ធចូលគណនី...',
      portalEyebrow: 'ច្រកគណនីអ្នកលេង',
      portalTitle: 'រក្សាទុកឃ្លាំងអាវុធ និងឡើងតារាងពិន្ទុ',
      portalDesc:
        'ការដោះសោបេសកកម្ម ការដំឡើងអាវុធ Lv.5 ឈុតក្រមា និងកាក់របស់អ្នក ត្រូវបានរក្សាទុកដោយស្វ័យប្រវត្តិទាំងលើកុំព្យូទ័រ និងទូរស័ព្ទ។',
      benefit1Title: 'រក្សាទុកលើ Cloud ជានិច្ច',
      benefit1Desc: 'បន្តបេសកកម្មពីកន្លែងដែលអ្នកបានឈប់គ្រប់ពេល។',
      benefit2Title: 'តារាងពិន្ទុត្រឹមត្រូវ',
      benefit2Desc: 'បង្ហាញពេលវេលា និងពិន្ទុប្រយុទ្ធលើតារាងពិភពលោក។',
      benefit3Title: 'លេងបានគ្រប់ឧបករណ៍',
      benefit3Desc: 'ប្រើក្ដារចុចលើ PC និងប៊ូតុងប៉ះផ្ដេកស្វ័យប្រវត្តិលើទូរស័ព្ទ។',
      verifyingSession: 'កំពុងផ្ទៀងផ្ទាត់គណនី...',
      connectingProfile: 'កំពុងភ្ជាប់ទៅកាន់ទម្រង់យុទ្ធជនខ្មែររបស់អ្នក។',
      suspendedTitle: 'គណនីត្រូវបានផ្អាក',
      suspendedBodyPrefix: 'គណនី',
      suspendedBodySuffix:
        'ត្រូវបានរឹតត្បិតមិនឱ្យចូលលេងហ្គេមយុទ្ធជនខ្មែរនៅពេលនេះ។ សូមទាក់ទងអ្នកគ្រប់គ្រងប្រសិនបើមានការភាន់ច្រឡំ។',
      returnHome: 'ត្រឡប់ទៅទំព័រដើម',
      createProfileTitle: 'បង្កើតទម្រង់យុទ្ធជន',
      createProfileDesc: 'ជ្រើសរើសឈ្មោះហៅក្រៅ និងរូបតំណាងមុនចូលសមរភូមិ។',
      warriorUsername: 'ឈ្មោះយុទ្ធជន',
      usernamePlaceholder: 'ឧ. AngkorRanger',
      selectAvatar: 'ជ្រើសរើសរូបតំណាង',
      chooseAvatar: 'ជ្រើសរើសរូប',
      termsOnboarding:
        'ខ្ញុំយល់ព្រមតាមលក្ខខណ្ឌលេងត្រឹមត្រូវ និងគោលការណ៍ឯកជនភាពរបស់យុទ្ធជនខ្មែរ។',
      savingProfile: 'កំពុងរក្សាទុកទម្រង់...',
      enterGamePlay: 'ចូលលេងហ្គេម',
      tabSignIn: 'ចូលគណនី',
      tabRegister: 'បង្កើតគណនី',
      tabReset: 'ប្តូរពាក្យសម្ងាត់',
      continueWithGoogle: 'បន្តជាមួយ Google',
      orEmail: 'ឬបន្តជាមួយអ៊ីមែល',
      emailAddress: 'អាសយដ្ឋានអ៊ីមែល',
      password: 'ពាក្យសម្ងាត់',
      passwordPlaceholder: 'បញ្ចូលពាក្យសម្ងាត់',
      forgotPassword: 'ភ្លេចពាក្យសម្ងាត់?',
      signingIn: 'កំពុងចូលគណនី...',
      signInAndPlay: 'ចូលគណនី និងលេង',
      confirmPassword: 'បញ្ជាក់ពាក្យសម្ងាត់',
      min6Chars: 'យ៉ាងតិច ៦ តួអក្សរ',
      repeatPassword: 'បញ្ចូលពាក្យសម្ងាត់ម្តងទៀត',
      termsRegister:
        'ខ្ញុំយល់ព្រមតាមលក្ខខណ្ឌលេង និងគោលការណ៍ឯកជនភាពសម្រាប់គណនីយុទ្ធជនខ្មែរ។',
      creatingAccount: 'កំពុងបង្កើតគណនី...',
      createWarriorAccount: 'បង្កើតគណនីយុទ្ធជន',
      resetIntro:
        'បញ្ចូលអាសយដ្ឋានអ៊ីមែលដែលភ្ជាប់ជាមួយគណនីយុទ្ធជនខ្មែររបស់អ្នក ដើម្បីទទួលបានតំណកំណត់ពាក្យសម្ងាត់ថ្មី។',
      accountEmail: 'អ៊ីមែលគណនី',
      sendingReset: 'កំពុងផ្ញើតំណ...',
      sendResetEmail: 'ផ្ញើអ៊ីមែលកំណត់ពាក្យសម្ងាត់ឡើងវិញ',
      resetSentInfo: 'បានផ្ញើតំណប្តូរពាក្យសម្ងាត់ហើយ។ សូមពិនិត្យប្រអប់សំបុត្រ ឬ Spam។',
      errMissingCreds: 'សូមបញ្ចូលទាំងអ៊ីមែល និងពាក្យសម្ងាត់។',
      errUsernameLength: 'ឈ្មោះយុទ្ធជនត្រូវមានពី ២ ទៅ ៣២ តួអក្សរ។',
      errInvalidEmail: 'សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលឱ្យបានត្រឹមត្រូវ។',
      errWeakPassword: 'ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។',
      errPasswordMismatch: 'ពាក្យសម្ងាត់ទាំងពីរមិនដូចគ្នាទេ។',
      errAcceptTerms: 'សូមយល់ព្រមតាមលក្ខខណ្ឌលេង និងគោលការណ៍ឯកជនភាពជាមុនសិន។',
      errSaveProfile: 'មិនអាចរក្សាទុកទម្រង់យុទ្ធជនបានទេ។ សូមព្យាយាមម្តងទៀត។',
      errInvalidCredential: 'អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវទេ។ សូមពិនិត្យម្តងទៀត។',
      errUserNotFound: 'រកមិនឃើញគណនីអ្នកលេងជាមួយអ៊ីមែលនេះទេ។',
      errEmailInUse: 'អ៊ីមែលនេះត្រូវបានចុះឈ្មោះរួចហើយ។ សូមប្តូរទៅចូលគណនី។',
      errOperationNotAllowed:
        'ការចូលដោយអ៊ីមែលមិនទាន់បានបើកក្នុង Firebase Console ទេ។ សូមចូលជាមួយ Google។',
      errPopupClosed: 'ផ្ទាំងចូលគណនី Google ត្រូវបានបិទមុនពេលបញ្ចប់។',
      errTooManyRequests: 'ព្យាយាមច្រើនដងពេក។ សូមរង់ចាំបន្តិចមុននឹងសាកល្បងម្តងទៀត។',
      errGenericAuth: 'ការផ្ទៀងផ្ទាត់បរាជ័យ។ សូមពិនិត្យព័ត៌មានរបស់អ្នកម្តងទៀត។',
    },
    gameGate: {
      verifyingSession: 'កំពុងផ្ទៀងផ្ទាត់គណនីអ្នកលេង...',
      redirectingLogin: 'កំពុងបញ្ជូនទៅទំព័រចូលគណនី...',
      loadingProfile: 'កំពុងផ្ទុកទម្រង់ និងឃ្លាំងអាវុធ...',
      suspendedTitle: 'គណនីត្រូវបានផ្អាក',
      suspendedDesc:
        'គណនីយុទ្ធជនខ្មែររបស់អ្នកត្រូវបានរឹតត្បិតដោយអ្នកគ្រប់គ្រង។ ការលេង និងការបញ្ជូនពិន្ទុត្រូវបានបិទជាបណ្តោះអាសន្ន។',
      returnHome: 'ត្រឡប់ទៅទំព័រដើម',
    },
    title: {
      best: 'ពិន្ទុខ្ពស់',
      missionsCount: 'បេសកកម្ម',
      soldier: 'យុទ្ធជន',
      missionPrefix: 'បេសកកម្ម',
      continueMission: 'បន្តបេសកកម្ម',
      playMission1: 'លេងបេសកកម្មទី ១',
      missions: 'បេសកកម្ម',
      armoryHero: 'ឃ្លាំងអាវុធ និងយុទ្ធជន',
      leaderboard: 'តារាងពិន្ទុ',
      settings: 'ការកំណត់',
      desktopControls:
        'A / D ផ្លាស់ទី · W / Space លោត · S លុតជង្គង់ · J / ចុចម៉ៅ បាញ់ · K គ្រាប់បែក · Q / E អាវុធ · R បញ្ចូលគ្រាប់ · Esc ផ្អាក',
      mobileControls:
        'ប្រើដៃបញ្ជាខាងឆ្វេង · ចុចប៊ូតុងបាញ់ លោត និងគ្រាប់បែក · អេក្រង់ផ្ដេកស្វ័យប្រវត្តិ',
    },
    hud: {
      hp: 'ឈាម',
      grenadeShort: 'គ្រាប់បែក',
      missionPrefix: 'បេសកកម្ម',
      score: 'ពិន្ទុ',
      reload: 'បញ្ចូល',
      jump: 'លោត',
      fire: 'បាញ់',
      offlineMode: 'មុខងារគ្មានអ៊ីនធឺណិត — បានរក្សាទុកក្នុងឧបករណ៍',
      bannedNotice: 'គណនីត្រូវបានរឹតត្បិត — មិនអាចផ្ញើពិន្ទុបានទេ។',
      signInCanceledNotice: 'ការចូលគណនីត្រូវបានបោះបង់ ឬរារាំងដោយ Popup។',
      muteAudio: 'បិទសំឡេង',
      unmuteAudio: 'បើកសំឡេង',
      restartMission: 'លេងបេសកកម្មឡើងវិញ',
      pauseGame: 'ផ្អាកហ្គេម',
    },
    pause: {
      paused: 'ផ្អាកហ្គេម',
      resume: 'បន្តលេង',
      restartMission: 'ចាប់ផ្តើមឡើងវិញ',
      selectMission: 'ជ្រើសបេសកកម្ម',
      mainTitle: 'ទំព័រដើមហ្គេម',
    },
    outcome: {
      missionComplete: 'បេសកកម្មជោគជ័យ',
      missionFailed: 'បេសកកម្មបរាជ័យ',
      score: 'ពិន្ទុ',
      best: 'ខ្ពស់បំផុត',
      clearTime: 'រយៈពេល',
      progress: 'វឌ្ឍនភាព',
      villagers: 'អ្នកភូមិ',
      bossHp: 'ឈាមមេសត្រូវ',
      coinsEarned: 'កាក់ទទួលបាន',
      kills: 'កម្ចាត់',
      nextMission: 'បេសកកម្មបន្ទាប់',
      playAgain: 'លេងម្តងទៀត',
      tryAgain: 'ព្យាយាមម្តងទៀត',
      upgradeArmory: 'ដំឡើងអាវុធ',
      mainTitle: 'ទំព័រដើមហ្គេម',
    },
    missionsModal: {
      title: 'បេសកកម្មយុទ្ធនាការ',
      subtitle: 'បំពេញតំបន់នីមួយៗដើម្បីដោះសោប្រតិបត្តិការកម្ពុជាបន្ទាប់',
      disabledByCommand: 'ត្រូវបានបិទដោយអ្នកគ្រប់គ្រង',
      cleared: 'បានឆ្លងផុត',
      boss: 'មេសត្រូវ',
      villagers: 'អ្នកភូមិ',
      deploy: 'ចេញប្រយុទ្ធ',
      disabled: 'បានបិទ',
      locked: 'ជាប់សោ',
    },
    armoryModal: {
      title: 'ឃ្លាំងអាវុធ និងយុទ្ធជន',
      equippedUniform: 'ឈុតកំពុងពាក់',
      weaponsTab: 'អាវុធ និងការដំឡើងកម្រិត',
      heroTab: 'ឈុតខ្មែរ និងសម្ភារៈ',
      levelPrefix: 'កម្រិត',
      disabled: 'បានបិទ',
      dmg: 'កម្លាំង',
      mag: 'បង់គ្រាប់',
      rof: 'ល្បឿន',
      reload: 'បញ្ចូល',
      unavailable: 'មិនអាចប្រើបាន',
      requiresMission: 'ទាមទារបេសកកម្មទី',
      unlock: 'ដោះសោ',
      upgrade: 'ដំឡើងកម្រិត',
      maxLevel: 'កម្រិតខ្ពស់បំផុត',
      uniformsHeading: 'ឯកសណ្ឋានប្រយុទ្ធខ្មែរ',
      equipped: 'កំពុងពាក់',
      equipUniform: 'ពាក់ឈុតនេះ',
      headgearHeading: 'មួក និងម៉ូតក្រមា',
      finishesHeading: 'ពណ៌ និងក្បាច់អាវុធ',
      active: 'កំពុងប្រើ',
      standardIssue: 'ស្តង់ដារ',
      anims: {
        idle: 'ឈរ',
        walk: 'ដើរ',
        run: 'រត់',
        shoot: 'បាញ់',
        jump: 'លោត',
        crouch: 'លុត',
        grenade: 'បោះ',
        reload: 'បញ្ចូល',
      },
    },
    leaderboardModal: {
      title: 'តារាងពិន្ទុពិភពលោក',
      allMissions: 'គ្រប់បេសកកម្ម',
      signInPrompt: 'សូមចូលដោយប្រើ Google ដើម្បីរក្សាទុកពិន្ទុរបស់អ្នកលើតារាងពិភពលោក។',
      loading: 'កំពុងផ្ទុកពិន្ទុដែលបានផ្ទៀងផ្ទាត់...',
      error: 'មិនអាចផ្ទុកតារាងពិន្ទុបានទេនៅពេលនេះ។',
      empty: 'មិនទាន់មានពិន្ទុសម្រាប់បេសកកម្មនេះទេ។ បញ្ចប់បេសកកម្មដើម្បីទទួលចំណាត់ថ្នាក់លេខ ១!',
      colRank: 'លេខ',
      colWarrior: 'យុទ្ធជន',
      colMission: 'បេសកកម្ម',
      colKills: 'កម្ចាត់',
      colScore: 'ពិន្ទុ',
    },
    settingsModal: {
      title: 'ការកំណត់ និងការបញ្ជា',
      languageTitle: 'ភាសាបង្ហាញ',
      languageDesc: 'ប្តូរភាសារវាង English និង ភាសាខ្មែរ',
      sfxVolume: 'កម្រិតសំឡេងបែបផែន',
      muted: 'បានបិទសំឡេង',
      active: 'បើកសំឡេង',
      touchControls: 'ប៊ូតុងបញ្ជាលើអេក្រង់',
      touchControlsDesc: 'បង្ហាញដៃបញ្ជា ប៊ូតុងបាញ់ លោត និងគ្រាប់បែក',
      enabled: 'បានបើក',
      disabled: 'បានបិទ',
      keyboardTitle: 'ការបញ្ជាដោយក្ដារចុច PC',
      keyMove: 'ផ្លាស់ទីឆ្វេង និងស្ដាំ',
      keyJump: 'លោត',
      keyCrouch: 'លុតជង្គង់',
      keyShoot: 'បាញ់',
      keyGrenade: 'បោះគ្រាប់បែក',
      keySwitch: 'ប្តូរអាវុធ',
      keyReload: 'បញ្ចូលគ្រាប់',
      keyPause: 'ផ្អាកហ្គេម',
      pwaPrompt: 'ដំឡើងកម្មវិធីយុទ្ធជនខ្មែរ ដើម្បីលេងពេញអេក្រង់',
      installApp: 'ដំឡើងកម្មវិធី',
      installIos: 'ដំឡើងលើ iOS',
      iosModalTitle: 'ដំឡើងលើ iPhone ឬ iPad',
      iosStep1: '១. ចុចលើរូបតំណាង Share ក្នុង Safari។',
      iosStep2: '២. អូសចុះក្រោម ហើយជ្រើស Add to Home Screen។',
      iosStep3: '៣. បើកលេងយុទ្ធជនខ្មែរជាទម្រង់ផ្ដេកពេញអេក្រង់។',
    },
    admin: {
      verifying: 'កំពុងផ្ទៀងផ្ទាត់សិទ្ធិអ្នកគ្រប់គ្រង...',
      commandAccessTitle: 'សិទ្ធិចូលផ្ទាំងគ្រប់គ្រង',
      commandAccessDesc:
        'សូមចូលគណនីអ្នកគ្រប់គ្រងដែលបានផ្ទៀងផ្ទាត់ ដើម្បីមើលទិន្នន័យអ្នកលេង ការគ្រប់គ្រង និងការកំណត់ប្រព័ន្ធ។',
      signInAsAdmin: 'ចូលជាអ្នកគ្រប់គ្រង',
      accessRestrictedTitle: 'មិនអនុញ្ញាតឱ្យចូល',
      unverifiedEmailPrefix: 'បានចូលជា',
      unverifiedEmailSuffix:
        'ប៉ុន្តែអ៊ីមែលរបស់អ្នកមិនទាន់ផ្ទៀងផ្ទាត់ទេ។ សូមចូលជាមួយ Google ដើម្បីបើកសិទ្ធិអ្នកគ្រប់គ្រង។',
      nonAdminPrefix: 'បានចូលជា',
      nonAdminSuffix:
        'គណនីអ្នកលេងធម្មតាមិនមានសិទ្ធិជាអ្នកគ្រប់គ្រងទេ។ ផ្ទាំងគ្រប់គ្រងនេះត្រូវបានកំណត់ផ្តាច់មុខសម្រាប់តែគណនីអ្នកគ្រប់គ្រងដែលបានអនុញ្ញាតប៉ុណ្ណោះ។',
      playKhmerWarrior: 'លេងយុទ្ធជនខ្មែរ',
      superAdmin: 'អ្នកគ្រប់គ្រងកំពូល',
      adminConsole: 'ផ្ទាំងគ្រប់គ្រង',
      openGame: 'បើកហ្គេម',
      landing: 'ទំព័រដើម',
      headerSubtitle: 'ប្រតិបត្តិការផ្ទាល់យុទ្ធជនខ្មែរ · Cloud Firestore ពេលវេលាពិត',
      loadingRecords: 'កំពុងផ្ទុកទិន្នន័យផ្ទាល់ពី Cloud Firestore...',
      nav: {
        overview: 'ទិដ្ឋភាពទូទៅ',
        players: 'អ្នកលេង',
        live_players: 'អ្នកកំពុងលេង',
        analytics: 'ការវិភាគហ្គេម',
        missions: 'បេសកកម្ម',
        weapons_items: 'អាវុធ និងសម្ភារៈ',
        leaderboard: 'តារាងពិន្ទុ',
        reports: 'របាយការណ៍',
        settings: 'ការកំណត់ប្រព័ន្ធ',
      },
      overview: {
        today: 'ថ្ងៃនេះ',
        yesterday: 'ម្សិលមិញ',
        last7d: '៧ ថ្ងៃចុងក្រោយ',
        last30d: '៣០ ថ្ងៃចុងក្រោយ',
        thisMonth: 'ខែនេះ',
        allTime: 'គ្រប់ពេល',
        custom: 'កំណត់ខ្លួនឯង',
        from: 'ចាប់ពី',
        to: 'ដល់',
        totalPlayers: 'អ្នកលេងសរុប',
        onlinePlayers: 'កំពុងអនឡាញ',
        newPlayersToday: 'អ្នកលេងថ្មីថ្ងៃនេះ',
        totalGamesPlayed: 'ចំនួនលេងសរុប',
        totalPlaytime: 'ពេលលេងសរុប',
        totalCoinsEarned: 'កាក់សរុបទទួលបាន',
        missionsCompleted: 'បេសកកម្មបានបញ្ចប់',
        bannedPlayers: 'គណនីត្រូវបានផ្អាក',
        dau: 'ប្រចាំថ្ងៃ (24h)',
        wau: 'ប្រចាំសប្ដាហ៍ (7d)',
        mau: 'ប្រចាំខែ (30d)',
        avgPlaytime: 'ពេលលេងមធ្យម',
        retention: 'អត្រាត្រឡប់មកលេង',
        chartSessionsTitle: 'ការចុះឈ្មោះ និងវគ្គលេងប្រចាំថ្ងៃ',
        chartMissionsTitle: 'បេសកកម្មពេញនិយមបំផុត',
      },
      settings: {
        policyTitle: 'គោលការណ៍អ្នកគ្រប់គ្រងតែម្នាក់គត់',
        policySub:
          'សិទ្ធិអ្នកគ្រប់គ្រងត្រូវបានចាក់សោផ្តាច់មុខសម្រាប់អ៊ីមែលអ្នកគ្រប់គ្រងដែលបានផ្ទៀងផ្ទាត់ប៉ុណ្ណោះ។ អ្នកលេងផ្សេងទៀតមានសិទ្ធិជាអ្នកលេងធម្មតា។',
        authorizedActive: 'អ្នកគ្រប់គ្រងផ្លូវការកំពុងសកម្ម',
        restricted: 'ត្រូវបានរឹតត្បិត',
        soleAdminLabel: 'អ្នកគ្រប់គ្រងតែម្នាក់គត់ដែលមានសិទ្ធិ',
        enforcedNote: 'អនុវត្តទាំងក្នុង UI និងច្បាប់សុវត្ថិភាព Cloud Firestore។',
        globalConfigTitle: 'ការកំណត់តុល្យភាពហ្គេម',
        globalConfigSub: 'តម្លៃកំណត់ផ្ទាល់សម្រាប់ /game-play',
        saveConfig: 'រក្សាទុកការកំណត់',
        saving: 'កំពុងរក្សាទុក...',
        announcementsTitle: 'សេចក្តីជូនដំណឹងលើវេទិកា',
        announcementsSub: 'សារផ្សព្វផ្សាយដែលបង្ហាញលើទំព័រដើមយុទ្ធជនខ្មែរ',
        publishAnnouncement: 'ផ្សព្វផ្សាយសេចក្តីជូនដំណឹង',
        publishing: 'កំពុងផ្សព្វផ្សាយ...',
        auditLogsTitle: 'កំណត់ត្រាសកម្មភាពអ្នកគ្រប់គ្រង',
        auditLogsSub: 'កំណត់ត្រាសុវត្ថិភាពដែលការពារដោយច្បាប់ Cloud Firestore',
      },
    },
  },
};

export const MISSIONS_KM: Record<number, LocalizedMissionCopy> = {
  1: {
    name: 'សង្គ្រោះព្រៃក្រវាញ',
    subtitle: 'ព្រៃទឹកភ្លៀងក្រវាញ',
    description:
      'ជ្រៀតចូលបន្ទាយឧទ្ទាមក្នុងព្រៃ ជួយសង្គ្រោះអ្នកភូមិខ្មែរដែលជាប់ឃុំ និងកម្ទេចរថពាសដែក Raider APC ដែលបិទស្ពានទន្លេ។',
    objectiveText: 'ជួយសង្គ្រោះអ្នកភូមិ និងកម្ទេចរថពាសដែក Raider APC',
    bossName: 'រថពាសដែកព្រៃ Raider APC',
  },
  2: {
    name: 'ការពារភូមិមាត់ទន្លេ',
    subtitle: 'ភូមិផ្ទះទឹកមេគង្គ',
    description:
      'ការពារភូមិមាត់ទន្លេនាពេលព្រលប់ ជួយគ្រួសារអ្នកភូមិតាមស្ពានឈើ និងបាញ់ទម្លាក់ឧទ្ធម្ភាគចក្រប្រយុទ្ធ Iron Wasp។',
    objectiveText: 'ការពារអ្នកភូមិ និងបាញ់ទម្លាក់ឧទ្ធម្ភាគចក្រ',
    bossName: 'ឧទ្ធម្ភាគចក្រ Iron Wasp',
  },
  3: {
    name: 'ប្រាសាទបុរាណអាថ៌កំបាំង',
    subtitle: 'ប្រាសាទអង្គរបុរាណ',
    description:
      'ឆ្លងកាត់ថែវថ្មភក់ដែលមានស្លែ គេចអន្ទាក់ដែកបុរាណ និងកម្ទេចមនុស្សយន្តថ្មបាយ័ន។',
    objectiveText: 'សម្អាតប្រាសាទ និងកម្ទេចយក្សថ្មបាយ័ន',
    bossName: 'យក្សថ្មបាយ័ន Colossus',
  },
  4: {
    name: 'បន្ទាយភ្នំដងរែក',
    subtitle: 'បន្ទាយខ្ពង់រាបដងរែក',
    description:
      'វាយលុកចូលបន្ទាយភ្នំរឹងមាំ កម្ចាត់កងពលពាសដែក និងបំផ្លាញរថក្រោះធុនធ្ងន់ Obsidian។',
    objectiveText: 'វាយបំបែកបន្ទាយ និងកម្ទេចរថក្រោះ Obsidian',
    bossName: 'រថក្រោះ Obsidian Siege Tank',
  },
  5: {
    name: 'សមរភូមិចុងក្រោយ',
    subtitle: 'កំពូលបន្ទាយព្យុះ',
    description:
      'វាយសម្រុកចូលបន្ទាយមេទ័ពក្រោមភ្លៀងព្យុះមូសុង កម្ចាត់កងអង្គរក្ស និងផ្តួលគ្រឿងចក្រយក្ស Iron Warlord។',
    objectiveText: 'កម្ទេចគ្រឿងចក្រយក្ស Iron Warlord Dreadnought',
    bossName: 'គ្រឿងចក្រយក្ស Iron Warlord',
  },
};

export const WEAPONS_KM: Record<WeaponId, LocalizedWeaponCopy> = {
  pistol: {
    name: 'កាំភ្លើងខ្លី មេគង្គ 9mm',
    shortName: 'កាំភ្លើងខ្លី',
    role: 'អាវុធជំនួយទុកចិត្តបាន · បញ្ចូលគ្រាប់រហ័ស',
  },
  rifle: {
    name: 'កាំភ្លើងវែង ក្រមា Carbine',
    shortName: 'កាំភ្លើងវែង',
    role: 'បាញ់ស្វ័យប្រវត្តិមានតុល្យភាព · ចម្ងាយមធ្យម',
  },
  shotgun: {
    name: 'កាំភ្លើងបាញ់រាយ ក្រវាញ',
    shortName: 'កាំភ្លើងបាញ់រាយ',
    role: 'គ្រាប់បែក ៥ គ្រាប់ · ប្រយុទ្ធជិតខ្លាំង',
  },
  mg: {
    name: 'កាំភ្លើងយន្តធ្ងន់ អង្គរ Vulcan',
    shortName: 'កាំភ្លើងយន្តធ្ងន់',
    role: 'បាញ់រះខ្លាំង · បង់គ្រាប់ធំ',
  },
  rocket: {
    name: 'កាំជ្រួច នាគ RPG-7',
    shortName: 'កាំជ្រួច',
    role: 'កម្លាំងផ្ទុះធំ · កម្ទេចរថពាសដែក',
  },
};

export const WEAPON_SKINS_KM: Record<WeaponSkinId, string> = {
  tactical: 'ពណ៌ព្រៃប្រយុទ្ធ',
  gold_angkor: 'ពណ៌មាសអង្គរ',
  jade_jungle: 'ពណ៌ថ្មខៀវក្រវាញ',
};

export const OUTFITS_KM: Record<OutfitId, LocalizedNamedDescCopy> = {
  ranger: {
    name: 'រ៉េនជ័រព្រៃក្រមា',
    description: 'ឯកសណ្ឋានបៃតងប្រយុទ្ធខ្មែរ ជាមួយក្រមាក្រហមសប្រពៃណី។',
  },
  angkor: {
    name: 'ឆ្មាំរាជវាំងអង្គរ',
    description: 'អាវក្រោះពណ៌ថ្មភក់ និងក្រហមរាជ្យ បំផុសគំនិតពីអ្នកការពារអង្គរបុរាណ។',
  },
  mekong: {
    name: 'ប្រតិបត្តិការស្រមោលមេគង្គ',
    description: 'ឈុតប្រយុទ្ធពេលយប់ពណ៌ខៀវងងឹត ជាមួយក្រមាខៀវស។',
  },
  lotus: {
    name: 'មេបញ្ជាការឈូកមាស',
    description: 'ឈុតមេទ័ពពណ៌មរកត និងមាស សម្រាប់សមរភូមិចុងក្រោយ។',
  },
};

export const HAIRS_KM: Record<HairId, LocalizedNamedDescCopy> = {
  krama: {
    name: 'ខ្សែក្បាលក្រមា',
    description: 'ចងក្រមាចក្រត្រងលើថ្ងាសតាមបែបប្រពៃណីយុទ្ធជនខ្មែរ។',
  },
  boonie: {
    name: 'មួកព្រៃយោធា',
    description: 'មួកកងល្បាតព្រៃទឹកភ្លៀងកម្ពុជា ដែលមានខ្សែក្រមាជុំវិញ។',
  },
  crew: {
    name: 'សក់ខ្លីទាហាន',
    description: 'កាត់សក់ខ្លីរៀបរយ ជាមួយក្រមារុំក។',
  },
};

export function getLocalizedMission(
  locale: Locale,
  missionId: number,
  override?: Partial<LocalizedMissionCopy>
): LocalizedMissionCopy {
  const base = MISSIONS.find((m) => m.id === missionId) || MISSIONS[0];
  const enCopy: LocalizedMissionCopy = {
    name: override?.name || base.name,
    subtitle: override?.subtitle || base.subtitle,
    description: override?.description || base.description,
    objectiveText: override?.objectiveText || base.objectiveText,
    bossName: override?.bossName || base.bossName,
  };
  if (locale !== 'km') return enCopy;
  const km = MISSIONS_KM[base.id] || MISSIONS_KM[1];
  return {
    name: !override?.name || override.name === base.name ? km.name : override.name,
    subtitle: !override?.subtitle || override.subtitle === base.subtitle ? km.subtitle : override.subtitle,
    description:
      !override?.description || override.description === base.description
        ? km.description
        : override.description,
    objectiveText:
      !override?.objectiveText || override.objectiveText === base.objectiveText
        ? km.objectiveText
        : override.objectiveText,
    bossName: !override?.bossName || override.bossName === base.bossName ? km.bossName : override.bossName,
  };
}

export function getLocalizedWeapon(
  locale: Locale,
  weaponId: WeaponId,
  override?: Partial<LocalizedWeaponCopy>
): LocalizedWeaponCopy {
  const base = WEAPONS[weaponId];
  const enCopy: LocalizedWeaponCopy = {
    name: override?.name || base.name,
    shortName: override?.shortName || base.shortName,
    role: override?.role || base.role,
  };
  if (locale !== 'km') return enCopy;
  const km = WEAPONS_KM[weaponId];
  return {
    name: !override?.name || override.name === base.name ? km.name : override.name,
    shortName:
      !override?.shortName || override.shortName === base.shortName ? km.shortName : override.shortName,
    role: !override?.role || override.role === base.role ? km.role : override.role,
  };
}

export function getLocalizedWeaponSkinName(locale: Locale, skinId: WeaponSkinId): string {
  if (locale === 'km') return WEAPON_SKINS_KM[skinId] || WEAPON_SKINS[skinId].name;
  return WEAPON_SKINS[skinId].name;
}

export function getLocalizedOutfit(
  locale: Locale,
  outfitId: OutfitId,
  override?: Partial<LocalizedNamedDescCopy>
): LocalizedNamedDescCopy {
  const base = OUTFITS[outfitId];
  const enCopy: LocalizedNamedDescCopy = {
    name: override?.name || base.name,
    description: override?.description || base.description,
  };
  if (locale !== 'km') return enCopy;
  const km = OUTFITS_KM[outfitId];
  return {
    name: !override?.name || override.name === base.name ? km.name : override.name,
    description:
      !override?.description || override.description === base.description
        ? km.description
        : override.description,
  };
}

export function getLocalizedHair(locale: Locale, hairId: HairId): LocalizedNamedDescCopy {
  if (locale === 'km') return HAIRS_KM[hairId] || HAIRS[hairId];
  return {
    name: HAIRS[hairId].name,
    description: HAIRS[hairId].description,
  };
}

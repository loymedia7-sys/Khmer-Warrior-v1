export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type WeaponId = 'pistol' | 'rifle' | 'shotgun' | 'mg' | 'rocket';

export type OutfitId = 'ranger' | 'angkor' | 'mekong' | 'lotus';
export type HairId = 'krama' | 'boonie' | 'crew';
export type WeaponSkinId = 'tactical' | 'gold_angkor' | 'jade_jungle';

export type EnemyType =
  | 'soldier'
  | 'scout'
  | 'armored'
  | 'heavy'
  | 'drone'
  | 'boss_apc'
  | 'boss_gunship'
  | 'boss_temple'
  | 'boss_tank'
  | 'boss_warlord';

export type HeroAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'fall'
  | 'land'
  | 'shoot'
  | 'crouch'
  | 'crouch_shoot'
  | 'reload'
  | 'grenade'
  | 'hurt'
  | 'death'
  | 'victory';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  shortName: string;
  role: string;
  damage: number;
  fireRateMs: number;
  magSize: number;
  reloadMs: number;
  projectileSpeed: number;
  range: number;
  pellets: number;
  spreadRad: number;
  splashRadius: number;
  unlockCost: number;
  upgradeCostBase: number;
  recoil: number;
  accentColor: string;
}

export interface OutfitDef {
  id: OutfitId;
  name: string;
  description: string;
  unlockCost: number;
  tunicColor: string;
  vestColor: string;
  pantsColor: string;
  kramaPrimary: string;
  kramaSecondary: string;
  accentGold: string;
}

export interface HairDef {
  id: HairId;
  name: string;
  description: string;
}

export interface WeaponSkinDef {
  id: WeaponSkinId;
  name: string;
  bodyColor: string;
  trimColor: string;
  unlockCost: number;
}

export interface PlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'ground' | 'bridge' | 'stone' | 'metal';
}

export interface HazardDef {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'spikes' | 'mine';
  damage: number;
}

export interface EnemySpawnDef {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  patrolMinX: number;
  patrolMaxX: number;
}

export interface VillagerSpawnDef {
  id: string;
  x: number;
  y: number;
}

export interface CrateSpawnDef {
  id: string;
  x: number;
  y: number;
  loot: 'medkit' | 'ammo' | 'grenade' | 'coins';
}

export type EnvironmentTheme = 'jungle' | 'village' | 'temple' | 'mountain' | 'citadel';

export interface MissionDef {
  id: number;
  code: string;
  name: string;
  subtitle: string;
  theme: EnvironmentTheme;
  description: string;
  objectiveText: string;
  worldWidth: number;
  groundY: number;
  checkpointX: number;
  bossArenaX: number;
  bossType: EnemyType;
  bossName: string;
  rewardCoins: number;
  difficulty: number;
  platforms: PlatformDef[];
  hazards: HazardDef[];
  enemies: EnemySpawnDef[];
  villagers: VillagerSpawnDef[];
  crates: CrateSpawnDef[];
}

export interface HeroState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  aimAngle: number;
  hp: number;
  maxHp: number;
  displayHp: number;
  grounded: boolean;
  crouching: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  invulnTimer: number;
  hurtTimer: number;
  landTimer: number;
  shootAnimTimer: number;
  grenadeAnimTimer: number;
  walkCycleDist: number;
  scaleX: number;
  scaleY: number;
  anim: HeroAnimState;
  weaponId: WeaponId;
  ammo: Record<WeaponId, number>;
  reloading: boolean;
  reloadTimer: number;
  fireCooldown: number;
  grenades: number;
  grenadeCooldown: number;
  checkpointX: number;
  checkpointReached: boolean;
  dead: boolean;
  deathTimer: number;
}

export interface EnemyEntity {
  id: string;
  type: EnemyType;
  isBoss: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  scoreValue: number;
  coinValue: number;
  patrolMinX: number;
  patrolMaxX: number;
  baseY: number;
  aiState: 'patrol' | 'chase' | 'windup' | 'attack' | 'recover' | 'ko';
  aiTimer: number;
  attackCooldown: number;
  hitFlashTimer: number;
  walkCycle: number;
  phase: 1 | 2;
  koTimer: number;
  shielded: boolean;
  telegraphTargetX: number;
  telegraphTargetY: number;
  active: boolean;
}

export interface Projectile {
  active: boolean;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  distanceTraveled: number;
  maxRange: number;
  splashRadius: number;
  color: string;
  isRocket: boolean;
}

export interface GrenadeEntity {
  active: boolean;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  fuseTimer: number;
  damage: number;
  splashRadius: number;
  rotation: number;
}

export interface VillagerEntity {
  id: string;
  x: number;
  y: number;
  rescued: boolean;
  cheerTimer: number;
  cageHp: number;
}

export interface CrateEntity {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  broken: boolean;
  loot: 'medkit' | 'ammo' | 'grenade' | 'coins';
}

export interface PickupEntity {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  kind: 'medkit' | 'ammo' | 'grenade' | 'coins';
  value: number;
  lifeTimer: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  kind: 'spark' | 'smoke' | 'fire' | 'casing' | 'text' | 'ring' | 'boom';
  text?: string;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  shootHeld: boolean;
  shootJustPressed: boolean;
  grenadeJustPressed: boolean;
  reloadJustPressed: boolean;
  prevWeaponJustPressed: boolean;
  nextWeaponJustPressed: boolean;
  selectWeaponSlot: number | null; // 1..5
  joyX: number; // -1..1
  joyY: number; // -1..1
  walkHeld?: boolean;
}

export interface GlobalGameConfig {
  difficultyMultiplier: number;
  startingCoins: number;
  heroMaxHp: number;
  startingGrenades: number;
  weaponDamageScale: number;
}

export interface PlayerProgressData {
  displayName: string;
  coins: number;
  bestScore: number;
  currentMission: number;
  completedMissions: number[];
  unlockedWeapons: WeaponId[];
  weaponLevels: Record<WeaponId, number>;
  unlockedOutfits: OutfitId[];
  equippedOutfit: OutfitId;
  equippedHair: HairId;
  equippedWeaponSkin: WeaponSkinId;
  totalKills: number;
  villagersRescued: number;
  gamesPlayed: number;
}

export interface RunSummary {
  victory: boolean;
  missionId: number;
  missionName: string;
  score: number;
  bestScore: number;
  coinsEarned: number;
  kills: number;
  villagersRescued: number;
  totalVillagers: number;
  clearTimeSec: number;
  progressPercent: number;
  bossHpPercent: number;
  damageTaken: number;
  weaponUsed?: WeaponId;
}

export interface HudSnapshot {
  state: GameState;
  hp: number;
  maxHp: number;
  displayHp: number;
  score: number;
  coins: number;
  kills: number;
  weaponId: WeaponId;
  ammo: number;
  magSize: number;
  reloading: boolean;
  reloadProgress: number;
  grenades: number;
  missionId: number;
  missionName: string;
  objectiveText: string;
  villagersRescued: number;
  totalVillagers: number;
  progressPercent: number;
  checkpointReached: boolean;
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  elapsedSec: number;
  unlockedWeapons: WeaponId[];
  runSummary: RunSummary | null;
}

export type UserRole = 'player' | 'admin' | 'super_admin';
export type AccountStatus = 'active' | 'inactive' | 'banned';
export type DeviceType = 'Desktop' | 'Tablet' | 'Mobile';
export type AdminRole = 'super_admin' | 'admin';

export interface LeaderboardRecord {
  id: string;
  uid: string;
  displayName: string;
  avatar?: string;
  score: number;
  missionId: number;
  missionName: string;
  kills: number;
  villagersRescued: number;
  clearTimeSec: number;
  outfitId: OutfitId;
  isPublic?: boolean;
  flagged?: boolean;
  createdAt?: unknown;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  active: boolean;
  authorUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserAccountRecord {
  id: string;
  uid: string;
  playerId?: string;
  username?: string;
  displayName: string;
  email: string;
  avatar?: string;
  role: UserRole;
  status?: AccountStatus;
  suspended: boolean;
  acceptedTermsAt?: unknown;
  lastLoginAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlayerStatsRecord {
  id: string;
  uid: string;
  playerId: string;
  username: string;
  avatar: string;
  totalPlaytimeSec: number;
  totalScore: number;
  totalCoins: number;
  currentLevel: number;
  completedMissions: number[];
  highestMission: number;
  deaths: number;
  selectedOutfit: OutfitId;
  selectedWeapon: WeaponId;
  gamesPlayed: number;
  totalKills: number;
  villagersRescued: number;
  weaponUsage: Record<WeaponId, number>;
  outfitUsage: Record<OutfitId, number>;
  lastActiveAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LivePlayerRecord {
  id: string;
  uid: string;
  playerId: string;
  username: string;
  avatar: string;
  currentMission: number;
  missionName: string;
  currentScore: number;
  sessionId: string;
  sessionStartedAt?: unknown;
  lastSeenAt?: unknown;
  deviceType: DeviceType;
  state: GameState;
}

export interface GameSessionRecord {
  id: string;
  uid: string;
  playerId: string;
  username: string;
  missionId: number;
  missionName: string;
  weaponId: WeaponId;
  outfitId: OutfitId;
  score: number;
  coinsEarned: number;
  kills: number;
  deaths: number;
  villagersRescued: number;
  durationSec: number;
  outcome: 'victory' | 'defeat' | 'abandoned';
  deviceType: DeviceType;
  startedAt?: unknown;
  endedAt?: unknown;
  createdAt?: unknown;
}

export interface MissionProgressRecord {
  id: string;
  uid: string;
  missionId: number;
  missionName: string;
  attempts: number;
  completions: number;
  deaths: number;
  bestScore: number;
  bestClearTimeSec: number;
  lastPlayedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ScoreRecord {
  id: string;
  uid: string;
  username: string;
  avatar: string;
  missionId: number;
  missionName: string;
  score: number;
  coinsEarned: number;
  kills: number;
  clearTimeSec: number;
  weaponId: WeaponId;
  outfitId: OutfitId;
  flagged: boolean;
  createdAt?: unknown;
}

export type CoinTransactionType =
  | 'mission_reward'
  | 'pickup'
  | 'armory_purchase'
  | 'admin_grant'
  | 'admin_deduct'
  | 'initial_bonus'
  | 'progress_reset';

export interface CoinTransactionRecord {
  id: string;
  uid: string;
  type: CoinTransactionType;
  amount: number;
  balanceAfter: number;
  reason: string;
  actorUid: string;
  createdAt?: unknown;
}

export interface LoginHistoryRecord {
  id: string;
  uid: string;
  email: string;
  provider: 'google' | 'password';
  deviceType: DeviceType;
  createdAt?: unknown;
}

export interface MissionCatalogOverride {
  id?: string;
  missionId: number;
  code: string;
  name: string;
  subtitle: string;
  description: string;
  objectiveText: string;
  rewardCoins: number;
  difficulty: number;
  enabled: boolean;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface WeaponCatalogOverride {
  id?: string;
  weaponId: WeaponId;
  name: string;
  shortName: string;
  role: string;
  unlockCost: number;
  upgradeCostBase: number;
  damage: number;
  requiredMission: number;
  enabled: boolean;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface OutfitCatalogOverride {
  id?: string;
  outfitId: OutfitId;
  name: string;
  description: string;
  unlockCost: number;
  requiredMission: number;
  enabled: boolean;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface ReportRecord {
  id: string;
  targetUid: string;
  targetUsername: string;
  reporterUid: string;
  reporterUsername: string;
  category: 'score_anomaly' | 'cheating' | 'harassment' | 'other';
  reason: string;
  status: 'open' | 'investigating' | 'resolved' | 'dismissed';
  resolutionNote: string;
  resolvedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminUserRecord {
  id: string;
  uid: string;
  email: string;
  username: string;
  role: AdminRole;
  grantedBy: string;
  grantedAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminLogRecord {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetUid: string;
  targetLabel: string;
  details: string;
  createdAt?: unknown;
}


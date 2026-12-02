import { CONFIG, type DebrisKind, type UpgradeId } from './config';
import { skills } from './data/skills';
import { defaultShipBuild, SHIP_PART_IDS } from './data/ship-parts';

export interface SaveData {
  version: 7;
  coins: number;
  upgrades: Record<UpgradeId, number>;
  unlockedMaps: number;
  selectedMap: number;
  bestRunScrap: number[];
  defeatedBosses: string[];
  showRange: boolean;
  pending: { units: number; assessedUnits: number; rate: number | null } | null;
  sound: number;
  muted: boolean;
  shake: boolean;
  rounds: number;
  collisionDamage: 'normal' | 'reduced' | 'off';
  reduceEffects: boolean;
  statistics: Record<string, number> & { damageTaken: number; breakdowns: number };
  relicsSeen: string[];
  pulseKey: boolean;
  consumables: Record<string, number>;
  equippedConsumables: string[];
  recentHauls: number[];
  workshopBlueprints: string[];
  iceInertiaReduced: boolean;
  prestige: {
    cores: number;
    spentCores: number;
    resets: number;
    creditsThisCycle: number;
    bossesThisCycle: number;
    shop: { creditStart: number; extraSeconds: number; droneStarts: number; relicChance: number; bossReward: number; startingScrap: number; hullReserve: number; damage: number; magnet: number; cooldown: number; appraisal: number; visitorLuck: number };
    transactionIds: string[];
  };
  commissions: {
    active: { id: string; clientId: string; objective: string; target: number; progress: number; reward: number; trustReward: number; completed: boolean }[];
    trust: Record<string, number>;
    nextRefreshDay: number;
  };
  visitor: { id: string; daysLeft: number; offers: { id: string; price: number }[] } | null;
  robot: { affinity: number; seen: string[]; adviceMode: 'normal' | 'few' | 'none'; adviceRuns: number; silenced: boolean };
  droneFleet: ('collector' | 'gunner' | 'magnet' | 'repair' | 'shield')[];
  cosmetics: string[];
  achievements: string[];
  logsRead: string[];
  logsUnlocked: string[];
  ship: {
    owned: Record<'hull' | 'wings' | 'engine' | 'cockpit' | 'hook', number[]>;
    equipped: ReturnType<typeof defaultShipBuild>;
    loadouts: ReturnType<typeof defaultShipBuild>[];
    blueprints: number;
    cosmetics: { skin?: string; paint?: string; decal?: string; trail?: string; cable?: string; hookHead?: string };
  };
  endless: { bestWave: Record<string, number>; active: { mapId: string; wave: number; hull: number; loot: number; seed: number } | null };
  settings: {
    language: 'es' | 'en';
    fxPreset: 'full' | 'reduced' | 'minimal';
    fx: { trails: boolean; sparks: boolean; lightning: boolean; camera: boolean; backgrounds: boolean; flashes: boolean; cameraIntensity: number; particleDensity: number; damageNumbers: 'off' | 's' | 'm' | 'l' };
    music: number;
    ambience: number;
  };
}

export interface Debris {
  id: number;
  kind: DebrisKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  spin: number;
  hp: number;
  maxHp: number;
  value: number;
  hitFlash: number;
  damaged: boolean;
  collecting: boolean;
  age?: number;
  shard?: boolean;
  corrosion?: number;
  corrosionTime?: number;
  boss?: boolean;
  bossPhase?: number;
  entryDelay?: number;
  coal?: boolean;
  relicId?: string;
  chargedUntil?: number;
  parentKind?: DebrisKind;
  bossDashCooldown?: number;
  bossDashTelegraph?: number;
  bossDashPause?: number;
  bossDashRemaining?: number;
  bossDashInterrupted?: boolean;
  dashTargetX?: number;
  dashTargetY?: number;
  bossOrbitAngle?: number;
  bossSummonTimer?: number;
  bossDashCount?: number;
  slowedUntil?: number;
  hostileDamageMultiplier?: number;
}
export interface FloatText {
  x: number;
  y: number;
  text: string;
  life: number;
  critical: boolean;
}
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}
export interface Weapon {
  update(dt: number, state: GameState): void;
  getStats(): { damage: number; cooldown: number; range: number };
}
export interface GameState {
  width: number;
  height: number;
  mode: 'base' | 'round';
  paused: boolean;
  endlessMode: boolean;
  endlessWave: number;
  save: SaveData;
  debris: Debris[];
  texts: FloatText[];
  particles: Particle[];
  ship: {
    vx: number;
    vy: number;
    x: number;
    y: number;
    angle: number;
    xTarget: number;
    yTarget: number;
    hull: number;
    maxHull: number;
    invulnerable: number;
  };
  shipSlots: Weapon[];
  pointer: { x: number; y: number; moved?: boolean; inside: boolean };
  time: number;
  roundDuration: number;
  scrap: number;
  cooldown: number;
  hook: {
    active: boolean;
    elapsed: number;
    targetId: number | null;
    originX: number;
    originY: number;
    targetX: number;
    targetY: number;
    phase: 'idle' | 'out' | 'back';
  };
  spawnTimer: number;
  nextId: number;
  bossSpawned: boolean;
  bossId: number | null;
  assessedUnits: number;
  hitCount: number;
  readyTime: number;
  pulseTime: number;
  appraisalRate: number;
  lastBanked: number;
  shake: number;
  settlementDone: boolean;
  pulse: { cooldown: number; charges: number; active: number; buffered: number };
  combo: { points: number; timer: number; decay: number; stormCooldown: number };
  arcs: { fromX: number; fromY: number; toX: number; toY: number; life: number }[];
  relics: string[];
  relicOffer: string | null;
  pulseSecond: number;
  patchTimer: number;
  shieldTimer: number;
  secondChanceUsed: boolean;
  pickupCount: number;
  activeConsumables: string[];
  gustTimer: number;
  gustRemaining: number;
  gustDirection: number;
  lunar: string[];
  drones: DroneUnit[];
  droneHealing: number;
  breakCount: number;
  damageTakenThisRun: number;
  bossDefeatedThisRun: boolean;
}

export interface DroneUnit {
  type: 'collector' | 'gunner' | 'magnet' | 'repair' | 'shield';
  x: number;
  y: number;
  angle: number;
  timer: number;
  targetId: number | null;
  shieldCharges: number;
  emergencyUsed: boolean;
}

const emptyUpgrades = () =>
  Object.fromEntries(skills.map((upgrade) => [upgrade.id, 0])) as Record<UpgradeId, number>;

export const defaultSave = (): SaveData => ({
  version: 7,
  coins: 0,
  upgrades: emptyUpgrades(),
  unlockedMaps: 1,
  selectedMap: 0,
  pending: null,
  defeatedBosses: [],
  showRange: true,
  bestRunScrap: CONFIG.maps.map(() => 0),
  sound: 0.35,
  muted: false,
  shake: true,
  rounds: 0,
  collisionDamage: 'normal',
  reduceEffects: false,
  statistics: { damageTaken: 0, breakdowns: 0 },
  relicsSeen: [],
  pulseKey: false,
  consumables: Object.fromEntries(
    [
      'golden_bait',
      'scavenger_bait',
      'explosive_bait',
      'eclipse_bait',
      'magnetic_bait',
      'extra_fuel',
      'calibrated_lenses',
      'hull_patch',
      'condenser',
      'hot_coil',
      'overload',
    ].map((id) => [id, 0]),
  ),
  equippedConsumables: [],
  recentHauls: [],
  workshopBlueprints: [],
  iceInertiaReduced: false,
  prestige: {
    cores: 0,
    spentCores: 0,
    resets: 0,
    creditsThisCycle: 0,
    bossesThisCycle: 0,
    shop: { creditStart: 0, extraSeconds: 0, droneStarts: 0, relicChance: 0, bossReward: 0, startingScrap: 0, hullReserve: 0, damage: 0, magnet: 0, cooldown: 0, appraisal: 0, visitorLuck: 0 },
    transactionIds: [],
  },
  commissions: { active: [], trust: {}, nextRefreshDay: 1 },
  visitor: null,
  robot: { affinity: 0, seen: [], adviceMode: 'normal', adviceRuns: 0, silenced: false },
  droneFleet: [],
  cosmetics: [],
  achievements: [],
  logsRead: [],
  logsUnlocked: [],
  ship: {
    owned: Object.fromEntries(SHIP_PART_IDS.map((id) => [id, [1]])) as SaveData['ship']['owned'],
    equipped: defaultShipBuild(),
    loadouts: [defaultShipBuild(), defaultShipBuild(), defaultShipBuild()],
    blueprints: 0,
    cosmetics: {},
  },
  endless: { bestWave: {}, active: null },
  settings: {
    language: 'es', fxPreset: 'full',
    fx: { trails: true, sparks: true, lightning: true, camera: true, backgrounds: true, flashes: false, cameraIntensity: 60, particleDensity: 100, damageNumbers: 'm' },
    music: 0.5, ambience: 0.35,
  },
});
export const newGameState = (save = defaultSave()): GameState => ({
  width: 1000,
  height: 700,
  mode: 'base',
  paused: false,
  endlessMode: false,
  endlessWave: 1,
  save,
  debris: [],
  texts: [],
  particles: [],
  ship: {
    vx: 0,
    vy: 0,
    x: 0,
    y: 0,
    angle: 0,
    xTarget: 0,
    yTarget: 0,
    hull: CONFIG.collision.baseHull,
    maxHull: CONFIG.collision.baseHull,
    invulnerable: 0,
  },
  shipSlots: [],
  pointer: { x: 0, y: 0, inside: false },
  time: 0,
  roundDuration: 15,
  scrap: 0,
  cooldown: 0,
  hook: {
    active: false,
    elapsed: 0,
    targetId: null,
    originX: 0,
    originY: 0,
    targetX: 0,
    targetY: 0,
    phase: 'idle',
  },
  spawnTimer: 0,
  nextId: 0,
  bossSpawned: false,
  bossId: null,
  assessedUnits: 0,
  hitCount: 0,
  readyTime: 0,
  pulseTime: 0,
  appraisalRate: 1,
  lastBanked: save.pending?.units ?? 0,
  shake: 0,
  settlementDone: !save.pending,
  pulse: { cooldown: 0, charges: 0, active: 0, buffered: 0 },
  combo: { points: 0, timer: 0, decay: 0, stormCooldown: 0 },
  arcs: [],
  relics: [],
  relicOffer: null,
  pulseSecond: -1,
  patchTimer: 10,
  shieldTimer: 0,
  secondChanceUsed: false,
  pickupCount: 0,
  activeConsumables: [],
  gustTimer: 0,
  gustRemaining: 0,
  gustDirection: 0,
  lunar: [],
  drones: [],
  droneHealing: 0,
  breakCount: 0,
  damageTakenThisRun: 0,
  bossDefeatedThisRun: false,
});

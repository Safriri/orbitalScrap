import { CONFIG, type DebrisKind, type UpgradeId } from './config';
import { rouletteResult } from './systems/economy';

export interface SaveData {
  version: 1;
  coins: number;
  upgrades: Record<UpgradeId, number>;
  unlockedMaps: number;
  selectedMap: number;
  mapProgress: number[];
  sound: number;
  muted: boolean;
  shake: boolean;
  rounds: number;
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
  boss?: boolean;
  bossPhase?: number;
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
  save: SaveData;
  debris: Debris[];
  texts: FloatText[];
  particles: Particle[];
  ship: { x: number; y: number; angle: number; xTarget: number; yTarget: number };
  shipSlots: Weapon[];
  pointer: { x: number; y: number; inside: boolean };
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
  bossPending: boolean;
  bossId: number | null;
  roulette: number;
  rouletteElapsed: number;
  lastBanked: number;
  shake: number;
  settlementDone: boolean;
}

const emptyUpgrades = () =>
  Object.fromEntries(CONFIG.upgrades.map((upgrade) => [upgrade.id, 0])) as Record<
    UpgradeId,
    number
  >;

export const defaultSave = (): SaveData => ({
  version: 1,
  coins: 0,
  upgrades: emptyUpgrades(),
  unlockedMaps: 1,
  selectedMap: 0,
  mapProgress: CONFIG.maps.map(() => 0),
  sound: 0.35,
  muted: false,
  shake: true,
  rounds: 0,
});
export const SAVE_KEY = 'orbital-scrap/save/v1';

export const loadSave = (storage: Storage = localStorage): SaveData => {
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (parsed.version !== 1 || typeof parsed.coins !== 'number' || !parsed.upgrades)
      throw new Error('Formato de guardado desconocido');
    const clean = defaultSave();
    clean.coins = Math.max(0, parsed.coins);
    clean.upgrades = { ...clean.upgrades, ...parsed.upgrades };
    clean.unlockedMaps = Math.max(1, Math.min(CONFIG.maps.length, parsed.unlockedMaps ?? 1));
    clean.selectedMap = Math.max(0, Math.min(clean.unlockedMaps - 1, parsed.selectedMap ?? 0));
    clean.mapProgress = CONFIG.maps.map((_, index) =>
      Math.max(0, parsed.mapProgress?.[index] ?? 0),
    );
    clean.sound = Math.max(0, Math.min(1, parsed.sound ?? clean.sound));
    clean.muted = parsed.muted ?? false;
    clean.shake = parsed.shake ?? true;
    clean.rounds = Math.max(0, parsed.rounds ?? 0);
    return clean;
  } catch {
    const old = storage.getItem(SAVE_KEY);
    if (old) storage.setItem(`${SAVE_KEY}/backup-${Date.now()}`, old);
    return defaultSave();
  }
};

export const persistSave = (save: SaveData, storage: Storage = localStorage): void =>
  storage.setItem(SAVE_KEY, JSON.stringify(save));

export const newGameState = (save = loadSave()): GameState => ({
  width: 1000,
  height: 700,
  mode: 'base',
  save,
  debris: [],
  texts: [],
  particles: [],
  ship: { x: 0, y: 0, angle: 0, xTarget: 0, yTarget: 0 },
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
  bossPending: false,
  bossId: null,
  roulette: rouletteResult(0),
  rouletteElapsed: 0,
  lastBanked: 0,
  shake: 0,
  settlementDone: true,
});

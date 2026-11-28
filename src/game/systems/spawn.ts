import { CONFIG, type DebrisKind } from '../config';
import type { Debris, GameState } from '../state';
import { clamp, distance, randomBetween } from '../../core/math';
export const density = (width: number, height: number) =>
  clamp(
    Math.round(((width * height) / 1e6) * CONFIG.spawn.densityPerMP),
    CONFIG.spawn.min,
    CONFIG.spawn.max,
  );
export const capacity = (state: GameState) =>
  Math.ceil(density(state.width, state.height) * CONFIG.spawn.capRatio);
export const createDebris = (
  state: GameState,
  width: number,
  height: number,
  kind: DebrisKind,
  random: () => number,
): Debris => {
  const edge = Math.floor(random() * 4);
  const inset =
    randomBetween(CONFIG.spawn.bandMin, CONFIG.spawn.bandMax, random) * Math.min(width, height);
  const x =
    edge === 0 ? inset : edge === 1 ? width - inset : randomBetween(inset, width - inset, random);
  const y =
    edge === 2 ? inset : edge === 3 ? height - inset : randomBetween(inset, height - inset, random);
  const centerX = width * (0.3 + random() * 0.4);
  const centerY = height * (0.25 + random() * 0.5);
  const direction = Math.atan2(centerY - y, centerX - x) + randomBetween(-0.7, 0.7, random);
  const definition = CONFIG.debris[kind];
  const map = CONFIG.maps[state.save.selectedMap]!;
  const hp = definition.hp * map.hp;
  return {
    id: state.nextId++,
    age: 0,
    kind,
    x,
    y,
    vx: Math.cos(direction) * randomBetween(CONFIG.spawn.driftMin, CONFIG.spawn.driftMax, random),
    vy: Math.sin(direction) * randomBetween(CONFIG.spawn.driftMin, CONFIG.spawn.driftMax, random),
    rotation: random() * Math.PI * 2,
    spin: randomBetween(-0.55, 0.55, random),
    hp,
    maxHp: hp,
    value: definition.value * map.value,
    hitFlash: 0,
    damaged: false,
    collecting: false,
  };
};

export function spawnField(state: GameState, count: number, random: () => number) {
  const weights = CONFIG.spawn.mix;
  for (let i = 0; i < count && state.debris.length < capacity(state); i++) {
    let roll = random() * weights.reduce((sum, row) => sum + row.weight, 0);
    const kind = (weights.find((row) => (roll -= row.weight) < 0) ?? weights[0]).kind;
    const radius = CONFIG.debris[kind].radius;
    for (let attempt = 0; attempt < 48; attempt++) {
      const piece = createDebris(state, state.width, state.height, kind, random);
      if (
        distance(piece, state.ship) < CONFIG.spawn.clearance ||
        state.debris.some(
          (other) => distance(piece, other) < radius + CONFIG.debris[other.kind].radius,
        )
      )
        continue;
      state.debris.push(piece);
      break;
    }
  }
}

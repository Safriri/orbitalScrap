import { CONFIG, type DebrisKind } from '../config';
import type { Debris, GameState } from '../state';
import { clamp, distance, randomBetween } from '../../core/math';
import { HAZARDS } from '../data/hazards';
import { deriveStats } from '../data/upgrades';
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
  const value = definition.value * map.value;
  const debris: Debris = {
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
    value,
    hitFlash: 0,
    damaged: false,
    collecting: false,
  };
  if (kind === 'comet_core') {
    debris.vx *= 2.5;
    debris.vy *= 2.5;
  }
  return debris;
};

export function spawnField(state: GameState, count: number, random: () => number) {
  const map = CONFIG.maps[state.save.selectedMap]!;
  const mapWeights = ('spawnMix' in map ? map.spawnMix : CONFIG.spawn.mix) as readonly {
    kind: DebrisKind;
    weight: number;
  }[];
  const baseWeights =
    state.activeConsumables.includes('explosive_bait') &&
    !mapWeights.some((row) => row.kind === 'explosive')
      ? [...mapWeights, { kind: 'explosive' as const, weight: 0.5 }]
      : mapWeights;
  const weights = baseWeights.map((row) => ({
    ...row,
    weight:
      row.weight *
      (state.activeConsumables.includes('scavenger_bait') &&
      (row.kind.includes('chunk') || row.kind.includes('satellite'))
        ? 1.5
        : 1) *
      (state.activeConsumables.includes('explosive_bait') && row.kind === 'explosive' ? 3 : 1),
  }));
  for (let i = 0; i < count && state.debris.length < capacity(state); i++) {
    const canSpawnGolden = !state.debris.some((item) => item.kind === 'golden');
    const roll = random();
    const goldenChance = canSpawnGolden
      ? deriveStats(state.save, false, state.relics, state.activeConsumables, state.lunar).goldenChance
      : 0;
    let kind: DebrisKind;
    if (roll < goldenChance) kind = 'golden';
    else {
      let kindRoll =
        ((roll - goldenChance) / (1 - goldenChance)) *
        weights.reduce((sum, row) => sum + row.weight, 0);
      kind = (weights.find((row) => (kindRoll -= row.weight) < 0) ?? weights[0]).kind;
    }
    const radius = CONFIG.debris[kind].radius;
    for (let attempt = 0; attempt < 48; attempt++) {
      const piece = createDebris(state, state.width, state.height, kind, random);
      if (kind === 'golden') {
        piece.vx *= 2.5;
        piece.vy *= 2.5;
      }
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

export function spawnHostile(state: GameState, random: () => number): boolean {
  if (state.debris.length >= capacity(state)) return false;
  const hostileMultiplier = deriveStats(
    state.save,
    false,
    state.relics,
    state.activeConsumables,
    state.lunar,
  ).hostileMultiplier;
  const weights = HAZARDS.map(
    (hazard) => (hazard.weightByWorld[state.save.selectedMap] ?? 0) * hostileMultiplier,
  );
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  if (totalWeight <= 0) return false;
  let roll = random();
  if (roll >= totalWeight) return false;
  const index = weights.findIndex((weight) => (roll -= weight) < 0);
  const hazard = HAZARDS[index < 0 ? 0 : index]!;
  const radius = CONFIG.debris[hazard.kind].radius;
  const speed = randomBetween(hazard.speed[0], hazard.speed[1], random);
  const edge = Math.floor(random() * 4);
  const sideCoordinate = () =>
    randomBetween(
      radius + CONFIG.hazards.edgePadding,
      (edge < 2 ? state.height : state.width) - radius - CONFIG.hazards.edgePadding,
      random,
    );
  let x =
    edge === 0
      ? -radius - CONFIG.hazards.spawnMargin
      : edge === 1
        ? state.width + radius + CONFIG.hazards.spawnMargin
        : sideCoordinate();
  let y =
    edge === 2
      ? -radius - CONFIG.hazards.spawnMargin
      : edge === 3
        ? state.height + radius + CONFIG.hazards.spawnMargin
        : sideCoordinate();
  let angle = [0, Math.PI, Math.PI / 2, -Math.PI / 2][edge]!;
  let safe = false;
  for (let attempt = 0; attempt < CONFIG.hazards.trajectoryAttempts; attempt += 1) {
    if (attempt > 0) {
      if (edge < 2) y = sideCoordinate();
      else x = sideCoordinate();
    }
    const inward =
      angle +
      randomBetween(-CONFIG.hazards.trajectorySpread, CONFIG.hazards.trajectorySpread, random);
    const vx = Math.cos(inward) * speed;
    const vy = Math.sin(inward) * speed;
    const shipDistance = distance({ x, y }, state.ship);
    const relativeVx = vx - state.ship.vx;
    const relativeVy = vy - state.ship.vy;
    const travelTime = Math.max(
      0,
      Math.min(
        CONFIG.hazards.safeTrajectorySeconds,
        ((state.ship.x - x) * relativeVx + (state.ship.y - y) * relativeVy) /
          (relativeVx * relativeVx + relativeVy * relativeVy),
      ),
    );
    const closest = distance(
      { x: x + vx * travelTime, y: y + vy * travelTime },
      {
        x: state.ship.x + state.ship.vx * travelTime,
        y: state.ship.y + state.ship.vy * travelTime,
      },
    );
    if (
      shipDistance >= CONFIG.hazards.minimumDistance &&
      closest >= CONFIG.shipRadius + radius + CONFIG.hazards.trajectoryMargin
    ) {
      angle = inward;
      safe = true;
      break;
    }
  }
  if (!safe) return false;
  const hostile = createDebris(state, state.width, state.height, hazard.kind, random);
  hostile.x = x;
  hostile.y = y;
  hostile.vx = Math.cos(angle) * speed;
  hostile.vy = Math.sin(angle) * speed;
  hostile.entryDelay = CONFIG.hazards.telegraphSeconds;
  hostile.age = CONFIG.spawn.fade;
  state.debris.push(hostile);
  return true;
}

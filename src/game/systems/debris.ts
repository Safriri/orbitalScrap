import { CONFIG, type DebrisKind } from '../config';
import { randomBetween } from '../../core/math';
import type { Debris, GameState } from '../state';
import { PALETTE } from '../../render/palette';
import { createDebris, capacity } from './spawn';
import { deriveStats } from '../data/upgrades';
import { HAZARDS, isHostileKind } from '../data/hazards';
import { chooseRelic, RELICS } from '../data/relics';
import { unlockLog } from '../data/logs';
export const addParticles = (
  state: GameState,
  x: number,
  y: number,
  color: string,
  count: number,
  random: () => number,
) => {
  const emission = Math.min(count, Math.max(0, CONFIG.fx.maxParticles - state.particles.length));
  for (let index = 0; index < emission; index += 1) {
    const angle = random() * Math.PI * 2;
    const speed = randomBetween(35, 190, random);
    const life = randomBetween(0.25, 0.75, random);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life,
      color,
      size: randomBetween(1.2, 3.6, random),
    });
  }
};

export const breakDebris = (
  state: GameState,
  item: Debris,
  random: () => number,
  chainDepth = 0,
) => {
  state.breakCount += 1;
  for (const achievement of ['break_100', 'break_1000', 'break_10000']) state.save.statistics[achievement] = (state.save.statistics[achievement] ?? 0) + 1;
  const storyWorld = CONFIG.maps[state.save.selectedMap]!.id;
  if (item.boss || ['golden', 'comet_core', 'satellite', 'frozen_satellite', 'ice_spike'].includes(item.kind)) {
    const log = unlockLog(storyWorld, state.save.logsUnlocked, random);
    if (log) state.save.logsUnlocked.push(log.id);
  }
  const hostile = isHostileKind(item.kind);
  const child: DebrisKind | null =
    item.kind === 'satellite'
      ? 'chunk'
      : item.kind === 'chunk' || item.kind === 'explosive'
        ? 'fragment'
        : item.kind === 'frozen_satellite'
          ? 'ice_chunk'
          : item.kind === 'ice_chunk'
            ? 'ice_fragment'
            : null;
  const tone =
    item.kind === 'golden' || item.kind === 'satellite'
      ? PALETTE.coin
      : item.kind === 'chunk'
        ? PALETTE.coral
        : PALETTE.mint;
  addParticles(state, item.x, item.y, tone, item.kind === 'satellite' ? 24 : 12, random);
  if (item.kind === 'explosive' && chainDepth < 2) {
    for (const nearby of state.debris) {
      if (
        nearby.id === item.id ||
        nearby.hp <= 0 ||
        Math.hypot(nearby.x - item.x, nearby.y - item.y) > 68
      )
        continue;
      nearby.hp -= 12;
      if (nearby.kind === 'explosive' && nearby.hp <= 0)
        breakDebris(state, nearby, random, chainDepth + 1);
    }
  }
  if (item.kind === 'golden') {
    if (state.time <= 1) state.save.statistics.golden_last_second = 1;
    const stats = deriveStats(state.save, false, state.relics, state.activeConsumables, state.lunar);
    state.scrap += item.value;
    state.assessedUnits +=
      item.value * stats.fragmentValue * CONFIG.relics.goldenValueMultiplier * stats.goldenMultiplier;
  }
  if (state.relics.includes('embers')) {
    for (const nearby of state.debris) {
      if (
        nearby.id !== item.id &&
        Math.hypot(nearby.x - item.x, nearby.y - item.y) <= CONFIG.impactRadius
      ) {
        nearby.corrosion = Math.max(nearby.corrosion ?? 0, 1);
        nearby.corrosionTime = Math.max(nearby.corrosionTime ?? 0, 4);
      }
    }
  }
  if (
    (item.kind === 'golden' &&
      random() <
        deriveStats(state.save, false, state.relics, state.activeConsumables, state.lunar).relicDropChance) ||
    (item.kind === 'comet_core' && random() < 0.2)
  ) {
    const relicExclusions = state.save.upgrades.compactor > 0 ? ['double_or_nothing'] : [];
    if (state.save.selectedMap !== 2) relicExclusions.push('frost_pulse');
    const relic = chooseRelic(state.relics, random, relicExclusions);
    if (relic) {
      const drop = createDebris(state, state.width, state.height, 'relic', random);
      drop.x = item.x;
      drop.y = item.y;
      drop.vx = randomBetween(-28, 28, random);
      drop.vy = randomBetween(-38, 12, random);
      drop.relicId = relic.id;
      state.debris.push(drop);
    }
  }
  if (item.boss) {
    state.bossDefeatedThisRun = true;
    state.bossId = null;
    const map = CONFIG.maps[state.save.selectedMap]!;
    const repeat = state.save.defeatedBosses.includes(map.id);
    if (!repeat) {
      state.save.defeatedBosses.push(map.id);
      state.save.prestige.bossesThisCycle += 1;
    }
    if (!repeat) {
      state.save.workshopBlueprints = [...new Set([...state.save.workshopBlueprints, map.id])];
      state.save.ship.blueprints += 1;
      const epicRelics = RELICS.filter(
        (relic) =>
          relic.rarity === 'epic' &&
          !state.relics.includes(relic.id) &&
          (state.save.selectedMap === 2 || relic.id !== 'frost_pulse'),
      );
      const reward = epicRelics[Math.floor(random() * epicRelics.length)];
      if (reward) {
        const drop = createDebris(state, state.width, state.height, 'relic', random);
        drop.x = item.x;
        drop.y = item.y;
        drop.relicId = reward.id;
        drop.age = 1;
        state.debris.push(drop);
      }
    }
    else if (state.save.rounds > 0 && state.save.rounds % 3 === 0) state.save.ship.blueprints += 1;
    state.save.statistics.first_boss = 1;
    state.save.statistics.bosses_3 = state.save.defeatedBosses.length;
    if (state.save.selectedMap === 2) state.save.statistics.boss_world_3 = 1;
    if (state.damageTakenThisRun <= 0 && state.save.collisionDamage !== 'off') state.save.statistics.boss_no_damage = 1;
    if (state.save.selectedMap + 1 < CONFIG.maps.length)
      state.save.unlockedMaps = Math.max(state.save.unlockedMaps, state.save.selectedMap + 2);
    state.save.statistics.world_2 = Number(state.save.unlockedMaps >= 2);
    state.save.statistics.world_3 = Number(state.save.unlockedMaps >= 3);
    const bossReward = Math.floor(
      item.value *
        12 *
        deriveStats(state.save, false, state.relics, state.activeConsumables, state.lunar).bossCredits *
        (repeat ? CONFIG.bossRepeatReward : 1),
    );
    state.save.coins += bossReward;
    state.save.prestige.creditsThisCycle += bossReward;
  }
  if (hostile) {
    const bounty = HAZARDS.find((hazard) => hazard.kind === item.kind)!.bountyMultiplier;
    const [minimum, maximum] = HAZARDS.find((hazard) => hazard.kind === item.kind)!.fragmentDrops;
    const count = minimum + Math.floor(random() * (maximum - minimum + 1));
    for (let index = 0; index < count && state.debris.length < capacity(state); index += 1) {
      const coal = createDebris(state, state.width, state.height, 'fragment', random);
      coal.value *= bounty;
      coal.coal = true;
      coal.shard = true;
      coal.age = 1;
      const angle = random() * Math.PI * 2;
      const impulse = randomBetween(80, 160, random);
      coal.x = item.x;
      coal.y = item.y;
      coal.vx = Math.cos(angle) * impulse;
      coal.vy = Math.sin(angle) * impulse;
      state.debris.push(coal);
    }
  }
  if (child) {
    const brittle = item.kind === 'ice_chunk';
    const count = brittle ? 3 + Math.floor(random() * 2) : 2 + Math.floor(random() * 2);
    const stats = deriveStats(state.save, false, state.relics, state.activeConsumables, state.lunar);
    const expectedDeepPieces = item.boss
      ? 0
      : stats.extraPieces + (state.relics.includes('fission') ? 1 : 0);
    const deepPieces = expectedDeepPieces
      ? Math.floor(expectedDeepPieces) +
        (random() < expectedDeepPieces - Math.floor(expectedDeepPieces) ? 1 : 0)
      : 0;
    const fragmentPieces =
      (stats.extraFragment > 0 && random() < stats.extraFragment ? 1 : 0) +
      (stats.recycleChance > 0 && random() < stats.recycleChance ? 3 : 0);
    const extraPieces = Math.min(CONFIG.maxExtraPieces, deepPieces + fragmentPieces);
    for (
      let index = 0;
      index < count + extraPieces && state.debris.length < capacity(state);
      index += 1
    ) {
      const shard = createDebris(
        state,
        state.width ?? 1000,
        state.height ?? 700,
        index < count + deepPieces
          ? child
          : brittle || item.kind === 'frozen_satellite'
            ? 'ice_fragment'
            : 'fragment',
        random,
      );
      shard.shard = true;
      shard.parentKind = item.kind;
      shard.age = 1;
      const angle = random() * Math.PI * 2;
      const impulse = randomBetween(60, 170, random);
      shard.x = item.x;
      shard.y = item.y;
      shard.vx = Math.cos(angle) * impulse;
      shard.vy = Math.sin(angle) * impulse;
      state.debris.push(shard);
    }
  } else if (item.kind === 'fragment') {
    item.collecting = true;
    item.vx = (state.ship.x - item.x) * 0.4;
    item.vy = (state.ship.y - item.y) * 0.4;
  }
  state.shake = item.kind === 'satellite' ? 9 : 3;
};

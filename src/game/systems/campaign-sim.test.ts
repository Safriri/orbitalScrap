import { expect, it } from 'vitest';
import { distance } from '../../core/math';
import { seededRandom } from '../../core/rng';
import { CONFIG, type UpgradeId } from '../config';
import { isUnlocked } from '../data/skill-tree';
import { deriveStats, upgradeCost } from '../data/upgrades';
import { defaultSave, newGameState } from '../state';
import { appraisalResult, coinsFromScrap } from './economy';
import { Simulation } from './simulation';

function campaign(seed: number, order: readonly UpgradeId[]) {
  const random = seededRandom(seed);
  const sim = new Simulation();
  sim.setRandom(random);
  sim.resize(1280, 720);
  const save = defaultSave();
  const state = newGameState(save);
  state.pointer.inside = state.pointer.moved = true;
  state.ship.x = 640;
  state.ship.y = 612;
  let elapsed = 0;
  let rounds = 0;
  const wins: number[] = [];
  while (save.defeatedBosses.length < CONFIG.maps.length && elapsed < 4 * 60 * 60) {
    if (state.mode === 'base') {
      sim.start(state);
      rounds++;
    }
    const targets = state.debris.filter((item) => !item.collecting && item.hp > 0);
    targets.sort((a, b) => distance(state.ship, a) - distance(state.ship, b));
    const target =
      targets.find((item) => item.boss) ??
      (save.selectedMap === 2
        ? targets.find((item) =>
            ['frozen_satellite', 'comet_core', 'ice_chunk'].includes(item.kind),
          )
        : undefined) ??
      (save.selectedMap > 0 ? targets.find((item) => item.kind === 'satellite') : undefined) ??
      targets.find((item) => item.kind === 'fragment' || item.kind === 'ice_fragment') ??
      targets[0];
    if (target) {
      state.pointer.x = target.x;
      state.pointer.y = target.y;
    }
    const defeatedBefore = save.defeatedBosses.length;
    sim.tick(state, CONFIG.fixedStep);
    elapsed += CONFIG.fixedStep;
    if (state.relicOffer) sim.resolveRelicOffer(state, null);
    if (save.defeatedBosses.length > defeatedBefore) wins.push(elapsed);
    if (state.mode === 'base') {
      const stats = deriveStats(save);
      const quote = appraisalResult(stats.appraisalLuck, random);
      save.coins += coinsFromScrap(
        state.assessedUnits,
        stats.scrapValue * stats.creditsMultiplier,
        quote,
      );
      const mapIndex = save.unlockedMaps - 1;
      if (mapIndex > save.selectedMap) save.selectedMap = mapIndex;
      while (true) {
        const id = order
          .filter(
            (candidate) =>
              isUnlocked(candidate, save.upgrades) &&
              save.upgrades[candidate] < CONFIG.upgrades.find((item) => item.id === candidate)!.max,
          )
          .sort((a, b) => upgradeCost(a, save.upgrades[a]) - upgradeCost(b, save.upgrades[b]))[0];
        if (!id || save.coins < upgradeCost(id, save.upgrades[id])) break;
        save.coins -= upgradeCost(id, save.upgrades[id]);
        save.upgrades[id]++;
      }
    }
  }
  return { seed, elapsed, rounds, wins, defeated: save.defeatedBosses };
}

it('completes all three sectors in the full-campaign balance samples', () => {
  const builds: UpgradeId[][] = [
    [
      'damage',
      'cooldown',
      'crit',
      'crit_power',
      'finisher',
      'boss_dmg',
      'boss_scout',
      'range',
      'range_2',
      'cooldown_2',
      'area',
      'speed',
      'duration',
      'magnet',
      'boss_bounty',
      'hull_plating',
      'soft_landing',
      'evasive_thrusters',
    ],
    [
      'damage',
      'cooldown',
      'range',
      'magnet',
      'boss_scout',
      'boss_bait',
      'duration',
      'speed',
      'crit',
      'crit_power',
      'finisher',
      'boss_dmg',
      'range_2',
      'area',
      'hull_plating',
      'soft_landing',
      'evasive_thrusters',
    ],
  ];
  const runs = builds.flatMap((order) => [7, 42].map((seed) => campaign(seed, order)));
  expect(runs, JSON.stringify(runs)).toHaveLength(4);
  for (const run of runs) {
    expect(run.defeated, JSON.stringify(run)).toHaveLength(CONFIG.maps.length);
    expect(run.elapsed, JSON.stringify(run)).toBeLessThan(4 * 60 * 60);
    expect(run.wins).toHaveLength(CONFIG.maps.length);
  }
}, 120000);

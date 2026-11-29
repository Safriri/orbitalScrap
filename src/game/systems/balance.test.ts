import { describe, expect, it } from 'vitest';
import { distance } from '../../core/math';
import { seededRandom } from '../../core/rng';
import { isUnlocked } from '../data/skill-tree';
import { CONFIG, type UpgradeId } from '../config';
import { deriveStats, upgradeCost } from '../data/upgrades';
import { defaultSave, newGameState } from '../state';
import { appraisalResult, coinsFromScrap } from './economy';
import { Simulation } from './simulation';

function playSector(seed: number, order: readonly UpgradeId[]) {
  const random = seededRandom(seed);

  const sim = new Simulation();
  sim.setRandom(random);
  const save = defaultSave();
  const state = newGameState(save);
  state.pointer.inside = true;
  state.ship.x = 500;
  state.ship.y = 385;
  let elapsed = 0;
  let satelliteRound = Infinity,
    trigger = Infinity,
    maxScrap = 0;
  while (save.unlockedMaps === 1 && elapsed < 30 * 60) {
    sim.start(state);
    while (state.mode === 'round') {
      const targets = state.debris.filter((item) => !item.collecting);
      // Start by collecting fragments. Once the hook improves, pursue a satellite until it breaks.
      targets.sort((a, b) => distance(state.ship, a) - distance(state.ship, b));
      const target =
        targets.find((item) => item.boss) ??
        (save.upgrades.damage > 0 && satelliteRound === Infinity
          ? targets.find((item) => item.kind === 'satellite')
          : undefined) ??
        targets.find((item) => item.kind === 'fragment') ??
        targets[0];
      if (target) {
        state.pointer.x = target.x;
        state.pointer.y = target.y;
      }
      const spawned = state.bossSpawned;
      const fraction = 1 - state.time / state.roundDuration;
      sim.tick(state, CONFIG.fixedStep);
      if (!spawned && state.bossSpawned) trigger = fraction;
      maxScrap = Math.max(maxScrap, state.scrap);
      if (target?.kind === 'satellite' && !target.boss && target.hp <= 0)
        satelliteRound = Math.min(satelliteRound, save.rounds + 1);
      elapsed += CONFIG.fixedStep;
      if (save.unlockedMaps > 1) break;
    }
    const stats = deriveStats(save);
    save.coins += coinsFromScrap(
      state.scrap,
      stats.scrapValue,
      appraisalResult(stats.appraisalLuck, random),
    );
    while (true) {
      const id = order
        .filter(
          (id) =>
            isUnlocked(id, save.upgrades) &&
            save.upgrades[id] < CONFIG.upgrades.find((n) => n.id === id)!.max,
        )
        .sort((a, b) => upgradeCost(a, save.upgrades[a]) - upgradeCost(b, save.upgrades[b]))[0];
      if (!id) break;
      const cost = upgradeCost(id, save.upgrades[id]);
      if (save.coins < cost) break;
      save.coins -= cost;
      save.upgrades[id]++;
    }
  }
  return {
    trigger,
    maxScrap,
    satelliteRound,
    bossSeconds: Math.round(elapsed),
    won: save.unlockedMaps > 1,
  };
}

describe('ritmo de la primera zona', () => {
  it('un bot rompe un fragmento en menos de tres segundos y recoge seis piezas en la primera expedición', () => {
    const sim = new Simulation();
    sim.setRandom(seededRandom(23));
    sim.resize(1280, 720);
    const state = newGameState(defaultSave());
    state.pointer.inside = true;
    state.pointer.moved = true;
    sim.start(state);
    const initialFragments = new Set(
      state.debris.filter((item) => item.kind === 'fragment').map((item) => item.id),
    );
    let firstBreak = Infinity;
    let pickups = 0;
    for (let elapsed = 0; state.mode === 'round'; elapsed += CONFIG.fixedStep) {
      const targets = state.debris.filter((item) => !item.collecting && item.hp > 0);
      targets.sort((a, b) => distance(state.ship, a) - distance(state.ship, b));
      const target = targets[0];
      if (target) {
        state.pointer.x = target.x;
        state.pointer.y = target.y;
      }
      sim.tick(state, CONFIG.fixedStep);
      pickups += sim.events.filter((event) => event === 'pickup').length;
      if (
        firstBreak === Infinity &&
        state.debris.some((item) => initialFragments.has(item.id) && item.hp <= 0)
      )
        firstBreak = elapsed;
    }
    expect(firstBreak).toBeLessThan(3);
    expect(pickups).toBeGreaterThanOrEqual(6);
  }, 10000);

  it('rompe un satélite antes de la cuarta ronda y derrota al jefe en 15–25 minutos activos', () => {
    const builds: UpgradeId[][] = [
      ['damage', 'cooldown', 'speed', 'duration', 'magnet'],
      ['damage', 'cooldown', 'speed', 'duration', 'magnet', 'area', 'crit'],
    ];
    const runs = builds.flatMap((order) => [7, 21, 42].map((seed) => playSector(seed, order)));
    const sorted = runs.map((r) => r.trigger).sort((a, b) => a - b);
    const typical = (sorted[2]! + sorted[3]!) / 2;
    const averageSeconds = runs.reduce((sum, run) => sum + run.bossSeconds, 0) / runs.length;
    expect(typical, JSON.stringify(runs)).toBeGreaterThanOrEqual(0.35);
    expect(typical, JSON.stringify(runs)).toBeLessThanOrEqual(0.55);
    expect(averageSeconds, JSON.stringify(runs)).toBeGreaterThanOrEqual(900);
    expect(averageSeconds, JSON.stringify(runs)).toBeLessThanOrEqual(1500);
    for (const run of runs) {
      expect(run.won, JSON.stringify(runs)).toBe(true);
      expect(run.satelliteRound, JSON.stringify(runs)).toBeLessThan(4);
      expect(run.bossSeconds, JSON.stringify(runs)).toBeGreaterThanOrEqual(720);
      expect(run.bossSeconds, JSON.stringify(runs)).toBeLessThanOrEqual(1800);
    }
  }, 30000);
});

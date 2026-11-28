import { describe, expect, it } from 'vitest';
import { Synth } from '../../audio/synth';
import { distance } from '../../core/math';
import { seededRandom } from '../../core/rng';
import { CONFIG } from '../config';
import { deriveStats, upgradeCost } from '../data/upgrades';
import { defaultSave, newGameState } from '../state';
import { appraisalResult, coinsFromScrap } from './economy';
import { Simulation } from './simulation';

function playSector(seed: number) {
  const random = seededRandom(seed);
  const audio = new Synth();
  audio.muted = true;
  const sim = new Simulation(audio);
  sim.setRandom(random);
  const save = defaultSave();
  const state = newGameState(save);
  state.pointer.inside = true;
  state.ship.x = 500;
  state.ship.y = 385;
  let elapsed = 0;
  let satelliteRound = Infinity;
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
      sim.tick(state, CONFIG.fixedStep);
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
    for (const id of ['damage', 'cooldown'] as const) {
      const cost = upgradeCost(id, save.upgrades[id]);
      if (
        save.coins >= cost &&
        (id === 'damage' || save.upgrades.damage > 0) &&
        save.upgrades[id] < CONFIG.upgrades.find((upgrade) => upgrade.id === id)!.max
      ) {
        save.coins -= cost;
        save.upgrades[id]++;
      }
    }
  }
  return { satelliteRound, bossSeconds: Math.round(elapsed), won: save.unlockedMaps > 1 };
}

describe('ritmo de la primera zona', () => {
  it('rompe un satélite antes de la cuarta ronda y derrota al jefe en 15–25 minutos activos', () => {
    const runs = [7, 21, 42].map(playSector);
    for (const run of runs) {
      expect(run.won).toBe(true);
      expect(run.satelliteRound).toBeLessThan(4);
      expect(run.bossSeconds).toBeGreaterThanOrEqual(900);
      expect(run.bossSeconds).toBeLessThanOrEqual(1500);
    }
  }, 30000);
});

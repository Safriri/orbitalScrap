import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config';
import { defaultSave, newGameState } from '../state';
import { bossThreshold } from '../data/upgrades';
import { seededRandom } from '../../core/rng';
import { Simulation } from './simulation';

function expedition() {
  const sim = new Simulation();
  sim.setRandom(seededRandom(11));
  const state = newGameState(defaultSave());
  sim.start(state);
  return { state, sim };
}

describe('ciclo de expedición de la v0.1', () => {
  it('termina la expedición por avería y tasa solo el 60 % de la carga', () => {
    const { sim, state } = expedition();
    const shipX = state.ship.x;
    const shipY = state.ship.y;
    state.pointer.x = shipX;
    state.pointer.y = shipY;
    state.debris = [
      {
        id: 99,
        kind: 'chunk',
        x: shipX,
        y: shipY,
        vx: 0,
        vy: 0,
        rotation: 0,
        spin: 0,
        hp: 10,
        maxHp: 10,
        value: 5,
        hitFlash: 0,
        damaged: false,
        collecting: false,
      },
    ];
    state.scrap = 17;
    state.assessedUnits = 19;
    state.ship.hull = 1;
    state.spawnTimer = 100;
    sim.tick(state, CONFIG.fixedStep);
    expect(state.mode).toBe('base');
    expect(state.scrap).toBe(10);
    expect(state.assessedUnits).toBe(11);
    expect(state.save.bestRunScrap[0]).toBe(17);
    expect(state.save.rounds).toBe(1);
    expect(state.save.statistics.breakdowns).toBe(1);
    expect(sim.events).toContain('breakdown');
  });

  it.each([0, 1])('recoge unidades base con Clasificador fino al nivel %i', (level) => {
    const { sim, state } = expedition();
    state.debris = [];
    state.spawnTimer = 100;
    state.pointer.x = 500;
    state.pointer.y = 350;
    state.save.upgrades.value = level;
    state.ship.x = state.ship.xTarget = 500;
    state.ship.y = state.ship.yTarget = 350;
    state.debris.push({
      id: state.nextId++,
      kind: 'fragment',
      x: 500,
      y: 350,
      vx: 0,
      vy: 0,
      hp: 1,
      maxHp: 1,
      value: 1,
      rotation: 0,
      spin: 0,
      hitFlash: 0,
      damaged: false,
      collecting: false,
    });
    for (let i = 0; i <= CONFIG.roundSeconds / CONFIG.fixedStep + 1; i++) {
      sim.tick(state, CONFIG.fixedStep);
    }
    expect(state.mode).toBe('base');
    expect(state.scrap).toBe(1);
    expect(state.save.bestRunScrap[0]).toBe(1);
    expect(state.save.coins).toBe(0);
    expect(state.save.rounds).toBe(1);
  });

  it('invoca un solo jefe, concede tiempo y diferencia la primera victoria y las repeticiones', () => {
    const { state, sim } = expedition();
    const threshold = bossThreshold(state.save);
    for (const fraction of [1, 0.4]) {
      sim.start(state);
      expect(state.bossId).toBeNull();
      state.debris = [];
      state.spawnTimer = 100;
      state.scrap = threshold;
      const time = state.time;
      sim.tick(state, CONFIG.fixedStep);
      expect(state.time).toBeCloseTo(time + CONFIG.bossTimeBonus - CONFIG.fixedStep);
      const boss = state.debris.find((i) => i.boss)!;
      expect(boss.x).toBeGreaterThan(sim.width);
      boss.x = state.ship.x;
      boss.y = state.ship.y;
      boss.vx = boss.vy = 0;
      state.pointer.x = boss.x;
      state.pointer.y = boss.y;
      const hit = () => {
        state.cooldown = 0;
        state.hook.active = false;
        for (let i = 0; i < Math.ceil(CONFIG.hookTravelTime / CONFIG.fixedStep); i++)
          sim.tick(state, CONFIG.fixedStep);
      };
      CONFIG.bossPhaseThresholds.forEach((hp, index) => {
        boss.hp = boss.maxHp * hp + 1;
        hit();
        expect(boss.bossPhase).toBe(index + 1);
        state.debris = [boss];
      });
      const before = state.save.coins;
      boss.hp = 1;
      hit();
      expect(state.save.coins - before).toBe(Math.floor(boss.value * 12 * fraction));
      expect(state.save.unlockedMaps).toBe(2);
      sim.tick(state, CONFIG.fixedStep);
      expect(state.bossId).toBeNull();
    }
  });
  it('tres días de diez unidades no invocan al jefe y el jefe se retira al acabar', () => {
    const { state, sim } = expedition();
    state.save.upgrades.boss_scout = 4;
    expect(bossThreshold(state.save)).toBe(30);
    for (let i = 0; i < 3; i++) {
      sim.start(state);
      state.scrap = 10;
      state.time = CONFIG.fixedStep;
      sim.tick(state, CONFIG.fixedStep);
      expect(state.bossSpawned).toBe(false);
    }
    sim.start(state);
    state.scrap = 30;
    sim.tick(state, CONFIG.fixedStep);
    state.time = CONFIG.fixedStep;
    sim.tick(state, CONFIG.fixedStep);
    expect(state.bossId).toBeNull();
    expect(state.save.defeatedBosses).toEqual([]);
    sim.start(state);
    expect(state.scrap).toBe(0);
    expect(state.bossSpawned).toBe(false);
    state.save.upgrades.boss_scout = 99;
    expect(bossThreshold(state.save)).toBe(Math.ceil(CONFIG.maps[0].bossRunThreshold * 0.6));
  });
});

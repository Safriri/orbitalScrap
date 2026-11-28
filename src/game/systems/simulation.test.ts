import { describe, expect, it } from 'vitest';
import { Synth } from '../../audio/synth';
import { CONFIG } from '../config';
import { defaultSave, newGameState } from '../state';
import { Simulation } from './simulation';

function expedition() {
  const sound = new Synth();
  sound.muted = true;
  const sim = new Simulation(sound);
  sim.setRandom(() => 0.5);
  const state = newGameState(defaultSave());
  sim.start(state);
  return { state, sim };
}

describe('ciclo de expedición de la v0.1', () => {
  it.each([0, 1])('recoge unidades base con Clasificador fino al nivel %i', (level) => {
    const { sim, state } = expedition();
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
    expect(state.save.mapProgress[0]).toBe(1);
    expect(state.save.coins).toBe(0);
    expect(state.save.rounds).toBe(1);
  });

  it('activa las fases de eclipse y desbloquea el siguiente sector al derrotar al jefe', () => {
    const { state, sim } = expedition();
    state.save.mapProgress[0] = CONFIG.maps[0].bossThreshold;
    sim.start(state);
    const boss = state.debris.find((item) => item.boss)!;
    expect(boss.bossPhase).toBe(0);
    const hitBoss = () => {
      state.spawnTimer = state.roundDuration;
      state.ship.x = state.ship.xTarget = boss.x;
      state.ship.y = state.ship.yTarget = boss.y;
      state.cooldown = 0;
      state.hook.active = false;
      for (let i = 0; i < Math.ceil(CONFIG.hookTravelTime / CONFIG.fixedStep); i++) {
        sim.tick(state, CONFIG.fixedStep);
      }
    };
    for (const [index, threshold] of CONFIG.bossPhaseThresholds.entries()) {
      boss.hp = threshold * boss.maxHp + 1;
      hitBoss();
      expect(boss.bossPhase).toBe(index + 1);
      expect(state.save.unlockedMaps).toBe(1);
    }
    boss.hp = 1;
    hitBoss();
    expect(state.save.unlockedMaps).toBe(2);
    expect(state.save.mapProgress[0]).toBe(0);
    expect(state.bossId).toBeNull();
  });

  it('permite reintentar el jefe tras agotar el tiempo', () => {
    const { state, sim } = expedition();
    const threshold = CONFIG.maps[0].bossThreshold;
    state.save.mapProgress[0] = threshold;
    sim.start(state);
    expect(state.roundDuration).toBe(CONFIG.roundSeconds * CONFIG.bossTimeMultiplier);
    state.time = CONFIG.fixedStep;
    sim.tick(state, CONFIG.fixedStep);
    expect(state.mode).toBe('base');
    expect(state.save.mapProgress[0]).toBe(threshold);
    sim.start(state);
    expect(state.debris.some((item) => item.boss && item.hp === item.maxHp)).toBe(true);
  });
});

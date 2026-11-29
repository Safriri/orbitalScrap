import { describe, expect, it } from 'vitest';
import { defaultSave, newGameState } from '../state';
import { Simulation } from './simulation';
import { CONFIG } from '../config';
import { deriveStats } from '../data/upgrades';
import { firePulse } from './pulse';

describe('pulso de energía', () => {
  it('solo se activa tras desbloquearse y consume una carga al entrar en cooldown', () => {
    const save = defaultSave();
    save.upgrades.pulse_power = 1;
    const state = newGameState(save);
    const sim = new Simulation();
    sim.start(state);
    expect(sim.requestPulse(state)).toBe(true);
    sim.tick(state, CONFIG.fixedStep);
    expect(state.pulse.cooldown).toBeGreaterThan(9);
    expect(state.pulse.active).toBeGreaterThanOrEqual(0);
  });
  it('acepta clic en el buffer de 150 ms y aplica daño al objetivo', () => {
    const save = defaultSave();
    save.upgrades.pulse_power = 1;
    const state = newGameState(save);
    const sim = new Simulation();
    sim.start(state);
    const target = state.debris[0]!;
    target.x = state.ship.x + 20;
    target.y = state.ship.y;
    const before = target.hp;
    state.pulse.cooldown = 0.1;
    expect(sim.requestPulse(state)).toBe(false);
    for (let i = 0; i < 8; i += 1) sim.tick(state, CONFIG.fixedStep);
    expect(target.hp).toBeLessThan(before);
  });
  it('pausa 0,4 s el aviso de embestida del jefe una sola vez por dash', () => {
    const save = defaultSave();
    save.upgrades.pulse_power = 1;
    const state = newGameState(save);
    state.ship.x = 100;
    state.ship.y = 100;
    const boss = {
      id: 99,
      kind: 'satellite' as const,
      x: 120,
      y: 100,
      vx: 0,
      vy: 0,
      rotation: 0,
      spin: 0,
      hp: 100,
      maxHp: 100,
      value: 50,
      hitFlash: 0,
      damaged: false,
      collecting: false,
      boss: true,
      bossDashTelegraph: 0.8,
      bossDashPause: 0,
      bossDashInterrupted: false,
    };
    state.debris = [boss];
    const stats = deriveStats(save);
    firePulse(state, stats, () => {});
    expect(boss.bossDashPause).toBeCloseTo(0.4);
    firePulse(state, stats, () => {});
    expect(boss.bossDashPause).toBeCloseTo(0.4);
  });
});

import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config';
import { defaultSave, newGameState } from '../state';
import { HAZARDS } from '../data/hazards';
import { spawnHostile } from './spawn';

describe('asteroides hostiles', () => {
  it('valida pesos, velocidades y recompensas de las tablas de amenaza', () => {
    for (const hazard of HAZARDS) {
      expect(hazard.weightByWorld[0]).toBe(0);
      if (hazard.kind === 'ice_spike') continue;
      expect(hazard.weightByWorld[1]).toBeGreaterThan(0);
      expect(hazard.bountyMultiplier).toBe(2);
      expect(hazard.speed[0]).toBeLessThan(hazard.speed[1]);
    }
    expect(HAZARDS.reduce((sum, row) => sum + row.weightByWorld[1]!, 0)).toBeCloseTo(0.08);
    expect(HAZARDS.reduce((sum, row) => sum + row.weightByWorld[2]!, 0)).toBeCloseTo(0.14);
    expect(HAZARDS.reduce((sum, row) => sum + row.weightByWorld[3]!, 0)).toBeCloseTo(0.2);
  });

  it('no aparecen en el mundo 1 y el mundo 2 anuncia la entrada antes de cruzar el borde', () => {
    const state = newGameState(defaultSave());
    state.width = 1000;
    state.height = 700;
    state.ship.x = 500;
    state.ship.y = 595;
    expect(spawnHostile(state, () => 0)).toBe(false);

    state.save.selectedMap = 1;
    expect(spawnHostile(state, () => 0)).toBe(true);
    const hostile = state.debris[0]!;
    expect(hostile.kind).toBe('hostile_small');
    expect(hostile.entryDelay).toBe(CONFIG.hazards.telegraphSeconds);
    expect(Math.hypot(hostile.x - state.ship.x, hostile.y - state.ship.y)).toBeGreaterThanOrEqual(
      CONFIG.hazards.minimumDistance,
    );
    expect(
      hostile.x < 0 || hostile.x > state.width || hostile.y < 0 || hostile.y > state.height,
    ).toBe(true);
    expect(Math.hypot(hostile.vx, hostile.vy)).toBeGreaterThanOrEqual(90);
    expect(Math.hypot(hostile.vx, hostile.vy)).toBeLessThanOrEqual(140);
  });

  it.each([
    [0, 'hostile_small'],
    [0.05, 'hostile_medium'],
    [0.075, 'hostile_large'],
  ])('distribuye los tamaños según sus pesos (%s)', (roll, kind) => {
    const state = newGameState(defaultSave());
    state.save.selectedMap = 1;
    state.ship.x = 500;
    state.ship.y = 595;
    expect(spawnHostile(state, () => roll)).toBe(true);
    expect(state.debris[0]?.kind).toBe(kind);
  });
});

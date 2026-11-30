import { describe, expect, it } from 'vitest';
import { defaultSave, newGameState } from '../state';
import { absorbDroneShield, configuredDroneFleet, droneCapacity, updateDrones } from './drones';

describe('drone fleet', () => {
  it('respects unlocks, selections and the six unit cap', () => {
    const state = newGameState();
    state.save.upgrades.drone_1 = 1;
    state.save.upgrades.drone_2 = 3;
    state.save.upgrades.drone_cap = 2;
    state.save.upgrades.drone_gunner = 1;
    state.save.droneFleet = ['collector', 'gunner', 'magnet', 'repair', 'shield', 'collector', 'collector'];
    expect(droneCapacity(state)).toBe(6);
    expect(configuredDroneFleet(state)).toHaveLength(4);
  });
  it('caps repair at 60 and regenerates an absorbed shield charge', () => {
    const state = newGameState(defaultSave());
    state.save.upgrades.drone_1 = 1;
    state.save.upgrades.drone_2 = 1;
    state.save.upgrades.drone_repair = 1;
    state.save.upgrades.drone_shield = 1;
    state.save.droneFleet = ['repair', 'shield'];
    state.drones = configuredDroneFleet(state);
    state.ship.hull = 40;
    for (let i = 0; i < 30; i += 1) updateDrones(state, 1, () => 0.5);
    expect(state.droneHealing).toBeLessThanOrEqual(60);
    expect(absorbDroneShield(state)).toBe(true);
    expect(absorbDroneShield(state)).toBe(false);
    updateDrones(state, 14, () => 0.5);
    expect(absorbDroneShield(state)).toBe(true);
  });
});

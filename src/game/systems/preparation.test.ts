import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config';
import { defaultSave, newGameState } from '../state';
import { seededRandom } from '../../core/rng';
import { Simulation } from './simulation';
import { breakDebris } from './debris';
import { bossPhaseFor } from '../data/bosses';
import { sanitize } from '../../save/file-save';

describe('preparación y mundo helado v0.4', () => {
  it('migra un guardado v4 con inventario vacío y sin alterar las mejoras', () => {
    const oldSave = {
      ...defaultSave(),
      version: 4 as const,
      upgrades: { ...defaultSave().upgrades, damage: 3 },
    };
    const migrated = sanitize(oldSave);
    expect(migrated.version).toBe(7);
    expect(migrated.upgrades.damage).toBe(3);
    expect(migrated.consumables.golden_bait).toBe(0);
    expect(migrated.equippedConsumables).toEqual([]);
  });

  it('consume exactamente los cebos equipados cuando comienza una expedición', () => {
    const save = defaultSave();
    save.consumables.extra_fuel = 2;
    save.equippedConsumables = ['extra_fuel'];
    const state = newGameState(save);
    const sim = new Simulation();
    sim.setRandom(seededRandom(7));
    sim.start(state);
    expect(state.activeConsumables).toEqual(['extra_fuel']);
    expect(save.consumables.extra_fuel).toBe(1);
    expect(save.equippedConsumables).toEqual([]);
    expect(state.roundDuration).toBe(CONFIG.roundSeconds + 3);
  });

  it('rompe una pieza de hielo frágil en 3–4 fragmentos de hielo', () => {
    const state = newGameState();
    const piece = {
      id: 1,
      kind: 'ice_chunk' as const,
      x: 300,
      y: 300,
      vx: 0,
      vy: 0,
      rotation: 0,
      spin: 0,
      hp: 14,
      maxHp: 14,
      value: 10,
      hitFlash: 0,
      damaged: false,
      collecting: false,
    };
    state.debris = [piece];
    breakDebris(state, piece, seededRandom(11));
    const shards = state.debris.filter((debris) => debris.kind === 'ice_fragment');
    expect(shards.length).toBeGreaterThanOrEqual(3);
    expect(shards.length).toBeLessThanOrEqual(4);
  });

  it('declara el tercer mapa helado y fases con patrones definidos por datos', () => {
    expect(CONFIG.maps[2]?.id).toBe('frostbelt');
    expect(CONFIG.maps[2]?.boss).toBe('Coloso de Escarcha');
    expect(bossPhaseFor('frostbelt', 0.8)).toBe(0);
    expect(bossPhaseFor('frostbelt', 0.5)).toBe(1);
    expect(bossPhaseFor('frostbelt', 0.2)).toBe(2);
  });
});

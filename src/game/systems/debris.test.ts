import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config';
import { seededRandom } from '../../core/rng';
import { defaultSave, newGameState, type Debris } from '../state';
import { breakDebris } from './debris';

describe('reliquias doradas', () => {
  it('una dorada siempre añade su tasación y puede soltar una reliquia temporal', () => {
    const state = newGameState();
    const golden: Debris = {
      id: 99,
      kind: 'golden',
      x: 300,
      y: 250,
      vx: 0,
      vy: 0,
      rotation: 0,
      spin: 0,
      hp: 1,
      maxHp: 1,
      value: 1,
      hitFlash: 0,
      damaged: true,
      collecting: false,
    };
    breakDebris(state, golden, () => 0);
    expect(state.scrap).toBe(1);
    expect(state.assessedUnits).toBe(10);
    expect(state.debris.some((item) => item.kind === 'relic' && item.relicId)).toBe(true);
  });
});

function breakSatellite(
  seed: number,
  deepLevel: number,
  extras = false,
  boss = false,
  random = seededRandom(seed),
) {
  const state = newGameState(defaultSave());
  state.save.upgrades.deep_salvage = deepLevel;
  if (extras) {
    state.save.upgrades.scavenger = 10;
    state.save.upgrades.recycler = 8;
  }
  const item: Debris = {
    id: 1,
    kind: 'satellite',
    x: 500,
    y: 350,
    vx: 0,
    vy: 0,
    rotation: 0,
    spin: 0,
    hp: 0,
    maxHp: 40,
    value: 24,
    hitFlash: 0,
    damaged: true,
    collecting: false,
    boss,
    bossPhase: boss ? 2 : undefined,
  };
  breakDebris(state, item, random);
  return state.debris;
}

describe('Desguace profundo', () => {
  it.each([
    [0, 0],
    [5, 0.5],
    [10, 1],
    [15, 1.5],
  ])('genera una media de %i piezas extra por nivel esperado', (level, expected) => {
    const runs = Array.from(
      { length: 500 },
      (_, index) => breakSatellite(index + 1, level).filter((item) => item.kind === 'chunk').length,
    );
    const meanExtra = runs.reduce((sum, count) => sum + count - 2.5, 0) / runs.length;
    expect(meanExtra).toBeCloseTo(expected, 1);
  });

  it('limita a cuatro las piezas adicionales combinadas de todas las fuentes', () => {
    const pieces = breakSatellite(1, 15, true, false, () => 0);
    expect(pieces).toHaveLength(6);
    expect(pieces.filter((item) => item.kind === 'chunk')).toHaveLength(4);
    expect(pieces.filter((item) => item.kind === 'fragment')).toHaveLength(2);
  });

  it('no aplica Desguace profundo a jefes ni fragmentos', () => {
    const bossPieces = breakSatellite(10, 15, false, true);
    const bossChunks = bossPieces.filter((item) => item.kind === 'chunk').length;
    expect(bossChunks).toBeGreaterThanOrEqual(2);
    expect(bossChunks).toBeLessThanOrEqual(3);
    const state = newGameState(defaultSave());
    state.save.upgrades.deep_salvage = 15;
    const fragment: Debris = {
      id: 2,
      kind: 'fragment',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      rotation: 0,
      spin: 0,
      hp: 0,
      maxHp: 3,
      value: 1,
      hitFlash: 0,
      damaged: true,
      collecting: false,
    };
    breakDebris(state, fragment, seededRandom(11));
    expect(state.debris).toHaveLength(0);
  });
});

describe('fragmentos de asteroide hostil', () => {
  it('suelta carbón distinguible con el doble de valor', () => {
    const state = newGameState(defaultSave());
    const hostile: Debris = {
      id: 9,
      kind: 'hostile_medium',
      x: 500,
      y: 350,
      vx: 0,
      vy: 0,
      rotation: 0,
      spin: 0,
      hp: 0,
      maxHp: CONFIG.debris.hostile_medium.hp,
      value: 1,
      hitFlash: 0,
      damaged: true,
      collecting: false,
    };
    breakDebris(state, hostile, seededRandom(12));
    expect(state.debris.length).toBeGreaterThanOrEqual(2);
    expect(state.debris.length).toBeLessThanOrEqual(3);
    for (const piece of state.debris) {
      expect(piece.kind).toBe('fragment');
      expect(piece.value).toBe(CONFIG.debris.fragment.value * 2);
      expect(piece.coal).toBe(true);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { seededRandom } from '../../core/rng';
import { defaultSave, newGameState, type Debris } from '../state';
import { deriveStats } from '../data/upgrades';
import { addCombo, fireStorm, resolveArcChain, updateCombo } from './lightning';

const item = (id: number, x: number, boss = false): Debris => ({
  id,
  kind: boss ? 'satellite' : 'chunk',
  x,
  y: 0,
  vx: 0,
  vy: 0,
  rotation: 0,
  spin: 0,
  hp: 100,
  maxHp: 100,
  value: 5,
  hitFlash: 0,
  damaged: false,
  collecting: false,
  boss,
});

describe('cadena de rayos y racha', () => {
  it('salta al objetivo más cercano sin repetirlo y reduce daño contra jefes', () => {
    const save = defaultSave();
    save.upgrades.chain = 1;
    const state = newGameState(save);
    const source = item(1, 0);
    const near = item(2, 20);
    const farBoss = item(3, 40, true);
    state.debris = [source, near, farBoss];
    const stats = { ...deriveStats(save), arcChance: 1, arcJumps: 2, arcRange: 140 };
    const hits = resolveArcChain(state, source, 100, stats, seededRandom(10), () => {});
    expect(hits).toBe(2);
    expect(near.hp).toBe(65);
    expect(farBoss.hp).toBe(86);
    expect(state.arcs).toHaveLength(2);
  });
  it('reduce la racha gradualmente y activa la tormenta respetando su recarga', () => {
    const state = newGameState();
    const target = item(1, 5);
    state.debris = [target];
    addCombo(state, 20);
    const stats = { ...deriveStats(state.save), arcJumps: 1 };
    expect(fireStorm(state, stats, () => {})).toBe(1);
    expect(target.hp).toBeLessThan(100);
    expect(fireStorm(state, stats, () => {})).toBe(0);
    updateCombo(state, 2.25);
    expect(state.combo.points).toBeLessThan(20);
  });
});

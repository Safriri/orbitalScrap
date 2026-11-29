import { describe, expect, it } from 'vitest';
import { defaultSave } from '../state';
import { deriveStats } from './upgrades';
import { chooseRelic, RELICS } from './relics';
import { seededRandom } from '../../core/rng';

describe('reliquias de chatarra dorada', () => {
  it('expone las 24 reliquias en las tres rarezas y con ids únicos', () => {
    expect(RELICS).toHaveLength(25);
    expect(new Set(RELICS.map((relic) => relic.id)).size).toBe(RELICS.length);
    expect(new Set(RELICS.map((relic) => relic.rarity))).toEqual(
      new Set(['common', 'rare', 'epic']),
    );
  });
  it('elige una reliquia no poseída y evita los conflictos declarados', () => {
    expect(chooseRelic(['hourglass'], () => 0)?.id).not.toBe('hourglass');
    expect(chooseRelic([], () => 0, ['pocket_magnet'])?.id).not.toBe('pocket_magnet');
    expect(
      chooseRelic(
        RELICS.map((relic) => relic.id),
        () => 0,
      ),
    ).toBeUndefined();
  });
  it('respeta la distribución ponderada común/rara/épica con RNG sembrado', () => {
    const random = seededRandom(2026);
    const counts = { common: 0, rare: 0, epic: 0 };
    for (let index = 0; index < 1000; index += 1) {
      const relic = chooseRelic([], random)!;
      counts[relic.rarity] += 1;
    }
    expect(counts.common).toBeGreaterThan(550);
    expect(counts.common).toBeLessThan(650);
    expect(counts.rare).toBeGreaterThan(250);
    expect(counts.rare).toBeLessThan(350);
    expect(counts.epic).toBeGreaterThan(50);
    expect(counts.epic).toBeLessThan(150);
  });
  it('aplica modificadores temporales en la capa derivada sin alterar el guardado', () => {
    const save = defaultSave();
    const base = deriveStats(save);
    const relics = deriveStats(save, false, ['pocket_magnet', 'golden_cable']);
    expect(relics.magnetRadius).toBe(base.magnetRadius + 40);
    expect(relics.damage).toBeCloseTo(base.damage * 1.2);
    expect(save.upgrades.damage).toBe(0);
  });
});

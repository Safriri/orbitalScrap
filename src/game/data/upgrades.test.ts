import { describe, expect, it } from 'vitest';
import { buyMaxCost, deriveStats, maxAffordableLevels, upgradeCost } from './upgrades';
import { defaultSave } from '../state';
import { CONFIG, type UpgradeId } from '../config';

describe('mejoras', () => {
  const firstLevelEffects: Record<UpgradeId, Partial<ReturnType<typeof deriveStats>>> = {
    damage: { damage: 5.52 },
    cooldown: { cooldown: 1.86 },
    area: { impactRadius: 66.12, splashRatio: 0.525 },
    range: { range: 278 },
    crit: { criticalChance: 0.085, criticalMultiplier: 2.12 },
    magnet: { magnetRadius: 100 },
    speed: { shipSpeed: 662 },
    duration: { roundSeconds: 17 },
    value: { scrapValue: 1.18 },
    roulette: { appraisalLuck: 1 },
  };
  it.each(CONFIG.upgrades)('aplica el primer nivel de $name a sus estadísticas', ({ id }) => {
    const save = defaultSave();
    const expected = { ...deriveStats(save), ...firstLevelEffects[id] };
    save.upgrades[id] = 1;
    const stats = deriveStats(save);
    for (const key of Object.keys(stats) as (keyof typeof stats)[]) {
      expect(stats[key]).toBeCloseTo(expected[key]);
    }
  });
  it('crece el coste por nivel', () => {
    expect(upgradeCost('damage', 1)).toBeGreaterThan(upgradeCost('damage', 0));
  });
  it('compra el máximo asequible sin superar el saldo', () => {
    const count = maxAffordableLevels('damage', 0, 60);
    expect(count).toBeGreaterThan(0);
    expect(buyMaxCost('damage', 0, count)).toBeLessThanOrEqual(60);
    expect(buyMaxCost('damage', 0, count + 1)).toBeGreaterThan(60);
  });
  it('deriva estadísticas desde un único conjunto de niveles', () => {
    const save = defaultSave();
    save.upgrades.cooldown = 8;
    expect(deriveStats(save).cooldown).toBeLessThan(deriveStats(defaultSave()).cooldown);
    save.upgrades.cooldown = 80;
    expect(deriveStats(save).cooldown).toBeGreaterThanOrEqual(0.3);
  });
});

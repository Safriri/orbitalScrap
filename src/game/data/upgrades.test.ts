import { describe, expect, it } from 'vitest';
import { buyMaxCost, deriveStats, maxAffordableLevels, upgradeCost } from './upgrades';
import { defaultSave } from '../state';

describe('mejoras', () => {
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

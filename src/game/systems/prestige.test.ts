import { describe, expect, it } from 'vitest';
import { defaultSave } from '../state';
import { buyPrestigeShop, coresEarned, prestigeMultiplier, recycleStation } from './prestige';

describe('prestigio de la estación', () => {
  it('aplica raíz cuadrada, bonus por jefe y rendimientos decrecientes', () => {
    const save = defaultSave();
    save.prestige.creditsThisCycle = 50_000;
    expect(coresEarned(save)).toBe(1);
    expect(coresEarned(save, 2)).toBe(1);
    save.prestige.cores = 101;
    expect(prestigeMultiplier(save)).toBeCloseTo(5.01);
    save.prestige.creditsThisCycle = 0;
    expect(coresEarned(save)).toBe(0);
  });

  it('exige jefe del mundo 2, no recicla una tasación pendiente y es idempotente', () => {
    const save = defaultSave();
    save.prestige.creditsThisCycle = 500_000;
    expect(recycleStation(save, 'cycle-1')).toBeNull();
    save.defeatedBosses.push('wreckfield');
    save.pending = { units: 10, assessedUnits: 10, rate: 1 };
    expect(recycleStation(save, 'cycle-1')).toBeNull();
    save.pending = null;
    const recycled = recycleStation(save, 'cycle-1')!;
    expect(recycled.prestige.cores).toBeGreaterThan(0);
    expect(recycled.defeatedBosses).toEqual([]);
    expect(recycled.unlockedMaps).toBe(1);
    expect(recycleStation(recycled, 'cycle-1')).toBeNull();
  });

  it('deduce la tienda permanente del saldo disponible', () => {
    const save = defaultSave();
    save.prestige.cores = 1;
    expect(buyPrestigeShop(save, 'creditStart')).toBe(true);
    expect(buyPrestigeShop(save, 'creditStart')).toBe(false);
    expect(save.prestige.spentCores).toBe(1);
  });
});

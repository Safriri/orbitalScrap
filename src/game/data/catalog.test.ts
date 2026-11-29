import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config';
import { PALETTE } from '../../render/palette';
import { requirements } from './skill-tree';
import { upgradeCost } from './upgrades';

describe('tablas de contenido activas', () => {
  it('identifica los mundos y define la señal y la resistencia de cada jefe', () => {
    const ids = CONFIG.maps.map((map) => map.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const map of CONFIG.maps) {
      expect(map.boss.trim()).not.toBe('');
      for (const value of [
        map.hp,
        map.value,
        map.damageMultiplier,
        map.bossRunThreshold,
        map.bossHp,
      ]) {
        expect(Number.isFinite(value) && value > 0).toBe(true);
      }
    }
  });

  it('asocia cada tipo de chatarra a un color y a valores positivos', () => {
    for (const debris of Object.values(CONFIG.debris)) {
      expect(PALETTE).toHaveProperty(debris.color);
      for (const value of [debris.hp, debris.value, debris.radius]) {
        expect(Number.isFinite(value) && value > 0).toBe(true);
      }
    }
    expect(CONFIG.hookDamage * CONFIG.splashDamageRatio).toBeLessThan(CONFIG.debris.fragment.hp);
  });

  it('vincula cada mejora al árbol y aumenta su coste hasta el último nivel', () => {
    const ids = CONFIG.upgrades.map((upgrade) => upgrade.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(41);
    for (const { id, baseCost, max } of CONFIG.upgrades) {
      for (const parent of requirements[id].requires) expect(ids).toContain(parent);
      expect(baseCost).toBeGreaterThan(0);
      expect(Number.isInteger(max) && max > 0).toBe(true);
      let previous = 0;
      for (let level = 0; level < max; level++) {
        const cost = upgradeCost(id, level);
        expect(Number.isSafeInteger(cost) && cost > previous).toBe(true);
        previous = cost;
      }
    }
  });
});

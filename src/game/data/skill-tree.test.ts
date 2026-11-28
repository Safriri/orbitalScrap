import { describe, expect, it } from 'vitest';
import { CONFIG, type UpgradeId } from '../config';
import { defaultSave } from '../state';
import { isUnlocked, prerequisite } from './skill-tree';

describe('árbol de habilidades', () => {
  it('abre una rama nivel a nivel', () => {
    const { upgrades } = defaultSave();
    expect(CONFIG.upgrades.filter((u) => isUnlocked(u.id, upgrades)).map((u) => u.id)).toEqual([
      'damage',
    ]);
    upgrades.damage = 1;
    expect(isUnlocked('cooldown', upgrades)).toBe(true);
    expect(isUnlocked('area', upgrades)).toBe(false);
    upgrades.cooldown = 1;
    expect(isUnlocked('area', upgrades)).toBe(true);
  });
  it('conserva habilidades de partidas anteriores', () => {
    const { upgrades } = defaultSave();
    upgrades.value = 2;
    expect(isUnlocked('value', upgrades)).toBe(true);
    expect(isUnlocked('roulette', upgrades)).toBe(true);
  });
  it('conecta cada nodo al núcleo sin ciclos', () => {
    for (const u of CONFIG.upgrades) {
      const seen = new Set<UpgradeId>();
      let id: UpgradeId | null = u.id;
      while (id !== null) {
        expect(seen.has(id)).toBe(false);
        seen.add(id);
        id = prerequisite[id];
      }
      expect(seen.has('damage')).toBe(true);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { CONFIG, type UpgradeId } from '../config';
import { defaultSave } from '../state';
import { isRevealed, isUnlocked, prerequisite } from './skill-tree';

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
    expect(isRevealed('value', upgrades)).toBe(true);
  });
  it('muestra una vista previa solo un paso más allá de los nodos desbloqueados', () => {
    const { upgrades } = defaultSave();
    const visible = () =>
      CONFIG.upgrades.filter((u) => isRevealed(u.id, upgrades)).map((u) => u.id);
    expect(visible().sort()).toEqual(['cooldown', 'damage', 'magnet', 'range']);
    upgrades.damage = 1;
    expect(isRevealed('area', upgrades)).toBe(true);
    expect(isUnlocked('area', upgrades)).toBe(false);
    expect(isRevealed('crit', upgrades)).toBe(false);
    upgrades.cooldown = 1;
    expect(isRevealed('crit', upgrades)).toBe(true);
    expect(isRevealed('duration', upgrades)).toBe(false);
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

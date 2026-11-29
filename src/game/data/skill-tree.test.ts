import { describe, expect, it } from 'vitest';
import { CONFIG, type UpgradeId } from '../config';
import { skills } from './skills';
import { defaultSave } from '../state';
import { isRevealed, isUnlocked, requirements, skillState } from './skill-tree';
import { layoutTree } from '../../ui/tree-layout';
describe('árbol v2', () => {
  it('revela la raíz y después cuatro rutas', () => {
    const { upgrades } = defaultSave();
    const visible = () =>
      CONFIG.upgrades
        .filter((n) => isRevealed(n.id, upgrades))
        .map((n) => n.id)
        .sort();
    expect(visible()).toEqual(['damage']);
    upgrades.damage = 1;
    expect(visible()).toEqual(['cooldown', 'damage', 'magnet', 'range', 'speed']);
  });
  it('exige las dos ramas y conserva las compras antiguas', () => {
    const { upgrades } = defaultSave();
    upgrades.range = 1;
    expect(skillState('boss_scout', upgrades)).toBe('revealed');
    upgrades.magnet = 1;
    expect(isUnlocked('boss_scout', upgrades)).toBe(true);
    upgrades.magnet = 0;
    upgrades.boss_scout = 1;
    expect(isUnlocked('boss_scout', upgrades)).toBe(true);
    expect(
      skillState('echo', upgrades, { requires: ['range'], requiresAny: ['speed', 'magnet'] }),
    ).toBe('revealed');
    upgrades.speed = 1;
    expect(
      skillState('echo', upgrades, { requires: ['range'], requiresAny: ['speed', 'magnet'] }),
    ).toBe('available');
  });
  it('conecta 63 ids únicos a la raíz sin ciclos y distribuye los nodos sin solapamientos', () => {
    const ids = new Set(skills.map((n) => n.id));
    expect(ids.size).toBe(63);
    expect(skills).toHaveLength(63);
    function visit(id: UpgradeId, path: UpgradeId[]) {
      expect(path).not.toContain(id);
      const parents = requirements[id].requires;
      if (!parents.length) expect(id).toBe('damage');
      for (const p of parents) {
        expect(ids.has(p)).toBe(true);
        visit(p, [...path, id]);
      }
    }
    for (const id of ids) visit(id, []);
    const layout = layoutTree(skills);
    expect(layout).toEqual(layoutTree(skills));
    for (const [a, p] of layout)
      for (const [b, q] of layout)
        if (a !== b)
          expect(Math.abs(p.x - q.x) >= 90 || Math.abs(p.y - q.y) >= 58, a + ' / ' + b).toBe(true);
  });
  it('revela Desguace profundo al comprar Imán de rescate', () => {
    const { upgrades } = defaultSave();
    upgrades.damage = 1;
    expect(isRevealed('deep_salvage', upgrades)).toBe(false);
    upgrades.magnet = 1;
    expect(isRevealed('deep_salvage', upgrades)).toBe(true);
    expect(isUnlocked('deep_salvage', upgrades)).toBe(true);
  });
});

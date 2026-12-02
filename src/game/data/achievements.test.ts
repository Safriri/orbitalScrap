import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, COSMETICS, grantAchievements } from './achievements';

describe('achievements and cosmetic catalog', () => {
  it('ships 40 unique goals and resolves all reward references', () => {
    expect(ACHIEVEMENTS).toHaveLength(40);
    expect(new Set(ACHIEVEMENTS.map((item) => item.id)).size).toBe(40);
    expect(ACHIEVEMENTS.every((item) => COSMETICS.some((cosmetic) => cosmetic.id === item.reward))).toBe(true);
  });
  it('grants each achievement and cosmetic once', () => {
    const first = grantAchievements({ first_expedition: 1 }, []);
    expect(first.newlyUnlocked.map((item) => item.id)).toEqual(['first_expedition']);
    expect(grantAchievements({ first_expedition: 1 }, first.unlocked).newlyUnlocked).toEqual([]);
  });
});

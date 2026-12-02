import { describe, expect, it } from 'vitest';
import { endlessRewards, endlessWave } from './endless';

describe('endless mode progression', () => {
  it('scales waves and schedules bosses and relic choices', () => {
    expect(endlessWave(2).hpMultiplier).toBeCloseTo(1.07);
    expect(endlessWave(5).boss).toBe(true);
    expect(endlessWave(10).bossHpMultiplier).toBeCloseTo(1.25);
    expect(endlessWave(3).relicChoice).toBe(true);
    expect(endlessWave(100).hostileFrequencyMultiplier).toBe(3);
  });
  it('caps credits and prestige cores', () => {
    expect(endlessRewards(100, 1000, 100)).toEqual({ credits: 300, cores: 6 });
    expect(endlessRewards(4, 101, 100)).toEqual({ credits: 50, cores: 0 });
  });
});

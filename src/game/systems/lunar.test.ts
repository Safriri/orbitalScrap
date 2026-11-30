import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config';
import { LUNAR_EVENTS, lunarEffects, previewLunarEvents, rollLunarEvents } from './lunar';

describe('modificadores lunares', () => {
  it('produce la misma previsión por día y nunca supera tres eventos', () => {
    for (let day = 1; day <= 500; day++) {
      const forecast = rollLunarEvents(day, 'normal');
      expect(forecast).toEqual(rollLunarEvents(day, 'normal'));
      expect(forecast.length).toBeLessThanOrEqual(CONFIG.lunar.maxActive);
      expect(forecast.includes('new_moon') && forecast.includes('full_moon')).toBe(false);
    }
    expect(previewLunarEvents(4, 'normal')).toHaveLength(3);
  });

  it('no genera Luna de sangre con el daño de contacto desactivado', () => {
    for (let day = 1; day <= 1000; day++)
      expect(rollLunarEvents(day, 'off')).not.toContain('blood_moon');
  });

  it('acumula eventos, aplica Luna azul y respeta los topes', () => {
    const all = LUNAR_EVENTS.map((event) => event.id);
    const normal = lunarEffects(all.filter((id) => id !== 'blue_moon'));
    const blue = lunarEffects(all);
    expect(normal.valueMultiplier).toBe(1.25);
    expect(blue.cooldownMultiplier).toBeCloseTo(0.8);
    expect(blue.densityMultiplier).toBe(CONFIG.lunar.densityCap);
    expect(blue.goldenMultiplier).toBe(CONFIG.lunar.goldenBonusCap);
    expect(blue.bossBonusSeconds).toBeGreaterThan(normal.bossBonusSeconds);
  });
});

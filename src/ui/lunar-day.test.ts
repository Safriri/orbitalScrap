import { describe, expect, it } from 'vitest';
import { CONFIG } from '../game/config';
import { appraisalText } from './strings';

describe('día lunar y mercado', () => {
  it('distingue el día de expedición, el eclipse y el atardecer', () => {
    expect(appraisalText.day(12)).toBe('Día lunar 12');
    expect(appraisalText.day(15, true)).toBe('Día lunar 15 · Eclipse');
    expect(appraisalText.sunset(12)).toBe('Atardece en el día lunar 12');
  });
  it('recorre ocho fases y vuelve a la luna nueva', () => {
    const phases = Array.from({ length: 8 }, (_, i) => appraisalText.phase(i + 1));
    expect(new Set(phases).size).toBe(8);
    expect(appraisalText.phase(9)).toBe(phases[0]);
  });
  it('da nombre a cada cotización del mercado', () => {
    for (const rate of CONFIG.appraisalRates) {
      expect(rate.weight).toBeGreaterThan(0);
      expect(appraisalText.market(rate.multiplier)).toBeTruthy();
    }
    expect(appraisalText.receipt(10, 2, 23)).toBe(
      'Cotización del día ×2 · 10 de chatarra = +23 créditos orbitales',
    );
  });
});

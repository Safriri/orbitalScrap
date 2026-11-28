import { describe, expect, it } from 'vitest';
import { coinsFromScrap, appraisalResult } from './economy';

describe('economía de la base', () => {
  it('determina un resultado estable con una semilla controlada', () => {
    expect(appraisalResult(0, () => 0)).toBe(1);
    expect(appraisalResult(0, () => 0.999)).toBe(10);
  });
  it.each([
    [10, 1.18, 2, 23],
    [1, 1.5, 1, 1],
    [10, 1.99999, 1, 19],
    [10, 2, 1, 20],
  ])('tasa %i unidades con valor %f a ×%f en %i créditos', (units, value, rate, expected) => {
    expect(coinsFromScrap(units, value, rate)).toBe(expected);
  });
  it('convierte chatarra y valor usando el multiplicador de la tasación', () => {
    expect(coinsFromScrap(20, 1.5, 2)).toBe(60);
  });
});

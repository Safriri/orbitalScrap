import { describe, expect, it } from 'vitest';
import { coinsFromScrap, appraisalResult } from './economy';
import { seededRandom } from '../../core/rng';

describe('economía de la base', () => {
  it('selecciona los extremos de la tabla de cotizaciones', () => {
    expect(appraisalResult(0, () => 0)).toBe(1);
    expect(appraisalResult(0, () => 0.999)).toBe(10);
  });
  it('reproduce la secuencia de cotizaciones para la misma semilla y nivel de tasador', () => {
    const sequence = (seed: number) => {
      const random = seededRandom(seed);
      return Array.from({ length: 64 }, () => appraisalResult(3, random));
    };
    const first = sequence(42);
    expect(first).toEqual(sequence(42));
    expect(first).not.toEqual(sequence(43));
    expect(new Set(first).size).toBeGreaterThan(1);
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

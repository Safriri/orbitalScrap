import { describe, expect, it } from 'vitest';
import { coinsFromScrap, rouletteResult } from './economy';

describe('economía de la base', () => {
  it('determina un resultado estable con una semilla controlada', () => {
    expect(rouletteResult(0, () => 0)).toBe(1);
    expect(rouletteResult(0, () => 0.999)).toBe(10);
  });
  it('convierte chatarra y valor usando el multiplicador de la ruleta', () => {
    expect(coinsFromScrap(20, 1.5, 2)).toBe(60);
  });
});

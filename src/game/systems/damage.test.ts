import { describe, expect, it } from 'vitest';
import { applyAreaDamage, rollDamage } from './damage';

describe('daño del gancho', () => {
  it('aplica el multiplicador solo cuando el azar cae dentro de probabilidad', () => {
    expect(rollDamage(10, 0.2, 2, () => 0.1)).toEqual({ amount: 20, critical: true });
    expect(rollDamage(10, 0.2, 2, () => 0.8)).toEqual({ amount: 10, critical: false });
  });
  it('calcula el daño en área con la proporción configurada', () => {
    expect(applyAreaDamage(20, 0.5)).toBe(10);
  });
});

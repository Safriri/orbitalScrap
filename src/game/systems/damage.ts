import { newRandom } from '../../core/rng';
import { CONFIG } from '../config';

export interface DamageResult {
  amount: number;
  critical: boolean;
}
export const rollDamage = (
  baseDamage: number,
  chance: number,
  multiplier: number,
  random = newRandom(),
): DamageResult => {
  const critical = random() < chance;
  return { amount: critical ? baseDamage * multiplier : baseDamage, critical };
};

export const applyAreaDamage = (
  baseDamage: number,
  ratio: number = CONFIG.splashDamageRatio,
): number => baseDamage * ratio;

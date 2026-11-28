import { newRandom } from '../../core/rng';
import { CONFIG } from '../config';

export const appraisalResult = (luck: number, random = newRandom()): number => {
  const weights = CONFIG.appraisalRates.map(
    (slot, index) => slot.weight * (index === 0 ? 1 : 1 + luck * index * 0.32),
  );
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let roll = random() * total;
  for (let index = 0; index < weights.length; index += 1) {
    roll -= weights[index] ?? 0;
    if (roll <= 0) return CONFIG.appraisalRates[index]?.multiplier ?? 1;
  }
  return 1;
};

export const coinsFromScrap = (scrap: number, valueMultiplier: number, rate: number): number =>
  Math.floor(scrap * valueMultiplier * rate);

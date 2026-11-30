import { seededRandom } from '../../core/rng';
import { CONFIG } from '../config';

export const LUNAR_EVENTS = [
  { id: 'new_moon', name: 'Luna nueva', icon: '●', chance: 0.12, priority: 8 },
  { id: 'waxing_quarter', name: 'Cuarto creciente', icon: '◐', chance: 0.16, priority: 5 },
  { id: 'full_moon', name: 'Luna llena', icon: '○', chance: 0.12, priority: 7 },
  { id: 'waning_quarter', name: 'Cuarto menguante', icon: '◑', chance: 0.16, priority: 4 },
  { id: 'partial_eclipse', name: 'Eclipse parcial', icon: '◒', chance: 0.08, priority: 9 },
  { id: 'high_tide', name: 'Marea alta', icon: '≋', chance: 0.12, priority: 3 },
  { id: 'blood_moon', name: 'Luna de sangre', icon: '◉', chance: 0.06, priority: 6, requiresDamage: true },
  { id: 'blue_moon', name: 'Luna azul', icon: '✦', chance: 0.03, priority: 10 },
] as const;
export type LunarEventId = (typeof LUNAR_EVENTS)[number]['id'];

export interface LunarEffects {
  valueMultiplier: number;
  cooldownMultiplier: number;
  magnetBonus: number;
  shipSpeedMultiplier: number;
  bossThresholdMultiplier: number;
  bossBonusSeconds: number;
  densityMultiplier: number;
  goldenMultiplier: number;
  relicBonus: number;
  hostileMultiplier: number;
  creditsMultiplier: number;
  bright: boolean;
  vignette: boolean;
}

export const emptyLunarEffects = (): LunarEffects => ({
  valueMultiplier: 1,
  cooldownMultiplier: 1,
  magnetBonus: 0,
  shipSpeedMultiplier: 1,
  bossThresholdMultiplier: 1,
  bossBonusSeconds: 0,
  densityMultiplier: 1,
  goldenMultiplier: 1,
  relicBonus: 0,
  hostileMultiplier: 1,
  creditsMultiplier: 1,
  bright: false,
  vignette: false,
});

export function lunarSeed(day: number): number {
  return Math.imul(Math.max(1, Math.floor(day)), 0x9e3779b1) >>> 0;
}

export function rollLunarEvents(day: number, collisionDamage: 'normal' | 'reduced' | 'off'): LunarEventId[] {
  const random = seededRandom(lunarSeed(day));
  const selected = LUNAR_EVENTS.filter(
    (event) => (!('requiresDamage' in event) || collisionDamage !== 'off') && random() < event.chance,
  ).sort((a, b) => b.priority - a.priority);
  const withoutConflict = selected.filter(
    (event) =>
      !(event.id === 'full_moon' && selected.some((item) => item.id === 'new_moon')),
  );
  return withoutConflict.slice(0, CONFIG.lunar.maxActive).map((event) => event.id);
}

export function lunarEffects(ids: readonly string[]): LunarEffects {
  const effects = emptyLunarEffects();
  const double = ids.includes('blue_moon') ? 2 : 1;
  for (const id of ids) {
    if (id === 'new_moon') {
      effects.goldenMultiplier *= 1 + 1 * double;
      effects.relicBonus += 0.1 * double;
      effects.vignette = true;
    } else if (id === 'waxing_quarter') effects.cooldownMultiplier *= 1 - 0.1 * double;
    else if (id === 'full_moon') {
      effects.valueMultiplier *= 1 + 0.25 * double;
      effects.bright = true;
    } else if (id === 'waning_quarter') {
      effects.magnetBonus += 40 * double;
      effects.shipSpeedMultiplier *= 1 + 0.08 * double;
    } else if (id === 'partial_eclipse') {
      effects.bossThresholdMultiplier *= 1 - 0.2 * double;
      effects.bossBonusSeconds += 3 * double;
    } else if (id === 'high_tide') effects.densityMultiplier *= 1 + 0.3 * double;
    else if (id === 'blood_moon') {
      effects.hostileMultiplier *= 1 + 0.5 * double;
      effects.creditsMultiplier *= 1 + 0.5 * double;
    }
  }
  effects.valueMultiplier = Math.min(CONFIG.lunar.valueCap, effects.valueMultiplier);
  effects.cooldownMultiplier = Math.max(CONFIG.lunar.cooldownFloor, effects.cooldownMultiplier);
  effects.densityMultiplier = Math.min(CONFIG.lunar.densityCap, effects.densityMultiplier);
  effects.goldenMultiplier = Math.min(CONFIG.lunar.goldenBonusCap, effects.goldenMultiplier);
  return effects;
}

export function previewLunarEvents(startDay: number, collisionDamage: 'normal' | 'reduced' | 'off') {
  return [0, 1, 2].map((offset) => rollLunarEvents(startDay + offset, collisionDamage));
}

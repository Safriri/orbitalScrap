import { CONFIG, type UpgradeId } from '../config';
import type { SaveData } from '../state';

export const upgradeCost = (id: UpgradeId, level: number): number => {
  const definition = CONFIG.upgrades.find((upgrade) => upgrade.id === id);
  if (!definition) return Number.POSITIVE_INFINITY;
  return Math.ceil(definition.baseCost * definition.growth ** level);
};

export const maxAffordableLevels = (id: UpgradeId, currentLevel: number, coins: number): number => {
  const definition = CONFIG.upgrades.find((upgrade) => upgrade.id === id);
  if (!definition) return 0;
  let spent = 0;
  let bought = 0;
  while (currentLevel + bought < definition.max) {
    const nextCost = upgradeCost(id, currentLevel + bought);
    if (spent + nextCost > coins || !Number.isFinite(nextCost)) break;
    spent += nextCost;
    bought += 1;
  }
  return bought;
};

export const buyMaxCost = (id: UpgradeId, level: number, count: number): number => {
  let cost = 0;
  for (let index = 0; index < count; index += 1) cost += upgradeCost(id, level + index);
  return cost;
};

export const deriveStats = (save: SaveData) => ({
  damage: CONFIG.hookDamage * (1 + save.upgrades.damage * 0.38),
  cooldown: Math.max(
    CONFIG.hookCooldownFloor,
    CONFIG.hookCooldown * 0.93 ** save.upgrades.cooldown,
  ),
  impactRadius: CONFIG.impactRadius * (1 + save.upgrades.area * 0.14),
  splashRatio: Math.min(0.9, CONFIG.splashDamageRatio + save.upgrades.area * 0.025),
  range: CONFIG.hookRange + save.upgrades.range * 18,
  criticalChance: Math.min(0.6, CONFIG.criticalChance + save.upgrades.crit * 0.035),
  criticalMultiplier: CONFIG.criticalMultiplier + save.upgrades.crit * 0.12,
  shipSpeed: CONFIG.shipSpeed + save.upgrades.speed * 42,
  magnetRadius: CONFIG.magnetRadius + save.upgrades.magnet * 15,
  roundSeconds: CONFIG.roundSeconds + save.upgrades.duration * 2,
  scrapValue: 1 + save.upgrades.value * 0.18,
  appraisalLuck: save.upgrades.roulette,
});

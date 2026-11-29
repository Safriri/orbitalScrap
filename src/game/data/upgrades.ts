import { CONFIG, type UpgradeId } from '../config';
import type { SaveData } from '../state';

export const upgradeCost = (id: UpgradeId, level: number, discount = 1): number => {
  const definition = CONFIG.upgrades.find((upgrade) => upgrade.id === id);
  if (!definition) return Number.POSITIVE_INFINITY;
  return Math.ceil(
    definition.baseCost * definition.growth ** level * (id === 'discount' ? 1 : discount),
  );
};

export const maxAffordableLevels = (
  id: UpgradeId,
  currentLevel: number,
  coins: number,
  discount = 1,
): number => {
  const definition = CONFIG.upgrades.find((upgrade) => upgrade.id === id);
  if (!definition) return 0;
  let spent = 0;
  let bought = 0;
  while (currentLevel + bought < definition.max) {
    const nextCost = upgradeCost(id, currentLevel + bought, discount);
    if (spent + nextCost > coins || !Number.isFinite(nextCost)) break;
    spent += nextCost;
    bought += 1;
  }
  return bought;
};

export const buyMaxCost = (id: UpgradeId, level: number, count: number, discount = 1): number => {
  let cost = 0;
  for (let index = 0; index < count; index += 1) cost += upgradeCost(id, level + index, discount);
  return cost;
};

export const deriveStats = (save: SaveData, finalSeconds = false) => ({
  maxHull:
    CONFIG.collision.baseHull + CONFIG.collision.hullPerPlatingLevel * save.upgrades.hull_plating,
  collisionResist: Math.min(
    CONFIG.collision.resistanceCap,
    CONFIG.collision.resistancePerSoftLandingLevel * save.upgrades.soft_landing,
  ),
  invulnerableSeconds:
    CONFIG.collision.invulnerableSeconds +
    CONFIG.collision.invulnerablePerThrusterLevel * save.upgrades.evasive_thrusters,
  knockbackResist: Math.min(
    CONFIG.collision.maxKnockbackResistance,
    CONFIG.collision.knockbackResistancePerThrusterLevel * save.upgrades.evasive_thrusters,
  ),
  damage: CONFIG.hookDamage * (1 + save.upgrades.damage * 0.38),
  cooldown: Math.max(
    CONFIG.hookCooldownFloor,
    CONFIG.hookCooldown *
      0.93 ** save.upgrades.cooldown *
      0.97 ** save.upgrades.cooldown_2 *
      (finalSeconds ? 1 - 0.1 * save.upgrades.afterburn : 1),
  ),
  impactRadius: CONFIG.impactRadius * (1 + save.upgrades.area * 0.14),
  splashRatio: Math.min(0.9, CONFIG.splashDamageRatio + save.upgrades.area * 0.025),
  range: CONFIG.hookRange + save.upgrades.range * 16 + 22 * save.upgrades.range_2,
  criticalChance: Math.min(0.6, CONFIG.criticalChance + save.upgrades.crit * 0.035),
  criticalMultiplier:
    CONFIG.criticalMultiplier + save.upgrades.crit * 0.12 + 0.15 * save.upgrades.crit_power,
  shipSpeed:
    (CONFIG.shipSpeed + save.upgrades.speed * 34) *
    (finalSeconds ? 1 + 0.1 * save.upgrades.afterburn : 1),
  magnetRadius: CONFIG.magnetRadius + save.upgrades.magnet * 15,
  roundSeconds: CONFIG.roundSeconds + save.upgrades.duration * 2 + 3 * save.upgrades.duration_2,
  scrapValue: 1 + save.upgrades.value * 0.18,
  followGain: CONFIG.shipFollowGain * (1 + 0.08 * save.upgrades.agility),
  acceleration: CONFIG.shipAcceleration * (1 + 0.08 * save.upgrades.agility),
  hookTravelTime: CONFIG.hookTravelTime * 0.96 ** save.upgrades.range_2,
  tension: 0.12 * save.upgrades.tension,
  finisher: 0.12 * save.upgrades.finisher,
  overdrive: save.upgrades.overdrive ? 0.6 + 0.1 * save.upgrades.overdrive : 0,
  corrosion: save.upgrades.corrosion ? 0.08 + 0.01 * save.upgrades.corrosion : 0,
  echo: 0.06 * save.upgrades.echo,
  shockwave: 0.3 * save.upgrades.shockwave,
  trailDps: 0.08 * save.upgrades.abrasive_trail,
  pickupSpeed: CONFIG.pickupSpeed * (1 + 0.1 * save.upgrades.magnet_2),
  fragmentValue: 1 + 0.08 * save.upgrades.compactor,
  netRange: 30 * save.upgrades.net,
  extraFragment: 0.06 * save.upgrades.scavenger,
  extraPieces: 0.1 * save.upgrades.deep_salvage,
  pulseInterval: save.upgrades.pulse_magnet ? 8 - 0.4 * save.upgrades.pulse_magnet : Infinity,
  lateValue: 0.1 * save.upgrades.golden_hour,
  recycleChance: 0.1 * save.upgrades.recycler,
  creditsMultiplier: 1 + 0.04 * save.upgrades.haggle,
  discount: Math.max(0.7, 1 - 0.02 * save.upgrades.discount),
  appraisalFloor: [1, 1.2, 1.5, 2][save.upgrades.appraisal_floor] ?? 1,
  bossThresholdMultiplier: Math.max(0.6, 1 - 0.05 * save.upgrades.boss_scout),
  bossBonusSeconds: 4 * save.upgrades.boss_bait,
  bossDamage: 1 + 0.08 * save.upgrades.boss_dmg,
  bossCredits: 1 + 0.15 * save.upgrades.boss_bounty,
  appraisalLuck: save.upgrades.roulette,
});

export const bossThreshold = (save: SaveData, index = save.selectedMap) =>
  Math.ceil(CONFIG.maps[index]!.bossRunThreshold * deriveStats(save).bossThresholdMultiplier);

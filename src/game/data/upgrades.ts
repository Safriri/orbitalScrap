import { CONFIG, type UpgradeId } from '../config';
import type { SaveData } from '../state';
import { relicById } from './relics';
import { lunarEffects } from '../systems/lunar';
import { shipPartStats, shipSetBonus } from './ship-parts';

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

export const deriveStats = (
  save: SaveData,
  finalSeconds = false,
  relicIds: readonly string[] = [],
  consumables: readonly string[] = [],
  lunar: readonly string[] = [],
) => {
  const moon = lunarEffects(lunar);
  const ship = shipPartStats(save.ship.equipped);
  const shipSet = shipSetBonus(save.ship.equipped);
  const permanentCredits =
    Math.min(save.prestige.cores, CONFIG.prestige.softCapCores) * CONFIG.prestige.bonusPerCore +
    Math.max(0, save.prestige.cores - CONFIG.prestige.softCapCores) * 0.01;
  const stats = {
    maxHull:
      CONFIG.collision.baseHull + ship.maxHull +
      CONFIG.collision.hullPerPlatingLevel * save.upgrades.hull_plating +
      5 * save.prestige.shop.hullReserve +
      (consumables.includes('hull_patch') ? 30 : 0),
    hitboxRadius: Math.max(8, CONFIG.shipRadius + ship.hitboxRadius),
    collisionResist: Math.min(
      CONFIG.collision.resistanceCap,
      CONFIG.collision.resistancePerSoftLandingLevel * save.upgrades.soft_landing + ship.collisionResist,
    ),
    invulnerableSeconds:
      CONFIG.collision.invulnerableSeconds +
      CONFIG.collision.invulnerablePerThrusterLevel * save.upgrades.evasive_thrusters,
    knockbackResist: Math.min(
      CONFIG.collision.maxKnockbackResistance,
      CONFIG.collision.knockbackResistancePerThrusterLevel * save.upgrades.evasive_thrusters + ship.knockbackResist,
    ),
    damage: CONFIG.hookDamage * (1 + save.upgrades.damage * 0.38 + save.prestige.shop.damage * 0.03 + ship.damage),
    cooldown: Math.max(
      CONFIG.hookCooldownFloor,
      CONFIG.hookCooldown *
        0.93 ** save.upgrades.cooldown *
        0.97 ** save.upgrades.cooldown_2 * 0.98 ** save.prestige.shop.cooldown *
        (consumables.includes('hot_coil') && finalSeconds ? 0.85 : 1) *
        (finalSeconds ? 1 - 0.1 * save.upgrades.afterburn : 1) * moon.cooldownMultiplier,
    ),
    impactRadius: CONFIG.impactRadius * (1 + save.upgrades.area * 0.14 + ship.impactRadius),
    splashRatio: Math.min(0.9, CONFIG.splashDamageRatio + save.upgrades.area * 0.025),
    range: CONFIG.hookRange + save.upgrades.range * 16 + 22 * save.upgrades.range_2,
    criticalChance: Math.min(
      0.6,
      CONFIG.criticalChance +
        save.upgrades.crit * 0.035 +
        (consumables.includes('calibrated_lenses') ? 0.08 : 0) + ship.criticalChance,
    ),
    criticalMultiplier:
      CONFIG.criticalMultiplier + save.upgrades.crit * 0.12 + 0.15 * save.upgrades.crit_power,
    shipSpeed:
      (CONFIG.shipSpeed + save.upgrades.speed * 34 + ship.shipSpeed) *
      (finalSeconds ? 1 + 0.1 * save.upgrades.afterburn : 1) * moon.shipSpeedMultiplier,
    magnetRadius: CONFIG.magnetRadius + save.upgrades.magnet * 15 + moon.magnetBonus + 5 * save.prestige.shop.magnet,
    roundSeconds:
      CONFIG.roundSeconds +
      save.upgrades.duration * 2 +
      3 * save.upgrades.duration_2 +
      save.prestige.shop.extraSeconds +
      (consumables.includes('extra_fuel') ? 3 : 0),
    scrapValue: (1 + save.upgrades.value * 0.18) * moon.valueMultiplier,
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
    creditsMultiplier: (1 + 0.04 * save.upgrades.haggle + 0.02 * save.prestige.shop.appraisal + shipSet.credits) * (1 + permanentCredits) * moon.creditsMultiplier,
    discount: Math.max(0.65, (1 - 0.02 * save.upgrades.discount) * (save.visitor?.id === 'mechanic' ? 0.75 : 1)),
    appraisalFloor: [1, 1.2, 1.5, 2][save.upgrades.appraisal_floor] ?? 1,
    bossThresholdMultiplier: Math.max(0.6, 1 - 0.05 * save.upgrades.boss_scout) * moon.bossThresholdMultiplier,
    bossBonusSeconds: 4 * save.upgrades.boss_bait + moon.bossBonusSeconds,
    bossDamage: 1 + 0.08 * save.upgrades.boss_dmg,
    bossCredits: (1 + 0.15 * save.upgrades.boss_bounty + save.prestige.shop.bossReward * 0.05) * moon.creditsMultiplier,
    appraisalLuck: save.upgrades.roulette,
    pulseUnlocked: save.upgrades.pulse_power,
    pulseDamage:
      CONFIG.hookDamage * CONFIG.pulse.damageRatio * (1 + save.upgrades.pulse_power * 0.12),
    pulseRadius: CONFIG.pulse.radius * (1 + save.upgrades.pulse_radius * 0.1),
    pulseCooldown: Math.max(
      CONFIG.pulse.cooldownFloor,
      CONFIG.pulse.cooldown *
        0.95 ** save.upgrades.pulse_recharge *
        (1 + ship.pulseCooldownMult) *
        (consumables.includes('condenser') ? 0.75 : 1),
    ),
    pulseCharges: save.upgrades.pulse_power > 0 ? 1 + save.upgrades.pulse_charge : 0,
    pulsePull: save.upgrades.pulse_pull,
    pulseConductor: save.upgrades.pulse_conductor,
    conductiveDebris: save.upgrades.conductive_debris,
    arcChance:
      save.upgrades.chain > 0 || consumables.includes('overload')
        ? CONFIG.lightning.baseChance + 0.03 * save.upgrades.arc_chance
        : 0,
    arcJumps:
      save.upgrades.chain > 0 || consumables.includes('overload')
        ? CONFIG.lightning.jumps +
          Math.floor(save.upgrades.arc_jumps / 3) + ship.arcJumpsBonus +
          (consumables.includes('overload') ? 2 : 0)
        : 0,
    arcPower: 1 + 0.08 * save.upgrades.arc_power,
    arcRange: CONFIG.lightning.range,
    stormCooldown: Math.max(1, CONFIG.lightning.stormCooldown - 0.4 * save.upgrades.storm_cooldown),
    goldenChance:
      Math.min(0.15, CONFIG.relics.goldenChance + 0.01 * save.upgrades.treasure) *
      (relicIds.includes('golden_tide') ? 1.3 : 1) *
      (consumables.includes('golden_bait') ? 3 : 1),
    relicDropChance: Math.min(
      CONFIG.relics.dropChanceCap,
      CONFIG.relics.dropChance + (relicIds.includes('golden_tide') ? 0.2 : 0) + moon.relicBonus + save.prestige.shop.relicChance * 0.01,
    ),
    goldenMultiplier: moon.goldenMultiplier,
    lunarDensityMultiplier: moon.densityMultiplier,
    hostileMultiplier: moon.hostileMultiplier,
    droneCap: save.upgrades.drone_1 ? Math.min(CONFIG.drones.hardCap, CONFIG.drones.baseCap + save.upgrades.drone_2 + save.upgrades.drone_cap) : 0,
    droneSpeed: 1 + 0.08 * save.upgrades.drone_speed,
    droneRange: 1 + 0.12 * save.upgrades.drone_range,
    droneGunnerDamage: 0.15 * save.upgrades.drone_gunner,
    droneMagnetInterval: Math.max(4, 10 - 0.6 * save.upgrades.drone_magnet),
    droneRepairAmount: 4 * (1 + 0.25 * save.upgrades.drone_repair_2),
    droneShieldCharges: Math.min(3, save.upgrades.drone_shield ? 1 + save.upgrades.drone_shield_2 : 0),
    appraisalBonus: 0,
  };
  for (const id of relicIds) {
    const relic = relicById(id);
    for (const effect of relic?.effects ?? []) {
      const current = stats[effect.stat];
      stats[effect.stat] = effect.kind === 'add' ? current + effect.value : current * effect.value;
    }
  }
  stats.criticalChance = Math.min(0.6, stats.criticalChance);
  stats.collisionResist = Math.min(CONFIG.collision.resistanceCap, stats.collisionResist);
  stats.maxHull = Math.ceil(stats.maxHull);
  stats.pulseCooldown = Math.max(CONFIG.pulse.cooldownFloor, stats.pulseCooldown);
  stats.stormCooldown = Math.max(1, stats.stormCooldown);
  return stats;
};

export const bossThreshold = (
  save: SaveData,
  index = save.selectedMap,
  relicIds: readonly string[] = [],
  consumables: readonly string[] = [],
  lunar: readonly string[] = [],
) =>
  Math.ceil(
    CONFIG.maps[index]!.bossRunThreshold *
      deriveStats(save, false, relicIds, consumables, lunar).bossThresholdMultiplier,
  );

import { describe, expect, it } from 'vitest';
import { buyMaxCost, deriveStats, maxAffordableLevels, upgradeCost } from './upgrades';
import { defaultSave } from '../state';
import { CONFIG } from '../config';

describe('mejoras', () => {
  const firstLevelEffects: Record<
    (typeof CONFIG.upgrades)[number]['id'],
    Partial<ReturnType<typeof deriveStats>>
  > = {
    range_2: { range: 172, hookTravelTime: 0.1056 },
    cooldown_2: { cooldown: 1.94 },
    tension: { tension: 0.12 },
    crit_power: { criticalMultiplier: 2.15 },
    finisher: { finisher: 0.12 },
    overdrive: { overdrive: 0.7 },
    corrosion: { corrosion: 0.09 },
    echo: { echo: 0.06 },
    shockwave: { shockwave: 0.3 },
    agility: { followGain: 3.456, acceleration: 972 },
    duration_2: { roundSeconds: 18 },
    afterburn: { shipSpeed: 264, cooldown: 1.8 },
    abrasive_trail: { trailDps: 0.08 },
    magnet_2: { pickupSpeed: 429 },
    compactor: { fragmentValue: 1.08 },
    net: { netRange: 30 },
    scavenger: { extraFragment: 0.06 },
    pulse_magnet: { pulseInterval: 7.6 },
    golden_hour: { lateValue: 0.1 },
    recycler: { recycleChance: 0.1 },
    haggle: { creditsMultiplier: 1.04 },
    discount: { discount: 0.98 },
    appraisal_floor: { appraisalFloor: 1.2 },
    boss_scout: { bossThresholdMultiplier: 0.95 },
    boss_bait: { bossBonusSeconds: 4 },
    boss_dmg: { bossDamage: 1.08 },
    boss_bounty: { bossCredits: 1.15 },
    damage: { damage: 5.52 },
    cooldown: { cooldown: 1.86 },
    area: { impactRadius: 66.12, splashRatio: 0.525 },
    range: { range: 166 },
    deep_salvage: { extraPieces: 0.1 },
    hull_plating: { maxHull: 115 },
    soft_landing: { collisionResist: 0.05 },
    evasive_thrusters: { invulnerableSeconds: 0.85, knockbackResist: 0.08 },
    crit: { criticalChance: 0.085, criticalMultiplier: 2.12 },
    magnet: { magnetRadius: 100 },
    speed: { shipSpeed: 274 },
    duration: { roundSeconds: 17 },
    value: { scrapValue: 1.18 },
    roulette: { appraisalLuck: 1 },
    drone_1: { droneCap: 1 },
    drone_speed: { droneSpeed: 1.08 },
    drone_range: { droneRange: 1.12 },
    drone_2: { droneCap: 2 },
    drone_gunner: { droneGunnerDamage: 0.15 },
    drone_magnet: { droneMagnetInterval: 9.4 },
    drone_repair: { droneRepairAmount: 4 },
    drone_repair_2: { droneRepairAmount: 5 },
    drone_shield: { droneShieldCharges: 1 },
    drone_shield_2: { droneShieldCharges: 2 },
    drone_cap: { droneCap: 2 },
  };
  it.each(CONFIG.upgrades)('aplica el primer nivel de $name a sus estadísticas', ({ id }) => {
    const save = defaultSave();
    if (id.startsWith('drone_')) save.upgrades.drone_1 = 1;
    if (id === 'drone_cap') save.upgrades.drone_2 = 1;
    if (id === 'drone_shield_2') save.upgrades.drone_shield = 1;
    const expected = { ...deriveStats(save), ...firstLevelEffects[id] };
    if (id === 'drone_cap') expected.droneCap = 3;
    save.upgrades[id] = 1;
    const stats = deriveStats(save, id === 'afterburn');
    for (const key of Object.keys(stats) as (keyof typeof stats)[]) {
      expect(stats[key]).toBeCloseTo(expected[key]);
    }
  });
  it('crece el coste por nivel', () => {
    expect(upgradeCost('damage', 1)).toBeGreaterThan(upgradeCost('damage', 0));
  });
  it('compra el máximo asequible sin superar el saldo', () => {
    const count = maxAffordableLevels('damage', 0, 60);
    expect(count).toBeGreaterThan(0);
    expect(buyMaxCost('damage', 0, count)).toBeLessThanOrEqual(60);
    expect(buyMaxCost('damage', 0, count + 1)).toBeGreaterThan(60);
  });
  it('deriva estadísticas desde un único conjunto de niveles', () => {
    const save = defaultSave();
    save.upgrades.cooldown = 8;
    expect(deriveStats(save).cooldown).toBeLessThan(deriveStats(defaultSave()).cooldown);
    save.upgrades.cooldown = 80;
    expect(deriveStats(save).cooldown).toBeGreaterThanOrEqual(0.3);
  });
});

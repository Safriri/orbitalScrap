export type ShipPartId = 'hull' | 'wings' | 'engine' | 'cockpit' | 'hook';
export type ShipTier = 1 | 2 | 3 | 4 | 5 | 6;
export type ShipBuild = Record<ShipPartId, ShipTier>;
export const SHIP_PART_IDS: ShipPartId[] = ['hull', 'wings', 'engine', 'cockpit', 'hook'];
export const SHIP_TIER_NAMES = ['Chatarra', 'Aluminio', 'Titanio', 'Cristal', 'Núcleo', 'Eclipse'];
export const SHIP_TIER_COST = [0, 0, 800, 6000, 45000, 350000, 2800000];
export const SHIP_TIER_BLUEPRINTS = [0, 0, 0, 1, 2, 3, 5];
export const SHIP_STATS = {
  hull: [{ maxHull: 0, collisionResist: 0, hitboxRadius: 0 }, { maxHull: 0, collisionResist: 0, hitboxRadius: 0 }, { maxHull: 30, collisionResist: .05, hitboxRadius: 0 }, { maxHull: 65, collisionResist: .1, hitboxRadius: -1 }, { maxHull: 105, collisionResist: .15, hitboxRadius: -1 }, { maxHull: 150, collisionResist: .2, hitboxRadius: -2 }, { maxHull: 200, collisionResist: .25, hitboxRadius: -2 }],
  wings: [{ shipSpeed: 0, acceleration: 0, knockbackResist: 0 }, { shipSpeed: 0, acceleration: 0, knockbackResist: 0 }, { shipSpeed: 20, acceleration: .05, knockbackResist: .1 }, { shipSpeed: 45, acceleration: .1, knockbackResist: .2 }, { shipSpeed: 75, acceleration: .16, knockbackResist: .3 }, { shipSpeed: 110, acceleration: .22, knockbackResist: .4 }, { shipSpeed: 150, acceleration: .3, knockbackResist: .5 }],
  engine: [{ shipSpeed: 0, pulseCooldownMult: 0 }, { shipSpeed: 0, pulseCooldownMult: 0 }, { shipSpeed: 15, pulseCooldownMult: -.04 }, { shipSpeed: 35, pulseCooldownMult: -.08 }, { shipSpeed: 60, pulseCooldownMult: -.13 }, { shipSpeed: 90, pulseCooldownMult: -.18 }, { shipSpeed: 125, pulseCooldownMult: -.25 }],
  cockpit: [{ range: 0, criticalChance: 0 }, { range: 0, criticalChance: 0 }, { range: 8, criticalChance: .01 }, { range: 18, criticalChance: .02 }, { range: 30, criticalChance: .035 }, { range: 45, criticalChance: .05 }, { range: 65, criticalChance: .07 }],
  hook: [{ damage: 0, impactRadius: 0, arcJumpsBonus: 0 }, { damage: 0, impactRadius: 0, arcJumpsBonus: 0 }, { damage: .08, impactRadius: .04, arcJumpsBonus: 0 }, { damage: .18, impactRadius: .08, arcJumpsBonus: 1 }, { damage: .3, impactRadius: .13, arcJumpsBonus: 1 }, { damage: .45, impactRadius: .18, arcJumpsBonus: 2 }, { damage: .65, impactRadius: .25, arcJumpsBonus: 3 }],
} as const;
export const defaultShipBuild = (): ShipBuild => ({ hull: 1, wings: 1, engine: 1, cockpit: 1, hook: 1 });
export function shipPartStats(build: ShipBuild) {
  const result: Record<string, number> = {};
  for (const id of SHIP_PART_IDS) for (const [key, value] of Object.entries(SHIP_STATS[id][build[id]])) result[key] = (result[key] ?? 0) + value;
  return result;
}
export function shipSetBonus(build: ShipBuild) {
  const counts = new Map<number, number>();
  for (const tier of Object.values(build)) counts.set(tier, (counts.get(tier) ?? 0) + 1);
  const max = Math.max(...counts.values());
  if ([...counts.keys()].every((tier) => tier === 1)) return { credits: 0, auraTier: null };
  return { credits: max >= 5 ? .1 : max >= 3 ? .04 : 0, auraTier: max >= 5 ? [...counts].find(([, count]) => count === 5)?.[0] ?? null : null };
}

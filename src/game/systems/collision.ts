import { distance } from '../../core/math';
import { HAZARDS, isHostileKind } from '../data/hazards';
import { deriveStats } from '../data/upgrades';
import { CONFIG } from '../config';
import type { GameState } from '../state';
import { absorbDroneShield } from './drones';

export interface CollisionResult {
  damage: number;
  hostile: boolean;
  breakdown: boolean;
}

export function collideShip(
  state: GameState,
  dt: number,
  contacts: Set<number>,
): CollisionResult[] {
  const ship = state.ship;
  ship.invulnerable = Math.max(0, ship.invulnerable - dt);
  const activeContacts = new Set<number>();
  const results: CollisionResult[] = [];
  const stats = deriveStats(state.save, false, state.relics, state.activeConsumables, state.lunar);
  const mapDamage = CONFIG.maps[state.save.selectedMap]?.damageMultiplier ?? 1;

  for (const item of state.debris) {
    if (item.collecting || item.boss || item.kind === 'relic' || (item.entryDelay ?? 0) > 0)
      continue;
    const hostile = isHostileKind(item.kind);
    if (!hostile && !(item.kind in CONFIG.collision.peacefulDamage)) continue;
    if (!hostile && item.kind === 'fragment' && item.hp <= 0) continue;
    const radius = stats.hitboxRadius + CONFIG.debris[item.kind].radius;
    if (distance(ship, item) >= radius) continue;
    activeContacts.add(item.id);
    if (contacts.has(item.id)) continue;
    contacts.add(item.id);

    const length = Math.max(1, distance(ship, item));
    const nx = (ship.x - item.x) / length || (item.id % 2 ? -1 : 1);
    const ny = (ship.y - item.y) / length;
    const impulse = hostile
      ? CONFIG.collision.knockbackImpulse
      : CONFIG.collision.peacefulKnockback;
    ship.vx += nx * impulse * (1 - stats.knockbackResist);
    ship.vy += ny * impulse * (1 - stats.knockbackResist);
    item.vx -= nx * CONFIG.collision.knockbackObjectImpulse;
    item.vy -= ny * CONFIG.collision.knockbackObjectImpulse;

    const baseDamage = hostile
      ? HAZARDS.find((hazard) => hazard.kind === item.kind)!.damage
      : CONFIG.collision.peacefulDamage[item.kind as keyof typeof CONFIG.collision.peacefulDamage];
    const setting = state.save.collisionDamage;
    const settingMultiplier = setting === 'reduced' ? 0.5 : setting === 'off' ? 0 : 1;
    const damage = baseDamage * (1 - stats.collisionResist) * mapDamage * settingMultiplier * (item.hostileDamageMultiplier ?? 1);
    if (damage > 0 && ship.invulnerable <= 0) {
      if (hostile && absorbDroneShield(state)) {
        results.push({ damage: 0, hostile, breakdown: false });
        continue;
      }
      if (state.relics.includes('ice_shield') && state.shieldTimer <= 0) {
        state.shieldTimer = 12;
        results.push({ damage: 0, hostile, breakdown: false });
        continue;
      }
      ship.hull = Math.max(0, ship.hull - damage);
      if (ship.hull <= 0 && state.relics.includes('second_chance') && !state.secondChanceUsed) {
        state.secondChanceUsed = true;
        ship.hull = Math.ceil(ship.maxHull * 0.3);
      }
      ship.invulnerable = stats.invulnerableSeconds;
      state.shake = Math.max(state.shake, CONFIG.collision.hitShake);
      state.save.statistics.damageTaken += damage;
      state.damageTakenThisRun += damage;
      results.push({ damage, hostile, breakdown: ship.hull <= 0 });
      if (ship.hull <= 0) break;
    }
  }

  for (const id of contacts) if (!activeContacts.has(id)) contacts.delete(id);
  return results;
}

export function finishBreakdown(state: GameState): void {
  const collected = state.scrap;
  const keep = CONFIG.collision.breakdownKeep;
  state.scrap = Math.floor(state.scrap * keep);
  state.assessedUnits = Math.floor(state.assessedUnits * keep);
  state.save.recentHauls = [...state.save.recentHauls, state.scrap].slice(-5);
  state.save.bestRunScrap[state.save.selectedMap] = Math.max(
    state.save.bestRunScrap[state.save.selectedMap] ?? 0,
    collected,
  );
  state.save.statistics.breakdowns += 1;
  state.save.rounds += 1;
  state.debris = state.debris.filter((item) => !item.boss);
  state.bossId = null;
  state.mode = 'base';
  state.relics = [];
  const stats = deriveStats(state.save, false, [], [], state.lunar);
  state.ship.maxHull = stats.maxHull;
  state.ship.hull = stats.maxHull;
  state.ship.invulnerable = 0;
}

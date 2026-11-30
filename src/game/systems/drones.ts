import type { GameState, DroneUnit } from '../state';
import { deriveStats } from '../data/upgrades';
import { CONFIG } from '../config';
import type { UpgradeId } from '../config';
import { breakDebris } from './debris';

const UNLOCK: Record<DroneUnit['type'], UpgradeId> = {
  collector: 'drone_1', gunner: 'drone_gunner', magnet: 'drone_magnet', repair: 'drone_repair', shield: 'drone_shield',
};
export function droneCapacity(state: GameState): number {
  if (!state.save.upgrades.drone_1) return 0;
  return Math.min(CONFIG.drones.hardCap, CONFIG.drones.baseCap + state.save.upgrades.drone_2 + state.save.upgrades.drone_cap);
}
export function configuredDroneFleet(state: GameState): DroneUnit[] {
  const capacity = droneCapacity(state);
  const selected = [...state.save.droneFleet];
  if (state.save.upgrades.drone_1) for (let count = 0; count < state.save.prestige.shop.droneStarts; count += 1) selected.push('collector');
  return selected.filter((type) => state.save.upgrades[UNLOCK[type]] > 0).slice(0, capacity).map((type, index) => ({
    type, x: state.ship.x, y: state.ship.y, angle: index * Math.PI * 2 / Math.max(1, capacity), timer: type === 'shield' ? 1 + state.save.upgrades.drone_shield_2 : 0, targetId: null, shieldCharges: type === 'shield' ? 1 + state.save.upgrades.drone_shield_2 : 0, emergencyUsed: false,
  }));
}
export function updateDrones(state: GameState, dt: number, random: () => number): void {
  if (!state.drones.length) return;
  const stats = deriveStats(state.save, state.time <= 5, state.relics, state.activeConsumables, state.lunar);
  const assigned = new Set<number>();
  for (const [index, drone] of state.drones.entries()) {
    drone.angle += dt * (0.65 + index * 0.03);
    const orbit = 34 + index * 8;
    const targetX = state.ship.x + Math.cos(drone.angle) * orbit;
    const targetY = state.ship.y + Math.sin(drone.angle) * orbit;
      drone.x += (targetX - drone.x) * Math.min(1, dt * (2 * stats.droneSpeed));
      drone.y += (targetY - drone.y) * Math.min(1, dt * (2 * stats.droneSpeed));
    if (drone.type === 'collector') {
      const target = state.debris.filter((item) => item.hp > 0 && !item.boss && !item.collecting && (item.kind === 'fragment' || item.kind === 'relic') && !assigned.has(item.id)).sort((a, b) => Math.hypot(a.x - state.ship.x, a.y - state.ship.y) - Math.hypot(b.x - state.ship.x, b.y - state.ship.y))[0];
      if (target && Math.hypot(target.x - state.ship.x, target.y - state.ship.y) < 130 + state.save.upgrades.drone_range * 16) { target.collecting = true; assigned.add(target.id); }
    } else if (drone.type === 'gunner') {
      drone.timer -= dt;
      if (drone.timer <= 0) {
        const target = state.debris.filter((item) => item.hp > 0 && !item.collecting && !assigned.has(item.id) && Math.hypot(item.x - drone.x, item.y - drone.y) < 170 + state.save.upgrades.drone_range * 12).sort((a,b) => a.hp - b.hp)[0];
        if (target) {
          assigned.add(target.id);
          target.hp -= stats.damage * 0.15 * Math.max(1, state.save.upgrades.drone_gunner);
          if (target.hp <= 0) breakDebris(state, target, random);
        }
        drone.timer = Math.max(0.55, 2.5 / (1 + state.save.upgrades.drone_gunner * 0.08));
      }
    } else if (drone.type === 'magnet') {
      drone.timer -= dt;
      if (drone.timer <= 0) {
        for (const item of state.debris) if ((item.kind === 'fragment' || item.kind === 'relic') && !item.boss && Math.hypot(item.x - drone.x, item.y - drone.y) < 140 + state.save.upgrades.drone_range * 18) item.collecting = true;
        drone.timer = Math.max(4, 10 - state.save.upgrades.drone_magnet * 0.6);
      }
    } else if (drone.type === 'repair') {
      drone.timer -= dt;
      if (!drone.emergencyUsed && state.ship.hull < state.ship.maxHull * 0.25) {
        const heal = Math.min(15, 60 - state.droneHealing, state.ship.maxHull - state.ship.hull);
        state.ship.hull += heal; state.droneHealing += heal; drone.emergencyUsed = true;
      }
      if (drone.timer <= 0) {
        const heal = Math.min(stats.droneRepairAmount, 60 - state.droneHealing, state.ship.maxHull - state.ship.hull);
        if (Math.hypot(drone.x - state.ship.x, drone.y - state.ship.y) < 90 && heal > 0) { state.ship.hull += heal; state.droneHealing += heal; }
        drone.timer = 6;
      }
    } else if (drone.type === 'shield') {
      if (drone.shieldCharges < stats.droneShieldCharges) { drone.timer -= dt; if (drone.timer <= 0) { drone.shieldCharges += 1; drone.timer = 14; } }
    }
  }
}
export function absorbDroneShield(state: GameState): boolean {
  const shield = state.drones.find((drone) => drone.type === 'shield' && drone.shieldCharges > 0);
  if (!shield) return false;
  shield.shieldCharges -= 1;
  shield.timer = 14;
  return true;
}

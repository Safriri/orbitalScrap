import { clamp } from '../../core/math';
import { CONFIG } from '../config';
import type { GameState } from '../state';
import type { deriveStats } from '../data/upgrades';
export function followPointer(state: GameState, stats: ReturnType<typeof deriveStats>, dt: number) {
  const ship = state.ship;
  ship.xTarget = clamp(state.pointer.x, 0, state.width);
  ship.yTarget = clamp(state.pointer.y, 0, state.height);
  const dx = ship.xTarget - ship.x,
    dy = ship.yTarget - ship.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.min(
    stats.shipSpeed,
    dist * stats.followGain,
    Math.sqrt(2 * stats.acceleration * dist),
  );
  const ax = (dist ? (speed * dx) / dist : 0) - ship.vx,
    ay = (dist ? (speed * dy) / dist : 0) - ship.vy;
  const fraction = Math.min(1, (stats.acceleration * dt) / (Math.hypot(ax, ay) || 1));
  ship.vx += ax * fraction;
  ship.vy += ay * fraction;
  ship.x = clamp(ship.x + ship.vx * dt, 0, state.width);
  ship.y = clamp(ship.y + ship.vy * dt, 0, state.height);
  if (Math.hypot(ship.vx, ship.vy) > 0.01) {
    const delta = Math.atan2(ship.vy, ship.vx) - ship.angle;
    ship.angle +=
      Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-CONFIG.turnGain * dt));
  }
}

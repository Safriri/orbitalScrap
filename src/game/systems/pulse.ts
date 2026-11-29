import { CONFIG } from '../config';
import type { GameState } from '../state';
import type { deriveStats } from '../data/upgrades';
import { distance } from '../../core/math';

type Stats = ReturnType<typeof deriveStats>;

export function firePulse(
  state: GameState,
  stats: Stats,
  breakItem: (item: GameState['debris'][number]) => void,
): number[] {
  const radius = Math.min(stats.pulseRadius, 0.2 * Math.min(state.width, state.height));
  const hits: number[] = [];
  for (const item of [...state.debris]) {
    if (item.hp <= 0 || item.collecting || item.kind === 'relic' || (item.entryDelay ?? 0) > 0)
      continue;
    const d = distance(state.ship, item);
    if (d > radius + CONFIG.debris[item.kind].radius) continue;
    if (state.relics.includes('frost_pulse')) item.slowedUntil = (item.age ?? 0) + 2;
    const damage = stats.pulseDamage;
    if (item.boss && (item.bossDashTelegraph ?? 0) > 0 && !item.bossDashInterrupted) {
      item.bossDashInterrupted = true;
      item.bossDashPause = CONFIG.pulse.bossInterrupt;
    }
    item.hp -= damage;
    item.hitFlash = 1;
    item.damaged = true;
    const length = Math.max(1, d);
    const push = (stats.pulsePull && item.kind === 'fragment' ? -1 : 1) * CONFIG.pulse.knockback;
    item.vx += ((item.x - state.ship.x) / length) * push;
    item.vy += ((item.y - state.ship.y) / length) * push;
    if (item.hp <= 0) breakItem(item);
    hits.push(item.id);
  }
  return hits;
}

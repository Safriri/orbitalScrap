import { CONFIG } from '../config';
import { distance } from '../../core/math';
import type { GameState, Debris } from '../state';
import type { deriveStats } from '../data/upgrades';

type Stats = Omit<ReturnType<typeof deriveStats>, 'arcRange'> & { arcRange: number };

export function addCombo(state: GameState, count = 1): void {
  if (count < 1) return;
  state.combo.points += count;
  state.combo.timer = CONFIG.lightning.comboWindow;
  state.combo.decay = 0;
}

export function updateCombo(state: GameState, dt: number): void {
  state.combo.stormCooldown = Math.max(0, state.combo.stormCooldown - dt);
  if (state.combo.points <= 0) return;
  const decayRate = state.relics.includes('metronome') ? 0.6 : 1;
  state.combo.timer -= dt * decayRate;
  if (state.combo.timer > 0) return;
  state.combo.decay += dt * decayRate;
  while (state.combo.decay >= CONFIG.lightning.decayStep && state.combo.points > 0) {
    state.combo.points -= 1;
    state.combo.decay -= CONFIG.lightning.decayStep;
  }
}

export function resolveArcChain(
  state: GameState,
  source: Debris,
  baseDamage: number,
  stats: Stats,
  random: () => number,
  breakItem: (item: Debris) => void,
  extraJumps = 0,
): number {
  const availableJumps = stats.arcJumps + extraJumps;
  const baseChance = stats.arcChance || (extraJumps > 0 ? CONFIG.lightning.baseChance : 0);
  if (baseChance <= 0) return 0;
  const chance = Math.min(0.9, baseChance + Math.min(0.15, state.combo.points * 0.005));
  if (!availableJumps || random() >= chance) return 0;
  const visited = new Set([source.id]);
  let origin = source;
  let hitCount = 0;
  const comboJumps =
    Number(state.combo.points >= 5) +
    Number(state.combo.points >= 10) +
    Number(state.combo.points >= 40);
  const jumpCount = Math.min(12, availableJumps + comboJumps);
  for (let jump = 0; jump < jumpCount; jump += 1) {
    let target: Debris | undefined;
    let nearest = stats.arcRange + (state.combo.points >= 40 ? 40 : 0);
    const allowedRange = nearest;
    for (const candidate of state.debris) {
      if (
        visited.has(candidate.id) ||
        candidate.hp <= 0 ||
        candidate.collecting ||
        candidate.kind === 'relic'
      )
        continue;
      const d = distance(origin, candidate);
      const charged = stats.conductiveDebris > 0 && (candidate.chargedUntil ?? 0) > 0;
      const currentCharged =
        !!target && stats.conductiveDebris > 0 && (target.chargedUntil ?? 0) > 0;
      if (
        d <= allowedRange &&
        ((charged && !currentCharged) || (charged === currentCharged && d < nearest))
      ) {
        target = candidate;
        nearest = d;
      }
    }
    if (!target) break;
    visited.add(target.id);
    if (state.arcs.length < CONFIG.lightning.maxArcsPerFrame) {
      state.arcs.push({
        fromX: origin.x,
        fromY: origin.y,
        toX: target.x,
        toY: target.y,
        life: CONFIG.lightning.visualSeconds,
      });
    }
    const comboBonus = state.combo.points >= 10 ? 1.1 : 1;
    const amount =
      baseDamage *
      CONFIG.lightning.damageRatio *
      stats.arcPower *
      comboBonus *
      (1 - CONFIG.lightning.falloff * jump) *
      (target.boss ? CONFIG.lightning.bossRatio : 1);
    target.hp -= amount;
    target.hitFlash = 1;
    target.damaged = true;
    if (stats.conductiveDebris > 0) target.chargedUntil = 2;
    if (target.hp <= 0) breakItem(target);
    addCombo(state);
    hitCount += 1;
    origin = target;
  }
  return hitCount;
}

export function fireStorm(
  state: GameState,
  stats: Stats,
  breakItem: (item: Debris) => void,
): number {
  if (state.combo.points < 20 || state.combo.stormCooldown > 0 || !stats.arcJumps) return 0;
  state.combo.stormCooldown = stats.stormCooldown;
  let hits = 0;
  for (const item of state.debris) {
    if (item.hp <= 0 || item.collecting || item.kind === 'relic' || (item.entryDelay ?? 0) > 0)
      continue;
    item.hp -=
      stats.damage *
      CONFIG.lightning.damageRatio *
      stats.arcPower *
      (item.boss ? CONFIG.lightning.bossRatio : 1);
    item.hitFlash = 1;
    item.damaged = true;
    if (state.arcs.length < CONFIG.lightning.maxArcsPerFrame) {
      state.arcs.push({
        fromX: state.ship.x,
        fromY: state.ship.y,
        toX: item.x,
        toY: item.y,
        life: CONFIG.lightning.visualSeconds,
      });
    }
    if (item.hp <= 0) breakItem(item);
    hits += 1;
  }
  return hits;
}

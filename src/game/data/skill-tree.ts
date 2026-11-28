import type { UpgradeId } from '../config';
import type { SaveData } from '../state';

export const prerequisite: Record<UpgradeId, UpgradeId | null> = {
  damage: null,
  cooldown: 'damage',
  area: 'cooldown',
  crit: 'area',
  range: 'damage',
  speed: 'range',
  duration: 'speed',
  magnet: 'damage',
  value: 'magnet',
  roulette: 'value',
};

export function isUnlocked(id: UpgradeId, levels: SaveData['upgrades']) {
  const parent = prerequisite[id];
  // A pilot who owned a node before the tree keeps access to it.
  return levels[id] > 0 || parent === null || levels[parent] > 0;
}

export function isRevealed(id: UpgradeId, levels: SaveData['upgrades']) {
  const parent = prerequisite[id];
  return isUnlocked(id, levels) || (parent !== null && isUnlocked(parent, levels));
}

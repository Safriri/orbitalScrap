import { skills, type UpgradeId } from './skills';
import type { SaveData } from '../state';
export interface Requirements {
  requires: readonly UpgradeId[];
  requiresAny?: readonly UpgradeId[];
  requiresLevels?: Partial<Record<UpgradeId, number>>;
}
export const requirements = Object.fromEntries<Requirements>(
  skills.map((node) => [node.id, node]),
) as Record<UpgradeId, Requirements>;
export function skillState(id: UpgradeId, levels: SaveData['upgrades'], rule = requirements[id]) {
  if (levels[id] > 0) return 'owned';
  const owned = (key: UpgradeId) => levels[key] > 0;
  const levelRequirements = Object.entries(rule.requiresLevels ?? {}) as [UpgradeId, number][];
  if (
    rule.requires.every(owned) &&
    levelRequirements.every(([key, level]) => levels[key] >= level) &&
    (!rule.requiresAny?.length || rule.requiresAny.some(owned))
  )
    return 'available';
  return rule.requires.some(owned) || rule.requiresAny?.some(owned) ? 'revealed' : 'hidden';
}
export const isUnlocked = (id: UpgradeId, levels: SaveData['upgrades']) =>
  ['available', 'owned'].includes(skillState(id, levels));
export const isRevealed = (id: UpgradeId, levels: SaveData['upgrades']) =>
  skillState(id, levels) !== 'hidden';

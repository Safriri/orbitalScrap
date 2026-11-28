import type { skills, UpgradeId } from '../game/data/skills';
export const branches = [
  'hook',
  'impact',
  'ship',
  'salvage',
  'appraisal',
  'hunter',
  'automation',
  'workshop',
] as const;
export function layoutTree(nodes: readonly (typeof skills)[number][]) {
  const positions = new Map<UpgradeId, { x: number; y: number }>();
  const depths = new Map<UpgradeId, number>();
  const depth = (id: UpgradeId): number => {
    if (depths.has(id)) return depths.get(id)!;
    const node = nodes.find((row) => row.id === id)!;
    const value = node.requires.length ? 1 + Math.max(...node.requires.map(depth)) : 0;
    depths.set(id, value);
    return value;
  };
  for (const branch of branches) {
    const group = nodes.filter((node) => node.branch === branch);
    for (const node of group) {
      const d = depth(node.id);
      const peers = group.filter((row) => depth(row.id) === d);
      const angle =
        ((branches.indexOf(branch) + (peers.indexOf(node) + 0.5) / peers.length - 0.5) * Math.PI) /
        4;
      const radius = d === 0 ? 0 : d * 145 + 55;
      positions.set(node.id, { x: radius * Math.cos(angle), y: radius * Math.sin(angle) });
    }
  }
  return positions;
}

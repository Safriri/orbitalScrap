import type { skills, UpgradeId } from '../game/data/skills';

export type TreeBounds = { minX: number; minY: number; maxX: number; maxY: number };
export type TreeViewport = { width: number; height: number };
export type TreeView = { panX: number; panY: number; zoom: number };

export function shouldFitTreeOnRender(state: {
  ready: boolean;
  movedManually: boolean;
  visibleNodeCount: number;
}) {
  return !state.movedManually && (!state.ready || state.visibleNodeCount === 1);
}

export function fitView(
  bounds: TreeBounds,
  viewport: TreeViewport,
  padding = 0.12,
  minZoom = 0.35,
  maxZoom = 1.6,
): TreeView {
  const safePadding = Math.min(0.45, Math.max(0, padding));
  const availableWidth = Math.max(1, viewport.width * (1 - safePadding * 2));
  const availableHeight = Math.max(1, viewport.height * (1 - safePadding * 2));
  const width = Math.max(56, bounds.maxX - bounds.minX + 100);
  const height = Math.max(56, bounds.maxY - bounds.minY + 70);
  const fitZoom = Math.min(availableWidth / width, availableHeight / height);
  const zoom = Math.min(maxZoom, Math.max(minZoom, fitZoom));
  return {
    panX: -((bounds.minX + bounds.maxX) / 2) * zoom || 0,
    panY: -((bounds.minY + bounds.maxY) / 2) * zoom || 0,
    zoom,
  };
}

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
      const radius = d === 0 ? 0 : d * 300 + 400 + peers.indexOf(node) * 45;
      positions.set(node.id, { x: radius * Math.cos(angle), y: radius * Math.sin(angle) });
    }
  }
  return positions;
}

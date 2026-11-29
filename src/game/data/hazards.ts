export type HostileKind = 'hostile_small' | 'hostile_medium' | 'hostile_large' | 'ice_spike';

export interface HazardDefinition {
  kind: HostileKind;
  damage: number;
  speed: readonly [number, number];
  weightByWorld: readonly number[];
  bountyMultiplier: number;
  spikes: number;
  fragmentDrops: readonly [number, number];
}

export const HAZARDS: readonly HazardDefinition[] = [
  {
    kind: 'hostile_small',
    damage: 12,
    speed: [90, 140],
    weightByWorld: [0, 0.04, 0.077, 0.11],
    bountyMultiplier: 2,
    spikes: 7,
    fragmentDrops: [2, 3],
  },
  {
    kind: 'hostile_medium',
    damage: 20,
    speed: [60, 90],
    weightByWorld: [0, 0.03, 0.05, 0.07],
    bountyMultiplier: 2,
    spikes: 9,
    fragmentDrops: [2, 3],
  },
  {
    kind: 'hostile_large',
    damage: 35,
    speed: [35, 55],
    weightByWorld: [0, 0.01, 0.013, 0.02],
    bountyMultiplier: 2,
    spikes: 11,
    fragmentDrops: [2, 3],
  },
  {
    kind: 'ice_spike',
    damage: 8,
    speed: [30, 55],
    weightByWorld: [0, 0, 0, 0],
    bountyMultiplier: 1,
    spikes: 8,
    fragmentDrops: [1, 2],
  },
];

export const isHostileKind = (kind: string): kind is HostileKind =>
  kind === 'hostile_small' ||
  kind === 'hostile_medium' ||
  kind === 'hostile_large' ||
  kind === 'ice_spike';

import { describe, expect, it } from 'vitest';
import { defaultShipBuild, SHIP_PART_IDS, SHIP_STATS, shipPartStats, shipSetBonus } from './ship-parts';
import art from '../../render/ship/ship-parts.json';
import { deriveStats } from './upgrades';
import { defaultSave } from '../state';

describe('ship parts', () => {
  it('preserves the original tier-one ship stats and validates supplied vector art', () => {
    expect(shipPartStats(defaultShipBuild()).maxHull).toBe(0);
    expect(deriveStats(defaultSave()).maxHull).toBe(100);
    expect(art.order).toEqual(['wings', 'engine', 'hull', 'cockpit', 'hook']);
    for (const id of SHIP_PART_IDS) for (const tier of ['t1','t2','t3','t4','t5','t6'] as const) expect(art.parts[id][tier].length).toBeGreaterThan(0);
    expect(Object.keys(art.palettes)).toHaveLength(6);
    expect(Object.keys(art.anchors.engines)).toHaveLength(6);
  });
  it('adds part stats and only rewards matching sets', () => {
    expect(SHIP_STATS.hull[6].maxHull).toBe(200);
    expect(shipSetBonus({ ...defaultShipBuild(), hull: 2, wings: 2, engine: 2 }).credits).toBe(.04);
    expect(shipSetBonus({ hull: 4, wings: 4, engine: 4, cockpit: 4, hook: 4 })).toMatchObject({ credits: .1, auraTier: 4 });
  });
});

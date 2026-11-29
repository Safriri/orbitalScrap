import { describe, expect, it } from 'vitest';
import { fitView, shouldFitTreeOnRender } from './tree-layout';

describe('shouldFitTreeOnRender', () => {
  it('fits the tree on its first render', () => {
    expect(shouldFitTreeOnRender({ ready: false, movedManually: false, visibleNodeCount: 8 })).toBe(
      true,
    );
  });

  it('keeps the current zoom and pan as newly purchased nodes appear', () => {
    expect(shouldFitTreeOnRender({ ready: true, movedManually: false, visibleNodeCount: 12 })).toBe(
      false,
    );
  });

  it('does not override a manually moved view', () => {
    expect(shouldFitTreeOnRender({ ready: true, movedManually: true, visibleNodeCount: 1 })).toBe(
      false,
    );
  });
});

describe('fitView', () => {
  it('centers a single node and enlarges it for a large viewport', () => {
    const view = fitView({ minX: 0, minY: 0, maxX: 0, maxY: 0 }, { width: 1000, height: 700 });
    expect(view.panX).toBe(0);
    expect(view.panY).toBe(0);
    expect(view.zoom).toBe(1.6);
  });

  it('fits multiple nodes with a bounded zoom and centered pan', () => {
    const bounds = { minX: -300, minY: -100, maxX: 500, maxY: 400 };
    const view = fitView(bounds, { width: 1280, height: 720 });
    expect(view.zoom).toBeGreaterThanOrEqual(0.35);
    expect(view.zoom).toBeLessThanOrEqual(1.6);
    expect(view.panX).toBeCloseTo(-100 * view.zoom);
    expect(view.panY).toBeCloseTo(-150 * view.zoom);
  });

  it('respects minimum zoom for a narrow viewport and maximum zoom for a wide one', () => {
    const bounds = { minX: -2000, minY: -300, maxX: 2000, maxY: 300 };
    expect(fitView(bounds, { width: 200, height: 900 }).zoom).toBe(0.35);
    expect(
      fitView({ minX: 0, minY: 0, maxX: 1, maxY: 1 }, { width: 3000, height: 2000 }).zoom,
    ).toBe(1.6);
  });

  it('keeps a zero-sized viewport safe', () => {
    const view = fitView({ minX: 0, minY: 0, maxX: 0, maxY: 0 }, { width: 0, height: 0 });
    expect(view.zoom).toBe(0.35);
    expect(Number.isFinite(view.panX)).toBe(true);
    expect(Number.isFinite(view.panY)).toBe(true);
  });
});

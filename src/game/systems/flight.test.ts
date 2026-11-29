import { describe, it, expect } from 'vitest';
import { followPointer } from './flight';
import { density, spawnField } from './spawn';
import { seededRandom } from '../../core/rng';
import { CONFIG } from '../config';
import { newGameState } from '../state';
import { deriveStats } from '../data/upgrades';
import { distance } from '../../core/math';
import { Simulation } from './simulation';
describe('vuelo y aparición de chatarra', () => {
  it('converge sin oscilar, respetando velocidad y aceleración; Propulsores acorta el viaje', () => {
    function arrive(level: number) {
      const state = newGameState();
      state.save.upgrades.speed = level;
      state.ship.x = 100;
      state.ship.y = 300;
      state.pointer.x = 700;
      state.pointer.y = 300;
      let frame = 0,
        remaining = 600;
      const stats = deriveStats(state.save),
        dt = CONFIG.fixedStep;
      for (; frame < 900 && remaining > 0.01; frame++) {
        const { vx, vy } = state.ship;
        followPointer(state, stats, dt);
        expect(Math.hypot(state.ship.vx, state.ship.vy)).toBeLessThanOrEqual(
          stats.shipSpeed + 1e-8,
        );
        expect(Math.hypot(state.ship.vx - vx, state.ship.vy - vy)).toBeLessThanOrEqual(
          stats.acceleration * dt + 1e-8,
        );
        expect(distance(state.ship, state.pointer)).toBeLessThanOrEqual(remaining);
        remaining = distance(state.ship, state.pointer);
      }
      expect(remaining).toBeLessThan(0.01);
      return frame;
    }
    expect(arrive(5)).toBeLessThan(arrive(0));
  });
  it.each([
    [1000, 700, 13],
    [1920, 1080, 37],
    [3840, 2160, 40],
    [600, 400, 10],
  ])('ajusta la densidad en %i × %i', (w, h, n) => {
    expect(density(w, h)).toBe(n);
    function field() {
      const s = newGameState();
      s.width = w;
      s.height = h;
      s.ship.x = w / 2;
      s.ship.y = h * 0.85;
      spawnField(s, Math.ceil(n * 0.6), seededRandom(17));
      return s;
    }
    const s = field();
    expect(s.debris).toEqual(field().debris);
    expect(s.debris.length).toBe(Math.ceil(n * 0.6));
    for (const a of s.debris) {
      expect(distance(s.ship, a)).toBeGreaterThanOrEqual(140);
      for (const b of s.debris)
        if (a !== b)
          expect(distance(a, b)).toBeGreaterThanOrEqual(
            CONFIG.debris[a.kind].radius + CONFIG.debris[b.kind].radius,
          );
    }
    const sim = new Simulation();
    sim.setRandom(seededRandom(17));
    sim.resize(w, h);
    sim.start(s);
    for (let i = 0; i < 120; i++) sim.tick(s, CONFIG.fixedStep);
    expect(s.debris.length).toBeGreaterThanOrEqual(Math.ceil(n * 0.8));
  });
});

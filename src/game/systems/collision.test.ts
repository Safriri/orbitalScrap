import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config';
import { defaultSave, newGameState, type Debris } from '../state';
import { collideShip, finishBreakdown } from './collision';

function piece(id: number, kind: Debris['kind'], x = 25): Debris {
  const definition = CONFIG.debris[kind];
  return {
    id,
    kind,
    x,
    y: 0,
    vx: 0,
    vy: 0,
    rotation: 0,
    spin: 0,
    hp: definition.hp,
    maxHp: definition.hp,
    value: definition.value,
    hitFlash: 0,
    damaged: false,
    collecting: false,
  };
}

describe('integridad y colisiones', () => {
  it('aplica daño una vez por contacto y vuelve a dañar tras separarse', () => {
    const state = newGameState(defaultSave());
    state.ship.x = 0;
    state.ship.y = 0;
    const chunk = piece(1, 'chunk');
    state.debris = [chunk];
    const contacts = new Set<number>();

    expect(collideShip(state, 1 / 60, contacts)[0]?.damage).toBe(6);
    expect(collideShip(state, 1, contacts)).toHaveLength(0);
    expect(state.ship.hull).toBe(94);
    chunk.x = 100;
    collideShip(state, 1 / 60, contacts);
    chunk.x = 25;
    expect(collideShip(state, 1 / 60, contacts)[0]?.damage).toBe(6);
    expect(state.ship.hull).toBe(88);
  });

  it('aplica resistencia, multiplicador del mundo y los modos reducido/desactivado', () => {
    const state = newGameState(defaultSave());
    state.ship.x = state.ship.y = 0;
    state.save.upgrades.soft_landing = 12;
    state.save.selectedMap = 1;
    state.debris = [piece(1, 'chunk')];
    expect(collideShip(state, 1 / 60, new Set()).at(0)?.damage).toBeCloseTo(3);

    state.save.upgrades.soft_landing = 0;
    state.save.selectedMap = 0;
    state.ship.invulnerable = 0;
    state.save.collisionDamage = 'reduced';
    state.debris = [piece(2, 'chunk')];
    expect(collideShip(state, 1 / 60, new Set()).at(0)?.damage).toBe(3);

    state.save.collisionDamage = 'off';
    state.ship.invulnerable = 0;
    state.debris = [piece(3, 'chunk')];
    expect(collideShip(state, 1 / 60, new Set())).toHaveLength(0);
    expect(state.ship.hull).toBe(94);
  });

  it('no daña con fragmentos recogidos ni durante invulnerabilidad', () => {
    const state = newGameState(defaultSave());
    state.ship.x = state.ship.y = 0;
    const fragment = piece(1, 'fragment');
    fragment.collecting = true;
    state.debris = [fragment];
    expect(collideShip(state, 1 / 60, new Set())).toHaveLength(0);
    fragment.collecting = false;
    state.ship.invulnerable = 0.4;
    expect(collideShip(state, 1 / 60, new Set())).toHaveLength(0);
    expect(state.ship.hull).toBe(100);
  });

  it('retiene el 60 % con un único redondeo y termina el día como avería', () => {
    const state = newGameState(defaultSave());
    state.scrap = 17;
    state.assessedUnits = 19;
    state.save.statistics.damageTaken = 35;
    state.ship.hull = 0;
    state.debris = [piece(1, 'hostile_large')];
    state.debris[0]!.boss = true;
    finishBreakdown(state);
    expect(state.scrap).toBe(10);
    expect(state.assessedUnits).toBe(11);
    expect(state.save.bestRunScrap[0]).toBe(17);
    expect(state.save.rounds).toBe(1);
    expect(state.save.statistics.breakdowns).toBe(1);
    expect(state.save.statistics.damageTaken).toBe(35);
    expect(state.debris).toHaveLength(0);
    expect(state.ship.hull).toBe(state.ship.maxHull);
  });
});

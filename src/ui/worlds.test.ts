import { describe, expect, it } from 'vitest';
import { CONFIG } from '../game/config';
import { maskedWorldName, worldRows } from './worlds';

describe('selector de mundos', () => {
  it('enmascara cada letra y conserva los espacios', () => {
    expect(maskedWorldName('Tierra Desolada')).toBe('?????? ????????');
    expect(maskedWorldName('O\u0301rbita  Azul')).toBe('??????  ????');
  });
  it('muestra todos los destinos y el requisito del siguiente', () => {
    const worlds = worldRows({ unlockedMaps: 1, selectedMap: 0 });
    expect(worlds).toHaveLength(CONFIG.maps.length);
    expect(worlds[0]).toEqual({ name: CONFIG.maps[0].name, requirement: null, active: true });
    expect(worlds[1]).toEqual({
      name: '????? ?? ??????????',
      requirement: 'Derrota al jefe «El Chatarrero»',
      active: false,
    });
  });
  it('revela el destino desbloqueado y distingue el mundo seleccionado', () => {
    const worlds = worldRows({ unlockedMaps: 2, selectedMap: 1 });
    expect(worlds[0]?.active).toBe(false);
    expect(worlds[1]).toEqual({ name: CONFIG.maps[1].name, requirement: null, active: true });
  });
});

import { describe, expect, it } from 'vitest';
import page from '../../index.html?raw';

const sources = import.meta.glob('/src/**/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const idsInPage = new Set([...page.matchAll(/\bid="([^"{}]+)"/g)].map((match) => match[1]));

const idsUsedByCode = (): Map<string, string> => {
  const used = new Map<string, string>();
  const patterns = [
    /\bel(?:<[A-Za-z]+>)?\('([A-Za-z0-9_-]+)'\)/g,
    /getElementById\('([A-Za-z0-9_-]+)'\)/g,
    /querySelector(?:<[A-Za-z]+>)?\('#([A-Za-z0-9_-]+)'\)/g,
  ];
  for (const [file, code] of Object.entries(sources)) {
    if (file.endsWith('.test.ts')) continue;
    for (const pattern of patterns)
      for (const match of code.matchAll(pattern)) used.set(match[1]!, file);
  }
  return used;
};

describe('contrato entre index.html y el código', () => {
  it('todos los ids que busca el código existen en la página', () => {
    const missing = [...idsUsedByCode()].filter(([id]) => !idsInPage.has(id));
    expect(missing.map(([id, file]) => `${id} (${file})`)).toEqual([]);
  });

  it('el estado de la base vive dentro de la cabecera, como espera la rejilla del CSS', () => {
    const start = page.indexOf('class="station-header"');
    const tabs = page.indexOf('class="station-tabs"');
    const header = page.slice(start, tabs);
    for (const id of ['credits-chip', 'station-day', 'sector-control', 'start-button'])
      expect(header).toContain(`id="${id}"`);
  });

  it('la rejilla del panel de la base tiene como mucho cuatro filas visibles a la vez', () => {
    const start = page.indexOf('class="base-panel"');
    const end = page.indexOf('id="settings-screen"');
    const panel = page.slice(start, end);
    const topLevel = [
      'class="station-header"',
      'class="station-tabs"',
      'role="tabpanel"',
      'class="base-footer',
    ];
    for (const marker of topLevel) expect(panel).toContain(marker);
    expect(panel.indexOf('class="station-status"')).toBeGreaterThan(
      panel.indexOf('class="station-header"'),
    );
    expect(panel.indexOf('class="station-status"')).toBeLessThan(
      panel.indexOf('class="station-tabs"'),
    );
  });

  it('la integridad expone progreso accesible y Opciones ofrece todos los ajustes', () => {
    expect(page).toContain('id="integrity-capsule"');
    expect(page).toContain('role="progressbar"');
    expect(page).toContain('id="hull-value"');
    expect(page).toContain('id="hull-fill"');
    expect(page).toContain('id="collision-damage"');
    expect(page).toContain('id="reduce-effects"');
    for (const value of ['normal', 'reduced', 'off']) expect(page).toContain(`value="${value}"`);
  });
});

import { describe, expect, it } from 'vitest';
import { defaultSave, loadSave, SAVE_KEY } from './state';

const memoryStorage = (): Storage => {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
    clear: () => data.clear(),
    key: (index) => [...data.keys()][index] ?? null,
    get length() {
      return data.size;
    },
  };
};

describe('guardado versionado', () => {
  it('usa un progreso limpio si todavía no hay guardado', () => {
    expect(loadSave(memoryStorage())).toEqual(defaultSave());
  });
  it('copia un guardado corrupto antes de volver a empezar', () => {
    const storage = memoryStorage();
    storage.setItem(SAVE_KEY, '{mal JSON');
    expect(loadSave(storage)).toEqual(defaultSave());
    expect(storage.length).toBe(2);
  });
});

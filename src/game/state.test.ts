import { importSave, exportSave, encodeCode, decodeCode, sanitize } from '../save/file-save';
import { SaveSession, startupDecision, slots } from '../save/session';
import { describe, expect, it } from 'vitest';
import { defaultSave } from './state';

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

describe('partida portátil', () => {
  it('conserva saldo, niveles y carga pendiente al exportar o pegar código', () => {
    const save = defaultSave();
    save.coins = 4250;
    save.upgrades.speed = 4;
    save.pending = { units: 10, assessedUnits: 12, rate: 2 };
    save.defeatedBosses = ['graveyard'];
    const file = exportSave(save);
    expect(importSave(file)).toEqual(save);
    expect(decodeCode(encodeCode(file + '🌙 ó'))).toBe(file + '🌙 ó');
  });
  it.each(['game', 'version', 'format', 'checksum'])(
    'rechaza un archivo con %s incorrecto',
    (key) => {
      const file = JSON.parse(exportSave(defaultSave()));
      file[key === 'version' ? 'saveVersion' : key] = 99;
      expect(() => importSave(JSON.stringify(file))).toThrow(key);
    },
  );
  it('sanea y migra v1 sin arrastrar la señal', () => {
    const v1 = {
      version: 1,
      coins: NaN,
      upgrades: { damage: 999 },
      selectedMap: 17,
      unlockedMaps: 1,
      mapProgress: [100],
    };
    const s = sanitize(v1);
    expect(s.upgrades.damage).toBe(30);
    expect(s.coins).toBe(0);
    expect(s.selectedMap).toBe(0);
    expect(s.bestRunScrap).toEqual([0, 0]);
  });
  it('decide el inicio y respalda la ranura antigua una vez', () => {
    expect(startupDecision(false, false, false)).toBe('new');
    expect(startupDecision(true, true, false)).toBe('continue');
    const storage = memoryStorage();
    storage.setItem(slots.legacy, 'datos antiguos');
    const session = new SaveSession(
      storage,
      () => {},
      () => {},
    );
    expect(session.startup).toBe('legacy');
    session.handleLegacy();
    expect(session.startup).toBe('new');
    expect(storage.getItem(slots.backup)).toBe('datos antiguos');
  });
  it('mantiene el aviso si falla la escritura y reutiliza el archivo al cambiar progreso', async () => {
    const session = new SaveSession(
      null,
      () => {},
      () => {},
    );
    const contents: string[] = [];
    const save = defaultSave();
    const handle = {
      createWritable: async () => ({
        write: async (s: string) => {
          contents.push(s);
        },
        close: async () => {},
      }),
    };
    session.mark(save);
    expect(session.dirty).toBe(true);
    await session.write(handle, exportSave(save));
    expect(session.dirty).toBe(false);
    save.coins = 10;
    session.mark(save);
    await session.write(handle, exportSave(save));
    expect(importSave(contents.at(-1)!).coins).toBe(10);
    session.detach();
    session.mark(save);
    await expect(
      session.write(
        {
          createWritable: async () => {
            throw Error('fallo');
          },
        },
        '',
      ),
    ).rejects.toThrow();
    expect(session.dirty).toBe(true);
  });
});

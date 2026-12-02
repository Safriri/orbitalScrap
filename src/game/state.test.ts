import { importSave, exportSave, encodeCode, decodeCode, sanitize } from '../save/file-save';
import { SaveSession, startupDecision, slots } from '../save/session';
import { describe, expect, it } from 'vitest';
import { CONFIG } from './config';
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
  it('conserva cosméticos de logros y equipo al exportar/importar el guardado v7', () => {
    const save = defaultSave();
    save.cosmetics.push('paint_silver', 'skin_comet');
    save.ship.cosmetics.skin = 'skin_comet';
    save.ship.owned.hull.push(2);
    save.ship.equipped.hull = 2;
    const loaded = importSave(exportSave(save));
    expect(loaded.cosmetics).toContain('skin_comet');
    expect(loaded.ship.cosmetics.skin).toBe('skin_comet');
    expect(loaded.ship.owned.hull).toContain(2);
  });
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
    expect(s.bestRunScrap).toEqual(CONFIG.maps.map(() => 0));
    expect(s.version).toBe(7);
    expect(s.collisionDamage).toBe('normal');
    expect(s.reduceEffects).toBe(false);
    expect(s.statistics).toEqual({ damageTaken: 0, breakdowns: 0 });
  });
  it('migra versiones anteriores a v4 sin perder niveles ni colección', () => {
    const v2 = { ...defaultSave(), version: 2 };
    v2.upgrades.damage = 7;
    const imported = sanitize(v2);
    expect(imported.version).toBe(7);
    expect(imported.upgrades.damage).toBe(7);
    expect(imported.collisionDamage).toBe('normal');
    expect(imported.statistics).toEqual({ damageTaken: 0, breakdowns: 0 });
    expect(imported.relicsSeen).toEqual([]);

    const v3 = { ...defaultSave(), version: 3 as const };
    v3.collisionDamage = 'off';
    v3.statistics = { damageTaken: 42.5, breakdowns: 3 };
    expect(sanitize(v3).version).toBe(7);
    const v4 = defaultSave();
    v4.relicsSeen = ['hourglass'];
    expect(importSave(exportSave(v4))).toEqual(v4);
  });
  it('sanea los campos v6 de prestigio, encargos, visitante, robot y flota', () => {
    const raw = defaultSave();
    raw.prestige.cores = -10;
    raw.prestige.spentCores = 99;
    raw.prestige.transactionIds = ['same', 'same', 'x'.repeat(101)];
    raw.commissions.active = [{ id: 'job', clientId: 'client', objective: 'unknown', target: 0, progress: -2, reward: Infinity, trustReward: 20, completed: false }];
    raw.visitor = { id: 'merchant', daysLeft: 90, offers: [{ id: 'bad', price: -4 }] };
    raw.robot.adviceMode = 'bad' as never;
    raw.droneFleet = ['collector', 'invalid'] as never;
    const safe = sanitize(raw);
    expect(safe.prestige.cores).toBe(0);
    expect(safe.prestige.spentCores).toBe(0);
    expect(safe.prestige.transactionIds).toEqual(['same']);
    expect(safe.commissions.active[0]).toMatchObject({ target: 1, progress: 0, reward: 0, trustReward: 5 });
    expect(safe.visitor?.daysLeft).toBe(3);
    expect(safe.robot.adviceMode).toBe('normal');
    expect(safe.droneFleet).toEqual(['collector']);
  });
  it('sanea los campos v6 de prestigio, encargos, visitante, robot y flota', () => {
    const raw = defaultSave();
    raw.prestige.cores = -10;
    raw.prestige.spentCores = 99;
    raw.prestige.transactionIds = ['same', 'same', 'x'.repeat(101)];
    raw.commissions.active = [{ id: 'job', clientId: 'client', objective: 'unknown', target: 0, progress: -2, reward: Infinity, trustReward: 20, completed: false }];
    raw.visitor = { id: 'merchant', daysLeft: 90, offers: [{ id: 'bad', price: -4 }] };
    raw.robot.adviceMode = 'bad' as never;
    raw.droneFleet = ['collector', 'invalid'] as never;
    const safe = sanitize(raw);
    expect(safe.prestige.cores).toBe(0);
    expect(safe.prestige.spentCores).toBe(0);
    expect(safe.prestige.transactionIds).toEqual(['same']);
    expect(safe.commissions.active[0]).toMatchObject({ target: 1, progress: 0, reward: 0, trustReward: 5 });
    expect(safe.visitor?.daysLeft).toBe(3);
    expect(safe.robot.adviceMode).toBe('normal');
    expect(safe.droneFleet).toEqual(['collector']);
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
  it('respalda una ranura anterior antes de reemplazarla con el esquema nuevo', () => {
    const storage = memoryStorage();
    const old = JSON.stringify({
      game: 'orbital-scrap',
      format: 1,
      saveVersion: 2,
      data: { version: 2 },
    });
    storage.setItem(slots.save, old);
    storage.setItem(slots.remember, 'true');
    const session = new SaveSession(
      storage,
      () => {},
      () => {},
    );
    session.mark(defaultSave());
    expect(storage.getItem(slots.migrationBackup)).toBe(old);
    expect(importSave(storage.getItem(slots.save)!).version).toBe(7);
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

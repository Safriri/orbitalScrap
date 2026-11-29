import { CONFIG } from '../game/config';
import { defaultSave, type SaveData } from '../game/state';
import { skills } from '../game/data/skills';
import { RELICS } from '../game/data/relics';

const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const finite = (v: unknown, max = Number.MAX_SAFE_INTEGER, fallback = 0) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : fallback;
const integer = (v: unknown, max?: number) => Math.floor(finite(v, max));
export function sanitize(data: unknown): SaveData {
  if (
    !object(data) ||
    ![1, 2, 3, 4, 5].includes(Number(data.version)) ||
    typeof data.version !== 'number' ||
    !object(data.upgrades)
  )
    throw new Error('save');
  const save = defaultSave();
  for (const node of skills) save.upgrades[node.id] = integer(data.upgrades[node.id], node.max);
  save.unlockedMaps = Math.max(1, integer(data.unlockedMaps, CONFIG.maps.length));
  save.selectedMap = integer(data.selectedMap, save.unlockedMaps - 1);
  save.coins = integer(data.coins);
  save.rounds = integer(data.rounds);
  save.sound = finite(data.sound, 1, save.sound);
  if (data.collisionDamage === 'reduced' || data.collisionDamage === 'off')
    save.collisionDamage = data.collisionDamage;
  for (const key of ['shake', 'muted', 'showRange', 'reduceEffects'] as const)
    if (typeof data[key] === 'boolean') save[key] = data[key];
  save.defeatedBosses = CONFIG.maps
    .filter((map, i) =>
      data.version === 1
        ? i < save.unlockedMaps - 1
        : Array.isArray(data.defeatedBosses) && data.defeatedBosses.includes(map.id),
    )
    .map((map) => map.id);
  if (data.version >= 2) {
    const records = data.bestRunScrap;
    save.bestRunScrap = CONFIG.maps.map((_, i) => finite(Array.isArray(records) ? records[i] : 0));
    if (object(data.pending) && finite(data.pending.units) > 0) {
      const { units, assessedUnits, rate } = data.pending;
      save.pending = {
        units: finite(units),
        assessedUnits: finite(assessedUnits, Number.MAX_SAFE_INTEGER, finite(units)),
        rate:
          typeof rate === 'number' && Number.isFinite(rate) && rate >= 1 && rate <= 10
            ? rate
            : null,
      };
    }
  }
  if (data.version === 3 && object(data.statistics))
    save.statistics = {
      damageTaken: finite(data.statistics.damageTaken),
      breakdowns: integer(data.statistics.breakdowns),
    };
  if (data.version >= 4) {
    save.relicsSeen = Array.isArray(data.relicsSeen)
      ? [
          ...new Set(
            data.relicsSeen.filter(
              (id): id is string =>
                typeof id === 'string' && RELICS.some((relic) => relic.id === id),
            ),
          ),
        ].slice(0, 64)
      : [];
    if (typeof data.pulseKey === 'boolean') save.pulseKey = data.pulseKey;
    if (object(data.statistics))
      save.statistics = {
        damageTaken: finite(data.statistics.damageTaken),
        breakdowns: integer(data.statistics.breakdowns),
      };
  }
  if (data.version >= 5) {
    if (object(data.consumables))
      for (const id of Object.keys(save.consumables))
        save.consumables[id] = integer(data.consumables[id], 9);
    if (Array.isArray(data.equippedConsumables))
      save.equippedConsumables = [
        ...new Set(
          data.equippedConsumables.filter(
            (id): id is string => typeof id === 'string' && Object.hasOwn(save.consumables, id),
          ),
        ),
      ].slice(0, 2);
    if (Array.isArray(data.recentHauls))
      save.recentHauls = data.recentHauls.slice(-5).map((v) => integer(v));
    if (Array.isArray(data.workshopBlueprints))
      save.workshopBlueprints = [
        ...new Set(
          data.workshopBlueprints.filter(
            (id): id is string =>
              typeof id === 'string' && CONFIG.maps.some((map) => map.id === id),
          ),
        ),
      ];
    if (typeof data.iceInertiaReduced === 'boolean')
      save.iceInertiaReduced = data.iceInertiaReduced;
  }
  return save;
}
// FNV-1a detects accidental edits. The file is deliberately portable and player-owned.
export function checksum(value: string) {
  let hash = 2166136261;
  for (const byte of new TextEncoder().encode(value)) hash = Math.imul(hash ^ byte, 16777619);
  return (hash >>> 0).toString(16).padStart(8, '0');
}
export function exportSave(data: SaveData, savedAt = new Date().toISOString()) {
  return JSON.stringify(
    {
      game: 'orbital-scrap',
      format: 1,
      saveVersion: 5,
      savedAt,
      checksum: checksum(JSON.stringify(data)),
      data,
    },
    null,
    2,
  );
}
export function importSave(text: string) {
  const file: unknown = JSON.parse(text);
  if (!object(file)) throw new Error('save');
  if (!('game' in file) && !('format' in file) && file.version === 1) return sanitize(file);
  if (file.game !== 'orbital-scrap') throw new Error('game');
  if (file.format !== 1) throw new Error('format');
  if (
    (file.saveVersion !== 1 &&
      file.saveVersion !== 2 &&
      file.saveVersion !== 3 &&
      file.saveVersion !== 4 &&
      file.saveVersion !== 5) ||
    !object(file.data) ||
    file.data.version !== file.saveVersion
  )
    throw new Error('version');
  if (file.checksum !== checksum(JSON.stringify(file.data))) throw new Error('checksum');
  return sanitize(file.data);
}
export function encodeCode(text: string) {
  return btoa(Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join(''));
}
export function decodeCode(code: string) {
  return new TextDecoder('utf-8', { fatal: true }).decode(
    Uint8Array.from(atob(code.trim()), (c) => c.charCodeAt(0)),
  );
}

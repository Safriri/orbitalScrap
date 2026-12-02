import { CONFIG } from '../game/config';
import { defaultSave, type SaveData } from '../game/state';
import { skills } from '../game/data/skills';
import { RELICS } from '../game/data/relics';
import type { ShipBuild } from '../game/data/ship-parts';
import { COSMETICS } from '../game/data/achievements';

const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const finite = (v: unknown, max = Number.MAX_SAFE_INTEGER, fallback = 0) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : fallback;
const integer = (v: unknown, max?: number) => Math.floor(finite(v, max));
export function sanitize(data: unknown): SaveData {
  if (
    !object(data) ||
    ![1, 2, 3, 4, 5, 6, 7].includes(Number(data.version)) ||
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
  if (data.version >= 6) {
    if (object(data.prestige)) {
      const source = data.prestige;
      save.prestige.cores = integer(source.cores);
      save.prestige.spentCores = Math.min(save.prestige.cores, integer(source.spentCores));
      save.prestige.resets = integer(source.resets);
      save.prestige.creditsThisCycle = finite(source.creditsThisCycle);
      save.prestige.bossesThisCycle = integer(source.bossesThisCycle, CONFIG.maps.length);
      if (object(source.shop))
        for (const id of Object.keys(save.prestige.shop) as (keyof typeof save.prestige.shop)[]) {
          const cap = id === 'extraSeconds' ? 5 : id === 'droneStarts' ? 4 : ['relicChance', 'bossReward'].includes(id) ? 5 : 10;
          save.prestige.shop[id] = integer(source.shop[id], cap);
        }
      if (Array.isArray(source.transactionIds))
        save.prestige.transactionIds = [...new Set(source.transactionIds.filter((id): id is string => typeof id === 'string' && id.length <= 100))].slice(-64);
    }
    if (object(data.commissions)) {
      const source = data.commissions;
      if (Array.isArray(source.active)) save.commissions.active = source.active.slice(0, CONFIG.commissions.slots).flatMap((raw) => {
        if (!object(raw) || typeof raw.id !== 'string' || typeof raw.clientId !== 'string' || typeof raw.objective !== 'string') return [];
        return [{ id: raw.id.slice(0, 100), clientId: raw.clientId.slice(0, 40), objective: raw.objective.slice(0, 40), target: Math.max(1, integer(raw.target, 100000)), progress: integer(raw.progress, 100000), reward: integer(raw.reward, 1_000_000), trustReward: integer(raw.trustReward, 5), completed: raw.completed === true }];
      });
      if (object(source.trust)) for (const [id, value] of Object.entries(source.trust)) if (/^[a-z0-9_-]{1,40}$/.test(id)) save.commissions.trust[id] = integer(value, 5);
      save.commissions.nextRefreshDay = Math.max(1, integer(source.nextRefreshDay, 1_000_000));
    }
    if (object(data.visitor) && typeof data.visitor.id === 'string') save.visitor = {
      id: data.visitor.id.slice(0, 40), daysLeft: Math.min(3, integer(data.visitor.daysLeft, 3)),
      offers: Array.isArray(data.visitor.offers) ? data.visitor.offers.slice(0, 3).flatMap((raw) => object(raw) && typeof raw.id === 'string' ? [{ id: raw.id.slice(0, 60), price: integer(raw.price, 1_000_000) }] : []) : [],
    };
    if (object(data.robot)) {
      save.robot.affinity = integer(data.robot.affinity, 1000);
      save.robot.seen = Array.isArray(data.robot.seen) ? [...new Set(data.robot.seen.filter((v): v is string => typeof v === 'string' && v.length <= 80))].slice(-20) : [];
      if (data.robot.adviceMode === 'few' || data.robot.adviceMode === 'none') save.robot.adviceMode = data.robot.adviceMode;
      save.robot.adviceRuns = integer(data.robot.adviceRuns);
      save.robot.silenced = data.robot.silenced === true;
    }
    if (Array.isArray(data.droneFleet)) save.droneFleet = data.droneFleet.filter((id): id is typeof save.droneFleet[number] => ['collector','gunner','magnet','repair','shield'].includes(String(id))).slice(0, CONFIG.drones.hardCap);
    if (Array.isArray(data.cosmetics)) save.cosmetics = [...new Set(data.cosmetics.filter((id): id is string => typeof id === 'string' && (id === 'ghost_sticker' || COSMETICS.some((cosmetic) => cosmetic.id === id))))].slice(0, 100);
  }
  if (data.version >= 7) {
    if (object(data.statistics)) {
      for (const [key, value] of Object.entries(data.statistics))
        if (/^[a-z0-9_]{1,60}$/.test(key) && typeof value === 'number' && Number.isFinite(value))
          save.statistics[key] = finite(value);
    }
    const stringList = (value: unknown) => Array.isArray(value)
      ? [...new Set(value.filter((entry): entry is string => typeof entry === 'string' && /^[a-z0-9_-]{1,80}$/i.test(entry)))].slice(0, 300)
      : [];
    save.achievements = stringList(data.achievements);
    save.logsRead = stringList(data.logsRead);
    save.logsUnlocked = stringList(data.logsUnlocked);
    if (object(data.ship)) {
      const source = data.ship;
      const partIds = ['hull', 'wings', 'engine', 'cockpit', 'hook'] as const;
      const build = (raw: unknown) => {
        const result: ShipBuild = { hull: 1, wings: 1, engine: 1, cockpit: 1, hook: 1 };
        if (object(raw)) for (const id of partIds) result[id] = Math.max(1, integer(raw[id], 6)) as 1 | 2 | 3 | 4 | 5 | 6;
        return result;
      };
      if (object(source.owned)) for (const id of partIds) {
        const values = source.owned[id];
        if (Array.isArray(values)) save.ship.owned[id] = [...new Set([1, ...values.filter((value): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 6)])].sort((a, b) => a - b);
      }
      save.ship.equipped = build(source.equipped);
      const loadouts = source.loadouts;
      if (Array.isArray(loadouts)) save.ship.loadouts = Array.from({ length: 3 }, (_, i) => build(loadouts[i]));
      save.ship.blueprints = integer(source.blueprints, 100000);
      if (object(source.cosmetics)) for (const id of ['skin', 'paint', 'decal', 'trail', 'cable', 'hookHead'] as const)
        if (typeof source.cosmetics[id] === 'string' && /^[a-z0-9_-]{1,60}$/i.test(source.cosmetics[id])) save.ship.cosmetics[id] = source.cosmetics[id];
    }
    if (object(data.endless)) {
      if (object(data.endless.bestWave)) for (const [id, value] of Object.entries(data.endless.bestWave))
        if (CONFIG.maps.some((map) => map.id === id)) save.endless.bestWave[id] = integer(value, 1_000_000);
      const active = data.endless.active;
      if (object(active) && CONFIG.maps.some((map) => map.id === active.mapId)) save.endless.active = {
        mapId: String(active.mapId), wave: Math.max(1, integer(active.wave, 1_000_000)), hull: finite(active.hull, 100_000), loot: finite(active.loot), seed: integer(active.seed, 0xffffffff),
      };
    }
    if (object(data.settings)) {
      const settings = data.settings;
      if (settings.language === 'en' || settings.language === 'es') save.settings.language = settings.language;
      if (settings.fxPreset === 'reduced' || settings.fxPreset === 'minimal') save.settings.fxPreset = settings.fxPreset;
      if (object(settings.fx)) {
        for (const key of ['trails', 'sparks', 'lightning', 'camera', 'backgrounds', 'flashes'] as const)
          if (typeof settings.fx[key] === 'boolean') save.settings.fx[key] = settings.fx[key];
        save.settings.fx.cameraIntensity = finite(settings.fx.cameraIntensity, 100, 60);
        save.settings.fx.particleDensity = finite(settings.fx.particleDensity, 100, 100);
        if (settings.fx.damageNumbers === 'off' || settings.fx.damageNumbers === 's' || settings.fx.damageNumbers === 'l') save.settings.fx.damageNumbers = settings.fx.damageNumbers;
      }
      save.settings.music = finite(settings.music, 1, .5);
      save.settings.ambience = finite(settings.ambience, 1, .35);
    }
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
      saveVersion: 7,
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
      file.saveVersion !== 5 &&
      file.saveVersion !== 6 && file.saveVersion !== 7) ||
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

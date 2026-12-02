import { CONFIG } from '../config';
import { defaultSave, type SaveData } from '../state';
import { CONSUMABLES } from '../data/consumables';

export const PRESTIGE_SHOP = [
  { id: 'creditStart', cost: 1, max: 10, name: 'Fondo de lanzamiento' },
  { id: 'extraSeconds', cost: 2, max: 5, name: 'Reserva permanente' },
  { id: 'droneStarts', cost: 3, max: 4, name: 'Dron inicial' },
  { id: 'relicChance', cost: 4, max: 5, name: 'Imán de reliquias' },
  { id: 'bossReward', cost: 5, max: 5, name: 'Prima de caza' },
  { id: 'startingScrap', cost: 2, max: 10, name: 'Carga de repuesto' },
  { id: 'hullReserve', cost: 2, max: 10, name: 'Mamparo extra' },
  { id: 'damage', cost: 3, max: 10, name: 'Gancho calibrado' },
  { id: 'magnet', cost: 2, max: 10, name: 'Campo de arranque' },
  { id: 'cooldown', cost: 3, max: 10, name: 'Bobina afinada' },
  { id: 'appraisal', cost: 3, max: 10, name: 'Red de contactos' },
  { id: 'visitorLuck', cost: 4, max: 10, name: 'Baliza hospitalaria' },
] as const;
export type PrestigeShopId = (typeof PRESTIGE_SHOP)[number]['id'];

export function coresEarned(save: SaveData, waitMoreBosses = 0): number {
  if (save.prestige.creditsThisCycle <= 0) return 0;
  const bosses = save.prestige.bossesThisCycle + Math.max(0, Math.floor(waitMoreBosses));
  return Math.floor(
    (save.prestige.creditsThisCycle / CONFIG.prestige.baseDivisor) ** 0.5 *
      (1 + CONFIG.prestige.bossBonus * bosses),
  );
}

export function prestigeMultiplier(save: SaveData): number {
  const cores = save.prestige.cores;
  const linear = Math.min(cores, CONFIG.prestige.softCapCores);
  const diminishing = Math.max(0, cores - CONFIG.prestige.softCapCores) * 0.01;
  return 1 + CONFIG.prestige.bonusPerCore * linear + diminishing;
}

export function buyPrestigeShop(save: SaveData, id: PrestigeShopId): boolean {
  const item = PRESTIGE_SHOP.find((entry) => entry.id === id);
  if (!item || save.prestige.shop[id] >= item.max || save.prestige.cores - save.prestige.spentCores < item.cost)
    return false;
  save.prestige.shop[id] += 1;
  save.prestige.spentCores += item.cost;
  return true;
}

export function recycleStation(save: SaveData, transactionId: string): SaveData | null {
  if (!transactionId || transactionId.length > 100 || save.prestige.transactionIds.includes(transactionId))
    return null;
  if (!save.defeatedBosses.includes(CONFIG.maps[1]!.id) || save.pending) return null;
  const gained = coresEarned(save);
  if (gained < 1) return null;
  const next = structuredClone(save);
  const average = next.recentHauls.length ? next.recentHauls.reduce((sum, n) => sum + n, 0) / next.recentHauls.length : 100;
  const costBase = Math.max(20, Math.ceil(average * 0.2));
  const refund = Object.entries(next.consumables).reduce((sum, [id, count]) => {
    const item = CONSUMABLES.find((entry) => entry.id === id);
    return sum + (item ? Math.max(20, Math.ceil((costBase * item.price) / 100)) * count : 0);
  }, 0);
  next.coins = Math.floor(refund * CONFIG.prestige.refundConsumables) + next.prestige.shop.creditStart * 100;
  next.upgrades = defaultSave().upgrades;
  next.unlockedMaps = 1;
  next.selectedMap = 0;
  next.defeatedBosses = [];
  next.consumables = defaultSave().consumables;
  next.equippedConsumables = [];
  next.commissions.active = [];
  next.commissions.nextRefreshDay = next.rounds + CONFIG.commissions.refreshDays + 1;
  next.prestige.cores += gained;
  next.prestige.resets += 1;
  next.statistics.prestige_1 = next.prestige.resets;
  next.statistics.prestige_3 = next.prestige.resets;
  next.prestige.creditsThisCycle = 0;
  next.prestige.bossesThisCycle = 0;
  next.prestige.transactionIds = [...next.prestige.transactionIds, transactionId].slice(-64);
  next.version = 7;
  return next;
}

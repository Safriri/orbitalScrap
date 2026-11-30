import { seededRandom } from '../../core/rng';
import { CONFIG } from '../config';
import type { SaveData } from '../state';
import { CONSUMABLES } from '../data/consumables';

export const CLIENTS = [
  { id: 'aurora', name: 'Doña Aurora', voice: 'Los paneles viejos aún guardan buenos recuerdos.' },
  { id: 'bolt', name: 'Capitán Bolt', voice: 'Que sea chatarra de la buena. Y rápido.' },
  { id: 'pip', name: 'Pip', voice: '¡Chispa! ¡Apuesto a que encontramos algo increíble!' },
  { id: 'vega', name: 'Dra. Vega', voice: 'Necesito una muestra. Preferiblemente intacta.' },
  { id: 'nebula', name: 'Madame Nébula', voice: '¡Una pieza digna de mi colección!' },
  { id: 'wholesaler', name: 'El Mayorista', voice: 'Hablemos de volumen. El volumen siempre conviene.' },
] as const;
export const COMMISSION_OBJECTIVES = ['collect', 'break', 'boss', 'combo', 'survive', 'world'] as const;
export type CommissionObjective = (typeof COMMISSION_OBJECTIVES)[number];

export function makeCommissions(day: number, save: SaveData) {
  const random = seededRandom(Math.imul(day, 0x45d9f3b) >>> 0);
  const clients = [...CLIENTS];
  for (let index = clients.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [clients[index], clients[swap]] = [clients[swap]!, clients[index]!];
  }
  clients.length = Math.min(clients.length, CONFIG.commissions.slots);
  return clients.map((client, index) => {
    const objective = COMMISSION_OBJECTIVES[Math.floor(random() * COMMISSION_OBJECTIVES.length)]!;
    const target = objective === 'collect' ? 8 + Math.floor(random() * 9) : objective === 'break' ? 12 + Math.floor(random() * 19) : objective === 'combo' ? 8 + Math.floor(random() * 13) : 1;
    const reward = Math.min(5_000, Math.max(20, Math.ceil(Math.max(60, save.recentHauls.at(-1) ?? 60) * CONFIG.commissions.rewardRatio)));
    return { id: `${day}-${client.id}-${index}`, clientId: client.id, objective, target, progress: 0, reward, trustReward: 1, completed: false };
  });
}

export function ensureCommissions(save: SaveData, day: number): void {
  if (save.commissions.active.length === 0 || day >= save.commissions.nextRefreshDay) {
    save.commissions.active = makeCommissions(day, save);
    save.commissions.nextRefreshDay = day + CONFIG.commissions.refreshDays;
  }
}

export function progressCommissions(save: SaveData, objective: CommissionObjective, amount = 1): string[] {
  const completed: string[] = [];
  const completedSlots: number[] = [];
  for (const [index, commission] of save.commissions.active.entries()) {
    if (commission.completed || commission.objective !== objective) continue;
    commission.progress = Math.min(commission.target, commission.progress + amount);
    if (commission.progress >= commission.target) {
      commission.completed = true;
      save.coins += commission.reward;
      save.prestige.creditsThisCycle += commission.reward;
      save.commissions.trust[commission.clientId] = Math.min(5, (save.commissions.trust[commission.clientId] ?? 0) + commission.trustReward);
      completed.push(commission.id);
      completedSlots.push(index);
    }
  }
  for (const [index, slot] of completedSlots.entries()) {
    const replacement = makeCommissions(save.rounds + 1 + index, save)[index]!;
    save.commissions.active[slot] = { ...replacement, id: `${replacement.id}-reemplazo-${save.rounds + 1}-${index}` };
  }
  return completed;
}

export const VISITORS = ['merchant', 'collector', 'mechanic', 'inspector', 'ghost'] as const;
export function advanceVisitor(save: SaveData, completedDay: number): string | null {
  if (save.visitor) {
    save.visitor.daysLeft -= 1;
    if (save.visitor.daysLeft <= 0) save.visitor = null;
  }
  if (save.visitor) return null;
  const random = seededRandom(Math.imul(completedDay, 0x27d4eb2d) >>> 0);
  if (random() >= Math.min(0.75, CONFIG.base.visitorChance + save.prestige.shop.visitorLuck * 0.02)) return null;
  const id = VISITORS[Math.floor(random() * VISITORS.length)]!;
  const average = save.recentHauls.length ? save.recentHauls.reduce((sum, units) => sum + units, 0) / save.recentHauls.length : 100;
  const costBase = Math.max(20, Math.ceil(average * 0.2));
  const offers = id === 'merchant' ? ['extra_fuel','hull_patch','golden_bait'].map((offerId) => {
    const item = CONSUMABLES.find((entry) => entry.id === offerId)!;
    return { id: offerId, price: Math.max(20, Math.ceil(costBase * item.price * 0.8 / 100)) };
  }) : id === 'collector' && save.relicsSeen.length ? [{ id: 'collector_bounty', price: 120 }] : id === 'inspector' ? [{ id: 'inspector_contract', price: 600 }] : id === 'ghost' && !save.cosmetics.includes('ghost_sticker') ? [{ id: 'ghost_sticker', price: 0 }] : [];
  save.visitor = { id, daysLeft: CONFIG.base.visitorStayDays, offers };
  return id;
}

export function baseStage(save: SaveData): number {
  const score = Object.values(save.upgrades).reduce((sum, level) => sum + level, 0) + 10 * save.unlockedMaps + 15 * save.defeatedBosses.length + 40 * save.prestige.resets;
  return CONFIG.base.stageThresholds.reduce((stage, threshold, index) => score >= threshold ? index + 1 : stage, 1);
}

export type RobotReaction = 'purchase' | 'appraisal' | 'boss' | 'visitor' | 'prestige' | 'commission';
const REACTIONS: Record<RobotReaction, string[]> = {
  purchase: ['¡Mejora instalada! He apretado los tornillos dos veces.', 'Eso debería durar más que mi última antena.'],
  appraisal: ['¡Créditos! Ya puedo dejar de contar tornillos.', 'El mercado ha hablado. Yo también, pero nadie me escucha.'],
  boss: ['¡Jefe fuera! He mantenido la calma casi todo el rato.', 'Victoria confirmada. Mi pantalla está sonriendo.'],
  visitor: ['¡Tenemos visita! He ordenado mis cables.', 'Un visitante. ¿Crees que trae piezas para mí?'],
  prestige: ['La estación renace. Esta vez guardaré las instrucciones.', 'Nuevo ciclo, mismos tornillos. ¡Vamos!'],
  commission: ['¡Encargo entregado! He estampado el recibo con mucha solemnidad.', 'El cliente está contento. Yo también, aunque no tengo cara de eso.'],
};
export function robotLine(save: SaveData, trigger: RobotReaction): string | null {
  if (save.robot.silenced) return null;
  const pool = REACTIONS[trigger].filter((line) => !save.robot.seen.includes(line));
  if (!pool.length) save.robot.seen = [];
  const chosen = (pool.length ? pool : REACTIONS[trigger])[save.robot.affinity % (pool.length || REACTIONS[trigger].length)]!;
  save.robot.seen = [...save.robot.seen, chosen].slice(-20);
  save.robot.affinity = Math.min(1000, save.robot.affinity + 1);
  return chosen;
}

export function robotAdvice(save: SaveData): string | null {
  if (save.robot.adviceMode === 'none') return null;
  if (save.robot.adviceRuns > 0 && save.rounds + 1 - save.robot.adviceRuns < (save.robot.adviceMode === 'few' ? 6 : 3)) return null;
  save.robot.adviceRuns = save.rounds + 1;
  if (!save.upgrades.crit) return 'Con un poco de crítico, tus rayos harían estragos.';
  if (save.coins > 200 && save.upgrades.damage < 3) return 'Tienes créditos acumulados. ¿Compramos algo?';
  return null;
}

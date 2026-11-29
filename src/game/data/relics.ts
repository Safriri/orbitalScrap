export type RelicRarity = 'common' | 'rare' | 'epic';
export type RelicStat =
  | 'magnetRadius'
  | 'roundSeconds'
  | 'maxHull'
  | 'creditsMultiplier'
  | 'criticalChance'
  | 'cooldown'
  | 'pulseCooldown'
  | 'arcJumps'
  | 'damage'
  | 'pickupSpeed'
  | 'collisionResist'
  | 'arcPower'
  | 'stormCooldown'
  | 'bossThresholdMultiplier'
  | 'appraisalBonus';
export interface RelicDef {
  id: string;
  name: string;
  rarity: RelicRarity;
  description: string;
  effects: { stat: RelicStat; kind: 'add' | 'mult'; value: number }[];
  excludes?: string[];
  hooks?: ('onBreak' | 'onPickup' | 'onHit' | 'timer')[];
}
export const RELICS: readonly RelicDef[] = [
  {
    id: 'pocket_magnet',
    name: 'Imán de bolsillo',
    rarity: 'common',
    description: '+40 px de radio magnético',
    effects: [{ stat: 'magnetRadius', kind: 'add', value: 40 }],
  },
  {
    id: 'hourglass',
    name: 'Reloj de arena',
    rarity: 'common',
    description: '+4 s de expedición',
    effects: [{ stat: 'roundSeconds', kind: 'add', value: 4 }],
  },
  {
    id: 'extra_rivet',
    name: 'Remache extra',
    rarity: 'common',
    description: '+25 de integridad máxima',
    effects: [{ stat: 'maxHull', kind: 'add', value: 25 }],
  },
  {
    id: 'appraiser_gloves',
    name: 'Guantes de tasador',
    rarity: 'common',
    description: '+8 % de créditos de expedición',
    effects: [{ stat: 'appraisalBonus', kind: 'add', value: 0.08 }],
  },
  {
    id: 'scratched_lens',
    name: 'Lente rayada',
    rarity: 'common',
    description: '+4 puntos de probabilidad crítica',
    effects: [{ stat: 'criticalChance', kind: 'add', value: 0.04 }],
  },
  {
    id: 'light_reel',
    name: 'Carrete ligero',
    rarity: 'common',
    description: '−8 % de recarga del gancho',
    effects: [{ stat: 'cooldown', kind: 'mult', value: 0.92 }],
  },
  {
    id: 'used_battery',
    name: 'Pila usada',
    rarity: 'common',
    description: '−10 % de recarga del pulso',
    effects: [{ stat: 'pulseCooldown', kind: 'mult', value: 0.9 }],
  },
  {
    id: 'patch_bag',
    name: 'Bolsa de remiendos',
    rarity: 'common',
    description: 'Restaura casco con el tiempo',
    effects: [],
    hooks: ['timer'],
  },
  {
    id: 'lightning_rod',
    name: 'Pararrayos',
    rarity: 'rare',
    description: '+1 salto de rayo',
    effects: [{ stat: 'arcJumps', kind: 'add', value: 1 }],
  },
  {
    id: 'golden_cable',
    name: 'Cable dorado',
    rarity: 'rare',
    description: '+20 % de daño del gancho',
    effects: [{ stat: 'damage', kind: 'mult', value: 1.2 }],
  },
  {
    id: 'scrapper_compass',
    name: 'Brújula del chatarrero',
    rarity: 'rare',
    description: 'Revela los objetos especiales',
    effects: [],
  },
  {
    id: 'ice_shield',
    name: 'Escudo de hielo',
    rarity: 'rare',
    description: 'Bloquea el primer choque cada 12 s',
    effects: [],
    hooks: ['onHit', 'timer'],
  },
  {
    id: 'frost_pulse',
    name: 'Pulso gélido',
    rarity: 'rare',
    description: 'El pulso ralentiza restos cercanos durante 2 s.',
    effects: [],
    hooks: ['onHit'],
  },
  {
    id: 'spider_web',
    name: 'Red de araña',
    rarity: 'rare',
    description: '+60 px al alcance de atracción',
    effects: [{ stat: 'magnetRadius', kind: 'add', value: 60 }],
  },
  {
    id: 'double_or_nothing',
    name: 'Doble o nada',
    rarity: 'rare',
    description: 'Fragmentos ×2; trozos ×0,75',
    effects: [],
    excludes: ['compactor'],
  },
  {
    id: 'embers',
    name: 'Brasas',
    rarity: 'rare',
    description: 'Las roturas dejan fuego dañino',
    effects: [],
    hooks: ['onBreak'],
  },
  {
    id: 'metronome',
    name: 'Metrónomo',
    rarity: 'rare',
    description: 'La racha decae más despacio',
    effects: [],
  },
  {
    id: 'storm_heart',
    name: 'Corazón de la tormenta',
    rarity: 'epic',
    description: 'Tormenta de rayos cada 3 s',
    effects: [{ stat: 'stormCooldown', kind: 'mult', value: 0.5 }],
  },
  {
    id: 'double_pulse',
    name: 'Pulso doble',
    rarity: 'epic',
    description: 'El pulso se libera dos veces',
    effects: [],
  },
  {
    id: 'golden_tide',
    name: 'Marea de oro',
    rarity: 'epic',
    description: '+30 % doradas y +20 puntos de probabilidad de reliquia',
    effects: [],
  },
  {
    id: 'comet_helmet',
    name: 'Casco de cometa',
    rarity: 'epic',
    description: '+40 de integridad y protección al salir',
    effects: [{ stat: 'maxHull', kind: 'add', value: 40 }],
    hooks: ['timer'],
  },
  {
    id: 'fission',
    name: 'Fisión',
    rarity: 'epic',
    description: 'Las roturas de bloques sueltan otra pieza',
    effects: [],
    hooks: ['onBreak'],
  },
  {
    id: 'second_chance',
    name: 'Segunda oportunidad',
    rarity: 'epic',
    description: 'Una vez evita una avería con 30 % de vida',
    effects: [],
    hooks: ['onHit'],
  },
  {
    id: 'eclipse_probe',
    name: 'Sonda de eclipse',
    rarity: 'epic',
    description: 'El jefe aparece con umbral reducido',
    effects: [{ stat: 'bossThresholdMultiplier', kind: 'mult', value: 0.65 }],
  },
  {
    id: 'alchemy',
    name: 'Alquimia',
    rarity: 'epic',
    description: 'Cada 20 piezas recogidas genera una dorada',
    effects: [],
    hooks: ['onPickup'],
  },
];

export const relicById = (id: string) => RELICS.find((relic) => relic.id === id);

export function chooseRelic(
  owned: readonly string[],
  random: () => number,
  exclusions: readonly string[] = [],
): RelicDef | undefined {
  const available = RELICS.filter(
    (relic) =>
      !owned.includes(relic.id) &&
      !exclusions.includes(relic.id) &&
      !(relic.excludes ?? []).some((id) => owned.includes(id)),
  );
  const weights = CONFIG.relics.rarityWeights;
  const total = available.reduce((sum, relic) => sum + weights[relic.rarity], 0);
  if (!total) return undefined;
  let roll = random() * total;
  return available.find((relic) => (roll -= weights[relic.rarity]) < 0) ?? available.at(-1);
}
import { CONFIG } from '../config';

export const CONSUMABLES = [
  {
    id: 'golden_bait',
    name: 'Cebo dorado',
    effect: 'Triplica la probabilidad de chatarra dorada.',
    price: 100,
  },
  {
    id: 'scavenger_bait',
    name: 'Cebo de chatarrero',
    effect: '+50 % de trozos y satélites.',
    price: 60,
  },
  {
    id: 'explosive_bait',
    name: 'Cebo explosivo',
    effect: 'Triplica la aparición de piezas explosivas.',
    price: 70,
  },
  {
    id: 'eclipse_bait',
    name: 'Cebo de eclipse',
    effect: 'Reduce un 25 % la señal del jefe.',
    price: 120,
  },
  {
    id: 'magnetic_bait',
    name: 'Cebo magnético',
    effect: 'Atrae piezas desde 80 px más lejos.',
    price: 80,
  },
  { id: 'extra_fuel', name: 'Combustible extra', effect: '+3 segundos de expedición.', price: 50 },
  {
    id: 'calibrated_lenses',
    name: 'Lentes calibradas',
    effect: '+8 puntos de probabilidad crítica.',
    price: 90,
  },
  { id: 'hull_patch', name: 'Parche de casco', effect: '+30 de integridad máxima.', price: 60 },
  {
    id: 'condenser',
    name: 'Condensador',
    effect: 'Reduce un 25 % el enfriamiento del pulso.',
    price: 70,
  },
  {
    id: 'hot_coil',
    name: 'Bobina caliente',
    effect: 'Reduce un 15 % el enfriamiento del gancho durante 30 s.',
    price: 110,
  },
  {
    id: 'overload',
    name: 'Sobrecarga eléctrica',
    effect: '+2 saltos de rayo durante 45 s.',
    price: 130,
  },
] as const;
export type ConsumableId = (typeof CONSUMABLES)[number]['id'];
export const consumableById = (id: string) => CONSUMABLES.find((item) => item.id === id);

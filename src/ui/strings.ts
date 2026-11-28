import { big } from '../core/bignum';

export const stationText = {
  unknownSkill: 'Habilidad desconocida',
  selectWorld: 'Seleccionar',
  activeWorld: 'En uso',
  defeatBoss: (boss: string) => `Derrota al jefe «${boss}»`,
  previousBoss: 'Derrota al jefe del mundo anterior',
};

export function formatCredits(amount: number) {
  return `${big.format(amount)} ${amount === 1 ? 'crédito orbital' : 'créditos orbitales'}`;
}

const phases = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];
const phaseNames = [
  'Luna nueva',
  'Luna creciente',
  'Cuarto creciente',
  'Gibosa creciente',
  'Luna llena',
  'Gibosa menguante',
  'Cuarto menguante',
  'Luna menguante',
];
const markets: Record<number, string> = {
  1: 'Mercado saturado',
  1.5: 'Día tranquilo',
  2: 'Buena demanda',
  3: 'Escasez',
  5: 'Subasta',
  10: 'Fiebre del oro lunar',
};
const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });

export const appraisalText = {
  tab: 'Tasación',
  title: 'Tasación de la basura orbital de hoy',
  appraise: 'Tasar la carga',
  recorded: 'Tasación registrada',
  busy: 'Tasando…',
  skip: 'Saltar animación',
  pending: 'Tasa la carga antes de salir.',
  intro: 'El tasador te dice a cuánto cotiza hoy la basura orbital.',
  awaiting: 'Cotización pendiente',
  day: (day: number, eclipse = false) => `Día lunar ${day}${eclipse ? ' · Eclipse' : ''}`,
  sunset: (day: number) => `Atardece en el día lunar ${day}`,
  phase: (day: number) =>
    `${phases[(day - 1) % phases.length]} ${phaseNames[(day - 1) % phases.length]}`,
  market: (rate: number) => markets[rate],
  rate: (rate: number) => `×${number.format(rate)}`,
  estimate: (value: number) => `Valor antes de la cotización · ${number.format(value)} ◈`,
  receipt: (units: number, rate: number, credits: number) =>
    `Cotización del día ×${number.format(rate)} · ${big.format(units)} de chatarra = +${formatCredits(credits)}`,
};

export const pageText = {
  description: 'Recoge chatarra entre las estrellas, mejora tu nave y conquista nuevos sectores.',
  pilotArea: 'Zona de juego. Mueve el ratón para pilotar la nave.',
  home: 'Orbital Scrap, inicio',
  sector: 'SECTOR ACTUAL',
  credits: 'CRÉDITOS ORBITALES',
  toggleSound: 'Activar o desactivar sonido',
  sound: 'Sonido',
  options: 'Opciones',
  signal: 'SEÑAL DEL SECTOR',
  collected: 'CHATARRA RECOGIDA',
  hostile: '⚠ SEÑAL HOSTIL',
  mouse: 'RATÓN',
  pilot: 'Desliza para pilotar · el gancho trabaja solo',
  safeOrbit: 'ÓRBITA<br />SEGURA',
  menu: 'Menú principal',
  play: 'Jugar',
  exit: 'Salir',
  station: 'Base de salvamento',
  launch: 'Preparar expedición',
  balance: 'Créditos orbitales',
  tabs: 'Secciones de la base',
  tree: 'Árbol de habilidades',
  worlds: 'Mundos',
  selectWorld: 'Seleccionar mundo',
  cargo: 'BOTÍN DE LA EXPEDICIÓN',
  units: 'unidades de chatarra',
  exportSave: '↗ Exportar partida',
  importSave: '↙ Importar',
  reset: 'Reiniciar progreso',
  close: 'Cerrar',
  configuration: 'CONFIGURACIÓN',
  preferences: 'A tu manera',
  volume: 'Volumen del juego',
  shake: 'Temblor de pantalla',
  audioHint: 'El audio se activa después de tu primer movimiento.',
};

export const gameText = {
  launch: pageText.launch,
  eclipse: 'Preparar eclipse',
  bossSignal: (name: string) => `Señal de eclipse fijada · ${name}`,
  readyForEclipse: 'Se acerca un eclipse. Prepara la nave para el jefe del sector.',
  missingCredits: 'Aún faltan créditos orbitales para esa mejora.',
  cannotBuyMore: 'No hay créditos orbitales suficientes para comprar otra mejora.',
  purchased: (count: number) => `Mejora comprada ${count} ${count === 1 ? 'vez' : 'veces'}.`,
  closeTab: 'Puedes cerrar esta pestaña con Ctrl+W o ⌘W.',
  muted: 'Sonido desactivado.',
  unmuted: 'Sonido activado.',
  confirmReset: '¿Reiniciar créditos orbitales, mejoras y sectores desbloqueados?',
  reset: 'Progreso reiniciado.',
  exported: 'Guardado exportado.',
  imported: 'Partida importada.',
  invalidSave: 'El archivo no tiene un guardado válido de Orbital Scrap.',
};

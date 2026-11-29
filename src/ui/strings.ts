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
  1.2: 'Mercado estable',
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
  internalError: 'Ha ocurrido un error interno. Guarda tu partida y recarga la página.',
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
  resume: 'Continuar',
  copyCode: 'Copiar código de partida',
  pasteCode: 'Pegar código',
  undoLoad: 'Deshacer importación',
  remember: 'Recordar mi partida en este navegador',
  rangeRing: 'Mostrar alcance del gancho',
  legacy: 'Encontramos una partida guardada en este navegador',
  legacyExport: 'Exportarla a archivo',
  legacyLoad: 'Cargarla',
  discard: 'Descartarla',
  dirty: 'Sin guardar',

  description: 'Recoge chatarra entre las estrellas, mejora tu nave y conquista nuevos sectores.',
  pilotArea: 'Zona de juego. Mueve el ratón para pilotar la nave.',
  home: 'Orbital Scrap, inicio',
  sector: 'SECTOR ACTUAL',
  credits: 'CRÉDITOS ORBITALES',
  toggleSound: 'Activar o desactivar sonido',
  sound: 'Sonido',
  options: 'Opciones',
  signal: 'JEFE',
  collected: 'CHATARRA RECOGIDA',
  hostile: '⚠ SEÑAL HOSTIL',
  mouse: 'RATÓN',
  pilot: 'Desliza para pilotar · el gancho trabaja solo',
  safeOrbit: 'ÓRBITA<br />SEGURA',
  menu: 'Menú principal',
  play: 'Nueva partida',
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
  exportSave: 'Guardar partida',
  importSave: 'Cargar partida…',
  reset: 'Reiniciar progreso',
  close: 'Cerrar',
  configuration: 'CONFIGURACIÓN',
  preferences: 'A tu manera',
  volume: 'Volumen del juego',
  shake: 'Temblor de pantalla',
  collisionDamage: 'Daño por choque',
  collisionNormal: 'Normal',
  collisionReduced: 'Reducido (−50 %)',
  collisionOff: 'Desactivado',
  reduceEffects: 'Reducir movimiento y efectos',
  audioHint: 'El audio se activa después de tu primer movimiento.',
  integrity: 'INTEGRIDAD',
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

export const treeText = {
  center: 'Centrar',
  zoomIn: 'Ampliar',
  zoomOut: 'Reducir',
  max: 'Nivel máximo',
  branches: [
    '↗ Gancho',
    '◎ Impacto',
    '➤ Nave',
    '⌖ Recolección',
    '◈ Tasación',
    '☾ Cazador',
    '⚙ Automatización',
    '◇ Taller',
  ],
  level: (level: number, max: number) => 'Nivel ' + level + ' / ' + max,
  next: (level: number) => 'Nivel ' + level + ' → ' + (level + 1),
  buy: (cost: string) => 'Comprar · ' + cost + ' ◈',
  buyMax: (count: number, cost: string) =>
    count > 0 ? 'Comprar máx. · ' + count + ' niv. · ' + cost + ' ◈' : 'Comprar máx. · —',
  firstHint: (name: string) => 'Compra ' + name + ' para revelar más mejoras →',
};

export const fileText = {
  invalid: 'Archivo o código de partida inválido.',
  writeError: 'No se pudo guardar. Puedes exportar el progreso a un archivo.',
  saved: 'Partida guardada.',
  copied: 'Código copiado.',
  copy: pageText.copyCode,
  paste: pageText.pasteCode,
  json: 'Partida de Orbital Scrap',
  newConfirm: '¿Empezar una partida nueva?',
  preview: (day: number, credits: number) =>
    'Día lunar ' +
    day +
    ' · ' +
    credits.toLocaleString('es-ES') +
    ' créditos. ¿Cargar esta partida?',
  errors: {
    game: 'Este archivo pertenece a otro juego.',
    format: 'Formato de archivo desconocido.',
    version: 'Versión de partida incompatible.',
    checksum: 'La comprobación de integridad ha fallado.',
    storage: 'El navegador ha bloqueado el almacenamiento.',
  } as Record<string, string>,
};
export const flightText = {
  threshold: (n: number) => 'Umbral del jefe por expedición · ' + n,
  arrival: (name: string) => 'Eclipse · Llega ' + name,
  retreat: 'El jefe se retira.',
  integrity: 'Integridad de la nave',
  hostileIncoming: 'Asteroide entrante · esquiva la marca del borde.',
  breakdown: (day: number, units: number, retainedPercent: number) =>
    `Avería en el día lunar ${day}. La nave vuelve remolcada; conservas el ${retainedPercent} % de la carga (${big.format(units)} unidades).`,
  damageTaken: 'Daño por choque recibido',
  breakdowns: 'Averías',
};

export const statNames: Record<string, string> = {
  damage: 'Daño',
  cooldown: 'Recarga (s)',
  impactRadius: 'Radio de impacto',
  splashRatio: 'Proporción de área',
  range: 'Alcance (px)',
  criticalChance: 'Probabilidad crítica',
  criticalMultiplier: 'Factor crítico',
  shipSpeed: 'Velocidad (px/s)',
  magnetRadius: 'Radio del imán',
  roundSeconds: 'Duración (s)',
  scrapValue: 'Valor de venta',
  followGain: 'Respuesta al giro',
  acceleration: 'Aceleración',
  hookTravelTime: 'Tiempo de viaje',
  tension: 'Bonificación por tensión',
  finisher: 'Bonificación de remate',
  overdrive: 'Bonificación del golpe cargado',
  corrosion: 'Corrosión por segundo',
  echo: 'Probabilidad de eco',
  shockwave: 'Daño de la onda',
  trailDps: 'Daño de estela',
  pickupSpeed: 'Atracción (px/s)',
  fragmentValue: 'Valor por fragmento',
  netRange: 'Alcance de la red',
  extraFragment: 'Probabilidad de pieza extra',
  pulseInterval: 'Intervalo de pulso (s)',
  lateValue: 'Bonificación al atardecer',
  recycleChance: 'Probabilidad de reciclaje',
  creditsMultiplier: 'Factor de créditos',
  discount: 'Factor de coste',
  appraisalFloor: 'Cotización mínima',
  bossThresholdMultiplier: 'Factor del umbral',
  bossBonusSeconds: 'Segundos extra',
  bossDamage: 'Factor de daño al jefe',
  bossCredits: 'Factor de recompensa',
  appraisalLuck: 'Nivel de tasador',
};

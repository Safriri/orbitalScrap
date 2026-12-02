/**
 * Prueba de humo del juego construido (dist/): arranca la página en jsdom, juega dos
 * expediciones y comprueba que no hay errores, que el árbol se dibuja y que el bucle no muere.
 *
 * Uso: npm run build && node scripts/smoke.mjs
 * Requiere la dependencia de desarrollo `jsdom`.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';

const release = fileURLToPath(new URL('../release/', import.meta.url));
const errors = [];
const failures = [];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const check = (condition, message) => {
  if (!condition) failures.push(message);
  console.log(`${condition ? 'OK  ' : 'FALLO'} ${message}`);
};

let html = readFileSync(release + 'index.html', 'utf8');
const module = html.match(/<script type="module">([\s\S]*?)<\/script>/);
if (!module) throw new Error('El release debe conservar un script module diferido.');
if (!/<div class="build-tag" id="app-version"><\/div>/.test(html))
  throw new Error('El release debe incluir el nodo de versión #app-version.');
check(
  /#base-screen\{[^}]*justify-items:center/.test(html),
  'el panel de la base conserva el centrado horizontal en fullscreen',
);
check(
  /\.graph-view\{[^}]*user-select:none/.test(html),
  'el lienzo del árbol evita seleccionar texto al arrastrarlo',
);
const bundle = module[1];
html = html.replace(module[0], '').replace(/<style>[\s\S]*?<\/style>/, '');
html = html.replace(
  '</body>',
  () => `<script>${bundle.replace(/<\/script/g, '<\\/script')}</script></body>`,
);

const virtualConsole = new VirtualConsole();
virtualConsole.on('jsdomError', (error) => errors.push(error.detail?.stack ?? error.message));
virtualConsole.on('error', (...args) => errors.push(args.join(' ')));

const contextStub = (canvas) =>
  new Proxy(
    {},
    {
      get: (target, key) => {
        if (key === 'canvas') return canvas;
        if (key === 'measureText') return () => ({ width: 10 });
        if (key === 'getTransform') return () => ({ a: 1 });
        if (key === 'createRadialGradient' || key === 'createLinearGradient')
          return () => ({ addColorStop() {} });
        return key in target ? target[key] : () => {};
      },
      set: (target, key, value) => ((target[key] = value), true),
    },
  );
const audioNode = () => ({
  connect() {},
  start() {},
  stop() {},
  disconnect() {},
  gain: {
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  },
  frequency: {
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  },
  Q: { value: 0 },
});

const dom = new JSDOM(html, {
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  url: 'http://localhost:5173/',
  virtualConsole,
  beforeParse(window) {
    window.HTMLCanvasElement.prototype.getContext = function () {
      return (this.__context ??= contextStub(this));
    };
    window.Path2D = class {
      constructor(path = '') { this.path = path; }
    };
    window.AudioContext = class {
      currentTime = 0;
      destination = {};
      state = 'running';
      createOscillator = audioNode;
      createGain = audioNode;
      createBiquadFilter = audioNode;
      createBufferSource = audioNode;
      createBuffer = () => ({ getChannelData: () => new Float32Array(10) });
      resume = () => Promise.resolve();
    };
    window.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
    Object.defineProperty(window.crypto, 'getRandomValues', {
      value: (array) => {
        array[0] = 23;
        return array;
      },
    });
    window.ResizeObserver = class {
      observe() {}
      disconnect() {}
    };
    window.addEventListener('error', (event) =>
      errors.push(`${event.message} ${event.error?.stack ?? ''}`),
    );
  },
});

const { document } = dom.window;
const byId = (id) => document.getElementById(id);
const baseVisible = () => !byId('base-screen').classList.contains('hidden');
const timer = () => Number.parseFloat(byId('timer').textContent ?? '15');
const until = async (predicate, ms) => {
  for (let waited = 0; waited < ms; waited += 200) {
    if (predicate()) return true;
    await sleep(200);
  }
  return predicate();
};

await sleep(400);
byId('menu-play').click();
await sleep(400);
check(baseVisible(), 'la base se muestra tras "Nueva partida"');
check(byId('upgrade-grid').children.length > 0, 'el árbol de habilidades se dibuja');
const featureTabs = ['prestige', 'commissions', 'visitor', 'fleet', 'robot', 'almanac', 'achievements', 'archive', 'endless', 'workshop'];
check(featureTabs.every((id) => byId(`${id}-tab`) && byId(`${id}-panel`)), 'las nuevas pestañas de progresión, Archivo e infinito están montadas');
byId('achievements-tab').click();
check(byId('achievements-panel').querySelectorAll('.feature-card').length === 40, 'el catálogo muestra los 40 logros');
byId('workshop-tab').click();
check(byId('workshop-panel').querySelectorAll('.workshop-tier').length === 25, 'el Taller presenta cinco piezas con cinco tiers comprables');
byId('endless-tab').click();
check(byId('endless-panel').textContent.includes('Desbloquea'), 'el modo infinito queda bloqueado hasta vencer al jefe del mundo 2');
check(['language-option','fx-preset','music-range','ambience-range','damage-numbers'].every((id) => byId(id)), 'Opciones expone idioma, música, ambiente y control de efectos');
byId('commissions-tab').click();
check(!byId('commissions-panel').hidden && byId('commissions-panel').querySelectorAll('.feature-card').length === 3, 'el tablón muestra tres encargos activos');
byId('almanac-tab').click();
check(!byId('almanac-panel').hidden && byId('almanac-panel').querySelectorAll('.feature-card').length === 3, 'el almanaque muestra tres días lunares');
byId('fleet-tab').click();
check(byId('fleet-panel').querySelectorAll('.feature-card').length === 5, 'la flota lista las cinco clases de dron');
byId('tree-tab').click();

byId('start-button').click();
await sleep(300);
check(!byId('prep-screen').hidden, 'la preparación ofrece el inventario antes de despegar');
check(
  byId('consumable-list').children.length === 11,
  'el catálogo de campaña incluye once consumibles',
);
byId('prep-launch').click();
await sleep(300);
let pilotStep = 0;
const pilot = setInterval(() => {
  const angle = (pilotStep++ / 120) * Math.PI * 2;
  const x = 640 + Math.sin(angle) * 220;
  const y = 500 - Math.cos(angle) * 120;
  dom.window.dispatchEvent(new dom.window.MouseEvent('pointermove', { clientX: x, clientY: y }));
}, 100);
await sleep(1200);
check(timer() < 15, `la primera expedición avanza (reloj ${timer()} s)`);

check(await until(baseVisible, 22000), 'la expedición termina y se vuelve a la base');
clearInterval(pilot);
check(byId('upgrade-grid').children.length > 0, 'el árbol sigue dibujado tras la expedición');

const appraise = byId('appraise-button');
if (!appraise.disabled) {
  appraise.click();
  check(
    await until(() => appraise.textContent === 'Tasación registrada', 8000),
    'la tasación termina y el botón muestra "Tasación registrada"',
  );
} else check(false, 'la primera expedición recoge carga para tasar');

byId('start-button').click();
await sleep(200);
byId('prep-launch').click();
await sleep(1500);
check(
  timer() < 15,
  `la segunda expedición avanza (reloj ${timer()} s): el bucle de render sigue vivo`,
);
check(
  errors.length === 0,
  `sin errores en la consola (${[...new Set(errors)].join(' | ') || 'ninguno'})`,
);

dom.window.close();
if (failures.length) {
  console.error(`\n${failures.length} comprobación(es) fallida(s).`);
  process.exit(1);
}
console.log('\nPrueba de humo superada.');
process.exit(0);

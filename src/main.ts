import { drawCover } from './render/menu-art';
import { drawTree } from './ui/tree';
import { isUnlocked } from './game/data/skill-tree';
import './style.css';
import './ui/station.css';
import { CONFIG, type UpgradeId } from './game/config';
import { big } from './core/bignum';
import { clamp, randomBetween } from './core/math';
import { PALETTE } from './render/palette';
import { deriveStats, maxAffordableLevels, buyMaxCost, upgradeCost } from './game/data/upgrades';
import { defaultSave, newGameState, persistSave, type Debris, loadSave } from './game/state';
import { Simulation } from './game/systems/simulation';
import { coinsFromScrap, rouletteResult } from './game/systems/economy';
import { Synth } from './audio/synth';

const el = <T extends HTMLElement>(id: string): T => {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Falta el elemento #${id}`);
  return found as T;
};
const canvas = el<HTMLCanvasElement>('game');
const ctx = canvas.getContext('2d', { alpha: false })!;
const sound = new Synth();
const state = newGameState(loadSave());
sound.muted = state.save.muted;
sound.volume = state.save.sound;
const sim = new Simulation(sound);
const baseScreen = el('base-screen');
const settingsScreen = el('settings-screen');
const roundHud = el('round-hud');
const roundHint = el('round-hint');
const upgradeGrid = el('upgrade-grid');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let logicalWidth = window.innerWidth;
let logicalHeight = window.innerHeight;
let accumulator = 0;
let previous = performance.now();
let rouletteBusy = false;
let toastTimer = 0;
let audioStarted = false;

const starSeeds = Array.from({ length: 150 }, () => ({
  x: Math.random(),
  y: Math.random(),
  r: randomBetween(0.35, 1.7),
  p: Math.random() * Math.PI * 2,
  speed: randomBetween(0.35, 1.3),
}));
const paletteForDebris = (item: Debris): string =>
  item.kind === 'fragment' ? PALETTE.mint : item.kind === 'chunk' ? PALETTE.coral : PALETTE.metal;
const persist = () => persistSave(state.save);
const showToast = (message: string) => {
  const toast = el('toast');
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 2600);
};
const hideBase = () => {
  baseScreen.classList.add('hidden');
  roundHud.classList.remove('hidden');
  roundHint.classList.remove('hidden');
};
const showBase = () => {
  baseScreen.classList.remove('hidden');
  roundHud.classList.add('hidden');
  roundHint.classList.add('hidden');
  el('boss-health').classList.add('hidden');
  renderBase();
};

function resize(): void {
  logicalWidth = window.innerWidth;
  logicalHeight = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(logicalWidth * dpr);
  canvas.height = Math.floor(logicalHeight * dpr);
  canvas.style.width = `${logicalWidth}px`;
  canvas.style.height = `${logicalHeight}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  sim.resize(logicalWidth, logicalHeight);
  if (!state.ship.x) {
    state.ship.x = logicalWidth * 0.5;
    state.ship.y = logicalHeight * 0.55;
    state.ship.xTarget = state.ship.x;
    state.ship.yTarget = state.ship.y;
  }
  state.width = logicalWidth;
  state.height = logicalHeight;
}

function drawBackground(time: number): void {
  ctx.fillStyle = PALETTE.space;
  ctx.fillRect(0, 0, logicalWidth, logicalHeight);
  const drift = Math.sin(time * 0.00015) * 20;
  const haze = (x: number, y: number, rx: number, ry: number, color: string, alpha: number) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x + drift, y, rx, ry, -0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  haze(
    logicalWidth * 0.18,
    logicalHeight * 0.36,
    logicalWidth * 0.24,
    logicalHeight * 0.23,
    PALETTE.nebulaA,
    0.32,
  );
  haze(
    logicalWidth * 0.8,
    logicalHeight * 0.65,
    logicalWidth * 0.29,
    logicalHeight * 0.2,
    PALETTE.nebulaC,
    0.27,
  );
  haze(
    logicalWidth * 0.56,
    logicalHeight * 0.15,
    logicalWidth * 0.18,
    logicalHeight * 0.11,
    PALETTE.nebulaB,
    0.25,
  );
  const map = CONFIG.maps[state.save.selectedMap];
  if (map?.palette === 'violet')
    haze(
      logicalWidth * 0.48,
      logicalHeight * 0.5,
      logicalWidth * 0.5,
      logicalHeight * 0.38,
      PALETTE.orbitGlow,
      0.12,
    );
  for (const star of starSeeds) {
    const twinkle = 0.35 + (Math.sin(time * 0.001 * star.speed + star.p) + 1) * 0.28;
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = star.r > 1.25 ? PALETTE.starBright : PALETTE.starBlue;
    ctx.beginPath();
    ctx.arc(star.x * logicalWidth, star.y * logicalHeight, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const px = logicalWidth * 0.73;
  const py = logicalHeight * 0.78;
  const radius = Math.min(logicalWidth, logicalHeight) * 0.1;
  ctx.save();
  ctx.globalAlpha = 0.36;
  ctx.strokeStyle = PALETTE.ring;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(px, py, radius * 1.8, radius * 0.5, -0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = map?.palette === 'violet' ? PALETTE.planetViolet : PALETTE.planet;
  ctx.beginPath();
  ctx.arc(px, py, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = PALETTE.planetLight;
  ctx.beginPath();
  ctx.ellipse(
    px - radius * 0.25,
    py - radius * 0.45,
    radius * 0.74,
    radius * 0.18,
    -0.35,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.restore();
}

function drawDebris(item: Debris): void {
  const def = CONFIG.debris[item.kind];
  const radius = def.radius * (item.boss ? 1.9 : 1);
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.rotation);
  ctx.shadowBlur = item.boss ? 28 : item.hitFlash > 0 ? 18 : 9;
  ctx.shadowColor = item.boss ? PALETTE.critical : paletteForDebris(item);
  ctx.globalAlpha = item.collecting ? 0.92 : 1;
  if (item.kind === 'fragment') {
    ctx.fillStyle = item.hitFlash ? PALETTE.text : PALETTE.mint;
    ctx.strokeStyle = PALETTE.mintShade;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.75, -radius * 0.25);
    ctx.quadraticCurveTo(-radius * 0.1, -radius, radius * 0.75, -radius * 0.2);
    ctx.quadraticCurveTo(radius * 0.25, radius * 0.7, -radius * 0.75, -radius * 0.25);
    ctx.fill();
    ctx.stroke();
  } else if (item.kind === 'chunk') {
    ctx.fillStyle = item.hitFlash ? PALETTE.text : PALETTE.coral;
    ctx.strokeStyle = PALETTE.coralShade;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.8, -radius * 0.35);
    ctx.lineTo(-radius * 0.28, -radius * 0.86);
    ctx.lineTo(radius * 0.62, -radius * 0.65);
    ctx.lineTo(radius * 0.82, radius * 0.2);
    ctx.lineTo(radius * 0.2, radius * 0.82);
    ctx.lineTo(-radius * 0.68, radius * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.fragmentLight;
    ctx.globalAlpha *= 0.6;
    ctx.beginPath();
    ctx.arc(radius * 0.12, -radius * 0.04, radius * 0.13, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const body = item.boss ? PALETTE.critical : PALETTE.metal;
    ctx.fillStyle = item.hitFlash > 0 ? PALETTE.text : body;
    ctx.strokeStyle = PALETTE.metalShade;
    ctx.lineWidth = item.boss ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(-radius * 0.72, -radius * 0.46, radius * 1.44, radius * 0.92, radius * 0.18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = item.boss
      ? item.bossPhase === 2
        ? PALETTE.lilac
        : item.bossPhase === 1
          ? PALETTE.bossMetal
          : PALETTE.critical
      : PALETTE.panels;
    ctx.beginPath();
    ctx.roundRect(-radius * 1.62, -radius * 0.55, radius * 0.72, radius * 1.1, radius * 0.08);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(radius * 0.9, -radius * 0.55, radius * 0.72, radius * 1.1, radius * 0.08);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = PALETTE.metalGlow;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.4);
    ctx.lineTo(radius * 0.4, -radius * 1.1);
    ctx.stroke();
    ctx.fillStyle = item.boss ? PALETTE.coin : PALETTE.cool;
    ctx.beginPath();
    ctx.arc(0, 0, item.boss ? radius * 0.16 : radius * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (item.damaged || item.boss) {
    const width = radius * (item.boss ? 2.35 : 1.7);
    const y = item.y - radius - (item.boss ? 22 : 12);
    ctx.fillStyle = 'rgba(10,17,42,.74)';
    ctx.beginPath();
    ctx.roundRect(item.x - width / 2, y, width, item.boss ? 5 : 3.5, 4);
    ctx.fill();
    ctx.fillStyle = item.boss ? PALETTE.critical : PALETTE.mint;
    ctx.beginPath();
    ctx.roundRect(
      item.x - width / 2,
      y,
      width * clamp(item.hp / item.maxHp, 0, 1),
      item.boss ? 5 : 3.5,
      4,
    );
    ctx.fill();
  }
}

function drawShip(): void {
  const { x, y, angle } = state.ship;
  const stats = deriveStats(state.save);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const flame = 8 + Math.sin(performance.now() * 0.018) * 3;
  ctx.fillStyle = PALETTE.coral;
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(-22 - flame, -5);
  ctx.quadraticCurveTo(-18, 0, -22 - flame, 5);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 24;
  ctx.shadowColor = PALETTE.cool;
  ctx.fillStyle = PALETTE.ship;
  ctx.strokeStyle = PALETTE.shipEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.quadraticCurveTo(6, -11, -11, -9);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-11, 9);
  ctx.quadraticCurveTo(6, 11, 17, 0);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.cool;
  ctx.beginPath();
  ctx.ellipse(1, 0, 6, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = `rgba(142,197,255,${0.25 + (0.35 * state.cooldown) / stats.cooldown})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(
    0,
    0,
    25,
    -Math.PI / 2,
    -Math.PI / 2 + Math.PI * 2 * (1 - state.cooldown / stats.cooldown),
  );
  ctx.stroke();
  ctx.restore();
}

function renderWorld(time: number): void {
  ctx.save();
  if (state.save.shake && state.shake > 0)
    ctx.translate(
      randomBetween(-state.shake, state.shake),
      randomBetween(-state.shake, state.shake),
    );
  drawBackground(time);
  for (const item of state.debris) drawDebris(item);
  for (const particle of state.particles) {
    ctx.globalAlpha = clamp(particle.life * 2.2, 0, 1);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (state.mode === 'round') drawShip();
  const hook = state.hook;
  if (hook.active) {
    const t = clamp(hook.elapsed / CONFIG.hookTravelTime, 0, 1);
    const out = hook.phase === 'out' ? t : 1 - t;
    const ex = hook.originX + (hook.targetX - hook.originX) * out;
    const ey = hook.originY + (hook.targetY - hook.originY) * out;
    ctx.save();
    ctx.strokeStyle = PALETTE.cable;
    ctx.lineWidth = 2;
    ctx.shadowBlur = 8;
    ctx.shadowColor = PALETTE.coin;
    ctx.setLineDash([5, 5]);
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(ex, ey, deriveStats(state.save).impactRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(state.ship.x, state.ship.y);
    ctx.quadraticCurveTo((state.ship.x + ex) / 2, (state.ship.y + ey) / 2 - 18, ex, ey);
    ctx.stroke();
    ctx.fillStyle = PALETTE.coin;
    ctx.beginPath();
    ctx.arc(ex, ey, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const floating of state.texts) {
    ctx.globalAlpha = clamp(floating.life / CONFIG.damageFloatSeconds, 0, 1);
    ctx.font = `${floating.critical ? 700 : 600} ${floating.critical ? 21 : 16}px 'DM Sans', sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = floating.critical ? PALETTE.critical : PALETTE.text;
    ctx.shadowBlur = 10;
    ctx.shadowColor = PALETTE.shadow;
    ctx.fillText(floating.text, floating.x, floating.y);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function updateHud(): void {
  const map = CONFIG.maps[state.save.selectedMap]!;
  const progress = state.save.mapProgress[state.save.selectedMap] ?? 0;
  el('timer').innerHTML = `${state.time.toFixed(1)} <i>s</i>`;
  el('haul').textContent = big.format(state.scrap);
  el('coins').textContent = big.format(state.save.coins);
  el('map-name').textContent = map.name;
  el('progress-label').innerHTML =
    `${big.format(progress)} <small>/ ${big.format(map.bossThreshold)}</small>`;
  el<HTMLElement>('progress-fill').style.width =
    `${clamp(progress / map.bossThreshold, 0, 1) * 100}%`;
  const boss = state.debris.find((item) => item.boss);
  const bossHealth = el('boss-health');
  bossHealth.classList.toggle('hidden', !boss);
  if (boss) {
    el('boss-label').textContent = map.boss;
    el<HTMLElement>('boss-fill').style.width = `${clamp(boss.hp / boss.maxHp, 0, 1) * 100}%`;
  }
}

function renderBase(): void {
  const map = CONFIG.maps[state.save.selectedMap]!;
  const progress = state.save.mapProgress[state.save.selectedMap] ?? 0;
  el('coins').textContent = big.format(state.save.coins);
  el('map-name').textContent = map.name;
  el('base-scrap').textContent = big.format(state.lastBanked);
  el('base-coins').textContent = big.format(state.save.coins);
  el('sector-control').textContent = map.name;
  el('progress-label').innerHTML =
    `${big.format(progress)} <small>/ ${big.format(map.bossThreshold)}</small>`;
  el<HTMLElement>('progress-fill').style.width =
    `${clamp(progress / map.bossThreshold, 0, 1) * 100}%`;
  el('multiplier').textContent =
    `×${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(state.roulette)}`;
  drawTree(upgradeGrid, state.save, (id, max) => (max ? buyMaximum(id) : buyUpgrade(id)));
  const bossReady = progress >= map.bossThreshold;
  const mapControl = document.getElementById('map-select');
  if (mapControl) mapControl.remove();
  if (state.save.unlockedMaps > 1) {
    const select = document.createElement('select');
    select.id = 'map-select';
    select.className = 'map-select';
    select.setAttribute('aria-label', 'Seleccionar sector');
    CONFIG.maps.slice(0, state.save.unlockedMaps).forEach((definition, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = definition.name;
      option.selected = index === state.save.selectedMap;
      select.append(option);
    });
    select.addEventListener('change', () => {
      state.save.selectedMap = Number(select.value);
      persist();
      renderBase();
    });
    el('sector-control').replaceChildren(select);
  }
  const spin = el<HTMLButtonElement>('spin-button');
  spin.disabled = rouletteBusy || state.lastBanked <= 0 || state.settlementDone;
  if (state.settlementDone && state.lastBanked > 0) spin.textContent = 'Resultado guardado';
  else if (!rouletteBusy) spin.textContent = 'Girar gachapón';
  const start = el<HTMLButtonElement>('start-button');
  start.disabled = rouletteBusy || (state.lastBanked > 0 && !state.settlementDone);
  start.innerHTML =
    state.bossPending || bossReady
      ? 'Preparar ronda de boss <span>↗</span>'
      : 'Preparar expedición <span>↗</span>';
  if (state.lastBanked === 0)
    el('earned-line').textContent =
      progress >= map.bossThreshold
        ? `Señal del boss fijada: ${map.boss}.`
        : 'Una ruta larga empieza con una primera pieza.';
}

function buyUpgrade(id: UpgradeId): void {
  const level = state.save.upgrades[id];
  const definition = CONFIG.upgrades.find((item) => item.id === id)!;
  const cost = upgradeCost(id, level);
  if (level >= definition.max || !isUnlocked(id, state.save.upgrades)) return;
  if (state.save.coins < cost) {
    showToast('Aún faltan monedas para esa mejora.');
    return;
  }
  state.save.coins -= cost;
  state.save.upgrades[id] += 1;
  sound.buy();
  persist();
  renderBase();
}
function buyMaximum(id: UpgradeId): void {
  if (!isUnlocked(id, state.save.upgrades)) return;
  const level = state.save.upgrades[id];
  const count = maxAffordableLevels(id, level, state.save.coins);
  if (!count) {
    showToast('No hay monedas suficientes para comprar otra mejora.');
    return;
  }
  const spent = buyMaxCost(id, level, count);
  state.save.coins -= spent;
  state.save.upgrades[id] += count;
  sound.buy();
  persist();
  renderBase();
  showToast(`Mejora comprada ${count} ${count === 1 ? 'vez' : 'veces'}.`);
}

function spinRoulette(): void {
  if (rouletteBusy || state.lastBanked <= 0 || state.settlementDone) return;
  rouletteBusy = true;
  const result = rouletteResult(state.save.upgrades.roulette);
  const button = el<HTMLButtonElement>('spin-button');
  button.disabled = true;
  button.textContent = 'Girando…';
  const started = performance.now();
  const duration = reducedMotion ? 0 : CONFIG.rouletteDuration * 1000;
  const animate = (now: number) => {
    const t = clamp((now - started) / Math.max(1, duration), 0, 1);
    const eased = 1 - (1 - t) ** 4;
    const transient =
      CONFIG.rouletteSlots[Math.floor(now / (60 + t * 120)) % CONFIG.rouletteSlots.length]
        ?.multiplier ?? 1;
    el('multiplier').textContent =
      `×${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(t >= 1 ? result : transient)}`;
    if (t < 1) requestAnimationFrame(animate);
    else {
      state.roulette = result;
      const reward = coinsFromScrap(state.lastBanked, deriveStats(state.save).scrapValue, result);
      state.save.coins += reward;
      state.settlementDone = true;
      sound.tone(460 + result * 35, 0.32, 'triangle', 920);
      persist();
      el('earned-line').textContent =
        `${big.format(state.lastBanked)} de chatarra × ${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(result)} = +${big.format(reward)} monedas`;
      rouletteBusy = false;
      button.textContent = 'Volver a girar';
      button.disabled = false;
      renderBase();
    }
    void eased;
  };
  requestAnimationFrame(animate);
}

function startRound(): void {
  if (rouletteBusy || (state.lastBanked > 0 && !state.settlementDone)) {
    showToast('Resuelve el gachapón antes de salir.');
    return;
  }
  hideBase();
  state.roulette = rouletteResult(state.save.upgrades.roulette);
  sim.start(state);
  persist();
  updateHud();
}

function renderFrame(now: number): void {
  const frameDelta = Math.min(CONFIG.maxFrameDelta, (now - previous) / 1000);
  previous = now;
  if (!document.hidden && state.mode === 'round') {
    accumulator += frameDelta;
    while (accumulator >= CONFIG.fixedStep) {
      sim.tick(state, CONFIG.fixedStep);
      accumulator -= CONFIG.fixedStep;
    }
    updateHud();
    if (isBaseMode()) {
      state.lastBanked = state.scrap;
      state.settlementDone = false;
      state.roulette = rouletteResult(state.save.upgrades.roulette);
      persist();
      selectTab(state.scrap > 0 ? 'capsule' : 'tree');
      el('earned-line').textContent =
        state.scrap > 0 ? 'Gira para convertir tu carga en monedas.' : '';
      showBase();
      if (
        state.lastBanked <= 0 &&
        (state.save.mapProgress[state.save.selectedMap] ?? 0) >=
          CONFIG.maps[state.save.selectedMap]!.bossThreshold
      )
        showToast('La señal del boss está fijada. Prepárate para la siguiente ronda.');
    }
  }
  renderWorld(now);
  if (state.mode === 'base') drawAmbientShip(now);
  requestAnimationFrame(renderFrame);
}

const isBaseMode = (): boolean => state.mode === 'base';

function drawAmbientShip(now: number): void {
  const x = logicalWidth * 0.53 + Math.sin(now * 0.00032) * 10;
  const y = logicalHeight * 0.56 + Math.sin(now * 0.0007) * 5;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.15);
  ctx.shadowBlur = 22;
  ctx.shadowColor = PALETTE.cool;
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.quadraticCurveTo(7, -12, -12, -8);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 8);
  ctx.quadraticCurveTo(7, 12, 20, 0);
  ctx.fill();
  ctx.fillStyle = PALETTE.cool;
  ctx.beginPath();
  ctx.ellipse(2, 0, 6, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

canvas.addEventListener('pointermove', (event) => {
  state.pointer.x = event.clientX;
  state.pointer.y = event.clientY;
  state.pointer.inside = true;
  if (!audioStarted) {
    audioStarted = true;
    sound.volume = state.save.sound;
    sound.tone(280, 0.1, 'sine', 360);
  }
});
canvas.addEventListener('pointerleave', () => {
  state.pointer.inside = false;
});
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  accumulator = 0;
  previous = performance.now();
});
el('start-button').addEventListener('click', startRound);
el('spin-button').addEventListener('click', spinRoulette);
const menu = el('main-menu');
function openMenu() {
  menu.hidden = false;
  baseScreen.classList.add('hidden');
  document.body.classList.add('in-menu');
  el('menu-play').focus();
}
function selectTab(tab: 'tree' | 'capsule') {
  for (const key of ['tree', 'capsule']) {
    const selected = key === tab;
    el(key + '-tab').setAttribute('aria-selected', String(selected));
    el(key + '-tab').tabIndex = selected ? 0 : -1;
    el(key + '-panel').hidden = !selected;
  }
}
for (const key of ['tree', 'capsule'] as const) {
  const tab = el(key + '-tab');
  tab.onclick = () => selectTab(key);
  tab.onkeydown = (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const next =
      e.key === 'Home' ? 'tree' : e.key === 'End' ? 'capsule' : key === 'tree' ? 'capsule' : 'tree';
    selectTab(next);
    el(next + '-tab').focus();
  };
}
el('menu-play').onclick = () => {
  menu.hidden = true;
  document.body.classList.remove('in-menu');
  selectTab(state.lastBanked > 0 && !state.settlementDone ? 'capsule' : 'tree');
  showBase();
  el(state.lastBanked > 0 && !state.settlementDone ? 'spin-button' : 'start-button').focus();
};
el('return-menu').onclick = openMenu;
el('menu-exit').onclick = () => {
  window.close();
  el('exit-hint').textContent = 'Puedes cerrar esta pestaña con Ctrl+W o ⌘W.';
};
let settingsOpener: HTMLElement;
function openSettings(event: Event) {
  settingsOpener = event.currentTarget as HTMLElement;
  settingsScreen.classList.remove('hidden');
  menu.inert = true;
  baseScreen.inert = true;
  el('settings-close').focus();
}
function closeSettings() {
  settingsScreen.classList.add('hidden');
  menu.inert = false;
  baseScreen.inert = false;
  settingsOpener?.focus();
}
el('settings-button').onclick = openSettings;
el('menu-options').onclick = openSettings;
el('settings-close').onclick = closeSettings;
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !settingsScreen.classList.contains('hidden')) closeSettings();
});
el('sound-toggle').classList.toggle('muted', sound.muted);
el('sound-toggle').addEventListener('click', () => {
  sound.muted = !sound.muted;
  state.save.muted = sound.muted;
  persist();
  el('sound-toggle').classList.toggle('muted', sound.muted);
  showToast(sound.muted ? 'Sonido desactivado.' : 'Sonido activado.');
});
el<HTMLInputElement>('sound-range').value = String(state.save.sound);
el<HTMLInputElement>('sound-range').addEventListener('input', (event) => {
  state.save.sound = Number((event.target as HTMLInputElement).value);
  sound.volume = state.save.sound;
  persist();
});
el<HTMLInputElement>('shake-toggle').checked = state.save.shake;
el<HTMLInputElement>('shake-toggle').addEventListener('change', (event) => {
  state.save.shake = (event.target as HTMLInputElement).checked;
  persist();
});
el('reset-button').addEventListener('click', () => {
  if (!window.confirm('¿Reiniciar monedas, mejoras y sectores desbloqueados?')) return;
  Object.assign(state, newGameState(defaultSave()));
  sound.muted = false;
  sound.volume = state.save.sound;
  state.settlementDone = true;
  persist();
  renderBase();
  showToast('Progreso reiniciado.');
});
el('export-button').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(state.save, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'orbital-scrap-save.json';
  anchor.click();
  URL.revokeObjectURL(url);
  showToast('Guardado exportado.');
});
el('import-button').addEventListener('click', () => el<HTMLInputElement>('import-file').click());
el<HTMLInputElement>('import-file').addEventListener('change', async (event) => {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  try {
    const imported = JSON.parse(await file.text()) as Partial<typeof state.save>;
    if (imported.version !== 1 || typeof imported.coins !== 'number' || !imported.upgrades)
      throw new Error('Formato inválido');
    state.save = {
      ...defaultSave(),
      ...imported,
      upgrades: { ...defaultSave().upgrades, ...imported.upgrades },
    } as typeof state.save;
    persist();
    renderBase();
    showToast('Partida importada.');
  } catch {
    showToast('El archivo no tiene un guardado válido de Orbital Scrap.');
  }
  (event.target as HTMLInputElement).value = '';
});

resize();
drawCover(el<HTMLCanvasElement>('cover'));
openMenu();
requestAnimationFrame(renderFrame);

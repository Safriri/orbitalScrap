import { setupSaves } from './ui/save-controls';
import { pointerToCanvas, trackPointer, rangeRingStyle } from './ui/flight';
import { flightText, pageText } from './ui/strings';
import { drawCover } from './render/menu-art';
import { drawWorlds } from './ui/worlds';
import { appraisalText, gameText } from './ui/strings';
import { drawTree } from './ui/tree';
import { isUnlocked } from './game/data/skill-tree';
import './style.css';
import './ui/station.css';
import { CONFIG, type UpgradeId } from './game/config';
import { big } from './core/bignum';
import { clamp, randomBetween } from './core/math';
import { PALETTE } from './render/palette';
import {
  bossThreshold,
  deriveStats,
  maxAffordableLevels,
  buyMaxCost,
  upgradeCost,
} from './game/data/upgrades';
import { newGameState, type Debris } from './game/state';
import { Simulation } from './game/systems/simulation';
import { HAZARDS } from './game/data/hazards';
import { coinsFromScrap, appraisalResult } from './game/systems/economy';
import { Synth } from './audio/synth';
import { relicById } from './game/data/relics';
import { CONSUMABLES } from './game/data/consumables';
import { advanceVisitor, baseStage, CLIENTS, ensureCommissions, progressCommissions, robotAdvice, robotLine } from './game/systems/community';
import { PRESTIGE_SHOP, buyPrestigeShop, coresEarned, prestigeMultiplier, recycleStation } from './game/systems/prestige';
import { LUNAR_EVENTS, lunarEffects, previewLunarEvents } from './game/systems/lunar';
import { droneCapacity } from './game/systems/drones';
import { ACHIEVEMENTS, grantAchievements } from './game/data/achievements';
import { SHIP_PART_IDS, SHIP_TIER_BLUEPRINTS, SHIP_TIER_COST, SHIP_TIER_NAMES, type ShipPartId } from './game/data/ship-parts';
import { drawShipArt } from './render/ship/draw-ship';
import { endlessWave, isEndlessUnlocked } from './game/systems/endless';
import { SALVAGE_LOGS } from './game/data/logs';
import { seededRandom } from './core/rng';

const el = <T extends HTMLElement>(id: string): T => {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Falta el elemento #${id}`);
  return found as T;
};
document.documentElement.style.setProperty('--panel-dark', PALETTE.hud);
el('app-version').textContent = 'v' + __APP_VERSION__;
el('capsule-tab').textContent = appraisalText.tab;
el('appraisal-title').textContent = appraisalText.title;
el('skip-appraisal').textContent = appraisalText.skip;
const canvas = el<HTMLCanvasElement>('game');
const ctx = canvas.getContext('2d', { alpha: false })!;
const sound = new Synth();
const state = newGameState();
sound.muted = state.save.muted;
sound.volume = state.save.sound;
const sim = new Simulation();
const baseScreen = el('base-screen');
const settingsScreen = el('settings-screen');
const roundHud = el('round-hud');
const roundHint = el('round-hint');
const upgradeGrid = el('upgrade-grid');
const systemReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let reducedMotion = state.save.reduceEffects || systemReducedMotion;
let logicalWidth = window.innerWidth;
let logicalHeight = window.innerHeight;
let accumulator = 0;
let previous = performance.now();
let appraisalBusy = false;
let skipAppraisal = false;
let toastTimer = 0;
let audioStarted = false;
let impactFlash = 0;
let lastFlashTime = -1000;
if (systemReducedMotion) {
  state.save.settings.fxPreset = 'minimal';
  state.save.settings.fx = { ...state.save.settings.fx, trails: false, sparks: false, lightning: true, camera: false, backgrounds: false, flashes: false, cameraIntensity: 0, particleDensity: 0 };
  reducedMotion = true;
}

const starSeeds = Array.from({ length: 150 }, () => ({
  x: Math.random(),
  y: Math.random(),
  r: randomBetween(0.35, 1.7),
  p: Math.random() * Math.PI * 2,
  speed: randomBetween(0.35, 1.3),
}));
const paletteForDebris = (item: Debris): string =>
  item.kind === 'fragment'
    ? PALETTE.mint
    : item.kind === 'chunk'
      ? PALETTE.coral
      : item.kind === 'golden'
        ? PALETTE.coin
        : item.kind === 'ice_fragment' ||
            item.kind === 'ice_chunk' ||
            item.kind === 'frozen_satellite'
          ? PALETTE.ice
          : item.kind === 'comet_core' || item.kind === 'ice_spike'
            ? PALETTE.cool
            : item.kind === 'relic'
              ? PALETTE.lilac
              : PALETTE.metal;
const persist = () => saves.mark();
const showToast = (message: string) => {
  const toast = el('toast');
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 2600);
};
function recordAchievementStat(id: string, amount = 1): void {
  state.save.statistics[id] = (state.save.statistics[id] ?? 0) + amount;
  const result = grantAchievements(state.save.statistics, state.save.achievements);
  if (!result.newlyUnlocked.length) return;
  state.save.achievements = result.unlocked;
  state.save.cosmetics = [...new Set([...state.save.cosmetics, ...result.rewards])];
  showToast(`Logro desbloqueado: ${result.newlyUnlocked[0]!.description}`);
}
function showRelicChoice(): void {
  const offered = state.relicOffer && relicById(state.relicOffer);
  if (!offered) return;
  const panel = el('relic-choice');
  const list = el('relic-choice-list');
  el('relic-choice-title').textContent = gameText.relicTitle(
    offered.name,
    gameText.relicRarity[offered.rarity],
  );
  list.replaceChildren();
  state.relics.forEach((id, index) => {
    const current = relicById(id);
    const button = document.createElement('button');
    button.className = 'text-button';
    button.textContent = gameText.replaceRelic(current?.name ?? id);
    button.onclick = () => {
      sim.resolveRelicOffer(state, index);
      panel.hidden = true;
      panel.classList.add('hidden');
      persist();
      updateHud();
    };
    list.append(button);
  });
  panel.hidden = false;
  panel.classList.remove('hidden');
  const firstChoice = list.querySelector('button');
  if (firstChoice) firstChoice.focus();
  else el('relic-discard').focus();
}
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
  const drift = state.save.settings.fx.backgrounds && !reducedMotion ? Math.sin(time * 0.00015) * 20 : 0;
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
  if (map?.palette === 'frost')
    haze(
      logicalWidth * 0.5,
      logicalHeight * 0.48,
      logicalWidth * 0.55,
      logicalHeight * 0.12,
      PALETTE.ice,
      0.16,
    );
  for (const star of starSeeds) {
    const twinkle = state.save.settings.fx.backgrounds && !reducedMotion ? 0.35 + (Math.sin(time * 0.001 * star.speed + star.p) + 1) * 0.28 : 0.55;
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
  ctx.globalAlpha *= item.collecting ? 0.92 : 1;
  if (item.kind === 'golden') {
    ctx.fillStyle = item.hitFlash ? PALETTE.white : PALETTE.coin;
    ctx.strokeStyle = PALETTE.text;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let index = 0; index < 10; index += 1) {
      const a = (index * Math.PI) / 5;
      const r = index % 2 ? radius * 0.42 : radius;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (!index) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (item.kind === 'relic') {
    ctx.fillStyle = PALETTE.lilac;
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius * 0.7, 0);
    ctx.lineTo(0, radius);
    ctx.lineTo(-radius * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (item.kind === 'ice_fragment' || item.kind === 'ice_chunk') {
    ctx.fillStyle = item.hitFlash ? PALETTE.white : PALETTE.ice;
    ctx.strokeStyle = PALETTE.cool;
    ctx.lineWidth = item.kind === 'ice_chunk' ? 2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius * 0.55, -radius * 0.25);
    ctx.lineTo(radius * 0.38, radius * 0.7);
    ctx.lineTo(-radius * 0.35, radius * 0.45);
    ctx.lineTo(-radius * 0.6, -radius * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.65);
    ctx.lineTo(0, radius * 0.35);
    ctx.stroke();
  } else if (item.kind === 'explosive') {
    ctx.fillStyle = item.hitFlash ? PALETTE.white : PALETTE.coral;
    ctx.strokeStyle = PALETTE.text;
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    for (let point = 0; point < 12; point += 1) {
      const angle = (point * Math.PI) / 6;
      const pointRadius = point % 2 ? radius * 0.66 : radius;
      const x = Math.cos(angle) * pointRadius;
      const y = Math.sin(angle) * pointRadius;
      if (!point) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 ${radius}px Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 1);
  } else if (item.kind === 'fragment') {
    ctx.fillStyle = item.hitFlash ? PALETTE.text : item.coal ? PALETTE.metalShade : PALETTE.mint;
    ctx.strokeStyle = item.coal ? PALETTE.critical : PALETTE.mintShade;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.75, -radius * 0.25);
    ctx.quadraticCurveTo(-radius * 0.1, -radius, radius * 0.75, -radius * 0.2);
    ctx.quadraticCurveTo(radius * 0.25, radius * 0.7, -radius * 0.75, -radius * 0.25);
    ctx.fill();
    ctx.stroke();
    if (item.coal) {
      ctx.strokeStyle = PALETTE.text;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-radius * 0.3, -radius * 0.2);
      ctx.lineTo(radius * 0.3, radius * 0.2);
      ctx.stroke();
    }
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
  } else if (item.kind.startsWith('hostile_') || item.kind === 'ice_spike') {
    const spikes = HAZARDS.find((hazard) => hazard.kind === item.kind)!.spikes;
    ctx.fillStyle = item.hitFlash ? PALETTE.text : PALETTE.metalShade;
    ctx.strokeStyle = PALETTE.critical;
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    for (let index = 0; index < spikes * 2; index += 1) {
      const angle = (index * Math.PI) / spikes;
      const pointRadius = index % 2 ? radius * 0.72 : radius;
      const x = Math.cos(angle) * pointRadius;
      const y = Math.sin(angle) * pointRadius;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 ${radius}px Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 1);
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
  const stats = deriveStats(state.save, false, state.relics);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (state.save.ship) {
    const blinkingShip = !reducedMotion && state.ship.invulnerable > 0 && Math.floor(performance.now() / 90) % 2 === 0;
    ctx.globalAlpha = blinkingShip ? 0.22 : 1;
    if (state.save.settings.fx.trails) {
      const flame = 8 + Math.sin(performance.now() * 0.018) * 3;
      ctx.fillStyle = PALETTE.coral;
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-22 - flame, -5); ctx.quadraticCurveTo(-18, 0, -22 - flame, 5); ctx.closePath(); ctx.fill();
    }
    drawShipArt(ctx, state.save.ship.equipped, state.save.ship.cosmetics);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = PALETTE.cool; ctx.lineWidth = 2; ctx.beginPath();
    ctx.arc(0, 0, 25, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - state.cooldown / stats.cooldown)); ctx.stroke();
    if (stats.pulseUnlocked > 0) { ctx.strokeStyle = PALETTE.cool; ctx.lineWidth = 3; ctx.setLineDash([3,3]); ctx.beginPath(); ctx.arc(0,0,31,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-state.pulse.cooldown/stats.pulseCooldown)); ctx.stroke(); ctx.setLineDash([]); }
    ctx.restore();
    return;
  }
  const blinking =
    !reducedMotion && state.ship.invulnerable > 0 && Math.floor(performance.now() / 90) % 2 === 0;
  const blinkAlpha = blinking ? 0.22 : 1;
  ctx.globalAlpha = blinkAlpha;
  const flame = 8 + Math.sin(performance.now() * 0.018) * 3;
  ctx.fillStyle = PALETTE.coral;
  ctx.globalAlpha = 0.8 * blinkAlpha;
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(-22 - flame, -5);
  ctx.quadraticCurveTo(-18, 0, -22 - flame, 5);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = blinkAlpha;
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
  if (stats.pulseUnlocked > 0) {
    ctx.strokeStyle = PALETTE.cool;
    ctx.lineWidth = 3.5;
    ctx.setLineDash([3, 3]);
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      31,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * (1 - state.pulse.cooldown / stats.pulseCooldown),
    );
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function renderWorld(time: number): void {
  ctx.save();
  if (!reducedMotion && state.save.settings.fx.camera && state.save.shake && state.shake > 0)
    ctx.translate(
      randomBetween(-state.shake, state.shake) * state.save.settings.fx.cameraIntensity / 100,
      randomBetween(-state.shake, state.shake) * state.save.settings.fx.cameraIntensity / 100,
    );
  drawBackground(time);
  if (state.lunar.length) {
    const lunar = lunarEffects(state.lunar);
    if (lunar.bright) { ctx.fillStyle = 'rgba(190, 215, 255, .035)'; ctx.fillRect(0, 0, logicalWidth, logicalHeight); }
    if (lunar.vignette) { const shade = ctx.createRadialGradient(logicalWidth/2,logicalHeight/2,logicalWidth*.18,logicalWidth/2,logicalHeight/2,logicalWidth*.75); shade.addColorStop(0,'rgba(8,12,30,0)'); shade.addColorStop(1,'rgba(8,12,30,.32)'); ctx.fillStyle=shade; ctx.fillRect(0,0,logicalWidth,logicalHeight); }
  }
  if (state.mode === 'round' && state.pulse.active >= 0) {
    const progress = clamp(state.pulse.active / CONFIG.pulse.expandSeconds, 0, 1);
    ctx.save();
    ctx.globalAlpha = reducedMotion ? 0.22 : 0.75 * (1 - progress);
    ctx.strokeStyle = PALETTE.cool;
    ctx.lineWidth = 4;
    ctx.shadowColor = PALETTE.cool;
    ctx.shadowBlur = reducedMotion ? 0 : 18;
    ctx.beginPath();
    const pulseRadius = Math.min(
      deriveStats(state.save, false, state.relics).pulseRadius,
      0.2 * Math.min(logicalWidth, logicalHeight),
    );
    ctx.arc(state.ship.x, state.ship.y, pulseRadius * progress, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (state.mode === 'round') {
    const style = rangeRingStyle(
      deriveStats(state.save).range,
      !state.hook.active && state.cooldown <= 0,
      {
        showRange: state.save.showRange,
        contrast: window.matchMedia('(prefers-contrast: more)').matches,
        dpr: ctx.getTransform().a,
      },
    );
    ctx.save();
    if (style.visible) {
      ctx.globalAlpha = style.alpha;
      ctx.lineWidth = style.width;
      ctx.strokeStyle = PALETTE.cool;
      ctx.setLineDash(style.dash);
      ctx.beginPath();
      ctx.arc(state.ship.x, state.ship.y, style.radius, 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
    if (state.pointer.inside) {
      ctx.save();
      ctx.strokeStyle = PALETTE.text;
      ctx.beginPath();
      ctx.arc(state.pointer.x, state.pointer.y, 6, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
    }
  }
  for (const item of state.debris) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (item.age ?? 1) / CONFIG.spawn.fade);
    drawDebris(item);
    if (item.kind === 'golden' && state.relics.includes('scrapper_compass')) {
      ctx.strokeStyle = PALETTE.white;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(item.x, item.y, CONFIG.debris.golden.radius * 1.8, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const boss of state.debris) {
    if (!boss.boss || (boss.bossDashTelegraph ?? 0) <= 0) continue;
    ctx.save();
    ctx.strokeStyle = PALETTE.critical;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.globalAlpha = 0.45 + 0.45 * Math.sin(time * 0.02);
    ctx.beginPath();
    ctx.moveTo(boss.x, boss.y);
    ctx.lineTo(boss.dashTargetX ?? state.ship.x, boss.dashTargetY ?? state.ship.y);
    ctx.stroke();
    ctx.restore();
  }
  if (state.gustRemaining > 0) {
    const x = logicalWidth * 0.5;
    const y = logicalHeight * 0.18;
    const angle = state.gustDirection;
    ctx.save();
    ctx.strokeStyle = PALETTE.ice;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(angle) * 24, y - Math.sin(angle) * 24);
    ctx.lineTo(x + Math.cos(angle) * 24, y + Math.sin(angle) * 24);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * 24, y + Math.sin(angle) * 24);
    ctx.lineTo(x + Math.cos(angle + 2.5) * 12, y + Math.sin(angle + 2.5) * 12);
    ctx.moveTo(x + Math.cos(angle) * 24, y + Math.sin(angle) * 24);
    ctx.lineTo(x + Math.cos(angle - 2.5) * 12, y + Math.sin(angle - 2.5) * 12);
    ctx.stroke();
    ctx.restore();
  }
  for (const arc of state.save.settings.fx.lightning ? state.arcs : []) {
    ctx.save();
    ctx.globalAlpha = clamp(arc.life / CONFIG.lightning.visualSeconds, 0, 1);
    ctx.strokeStyle = PALETTE.white;
    ctx.shadowColor = PALETTE.cool;
    ctx.shadowBlur = reducedMotion ? 0 : 12;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(arc.fromX, arc.fromY);
    const dx = arc.toX - arc.fromX;
    const dy = arc.toY - arc.fromY;
    for (let point = 1; point < 5; point += 1) {
      const jitter = (point % 2 ? 1 : -1) * (reducedMotion ? 3 : 7);
      ctx.lineTo(
        arc.fromX + (dx * point) / 5 - (dy / Math.max(1, Math.hypot(dx, dy))) * jitter,
        arc.fromY + (dy * point) / 5 + (dx / Math.max(1, Math.hypot(dx, dy))) * jitter,
      );
    }
    ctx.lineTo(arc.toX, arc.toY);
    ctx.stroke();
    ctx.restore();
  }
  const visibleParticles = state.save.settings.fx.sparks ? Math.floor(state.particles.length * state.save.settings.fx.particleDensity / 100) : 0;
  for (const particle of state.particles.slice(0, visibleParticles)) {
    ctx.globalAlpha = clamp(particle.life * 2.2, 0, 1);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (state.mode === 'round') {
    for (const drone of state.drones) {
      ctx.save(); ctx.translate(drone.x, drone.y);
      ctx.fillStyle = drone.type === 'shield' ? PALETTE.cool : drone.type === 'repair' ? PALETTE.mint : drone.type === 'gunner' ? PALETTE.coral : PALETTE.coin;
      ctx.strokeStyle = PALETTE.shipEdge; ctx.lineWidth = 1.5; ctx.beginPath();
      if (drone.type === 'collector') { ctx.moveTo(0,-7); ctx.lineTo(7,5); ctx.lineTo(-7,5); }
      else if (drone.type === 'gunner') { ctx.moveTo(0,-7); ctx.lineTo(7,0); ctx.lineTo(0,7); ctx.lineTo(-7,0); }
      else if (drone.type === 'repair') { ctx.rect(-3,-7,6,14); ctx.rect(-7,-3,14,6); }
      else if (drone.type === 'shield') { for (let i=0;i<6;i++) { const a=i*Math.PI/3; if (!i) ctx.moveTo(Math.cos(a)*7,Math.sin(a)*7); else ctx.lineTo(Math.cos(a)*7,Math.sin(a)*7); } ctx.closePath(); }
      else ctx.arc(0,0,6,0,Math.PI*2);
      ctx.fill(); ctx.stroke();
      if (drone.type === 'magnet') { ctx.beginPath(); ctx.arc(0,0,10,0,Math.PI*2); ctx.stroke(); }
      if (drone.type === 'shield' && drone.shieldCharges > 0) { ctx.beginPath(); ctx.arc(0,0,11,0,Math.PI*2); ctx.stroke(); }
      ctx.restore();
    }
  }
  if (state.mode === 'round') drawShip();
  const hook = state.hook;
  if (hook.active) {
    const t = clamp(hook.elapsed / deriveStats(state.save).hookTravelTime, 0, 1);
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
  for (const floating of state.save.settings.fx.damageNumbers === 'off' ? [] : state.texts) {
    ctx.globalAlpha = clamp(floating.life / CONFIG.damageFloatSeconds, 0, 1);
    const numberSize = state.save.settings.fx.damageNumbers === 's' ? 10 : state.save.settings.fx.damageNumbers === 'l' ? 18 : 15;
    ctx.font = `${floating.critical ? 700 : 600} ${floating.critical ? numberSize + 4 : numberSize}px 'DM Sans', sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = floating.critical ? PALETTE.critical : PALETTE.text;
    ctx.shadowBlur = 10;
    ctx.shadowColor = PALETTE.shadow;
    ctx.fillText(floating.text, floating.x, floating.y);
  }
  if (state.mode === 'round' && impactFlash > 0 && state.save.settings.fx.flashes && !reducedMotion) {
    ctx.globalAlpha = clamp(impactFlash / 0.2, 0, 0.14);
    ctx.fillStyle = PALETTE.critical;
    ctx.fillRect(0, 0, logicalWidth, logicalHeight);
  }
  if (state.mode === 'round')
    for (const item of state.debris) if ((item.entryDelay ?? 0) > 0) drawHazardWarning(item);
  ctx.globalAlpha = 1;
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawHazardWarning(item: Debris): void {
  const radius = CONFIG.debris[item.kind].radius;
  const x = clamp(item.x, 18, logicalWidth - 18);
  const y = clamp(item.y, 18, logicalHeight - 18);
  const angle = Math.atan2(item.y - y, item.x - x);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.critical;
  ctx.strokeStyle = PALETTE.text;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-7, -7);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-7, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 10px Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('!', x, y - 12 - radius * 0.25);
}

function updateHud(): void {
  const map = CONFIG.maps[state.save.selectedMap]!;
  const progress = state.scrap;
  el('timer').innerHTML = `${state.time.toFixed(1)} <i>s</i>`;
  el('haul').textContent = big.format(state.scrap);
  el('coins').textContent = big.format(state.save.coins);
  el('map-name').textContent = map.name;
  const stageNames = ['Contenedor', 'Taller', 'Estación pequeña', 'Estación media', 'Estación grande', 'Nodo orbital'];
  const stageChip = el('base-stage-chip');
  stageChip.textContent = `Etapa ${baseStage(state.save)} · ${stageNames[baseStage(state.save)-1]}`;
  el('progress-label').innerHTML =
    `${big.format(progress)} <small>/ ${big.format(bossThreshold(state.save))}</small>`;
  el<HTMLElement>('progress-fill').style.width =
    `${clamp(progress / bossThreshold(state.save), 0, 1) * 100}%`;
  const boss = state.debris.find((item) => item.boss);
  el('boss-signal').hidden = !!boss;
  el('round-day').textContent = state.endlessMode ? `Oleada ${state.endlessWave} · ${Math.ceil(state.time)} s` : appraisalText.day(state.save.rounds + 1, !!boss);
  const pause = el<HTMLButtonElement>('pause-toggle'); pause.textContent = state.paused ? 'Reanudar' : 'Pausa'; pause.setAttribute('aria-pressed', String(state.paused));
  const stats = deriveStats(state.save, false, state.relics);
  const hint = roundHint.querySelector('span:last-child');
  if (hint) hint.textContent = stats.pulseUnlocked > 0 ? pageText.pulseHint : pageText.pilot;
  const combatStatus = el('combat-status');
  combatStatus.hidden =
    stats.pulseUnlocked <= 0 && state.combo.points <= 0 && state.relics.length === 0;
  el('pulse-status').textContent =
    stats.pulseUnlocked > 0
      ? `${state.pulse.cooldown <= 0 ? gameText.pulseReady : gameText.pulseCooling(state.pulse.cooldown.toFixed(1))} · ${gameText.pulseCharges(state.pulse.charges)}`
      : '';
  el('combo-status').textContent = state.combo.points ? gameText.streak(state.combo.points) : '';
  el('relic-status').textContent = state.relics.map((id) => relicById(id)?.name ?? id).join(' · ');
  const hullRatio = state.ship.hull / state.ship.maxHull;
  const integrity = el('integrity-capsule');
  integrity.classList.toggle('critical', hullRatio <= 0.3);
  el('hull-value').textContent = `${Math.ceil(state.ship.hull)} / ${state.ship.maxHull}`;
  el<HTMLElement>('hull-fill').style.width = `${clamp(hullRatio, 0, 1) * 100}%`;
  integrity.setAttribute(
    'aria-label',
    `${flightText.integrity}: ${Math.ceil(state.ship.hull)} de ${state.ship.maxHull}`,
  );
  integrity.setAttribute('aria-valuemax', String(state.ship.maxHull));
  integrity.setAttribute('aria-valuenow', String(Math.ceil(state.ship.hull)));
  const bossHealth = el('boss-health');
  bossHealth.classList.toggle('hidden', !boss);
  if (boss) {
    el('boss-label').textContent = map.boss;
    el<HTMLElement>('boss-fill').style.width = `${clamp(boss.hp / boss.maxHp, 0, 1) * 100}%`;
  }
}

function renderBase(): void {
  const map = CONFIG.maps[state.save.selectedMap]!;

  el('coins').textContent = big.format(state.save.coins);
  el('map-name').textContent = map.name;
  const lunarDay = state.save.rounds + 1;
  el('station-day').textContent =
    '☾ ' + appraisalText.day(lunarDay) + ' · ' + appraisalText.phase(lunarDay);
  const dayChip = el('station-day');
  dayChip.title = dayChip.textContent;
  dayChip.setAttribute('aria-label', dayChip.textContent);
  el('appraisal-day').textContent = appraisalText.day(
    state.lastBanked > 0 ? state.save.rounds : lunarDay,
  );
  el('appraisal-estimate').textContent =
    state.lastBanked && !state.settlementDone
      ? appraisalText.estimate(
          (state.save.pending?.assessedUnits ?? state.lastBanked) *
            deriveStats(state.save, false, [], [], state.lunar).scrapValue *
            deriveStats(state.save, false, [], [], state.lunar).creditsMultiplier,
        )
      : '';
  el('market-label').textContent =
    state.lastBanked > 0 && state.settlementDone
      ? appraisalText.market(state.appraisalRate)!
      : appraisalText.awaiting;
  el('base-scrap').textContent = big.format(state.lastBanked);
  el('base-coins').textContent = big.format(state.save.coins);
  const creditsChip = el('credits-chip');
  const creditsLabel = 'Créditos orbitales ' + big.format(state.save.coins);
  creditsChip.title = creditsLabel;
  creditsChip.setAttribute('aria-label', creditsLabel);
  const worldChip = el('sector-control');
  worldChip.textContent = '⌖ ' + map.name;
  worldChip.title = map.name + ' · ' + flightText.threshold(bossThreshold(state.save));
  worldChip.setAttribute('aria-label', worldChip.title);
  el('multiplier').textContent =
    state.lastBanked && state.settlementDone ? appraisalText.rate(state.appraisalRate) : '—';
  drawTree(upgradeGrid, state.save, (id, max) => (max ? buyMaximum(id) : buyUpgrade(id)));

  drawWorlds(el('world-list'), state.save, (index) => {
    if (index === state.save.selectedMap || index >= state.save.unlockedMaps) return;
    state.save.selectedMap = index;
    persist();
    renderBase();
  });
  const spin = el<HTMLButtonElement>('appraise-button');
  spin.disabled = appraisalBusy || state.lastBanked <= 0 || state.settlementDone;
  if (state.settlementDone && state.lastBanked > 0) spin.textContent = appraisalText.recorded;
  else if (!appraisalBusy) spin.textContent = appraisalText.appraise;
  const start = el<HTMLButtonElement>('start-button');
  start.disabled = appraisalBusy || (state.lastBanked > 0 && !state.settlementDone);
  start.innerHTML = (state.save.settings.language === 'en' ? 'Prepare expedition' : gameText.launch) + ' <span>↗</span>';
  if (state.save.rounds === 0) el('sunset').textContent = '';
  if (state.lastBanked === 0) el('earned-line').textContent = appraisalText.intro;
  renderFeaturePanels();
}

function buyUpgrade(id: UpgradeId): void {
  const level = state.save.upgrades[id];
  const definition = CONFIG.upgrades.find((item) => item.id === id)!;
  const cost = upgradeCost(id, level, deriveStats(state.save).discount);
  if (level >= definition.max || !isUnlocked(id, state.save.upgrades)) return;
  if (state.save.coins < cost) {
    showToast(gameText.missingCredits);
    return;
  }
  state.save.coins -= cost;
  state.save.upgrades[id] += 1;
  recordAchievementStat('first_purchase');
  const line = robotLine(state.save, 'purchase');
  sound.buy();
  persist();
  renderBase();
  if (line) showToast(line);
}
function buyMaximum(id: UpgradeId): void {
  if (!isUnlocked(id, state.save.upgrades)) return;
  const level = state.save.upgrades[id];
  const count = maxAffordableLevels(id, level, state.save.coins, deriveStats(state.save).discount);
  if (!count) {
    showToast(gameText.cannotBuyMore);
    return;
  }
  const spent = buyMaxCost(id, level, count, deriveStats(state.save).discount);
  state.save.coins -= spent;
  state.save.upgrades[id] += count;
  recordAchievementStat('first_purchase');
  const line = robotLine(state.save, 'purchase');
  sound.buy();
  persist();
  renderBase();
  showToast(gameText.purchased(count));
  if (line) showToast(line);
}

function appraiseCargo(): void {
  if (appraisalBusy || state.lastBanked <= 0 || state.settlementDone) return;
  appraisalBusy = true;
  skipAppraisal = false;
  el('skip-appraisal').hidden = false;
  const quote = state.save.pending;
  if (!quote) {
    appraisalBusy = false;
    return;
  }
  const stats = deriveStats(state.save, false, [], [], state.lunar);
  const result = quote.rate ?? Math.max(stats.appraisalFloor, appraisalResult(stats.appraisalLuck));
  quote.rate = result;
  persist();
  const button = el<HTMLButtonElement>('appraise-button');
  button.disabled = true;
  button.textContent = appraisalText.busy;
  const started = performance.now();
  const duration = reducedMotion ? 0 : CONFIG.appraisalDuration * 1000;
  const animate = (now: number) => {
    const t = skipAppraisal ? 1 : clamp((now - started) / Math.max(1, duration), 0, 1);
    const transient =
      CONFIG.appraisalRates[Math.floor(now / (60 + t * 120)) % CONFIG.appraisalRates.length]
        ?.multiplier ?? 1;
    el('multiplier').textContent =
      `×${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(t >= 1 ? result : transient)}`;
    if (t < 1) requestAnimationFrame(animate);
    else {
      state.appraisalRate = result;
      const reward = coinsFromScrap(
        quote.assessedUnits,
        stats.scrapValue * stats.creditsMultiplier,
        result,
      );
      state.save.coins += reward;
      state.save.prestige.creditsThisCycle += reward;
      state.save.statistics.first_appraisal = 1;
      state.save.statistics.appraisals_10 = (state.save.statistics.appraisals_10 ?? 0) + 1;
      state.save.statistics.jackpot = result === 10 ? 1 : state.save.statistics.jackpot ?? 0;
      state.save.statistics.million_credits = Math.max(state.save.statistics.million_credits ?? 0, state.save.coins);
      const line = robotLine(state.save, 'appraisal');
      state.settlementDone = true;
      state.save.pending = null;
      sound.tone(460 + result * 35, 0.32, 'triangle', 920);
      persist();
      el('earned-line').textContent = appraisalText.receipt(state.lastBanked, result, reward);
      appraisalBusy = false;
      el('skip-appraisal').hidden = true;
      renderBase();
      if (line) showToast(line);
    }
  };
  requestAnimationFrame(animate);
}

function startRound(): void {
  if (appraisalBusy || (state.lastBanked > 0 && !state.settlementDone)) {
    showToast(appraisalText.pending);
    return;
  }
  hideBase();
  el('prep-screen').hidden = true;
  el('prep-screen').classList.add('hidden');
  el('sunset').textContent = '';
  sim.start(state);
  state.endlessMode = false;
  sound.setScene(CONFIG.maps[state.save.selectedMap]!.id as 'graveyard' | 'wreckfield' | 'frostbelt', state.save.rounds + 1);
  const lunarNames = state.lunar.map((id) => LUNAR_EVENTS.find((event) => event.id === id)?.name).filter(Boolean);
  if (lunarNames.length) showToast(`Evento lunar: ${lunarNames.join(' · ')}`);
  persist();
  el('round-day').textContent = appraisalText.day(state.save.rounds + 1, state.bossId !== null);
  updateHud();
}

function openPreparation(): void {
  if (appraisalBusy || (state.lastBanked > 0 && !state.settlementDone)) {
    showToast(appraisalText.pending);
    return;
  }
  renderPreparation();
  const panel = el('prep-screen');
  panel.hidden = false;
  panel.classList.remove('hidden');
  el('prep-close').focus();
}

function renderPreparation(): void {
  const list = el('consumable-list');
  const average = state.save.recentHauls.length
    ? state.save.recentHauls.reduce((sum, haul) => sum + haul, 0) / state.save.recentHauls.length
    : 0;
  const costBase = Math.max(20, Math.ceil(average * 0.2));
  el('prep-summary').textContent = gameText.prepSummary(costBase);
  list.replaceChildren();
  for (const item of CONSUMABLES) {
    const row = document.createElement('article');
    row.className = 'consumable-card';
    const copy = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = item.name;
    const effect = document.createElement('small');
    effect.textContent = item.effect;
    const stock = document.createElement('small');
    stock.textContent = gameText.prepStock(state.save.consumables[item.id] ?? 0);
    copy.append(title, effect, stock);
    const controls = document.createElement('div');
    const price = Math.max(20, Math.ceil((costBase * item.price) / 100));
    const buy = document.createElement('button');
    buy.textContent = gameText.prepBuy(price);
    buy.disabled = (state.save.consumables[item.id] ?? 0) >= 9 || state.save.coins < price;
    buy.onclick = () => {
      state.save.coins -= price;
      state.save.consumables[item.id] = (state.save.consumables[item.id] ?? 0) + 1;
      sound.buy();
      persist();
      renderBase();
      renderPreparation();
    };
    const equip = document.createElement('button');
    const equipped = state.save.equippedConsumables.includes(item.id);
    equip.textContent = equipped ? gameText.prepUnequip : gameText.prepEquip;
    equip.disabled =
      !equipped &&
      ((state.save.consumables[item.id] ?? 0) <= 0 || state.save.equippedConsumables.length >= 2);
    equip.setAttribute('aria-pressed', String(equipped));
    equip.onclick = () => {
      state.save.equippedConsumables = equipped
        ? state.save.equippedConsumables.filter((id) => id !== item.id)
        : [...state.save.equippedConsumables, item.id];
      persist();
      renderPreparation();
    };
    controls.append(buy, equip);
    row.append(copy, controls);
    list.append(row);
  }
  el<HTMLButtonElement>('prep-launch').textContent = state.save.equippedConsumables.length
    ? gameText.prepLaunchWith(state.save.equippedConsumables.length)
    : gameText.prepLaunch;
}

function frame(now: number): void {
  const frameDelta = Math.min(CONFIG.maxFrameDelta, (now - previous) / 1000);
  previous = now;
  if (!document.hidden && state.mode === 'round' && !state.paused) {
    accumulator += frameDelta;
    while (accumulator >= CONFIG.fixedStep && state.mode === 'round') {
      const alreadySpawned = state.bossSpawned;
      const fighting = state.bossId !== null;
      sim.tick(state, CONFIG.fixedStep);
      for (const event of sim.events) {
        if (event === 'endless_wave') { showToast(`Oleada ${state.endlessWave} · ${Math.ceil(state.time)} s · Respiro recuperado.`); sound.tone(180 + state.endlessWave * 7, .3, 'triangle', 360 + state.endlessWave * 8); persist(); }
      else if (event === 'endless_end') showToast(`Modo infinito terminado · Récord de ${state.save.endless.bestWave[CONFIG.maps[state.save.selectedMap]!.id] ?? 0} oleadas.`);
        else if (event === 'eclipse') sound.tone(110, 0.4, 'sine', 330);
        else if (event === 'pickup') sound.pickup();
        else if (event === 'launch') sound.tone(340, 0.1, 'triangle', 530);
        else if (event === 'hazard_warning') showToast(flightText.hostileIncoming);
        else if (event === 'hit_taken') {
          sound.impact(false);
          if (state.save.settings.fx.flashes && performance.now() - lastFlashTime >= 1000 / 3) { impactFlash = Math.max(impactFlash, 0.2); lastFlashTime = performance.now(); }
        } else if (event === 'hostile_destroyed') { sound.impact(true); recordAchievementStat('hostile_10'); }
        else if (event === 'boss_dash_warning') showToast(flightText.bossDashWarning);
        else if (event === 'gust_warning') {
          showToast(flightText.gustWarning);
          sound.tone(310, 0.1, 'sine', 180);
        } else if (event === 'relic_offer') showRelicChoice();
        else if (event === 'relic_pickup') sound.tone(520, 0.16, 'sine', 840);
        else if (event === 'pulse') sound.tone(86, 0.22, 'sine', 210);
        else if (event === 'pulse_denied') sound.tone(170, 0.05, 'sine', 130);
        else if (event === 'storm') sound.tone(72, 0.35, 'triangle', 150);
        else if (event === 'breakdown') sound.tone(92, 0.5, 'sawtooth', 54);
        else sound.impact(event === 'crit');
      }
      if (!alreadySpawned && state.bossSpawned)
        showToast(flightText.arrival(CONFIG.maps[state.save.selectedMap]!.boss));
      if (fighting && state.mode !== 'round' && state.bossId === null)
        showToast(flightText.retreat);
      accumulator -= CONFIG.fixedStep;
    }
    impactFlash = Math.max(0, impactFlash - frameDelta);
    updateHud();
    if (isBaseMode()) {
      state.lastBanked = state.scrap;
      state.save.pending =
        state.scrap > 0
          ? { units: state.scrap, assessedUnits: state.assessedUnits, rate: null }
          : null;
      if (state.endlessMode === false) {
        state.save.statistics.first_expedition = (state.save.statistics.first_expedition ?? 0) + 1;
        state.save.statistics.break_100 = (state.save.statistics.break_100 ?? 0) + state.breakCount;
        state.save.statistics.scrap_5000 = (state.save.statistics.scrap_5000 ?? 0) + state.scrap;
        state.save.statistics.combo_25 = Math.max(state.save.statistics.combo_25 ?? 0, state.combo.points);
        state.save.statistics.combo_50 = Math.max(state.save.statistics.combo_50 ?? 0, state.combo.points);
        state.save.statistics.days_25 = state.save.rounds;
        state.save.statistics.events_1 = (state.save.statistics.events_1 ?? 0) + Number(state.lunar.length > 0);
        for (const id of state.lunar) state.save.statistics[`event_${id}`] = 1;
        state.save.statistics.events_8 = Object.keys(state.save.statistics).filter((key) => key.startsWith('event_')).length;
        state.save.statistics.million_credits = Math.max(state.save.statistics.million_credits ?? 0, state.save.coins);
      }
      state.settlementDone = !state.save.pending;
      state.appraisalRate = 1;
      persist();
      const completedContracts = [
        ...progressCommissions(state.save, 'collect', state.pickupCount),
        ...progressCommissions(state.save, 'break', state.breakCount),
        ...(state.bossDefeatedThisRun ? progressCommissions(state.save, 'boss') : []),
        ...(state.combo.points > 0 ? progressCommissions(state.save, 'combo', state.combo.points) : []),
        ...(state.damageTakenThisRun <= 0 ? progressCommissions(state.save, 'survive') : []),
        ...progressCommissions(state.save, 'world'),
      ];
      if (completedContracts.length) {
        showToast(`${completedContracts.length} encargo${completedContracts.length > 1 ? 's' : ''} completado${completedContracts.length > 1 ? 's' : ''}.`);
        const robot = robotLine(state.save, 'commission');
        if (robot) showToast(robot);
      }
      state.save.statistics.client_trust = Math.max(0, ...Object.values(state.save.commissions.trust));
      state.save.statistics.encyclopedia_10 = Math.max(state.save.statistics.encyclopedia_10 ?? 0, state.save.relicsSeen.length);
      if (state.bossDefeatedThisRun) {
        const robot = robotLine(state.save, 'boss');
        if (robot) showToast(robot);
      }
      const visitor = advanceVisitor(state.save, state.save.rounds);
      if (visitor) showToast(robotLine(state.save, 'visitor') ?? `Ha llegado ${visitorNamesFor(visitor)}.`);
      const advice = robotAdvice(state.save);
      if (advice) showToast(advice);
      persist();
      selectTab(state.scrap > 0 ? 'capsule' : 'tree');
      const breakdown = sim.events.includes('breakdown');
      const retainedPercent = Math.round(CONFIG.collision.breakdownKeep * 100);
      el('earned-line').textContent = breakdown
        ? flightText.breakdown(state.save.rounds, state.lastBanked, retainedPercent)
        : appraisalText.intro;
      showBase();
      if (state.save.endless.active === null) state.endlessMode = false;
      el('sunset').textContent = breakdown
        ? flightText.breakdown(state.save.rounds, state.lastBanked, retainedPercent)
        : appraisalText.sunset(state.save.rounds);
    }
  }
  renderWorld(now);
  if (state.mode === 'base') drawAmbientShip(now);
}

let fatalShown = false;
function showRuntimeError(error: unknown): void {
  console.error(error);
  if (fatalShown) return;
  fatalShown = true;
  el('runtime-error-copy').textContent = appraisalText.internalError;
  el('runtime-error').hidden = false;
}
/** El bucle nunca debe morir: un error en un fotograma se registra y el siguiente se programa igualmente. */
function renderFrame(now: number): void {
  try {
    frame(now);
  } catch (error) {
    showRuntimeError(error);
  } finally {
    requestAnimationFrame(renderFrame);
  }
}

const isBaseMode = (): boolean => state.mode === 'base';

function drawAmbientShip(now: number): void {
  const x = logicalWidth * 0.53 + Math.sin(now * 0.00032) * 10;
  const y = logicalHeight * 0.56 + Math.sin(now * 0.0007) * 5;
  const stage = baseStage(state.save);
  ctx.save();
  ctx.translate(x - 70, y + 22);
  ctx.strokeStyle = 'rgba(126, 158, 211, .34)'; ctx.fillStyle = 'rgba(36, 57, 103, .32)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-50, -22, 100, 44, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PALETTE.mint; ctx.beginPath(); ctx.arc(-36, -10, 3 + Math.sin(now * .002) * 0.5, 0, Math.PI * 2); ctx.fill();
  if (stage >= 2) { ctx.strokeStyle = 'rgba(126, 158, 211, .55)'; ctx.beginPath(); ctx.moveTo(-25,-22); ctx.lineTo(-34,-43); ctx.moveTo(20,-22); ctx.lineTo(32,-40); ctx.moveTo(-20,22); ctx.lineTo(24,22); ctx.stroke(); }
  if (stage >= 3) { ctx.fillStyle = 'rgba(116, 210, 220, .45)'; ctx.fillRect(-18,-16,34,32); ctx.strokeRect(-18,-16,34,32); ctx.fillRect(48,-6,32,12); }
  if (stage >= 4) { ctx.beginPath(); ctx.ellipse(0,0,64,43,now*.00015,0,Math.PI*2); ctx.stroke(); }
  if (stage >= 5) { ctx.fillStyle = 'rgba(126, 158, 211, .4)'; ctx.fillRect(-8,-48,16,24); ctx.fillStyle = 'rgba(129, 210, 167, .6)'; ctx.fillRect(22,-12,16,24); }
  if (stage >= 6) { ctx.strokeStyle = 'rgba(123, 241, 202, .4)'; ctx.beginPath(); ctx.arc(0,0,78,now*.0002,now*.0002+Math.PI*1.25); ctx.stroke(); }
  if (state.save.cosmetics.includes('ghost_sticker')) { ctx.fillStyle = PALETTE.lilac; ctx.beginPath(); ctx.arc(27,0,8,Math.PI,0); ctx.lineTo(35,7); ctx.lineTo(31,5); ctx.lineTo(27,8); ctx.lineTo(23,5); ctx.lineTo(19,7); ctx.closePath(); ctx.fill(); ctx.fillStyle = PALETTE.space; ctx.fillRect(23,-1,2,2); ctx.fillRect(29,-1,2,2); }
  if (state.save.cosmetics.includes('ghost_sticker')) { ctx.fillStyle = PALETTE.lilac; ctx.beginPath(); ctx.arc(27,0,8,Math.PI,0); ctx.lineTo(35,7); ctx.lineTo(31,5); ctx.lineTo(27,8); ctx.lineTo(23,5); ctx.lineTo(19,7); ctx.closePath(); ctx.fill(); ctx.fillStyle = PALETTE.space; ctx.fillRect(23,-1,2,2); ctx.fillRect(29,-1,2,2); }
  ctx.restore();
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
  ctx.save(); ctx.translate(x - 110, y + 53); ctx.fillStyle = '#87d8c0'; ctx.strokeStyle = '#1c3954'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-10,-8,20,16,5); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#101a38'; ctx.fillRect(-5,-4,3,3); ctx.fillRect(2,-4,3,3); ctx.strokeStyle='#ffcf79'; ctx.beginPath(); ctx.moveTo(0,-8); ctx.lineTo(Math.sin(now*.002)*4,-16); ctx.stroke(); ctx.restore();
}

trackPointer(
  window,
  (x, y) => {
    Object.assign(
      state.pointer,
      pointerToCanvas(x, y, canvas.getBoundingClientRect(), logicalWidth, logicalHeight),
      { inside: true, moved: true },
    );
  },
  () => {
    state.pointer.inside = false;
  },
);
window.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || state.mode !== 'round') return;
  if (event.target instanceof Element && event.target.closest('button,a,input,select,[data-file]'))
    return;
  sim.requestPulse(state);
});
window.addEventListener(
  'pointerdown',
  () => {
    if (!audioStarted) {
      audioStarted = true;
      sound.tone(280, 0.1, 'sine', 360);
      sound.startMusic('base', state.save.rounds + 1);
    }
  },
  { once: true },
);
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  accumulator = 0;
  previous = performance.now();
  if (document.hidden) sound.stopMusic();
  else sound.startMusic(state.mode === 'round' ? CONFIG.maps[state.save.selectedMap]!.id as 'graveyard' | 'wreckfield' | 'frostbelt' : 'base', state.save.rounds + 1);
});
el('start-button').addEventListener('click', openPreparation);
el('prep-launch').addEventListener('click', startRound);
el('prep-close').addEventListener('click', () => {
  el('prep-screen').hidden = true;
  el('prep-screen').classList.add('hidden');
  el<HTMLButtonElement>('start-button').focus();
});
el('skip-appraisal').onclick = () => {
  skipAppraisal = true;
};
el('appraise-button').addEventListener('click', appraiseCargo);
el('relic-discard').addEventListener('click', () => {
  sim.resolveRelicOffer(state, null);
  el('relic-choice').hidden = true;
  el('relic-choice').classList.add('hidden');
});
const menu = el('main-menu');
function openMenu() {
  menu.hidden = false;
  baseScreen.classList.add('hidden');
  document.body.classList.add('in-menu');
  el('menu-play').focus();
}
const stationTabs = ['tree', 'capsule', 'worlds', 'prestige', 'commissions', 'visitor', 'fleet', 'robot', 'almanac', 'achievements', 'archive', 'endless', 'workshop'] as const;
const stationLabels: Record<(typeof stationTabs)[number], string> = {
  tree: 'Árbol', capsule: appraisalText.tab, worlds: 'Mundos', prestige: 'Prestigio', commissions: 'Encargos', visitor: 'Visitante', fleet: 'Flota', robot: 'Tuerca', almanac: 'Almanaque',
  achievements: 'Logros', archive: 'Archivo', endless: 'Infinito', workshop: 'Taller',
};
const visitorNamesFor = (id: string) => ({ merchant: 'un mercader errante', collector: 'un coleccionista', mechanic: 'un mecánico viajero', inspector: 'un inspector', ghost: 'el chatarrero fantasma' })[id] ?? 'un visitante';
const tabsElement = document.querySelector<HTMLElement>('.station-tabs')!;
const featurePanels = document.createElement('div');
featurePanels.id = 'feature-panels';
for (const key of stationTabs.slice(3)) {
  const tab = document.createElement('button');
  tab.type = 'button'; tab.id = `${key}-tab`; tab.setAttribute('role', 'tab'); tab.setAttribute('aria-controls', `${key}-panel`); tab.setAttribute('aria-selected', 'false'); tab.tabIndex = -1; tab.textContent = stationLabels[key];
  tabsElement.append(tab);
  const panel = document.createElement('section');
  panel.id = `${key}-panel`; panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', tab.id); panel.hidden = true;
  featurePanels.append(panel);
}
document.querySelector('.base-footer')!.before(featurePanels);
function selectTab(tab: (typeof stationTabs)[number]) {
  for (const key of stationTabs) {
    const selected = key === tab;
    el(key + '-tab').setAttribute('aria-selected', String(selected));
    el(key + '-tab').tabIndex = selected ? 0 : -1;
    el(key + '-panel').hidden = !selected;
  }
  if (tab === 'tree')
    requestAnimationFrame(() =>
      upgradeGrid.querySelector<HTMLButtonElement>('[data-tree-center]')?.click(),
    );
}
for (const key of stationTabs) {
  const tab = el(key + '-tab');
  tab.onclick = () => selectTab(key);
  tab.onkeydown = (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const delta = e.key === 'ArrowRight' ? 1 : -1;
    let index = (stationTabs.indexOf(key) + delta + stationTabs.length) % stationTabs.length;
    if (e.key === 'Home') index = 0;
    if (e.key === 'End') index = stationTabs.length - 1;
    const next = stationTabs[index]!;
    selectTab(next);
    el(next + '-tab').focus();
  };
}
function renderFeaturePanels(): void {
  const panel = (id: string) => document.getElementById(`${id}-panel`)!;
  const makeCard = (parent: HTMLElement, title: string, detail: string, action?: { label: string; run: () => void; disabled?: boolean }) => {
    const card = document.createElement('article'); card.className = 'feature-card';
    const heading = document.createElement('strong'); heading.textContent = title;
    const copy = document.createElement('p'); copy.textContent = detail;
    card.append(heading, copy);
    if (action) { const button = document.createElement('button'); button.textContent = action.label; button.disabled = !!action.disabled; button.onclick = action.run; card.append(button); }
    parent.append(card);
  };
  const prestige = panel('prestige'); prestige.replaceChildren();
  const gain = coresEarned(state.save);
  const worldTwoBoss = CONFIG.maps[1]?.id;
  const canRecycle = !!worldTwoBoss && state.save.defeatedBosses.includes(worldTwoBoss) && gain > 0;
  const nextMilestone = CONFIG.prestige.milestones.find((milestone) => milestone > state.save.prestige.cores);
  makeCard(prestige, 'Reciclar la estación', `Núcleos: ${state.save.prestige.cores} (+${gain} disponibles) · Reinicios: ${state.save.prestige.resets} · Bonificación permanente: +${Math.round((prestigeMultiplier(state.save) - 1) * 100)} % créditos. ${nextMilestone ? `Próximo hito: ${nextMilestone} núcleos.` : 'Todos los hitos alcanzados.'}`, { label: !worldTwoBoss || !state.save.defeatedBosses.includes(worldTwoBoss) ? 'Derrota al jefe del mundo 2' : gain ? `Reciclar por ${gain} núcleo${gain === 1 ? '' : 's'}` : 'Reúne más créditos en este ciclo', disabled: !canRecycle, run: () => {
    if (!window.confirm(`¿Reciclar la estación y obtener ${gain} núcleos? Se reiniciarán las mejoras y mundos.`)) return;
    const recycled = recycleStation(state.save, `recycle-${state.save.prestige.resets + 1}-${state.save.prestige.creditsThisCycle}`);
    if (!recycled) return;
    Object.assign(state, newGameState(recycled)); persist(); renderBase(); showToast(robotLine(state.save, 'prestige') ?? 'La estación inicia un nuevo ciclo.');
  }});
  const shop = document.createElement('div'); shop.className = 'feature-grid'; prestige.append(shop);
  for (const item of PRESTIGE_SHOP) makeCard(shop, item.name, `Nivel ${state.save.prestige.shop[item.id]} · Coste ${item.cost} núcleos`, { label: 'Mejorar', disabled: state.save.prestige.shop[item.id] >= item.max || state.save.prestige.cores - state.save.prestige.spentCores < item.cost, run: () => { if (buyPrestigeShop(state.save, item.id)) { persist(); renderBase(); } } });

  const commissions = panel('commissions'); ensureCommissions(state.save, state.save.rounds + 1); commissions.replaceChildren();
  const intro = document.createElement('p'); intro.textContent = `Clientes recurrentes · confianza 0–5 · renovación en el día lunar ${state.save.commissions.nextRefreshDay}.`; commissions.append(intro);
  for (const contract of state.save.commissions.active) {
    const client = CLIENTS.find((item) => item.id === contract.clientId)!;
    const objective = ({ collect: 'Recoge piezas', break: 'Rompe objetos', boss: 'Derrota un jefe', combo: 'Alcanza una racha', survive: 'Completa sin recibir daño', world: 'Completa una expedición' } as Record<string, string>)[contract.objective] ?? contract.objective;
    makeCard(commissions, `${client.name}: ${client.voice}`, `${objective} · ${contract.progress}/${contract.target} · recompensa ${contract.reward} créditos · confianza ${state.save.commissions.trust[client.id] ?? 0}/5${contract.completed ? ' · COMPLETADO' : ''}`);
  }

  const visitorPanel = panel('visitor'); visitorPanel.replaceChildren();
  const visitorNames: Record<string, string> = { merchant: 'Mercader errante', collector: 'Coleccionista', mechanic: 'Mecánico viajero', inspector: 'Inspector', ghost: 'Chatarrero fantasma' };
  if (!state.save.visitor) makeCard(visitorPanel, 'Sin visitantes', 'La estación mantiene abierto su mercado habitual. Quizá llegue alguien tras otra expedición.');
  else {
    makeCard(visitorPanel, visitorNames[state.save.visitor.id] ?? 'Visitante', `Se quedará ${state.save.visitor.daysLeft} días lunares. ${state.save.visitor.id === 'ghost' ? '“Las piezas siempre encuentran el camino de vuelta.”' : 'Ha traído algunas ofertas.'}`);
    for (const offer of state.save.visitor.offers) {
      const item = CONSUMABLES.find((entry) => entry.id === offer.id);
      if (item) makeCard(visitorPanel, item.name, `${item.effect} · ${offer.price} créditos`, { label: 'Comprar', disabled: state.save.coins < offer.price || state.save.consumables[offer.id]! >= 9, run: () => { state.save.coins -= offer.price; state.save.consumables[offer.id] += 1; persist(); renderBase(); } });
      else if (offer.id === 'collector_bounty') makeCard(visitorPanel, 'Venta de pieza repetida', 'El coleccionista paga por una reliquia que ya registraste.', { label: `Cobrar ${offer.price} créditos`, run: () => { state.save.coins += offer.price; state.save.prestige.creditsThisCycle += offer.price; state.save.visitor!.offers = state.save.visitor!.offers.filter((entry) => entry.id !== offer.id); persist(); renderBase(); } });
      else if (offer.id === 'inspector_contract') makeCard(visitorPanel, 'Encargo de inspección', 'Derrota a un jefe en una expedición. Sustituye el encargo menos avanzado.', { label: 'Aceptar encargo especial', run: () => { const replace = state.save.commissions.active.reduce((least, entry, index, list) => entry.progress / entry.target < list[least]!.progress / list[least]!.target ? index : least, 0); state.save.commissions.active[replace] = { id: `inspector-${state.save.rounds + 1}`, clientId: 'vega', objective: 'boss', target: 1, progress: 0, reward: offer.price, trustReward: 2, completed: false }; state.save.visitor!.offers = state.save.visitor!.offers.filter((entry) => entry.id !== offer.id); persist(); renderBase(); } });
      else if (offer.id === 'ghost_sticker') makeCard(visitorPanel, 'Pegatina espectral', 'Un adorno raro para la base. El fantasma insiste en que no está embrujado.', { label: 'Aceptar regalo', run: () => { if (!state.save.cosmetics.includes('ghost_sticker')) state.save.cosmetics.push('ghost_sticker'); state.save.visitor!.offers = state.save.visitor!.offers.filter((entry) => entry.id !== offer.id); persist(); renderBase(); } });
    }
    if (state.save.visitor.id === 'mechanic') makeCard(visitorPanel, 'Descuento de taller', 'El mecánico reduce un 25 % el coste de las mejoras mientras se quede.');
  }

  const fleet = panel('fleet'); fleet.replaceChildren();
  const droneDefs = [
    ['collector', 'Recolector', 'drone_1', 'Recoge fragmentos y reliquias cercanos.'], ['gunner', 'Artillero', 'drone_gunner', 'Golpea objetivos con parte del daño del gancho.'], ['magnet', 'Imantador', 'drone_magnet', 'Atrae piezas cada diez segundos.'], ['repair', 'Reparador', 'drone_repair', 'Repara el casco y puede salvarte una vez.'], ['shield', 'Escudo', 'drone_shield', 'Absorbe impactos hostiles y regenera cargas.'],
  ] as const;
  const capacity = droneCapacity(state);
  const capLine = document.createElement('p'); capLine.textContent = `Drones seleccionados: ${state.save.droneFleet.length}/${capacity} · máximo absoluto 6.`; fleet.append(capLine);
  for (const [type, name, unlock, description] of droneDefs) {
    const enabled = state.save.upgrades[unlock] > 0;
    const active = state.save.droneFleet.includes(type);
    makeCard(fleet, name, enabled ? description : `Bloqueado: compra ${unlock} en el árbol de automatización.`, { label: active ? 'Retirar de la flota' : 'Añadir a la flota', disabled: !enabled || (!active && state.save.droneFleet.length >= capacity), run: () => { state.save.droneFleet = active ? state.save.droneFleet.filter((item) => item !== type) : [...state.save.droneFleet, type]; state.save.statistics.drone_fleet = state.save.droneFleet.length; persist(); renderBase(); } });
  }

  const robot = panel('robot'); robot.replaceChildren();
  makeCard(robot, 'Tuerca · robot compañero', `Afinidad ${state.save.robot.affinity}/1000. “${state.save.robot.seen.at(-1) ?? 'Los tornillos están en orden.'}”`);
  const mode = document.createElement('label'); mode.className = 'feature-card'; mode.textContent = 'Frecuencia de consejos ';
  const select = document.createElement('select'); for (const [value, label] of [['normal','Normales'],['few','Pocos'],['none','Ninguno']]) { const option = document.createElement('option'); option.value = value; option.textContent = label; option.selected = state.save.robot.adviceMode === value; select.append(option); }
  select.onchange = () => { state.save.robot.adviceMode = select.value as typeof state.save.robot.adviceMode; persist(); }; mode.append(select); robot.append(mode);
  makeCard(robot, state.save.robot.silenced ? 'Pitidos silenciados' : 'Pitidos activos', 'El texto siempre acompaña a las reacciones.', { label: state.save.robot.silenced ? 'Activar pitidos' : 'Silenciar pitidos', run: () => { state.save.robot.silenced = !state.save.robot.silenced; persist(); renderBase(); } });

  const achievementPanel = panel('achievements'); achievementPanel.replaceChildren();
  const granted = grantAchievements(state.save.statistics, state.save.achievements);
  if (granted.newlyUnlocked.length) {
    state.save.achievements = granted.unlocked;
    state.save.cosmetics = [...new Set([...state.save.cosmetics, ...granted.rewards])];
    persist();
  }
  const categories = [...new Set(ACHIEVEMENTS.map((item) => item.category))];
  for (const category of categories) {
    const section = document.createElement('section'); section.className = 'achievement-category';
    const heading = document.createElement('h3'); heading.textContent = category; section.append(heading);
    const grid = document.createElement('div'); grid.className = 'feature-grid';
    for (const item of ACHIEVEMENTS.filter((entry) => entry.category === category)) {
      const unlocked = state.save.achievements.includes(item.id);
      const progress = Math.min(item.gte ?? 1, state.save.statistics[item.stat ?? ''] ?? 0);
      const detail = item.secret && !unlocked ? 'Meta secreta · encuentra la pista durante tus expediciones.' : `${item.description} · ${progress}/${item.gte ?? 1}${unlocked ? ' · Desbloqueado' : ''}`;
      makeCard(grid, unlocked || !item.secret ? item.description : 'Logro desconocido', `${detail} · Recompensa: ${item.reward}`, unlocked ? { label: 'Equipar aspecto', run: () => { const kind = item.reward.split('_')[0]; if (kind === 'paint') state.save.ship.cosmetics.paint = item.reward; else if (kind === 'trail') state.save.ship.cosmetics.trail = item.reward; else if (kind === 'decal') state.save.ship.cosmetics.decal = item.reward; else if (kind === 'skin') state.save.ship.cosmetics.skin = item.reward; state.save.cosmetics = [...new Set([...state.save.cosmetics, item.reward])]; persist(); renderBase(); } } : undefined);
    }
    section.append(grid); achievementPanel.append(section);
  }

  const archive = panel('archive'); archive.replaceChildren();
  const logs = [
    ['graveyard','Diario · Café frío','Día 212. El café se me enfría con las alarmas. Dejé una taza en el panel solar 4. Si alguien la encuentra: sigue tibia, o eso me gusta pensar.','Diary · Cold coffee','Day 212. The alarms keep cooling my coffee. I left a cup on solar panel 4. If you find it: it is still warm, or so I like to think.'],
    ['graveyard','Nota técnica · Núcleo de cometa','Núcleo estable. No lo laves con agua. Aunque, ahora que lo pienso, a la Dra. Vega le encantaría verlo.','Technical note · Comet core','Core stable. Do not wash with water. Now that I think of it, Dr. Vega would love to see it.'],
    ['graveyard','Carta · Una tarde bonita','Querido salvador de recuerdos: el panel llegó a mis manos. Brilla igual que el primer día. Gracias por la tarde más bonita del año.','Letter · A lovely afternoon','Dear keeper of memories: the panel made it to me. It shines just like the first day. Thank you for the loveliest afternoon of the year.'],
    ['wreckfield','Manual · Tornillos de repuesto','Si el casco vibra, aprieta el tornillo azul. Si no encuentras el azul, prueba el que no se ha escapado.','Manual · Spare bolts','If the hull rattles, tighten the blue bolt. If you cannot find the blue one, try the one that has not escaped.'],
    ['wreckfield','Diario · La canción del motor','La radio encontró una canción entre dos tormentas. La grabé tres veces; las tres versiones suenan como una tetera.','Diary · Engine song','The radio found a song between two storms. I recorded it three times; all three sound like a kettle.'],
    ['wreckfield','Carta · El panel solar','El panel llegó entero. Le puse una pegatina para que sepa que volvió a casa.','Letter · The solar panel','The panel arrived in one piece. I put a sticker on it so it knows it made it home.'],
    ['frostbelt','Nota · Hielo paciente','El hielo no guarda secretos; los conserva. La diferencia parece pequeña hasta que encuentras una foto dentro.','Note · Patient ice','Ice does not keep secrets; it preserves them. The difference seems small until you find a photograph inside.'],
    ['frostbelt','Diario · La última guardia','La última guardia terminó sin alarmas. Nadie supo qué hacer con tanto silencio, así que pusimos agua para el té.','Diary · Last watch','The last watch ended without alarms. Nobody knew what to do with all that quiet, so we put the kettle on.'],
    ['frostbelt','Carta · A quien venga después','Si la estación vuelve a encenderse, deja una luz en la ventana. Alguien estará buscando el camino.','Letter · To whoever comes next','If the station lights up again, leave a lamp in the window. Someone will be trying to find their way.'],
    ['graveyard','Registro de jefe · El Chatarrero','Reparaba cada antena que encontraba. Decía que el cielo era una radio enorme y que algún día contestaría.','Boss record · The Scrapper','He repaired every antenna he found. He said the sky was one enormous radio and that one day it would answer.'],
    ['wreckfield','Registro de jefe · Reina Óxido','Nadie le contó que la flota había partido. Aun así, guardó una silla vacía para cada tripulante.','Boss record · Rust Queen','No one told her the fleet had left. Still, she kept an empty chair for every crew member.'],
    ['frostbelt','Registro de jefe · Coloso de Escarcha','En su núcleo quedaba un mapa dibujado a mano. El camino de vuelta estaba marcado con una estrella.','Boss record · Frost Colossus','A hand-drawn map remained in its core. The way home was marked with a star.'],
  ] as const;
  const archiveNote = document.createElement('p'); archiveNote.textContent = 'Archivo de salvamento · Historias cortas de objetos que todavía recuerdan a alguien.'; archive.append(archiveNote);
  for (const [world, title, bodyEs, titleEn, bodyEn] of logs) {
    const id = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const worldIndex = CONFIG.maps.findIndex((map) => map.id === world);
    const unlocked = worldIndex <= state.save.unlockedMaps - 1 || title.includes('Registro de jefe') && state.save.defeatedBosses.includes(world);
    if (!unlocked) continue;
    const button = document.createElement('button'); button.className = 'feature-card archive-entry'; button.setAttribute('aria-expanded', String(state.save.logsRead.includes(id)));
    const heading = document.createElement('strong'); heading.textContent = state.save.settings.language === 'en' ? titleEn : title;
    const text = document.createElement('p'); text.textContent = state.save.settings.language === 'en' ? bodyEn : bodyEs;
    button.append(heading, text); button.onclick = () => { if (!state.save.logsRead.includes(id)) state.save.logsRead.push(id); state.save.statistics.logs_10 = state.save.logsRead.length; state.save.statistics.logs_30 = state.save.logsRead.length; persist(); renderBase(); };
    archive.append(button);
  }
  archive.replaceChildren(archiveNote);
  for (const log of SALVAGE_LOGS.filter((entry) => state.save.logsUnlocked.includes(entry.id))) {
    const button = document.createElement('button'); button.className = 'feature-card archive-entry'; button.setAttribute('aria-expanded', String(state.save.logsRead.includes(log.id)));
    const heading = document.createElement('strong'); heading.textContent = `${state.save.logsRead.includes(log.id) ? '' : 'NUEVO · '}${state.save.settings.language === 'en' ? log.title.en : log.title.es}`;
    const text = document.createElement('p'); text.textContent = state.save.settings.language === 'en' ? log.text.en : log.text.es;
    const label = document.createElement('small'); label.textContent = `${log.world} · ${log.tag}`;
    button.append(heading, text, label); button.onclick = () => { if (!state.save.logsRead.includes(log.id)) state.save.logsRead.push(log.id); state.save.statistics.logs_10 = state.save.logsRead.length; state.save.statistics.logs_30 = state.save.logsRead.length; persist(); renderBase(); };
    archive.append(button);
  }
  if (!state.save.logsUnlocked.some((id) => SALVAGE_LOGS.some((log) => log.id === id))) makeCard(archive, 'Sin registros nuevos', 'Rompe chatarra especial para recuperar diarios, manuales, cartas y notas.');

  const endless = panel('endless'); endless.replaceChildren();
  const infiniteUnlocked = isEndlessUnlocked(state.save.defeatedBosses);
  makeCard(endless, 'Modo infinito', infiniteUnlocked ? `Oleada récord: ${Math.max(0, ...Object.values(state.save.endless.bestWave))}. Una expedición continua, con oleadas de 45 segundos, curación entre oleadas y jefes cada cinco.` : 'Desbloquea al derrotar al jefe de Naufragios.');
  for (const [index, map] of CONFIG.maps.entries()) {
    const active = state.save.endless.active?.mapId === map.id ? state.save.endless.active : null;
    makeCard(endless, map.name, `Récord: ${state.save.endless.bestWave[map.id] ?? 0} oleadas${active ? ` · Partida guardada: oleada ${active.wave}` : ''}`, infiniteUnlocked ? { label: active ? 'Continuar partida' : 'Jugar aquí', disabled: state.save.collisionDamage === 'off', run: () => {
      state.save.selectedMap = index;
      const seed = active?.seed ?? state.save.rounds + 1;
      sim.setRandom(seededRandom(seed));
      sim.start(state);
      state.endlessMode = true;
      state.endlessWave = active?.wave ?? 1;
      state.roundDuration = endlessWave(state.endlessWave).seconds;
      state.time = state.roundDuration;
      if (active) { state.ship.hull = Math.min(state.ship.maxHull, active.hull); state.scrap = active.loot; }
      state.save.endless.active = { mapId: map.id, wave: state.endlessWave, hull: state.ship.hull, loot: state.scrap, seed };
      sound.setScene('boss', state.save.rounds + 1); hideBase(); persist(); updateHud();
    } } : undefined);
  }
  if (state.save.collisionDamage === 'off') makeCard(endless, 'Daño por choque requerido', 'El modo infinito necesita daño de colisión activo para contar récords.');

  const workshop = panel('workshop'); workshop.replaceChildren();
  const blueprints = document.createElement('p'); blueprints.textContent = `Planos disponibles: ${state.save.ship.blueprints} · Las piezas compradas se conservan incluso al reciclar la estación.`; workshop.append(blueprints);
  const preview = document.createElement('canvas'); preview.width = 200; preview.height = 240; preview.className = 'ship-preview';
  const previewContext = preview.getContext('2d'); if (previewContext) { previewContext.translate(100, 120); previewContext.scale(1.7, 1.7); drawShipArt(previewContext, state.save.ship.equipped, state.save.ship.cosmetics); }
  workshop.append(preview);
  const partNames: Record<ShipPartId, string> = { hull: 'Casco', wings: 'Alas', engine: 'Motor', cockpit: 'Cabina', hook: 'Cabezal del gancho' };
  for (const part of SHIP_PART_IDS) {
    const group = document.createElement('section'); group.className = 'feature-card'; const title = document.createElement('h3'); title.textContent = `${partNames[part]} · T${state.save.ship.equipped[part]} ${SHIP_TIER_NAMES[state.save.ship.equipped[part] - 1]}`; group.append(title);
    for (let tier = 2; tier <= 6; tier++) {
      const tierValue = tier as 2 | 3 | 4 | 5 | 6;
      const owned = state.save.ship.owned[part].includes(tier);
      const requiredBoss = tier <= 4 ? CONFIG.maps[tier - 2]?.id : null;
      const unlocked = tier === 2 ? state.save.defeatedBosses.includes(CONFIG.maps[0]!.id) : tier === 3 ? state.save.defeatedBosses.includes(CONFIG.maps[1]!.id) : tier === 4 ? state.save.defeatedBosses.includes(CONFIG.maps[2]!.id) : tier === 5 ? state.save.prestige.resets >= 1 : state.save.prestige.resets >= 3;
      const cost = SHIP_TIER_COST[tier]!; const planCost = SHIP_TIER_BLUEPRINTS[tier]!;
      const button = document.createElement('button'); button.className = 'workshop-tier'; button.textContent = owned ? `T${tier} · ${SHIP_TIER_NAMES[tier - 1]} · ${state.save.ship.equipped[part] === tier ? 'Equipado' : 'Equipar'}` : `Comprar T${tier} · ${cost.toLocaleString('es-ES')} ◈ · ${planCost} planos`;
      button.disabled = !owned && (!unlocked || state.save.coins < cost || state.save.ship.blueprints < planCost);
      if (owned && state.save.ship.equipped[part] === tier) button.disabled = true;
      button.title = owned ? 'Pieza poseída' : requiredBoss ? `Requiere derrotar a ${CONFIG.maps[tier - 2]?.boss ?? 'el jefe correspondiente'}` : tier >= 5 ? `Requiere ${tier === 5 ? 'reciclar una vez' : 'reciclar tres veces'}` : 'Bloqueada';
      button.onclick = () => {
        if (owned) state.save.ship.equipped[part] = tierValue;
        else { state.save.coins -= cost; state.save.ship.blueprints -= planCost; state.save.ship.owned[part].push(tier); }
        state.save.statistics.hull_t4 = Math.max(state.save.statistics.hull_t4 ?? 0, part === 'hull' && owned ? tier : 0);
        state.save.statistics.part_t6 = Math.max(state.save.statistics.part_t6 ?? 0, owned ? tier : 0);
        state.save.statistics.full_set = Number(Object.values(state.save.ship.equipped).every((value) => value === state.save.ship.equipped.hull && value > 1));
        persist(); renderBase();
      };
      group.append(button);
    }
    workshop.append(group);
  }
  for (let index = 0; index < 3; index++) {
    makeCard(workshop, `Configuración ${index + 1}`, 'Guarda el equipo actual o carga una configuración guardada.', { label: 'Guardar configuración', run: () => { state.save.ship.loadouts[index] = { ...state.save.ship.equipped }; persist(); renderBase(); } });
    const card = workshop.lastElementChild as HTMLElement;
    const apply = document.createElement('button'); apply.textContent = 'Equipar configuración'; apply.disabled = SHIP_PART_IDS.some((part) => !state.save.ship.owned[part].includes(state.save.ship.loadouts[index]![part]));
    apply.onclick = () => { state.save.ship.equipped = { ...state.save.ship.loadouts[index]! }; state.save.statistics.full_set = Number(Object.values(state.save.ship.equipped).every((tier) => tier === state.save.ship.equipped.hull && tier > 1)); state.ship.maxHull = deriveStats(state.save).maxHull; state.ship.hull = Math.min(state.ship.hull, state.ship.maxHull); persist(); renderBase(); };
    card.append(apply);
  }

  const almanac = panel('almanac'); almanac.replaceChildren();
  const forecast = previewLunarEvents(state.save.rounds + 1, state.save.collisionDamage);
  forecast.forEach((ids, index) => {
    const names = ids.map((id) => LUNAR_EVENTS.find((event) => event.id === id)?.name ?? id);
    makeCard(almanac, `Día lunar ${state.save.rounds + 1 + index}`, names.length ? names.join(' · ') : 'Sin eventos lunares especiales');
  });
}
function enterBase() {
  menu.hidden = true;
  document.body.classList.remove('in-menu');
  selectTab(state.lastBanked > 0 && !state.settlementDone ? 'capsule' : 'tree');
  showBase();
  el(state.lastBanked > 0 && !state.settlementDone ? 'appraise-button' : 'start-button').focus();
}
el('return-menu').onclick = openMenu;
el('menu-exit').onclick = () => {
  window.close();
  el('exit-hint').textContent = gameText.closeTab;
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
  if (event.key === 'Escape' && state.mode === 'round' && state.endlessMode) { state.paused = !state.paused; updateHud(); event.preventDefault(); }
  if (event.key === 'Escape' && state.relicOffer) {
    sim.resolveRelicOffer(state, null);
    el('relic-choice').hidden = true;
    el('relic-choice').classList.add('hidden');
  }
  if (event.key === 'Escape' && !settingsScreen.classList.contains('hidden')) closeSettings();
  if (event.code === 'Space' && state.save.pulseKey && state.mode === 'round' && !event.repeat) {
    event.preventDefault();
    sim.requestPulse(state);
  }
});
el('pause-toggle').addEventListener('click', () => { state.paused = !state.paused; updateHud(); });
const pulseKeyOption = el<HTMLInputElement>('pulse-key');
pulseKeyOption.checked = state.save.pulseKey;
pulseKeyOption.addEventListener('change', () => {
  state.save.pulseKey = pulseKeyOption.checked;
  persist();
});
el('sound-toggle').classList.toggle('muted', sound.muted);
el('sound-toggle').addEventListener('click', () => {
  sound.muted = !sound.muted;
  state.save.muted = sound.muted;
  persist();
  el('sound-toggle').classList.toggle('muted', sound.muted);
  showToast(sound.muted ? gameText.muted : gameText.unmuted);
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
const collisionDamage = el<HTMLSelectElement>('collision-damage');
collisionDamage.value = state.save.collisionDamage;
collisionDamage.addEventListener('change', () => {
  state.save.collisionDamage = collisionDamage.value as typeof state.save.collisionDamage;
  persist();
});
const reduceEffects = el<HTMLInputElement>('reduce-effects');
reduceEffects.checked = state.save.reduceEffects || systemReducedMotion;
document.documentElement.classList.toggle('reduce-effects', reducedMotion);
reduceEffects.addEventListener('change', () => {
  state.save.reduceEffects = reduceEffects.checked;
  reducedMotion = state.save.reduceEffects || systemReducedMotion;
  document.documentElement.classList.toggle('reduce-effects', reducedMotion);
  persist();
});
const languageOption = el<HTMLSelectElement>('language-option');
languageOption.value = state.save.settings.language;
const applyLocale = () => {
  const english = state.save.settings.language === 'en';
  document.documentElement.lang = english ? 'en' : 'es';
  document.title = 'Orbital Scrap';
  const labels = english
    ? { play: 'Play', resume: 'Continue', options: 'Options', exit: 'Exit', menu: 'Main menu', station: 'Salvage station', launch: 'Prepare expedition', tree: 'Skill tree', worlds: 'Worlds', prestige: 'Prestige', commissions: 'Commissions', visitor: 'Visitor', fleet: 'Fleet', robot: 'Nut', almanac: 'Moon calendar', achievements: 'Achievements', archive: 'Archive', endless: 'Endless', workshop: 'Workshop' }
    : { play: 'Nueva partida', resume: 'Continuar', options: 'Opciones', exit: 'Salir', menu: 'Menú principal', station: 'Base de salvamento', launch: 'Preparar expedición', tree: 'Árbol', worlds: 'Mundos', prestige: 'Prestigio', commissions: 'Encargos', visitor: 'Visitante', fleet: 'Flota', robot: 'Tuerca', almanac: 'Almanaque', achievements: 'Logros', archive: 'Archivo', endless: 'Infinito', workshop: 'Taller' };
  el('menu-play').textContent = labels.play;
  el('menu-continue').textContent = labels.resume;
  el('menu-options').textContent = labels.options;
  el('menu-exit').textContent = labels.exit;
  el('return-menu').textContent = labels.menu;
  el('base-title').textContent = labels.station;
  el('start-button').textContent = labels.launch;
  for (const [key, label] of Object.entries(labels)) {
    const tab = document.getElementById(`${key}-tab`);
    if (tab) tab.textContent = label;
  }
};
applyLocale();
languageOption.addEventListener('change', () => { state.save.settings.language = languageOption.value as 'es' | 'en'; applyLocale(); persist(); renderBase(); });
const fxPreset = el<HTMLSelectElement>('fx-preset');
fxPreset.value = state.save.settings.fxPreset;
const fxKeys = ['trails', 'sparks', 'lightning', 'camera', 'backgrounds', 'flashes'] as const;
const syncFxOptions = () => {
  for (const key of fxKeys) el<HTMLInputElement>(`effect-${key}`).checked = state.save.settings.fx[key];
  el<HTMLInputElement>('camera-intensity').value = String(state.save.settings.fx.cameraIntensity);
  el<HTMLInputElement>('particle-density').value = String(state.save.settings.fx.particleDensity);
  el<HTMLSelectElement>('damage-numbers').value = state.save.settings.fx.damageNumbers;
};
syncFxOptions();
for (const key of fxKeys) el<HTMLInputElement>(`effect-${key}`).addEventListener('change', (event) => {
  state.save.settings.fx[key] = (event.target as HTMLInputElement).checked;
  persist();
});
el<HTMLInputElement>('camera-intensity').addEventListener('input', (event) => { state.save.settings.fx.cameraIntensity = Number((event.target as HTMLInputElement).value); persist(); });
el<HTMLInputElement>('particle-density').addEventListener('input', (event) => { state.save.settings.fx.particleDensity = Number((event.target as HTMLInputElement).value); persist(); });
el<HTMLSelectElement>('damage-numbers').addEventListener('change', (event) => { state.save.settings.fx.damageNumbers = (event.target as HTMLSelectElement).value as typeof state.save.settings.fx.damageNumbers; persist(); });
fxPreset.addEventListener('change', () => {
  const preset = fxPreset.value as typeof state.save.settings.fxPreset;
  state.save.settings.fxPreset = preset;
  state.save.settings.fx = preset === 'full'
    ? { ...state.save.settings.fx, trails: true, sparks: true, lightning: true, camera: true, backgrounds: true, flashes: false, cameraIntensity: 60, particleDensity: 100 }
    : preset === 'reduced'
      ? { ...state.save.settings.fx, trails: true, sparks: true, lightning: true, camera: true, backgrounds: false, flashes: false, cameraIntensity: 30, particleDensity: 50 }
      : { ...state.save.settings.fx, trails: false, sparks: false, lightning: true, camera: false, backgrounds: false, flashes: false, cameraIntensity: 0, particleDensity: 0 };
  reducedMotion = preset === 'minimal' || state.save.reduceEffects || systemReducedMotion;
  document.documentElement.classList.toggle('reduce-effects', reducedMotion);
  syncFxOptions();
  persist();
});
const musicRange = el<HTMLInputElement>('music-range');
musicRange.value = String(state.save.settings.music);
sound.musicVolume = state.save.settings.music;
musicRange.addEventListener('input', () => { state.save.settings.music = Number(musicRange.value); sound.musicVolume = state.save.settings.music; persist(); });
const ambienceRange = el<HTMLInputElement>('ambience-range');
ambienceRange.value = String(state.save.settings.ambience);
sound.ambienceVolume = state.save.settings.ambience;
ambienceRange.addEventListener('input', () => { state.save.settings.ambience = Number(ambienceRange.value); sound.ambienceVolume = state.save.settings.ambience; persist(); });
const iceInertia = el<HTMLSelectElement>('ice-inertia');
iceInertia.value = state.save.iceInertiaReduced ? 'reduced' : 'normal';
iceInertia.addEventListener('change', () => {
  state.save.iceInertiaReduced = iceInertia.value === 'reduced';
  persist();
});
const saves = setupSaves(
  () => state.save,
  (save) => {
    Object.assign(state, newGameState(save));
    sound.muted = save.muted;
    sound.volume = save.sound;
    sound.musicVolume = save.settings.music;
    sound.ambienceVolume = save.settings.ambience;
    languageOption.value = save.settings.language;
    fxPreset.value = save.settings.fxPreset;
    syncFxOptions();
    musicRange.value = String(save.settings.music);
    ambienceRange.value = String(save.settings.ambience);
    applyLocale();
    el<HTMLInputElement>('sound-range').value = String(save.sound);
    el<HTMLInputElement>('shake-toggle').checked = save.shake;
    collisionDamage.value = save.collisionDamage;
    reduceEffects.checked = save.reduceEffects || systemReducedMotion;
    iceInertia.value = save.iceInertiaReduced ? 'reduced' : 'normal';
    pulseKeyOption.checked = save.pulseKey;
    reducedMotion = save.reduceEffects || systemReducedMotion;
    document.documentElement.classList.toggle('reduce-effects', reducedMotion);
    el<HTMLInputElement>('range-option').checked = save.showRange;
    el('sound-toggle').classList.toggle('muted', save.muted);
    el('sunset').textContent = '';
    el('earned-line').textContent = appraisalText.intro;
    if (!settingsScreen.classList.contains('hidden')) closeSettings();
    enterBase();
  },
  showToast,
  () => !appraisalBusy && state.mode === 'base',
);
window.addEventListener('error', (event) => showRuntimeError(event.error ?? event.message));
window.addEventListener('unhandledrejection', (event) => showRuntimeError(event.reason));
el('reset-button').onclick = () => {
  if (!appraisalBusy && window.confirm(gameText.confirmReset)) saves.reset();
};
el<HTMLInputElement>('range-option').onchange = (e) => {
  state.save.showRange = (e.target as HTMLInputElement).checked;
  persist();
};

resize();
drawCover(el<HTMLCanvasElement>('cover'));
openMenu();
requestAnimationFrame(renderFrame);

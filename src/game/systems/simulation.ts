import { newRandom } from '../../core/rng';
import { CONFIG, type DebrisKind, type MapDefinition } from '../config';
import { clamp, distance, randomBetween } from '../../core/math';
import { deriveStats } from '../data/upgrades';
import { applyAreaDamage, rollDamage } from './damage';
import { type Debris, type GameState } from '../state';
import { Synth } from '../../audio/synth';
import { PALETTE } from '../../render/palette';

const mapFor = (state: GameState): MapDefinition =>
  CONFIG.maps[state.save.selectedMap] ?? CONFIG.maps[0]!;
const statsFor = (state: GameState) => deriveStats(state.save);
const chooseKind = (random: number): DebrisKind =>
  random < 0.62 ? 'fragment' : random < 0.88 ? 'chunk' : 'satellite';

const createDebris = (
  state: GameState,
  width: number,
  height: number,
  kind: DebrisKind,
  random: () => number,
): Debris => {
  const edge = Math.floor(random() * 4);
  const x = edge === 0 ? -30 : edge === 1 ? width + 30 : random() * width;
  const y = edge === 2 ? -30 : edge === 3 ? height + 30 : random() * height;
  const centerX = width * (0.3 + random() * 0.4);
  const centerY = height * (0.25 + random() * 0.5);
  const direction = Math.atan2(centerY - y, centerX - x) + randomBetween(-0.7, 0.7, random);
  const definition = CONFIG.debris[kind];
  const map = mapFor(state);
  const hp = definition.hp * map.hp;
  return {
    id: state.nextId++,
    kind,
    x,
    y,
    vx: Math.cos(direction) * randomBetween(18, 68, random),
    vy: Math.sin(direction) * randomBetween(18, 68, random),
    rotation: random() * Math.PI * 2,
    spin: randomBetween(-0.55, 0.55, random),
    hp,
    maxHp: hp,
    value: definition.value * map.value,
    hitFlash: 0,
    damaged: false,
    collecting: false,
  };
};

const addParticles = (
  state: GameState,
  x: number,
  y: number,
  color: string,
  count: number,
  random: () => number,
) => {
  for (let index = 0; index < count; index += 1) {
    const angle = random() * Math.PI * 2;
    const speed = randomBetween(35, 190, random);
    const life = randomBetween(0.25, 0.75, random);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life,
      color,
      size: randomBetween(1.2, 3.6, random),
    });
  }
};

const breakDebris = (state: GameState, item: Debris, random: () => number) => {
  const child: DebrisKind | null =
    item.kind === 'satellite' ? 'chunk' : item.kind === 'chunk' ? 'fragment' : null;
  const tone =
    item.kind === 'satellite' ? PALETTE.coin : item.kind === 'chunk' ? PALETTE.coral : PALETTE.mint;
  addParticles(state, item.x, item.y, tone, item.kind === 'satellite' ? 24 : 12, random);
  if (item.boss) {
    state.bossId = null;
    state.bossPending = false;
    state.save.mapProgress[state.save.selectedMap] = 0;
    if (state.save.selectedMap + 1 < CONFIG.maps.length)
      state.save.unlockedMaps = Math.max(state.save.unlockedMaps, state.save.selectedMap + 2);
    state.save.coins += item.value * 12;
  }
  if (child) {
    const count = 2 + Math.floor(random() * 2);
    for (let index = 0; index < count; index += 1) {
      const shard = createDebris(state, state.width ?? 1000, state.height ?? 700, child, random);
      const angle = random() * Math.PI * 2;
      const impulse = randomBetween(60, 170, random);
      shard.x = item.x;
      shard.y = item.y;
      shard.vx = Math.cos(angle) * impulse;
      shard.vy = Math.sin(angle) * impulse;
      state.debris.push(shard);
    }
  } else if (item.kind === 'fragment') {
    item.collecting = true;
    item.vx = (state.ship.x - item.x) * 0.4;
    item.vy = (state.ship.y - item.y) * 0.4;
  }
  state.shake = item.kind === 'satellite' ? 9 : 3;
};

export class Simulation {
  width = 1000;
  height = 700;
  private random = newRandom();
  constructor(private readonly sound: Synth) {}
  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }
  setRandom(random: () => number): void {
    this.random = random;
  }

  start(state: GameState): void {
    state.width = this.width;
    state.height = this.height;
    state.mode = 'round';
    state.debris = [];
    state.texts = [];
    state.particles = [];
    state.scrap = 0;
    state.time = deriveStats(state.save).roundSeconds;
    state.roundDuration = state.time;
    state.spawnTimer = 0;
    state.cooldown = 0;
    state.bossId = null;
    state.hook.active = false;
    state.hook.phase = 'idle';
    state.bossPending =
      (state.save.mapProgress[state.save.selectedMap] ?? 0) >= mapFor(state).bossThreshold;
    if (state.bossPending) {
      state.roundDuration = state.time * CONFIG.bossTimeMultiplier;
      state.time = state.roundDuration;
      const map = mapFor(state);
      const boss: Debris = {
        id: state.nextId++,
        kind: 'satellite',
        x: this.width * 0.72,
        y: this.height * 0.48,
        vx: -8,
        vy: 5,
        rotation: 0,
        spin: 0.12,
        hp: map.bossHp * map.hp,
        maxHp: map.bossHp * map.hp,
        value: 60 * map.value,
        hitFlash: 0,
        damaged: true,
        collecting: false,
        boss: true,
        bossPhase: 0,
      };
      state.debris.push(boss);
      state.bossId = boss.id;
    }
  }

  tick(state: GameState, dt: number): void {
    if (state.mode !== 'round') return;
    const stats = statsFor(state);
    state.time = Math.max(0, state.time - dt);
    const ship = state.ship;
    if (state.pointer.inside) {
      ship.xTarget = state.pointer.x;
      ship.yTarget = state.pointer.y;
    }
    const dx = ship.xTarget - ship.x;
    const dy = ship.yTarget - ship.y;
    const length = Math.hypot(dx, dy);
    const step = stats.shipSpeed * dt;
    if (length > 1) {
      const move = Math.min(length, step);
      ship.x += (dx / length) * move;
      ship.y += (dy / length) * move;
      ship.angle = Math.atan2(dy, dx);
    }
    ship.x = clamp(ship.x, 30, this.width - 30);
    ship.y = clamp(ship.y, 70, this.height - 30);
    state.spawnTimer -= dt;
    const targetDensity = state.bossPending ? 7 : CONFIG.targetDensity;
    if (
      state.spawnTimer <= 0 &&
      state.debris.filter((item) => !item.collecting && !item.boss).length < targetDensity &&
      state.debris.length < CONFIG.maxDebris
    ) {
      state.debris.push(
        createDebris(state, this.width, this.height, chooseKind(this.random()), this.random),
      );
      state.spawnTimer = CONFIG.spawnInterval * randomBetween(0.72, 1.4, this.random);
    }
    this.updateDebris(state, dt, stats.magnetRadius);
    this.updateHook(state, dt, stats);
    state.texts = state.texts.filter((text) => {
      text.life -= dt;
      text.y -= 34 * dt;
      return text.life > 0;
    });
    state.particles = state.particles.filter((particle) => {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 0.985;
      particle.vy *= 0.985;
      return particle.life > 0;
    });
    state.debris = state.debris.filter(
      (item) =>
        item.boss ||
        (item.x > -100 && item.x < this.width + 100 && item.y > -100 && item.y < this.height + 100),
    );
    state.shake = Math.max(0, state.shake - dt * 22);
    if (state.time <= 0) {
      state.mode = 'base';
      state.save.rounds += 1;
    }
  }

  private updateDebris(state: GameState, dt: number, magnetRadius: number): void {
    const map = mapFor(state);
    for (const item of state.debris) {
      item.hitFlash = Math.max(0, item.hitFlash - dt * 3.5);
      item.rotation += item.spin * dt;
      if (
        item.collecting ||
        (item.kind === 'fragment' && distance(item, state.ship) < magnetRadius && !item.boss)
      ) {
        item.collecting = true;
        const dx = state.ship.x - item.x;
        const dy = state.ship.y - item.y;
        const length = Math.max(1, Math.hypot(dx, dy));
        item.vx += (dx / length) * CONFIG.pickupSpeed * dt * 3;
        item.vy += (dy / length) * CONFIG.pickupSpeed * dt * 3;
        const speed = Math.hypot(item.vx, item.vy);
        const cap = CONFIG.pickupSpeed * 1.5;
        if (speed > cap) {
          item.vx *= cap / speed;
          item.vy *= cap / speed;
        }
        item.x += item.vx * dt;
        item.y += item.vy * dt;
        if (distance(item, state.ship) < CONFIG.shipRadius + 9) {
          state.scrap += item.value;
          state.save.mapProgress[state.save.selectedMap] = Math.min(
            map.bossThreshold,
            (state.save.mapProgress[state.save.selectedMap] ?? 0) + item.value,
          );
          addParticles(state, item.x, item.y, PALETTE.coin, 5, this.random);
          this.sound.pickup();
          item.y = this.height + 500;
          item.x = this.width + 500;
        }
      } else {
        item.x += item.vx * dt;
        item.y += item.vy * dt;
        item.vx *= CONFIG.debrisFriction;
        item.vy *= CONFIG.debrisFriction;
      }
    }
  }

  private updateHook(state: GameState, dt: number, stats: ReturnType<typeof statsFor>): void {
    const hook = state.hook;
    state.cooldown = Math.max(0, state.cooldown - dt);
    if (!hook.active && state.cooldown <= 0) {
      let target: Debris | undefined;
      let nearest = stats.range;
      for (const item of state.debris) {
        if (item.collecting) continue;
        const d = distance(state.ship, item);
        if (d < nearest) {
          nearest = d;
          target = item;
        }
      }
      if (target) {
        hook.active = true;
        hook.phase = 'out';
        hook.elapsed = 0;
        hook.targetId = target.id;
        hook.originX = state.ship.x;
        hook.originY = state.ship.y;
        hook.targetX = target.x;
        hook.targetY = target.y;
        this.sound.tone(340, 0.1, 'triangle', 530);
      }
    }
    if (!hook.active) return;
    hook.elapsed += dt;
    const target = state.debris.find((item) => item.id === hook.targetId);
    if (!target) {
      hook.active = false;
      hook.phase = 'idle';
      state.cooldown = stats.cooldown;
      return;
    }
    if (hook.phase === 'out' && hook.elapsed >= CONFIG.hookTravelTime) {
      const hit = rollDamage(
        stats.damage,
        stats.criticalChance,
        stats.criticalMultiplier,
        this.random,
      );
      const radius = stats.impactRadius;
      for (const item of state.debris) {
        const d = distance(item, target);
        if (item.id !== target.id && d > radius) continue;
        const damage =
          item.id === target.id
            ? hit.amount
            : applyAreaDamage(hit.amount, stats.splashRatio) * (1 - (d / radius) * 0.3);
        if (damage <= 0 || item.collecting) continue;
        item.hp -= damage;
        item.hitFlash = 1;
        item.damaged = true;
        if (item.boss && item.bossPhase !== undefined) {
          const nextPhase = CONFIG.bossPhaseThresholds.filter(
            (threshold) => item.hp / item.maxHp <= threshold,
          ).length;
          if (nextPhase > item.bossPhase) {
            item.bossPhase = nextPhase;
            addParticles(state, item.x, item.y, PALETTE.critical, 28, this.random);
            for (let piece = 0; piece < CONFIG.bossPhaseWave; piece += 1) {
              const shard = createDebris(state, this.width, this.height, 'chunk', this.random);
              const angle = this.random() * Math.PI * 2;
              shard.x = item.x;
              shard.y = item.y;
              shard.vx = Math.cos(angle) * 125;
              shard.vy = Math.sin(angle) * 125;
              state.debris.push(shard);
            }
          }
        }
        state.texts.push({
          x: item.x,
          y: item.y - 20,
          text: `${Math.ceil(damage)}${item.id === target.id && hit.critical ? ' ✦' : ''}`,
          life: CONFIG.damageFloatSeconds,
          critical: item.id === target.id && hit.critical,
        });
        addParticles(
          state,
          item.x,
          item.y,
          hit.critical ? PALETTE.critical : PALETTE.coin,
          item.kind === 'fragment' ? 5 : 9,
          this.random,
        );
        if (item.hp <= 0) breakDebris(state, item, this.random);
      }
      state.debris = state.debris.filter((item) => item.hp > 0 || item.collecting);
      state.shake = Math.max(state.shake, hit.critical ? 6 : 1.5);
      this.sound.impact(hit.critical);
      hook.phase = 'back';
      hook.elapsed = 0;
      hook.targetX = target.x;
      hook.targetY = target.y;
    } else if (hook.phase === 'back' && hook.elapsed >= CONFIG.hookTravelTime) {
      hook.active = false;
      hook.phase = 'idle';
      hook.targetId = null;
      state.cooldown = stats.cooldown;
    }
  }
}

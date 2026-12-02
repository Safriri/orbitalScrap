import { spawnField, density, createDebris, spawnHostile } from './spawn';
import { addParticles, breakDebris } from './debris';
import { collideShip, finishBreakdown } from './collision';
import { isHostileKind } from '../data/hazards';
import { followPointer } from './flight';
import { newRandom } from '../../core/rng';
import { CONFIG, type MapDefinition } from '../config';
import { distance } from '../../core/math';
import { bossThreshold, deriveStats } from '../data/upgrades';
import { applyAreaDamage, rollDamage } from './damage';
import { type Debris, type GameState } from '../state';

import { PALETTE } from '../../render/palette';
import { addCombo, fireStorm, resolveArcChain, updateCombo } from './lightning';
import { firePulse } from './pulse';
import { BOSSES, bossPhaseFor } from '../data/bosses';
import { rollLunarEvents } from './lunar';
import { configuredDroneFleet, updateDrones } from './drones';
import { RELICS } from '../data/relics';
import { endlessRewards, endlessWave } from './endless';

const mapFor = (state: GameState): MapDefinition =>
  CONFIG.maps[state.save.selectedMap] ?? CONFIG.maps[0]!;
const statsFor = (state: GameState) => {
  const elapsed = state.roundDuration - state.time;
  const consumables = state.activeConsumables.filter((id) =>
    id === 'hot_coil' ? elapsed < 30 : id === 'overload' ? elapsed < 45 : true,
  );
  const stats = deriveStats(state.save, state.time <= 5, state.relics, consumables, state.lunar);
  if (mapFor(state).id === 'frostbelt' && !state.save.iceInertiaReduced) {
    stats.acceleration *= 0.85;
    stats.shipSpeed *= 1.1;
  }
  if (consumables.includes('hot_coil') && elapsed < 30) stats.cooldown *= 0.85;
  return stats;
};
export class Simulation {
  width = 1000;
  height = 700;
  private random = newRandom();
  readonly events: (
    | 'eclipse'
    | 'pickup'
    | 'launch'
    | 'crit'
    | 'hit'
    | 'hit_taken'
    | 'breakdown'
    | 'hostile_destroyed'
    | 'hazard_warning'
    | 'pulse'
    | 'pulse_denied'
    | 'storm'
    | 'relic_offer'
    | 'relic_pickup'
    | 'boss_dash_warning'
    | 'gust_warning'
    | 'endless_wave'
    | 'endless_end'
  )[] = [];
  private readonly pendingEvents: ('pulse' | 'pulse_denied')[] = [];
  private readonly contacts = new Set<number>();
  private pendingPulse = false;
  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }
  setRandom(random: () => number): void {
    this.random = random;
  }

  start(state: GameState): void {
    state.lunar = rollLunarEvents(state.save.rounds + 1, state.save.collisionDamage);
    state.drones = configuredDroneFleet(state);
    state.droneHealing = 0;
    state.breakCount = 0;
    state.damageTakenThisRun = 0;
    state.bossDefeatedThisRun = false;
    state.activeConsumables = state.save.equippedConsumables.filter(
      (id) => (state.save.consumables[id] ?? 0) > 0,
    );
    for (const id of state.activeConsumables) state.save.consumables[id] -= 1;
    state.save.equippedConsumables = [];
    state.gustTimer = 20;
    state.gustRemaining = 0;
    state.gustDirection = this.random() * Math.PI * 2;
    state.width = this.width;
    state.height = this.height;
    state.mode = 'round';
    state.debris = [];
    state.texts = [];
    state.particles = [];
    state.relics = [];
    state.relicOffer = null;
    state.pulseSecond = -1;
    state.patchTimer = 10;
    state.shieldTimer = 0;
    state.secondChanceUsed = false;
    state.pickupCount = 0;
    state.arcs = [];
    state.pulse = {
      cooldown: 0,
      charges: deriveStats(state.save, false, [], state.activeConsumables, state.lunar).pulseCharges,
      active: -1,
      buffered: 0,
    };
    state.combo = { points: 0, timer: 0, decay: 0, stormCooldown: 0 };
    state.scrap = 0;
    state.scrap = state.save.prestige.shop.startingScrap;
    state.time = deriveStats(state.save, false, [], state.activeConsumables, state.lunar).roundSeconds;
    state.roundDuration = state.time;
    state.spawnTimer = 0;
    state.cooldown = 0;
    state.bossId = null;
    state.hook.active = false;
    state.hook.phase = 'idle';
    state.bossSpawned = false;
    state.hitCount = state.readyTime = state.pulseTime = 0;
    state.assessedUnits = state.save.prestige.shop.startingScrap;
    state.ship.x = this.width * 0.5;
    state.ship.y = this.height * 0.85;
    state.ship.vx = state.ship.vy = 0;
    state.ship.maxHull = deriveStats(state.save, false, [], state.activeConsumables, state.lunar).maxHull;
    state.ship.hull = state.ship.maxHull;
    state.ship.invulnerable = 0;
    this.contacts.clear();
    if (!state.pointer.moved && !state.pointer.inside) {
      state.pointer.x = this.width / 2;
      state.pointer.y = this.height / 2;
    }
    spawnField(
      state,
      Math.ceil(
        density(this.width, this.height) * CONFIG.spawn.burst *
          deriveStats(state.save, false, [], state.activeConsumables, state.lunar).lunarDensityMultiplier,
      ),
      this.random,
    );
  }

  private summon(state: GameState) {
    state.bossSpawned = true;
    const bonus = CONFIG.bossTimeBonus + deriveStats(state.save, false, [], state.activeConsumables, state.lunar).bossBonusSeconds;
    state.time += bonus;
    state.roundDuration += bonus;
    this.events.push('eclipse');
    const map = mapFor(state);
    const boss: Debris = {
      id: state.nextId++,
      kind: 'satellite',
      x: this.width + CONFIG.debris.satellite.radius,
      y: this.height * 0.48,
      vx: -(this.width * 0.28 + CONFIG.debris.satellite.radius) / CONFIG.bossEntry,
      vy: 0,
      rotation: 0,
      spin: 0.12,
      hp: map.bossHp * map.hp,
      maxHp: map.bossHp * map.hp,
      value: 60 * map.value,
      hitFlash: 0,
      damaged: true,
      collecting: false,
      age: 0,
      boss: true,
      bossPhase: 0,
      bossDashCooldown: CONFIG.bossDash.cooldown,
      bossDashTelegraph: 0,
      bossDashPause: 0,
      bossDashRemaining: 0,
      bossDashInterrupted: false,
      bossOrbitAngle: this.random() * Math.PI * 2,
      bossSummonTimer: 4,
      bossDashCount: 0,
    };
    state.debris.push(boss);
    state.bossId = boss.id;
  }

  tick(state: GameState, dt: number): void {
    this.events.length = 0;
    this.events.push(...this.pendingEvents.splice(0));
    if (this.pendingPulse) {
      this.pendingPulse = false;
      this.activatePulse(state, false);
    }
    if (state.mode !== 'round') return;
    if (state.relicOffer) return;
    state.arcs = state.arcs.filter((arc) => (arc.life -= dt) > 0);
    const stats = statsFor(state);
    state.time = Math.max(0, state.time - dt);
    state.width = this.width;
    state.height = this.height;
    const activeMap = mapFor(state);
    if ('gust' in activeMap && activeMap.gust) {
      state.gustTimer -= dt;
      if (state.gustTimer <= 0) {
        state.gustRemaining = activeMap.gust.duration;
        state.gustDirection = this.random() * Math.PI * 2;
        state.gustTimer =
          activeMap.gust.intervalMin +
          this.random() * (activeMap.gust.intervalMax - activeMap.gust.intervalMin);
        this.events.push('gust_warning');
      }
      state.gustRemaining = Math.max(0, state.gustRemaining - dt);
    }
    followPointer(state, stats, dt);
    this.updatePulse(state, dt, stats);
    this.updateRelics(state, dt, stats);
    updateCombo(state, dt);
    const stormHits = fireStorm(state, stats, (item) => breakDebris(state, item, this.random));
    if (stormHits) this.events.push('storm');
    state.spawnTimer -= dt;
    const endlessScaling = state.endlessMode ? endlessWave(state.endlessWave) : null;
    const target = Math.round(
      density(this.width, this.height) *
        (state.bossId !== null ? CONFIG.spawn.escort : 1) * stats.lunarDensityMultiplier * (endlessScaling?.hostileFrequencyMultiplier ?? 1),
    );
    const population = state.debris.filter((item) => !item.collecting && !item.boss).length;
    if (state.spawnTimer <= 0 && population < target) {
      const additions = population < target * 0.8 ? 2 : 1;
      for (let index = 0; index < additions; index += 1) {
        const beforeSpawn = state.debris.length;
        if (spawnHostile(state, this.random)) this.events.push('hazard_warning');
        else spawnField(state, 1, this.random);
        if (endlessScaling) for (const piece of state.debris.slice(beforeSpawn)) {
          piece.hp *= endlessScaling.hpMultiplier;
          piece.maxHp *= endlessScaling.hpMultiplier;
          piece.vx *= endlessScaling.hostileSpeedMultiplier;
          piece.vy *= endlessScaling.hostileSpeedMultiplier;
          if (isHostileKind(piece.kind)) piece.hostileDamageMultiplier = endlessScaling.hostileDamageMultiplier;
        }
      }
      state.spawnTimer = CONFIG.spawn.interval;
    }
    this.updateDebris(state, dt, stats);
    updateDrones(state, dt, this.random);
    if (
      !state.bossSpawned &&
      state.scrap >=
        bossThreshold(state.save, state.save.selectedMap, state.relics, state.activeConsumables, state.lunar)
    )
      this.summon(state);
    this.updateHook(state, dt, stats);
    if (collideShip(state, dt, this.contacts).length) this.events.push('hit_taken');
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
        (item.hp > 0 || item.collecting) &&
        (item.boss ||
          (item.x > -100 &&
            item.x < this.width + 100 &&
            item.y > -100 &&
            item.y < this.height + 100)),
    );
    state.shake = Math.max(0, state.shake - dt * 22);
    if (state.ship.hull <= 0) {
      if (state.endlessMode) {
        const average = state.save.recentHauls.length ? state.save.recentHauls.reduce((sum, value) => sum + value, 0) / state.save.recentHauls.length : 100;
        const rewards = endlessRewards(state.endlessWave - 1, state.scrap, average);
        state.save.coins += rewards.credits;
        state.save.prestige.creditsThisCycle += rewards.credits;
        state.save.prestige.cores += rewards.cores;
        const mapId = CONFIG.maps[state.save.selectedMap]!.id;
        state.save.endless.bestWave[mapId] = Math.max(state.save.endless.bestWave[mapId] ?? 0, state.endlessWave - 1);
        state.save.endless.active = null;
        state.save.pending = null;
        state.lastBanked = 0;
        state.settlementDone = true;
        state.scrap = 0;
        state.mode = 'base';
        state.debris = [];
        state.bossId = null;
        state.relics = [];
        state.ship.maxHull = deriveStats(state.save).maxHull;
        state.ship.hull = state.ship.maxHull;
        this.events.push('endless_end');
      } else {
        finishBreakdown(state);
        this.events.push('breakdown');
      }
    } else if (state.time <= 0) {
      if (state.endlessMode) {
        state.endlessWave += 1;
        const wave = endlessWave(state.endlessWave);
        state.roundDuration = wave.seconds;
        state.time = wave.seconds;
        state.ship.hull = Math.min(state.ship.maxHull, state.ship.hull + state.ship.maxHull * wave.healRatio);
        state.debris = state.debris.filter((item) => !item.boss);
        state.bossId = null;
        state.bossSpawned = false;
        for (const item of state.debris) { item.hp *= wave.hpMultiplier; item.maxHp *= wave.hpMultiplier; }
        if (wave.boss) {
          this.summon(state);
          const boss = state.debris.find((item) => item.id === state.bossId);
          if (boss) { boss.hp *= wave.bossHpMultiplier; boss.maxHp *= wave.bossHpMultiplier; }
        }
        if (wave.relicChoice && state.relics.length < CONFIG.relics.slots) {
          const relic = RELICS[Math.floor(this.random() * RELICS.length)];
          if (relic) state.relicOffer = relic.id;
        }
        state.save.statistics.wave_10 = Math.max(state.save.statistics.wave_10 ?? 0, state.endlessWave);
        state.save.statistics.wave_25 = Math.max(state.save.statistics.wave_25 ?? 0, state.endlessWave);
        state.save.statistics.wave_50 = Math.max(state.save.statistics.wave_50 ?? 0, state.endlessWave);
        state.save.endless.active = { mapId: CONFIG.maps[state.save.selectedMap]!.id, wave: state.endlessWave, hull: state.ship.hull, loot: state.scrap, seed: state.save.endless.active?.seed ?? state.save.rounds + 1 };
        this.events.push('endless_wave');
        return;
      }
      state.save.bestRunScrap[state.save.selectedMap] = Math.max(
        state.save.bestRunScrap[state.save.selectedMap] ?? 0,
        state.scrap,
      );
      state.debris = state.debris.filter((item) => !item.boss);
      state.bossId = null;
      state.mode = 'base';
      state.relics = [];
      state.save.rounds += 1;
      state.save.recentHauls = [...state.save.recentHauls, state.scrap].slice(-5);
      state.ship.maxHull = deriveStats(state.save).maxHull;
      state.ship.hull = state.ship.maxHull;
      state.ship.invulnerable = 0;
    }
  }

  requestPulse(state: GameState): boolean {
    if (state.mode !== 'round' || deriveStats(state.save).pulseUnlocked <= 0) return false;
    if (state.pulse.cooldown > 0) {
      state.pulse.buffered = CONFIG.pulse.buffer;
      this.pendingEvents.push('pulse_denied');
      return false;
    }
    this.pendingPulse = true;
    this.pendingEvents.push('pulse');
    return true;
  }

  resolveRelicOffer(state: GameState, replaceIndex: number | null): boolean {
    const offered = state.relicOffer;
    if (!offered) return false;
    if (replaceIndex !== null && replaceIndex >= 0 && replaceIndex < state.relics.length)
      state.relics.splice(replaceIndex, 1, offered);
    state.relicOffer = null;
    state.ship.maxHull = statsFor(state).maxHull;
    state.ship.hull = Math.min(state.ship.hull, state.ship.maxHull);
    if (replaceIndex !== null && !state.save.relicsSeen.includes(offered))
      state.save.relicsSeen.push(offered);
    return true;
  }

  private activatePulse(state: GameState, emit = true): void {
    const stats = statsFor(state);
    if (state.pulse.charges <= 0) return;
    state.pulse.charges -= 1;
    state.pulse.cooldown = stats.pulseCooldown;
    state.pulse.active = 0;
    state.pulseSecond = state.relics.includes('double_pulse') ? 0.2 : -1;
    if (emit) this.events.push('pulse');
    const hitIds = firePulse(state, stats, (item) => breakDebris(state, item, this.random));
    if (stats.arcJumps || stats.pulseConductor) addCombo(state, hitIds.length);
    for (const id of hitIds) {
      const hitItem = state.debris.find((item) => item.id === id);
      if (hitItem) addParticles(state, hitItem.x, hitItem.y, PALETTE.cool, 6, this.random);
    }
    if (!state.save.reduceEffects) state.shake = Math.max(state.shake, 2);
    for (const id of hitIds) {
      const target = state.debris.find((item) => item.id === id);
      if (target)
        resolveArcChain(
          state,
          target,
          stats.pulseDamage,
          stats,
          this.random,
          (item) => breakDebris(state, item, this.random),
          stats.pulseConductor,
        );
    }
  }

  private updatePulse(state: GameState, dt: number, stats: ReturnType<typeof deriveStats>): void {
    state.pulse.cooldown = Math.max(0, state.pulse.cooldown - dt);
    state.pulse.active = state.pulse.active < 0 ? -1 : state.pulse.active + dt;
    if (state.pulse.active >= CONFIG.pulse.expandSeconds) state.pulse.active = -1;
    state.pulse.buffered = Math.max(0, state.pulse.buffered - dt);
    if (state.pulseSecond > 0) state.pulseSecond = Math.max(0, state.pulseSecond - dt);
    if (state.pulseSecond === 0 && state.relics.includes('double_pulse')) {
      state.pulseSecond = -1;
      state.pulse.active = 0;
      const hits = firePulse(state, stats, (item) => breakDebris(state, item, this.random));
      if (stats.arcJumps || stats.pulseConductor) addCombo(state, hits.length);
      for (const id of hits) {
        const hitItem = state.debris.find((item) => item.id === id);
        if (hitItem) addParticles(state, hitItem.x, hitItem.y, PALETTE.cool, 4, this.random);
      }
      for (const id of hits) {
        const target = state.debris.find((item) => item.id === id);
        if (target)
          resolveArcChain(
            state,
            target,
            stats.pulseDamage,
            stats,
            this.random,
            (item) => breakDebris(state, item, this.random),
            stats.pulseConductor,
          );
      }
    }
    if (
      state.pulse.buffered > 0 &&
      state.pulse.cooldown <= CONFIG.pulse.buffer &&
      state.pulse.charges > 0
    ) {
      state.pulse.buffered = 0;
      this.activatePulse(state);
    }
    if (state.pulse.cooldown <= 0)
      state.pulse.charges = Math.min(stats.pulseCharges, state.pulse.charges + 1);
  }

  private updateRelics(state: GameState, dt: number, stats: ReturnType<typeof deriveStats>): void {
    state.shieldTimer = Math.max(0, state.shieldTimer - dt);
    if (state.relics.includes('patch_bag')) {
      state.patchTimer -= dt;
      if (state.patchTimer <= 0) {
        state.ship.hull = Math.min(state.ship.maxHull, state.ship.hull + 5);
        state.patchTimer = 10;
      }
    }
    state.ship.maxHull = stats.maxHull;
  }

  private updateDebris(state: GameState, dt: number, stats: ReturnType<typeof statsFor>): void {
    state.pulseTime += dt;
    const pulse = state.pulseTime >= stats.pulseInterval;
    if (pulse) state.pulseTime = 0;
    for (const item of [...state.debris]) {
      item.hitFlash = Math.max(0, item.hitFlash - dt * 3.5);
      item.age = (item.age ?? 1) + dt;
      item.chargedUntil = Math.max(0, (item.chargedUntil ?? 0) - dt);
      if (item.kind === 'golden' && item.age >= CONFIG.relics.goldenLifetime) item.hp = 0;
      if (item.kind === 'relic' && item.age >= CONFIG.relics.pickupSeconds) item.hp = 0;
      const dashing = this.updateBossDash(state, item, dt);
      if ((item.entryDelay ?? 0) > 0) {
        item.entryDelay = Math.max(0, (item.entryDelay ?? 0) - dt);
        continue;
      }
      if (!item.collecting && item.hp > 0) {
        if ((item.corrosionTime ?? 0) > 0) {
          item.hp -= (item.corrosion ?? 0) * Math.min(dt, item.corrosionTime!);
          item.corrosionTime! -= dt;
        }
        if (stats.trailDps && distance(state.ship, item) < 40)
          item.hp -= stats.damage * stats.trailDps * dt;
        if (item.hp <= 0) {
          if (isHostileKind(item.kind)) this.events.push('hostile_destroyed');
          breakDebris(state, item, this.random);
        }
      }
      if (item.hp <= 0 && !item.collecting) continue;
      item.rotation += item.spin * dt;
      if (
        item.collecting ||
        ((item.kind === 'fragment' || item.kind === 'relic') &&
          (pulse ||
            distance(item, state.ship) < stats.magnetRadius + (item.shard ? stats.netRange : 0)) &&
          !item.boss)
      ) {
        item.collecting = true;
        const dx = state.ship.x - item.x;
        const dy = state.ship.y - item.y;
        const length = Math.max(1, Math.hypot(dx, dy));
        item.vx += (dx / length) * stats.pickupSpeed * dt * 3;
        item.vy += (dy / length) * stats.pickupSpeed * dt * 3;
        const speed = Math.hypot(item.vx, item.vy);
        const cap = stats.pickupSpeed * 1.5;
        if (speed > cap) {
          item.vx *= cap / speed;
          item.vy *= cap / speed;
        }
        item.x += item.vx * dt;
        item.y += item.vy * dt;
        if (distance(item, state.ship) < CONFIG.shipRadius + 9) {
          if (item.kind === 'relic') {
            if (item.relicId) {
              if (state.relics.length < CONFIG.relics.slots) {
                state.relics.push(item.relicId);
                if (!state.save.relicsSeen.includes(item.relicId))
                  state.save.relicsSeen.push(item.relicId);
                state.save.statistics.relics_12 = state.save.relicsSeen.length;
                state.save.statistics.relics_24 = state.save.relicsSeen.length;
                state.ship.maxHull = statsFor(state).maxHull;
                state.ship.hull = Math.min(state.ship.hull, state.ship.maxHull);
                if (item.relicId === 'comet_helmet')
                  state.ship.invulnerable = Math.max(state.ship.invulnerable, 2);
                if (item.relicId === 'hourglass') {
                  state.time += 4;
                  state.roundDuration += 4;
                }
                this.events.push('relic_pickup');
              } else {
                state.relicOffer = item.relicId;
                this.events.push('relic_offer');
              }
            }
          } else {
            const relicValue = state.relics.includes('double_or_nothing')
              ? item.parentKind
                ? 0.75
                : 2
              : 1;
            state.scrap += item.value;
            state.assessedUnits +=
              item.value *
              stats.fragmentValue *
              (1 + stats.appraisalBonus) *
              relicValue *
              (state.time <= state.roundDuration * 0.2 ? 1 + stats.lateValue : 1);
            state.pickupCount += 1;
            if (
              state.relics.includes('alchemy') &&
              state.pickupCount % 20 === 0 &&
              !state.debris.some((debris) => debris.kind === 'golden')
            ) {
              const golden = createDebris(state, state.width, state.height, 'golden', this.random);
              golden.x = state.ship.x;
              golden.y = state.ship.y;
              golden.age = 1;
              state.debris.push(golden);
            }
          }
          addParticles(state, item.x, item.y, PALETTE.coin, 5, this.random);
          this.events.push('pickup');
          item.y = this.height + 500;
          item.x = this.width + 500;
        }
      } else {
        item.x += item.vx * dt;
        item.y += item.vy * dt;
        if (item.boss && item.age < CONFIG.bossEntry) continue;
        if (!dashing) {
          const map = mapFor(state);
          const friction = 'friction' in map ? map.friction : CONFIG.debrisFriction;
          const slow = (item.slowedUntil ?? 0) > (item.age ?? 0) ? 0.6 : 1;
          item.vx *= friction * slow;
          item.vy *= friction * slow;
          if (state.gustRemaining > 0 && 'gust' in map && map.gust) {
            item.vx += Math.cos(state.gustDirection) * map.gust.force * dt;
            item.vy += Math.sin(state.gustDirection) * map.gust.force * dt;
          }
        }
      }
    }
  }

  private updateBossDash(state: GameState, item: Debris, dt: number): boolean {
    if (!item.boss || (item.age ?? 0) < CONFIG.bossEntry) return false;
    const map = mapFor(state);
    const phase = BOSSES[map.id]?.[item.bossPhase ?? 0] ?? BOSSES.graveyard![0]!;
    item.bossSummonTimer = Math.max(0, (item.bossSummonTimer ?? 4) - dt);
    if (item.bossSummonTimer <= 0 && phase.summonCount > 0) {
      if (map.id === 'graveyard') {
        for (let count = 0; count < Math.min(phase.summonCount, CONFIG.maxExtraPieces); count++) {
          const piece = createDebris(state, this.width, this.height, 'fragment', this.random);
          piece.x = item.x;
          piece.y = item.y;
          piece.vx = (this.random() - 0.5) * 180;
          piece.vy = (this.random() - 0.5) * 180;
          piece.age = 1;
          state.debris.push(piece);
        }
      } else if (state.save.selectedMap > 0) {
        for (let count = 0; count < Math.min(phase.summonCount, CONFIG.maxExtraPieces); count++) {
          if (map.id === 'frostbelt') {
            const spike = createDebris(state, this.width, this.height, 'ice_spike', this.random);
            spike.x = item.x;
            spike.y = item.y;
            spike.entryDelay = CONFIG.hazards.telegraphSeconds;
            state.debris.push(spike);
          } else spawnHostile(state, this.random);
        }
      }
      item.bossSummonTimer = phase.orbitSeconds + 5;
    }
    item.bossOrbitAngle = (item.bossOrbitAngle ?? 0) + dt * (item.bossPhase === 2 ? 0.9 : 0.55);
    item.bossDashPause = Math.max(0, (item.bossDashPause ?? 0) - dt);
    if (item.bossDashPause > 0) return false;
    if ((item.bossDashTelegraph ?? 0) > 0) {
      item.bossDashTelegraph = Math.max(0, item.bossDashTelegraph! - dt);
      if (item.bossDashTelegraph <= CONFIG.bossDash.lockLastSeconds && !item.bossDashInterrupted) {
        const distanceToShip = distance(item, state.ship);
        if (distanceToShip < CONFIG.bossDash.safeDistance) {
          item.x +=
            Math.cos((item.bossOrbitAngle ?? 0) + Math.PI / 2) * CONFIG.bossDash.evadeSpeed * dt;
          item.y +=
            Math.sin((item.bossOrbitAngle ?? 0) + Math.PI / 2) * CONFIG.bossDash.evadeSpeed * dt;
          item.bossDashTelegraph = Math.min(
            item.bossDashTelegraph,
            CONFIG.bossDash.lockLastSeconds,
          );
          return true;
        }
        const dx = state.ship.x - item.x;
        const dy = state.ship.y - item.y;
        const offset = phase.pattern === 'fan' ? (((item.bossDashCount ?? 0) % 3) - 1) * 0.3 : 0;
        item.dashTargetX = item.x + dx * Math.cos(offset) - dy * Math.sin(offset);
        item.dashTargetY = item.y + dx * Math.sin(offset) + dy * Math.cos(offset);
      }
      if (item.bossDashTelegraph === 0) {
        const dx = (item.dashTargetX ?? state.ship.x) - item.x;
        const dy = (item.dashTargetY ?? state.ship.y) - item.y;
        const length = Math.max(1, Math.hypot(dx, dy));
        item.vx = (dx / length) * CONFIG.bossDash.speed * phase.dashSpeedMultiplier;
        item.vy = (dy / length) * CONFIG.bossDash.speed * phase.dashSpeedMultiplier;
        item.bossDashRemaining = CONFIG.bossDash.duration;
      }
      return true;
    }
    if ((item.bossDashRemaining ?? 0) > 0) {
      if (map.id === 'frostbelt') {
        for (const nearby of state.debris)
          if (nearby.id !== item.id && distance(nearby, item) < 55)
            nearby.slowedUntil = (nearby.age ?? 0) + 2;
      }
      item.bossDashRemaining = Math.max(0, item.bossDashRemaining! - dt);
      if (item.bossDashRemaining === 0) {
        item.vx = 0;
        item.vy = 0;
        item.bossDashCooldown = CONFIG.bossDash.cooldown;
        item.bossDashPause = CONFIG.bossDash.recoverSeconds;
        item.bossDashCount = (item.bossDashCount ?? 0) + 1;
        item.bossDashInterrupted = false;
      }
      return true;
    }
    item.bossDashCooldown = Math.max(0, (item.bossDashCooldown ?? CONFIG.bossDash.cooldown) - dt);
    if (
      item.bossDashCooldown <= 0 &&
      phase.dashCount > 0 &&
      (item.bossDashCount ?? 0) < phase.dashCount
    ) {
      item.bossDashTelegraph = Math.max(
        CONFIG.bossDash.telegraph,
        CONFIG.bossDash.minimumTelegraph,
      );
      item.bossDashInterrupted = false;
      item.dashTargetX = state.ship.x;
      item.dashTargetY = state.ship.y;
      this.events.push('boss_dash_warning');
    }
    if ((item.bossDashCooldown ?? 0) > 0) {
      const targetX = this.width * 0.5 + Math.cos(item.bossOrbitAngle ?? 0) * 185;
      const targetY = this.height * 0.45 + Math.sin(item.bossOrbitAngle ?? 0) * 135;
      const dx = targetX - item.x;
      const dy = targetY - item.y;
      const length = Math.max(1, Math.hypot(dx, dy));
      item.vx = (dx / length) * 65;
      item.vy = (dy / length) * 65;
    }
    return false;
  }

  private updateHook(state: GameState, dt: number, stats: ReturnType<typeof statsFor>): void {
    const hook = state.hook;
    state.cooldown = Math.max(0, state.cooldown - dt);
    if (!hook.active && state.cooldown <= 0) {
      let target: Debris | undefined;
      let nearest = Infinity;
      for (const item of state.debris) {
        if (
          item.collecting ||
          item.kind === 'relic' ||
          item.hp <= 0 ||
          (item.entryDelay ?? 0) > 0 ||
          distance(state.ship, item) > stats.range
        )
          continue;
        const d = distance(state.pointer, item);
        if (d < nearest) {
          nearest = d;
          target = item;
        }
      }
      if (!target) state.readyTime += dt;
      if (target) {
        hook.active = true;
        hook.phase = 'out';
        hook.elapsed = 0;
        hook.targetId = target.id;
        hook.originX = state.ship.x;
        hook.originY = state.ship.y;
        hook.targetX = target.x;
        hook.targetY = target.y;
        this.events.push('launch');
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
    if (hook.phase === 'out' && hook.elapsed >= stats.hookTravelTime) {
      const hit = rollDamage(
        stats.damage,
        stats.criticalChance,
        stats.criticalMultiplier,
        this.random,
      );
      state.hitCount++;
      hit.amount *=
        1 +
        (state.readyTime >= 1 ? stats.tension : 0) +
        (state.hitCount % 13 === 0 ? stats.overdrive : 0);
      state.readyTime = 0;
      if (stats.echo && this.random() < stats.echo) hit.amount *= 1.5;
      const radius = stats.impactRadius;
      for (const item of [...state.debris]) {
        const d = distance(item, target);
        const wave = hit.critical && stats.shockwave > 0 && d <= radius * 2;
        if (item.hp <= 0 || (item.id !== target.id && d > radius && !wave)) continue;
        let damage =
          item.id === target.id
            ? hit.amount
            : d > radius
              ? 0
              : applyAreaDamage(hit.amount, stats.splashRatio) * (1 - (d / radius) * 0.3);
        if (wave) {
          damage += hit.amount * stats.shockwave;
          item.vx += (state.ship.x - item.x) * 0.5;
          item.vy += (state.ship.y - item.y) * 0.5;
        }
        damage *=
          (item.hp / item.maxHp < 0.3 ? 1 + stats.finisher : 1) *
          (item.boss ? stats.bossDamage : 1);
        if (item.boss && !hit.critical) {
          const criticalRule =
            BOSSES[mapFor(state).id]?.[item.bossPhase ?? 0]?.nonCriticalDamageMultiplier;
          damage *= criticalRule ?? 1;
        }
        if (stats.corrosion) {
          item.corrosion = damage * stats.corrosion;
          item.corrosionTime = 3;
        }
        if (damage <= 0 || item.collecting) continue;
        item.hp -= damage;
        item.hitFlash = 1;
        item.damaged = true;
        if (item.boss && item.bossPhase !== undefined) {
          const nextPhase = bossPhaseFor(mapFor(state).id, item.hp / item.maxHp);
          if (nextPhase > item.bossPhase) {
            item.bossPhase = nextPhase;
            item.bossDashCount = 0;
            addParticles(state, item.x, item.y, PALETTE.critical, 28, this.random);
            const bossPhase = BOSSES[mapFor(state).id]?.[nextPhase];
            for (
              let piece = 0;
              piece < (bossPhase?.summonCount ?? CONFIG.bossPhaseWave);
              piece += 1
            ) {
              const shard = createDebris(
                state,
                this.width,
                this.height,
                mapFor(state).id === 'frostbelt' ? 'ice_chunk' : 'chunk',
                this.random,
              );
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
        if (item.hp <= 0) {
          if (isHostileKind(item.kind)) this.events.push('hostile_destroyed');
          breakDebris(state, item, this.random);
        }
      }
      state.debris = state.debris.filter((item) => item.hp > 0 || item.collecting);
      state.shake = Math.max(state.shake, hit.critical ? 6 : 1.5);
      this.events.push(hit.critical ? 'crit' : 'hit');
      if (stats.arcJumps) addCombo(state);
      resolveArcChain(state, target, hit.amount, stats, this.random, (item) =>
        breakDebris(state, item, this.random),
      );
      hook.phase = 'back';
      hook.elapsed = 0;
      hook.targetX = target.x;
      hook.targetY = target.y;
    } else if (hook.phase === 'back' && hook.elapsed >= stats.hookTravelTime) {
      hook.active = false;
      hook.phase = 'idle';
      hook.targetId = null;
      state.cooldown = stats.cooldown;
    }
  }
}

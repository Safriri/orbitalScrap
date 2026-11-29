export interface BossPhaseDefinition {
  hpThreshold: number;
  orbitSeconds: number;
  dashCount: number;
  dashSpeedMultiplier: number;
  summonCount: number;
  pattern: 'debris' | 'dash' | 'fan' | 'blizzard' | 'triple';
  nonCriticalDamageMultiplier?: number;
}

export const BOSSES: Record<string, readonly BossPhaseDefinition[]> = {
  graveyard: [
    {
      hpThreshold: 1,
      orbitSeconds: 5,
      dashCount: 0,
      dashSpeedMultiplier: 1,
      summonCount: 2,
      pattern: 'debris',
    },
    {
      hpThreshold: 0.67,
      orbitSeconds: 4,
      dashCount: 1,
      dashSpeedMultiplier: 1,
      summonCount: 2,
      pattern: 'dash',
      nonCriticalDamageMultiplier: 0.75,
    },
    {
      hpThreshold: 0.34,
      orbitSeconds: 3,
      dashCount: 2,
      dashSpeedMultiplier: 1.1,
      summonCount: 3,
      pattern: 'triple',
    },
  ],
  wreckfield: [
    {
      hpThreshold: 1,
      orbitSeconds: 5,
      dashCount: 0,
      dashSpeedMultiplier: 1,
      summonCount: 3,
      pattern: 'debris',
    },
    {
      hpThreshold: 0.67,
      orbitSeconds: 3.5,
      dashCount: 1,
      dashSpeedMultiplier: 1.08,
      summonCount: 4,
      pattern: 'dash',
      nonCriticalDamageMultiplier: 0.65,
    },
    {
      hpThreshold: 0.34,
      orbitSeconds: 2.5,
      dashCount: 3,
      dashSpeedMultiplier: 1.16,
      summonCount: 5,
      pattern: 'fan',
    },
  ],
  frostbelt: [
    {
      hpThreshold: 1,
      orbitSeconds: 4,
      dashCount: 0,
      dashSpeedMultiplier: 1,
      summonCount: 3,
      pattern: 'blizzard',
    },
    {
      hpThreshold: 0.67,
      orbitSeconds: 3,
      dashCount: 1,
      dashSpeedMultiplier: 1.12,
      summonCount: 4,
      pattern: 'dash',
    },
    {
      hpThreshold: 0.34,
      orbitSeconds: 2,
      dashCount: 3,
      dashSpeedMultiplier: 1.2,
      summonCount: 6,
      pattern: 'triple',
    },
  ],
};

export const bossPhaseFor = (mapId: string, hpRatio: number) =>
  (BOSSES[mapId] ?? BOSSES.graveyard).filter((phase) => hpRatio <= phase.hpThreshold).length - 1;

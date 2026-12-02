import { CONFIG } from '../config';

export const ENDLESS = {
  waveSeconds: 45,
  hpGrowth: 1.07,
  hostileFrequencyGrowth: 0.04,
  hostileSpeedGrowth: 0.015,
  hostileDamageGrowth: 0.02,
  bossEvery: 5,
  bossHpGrowth: 1.25,
  healPerWave: 0.1,
  relicEvery: 3,
  creditRatio: 0.5,
  creditCapMultiplier: 3,
  coreCap: 6,
} as const;

export function endlessWave(wave: number) {
  const n = Math.max(0, Math.floor(wave) - 1);
  const bossNumber = Math.floor((n + 1) / ENDLESS.bossEvery);
  return {
    wave: n + 1,
    seconds: ENDLESS.waveSeconds,
    hpMultiplier: ENDLESS.hpGrowth ** n,
    hostileFrequencyMultiplier: Math.min(3, 1 + ENDLESS.hostileFrequencyGrowth * n),
    hostileSpeedMultiplier: Math.min(1.6, 1 + ENDLESS.hostileSpeedGrowth * n),
    hostileDamageMultiplier: Math.min(1.8, 1 + ENDLESS.hostileDamageGrowth * n),
    boss: (n + 1) % ENDLESS.bossEvery === 0,
    bossHpMultiplier: ENDLESS.bossHpGrowth ** Math.max(0, bossNumber - 1),
    healRatio: ENDLESS.healPerWave,
    relicChoice: (n + 1) % ENDLESS.relicEvery === 0,
  };
}

export function endlessRewards(waves: number, loot: number, averageNormalHaul: number) {
  return {
    credits: Math.min(
      Math.floor(Math.max(0, loot) * ENDLESS.creditRatio),
      Math.floor(Math.max(0, averageNormalHaul) * ENDLESS.creditCapMultiplier),
    ),
    cores: Math.min(ENDLESS.coreCap, Math.floor(Math.max(0, waves) / ENDLESS.bossEvery)),
  };
}

export function isEndlessUnlocked(defeatedBosses: string[]): boolean {
  return defeatedBosses.includes(CONFIG.maps[1]!.id);
}

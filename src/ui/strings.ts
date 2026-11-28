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

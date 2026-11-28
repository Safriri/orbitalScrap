export interface Vec2 {
  x: number;
  y: number;
}
export const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));
export const lerp = (from: number, to: number, amount: number): number =>
  from + (to - from) * amount;
export const distance = (a: Vec2, b: Vec2): number => Math.hypot(a.x - b.x, a.y - b.y);
export const randomBetween = (min: number, max: number, random = Math.random): number =>
  min + (max - min) * random();
export const formatNumber = (value: number): string => {
  if (!Number.isFinite(value)) return '∞';
  const absolute = Math.abs(value);
  if (absolute < 1000)
    return new Intl.NumberFormat('es-ES', { maximumFractionDigits: absolute < 10 ? 1 : 0 }).format(
      value,
    );
  const units = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'];
  const tier = Math.min(units.length - 1, Math.floor(Math.log10(absolute) / 3));
  const scaled = value / 1000 ** tier;
  if (tier === units.length - 1 && Math.abs(scaled) >= 1000)
    return value.toExponential(2).replace('.', ',');
  return `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(scaled)}${units[tier]}`;
};

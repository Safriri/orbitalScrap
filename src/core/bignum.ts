import { formatNumber } from './math';

// This boundary keeps economy code independent from a future arbitrary-precision implementation.
export const big = {
  add: (a: number, b: number) => a + b,
  mul: (a: number, b: number) => a * b,
  pow: (base: number, exponent: number) => base ** exponent,
  cmp: (a: number, b: number) => Math.sign(a - b),
  format: formatNumber,
};

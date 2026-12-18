// Small statistics helpers: no libraries needed.

// Error function (Abramowitz and Stegun 7.1.26), accurate to about 1.5e-7.
function erf(x) {
  const sign = x < 0 ? -1 : 1; x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return sign * y;
}
export const normalCdf = (z) => 0.5 * (1 + erf(z / Math.SQRT2));

// Wilson score interval for a proportion k out of n (95%).
export function wilson(k, n, z = 1.96) {
  if (!n) return { p: 0, lo: 0, hi: 0 };
  const p = k / n, z2 = z * z;
  const denom = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom;
  return { p, lo: Math.max(0, center - half), hi: Math.min(1, center + half) };
}

// Two-proportion z-test (pooled) with a 95% interval for the difference p2 - p1.
export function twoProportion(k1, n1, k2, n2) {
  if (!n1 || !n2) return null;
  const p1 = k1 / n1, p2 = k2 / n2, diff = p2 - p1;
  const pool = (k1 + k2) / (n1 + n2);
  const se0 = Math.sqrt(pool * (1 - pool) * (1 / n1 + 1 / n2));
  const z = se0 === 0 ? 0 : diff / se0;
  const p = Math.min(1, 2 * (1 - normalCdf(Math.abs(z))));
  const se = Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);
  return { diff, lo: diff - 1.96 * se, hi: diff + 1.96 * se, z, p };
}

export const pct = (x, d = 0) => (x * 100).toFixed(d) + '%';
export const formatP = (p) => (p < 0.001 ? 'p < 0.001' : 'p = ' + p.toFixed(3));

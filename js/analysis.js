import { itemRgb, meanRgb, itemFamily, inHueWindow, FAMILIES } from './color.js';
import { wilson, twoProportion, pct, formatP } from './stats.js';

export const between = (items, a, b) => items.filter((it) => it.y >= a && it.y < b);

// Average color per fixed-size bin. Bins with no paintings have rgb: null.
export function stripeBins(items, from, to, size = 10) {
  const bins = [];
  for (let a = from; a < to; a += size) {
    const inBin = between(items, a, a + size);
    bins.push({ from: a, to: a + size, n: inBin.length, rgb: meanRgb(inBin) });
  }
  return bins;
}

export function countBy(items, keyFn) {
  const m = new Map();
  for (const it of items) { const k = keyFn(it); m.set(k, (m.get(k) || 0) + 1); }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

export function median(vals) {
  if (!vals.length) return null;
  const s = vals.slice().sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// Share of each color family inside a window.
export function familyShares(items, a, b) {
  const inW = between(items, a, b), n = inW.length, shares = {};
  for (const f of FAMILIES) shares[f.id] = 0;
  for (const it of inW) shares[itemFamily(it)]++;
  for (const f of FAMILIES) shares[f.id] = n ? shares[f.id] / n : 0;
  return { n, shares };
}

// Sliding windows centered every `step` years. Windows with fewer than minN paintings have valid:false.
export function slidingBins(items, from, to, win = 30, step = 5, minN = 8) {
  const out = [];
  for (let c = from; c <= to; c += step) {
    const a = c - win / 2, b = c + win / 2, r = familyShares(items, a, b);
    out.push({ x: c, from: a, to: b, n: r.n, shares: r.shares, valid: r.n >= minN });
  }
  return out;
}

export const matches = (it, w) => it.s >= w.sMin && inHueWindow(it.h, w.hueFrom, w.hueTo);

// Compare the share of matching paintings in `years` before vs after a pigment's date.
export function testWindow(items, year, years, w) {
  const before = between(items, year - years, year), after = between(items, year, year + years);
  const k1 = before.filter((it) => matches(it, w)).length, k2 = after.filter((it) => matches(it, w)).length;
  return { year, years, n1: before.length, k1, n2: after.length, k2, test: twoProportion(k1, before.length, k2, after.length),
    ci1: wilson(k1, before.length), ci2: wilson(k2, after.length), matchesAfter: after.filter((it) => matches(it, w)) };
}

// Plain-language description of a test result. testsRun tightens the significance threshold.
export function describeTest(res, name, testsRun = 1) {
  if (res.n1 < 15 || res.n2 < 15) {
    return { verdict: 'too-few', text: `There are only ${res.n1} paintings before and ${res.n2} after ${res.year} in these windows. At least 15 on each side are needed before this tool will say anything.` };
  }
  const t = res.test, threshold = 0.05 / Math.max(1, testsRun);
  const dir = t.diff > 0 ? 'higher' : 'lower';
  const base = `${pct(res.ci1.p, 1)} of ${res.n1} paintings before ${res.year} fall in the window, versus ${pct(res.ci2.p, 1)} of ${res.n2} after. The share is ${dir} by ${pct(Math.abs(t.diff), 1)} points (95% interval ${pct(t.lo, 1)} to ${pct(t.hi, 1)}; ${formatP(t.p)}).`;
  if (t.p < threshold) return { verdict: 'significant', text: `${base} After adjusting for your ${testsRun} test${testsRun === 1 ? '' : 's'} (threshold ${threshold.toFixed(4)}), this is unlikely to be chance alone. That does not show that ${name} caused it: see the caveats below.` };
  return { verdict: 'not-significant', text: `${base} This does not clear the threshold of ${threshold.toFixed(4)} adjusted for your ${testsRun} test${testsRun === 1 ? '' : 's'}, so it could easily be chance.` };
}

export { itemRgb };

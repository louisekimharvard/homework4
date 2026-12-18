// Builds a large sample of colors that can be mixed from the pigment list, then filters it
// by year. Every sample remembers its recipe, so the page can show how to make it.
import { PIGMENTS, WHITE_ID, BLACK_ID } from './data.js';
import { hexToRgb, mixRgb, rgbToLab, rgbToHsv } from './color.js';

const rgbs = PIGMENTS.map((p) => hexToRgb(p.hex));
const W = PIGMENTS.findIndex((p) => p.id === WHITE_ID), K = PIGMENTS.findIndex((p) => p.id === BLACK_ID);

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function add(out, recipe) {
  const rgb = mixRgb(recipe.map(([i, w]) => [rgbs[i], w]));
  const lab = rgbToLab(rgb);
  out.push({ recipe, rgb, lab, lch: [lab[0], Math.hypot(lab[1], lab[2]), (Math.atan2(lab[2], lab[1]) * 180 / Math.PI + 360) % 360], hsv: rgbToHsv(rgb), maxYear: Math.max(...recipe.map(([i]) => PIGMENTS[i].year)) });
}

export function buildGamut() {
  const out = [], n = PIGMENTS.length;
  const tints = [[0, 0], [0.2, 0], [0.4, 0], [0.65, 0], [0, 0.15], [0.3, 0.15]]; // [white share, black share]
  const withTint = (base, tw, tk) => {
    const r = base.map(([i, w]) => [i, w * (1 - tw - tk)]);
    if (tw) r.push([W, tw]); if (tk) r.push([K, tk]);
    return r;
  };
  for (let i = 0; i < n; i++) for (const [tw, tk] of tints) add(out, withTint([[i, 1]], tw, tk));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (const w of [0.2, 0.35, 0.5, 0.65, 0.8]) for (const [tw, tk] of tints) add(out, withTint([[i, w], [j, 1 - w]], tw, tk));
  const rand = rng(11);
  for (let t = 0; t < 7000; t++) {
    const i = Math.floor(rand() * n); let j = Math.floor(rand() * n), k = Math.floor(rand() * n);
    if (i === j || j === k || i === k) continue;
    const a = 0.15 + rand() * 0.7, b = (1 - a) * rand(), c = 1 - a - b; const [tw, tk] = tints[Math.floor(rand() * tints.length)];
    add(out, withTint([[i, a], [j, b], [k, Math.max(c, 0.05)]], tw, tk));
  }
  return out;
}

export const availableAt = (all, year) => all.filter((g) => g.maxYear <= year);

// Reach of a set of samples: the area of the shape traced by the most vivid mid-light color
// (largest Lab chroma) in each of 36 hue directions. Compare it with the full palette's area.
export function reach(samples) {
  const best = new Array(36).fill(0);
  for (const g of samples) { const [L, C, H] = g.lch; if (L < 20 || L > 92) continue; const k = Math.floor(H / 10) % 36; if (C > best[k]) best[k] = C; }
  let area = 0; for (let k = 0; k < 36; k++) area += 0.5 * best[k] * best[(k + 1) % 36] * Math.sin(Math.PI / 18);
  return area;
}

export function nearest(samples, lab) {
  let best = null, bd = Infinity;
  for (const g of samples) { const d = Math.hypot(g.lab[0] - lab[0], g.lab[1] - lab[1], g.lab[2] - lab[2]); if (d < bd) { bd = d; best = g; } }
  return { sample: best, de: bd };
}

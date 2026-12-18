// Color helpers. Hue is 0-359 degrees; saturation and lightness are 0-100.

export const normHue = (h) => ((h % 360) + 360) % 360;

export function hslToRgb(h, s, l) {
  h = normHue(h) / 360; s /= 100; l /= 100;
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t) => {
    if (t < 0) t += 1; if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
}

export const rgbCss = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
export const rgbHex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');

export function itemRgb(it) {
  return it._rgb || (it._rgb = hslToRgb(it.h, it.s, it.l));
}
export const itemCss = (it) => rgbCss(itemRgb(it));

// Average colors in squared space, which is closer to how light mixes than a plain mean.
export function meanRgb(items) {
  if (!items.length) return null;
  let r = 0, g = 0, b = 0;
  for (const it of items) { const c = itemRgb(it); r += c[0] * c[0]; g += c[1] * c[1]; b += c[2] * c[2]; }
  const n = items.length;
  return [Math.round(Math.sqrt(r / n)), Math.round(Math.sqrt(g / n)), Math.round(Math.sqrt(b / n))];
}

export function rgbDistance(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

// True if hue h falls in the window from..to. A window with from > to wraps past 360.
export function inHueWindow(h, from, to) {
  h = normHue(h); from = normHue(from); to = normHue(to);
  return from <= to ? h >= from && h <= to : h >= from || h <= to;
}

export const FAMILIES = [
  { id: 'neutral', label: 'Neutral (gray, black, white)', color: '#9a948a' },
  { id: 'earth', label: 'Earth (brown, tan)', color: '#8a6a45' },
  { id: 'red', label: 'Red', color: '#c0392b' },
  { id: 'orange', label: 'Orange', color: '#e08a2e' },
  { id: 'yellow', label: 'Yellow', color: '#e3c43a' },
  { id: 'green', label: 'Green', color: '#4f9a5a' },
  { id: 'blue', label: 'Blue', color: '#3a6fb5' },
  { id: 'purple', label: 'Purple and pink', color: '#8a5aa8' }
];

export function family(h, s, l) {
  if (s < 10 || l < 8 || l > 92) return 'neutral';
  h = normHue(h);
  if (h >= 8 && h < 50 && l < 58 && s < 75) return 'earth';
  if (h >= 340 || h < 12) return 'red';
  if (h < 40) return 'orange';
  if (h < 70) return 'yellow';
  if (h < 165) return 'green';
  if (h < 260) return 'blue';
  return 'purple';
}
export const itemFamily = (it) => it._fam || (it._fam = family(it.h, it.s, it.l));

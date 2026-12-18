// Color math. Mixing is a simple stand-in for paint: a weighted geometric mean in linear light.
// It makes blue plus yellow come out green, as paint does, but real paint also depends on
// particle size, binder, opacity and layering.

export const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const rgbToHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const toLin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const toSrgb = (l) => 255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055);

const EPS = 0.004;
// parts: array of [rgb, weight]. Returns rgb.
export function mixRgb(parts) {
  const total = parts.reduce((s, p) => s + p[1], 0);
  if (!total) return [128, 128, 128];
  const out = [0, 0, 0];
  for (const [rgb, w] of parts) for (let i = 0; i < 3; i++) out[i] += (w / total) * Math.log(toLin(rgb[i]) + EPS);
  return out.map((v) => Math.max(0, toSrgb(Math.exp(v) - EPS)));
}

export function rgbToLab(c) {
  const [r, g, b] = c.map(toLin);
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
export const deltaE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export function rgbToHsv(c) {
  const [r, g, b] = c.map((v) => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [((h * 60) + 360) % 360, mx ? d / mx : 0, mx];
}

export function describeDiff(de) {
  return de < 3 ? 'indistinguishable' : de < 8 ? 'very close' : de < 15 ? 'close' : de < 30 ? 'noticeably different' : 'far off';
}

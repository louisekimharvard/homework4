import test from 'node:test';
import assert from 'node:assert/strict';
import { hexToRgb, mixRgb, rgbToLab, deltaE, rgbToHsv, describeDiff } from '../js/color.js';
import { buildGamut, availableAt, reach, nearest } from '../js/gamut.js';
import { PIGMENTS } from '../js/data.js';

test('blue plus yellow mixes to green, as paint does', () => {
  const g = mixRgb([[hexToRgb('#0047ab'), 1], [hexToRgb('#e8b300'), 1]]);
  assert.ok(g[1] > g[0] && g[1] > g[2], 'green channel should dominate: ' + g);
});
test('mixing a color with itself returns about that color', () => {
  const c = hexToRgb('#a8452f'), m = mixRgb([[c, 1], [c, 3]]);
  m.forEach((v, i) => assert.ok(Math.abs(v - c[i]) < 2));
});
test('white tint lightens', () => {
  assert.ok(rgbToLab(mixRgb([[hexToRgb('#2e5c9e'), 1], [hexToRgb('#f4f1e8'), 1]]))[0] > rgbToLab(hexToRgb('#2e5c9e'))[0]);
});
test('deltaE is zero for equal colors and grows with difference', () => {
  assert.equal(deltaE(rgbToLab([10, 20, 30]), rgbToLab([10, 20, 30])), 0);
  assert.ok(deltaE(rgbToLab([0, 0, 0]), rgbToLab([255, 255, 255])) > 90);
});
test('rgbToHsv', () => {
  assert.deepEqual(rgbToHsv([255, 0, 0]).map(Math.round), [0, 1, 1]);
  assert.equal(Math.round(rgbToHsv([0, 0, 255])[0]), 240);
  assert.equal(describeDiff(1), 'indistinguishable');
});
test('pigments are unique and dated sensibly', () => {
  assert.equal(new Set(PIGMENTS.map((p) => p.id)).size, PIGMENTS.length);
  const y = (id) => PIGMENTS.find((p) => p.id === id).year;
  assert.ok(y('prussian') === 1706 && y('cobalt') === 1802 && y('viridian') === 1859);
});
test('the reachable palette grows over time, and nothing is available before its date', () => {
  const all = buildGamut();
  const c1500 = reach(availableAt(all, 1500)), c1750 = reach(availableAt(all, 1750)), c1900 = reach(availableAt(all, 1900));
  assert.ok(c1500 < c1750 && c1750 < c1900, [c1500, c1750, c1900].join(','));
  assert.ok(c1500 / c1900 > 0.3 && c1500 / c1900 < 0.9, 'coverage in 1500 should be a meaningful partial share');
  assert.ok(availableAt(all, 1500).every((g) => g.maxYear <= 1500));
});
test('a bright green is mixed more closely in 1900 than in 1450', () => {
  const all = buildGamut(), lab = rgbToLab(hexToRgb('#4fc05b'));
  assert.ok(nearest(availableAt(all, 1900), lab).de <= nearest(availableAt(all, 1450), lab).de);
});

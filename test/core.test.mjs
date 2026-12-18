import test from 'node:test';
import assert from 'node:assert/strict';
import { hslToRgb, inHueWindow, family, meanRgb } from '../js/color.js';
import { wilson, twoProportion, normalCdf } from '../js/stats.js';
import { normalize, strategyAUrl, inScope } from '../js/api.js';
import { stripeBins, testWindow, describeTest, slidingBins } from '../js/analysis.js';

const mk = (y, h, s = 60, l = 50) => ({ id: Math.random(), y, h, s, l });

test('hslToRgb primaries', () => {
  assert.deepEqual(hslToRgb(0, 100, 50), [255, 0, 0]);
  assert.deepEqual(hslToRgb(120, 100, 50), [0, 255, 0]);
  assert.deepEqual(hslToRgb(240, 100, 50), [0, 0, 255]);
  assert.deepEqual(hslToRgb(0, 0, 50), [128, 128, 128]);
});
test('hue windows wrap around 360', () => {
  assert.ok(inHueWindow(350, 340, 20)); assert.ok(inHueWindow(10, 340, 20)); assert.ok(!inHueWindow(180, 340, 20));
  assert.ok(inHueWindow(210, 205, 235)); assert.ok(!inHueWindow(240, 205, 235));
});
test('families', () => {
  assert.equal(family(200, 5, 50), 'neutral'); assert.equal(family(30, 40, 35), 'earth');
  assert.equal(family(5, 80, 50), 'red'); assert.equal(family(220, 70, 50), 'blue'); assert.equal(family(120, 50, 40), 'green');
});
test('mean color of identical items is that color', () => {
  const c = meanRgb([mk(1500, 0, 100, 50), mk(1500, 0, 100, 50)]); assert.deepEqual(c, [255, 0, 0]);
  assert.equal(meanRgb([]), null);
});
test('normalCdf', () => {
  assert.ok(Math.abs(normalCdf(0) - 0.5) < 1e-6); assert.ok(Math.abs(normalCdf(1.96) - 0.975) < 1e-3);
});
test('wilson interval contains the proportion', () => {
  const w = wilson(30, 100); assert.ok(w.lo < 0.3 && w.hi > 0.3 && w.lo > 0.2 && w.hi < 0.4);
  assert.deepEqual(wilson(0, 0), { p: 0, lo: 0, hi: 0 });
});
test('two-proportion test: identical shares give p near 1, big gap gives tiny p', () => {
  assert.ok(twoProportion(20, 100, 20, 100).p > 0.99);
  const t = twoProportion(10, 200, 80, 200); assert.ok(t.p < 1e-6 && t.diff > 0 && t.lo > 0);
  assert.equal(twoProportion(1, 0, 1, 5), null);
});
test('normalize keeps good records and drops bad ones', () => {
  const good = { id: 1, title: 'A', image_id: 'x', color: { h: 200, s: 50, l: 40 }, date_start: 1600, date_end: 1610, artwork_type_title: 'Painting', is_public_domain: true };
  assert.equal(normalize(good).y, 1605);
  assert.equal(normalize({ ...good, image_id: null }), null);
  assert.equal(normalize({ ...good, color: null }), null);
  assert.equal(normalize({ ...good, date_start: 1500, date_end: 1700 }), null);
  assert.equal(normalize({ ...good, artwork_type_title: 'Print' }), null);
  assert.equal(normalize({ ...good, is_public_domain: false }), null);
  assert.ok(!inScope({ y: 1399 })); assert.ok(inScope({ y: 1899.5 })); assert.ok(!inScope({ y: 1900 }));
});
test('strategy A url is valid JSON in params', () => {
  const u = new URL(strategyAUrl(2)); const p = JSON.parse(u.searchParams.get('params'));
  assert.equal(p.page, 2); assert.equal(p.limit, 100); assert.ok(p.fields.includes('color'));
});
test('stripeBins averages per decade', () => {
  const b = stripeBins([mk(1405, 0, 100, 50), mk(1500, 120, 100, 50)], 1400, 1520, 10);
  assert.equal(b.length, 12); assert.equal(b[0].n, 1); assert.equal(b[1].rgb, null);
});
test('testWindow detects a planted shift and describeTest respects the multiple-test threshold', () => {
  const items = [];
  for (let i = 0; i < 60; i++) items.push(mk(1680 + (i % 20), 30)); // before: not blue
  for (let i = 0; i < 60; i++) items.push(mk(1707 + (i % 30), i % 2 ? 220 : 30)); // after: half blue
  const w = { hueFrom: 205, hueTo: 235, sMin: 20 };
  const r = testWindow(items, 1706, 40, w);
  assert.equal(r.k1, 0); assert.ok(r.k2 > 20);
  assert.equal(describeTest(r, 'Prussian blue', 1).verdict, 'significant');
  assert.equal(describeTest(r, 'Prussian blue', 1e9).verdict, 'not-significant');
  assert.equal(describeTest(testWindow(items, 1706, 5, w), 'x', 1).verdict, 'too-few');
});
test('slidingBins marks sparse windows invalid', () => {
  const bins = slidingBins([mk(1500, 10)], 1415, 1885, 30, 5, 8);
  assert.ok(bins.every((b) => !b.valid));
});

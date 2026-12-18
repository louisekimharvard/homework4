// Canvas charts: color stripes, a scatter plot with brushing, and a stacked share chart.

import { rgbCss, itemCss, FAMILIES } from './color.js';

const tok = (name, fallback) => (getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback);

// Size a canvas to its container at the device pixel ratio. Returns a 2D context in CSS pixels.
export function fit(canvas, heightCss) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(280, Math.floor(canvas.parentElement.clientWidth));
  canvas.style.width = w + 'px'; canvas.style.height = heightCss + 'px';
  canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(heightCss * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h: heightCss };
}

export function observe(canvas, redraw) {
  if (typeof ResizeObserver === 'undefined') { window.addEventListener('resize', redraw); return; }
  let last = 0;
  new ResizeObserver(() => { const w = canvas.parentElement.clientWidth; if (w !== last) { last = w; redraw(); } }).observe(canvas.parentElement);
}

// Place marker labels in as few rows as possible without overlapping.
export function layoutMarkers(ctx, markers, xOf) {
  ctx.font = '600 11px system-ui, sans-serif';
  const ends = [], slots = [];
  for (const m of markers) {
    const x = xOf(m.year), w = ctx.measureText(m.short).width + 8;
    let row = 0; while (ends[row] !== undefined && ends[row] > x - 2) row++;
    ends[row] = x + w; slots.push({ m, x, row, w });
  }
  return { slots, rows: ends.length || 1 };
}
function drawMarkers(ctx, layout, top, bottom, w) {
  ctx.save(); ctx.font = '600 11px system-ui, sans-serif'; ctx.textBaseline = 'middle';
  for (const s of layout.slots) {
    ctx.strokeStyle = tok('--fg', '#222'); ctx.globalAlpha = 0.55; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(s.x + 0.5, 6 + s.row * 15 + 8); ctx.lineTo(s.x + 0.5, bottom); ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = 1;
    const tx = Math.min(s.x + 4, w - s.w + 4);
    ctx.fillStyle = tok('--fg', '#222'); ctx.fillText(s.m.short, tx, 6 + s.row * 15 + 8);
  }
  ctx.restore();
}

function hatch(ctx, x, y, w, h) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = tok('--card', '#fff'); ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = tok('--line', '#ccc'); ctx.lineWidth = 1;
  for (let i = -h; i < w; i += 6) { ctx.beginPath(); ctx.moveTo(x + i, y + h); ctx.lineTo(x + i + h, y); ctx.stroke(); }
  ctx.restore();
}

export function drawStripes(canvas, opts) {
  const S = (canvas.__s = { ...(canvas.__s || {}), ...opts });
  const { bins, from, to, markers = [] } = S;
  const { ctx, w, h } = fit(canvas, 190);
  const xOf = (y) => ((y - from) / (to - from)) * w;
  const layout = layoutMarkers(ctx, markers, xOf);
  const top = 12 + layout.rows * 15, bottom = h - 22;
  ctx.clearRect(0, 0, w, h);
  bins.forEach((b, i) => {
    const x = xOf(b.from), bw = xOf(b.to) - x;
    if (b.rgb) { ctx.fillStyle = rgbCss(b.rgb); ctx.fillRect(x, top, bw + 0.5, bottom - top); } else hatch(ctx, x, top, bw, bottom - top);
    if (S.hover === i) { ctx.strokeStyle = tok('--fg', '#111'); ctx.lineWidth = 2; ctx.strokeRect(x + 1, top + 1, bw - 2, bottom - top - 2); }
  });
  ctx.fillStyle = tok('--muted', '#666'); ctx.font = '11px system-ui, sans-serif'; ctx.textBaseline = 'alphabetic';
  for (let y = from; y <= to; y += 50) { ctx.textAlign = y === from ? 'left' : y === to ? 'right' : 'center'; ctx.fillText(String(y), xOf(y), h - 6); }
  drawMarkers(ctx, layout, top, bottom, w);
  S.geom = { xOf, top, bottom };
  if (!canvas.__wired) {
    canvas.__wired = true;
    const idx = (e) => { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, s = canvas.__s; const i = Math.floor((x / r.width) * (s.to - s.from) / (s.bins[0].to - s.bins[0].from)); return i >= 0 && i < s.bins.length ? i : null; };
    canvas.addEventListener('pointermove', (e) => { const s = canvas.__s, i = idx(e); if (i !== s.hover) { s.hover = i; drawStripes(canvas, {}); s.onHover && s.onHover(i == null ? null : s.bins[i]); } });
    canvas.addEventListener('pointerleave', () => { const s = canvas.__s; s.hover = null; drawStripes(canvas, {}); s.onHover && s.onHover(null); });
  }
}

const METRICS = {
  hue: { label: 'Hue (degrees)', max: 360, get: (it) => it.h, ticks: [0, 60, 120, 180, 240, 300, 360] },
  light: { label: 'Lightness (%)', max: 100, get: (it) => it.l, ticks: [0, 25, 50, 75, 100] },
  sat: { label: 'Saturation (%)', max: 100, get: (it) => it.s, ticks: [0, 25, 50, 75, 100] }
};

export function drawScatter(canvas, opts) {
  const S = (canvas.__s = { ...(canvas.__s || {}), ...opts });
  const { items, from, to, metric, range } = S, M = METRICS[metric];
  const { ctx, w, h } = fit(canvas, 360);
  const pad = { l: 44, r: 10, t: 10, b: 24 };
  const xOf = (y) => pad.l + ((y - from) / (to - from)) * (w - pad.l - pad.r);
  const yOf = (v) => pad.t + (1 - v / M.max) * (h - pad.t - pad.b);
  const yearOf = (x) => from + ((x - pad.l) / (w - pad.l - pad.r)) * (to - from);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = tok('--muted', '#666'); ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = tok('--line', '#ddd'); ctx.lineWidth = 1;
  for (const t of M.ticks) { const y = yOf(t); ctx.beginPath(); ctx.moveTo(pad.l, y + 0.5); ctx.lineTo(w - pad.r, y + 0.5); ctx.stroke(); ctx.fillText(String(t), pad.l - 6, y); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  for (let y = from; y <= to; y += 50) ctx.fillText(String(y), xOf(y), h - 6);
  if (range) { ctx.fillStyle = 'rgba(120,120,120,.16)'; ctx.fillRect(xOf(range[0]), pad.t, xOf(range[1] + 1) - xOf(range[0]), h - pad.t - pad.b); }
  S.pts = items.map((it) => ({ it, x: xOf(it.y), y: yOf(M.get(it))}));
  for (const p of S.pts) {
    const inR = !range || (p.it.y >= range[0] && p.it.y <= range[1] + 1);
    ctx.globalAlpha = inR ? 1 : 0.25; ctx.fillStyle = itemCss(p.it);
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 0.6; ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (S.hot) { ctx.strokeStyle = tok('--fg', '#000'); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(S.hot.x, S.hot.y, 6, 0, 6.2832); ctx.stroke(); }
  if (S.drag) { const a = Math.min(S.drag.x0, S.drag.x1), b = Math.max(S.drag.x0, S.drag.x1); ctx.fillStyle = 'rgba(90,90,200,.18)'; ctx.fillRect(a, pad.t, b - a, h - pad.t - pad.b); }
  S.geom = { yearOf, pad, w, h };
  if (!canvas.__wired) {
    canvas.__wired = true;
    const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const nearest = (p) => { let best = null, bd = 100; for (const q of canvas.__s.pts) { const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (d < bd) { bd = d; best = q; } } return best; };
    canvas.addEventListener('pointerdown', (e) => { const p = pos(e); canvas.__s.drag = { x0: p.x, x1: p.x, moved: false, id: e.pointerId }; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      const s = canvas.__s, p = pos(e);
      if (s.drag) { s.drag.x1 = p.x; if (Math.abs(p.x - s.drag.x0) > 4) s.drag.moved = true; drawScatter(canvas, {}); return; }
      const n = nearest(p); if (n !== s.hot) { s.hot = n; drawScatter(canvas, {}); } s.onHover && s.onHover(n ? n.it : null, p);
    });
    canvas.addEventListener('pointerup', (e) => {
      const s = canvas.__s, d = s.drag; s.drag = null; if (!d) return;
      if (d.moved) { const a = s.geom.yearOf(Math.min(d.x0, d.x1)), b = s.geom.yearOf(Math.max(d.x0, d.x1)); s.onRange && s.onRange([Math.round(a), Math.round(b)]); }
      else { const n = nearest(pos(e)); if (n && s.onPick) s.onPick(n.it); }
      drawScatter(canvas, {});
    });
    canvas.addEventListener('pointerleave', () => { const s = canvas.__s; if (s.hot) { s.hot = null; drawScatter(canvas, {}); } s.onHover && s.onHover(null); });
    canvas.addEventListener('dblclick', () => { const s = canvas.__s; s.onRange && s.onRange(null); });
  }
}

export function drawStacked(canvas, opts) {
  const S = (canvas.__s = { ...(canvas.__s || {}), ...opts });
  const { bins, from, to } = S;
  const { ctx, w, h } = fit(canvas, 330);
  const pad = { l: 40, r: 10, t: 8 }, plotB = h - 78, stripT = h - 52, stripB = h - 22;
  const xOf = (y) => pad.l + ((y - from) / (to - from)) * (w - pad.l - pad.r);
  const yOf = (v) => pad.t + (1 - v) * (plotB - pad.t);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = tok('--muted', '#666'); ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (const t of [0, 0.5, 1]) ctx.fillText(Math.round(t * 100) + '%', pad.l - 6, yOf(t));
  // Draw runs of valid bins as stacked polygons.
  let i = 0;
  while (i < bins.length) {
    if (!bins[i].valid) { i++; continue; }
    let j = i; while (j + 1 < bins.length && bins[j + 1].valid) j++;
    const run = bins.slice(i, j + 1), cum = run.map(() => 0);
    FAMILIES.forEach((f) => {
      const lower = cum.slice();
      run.forEach((b, k) => { cum[k] += b.shares[f.id]; });
      ctx.beginPath();
      run.forEach((b, k) => { const x = xOf(b.x), y = yOf(cum[k]); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      for (let k = run.length - 1; k >= 0; k--) ctx.lineTo(xOf(run[k].x), yOf(lower[k]));
      ctx.closePath(); ctx.fillStyle = f.color; ctx.fill();
    });
    i = j + 1;
  }
  // Density strip: how many paintings stand behind each window.
  const maxN = Math.max(1, ...bins.map((b) => b.n)), step = bins.length > 1 ? xOf(bins[1].x) - xOf(bins[0].x) : 6;
  bins.forEach((b) => { const bh = (b.n / maxN) * (stripB - stripT); ctx.fillStyle = b.valid ? tok('--muted', '#888') : '#c97b6a'; ctx.globalAlpha = 0.65; ctx.fillRect(xOf(b.x) - step / 2, stripB - bh, step + 0.5, bh); });
  ctx.globalAlpha = 1; ctx.fillStyle = tok('--muted', '#666'); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(`Paintings per window (max ${maxN}); red = too few`, pad.l, stripT - 4);
  ctx.textAlign = 'center';
  for (let y = from; y <= to; y += 50) ctx.fillText(String(y), xOf(y), h - 6);
  if (S.hover != null && bins[S.hover]) { const x = xOf(bins[S.hover].x); ctx.strokeStyle = tok('--fg', '#000'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, stripB); ctx.stroke(); }
  S.geom = { xOf };
  if (!canvas.__wired) {
    canvas.__wired = true;
    canvas.addEventListener('pointermove', (e) => {
      const s = canvas.__s, r = canvas.getBoundingClientRect(), year = s.from + (((e.clientX - r.left) - 40) / (r.width - 50)) * (s.to - s.from);
      let best = null, bd = 1e9; s.bins.forEach((b, k) => { const d = Math.abs(b.x - year); if (d < bd) { bd = d; best = k; } });
      if (best !== s.hover) { s.hover = best; drawStacked(canvas, {}); s.onHover && s.onHover(s.bins[best]); }
    });
    canvas.addEventListener('pointerleave', () => { const s = canvas.__s; s.hover = null; drawStacked(canvas, {}); s.onHover && s.onHover(null); });
  }
}

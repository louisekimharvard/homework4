import { PIGMENTS, TARGETS, YEAR_MIN, YEAR_MAX } from './data.js';
import { hexToRgb, rgbToHex, mixRgb, rgbToLab, deltaE, describeDiff } from './color.js';
import { buildGamut, availableAt, reach, nearest } from './gamut.js';

const $ = (id) => document.getElementById(id);
const css = (rgb) => `rgb(${rgb.map(Math.round).join(',')})`;
const rgbs = PIGMENTS.map((p) => hexToRgb(p.hex));
const ALL = buildGamut();
const CMAX = Math.max(...ALL.map((g) => g.lch[1]));
const FULL_REACH = reach(ALL);
const state = { year: 1500, sel: [], target: 0 };
const MAX_SEL = 4;

// Coverage for every 10 years, for the sparkline.
const COVER = [];
for (let y = YEAR_MIN; y <= YEAR_MAX; y += 10) COVER.push([y, reach(availableAt(ALL, y)) / FULL_REACH]);
const coverage = (y) => reach(availableAt(ALL, y)) / FULL_REACH;

const isAvail = (i) => PIGMENTS[i].year <= state.year;
const tok = (n, f) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || f;

// ---------------------------------------------------------------- year
function renderYear() {
  $('yearOut').textContent = state.year;
  const have = PIGMENTS.filter((p) => p.year <= state.year), fresh = have.filter((p) => p.year > state.year - 25);
  const newest = have.slice().sort((a, b) => b.year - a.year)[0];
  $('yearNote').textContent = `${have.length} of ${PIGMENTS.length} pigments are available.` + (fresh.length ? ` New in the last 25 years: ${fresh.map((p) => `${p.name} (${p.year})`).join(', ')}.` : ` Nothing new has arrived in the last 25 years; the newest is ${newest.name} (${newest.year}).`);
  document.querySelectorAll('#yearChips button').forEach((b) => b.classList.toggle('on', +b.dataset.y === state.year));
}

function renderPigs() {
  const box = $('pigs'); box.replaceChildren();
  PIGMENTS.forEach((p, i) => {
    const ok = isAvail(i), on = state.sel.some((s) => s.i === i);
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'pig' + (ok ? '' : ' locked') + (on ? ' sel' : ''); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-disabled', String(!ok));
    b.title = p.note;
    const dot = document.createElement('span'); dot.className = 'dot'; dot.style.background = p.hex;
    const t = document.createElement('div'); const nm = document.createElement('b'); nm.textContent = p.name;
    if (ok && p.year > state.year - 25 && p.year > 1400) { const n = document.createElement('span'); n.className = 'new'; n.textContent = 'NEW'; nm.append(n); }
    const sm = document.createElement('span'); sm.className = 's'; sm.textContent = ok ? (p.year > 1400 ? `from about ${p.year}` : 'before 1400') : `not until about ${p.year}`;
    t.append(nm, sm); b.append(dot, t);
    b.addEventListener('click', () => {
      if (!ok) { $('trayHint').textContent = `${p.name} wasn't available yet in ${state.year}. Move the year slider to ${p.year} or later.`; return; }
      const k = state.sel.findIndex((s) => s.i === i);
      if (k >= 0) state.sel.splice(k, 1);
      else if (state.sel.length < MAX_SEL) state.sel.push({ i, w: 10 });
      else { $('trayHint').textContent = `The tray holds ${MAX_SEL} pigments. Remove one first.`; return; }
      renderAll();
    });
    box.append(b);
  });
}

// ---------------------------------------------------------------- mixer
const mixNow = () => (state.sel.length ? mixRgb(state.sel.map((s) => [rgbs[s.i], s.w])) : null);

function renderTray() {
  const tray = $('tray'); tray.replaceChildren();
  state.sel.forEach((s, k) => {
    const row = document.createElement('div'); row.className = 't';
    const dot = document.createElement('i'); dot.style.background = PIGMENTS[s.i].hex;
    const nm = document.createElement('span'); nm.textContent = PIGMENTS[s.i].name;
    const sl = document.createElement('input'); sl.type = 'range'; sl.min = 1; sl.max = 20; sl.value = s.w; sl.setAttribute('aria-label', `Amount of ${PIGMENTS[s.i].name}`);
    sl.addEventListener('input', () => { s.w = +sl.value; renderMixOnly(); });
    const rm = document.createElement('button'); rm.type = 'button'; rm.textContent = '×'; rm.setAttribute('aria-label', `Remove ${PIGMENTS[s.i].name}`);
    rm.addEventListener('click', () => { state.sel.splice(k, 1); renderAll(); });
    row.append(dot, nm, sl, rm); tray.append(row);
  });
  if (state.sel.length) $('trayHint').textContent = 'Drag the sliders to change how much of each pigment goes in.';
  else if (!$('trayHint').textContent.includes("wasn't") ) $('trayHint').textContent = `Choose up to ${MAX_SEL} pigments above, then set how much of each to use.`;
  renderMixOnly();
}

function renderMixOnly() {
  const m = mixNow();
  $('mixSw').style.background = m ? css(m) : 'transparent';
  $('mixHex').textContent = m ? rgbToHex(m).toUpperCase() : '\u00a0';
  renderChallenge();
}

// ---------------------------------------------------------------- challenge
let bestNow = null;
function renderChallenge() {
  const t = TARGETS[state.target], tRgb = hexToRgb(t.hex), tLab = rgbToLab(tRgb);
  const avail = availableAt(ALL, state.year);
  const best = nearest(avail, tLab), full = nearest(ALL, tLab), m = mixNow();
  bestNow = best.sample;
  $('tSw').style.background = t.hex; $('tCap').innerHTML = `<b>${t.name}</b>`;
  $('bSw').style.background = css(best.sample.rgb); $('bCap').textContent = `Best possible in ${state.year}: ${describeDiff(best.de)} (ΔE ${best.de.toFixed(1)})`;
  $('fSw').style.background = css(full.sample.rgb); $('fCap').textContent = `Best with the 1900 palette: ΔE ${full.de.toFixed(1)}`;
  if (m) { const de = deltaE(rgbToLab(m), tLab); $('ySw').style.background = css(m); $('yCap').textContent = `Your mix: ${describeDiff(de)} (ΔE ${de.toFixed(1)})`; }
  else { $('ySw').style.background = 'transparent'; $('yCap').textContent = 'Your mix: empty tray'; }
  const gap = best.de - full.de;
  $('verdict').textContent = gap < 2 ? `With the pigments of ${state.year}, ${t.name.toLowerCase()} is about as close as it ever gets. Later pigments barely help.` : `In ${state.year} the closest anyone could get to ${t.name.toLowerCase()} was ${describeDiff(best.de)}; the 1900 palette gets ${describeDiff(full.de)}. Try sliding the year to see where it improves.`;
  const parts = best.sample.recipe.filter(([, w]) => w >= 0.03).sort((a, b) => b[1] - a[1]);
  $('recipe').textContent = 'Best recipe this year: ' + parts.map(([i, w]) => `${Math.round(w * 100)}% ${PIGMENTS[i].name}`).join(', ') + '.';
}

// ---------------------------------------------------------------- gamut wheel
function renderGamut() {
  const cv = $('gamutCv'), ctx = cv.getContext('2d'), S = cv.width, R = S / 2 - 6;
  ctx.clearRect(0, 0, S, S);
  ctx.strokeStyle = tok('--line', '#ccc'); ctx.lineWidth = 1;
  for (const r of [R / 3, (2 * R) / 3, R]) { ctx.beginPath(); ctx.arc(S / 2, S / 2, r, 0, 6.2832); ctx.stroke(); }
  const plot = (g, style) => {
    const [L, C, H] = g.lch; if (L < 15) return;
    const a = (H - 90) * Math.PI / 180, r = Math.min(1, C / CMAX) * R;
    ctx.fillStyle = style || css(g.rgb); ctx.fillRect(S / 2 + Math.cos(a) * r - 1.5, S / 2 + Math.sin(a) * r - 1.5, 3, 3);
  };
  const avail = availableAt(ALL, state.year);
  ctx.globalAlpha = 0.35; for (const g of ALL) if (g.maxYear > state.year) plot(g, tok('--line', '#bbb')); ctx.globalAlpha = 1;
  for (const g of avail) plot(g);
  const cov = coverage(state.year);
  $('covBig').textContent = Math.round(cov * 100) + '%';
  $('covTxt').textContent = `of the full palette's reach was available in ${state.year}: how vivid a color you could mix in every hue direction.`;
  // sparkline
  const sc = $('covSpark'), c2 = sc.getContext('2d'), W = sc.width, H = sc.height, x = (y) => 6 + ((y - YEAR_MIN) / (YEAR_MAX - YEAR_MIN)) * (W - 12), yy = (v) => H - 8 - v * (H - 16);
  c2.clearRect(0, 0, W, H); c2.strokeStyle = tok('--accent', '#933'); c2.lineWidth = 2; c2.beginPath();
  COVER.forEach(([y, v], k) => { k ? c2.lineTo(x(y), yy(v)) : c2.moveTo(x(y), yy(v)); }); c2.stroke();
  c2.fillStyle = tok('--fg', '#000'); c2.beginPath(); c2.arc(x(state.year), yy(cov), 4.5, 0, 6.2832); c2.fill();
  c2.fillStyle = tok('--muted', '#777'); c2.font = '11px system-ui,sans-serif'; c2.fillText('1400', 4, H - 0); c2.textAlign = 'right'; c2.fillText('1900', W - 4, H - 0); c2.textAlign = 'left';
}

function renderHero() {
  const bins = new Map();
  for (const g of ALL) { const [h, s, v] = g.hsv; if (s < 0.5 || v < 0.45) continue; const k = Math.floor(h / 7.5); if (!bins.has(k) || g.hsv[1] * g.hsv[2] > bins.get(k).hsv[1] * bins.get(k).hsv[2]) bins.set(k, g); }
  $('heroStrip').replaceChildren(...[...bins.entries()].sort((a, b) => a[0] - b[0]).map(([, g]) => { const i = document.createElement('i'); i.style.background = css(g.rgb); return i; }));
}

// ---------------------------------------------------------------- wiring
function renderAll() {
  state.sel = state.sel.filter((s) => isAvail(s.i));
  renderYear(); renderPigs(); renderTray(); renderGamut();
}

$('yearSl').addEventListener('input', (e) => {
  const before = state.sel.length; state.year = +e.target.value; $('trayHint').textContent = '';
  renderAll();
  if (state.sel.length < before) $('trayHint').textContent = 'A pigment was removed from the tray because it did not exist yet in that year.';
});
[1400, 1500, 1650, 1706, 1802, 1860, 1900].forEach((y) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.y = y; b.textContent = y;
  b.addEventListener('click', () => { $('yearSl').value = y; $('yearSl').dispatchEvent(new Event('input')); });
  $('yearChips').append(b);
});
TARGETS.forEach((t, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (i === 0 ? ' on' : ''); b.textContent = t.name;
  b.addEventListener('click', () => { state.target = i; document.querySelectorAll('#targetChips button').forEach((x, j) => x.classList.toggle('on', j === i)); renderChallenge(); });
  $('targetChips').append(b);
});
$('btnLoad').addEventListener('click', () => {
  if (!bestNow) return;
  const parts = bestNow.recipe.slice().sort((a, b) => b[1] - a[1]).slice(0, MAX_SEL);
  state.sel = parts.map(([i, w]) => ({ i, w: Math.max(1, Math.round(w * 20)) }));
  $('trayHint').textContent = ''; renderAll();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener && matchMedia('(prefers-color-scheme: dark)').addEventListener('change', renderGamut);

renderHero(); renderAll();

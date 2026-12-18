import { loadAll, readCache, writeCache, clearCache, YEAR_MIN, YEAR_MAX } from './api.js';
import { FAMILIES, itemFamily, itemCss, rgbCss, hslToRgb } from './color.js';
import { PIGMENTS, allMarkers, pigmentById } from './pigments.js';
import { stripeBins, slidingBins, countBy, between, testWindow, describeTest, median } from './analysis.js';
import { drawStripes, drawScatter, drawStacked, observe } from './charts.js';
import { $, el, galleryCard, miniThumb, fillLightbox, openDialog, closeDialog, toCsv, download, barList, artistName, yearLabel } from './ui.js';

const FROM = YEAR_MIN, TO = YEAR_MAX + 1, PAGE = 48;
const state = { items: [], range: null, metric: 'hue', place: '', sort: 'year', fams: new Set(), shown: PAGE, win: 30, testKeys: new Set(), loading: false, abort: null, logLines: [] };

const log = (msg) => { state.logLines.push(`${new Date().toLocaleTimeString()}  ${msg}`); $('logBox').textContent = state.logLines.join('\n'); };

// ---------------------------------------------------------------- navigation
const SECS = [['question', 'The question'], ['data', 'Data'], ['stripes', 'Stripes'], ['dots', 'Dots'], ['browse', 'Browse'], ['shares', 'Shares'], ['test', 'Test'], ['caveats', 'Caveats'], ['about', 'About']];
function buildNav() {
  const nav = $('nav');
  SECS.forEach(([id, label]) => nav.append(el('a', { href: '#' + id, text: label, 'data-id': id })));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) nav.querySelectorAll('a').forEach((a) => a.classList.toggle('on', a.dataset.id === e.target.id)); }), { rootMargin: '-30% 0px -60% 0px' });
    SECS.forEach(([id]) => io.observe($(id)));
  }
}

// ---------------------------------------------------------------- loading
function setStatus(msg) { $('loadStatus').textContent = msg; }
function metrics(rows) { $('loadMetrics').replaceChildren(...rows.map(([k, v]) => el('div', { class: 'm' }, [el('b', { text: String(v) }), el('span', { text: k })]))); }

function clean(items) { return items.filter((it) => it.y >= FROM && it.y < TO); }

async function startLoad(force) {
  if (state.abort) state.abort.abort();
  if (force) clearCache();
  const cached = !force && readCache();
  if (cached && cached.items.length) {
    state.items = clean(cached.items);
    setStatus(`Loaded ${state.items.length} paintings from your browser's saved copy (downloaded ${new Date(cached.ts).toLocaleDateString()}). Use "Refresh" to fetch again.`);
    $('loadBar').value = 1; metrics([['paintings', state.items.length], ['source', 'saved copy']]);
    renderAll(); return;
  }
  state.abort = new AbortController(); state.loading = true; $('btnRefresh').disabled = true;
  state.items = []; $('loadBar').value = 0; setStatus('Contacting the Art Institute of Chicago…');
  try {
    const res = await loadAll({
      signal: state.abort.signal, log,
      onProgress: (p) => {
        $('loadBar').value = p.page / p.totalPages;
        setStatus(`Downloading page ${p.page} of ${p.totalPages}…`);
        metrics([['paintings kept', p.kept], ['records seen', p.received], ['requests', p.requests], ['strategy', p.strategy.split(' ')[0]]]);
      },
      onBatch: (b, all) => { state.items = all.slice(); if (all.length && (all.length < 300 || all.length % 500 < b.length)) renderAll(); }
    });
    state.items = clean(res.items); const saved = writeCache(state.items);
    $('loadBar').value = 1; setStatus(`Done. ${state.items.length} paintings loaded${saved ? ' and saved in your browser for two weeks' : ''}.`);
    metrics([['paintings', state.items.length], ['source', 'museum API']]);
  } catch (e) {
    if (e.name === 'AbortError') return;
    setStatus(`Could not load data from the museum (${e.message}). Open the connection log below for details, then try Refresh.`);
    log('Final error: ' + e.message);
    $('logBox').hidden = false; $('btnLog').setAttribute('aria-expanded', 'true'); $('btnLog').textContent = 'Hide connection log';
  } finally { state.loading = false; $('btnRefresh').disabled = false; renderAll(); }
}

// ---------------------------------------------------------------- shared selectors
const inRange = (it) => !state.range || (it.y >= state.range[0] && it.y <= state.range[1] + 1);
function filtered() {
  const f = state.items.filter((it) => inRange(it) && (!state.place || it.pl === state.place) && (!state.fams.size || state.fams.has(itemFamily(it))));
  const key = { year: (a, b) => a.y - b.y, hue: (a, b) => a.h - b.h, sat: (a, b) => b.s - a.s, light: (a, b) => b.l - a.l }[state.sort];
  return f.sort(key);
}
const openItem = (it) => { fillLightbox(it, state.items, openItem); openDialog($('lb')); };

// ---------------------------------------------------------------- rendering
function renderAll() { renderHero(); renderStripes(); renderScatter(); renderBrowse(); renderStacked(); renderTest(); renderCaveats(); }

function renderHero() {
  const bins = stripeBins(state.items, FROM, TO, 10);
  $('heroStrip').replaceChildren(...bins.map((b) => el('i', { style: `background:${b.rgb ? rgbCss(b.rgb) : 'rgba(128,128,128,.25)'}` })));
}

function renderStripes() {
  const bins = stripeBins(state.items, FROM, TO, 10);
  drawStripes($('stripeCv'), {
    bins, from: FROM, to: TO, markers: allMarkers(),
    onHover: (b) => { $('stripeInfo').textContent = !b ? 'Hover over the stripes.' : b.n ? `${b.from} to ${b.to - 1}: ${b.n} paintings, average color ${rgbCss(b.rgb)}.` : `${b.from} to ${b.to - 1}: no usable paintings in the data.`; }
  });
}

function renderScatter() {
  drawScatter($('scatterCv'), {
    items: state.items, from: FROM, to: TO, metric: state.metric, range: state.range,
    onHover: (it, p) => {
      const tip = $('tip'); if (!it) { tip.hidden = true; return; }
      tip.textContent = `${it.t} — ${artistName(it)}, ${yearLabel(it)}`; tip.hidden = false;
      const box = $('scatterBox').getBoundingClientRect();
      tip.style.left = Math.min(p.x + 12, box.width - 220) + 'px'; tip.style.top = Math.max(0, p.y - 36) + 'px';
    },
    onPick: openItem,
    onRange: (r) => { state.range = r; state.shown = PAGE; renderScatter(); renderBrowse(); }
  });
  $('btnResetRange').hidden = !state.range;
  const n = state.items.filter(inRange).length;
  $('rangeInfo').textContent = state.range ? `Selected ${state.range[0]} to ${state.range[1]}: ${n} paintings. The gallery below follows this selection.` : `Showing all ${state.items.length} paintings.`;
}

function renderChips() {
  const box = $('famChips'); box.replaceChildren();
  FAMILIES.forEach((f) => {
    const b = el('button', { type: 'button', class: 'chip' + (state.fams.has(f.id) ? ' on' : ''), 'aria-pressed': String(state.fams.has(f.id)) }, [el('i', { style: `background:${f.color}` }), document.createTextNode(f.label.split(' (')[0])]);
    b.addEventListener('click', () => { state.fams.has(f.id) ? state.fams.delete(f.id) : state.fams.add(f.id); state.shown = PAGE; renderChips(); renderBrowse(); });
    box.append(b);
  });
}

function renderBrowse() {
  const places = countBy(state.items.filter(inRange), (it) => it.pl || 'Unknown').slice(0, 40);
  const sel = $('placeSel'), cur = state.place;
  sel.replaceChildren(el('option', { value: '', text: 'All places' }), ...places.map(([p, n]) => el('option', { value: p === 'Unknown' ? '' : p, text: `${p} (${n})` })));
  sel.value = cur;
  const list = filtered(), shown = list.slice(0, state.shown);
  $('browseCount').textContent = `${list.length} paintings match. Showing ${shown.length}.`;
  $('gallery').replaceChildren(...shown.map((it) => galleryCard(it, openItem)));
  $('btnMore').hidden = list.length <= shown.length;
}

function renderStacked() {
  const bins = slidingBins(state.items, FROM + state.win / 2, TO - state.win / 2, state.win, 5, 8);
  $('legend').replaceChildren(...FAMILIES.map((f) => el('span', {}, [el('i', { style: `background:${f.color}` }), document.createTextNode(f.label)])));
  drawStacked($('stackCv'), {
    bins, from: FROM, to: TO,
    onHover: (b) => {
      if (!b) { $('stackInfo').textContent = 'Hover over the chart.'; return; }
      if (!b.valid) { $('stackInfo').textContent = `${b.from}–${b.to}: only ${b.n} paintings, too few to draw conclusions.`; return; }
      const top = FAMILIES.map((f) => [f.label.split(' (')[0], b.shares[f.id]]).sort((a, c) => c[1] - a[1]).slice(0, 3).map(([n, s]) => `${n} ${Math.round(s * 100)}%`).join(', ');
      $('stackInfo').textContent = `${Math.round(b.from)}–${Math.round(b.to)} (${b.n} paintings): ${top}.`;
    }
  });
}

// ---------------------------------------------------------------- hypothesis test
const W = () => ({ hueFrom: +$('hueFrom').value, hueTo: +$('hueTo').value, sMin: +$('sMin').value });
let testTimer = null;
function paintRamp() {
  const w = W(), ramp = $('hueRamp');
  ramp.style.background = 'linear-gradient(90deg,' + [...Array(13)].map((_, i) => rgbCss(hslToRgb(i * 30, 75, 55))).join(',') + ')';
  const a = $('hueWin1'), b = $('hueWin2'), pc = (h) => (h / 360) * 100;
  if (w.hueFrom <= w.hueTo) { a.style.left = pc(w.hueFrom) + '%'; a.style.width = Math.max(0.8, pc(w.hueTo - w.hueFrom)) + '%'; b.style.width = '0'; }
  else { a.style.left = pc(w.hueFrom) + '%'; a.style.width = pc(360 - w.hueFrom) + '%'; b.style.left = '0'; b.style.width = pc(w.hueTo) + '%'; }
  $('hueFromL').textContent = w.hueFrom + '°'; $('hueToL').textContent = w.hueTo + '°'; $('sMinL').textContent = w.sMin + '%'; $('yearsL').textContent = $('yearsSel').value + ' years';
}
function renderTest() {
  paintRamp();
  const p = pigmentById($('pigSel').value) || PIGMENTS[0], years = +$('yearsSel').value;
  $('pigSwatch').style.background = p.swatch; $('pigNote').textContent = p.note;
  const res = testWindow(state.items, p.year, years, W());
  const d = describeTest(res, p.name, Math.max(1, state.testKeys.size));
  $('testOut').className = 'test-out ' + d.verdict;
  $('testOut').replaceChildren(el('p', { text: d.text }));
  $('testCount').textContent = `You have tried ${state.testKeys.size || 1} setting${state.testKeys.size > 1 ? 's' : ''} so far this visit. The more you try, the stricter the threshold gets.`;
  const hits = res.matchesAfter.slice(0, 18);
  $('testStrip').replaceChildren(...hits.map((it) => miniThumb(it, openItem)));
}
function onTestInput() {
  paintRamp();
  clearTimeout(testTimer);
  testTimer = setTimeout(() => { state.testKeys.add([$('pigSel').value, ...Object.values(W()), $('yearsSel').value].join('|')); renderTest(); }, 700);
  renderTest();
}
function pickPigment() {
  const p = pigmentById($('pigSel').value); $('hueFrom').value = p.hueFrom; $('hueTo').value = p.hueTo; $('sMin').value = p.sMin;
  state.testKeys.add([p.id, p.hueFrom, p.hueTo, p.sMin, $('yearsSel').value].join('|')); renderTest();
}

function renderCaveats() {
  const places = countBy(state.items, (it) => it.pl || 'Unknown').slice(0, 8);
  barList($('placeBars'), places, places.length ? places[0][1] : 1);
  const rows = []; for (let a = FROM; a < TO; a += 25) rows.push([`${a}`, between(state.items, a, a + 25).length]);
  barList($('eraBars'), rows, Math.max(1, ...rows.map((r) => r[1])));
}

// ---------------------------------------------------------------- wiring
function wire() {
  $('btnRefresh').onclick = () => startLoad(true);
  $('btnLog').onclick = () => { const h = !$('logBox').hidden; $('logBox').hidden = h; $('btnLog').setAttribute('aria-expanded', String(!h)); $('btnLog').textContent = h ? 'Show connection log' : 'Hide connection log'; };
  $('metricSel').onchange = (e) => { state.metric = e.target.value; renderScatter(); };
  $('btnResetRange').onclick = () => { state.range = null; state.shown = PAGE; renderScatter(); renderBrowse(); };
  $('placeSel').onchange = (e) => { state.place = e.target.value; state.shown = PAGE; renderBrowse(); };
  $('sortSel').onchange = (e) => { state.sort = e.target.value; renderBrowse(); };
  $('btnMore').onclick = () => { state.shown += PAGE; renderBrowse(); };
  $('btnCsv').onclick = () => download('paintings-selection.csv', toCsv(filtered()));
  $('winSel').onchange = (e) => { state.win = +e.target.value; renderStacked(); };
  $('pigSel').replaceChildren(...PIGMENTS.map((p) => el('option', { value: p.id, text: `${p.name} (${p.year})` })));
  $('pigSel').onchange = pickPigment;
  ['hueFrom', 'hueTo', 'sMin', 'yearsSel'].forEach((id) => { $(id).oninput = onTestInput; });
  $('lbClose').onclick = () => closeDialog($('lb'));
  $('lb').addEventListener('click', (e) => { if (e.target === $('lb')) closeDialog($('lb')); });
  [['stripeCv', renderStripes], ['scatterCv', renderScatter], ['stackCv', renderStacked]].forEach(([id, fn]) => observe($(id), fn));
  matchMedia('(prefers-color-scheme: dark)').addEventListener && matchMedia('(prefers-color-scheme: dark)').addEventListener('change', renderAll);
}

buildNav(); wire(); renderChips(); pickPigment(); renderAll(); startLoad(false);

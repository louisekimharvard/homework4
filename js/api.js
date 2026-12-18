// Loader for the Art Institute of Chicago public API (https://api.artic.edu/docs).
// The museum allows about 60 anonymous requests per minute, so requests are spaced out.

export const BASE = 'https://api.artic.edu/api/v1';
export const PAGE_SIZE = 100;
export const YEAR_MIN = 1400;
export const YEAR_MAX = 1899;
const CACHE_KEY = 'color-of-time.v1';
const CACHE_TTL_MS = 14 * 24 * 3600 * 1000;
const FIELDS = ['id', 'title', 'artist_display', 'date_display', 'date_start', 'date_end', 'place_of_origin',
  'medium_display', 'image_id', 'color', 'artwork_type_title', 'is_public_domain'];

let IIIF = 'https://www.artic.edu/iiif/2';
export const setIiifBase = (u) => { if (u) IIIF = u.replace(/\/$/, ''); };
export const imgUrl = (imageId, w = 400) => `${IIIF}/${imageId}/full/${w},/0/default.jpg`;
export const pageUrl = (id) => `https://www.artic.edu/artworks/${id}`;

// Strategy A: one precise query. Strategy B: a looser query filtered in the browser.
export function strategyAUrl(page) {
  const params = {
    query: { bool: { must: [
      { term: { is_public_domain: true } },
      { match_phrase: { artwork_type_title: 'Painting' } },
      { range: { date_end: { gte: YEAR_MIN } } },
      { range: { date_start: { lte: YEAR_MAX } } },
      { exists: { field: 'image_id' } },
      { exists: { field: 'color.h' } }
    ] } },
    fields: FIELDS, limit: PAGE_SIZE, page
  };
  return `${BASE}/artworks/search?params=${encodeURIComponent(JSON.stringify(params))}`;
}
export function strategyBUrl(page) {
  const q = new URLSearchParams({ q: 'painting', 'query[term][is_public_domain]': 'true', fields: FIELDS.join(','), limit: String(PAGE_SIZE), page: String(page) });
  return `${BASE}/artworks/search?${q}`;
}
export const STRATEGIES = [
  { name: 'A (precise query)', url: strategyAUrl, maxPages: 60, clientFilter: false },
  { name: 'B (broad query, filtered here)', url: strategyBUrl, maxPages: 40, clientFilter: true }
];

// Turn a raw museum record into the compact record the page uses, or null if unusable.
export function normalize(raw) {
  if (!raw || !raw.image_id || !raw.color) return null;
  const { h, s, l } = raw.color;
  if (![h, s, l].every((v) => typeof v === 'number' && isFinite(v))) return null;
  const a = raw.date_start, b = raw.date_end;
  if (typeof a !== 'number' || typeof b !== 'number' || b < a) return null;
  if (b - a > 75) return null;
  if (raw.artwork_type_title && raw.artwork_type_title !== 'Painting') return null;
  if (raw.is_public_domain === false) return null;
  return { id: raw.id, t: raw.title || 'Untitled', a: raw.artist_display || '', dd: raw.date_display || '',
    y: (a + b) / 2, h: Math.round(h), s: Math.round(s), l: Math.round(l), pl: raw.place_of_origin || '',
    md: raw.medium_display || '', img: raw.image_id };
}
export const inScope = (it) => it.y >= YEAR_MIN && it.y < YEAR_MAX + 1;

const pack = (it) => [it.id, it.t, it.a, it.dd, it.y, it.h, it.s, it.l, it.pl, it.md, it.img];
const unpack = (r) => ({ id: r[0], t: r[1], a: r[2], dd: r[3], y: r[4], h: r[5], s: r[6], l: r[7], pl: r[8], md: r[9], img: r[10] });

export function readCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (!c || Date.now() - c.ts > CACHE_TTL_MS || !Array.isArray(c.items)) return null;
    return { ts: c.ts, items: c.items.map(unpack) };
  } catch (e) { return null; }
}
export function writeCache(items) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), items: items.map(pack) })); return true; }
  catch (e) { return false; }
}
export function clearCache() { try { localStorage.removeItem(CACHE_KEY); } catch (e) { /* ignore */ } }

const sleep = (ms, signal) => new Promise((res, rej) => {
  const t = setTimeout(res, ms);
  if (signal) signal.addEventListener('abort', () => { clearTimeout(t); rej(new DOMException('aborted', 'AbortError')); });
});

async function getJson(url, { fetchImpl, signal, log }) {
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetchImpl(url, { signal, headers: { Accept: 'application/json' } });
      if (res.status === 429) { log(`Rate limited (429). Waiting 8 seconds, attempt ${attempt}.`); await sleep(8000, signal); lastErr = new Error('HTTP 429'); continue; }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      lastErr = e; log(`Request failed (${e.message}). Attempt ${attempt} of 3.`);
      await sleep(1500 * attempt, signal);
    }
  }
  throw lastErr;
}

export async function loadAll({ fetchImpl = (u, o) => fetch(u, o), signal, log = () => {}, onProgress = () => {}, onBatch = () => {}, throttle = 1100 } = {}) {
  let lastErr = null;
  for (const strat of STRATEGIES) {
    const items = [], seen = new Set();
    let requests = 0, failed = 0, received = 0;
    try {
      log(`Trying strategy ${strat.name}.`);
      let totalPages = strat.maxPages;
      for (let page = 1; page <= Math.min(totalPages, strat.maxPages); page++) {
        const t0 = Date.now();
        requests++;
        const json = await getJson(strat.url(page), { fetchImpl, signal, log });
        if (json.config && json.config.iiif_url) setIiifBase(json.config.iiif_url);
        const pg = json.pagination || {};
        if (page === 1) {
          if (!pg.total) throw new Error('the museum returned no results for this query');
          totalPages = pg.total_pages || 1;
          log(`The museum reports ${pg.total} matching records in ${totalPages} pages.`);
        }
        const batch = [];
        for (const raw of json.data || []) {
          received++;
          const it = normalize(raw);
          if (!it || !inScope(it) || seen.has(it.id)) continue;
          seen.add(it.id); items.push(it); batch.push(it);
        }
        onBatch(batch, items);
        onProgress({ page, totalPages: Math.min(totalPages, strat.maxPages), kept: items.length, received, requests, failed, strategy: strat.name });
        const wait = throttle - (Date.now() - t0);
        if (wait > 0 && page < Math.min(totalPages, strat.maxPages)) await sleep(wait, signal);
      }
      if (!items.length) throw new Error('no usable paintings found');
      log(`Done. Kept ${items.length} paintings.`);
      return { items, strategy: strat.name };
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      lastErr = e; failed++;
      log(`Strategy ${strat.name} failed: ${e.message}.`);
    }
  }
  throw lastErr || new Error('could not load data');
}

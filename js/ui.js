// DOM helpers. All museum-supplied text goes in through textContent, never innerHTML.
import { itemCss, itemRgb, rgbDistance, rgbHex } from './color.js';
import { imgUrl, pageUrl } from './api.js';

export const $ = (id) => document.getElementById(id);

export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'style') node.setAttribute('style', v);
    else if (k === 'src') node.src = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const c of [].concat(children)) if (c) node.append(c);
  return node;
}

export const yearLabel = (it) => it.dd || String(it.y);
export const artistName = (it) => (it.a || 'Unknown artist').split('\n')[0];
export const altText = (it) => `${it.t}${it.a ? ' by ' + artistName(it) : ''}, ${yearLabel(it)}`;

export function galleryCard(it, onOpen) {
  const img = el('img', { src: imgUrl(it.img, 200), alt: altText(it), loading: 'lazy', decoding: 'async' });
  const dot = el('span', { class: 'dot', style: `background:${itemCss(it)}` });
  const cap = el('div', { class: 'cap' }, [el('b', { text: it.t, title: it.t }), el('span', {}, [dot, document.createTextNode(`${artistName(it)}, ${yearLabel(it)}`)])]);
  const btn = el('button', { type: 'button', class: 'gcard', 'aria-label': `Open ${altText(it)}` }, [el('div', { class: 'ph' }, [img]), cap]);
  btn.addEventListener('click', () => onOpen(it));
  return el('figure', {}, [btn]);
}

export function miniThumb(it, onOpen) {
  const img = el('img', { src: imgUrl(it.img, 200), alt: altText(it), loading: 'lazy', decoding: 'async' });
  const btn = el('button', { type: 'button', title: altText(it), 'aria-label': `Open ${altText(it)}` }, [img]);
  btn.addEventListener('click', () => onOpen(it));
  return btn;
}

export const citation = (it) => `${artistName(it)}, ${it.t}, ${yearLabel(it)}. Art Institute of Chicago. ${pageUrl(it.id)}`;

export function mostSimilar(it, all, n = 8) {
  const c = itemRgb(it);
  return all.filter((o) => o.id !== it.id).map((o) => [rgbDistance(c, itemRgb(o)), o]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
}

export const openDialog = (d) => { if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); } else d.setAttribute('open', ''); };
export const closeDialog = (d) => { if (typeof d.close === 'function') d.close(); else d.removeAttribute('open'); };

export function fillLightbox(it, all, onOpen) {
  $('lbImg').src = imgUrl(it.img, 843); $('lbImg').alt = altText(it);
  $('lbTitle').textContent = it.t;
  $('lbSub').textContent = [artistName(it), yearLabel(it), it.pl].filter(Boolean).join(' · ');
  $('lbSwatch').style.background = itemCss(it);
  $('lbHsl').textContent = `Museum's dominant color: hue ${it.h}°, saturation ${it.s}%, lightness ${it.l}% (${rgbHex(itemRgb(it))})`;
  $('lbMedium').textContent = it.md || '';
  $('lbLink').href = pageUrl(it.id); $('lbCopied').textContent = '';
  $('lbCopy').onclick = async () => {
    try { await navigator.clipboard.writeText(citation(it)); $('lbCopied').textContent = 'Citation copied.'; }
    catch (e) { $('lbCopied').textContent = citation(it); }
  };
  $('lbSimilar').replaceChildren(...mostSimilar(it, all).map((o) => miniThumb(o, onOpen)));
}

const csvCell = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export function toCsv(items) {
  const head = ['id', 'title', 'artist', 'date_display', 'year_used', 'hue', 'saturation', 'lightness', 'place_of_origin', 'museum_url'];
  return [head, ...items.map((i) => [i.id, i.t, artistName(i), i.dd, i.y, i.h, i.s, i.l, i.pl, pageUrl(i.id)])].map((r) => r.map(csvCell).join(',')).join('\n');
}
export function download(filename, text, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = el('a', { href: url, download: filename }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function barList(container, rows, max) {
  container.replaceChildren(...rows.map(([label, n]) => el('div', { class: 'b' }, [
    el('span', { text: label }),
    el('div', { class: 't' }, [el('span', { style: `width:${Math.max(1, (n / max) * 100)}%` })]),
    el('span', { class: 'n', text: String(n) })
  ])));
}

// Pigment dates are the commonly cited ones and are approximate. The hue windows are
// illustrative guesses about where a painting dominated by the pigment might land, not
// measurements of the pigments themselves.

export const PIGMENTS = [
  { id: 'prussian', name: 'Prussian blue', year: 1706, swatch: '#1c3a5e', hueFrom: 205, hueTo: 235, sMin: 20,
    note: 'Often dated to about 1706 in Berlin: the first modern synthetic pigment, a cheap deep blue.' },
  { id: 'cobalt', name: 'Cobalt blue', year: 1802, swatch: '#0047ab', hueFrom: 210, hueTo: 240, sMin: 30,
    note: 'Introduced around 1802 after Thenard\'s work. A clean, stable blue.' },
  { id: 'chrome', name: 'Chrome yellow', year: 1809, swatch: '#e8b300', hueFrom: 40, hueTo: 58, sMin: 40,
    note: 'Lead chromate yellow, available from about 1809 after chromium was identified.' },
  { id: 'emerald', name: 'Emerald green', year: 1814, swatch: '#1f9e6e', hueFrom: 140, hueTo: 170, sMin: 25,
    note: 'A brilliant copper-arsenic green first made around 1814.' },
  { id: 'ultramarine', name: 'Synthetic ultramarine', year: 1828, swatch: '#2a3b9c', hueFrom: 225, hueTo: 250, sMin: 25,
    note: 'Cheap artificial ultramarine, commonly dated to 1828, replaced costly ground lapis lazuli.' },
  { id: 'cadmium', name: 'Cadmium yellow', year: 1845, swatch: '#f2b705', hueFrom: 40, hueTo: 56, sMin: 50,
    note: 'Cadmium yellows came into commercial use in the 1840s. The date is approximate.' },
  { id: 'viridian', name: 'Viridian', year: 1859, swatch: '#0b7f6a', hueFrom: 150, hueTo: 175, sMin: 25,
    note: 'A transparent, stable green patented in France around 1859.' },
  { id: 'cerulean', name: 'Cerulean blue', year: 1860, swatch: '#2b8fc2', hueFrom: 190, hueTo: 210, sMin: 30,
    note: 'A sky blue sold as an artists\' color from about 1860.' },
  { id: 'alizarin', name: 'Synthetic alizarin', year: 1868, swatch: '#a0182b', hueFrom: 345, hueTo: 360, sMin: 35,
    note: 'Synthesized in 1868, it replaced madder-root red lakes over the following decades.' }
];

export const MARKERS = [
  { id: 'tube', name: 'Metal paint tube', year: 1841, short: 'Paint tube' },
  ...PIGMENTS.map((p) => ({ id: p.id, name: p.name, year: p.year, short: p.name.replace('Synthetic ', '').replace(/^./, (c) => c.toUpperCase()) }))
];
export const allMarkers = () => MARKERS.slice().sort((a, b) => a.year - b.year);
export const pigmentById = (id) => PIGMENTS.find((p) => p.id === id);

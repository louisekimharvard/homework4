// Pigment dates are approximate: the earliest year the pigment was in common use by European
// painters. Hex values are rough screen stand-ins; real pigments vary a lot with source and grind.
export const PIGMENTS = [
  { id: 'leadwhite', name: 'Lead white', year: 1400, hex: '#f4f1e8', note: 'Warm, dense, and toxic. The white of European painting for centuries.' },
  { id: 'ochreY', name: 'Yellow ochre', year: 1400, hex: '#c8963c', note: 'An iron-oxide earth. Cheap and found almost everywhere.' },
  { id: 'ochreR', name: 'Red ochre', year: 1400, hex: '#a8452f', note: 'Another iron-oxide earth, and one of humanity\'s oldest pigments.' },
  { id: 'umber', name: 'Raw umber', year: 1400, hex: '#6b4a2b', note: 'A brown earth containing manganese. Dries quickly in oil.' },
  { id: 'greenearth', name: 'Green earth', year: 1400, hex: '#8d9a74', note: 'A muted clay green, much used under flesh tones in Italian painting.' },
  { id: 'vermilion', name: 'Vermilion', year: 1400, hex: '#e03b24', note: 'Mercury sulfide: a brilliant, costly red, ground from cinnabar or made artificially.' },
  { id: 'leadtin', name: 'Lead-tin yellow', year: 1400, hex: '#e3c14f', note: 'A bright, opaque yellow used in Europe until roughly 1750.' },
  { id: 'orpiment', name: 'Orpiment', year: 1400, hex: '#e8b620', note: 'An arsenic sulfide yellow. Vivid and poisonous.' },
  { id: 'verdigris', name: 'Verdigris', year: 1400, hex: '#3aa38a', note: 'A copper green: brilliant when fresh, but unstable.' },
  { id: 'malachite', name: 'Malachite', year: 1400, hex: '#2f8f62', note: 'A ground copper-carbonate mineral green.' },
  { id: 'azurite', name: 'Azurite', year: 1400, hex: '#2e5c9e', note: 'A copper blue mineral. Cheaper than lapis, but it can turn greenish.' },
  { id: 'ultramarine', name: 'Natural ultramarine', year: 1400, hex: '#2a3fa5', note: 'Ground lapis lazuli, imported from Afghanistan. At times as costly as gold.' },
  { id: 'indigo', name: 'Indigo', year: 1400, hex: '#2b3a6b', note: 'A plant dye, used for deep, dark blues.' },
  { id: 'madder', name: 'Madder lake', year: 1400, hex: '#b5324a', note: 'A red dye from roots, fixed onto a mineral base.' },
  { id: 'carbon', name: 'Carbon black', year: 1400, hex: '#2b2b2b', note: 'Soot or charred material. Black has been available since prehistory.' },
  { id: 'smalt', name: 'Smalt', year: 1500, hex: '#4a63a8', note: 'Ground blue cobalt glass. Cheap but a weak, grainy blue.' },
  { id: 'cochineal', name: 'Cochineal lake', year: 1550, hex: '#b0233a', note: 'A crimson dye from insects, imported from the Americas after the Spanish conquest.' },
  { id: 'naples', name: 'Naples yellow', year: 1650, hex: '#ecd08a', note: 'A pale, warm lead-antimony yellow.' },
  { id: 'prussian', name: 'Prussian blue', year: 1706, hex: '#1c3a5e', note: 'Often called the first modern synthetic pigment, found by accident in Berlin.' },
  { id: 'scheele', name: 'Scheele\'s green', year: 1775, hex: '#3f9a4a', note: 'A vivid copper-arsenic green. Strikingly bright and dangerously poisonous.' },
  { id: 'cobalt', name: 'Cobalt blue', year: 1802, hex: '#0047ab', note: 'A clean, stable blue, made possible by early modern chemistry.' },
  { id: 'chromeY', name: 'Chrome yellow', year: 1809, hex: '#e8b300', note: 'A strong lead-chromate yellow, once chromium was identified.' },
  { id: 'emerald', name: 'Emerald green', year: 1814, hex: '#1f9e6e', note: 'A brilliant but toxic copper-arsenic green.' },
  { id: 'ultraS', name: 'Synthetic ultramarine', year: 1828, hex: '#2a3b9c', note: 'The artificial version made lapis blue cheap for everyone.' },
  { id: 'zinc', name: 'Zinc white', year: 1834, hex: '#fbfbf6', note: 'A cooler, less toxic white, marketed to artists as "Chinese white".' },
  { id: 'cadY', name: 'Cadmium yellow', year: 1845, hex: '#f2b705', note: 'A strong, stable yellow. Commercial use began around the 1840s.' },
  { id: 'cobaltV', name: 'Cobalt violet', year: 1859, hex: '#8b4f9f', note: 'One of the first stable purples.' },
  { id: 'viridian', name: 'Viridian', year: 1859, hex: '#0b7f6a', note: 'A transparent, stable emerald-toned green.' },
  { id: 'cerulean', name: 'Cerulean blue', year: 1860, hex: '#2b8fc2', note: 'A pale sky blue sold to artists from about 1860.' },
  { id: 'alizarin', name: 'Alizarin crimson', year: 1868, hex: '#a0182b', note: 'A synthetic red that replaced madder dye.' }
];

export const TARGETS = [
  { name: 'Sky blue', hex: '#6fb7e9' },
  { name: 'Fresh green', hex: '#4fc05b' },
  { name: 'Royal purple', hex: '#6a2fa0' },
  { name: 'Sunflower yellow', hex: '#f7d117' },
  { name: 'Rose pink', hex: '#e8588a' },
  { name: 'Turquoise', hex: '#19b5a5' }
];
export const WHITE_ID = 'leadwhite', BLACK_ID = 'carbon';
export const YEAR_MIN = 1400, YEAR_MAX = 1900;

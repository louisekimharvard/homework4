# The Palette of the Past

**Live site:** https://louisekimharvard.github.io/homework4/
**Repo:** https://github.com/louisekimharvard/homework4

An interactive color mixer where **the year decides which pigments you're allowed to use.** Slide from 1400 to 1900, mix with only the paints that existed then, and see how much color a painter could actually make.

## What it does

1. **Choose a year.** A slider (and chips for 1400, 1500, 1650, 1706, 1802, 1860, 1900) sets the date. Pigments that did not exist yet are locked; newly available ones are tagged NEW. Each card has a short history note (e.g. Prussian blue, 1706, an accidental invention in Berlin; ultramarine, ground from lapis lazuli).
2. **Build a mix.** Click up to four pigments into the tray and set the amounts with sliders. The page shows the resulting color and hex.
3. **Try to match a target.** Pick Sky blue, Fresh green, Royal purple, Sunflower yellow, Rose pink, or Turquoise. The page compares your mix with the closest color *anyone* could have mixed that year, and with the best possible using the full 1900 palette, and prints the recipe. "Load the best recipe" puts it in the tray.
4. **See the gamut.** A color wheel plots about 20,000 possible mixes for the chosen year (hue = angle, vividness = distance from center), with the 1900 gamut as pale dots behind. A sparkline shows how reach grows from 1400 to 1900.

## How it works

- **Pigments** (`js/data.js`): 30 pigments with an approximate date of common European use, a stand-in screen color, and a note.
- **Mixing** (`js/color.js`): a weighted geometric mean in linear light, a simple model that gives green from blue plus yellow, as paint does (RGB averaging would give gray). Colors are compared with CIELAB distance (ΔE).
- **Gamut** (`js/gamut.js`): single pigments, pairs at several ratios, and 7,000 random triples, each also with lead white or carbon black tints. Every sample remembers its recipe and the year its newest pigment appeared, so filtering by year is instant. A seeded random generator makes results reproducible.
- **Reach**: in each of 36 hue directions take the most vivid mid-light color; the area of that outline, relative to the full palette, is the "reach" percentage.
- **UI** (`js/app.js`, `index.html`, `css/style.css`): plain HTML, CSS, and JavaScript modules. No libraries, no build step, no network requests, no API keys.
- **Tests** (`test/core.test.mjs`): run `node --test test/core.test.mjs` for checks of mixing, color distance, pigment dates, and reach growth.

## Findings (and honest limits)

Reach is about 77% of the full palette in 1400 and 1500, and about 84% by 1802. It reaches 93% by 1828 and 100% by 1860. The growth is real but **steady and stepwise, not dramatic before the 1800s**: the old earths, lead-tin yellow, vermilion, azurite and ultramarine already covered most hues. The new pigments of 1800-1870 (cobalt, chrome and emerald green, cadmium, viridian, cerulean, synthetic alizarin) mostly open up vivid greens, blues, and yellows. For example, the best possible Fresh green is ΔE 16.7 off in 1650 and 8.6 off in 1900.

This is a simplified model:
- Real paint depends on particle size, binder, opacity, layering, and glazing.
- Screen colors are stand-ins; real pigments vary a lot.
- Dates are approximate and mostly European.
- A smaller palette is not worse art; it is a different set of choices.

## Why this project

My visit to the Harvard Art Museums made me notice how much of a painting's look is decided by what the artist could buy and grind. Standing in front of a deep blue robe or a bright green landscape, I wanted to know: could a painter in 1500 even make that color? Rather than only read about it, I made a tool where you can try. It engages with art history through materials: the history of pigments, the Forbes Pigment Collection at Harvard, and how technology and trade shaped what artists could paint.

## How this was built

Built with Claude (an AI assistant), as encouraged in this course. I chose the idea, the scope, and the approach; Claude wrote the code, and the pigment data and dates were drawn from the sources below. The metric was revised after testing showed that the first version barely changed across the centuries. It was checked with unit tests and in a headless browser at desktop and phone widths.

## Deploy

Static site on GitHub Pages: Settings > Pages > Deploy from a branch > `main` / `(root)`. Locally: `python3 -m http.server` and open http://localhost:8000.

## Sources

- Philip Ball, *Bright Earth: Art and the Invention of Color*
- Victoria Finlay, *Color: A Natural History of the Palette*
- Delamare and Guineau, *Colour: Making and Using Dyes and Pigments*
- Harvard Art Museums, Forbes Pigment Collection
- The Metropolitan Museum of Art, Heilbrunn Timeline of Art History

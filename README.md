# The Color of Time

**Live site:** https://louisekimharvard.github.io/homework4/

An interactive data project in art history. It asks one question of a real museum collection: **when new pigments were invented, did the color of paintings change?** The page downloads the Art Institute of Chicago's public-domain paintings from 1400 to 1899 live in your browser, lets you explore them, lets you test the idea yourself, and then shows you why the answer is harder to trust than the charts make it look.

## Why this project

When we visited the Harvard Art Museums, what stayed with me was how much of what I was looking at was really about materials: the glow of a deep blue, the warmth of a yellow, the way old varnish turns everything amber. Standing in front of a painting, it is easy to talk about subject and style. It is much harder to ask what the painter could actually buy, and how the colors in front of us got that way. I wanted to turn that feeling into a question I could test.

Our in-class exercises showed how much a computer can notice about many images at once, and also how easily it can be wrong. This project combines the two. Instead of telling the familiar story that new pigments changed painting, I wanted to check it against thousands of real paintings, and to make the page honest about everything that can go wrong along the way: crude color measurements, yellowed varnish, one museum's collecting habits, and the temptation to keep testing until something looks significant. The goal is less to prove a result than to practice asking a careful question of art-historical data.

Pigment history is one of the most concrete links between chemistry and art. Prussian blue (about 1706), cobalt blue (1802), chrome yellow (1809), emerald green (1814), synthetic ultramarine (1828), cadmium yellow (1840s), viridian (1859), cerulean blue (1860) and synthetic alizarin (1868) each arrived on a known date, and the paint tube (1841) made painting outdoors practical. A common story says these materials changed what painters could do. This project asks how much of that story can be seen in a museum's *data*, and how much cannot.

It is an example of **distant viewing** (also called cultural analytics): studying thousands of images at once through simple measurements instead of looking closely at a few. That approach is good at spotting patterns and bad at explaining meaning, and the page is built to say so.

## How it works

Everything runs in your browser. There is no server code and no API key.

1. **Load.** On first visit the page pages through the museum's public API (`api.artic.edu`), keeping to its rate limit, retrying on errors, and falling back to a second query if the first fails. It keeps only paintings with an image and a museum-computed *dominant color* (hue, saturation, lightness), and it drops items whose date range is wider than 75 years. Results are cached in the browser (`localStorage`) for 14 days. A "connection log" on the page shows exactly what was requested.
2. **Color stripes.** The average color of paintings per decade, like "warming stripes", with dates of pigment inventions marked.
3. **Every painting, one dot.** A scatter plot of hue, lightness or saturation against year. Hover for details, click to open a painting, drag to select a range of years.
4. **Look at the paintings.** A gallery of the current selection, filterable by place of origin and color family, with CSV export. Opening a painting shows its dominant color, a link to the museum's own page, a copyable citation, and the paintings with the most similar color.
5. **Share of each color over time.** A stacked chart of color families (reds, blues, greens, earths and so on) across the centuries, with the number of paintings behind each point shown.
6. **Test a pigment hypothesis.** Choose a pigment (or set your own hue range), and the page compares the share of paintings in that hue range before and after the pigment's date. It reports Wilson confidence intervals and a two-proportion z-test. A counter tracks how many tests you have tried and tightens the significance threshold (0.05 divided by the number of tests), because trying variants until one "works" is how false findings are made.
7. **Why not to trust the chart (yet).** Charts of who and what is in the data (place of origin, era), and a list of what the analysis cannot support.

**No findings are written into the page.** Every sentence about results is computed from whatever data loads, so the page cannot claim something the data does not show.

## Honest limitations

- A museum's "dominant color" is one crude number per image. A mostly brown painting with one blue robe is brown.
- Varnish yellows and darkens over centuries, and photography and color processing vary, so old paintings do not look the way they did when painted.
- Dates are fuzzy. Ranges are reduced to midpoints.
- One museum is not the world. Its collecting history shapes everything the page can see.
- A pigment's date is when it became *available*, not when painters adopted it. Hue ranges are approximate and match other pigments too.
- Correlation is not causation, and many comparisons make some false positives inevitable.

## Tech

A static site in plain HTML, CSS and JavaScript (ES modules). No framework, no build step.

```
index.html      page structure
css/style.css   design tokens, light and dark themes, layout
js/api.js       museum API loader, rate limiting, caching, cleaning
js/color.js     HSL/RGB conversion, hue windows, color families
js/stats.js     Wilson interval, two-proportion z-test
js/analysis.js  binning, filtering, hypothesis tests
js/pigments.js  pigment and marker dates, hue ranges, hedged notes
js/charts.js    canvas charts (stripes, scatter, stacked shares)
js/ui.js        gallery cards, lightbox, CSV export
js/main.js      app state and wiring
test/           unit tests and a browser test (synthetic data)
```

Paintings and images come from the museum's own servers and are loaded into your browser when you view the page. This repository contains no artwork images.

### Tests

`node --test test/core.test.mjs` runs unit tests for the color math, statistics, data cleaning and the hypothesis test (Node 20 or newer). `test/e2e.py` drives the page in a headless browser against a synthetic stand-in for the museum API, so it can run offline.

### Run locally

Browsers block ES modules from `file://`, so serve the folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

### Deployment

Hosted with **GitHub Pages** (Settings, Pages, deploy from branch `main`, folder `/ (root)`). The site is pre-built static files and runs no code on a server.

## Data and credit

Data and images: [Art Institute of Chicago API](https://api.artic.edu/docs/), public-domain works only, used under the museum's terms. Method inspiration: the distant-viewing and cultural-analytics literature (for example Lev Manovich, and Taylor Arnold and Lauren Tilton).

## How this was built

I built this with Claude (Anthropic's AI assistant), as the course allows. I chose the topic and direction, and Claude wrote most of the code and drafted the text. Claude also wrote unit tests for the color math and statistics, and browser tests for the interface. The tests ran against a mock dataset, because the real museum API was not reachable from the environment where the code was written, so I checked the deployed site against the live museum data myself. Over several rounds we fixed layout bugs found in screenshots (overlapping pigment labels, clipped charts, mobile layout), added the multiple-comparisons counter after realizing the pigment tester invited cherry-picking, and moved all result sentences to be computed from the data rather than written in advance.

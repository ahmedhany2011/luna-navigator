# LUNA NAVIGATOR — v2 (bilingual, mission-console UI)

Same computed data as v1, rebuilt as a bilingual Arabic/English site with a realistic 3D Moon.

## Pages
- `index.html` — hero with the 3D Moon, comparison table, weighted ranking, weight-space map, sensitivity, date summary
- `mission.html` — the 48 scenario dates, hour-by-hour Sun/Earth elevation against the local horizon, readiness check
- `surface.html` — 3D terrain of each region (three.js, bundled locally)
- `method.html` — what is computed, the data sources, verification and limits
- `site-01.html`, `site-07.html`, `site-23.html` — one page per region, built from `data.json`

## Language
One URL serves both languages. The AR/EN switch is in the top bar, the choice is remembered in
`localStorage`, and `?lang=en` or `?lang=ar` forces a language (used for screenshots and sharing).
Every string lives next to its element as `data-t-ar` / `data-t-en` (or `data-th-*` for rich text);
scripts use `LUNA.T(ar, en)`. Layout uses logical CSS properties, so RTL and LTR mirror from one stylesheet.

## Files
`style.css` · `chrome.js` (sidebar, top bar, mobile tab bar) · `i18n.js` · `app.js` · `mission.js` ·
`site.js` · `surface.js` · `moon.js` · `data.json` · `meta.json` · `Site*_elev.bin`, `Site*_slope.bin` ·
`three.module.min.js`, `OrbitControls.js` (three.js r160, MIT) · `moon_2k.jpg` (LRO WAC global mosaic, NASA Moon Trek / Solar System Treks)

Everything is served from this folder. No CDN, no external requests at runtime.

## Run locally
```
python3 -m http.server 8099
# http://127.0.0.1:8099/index.html
```
Opening the files with `file://` will not work: `fetch()` and the terrain meshes need HTTP.

## Data
Every number comes from the raw files by the Python scripts in the parent project:
LOLA 5 m/px DEMs (PGDA product 78), MIT illumination products, JPL Horizons, NASA's 2022 candidate
region list and its 2024 update. Nothing is typed by hand.

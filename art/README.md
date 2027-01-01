# لعبة الرئيس — art pack

All assets for the president game. Vector files are hand-built from Natural Earth
boundary data (maps) and official flag geometry; the hero is a generated painting.

## Country maps (`*.svg`, top level)
egypt, saudi-arabia, turkey, nigeria, pakistan, brazil, greece, south-korea, world

- One `<path class="land">` per country, `fill-rule="evenodd"`, no labels, no title text
  inside the drawing, `viewBox` cropped tight to the shape with ~1.5% padding.
- Projection: Lambert azimuthal equal-area centred on each country, so shapes are
  recognisable rather than stretched. Ratios are the real ones (see table below).
- Default colours: fill `#2F3A4C`, stroke `#8FA0B8` at 55% opacity. If you inline the
  SVG you can override with CSS, e.g. `.country .land { fill: #C9A227 }`, or target
  the map by file name. `currentColor` is not used on purpose so `<img src>` works too.
- Greece keeps its islands down to small ones; other countries drop specks under
  roughly 0.1% of the country's area.

| file | aspect (w:h) | file | aspect (w:h) |
|---|---|---|---|
| egypt.svg | 1.13 | pakistan.svg | 1.01 |
| saudi-arabia.svg | 1.19 | brazil.svg | 1.00 |
| turkey.svg | 2.15 | greece.svg | 1.00 |
| nigeria.svg | 1.22 | south-korea.svg | 0.54 |

### world.svg
Robinson projection, 2000 units wide (`viewBox="-1001 -508 2002 1016"`), Antarctica left out.
Two groups:

- `<g id="land">` — every other country as one merged path, fill `#2A3444`, so internal
  borders read as thin lines.
- `<g id="playable">` — the eight countries above, gold `#C9A227`, each its own path:
  `id="map-egypt"`, `id="map-saudi-arabia"`, … with `data-country="egypt"` and so on.
  Hover/selected states can be styled per country, e.g. `#map-egypt { fill: #F0D98C }`.

## Flags (`flags/*.svg`)
Same eight countries, official geometry and official proportions:

| file | ratio (w:h) |
|---|---|
| egypt, saudi-arabia, turkey, pakistan, greece, south-korea | 3:2 |
| nigeria | 2:1 |
| brazil | 10:7 |

Each has a `viewBox` and no external references or fonts, so they render anywhere.
Fit them with `object-fit: contain` (not `cover`) so the proportions are not cropped.

## Icons (`icons/*.svg`)
24x24 grid, `viewBox="0 0 24 24"`, stroke 1.5, round caps and joins, no fills except one
small dot in `event`. Stroke is `currentColor`, so they take the text colour of whatever
wraps them; set `color:` on the parent to tint.

people (الشعب) · economy (الاقتصاد) · security (الأمن) · army (الجيش) · treasury (الخزينة) ·
reputation (السمعة) · decision (قرار) · event (حدث) · elections (انتخابات) · record (سجل) ·
settings (إعدادات)

## Hero (`hero-title.png`)
1600x900 PNG, one coherent direction: restrained editorial painting, a palace across a
still river in late light, dusty navy / bone / sand with a single amber band. The upper
third is deliberately calm and empty for the title. It is light there, so dark title
type works directly; for white type put a scrim over the top.

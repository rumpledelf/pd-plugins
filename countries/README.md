# Countries Globe

A spinning globe. Picking a country opens a label with a link to its dictionary page.

Links and colors are in the `COUNTRIES` and `DOTS` lists in `countries.js`. Colors
are shades of the continent colors in `continents/`, one family per continent. To fix
two colors that look bad together, edit or swap their `color` values. Countries
with an empty `href` have no dictionary page, so they show a name without a link.
`DOTS` holds countries too small to appear in the map data.

Zooming in peels the globe into a flat map once it no longer fits as a circle.

`countries-110m.json` is Natural Earth 1:110m data from `world-atlas@2`, unmodified.
Adjust geography in `countries.js` rather than there.

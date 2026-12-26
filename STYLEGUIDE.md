# Style Guide

This file defines the plugin-side contract for this repository.

Use it literally. Do not infer extra host behavior that is not written here.

## Start here

When creating a new plugin:

1. Copy `sample/`.
2. Rename the folder to the new plugin id. Use hyphens between words, not
   underscores.
3. Rename `sample.json`, `sample.html`, `sample.css`, and `sample.js` to match
   the new plugin id.
4. Edit the copied files.

Do not start from a blank folder unless there is a specific reason.

Plugins in this repo are tested through `plugin-tester.html`.
Do not modify `plugin-tester.html` as part of ordinary plugin work.
Only change the tester when the task is specifically about the tester itself.

## What the host does

This repository owns plugin-side assets only.
The host site owns page structure, placement, loading, and live integration.

The host wraps each plugin in an element with this id:

- `plugin_<id>`

The host may also set these attributes on that wrapper:

- `data-plugin`
- `data-plugin-settings`

Assume all of these are true:

- the HTML file is injected as a fragment
- CSS is loaded separately
- JavaScript runs after the wrapper exists
- the host decides final live placement

Do not assume the manifest controls final production placement.
Do not implement host-side routing, page composition, shared application
state, or global plugin orchestration from inside a plugin.

## HTML rules

Plugin HTML must be a fragment only.

Do not include:

- `<html>`
- `<head>`
- `<body>`
- site header
- site footer
- page navigation

Do not create your own root id that competes with `plugin_<id>`.

Use simple semantic markup.

## JavaScript rules

Wrap plugin code in an IIFE.

Boot from the host wrapper id.

Keep plugin code self-contained, root-scoped, and compatible with being
mounted by an external host.

Do not introduce cross-plugin dependencies or plugin-to-plugin coordination
unless the task explicitly requires it.

Use this pattern:

```js
(function () {
  function parseSettings(root) {
    try {
      return JSON.parse(root.dataset.pluginSettings || '{}');
    } catch (error) {
      return {};
    }
  }

  function boot(root) {
    if (!root || root.dataset.pluginBooted === 'true') {
      return;
    }

    root.dataset.pluginBooted = 'true';

    const settings = parseSettings(root);
  }

  boot(document.getElementById('plugin_sample'));
})();
```

Rules:

- query plugin DOM from `root`
- do not use `document.querySelector(...)` for plugin elements when
  `root.querySelector(...)` will do
- guard against double initialisation
- tolerate missing optional elements
- keep plugin state inside the plugin

## CSS rules

Scope every selector under `#plugin_<id>`.

Example:

```css
#plugin_sample .sample-row {
  display: flex;
  gap: 8px;
}
```

Default to inherited host styling.

Add CSS only when the plugin needs:

- layout
- spacing
- interaction-specific presentation

Unless explicitly requested otherwise, keep the plugin's visible UI within a
maximum height of `250px`.

Center constrained-width plugin containers horizontally (for example,
`margin: 0 auto` when setting `max-width`), and center control rows to match.

Default plugin backgrounds to transparent.

Do not add plugin-local background fills unless the plugin has a real visual or
interaction requirement for one.

Do not add plugin-local borders or decorative colors unless explicitly
requested.

Do not add a rectangular focus outline, ring, or grey box around a plugin,
game board, canvas, SVG, or whole interactive playfield. This applies to both
browser-default outlines on focusable playfields and plugin-defined focus CSS.

Do not add or retain plugin-defined focus indicators on playfields or game
elements, including `:focus-visible` cues. No replacement dotted/dashed lines,
underlines, rings, stroke changes, opacity changes, or colour changes.
When suppressing a playfield's default outline, do not add a replacement cue.
This also applies to ordinary buttons, inputs, selects, textareas, and sliders:
suppress their browser/host focus outlines, rings, shadows, and touch tap
highlights with root-scoped CSS. Keep keyboard focus and keyboard operation;
do not blur controls or remove tab stops to hide a focus effect. Other host
form-control styling remains inherited.

Do not add rounded corners (`border-radius`) on the outside of elements or root containers.

If plugin-local colors are necessary and you are not using an explicit host
utility class, use only shades of pure grey.

Do not invent warm neutrals, tinted blacks, off-whites, or custom accent
colors.

Do not add decorative shine, gloss streaks, glass glints, or specular gradients.
Use flat artwork by default. A moving white mark is not a lighting model.
Only add reflective highlights when explicitly requested and supported by
consistent light direction, surface geometry, and object motion. Retain useful
motion markings and grounding shadows; these are not shine effects.

The default local grey palette here is:

- `white`
- `whitesmoke`
- `gainsboro`
- `#333333`

Do not invent control accent colors.

If a control needs a non-default accent color, use an explicit host utility or
the documented host color value.

Do not re-declare by default:

- font family
- text color
- line height
- button styling
- input styling
- generic site chrome

## Canvas and SVG graphics

The same visual restraint applies inside `<canvas>` and `<svg>` elements, not
just to CSS chrome:

- keep canvas and SVG backgrounds transparent by default; do not paint opaque
  sky/ground rectangles, backdrops, or vignettes unless explicitly requested
- use simple, flat geometric shapes rather than detailed, shaded, or
  storybook-style illustrations
- avoid decorative gradients and drop shadows
- default to the documented host palette (`#0585BA`, `#64317B`, `#B7287E`,
  `var(--green)`, `#D97A00`, `#999999`) and pure greys (`white`, `whitesmoke`,
  `gainsboro`, `#333333`); introduce additional colors only when the subject
  genuinely needs them (for example, red for a flame)

## Host CSS assumptions

These are explicit rules.

### Color utility classes

These classes are not interchangeable.
Treat the lists below as explicit and bounded. They are the current host utility
classes to rely on here, not open-ended examples.

Background or fill utility classes:

- `.blue`
- `.purple`
- `.magenta`
- `.green`
- `.orange`
- `.grey`

Text-color utility classes:

- `.bluetext`
- `.purpletext`
- `.magentatext`
- `.greentext`
- `.orangetext`

Current host utility values from `photodir/public/style/style.css`:

- `.blue` / `.bluetext`: `#0585BA`
- `.purple` / `.purpletext`: `#64317B`
- `.magenta` / `.magentatext`: `#B7287E`
- `.green` / `.greentext`: `var(--green)`, currently `#047500`
- `.orange` / `.orangetext`: `#D97A00`
- `.grey`: `var(--grey)`, currently `#707070`. Use `#999999` for grey lines and
  shapes in artwork.
- Site navy (host button hover background): `#003A61`. This is a palette
  colour, not a `.navy` utility class.


Use `var(--green)` for green in CSS and SVG, never a typed-in hex value. Canvas
cannot use `var()`, so read it once with
`getComputedStyle(document.documentElement).getPropertyValue('--green').trim()`.

Do not infer host utility colors from unrelated plugin code or from browser
defaults.

### Form controls

Buttons, inputs, selects, and textareas already inherit host styling.

Default rule:

- do not restyle form controls

Only add control-specific CSS when the plugin has a real structural or
interaction need that inherited styles cannot cover.

If you add CSS, start with:

- layout
- spacing
- sizing

Do not jump straight to custom button chrome, input chrome, or decorative form
styling.

Be literal about this:

- do not add plugin-local hover, active, disabled, paused, or alternate visual
  chrome to buttons, inputs, selects, or textareas unless the task explicitly
  requires a structural exception
- if a control only needs to show inactive or disabled state, use the host
  `.grey` class instead of inventing plugin-local control styling
- if a control is acceptable with inherited host styling, leave it alone

## Manifest rules

Each plugin manifest should include:

- `id`
- `title`
- `description`: a short, plain-text explanation of the activity and what the visitor can do
- `page`
- `region`
- `edge`
- `html`
- `css`
- `js`
- `settings`

Treat `page`, `region`, and `edge` as plugin-side metadata.

Do not treat them as a guarantee that production placement is fixed forever.

The host owns live placement.
The manifest is not a license to implement missing host behavior inside the
plugin.

The host uses `description` to emit structured metadata for each embedded
activity. Keep it accurate for games, demonstrations, maps, and tools alike.
Do not add plugin-local JSON-LD or hidden SEO copy to the HTML fragment.

## Settings

Settings let one plugin open differently on different pages. Use them instead
of making near-identical copies of a plugin.

Most plugins need none. Add a setting only when pages are about dramatically
different things, such as a triangle or a circle, or a ruby or a diamond. Do
not add one just to change the starting position of something the visitor can
easily change, such as a temperature slider.

They come from two places:

- `settings` in the manifest holds the plugin's defaults
- each placement on the host site can carry its own JSON object, such as
  `{"shape": "circle"}`

The host lays the placement's settings over the manifest's, one top-level key
at a time. A key the placement sets replaces the manifest's value completely,
including nested objects and arrays. Every other key keeps its default. The
result arrives in `data-plugin-settings`.

In the plugin:

- read settings once at boot with `parseSettings(root)`, shown above
- treat every setting as optional, and open sensibly when there are none
- check values against what the plugin supports, and ignore anything unknown
- never insert a setting as HTML; use `textContent`
- use short lowercase names, with hyphens between words, not underscores:
  `shape`, `button-text`
- keep names and values stable once used, because live placements store them

Settings are for whoever places the plugin. They set its starting state, and
visitors can still change it with the normal controls. Do not add visitor
controls for a setting unless asked.

List each setting in the plugin's own `README.md`, with its allowed values, its
default and an example. `area/README.md` does this for `shape`.

## Common mistakes

Do not do these:

- creating a new plugin from scratch instead of copying `sample/`
- using `.green` when you mean green text
- styling buttons or inputs just because a plugin has a form
- querying plugin elements with `document.querySelector(...)`
- adding full-page markup to the HTML fragment
- assuming the manifest fully defines production placement
- painting opaque backdrops, gradients, or off-palette illustrations inside `<canvas>` or `<svg>`
- copying a plugin to change how it opens, when a setting would do
- leaving `max-width` plugin containers left-aligned instead of centered

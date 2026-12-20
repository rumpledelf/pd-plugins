# Crystals

A glassy crystal cluster. Drag sideways, or focus it and use the left
and right arrow keys, to turn it. Three sliders reshape the cluster, and Grow
another picks a new arrangement and color without moving them.

## How it works

- `crystals.js` builds the crystal shapes, handles the controls, and loads the
  3D renderer relative to its own address.
- `crystals-renderer.js` draws the cluster with Three.js. It only draws when
  something changes, and turning moves the camera rather than the crystals.
- `gem-material.js` bends and bounces light inside each crystal.
- `vendor/` holds Three.js r186 and its license. The only edit is the import
  path in `RoomEnvironment.js`.

If 3D is unavailable or Three.js cannot load, a flat SVG version appears
instead. It has the same controls.

The framing in `frame()` is sized for the current slider ranges. Check that tall
and wide clusters still fit before widening them.

## Testing

Serve the repository over HTTP and open `plugin-tester.html?plugin=crystals`.

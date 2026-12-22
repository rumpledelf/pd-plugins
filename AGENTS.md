# Agent Notes

This repo contains module-side assets for host-mounted page plugins.

The scope of work in this repo is intentionally narrow.
Do not expand a plugin task into host-app architecture, cross-plugin systems,
site-wide refactors, new infrastructure, or speculative platform work.
Implement only the smallest module-side change needed for the requested plugin
behavior.

When adding a new plugin, start by copying `sample/` to a new folder with the
plugin id as the folder name, then rename the copied files to match that id.
Work from that renamed copy rather than inventing a new structure.

For work in this repo, treat these files as the local source of truth:

- `sample/` for the baseline file structure and boot pattern
- `STYLEGUIDE.md` for host-contract and styling rules
- `README.md` for repository layout and local testing

Most plugins need no settings. When pages are about dramatically different
things, such as a triangle or a circle, use a setting rather than making a
second plugin. Follow "Settings" in `STYLEGUIDE.md`, and
list the plugin's settings in its own README.

Plugins in this repo are tested through `plugin-tester.html`.
Do not modify `plugin-tester.html` as part of ordinary plugin work.
When verifying a plugin visually, serve the repo over HTTP and use local headless Chrome (`google-chrome --headless --screenshot=...`) to inspect the rendered output in `plugin-tester.html` (including desktop and narrow mobile viewports) rather than assuming no browser is available.

- Do not treat this repository as a starting point for broader product implementation. It exists to build or edit self-contained page plugins only.
- Do not read, search, or inspect files in other plugin directories in this repository. Draw all layout, setup, and implementation patterns exclusively from the `sample/` folder, `STYLEGUIDE.md`, and `README.md`.

## Focus appearance

- Do not add or retain plugin-defined focus indicators, including keyboard-focus indicators. No outlines, rings, dotted or dashed lines, underlines, stroke changes, opacity changes, or replacement non-colour cues on playfields or game elements.
- Do not change any plugin element's colour on focus, including keyboard focus. This applies to outlines, frames, handles, rims, fills, strokes, text, and shadows. Do not substitute another focus effect when removing one.
- This includes ordinary form controls: buttons, inputs, selects, textareas, and sliders. Suppress browser/host focus outlines, rings, shadows, and touch tap highlights within each plugin too. Preserve keyboard focus and keyboard operation; do not blur elements or remove their tab stops to hide an effect.

## Simple artwork

- No decorative shine or gloss effects. Default to flat shapes, clear motion cues, and grounding shadows where needed.
- Reflective highlights require explicit user direction and a coherent lighting model, not fixed white strokes or arbitrary gradients.
- Bubbles is an explicit user-approved exception to the shine/focus-colour cleanup. Preserve its existing visual effects unless the user specifically asks to change them.

## User approval before committing or pushing

- The user decides which plugins are finished. Agents must not make that decision on the user's behalf.
- Implementation complete, passing tests, visual checks, and positive feedback are not approval to publish. General instructions such as "start committing and pushing" do not approve every outstanding plugin.
- Commit or push a plugin only after the user explicitly identifies that plugin as finished/approved and authorizes committing/pushing it. In an already-authorized one-by-one review workflow, an explicit sign-off such as "hourglass is OK now" approves only that named plugin.
- If approval is ambiguous, ask before staging, committing, or pushing. Leave all unapproved work local and uncommitted; do not bundle it with approved work.
- Before each commit, check the staged paths and ensure they contain only the approved plugin and any explicitly approved accompanying files. Commit approved plugins one at a time.
- Subagents may implement and test, but must not commit or push unless the user explicitly authorizes them to do so.
- Repository instruction changes are not permission to publish themselves. Do not commit or push them without user authorization.
- Never revert published work, rewrite history, or force-push to correct an agent mistake without explicit user authorization for that recovery action.

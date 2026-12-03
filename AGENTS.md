# ThreeJSGlassGarden Repository Instructions

## Scope

ThreeJSGlassGarden is a single static page, `index.html`, plus two files in `textures/` (one HDR and one photo), with no build step. Its runtime is three.js r170 (ES modules from jsDelivr through an import map, pinned to an exact version), a custom GLSL glass shader, and Google Fonts. Do not add a framework, bundler, backend or analytics unless the project owner explicitly asks.

## Behavior contracts

- Pebbled, Reeded and Frosted modes and the Mesh toggle keep working, and their buttons keep correct `aria-pressed` state.
- The light follows the pointer and drifts on its own after 4 seconds without input.
- `prefers-reduced-motion` stops leaf sway and light drift.
- When WebGL is unavailable, the page shows the `#nogl` message instead of a blank screen.
- Every `#include <chunk>` in the glass shader must exist in three.js r170's `ShaderChunk`.
- The textures load from `textures/` by relative path; keep them next to `index.html`: `chinese_garden_1k.hdr.b64.txt` and `chinese_garden_4k.jpg`.
- The garden is lit by the Poly Haven `chinese_garden` HDR, stored as base64 text, decoded to a blob and loaded with `RGBELoader` as `scene.environment`; its 4k JPG (sRGB) is `scene.background`, the view through the pane. No canvas-painted sky, no hemisphere light, no `RoomEnvironment` and no fog.
- `VIEW_YAW` turns both the background and the environment so photo column 0.68 sits at the centre. `SUN` is the HDR's brightest 0.05% of pixels in the photo's frame; the sun light is `SUN` turned by `VIEW_YAW` and lands top-left of the view, so the leaves are backlit. Leaf clusters keep the top-left open. If the HDR or the yaw changes, recompute them.
- The owner approved the current look on 2026-11-10. Change shader values only when asked, and one part at a time.

## Verification

Syntax-check the module script before committing:

```sh
awk '/<script type="module">/{f=1;next}/<\/script>/{f=0}f' index.html > /tmp/glassgarden-check.mjs && node --check /tmp/glassgarden-check.mjs
```

Fetch the three.js r170 files the Node check imports into `checks/vendor/` (gitignored), from the repository root:

```sh
curl -fsSL --create-dirs https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js -o checks/vendor/three.module.js
curl -fsSL https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/RGBELoader.js | sed "s#from 'three';#from './three.module.js';#" > checks/vendor/RGBELoader.js
```

Then run the check and its control:

```sh
node checks/gg-check.mjs              # exit 0: r170 only, shader chunks exist in r170, garden HDR and photo present, no painted sky or stand-in light, VIEW_YAW centres photo column 0.68, sun maps back to the HDR sun and sits top-left, leaf clusters keep the top-left open (200 runs)
node checks/gg-check.mjs --control    # exit 1: dropping three.js's background-rotation sign flip must fail
```

A shader compile error does not show up in these checks. It only appears in the browser console, so serve the folder (`python3 -m http.server`) and ask the owner to confirm the render. Do not use browser automation, screenshots, recordings or traces unless the project owner explicitly authorizes that exact action in the current request.

## Repository safety

- Use `SUDARSHANCHAUDHARI <sunny.sudarshan@gmail.com>` for Git operations.
- Stage files explicitly; do not use `git add .`.
- Never commit `.env*`, credentials, private keys, host-local state, or generated caches.
- This repository is **public**: the project owner approved public visibility on 2026-12-04. Everything committed here is world-readable, so never add anything that should not be.
- Do not add GitHub Actions workflows.

## Open code-review findings (2026-11-12)

Found by reading the code on 2026-11-12; nothing has been fixed. Parked until the owner finishes his manual test. Fix only what he confirms on screen. "Verified" means checked in the code and r170 source; the rest are reviewer findings or suspicions not yet seen in a browser.

- r160 to r170 move: nothing found broken by reading.
- Flicker (suspicion): `antialias:false` and a half-resolution target with no samples, so 900 swaying leaves likely crawl (worst in Reeded mode); glossy leaves may clip to white (sun added twice, no tone mapping).
- Low: a phone tap does not move the light; AGENTS approval date predates the rework.
- Low: `RGBELoader().load` has no onError, so a failed HDR shows no message and the blob URL is never revoked.

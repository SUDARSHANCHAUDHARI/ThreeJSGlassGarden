# ThreeJSGlassGarden Repository Instructions

## Scope

ThreeJSGlassGarden is a single static page, `index.html`, plus two files in `textures/` (one HDR and one photo), with no build step. Its runtime is three.js r170 (ES modules from jsDelivr through an import map, pinned to an exact version), a custom GLSL glass shader, and Google Fonts. Do not add a framework, bundler, backend or analytics unless the project owner explicitly asks.

## Behavior contracts

- Pebbled, Reeded and Frosted modes and the Mesh toggle keep working, and their buttons keep correct `aria-pressed` state.
- The light follows the pointer and drifts on its own after 4 seconds without input. The handler is bound to **both** `pointermove` and `pointerdown`: a touch reports movement only once the finger is down, so a clean tap fires no `pointermove` and `pointermove` alone leaves a phone unable to aim the light at all.
- `prefers-reduced-motion` stops leaf sway and light drift.
- When WebGL is unavailable, the page shows the `#nogl` message instead of a blank screen.
- Every `#include <chunk>` in the glass shader must exist in three.js r170's `ShaderChunk`.
- The textures load from `textures/` by relative path; keep them next to `index.html`: `chinese_garden_1k.hdr.b64.txt` and `chinese_garden_4k.jpg`.
- The garden is lit by the Poly Haven `chinese_garden` HDR, stored as base64 text, decoded to a blob and loaded with `RGBELoader` as `scene.environment`; its 4k JPG (sRGB) is `scene.background`, the view through the pane. No canvas-painted sky, no hemisphere light, no `RoomEnvironment` and no fog.
- `VIEW_YAW` turns both the background and the environment so photo column 0.68 sits at the centre. `SUN` is the HDR's brightest 0.05% of pixels in the photo's frame; the sun light is `SUN` turned by `VIEW_YAW` and lands top-left of the view, so the leaves are backlit. Leaf clusters keep the top-left open. If the HDR or the yaw changes, recompute them.
- **The look is not approved.** This line used to read "the owner approved the current look on 2026-11-10", and that cannot be true of the page as it stands: the approval predates the rework, and it also predates this repository's history — `git log -- index.html` starts on 2026-12-04. So there is no record here of what was approved, and the date was giving a false assurance. Treat the look as awaiting the owner's eyes; the findings below need the same look, including the 2026-12-23 antialiasing change, whose approval is pending. Still change shader values only when asked, and one part at a time.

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
node checks/aim-check.mjs             # exit 0: a touch tap, a touch drag, a mouse hover and a mouse click all aim the light
node checks/aim-check.mjs --control   # exit 1: pointermove only, which leaves a tap at the starting target
```

`aim-check.mjs` runs the page's own `aimLight` and its two bindings against stub pointer events, so keep the `function aimLight(e) {` block together and above `function resize()`.

A shader compile error does not show up in these checks. It only appears in the browser console, so serve the folder (`python3 -m http.server -b 127.0.0.1`) and ask the owner to confirm the render. The bind address is not optional: `http.server` listens on every interface by default and serves dot-directories, so without it anyone on the same network can read the whole repository folder, generated local state and caches included. Do not use browser automation, screenshots, recordings or traces unless the project owner explicitly authorizes that exact action in the current request.

## Repository safety

- Use `SUDARSHANCHAUDHARI <sunny.sudarshan@gmail.com>` for Git operations.
- Stage files explicitly; do not use `git add .`.
- Never commit `.env*`, credentials, private keys, host-local state, or generated caches.
- This repository is **public**: the project owner approved public visibility on 2026-12-04. Everything committed here is world-readable, so never add anything that should not be.
- Do not add GitHub Actions workflows.

## Open code-review findings (2026-11-12)

Found by reading the code on 2026-11-12. "Fixed" means the change is in the code (and passes its check where one exists); it does not mean the owner has seen or approved it on screen. "Verified" means checked in the code and r170 source; the rest are reviewer findings or suspicions not yet seen in a browser.

- r160 to r170 move: nothing found broken by reading.
- Flicker (suspicion): `antialias:false` and a half-resolution target with no samples, so 900 swaying leaves likely crawl (worst in Reeded mode). **Fixed in code 2026-12-23, not yet seen on screen:** the leaf target has `samples: 4`. `antialias: false` on the renderer stays, because the screen pass is one full-screen quad. Added GPU memory is about 48 bytes per target pixel (about 16 MB on a 390×844 phone at pixel ratio 2), less where the driver resolves on-tile; the target is still half resolution.
- Glossy leaves may clip to white (sun added twice, no tone mapping). **Not changed; white clipping is not supported by an estimate.** 2026-12-23: diffuse light from the HDR plus the sun light over 4000 random leaf orientations and colours puts the brightest channel above 1.0 for about 1% of them (99th percentile 1.01, maximum 1.42), and the blue channel cannot reach 1.0 with these colours, so a leaf can saturate but not turn white. Specular highlights were not modelled. Lowering the light or adding tone mapping would change the whole look.
- ~~Low: a phone tap does not move the light; AGENTS approval date predates the rework.~~ **Both fixed 2026-12-04.** The handler was bound to `pointermove` only, and a touch reports movement only once the finger is down — a clean tap fires none, so a phone could not aim the light and the drift took back over after four seconds as though nothing had happened. It is now bound to `pointerdown` too; a mouse click sets the values the hover already set, so nothing changes for the mouse. Covered by `checks/aim-check.mjs`, whose `--control` leaves the tap at the starting target. The approval line is corrected rather than re-dated: the claim predated both the rework and this repository's history (`git log -- index.html` starts 2026-12-04), so there is no record of what was approved and the date was false assurance.
- ~~Low: `RGBELoader().load` has no onError, so a failed HDR shows no message and the blob URL is never revoked.~~ **Half of this was already done; the other half fixed 2026-12-04.** Read rather than assumed from the sibling repos: the loader already had an `onError` that logged, so the "no message" half was stale — but it did not revoke the blob URL, so that half was real and the blob stayed held for the life of the page. The handler now revokes it and says the leaves will not be lit.

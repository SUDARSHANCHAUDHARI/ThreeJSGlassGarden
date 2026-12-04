// Known-answer check for index.html: a tap must move the light.
//
// The handler was bound to pointermove only. A mouse hovers, so that was enough for it, but a touch
// reports movement only once the finger is already down -- a clean tap, with no movement between press
// and release, fires no pointermove at all. So on a phone the light simply did not follow a tap, and the
// drift took back over after four seconds as though nothing had happened.
//
// This replays recorded pointer sequences through the page's own listeners and checks where the light
// ends up: a touch tap, a touch drag, a mouse hover, and a mouse click (which must not move it anywhere
// other than where the mouse already is).
//
// The `new Function` below runs the page's own listener block, read from this repository's index.html.
// Retyping the handler here would let the check drift from the page, which is the fault it prevents.
//
// Usage, from the repository root: node checks/aim-check.mjs [--control]
// --control binds pointermove only, as before, and must fail.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const control = process.argv.includes('--control');

const block = src.slice(src.indexOf('function aimLight(e) {'), src.indexOf('function resize() {'));
assert.ok(block.includes("canvas.addEventListener('pointermove', aimLight);"), 'the pointermove binding is not in index.html in the form this check reads');
assert.ok(block.includes("canvas.addEventListener('pointerdown', aimLight);"), 'pointerdown is no longer bound, so a touch tap cannot move the light');
const body = control ? block.replace("canvas.addEventListener('pointerdown', aimLight);", '') : block;

// The page's starting target, read from the page so this check cannot drift from it.
const startM = src.match(/const target = new THREE\.Vector2\(([\d.]+), ([\d.]+)\);/);
assert.ok(startM, 'the light target is not initialised in the form this check reads');
const START = { x: Number(startM[1]), y: Number(startM[2]) };

const W = 1000, H = 800;
function run(events) {
  const listeners = new Map();
  const canvas = {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
  };
  const target = { ...START, set(x, y) { this.x = x; this.y = y; } };
  // `target` and `lastPointer` are declared just above this block in the page, so supply both.
  const env = {
    canvas, target,
    performance: { now: () => 1000 },
    window: { innerWidth: W, innerHeight: H },
  };
  new Function(...Object.keys(env), `let lastPointer = -1e9;\n${body}`)(...Object.values(env));
  for (const e of events) for (const fn of listeners.get(e.type) ?? []) fn(e);
  return target;
}

const P = (type, clientX, clientY) => ({ type, clientX, clientY });
const at = (x, y) => ({ x: x / W, y: 1 - y / H });

const cases = [
  // A touch tap: press and release at the same place, no movement in between. This is the broken case.
  ['touch tap', [P('pointerdown', 250, 600), P('pointerup', 250, 600)], at(250, 600)],
  // A touch drag does fire pointermove, so it worked before and must still work.
  ['touch drag', [P('pointerdown', 250, 600), P('pointermove', 400, 300), P('pointerup', 400, 300)], at(400, 300)],
  // A mouse hover, which never needed pointerdown.
  ['mouse hover', [P('pointermove', 700, 200)], at(700, 200)],
  // A mouse click where the mouse already is: the extra pointerdown must change nothing.
  ['mouse click after hover', [P('pointermove', 700, 200), P('pointerdown', 700, 200), P('pointerup', 700, 200)], at(700, 200)],
];

let wrong = 0;
for (const [name, events, want] of cases) {
  const got = run(events);
  const off = Math.hypot(got.x - want.x, got.y - want.y);
  const ok = off < 1e-12;
  if (!ok) wrong++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(24)} light at (${got.x.toFixed(3)}, ${got.y.toFixed(3)}), expected (${want.x.toFixed(3)}, ${want.y.toFixed(3)})`);
}
assert.equal(wrong, 0, `${wrong} of ${cases.length} pointer sequences left the light in the wrong place`);
console.log(`\naim ok: all ${cases.length} sequences aim the light, the touch tap included`);
console.log('glassgarden aim-check: all passed');

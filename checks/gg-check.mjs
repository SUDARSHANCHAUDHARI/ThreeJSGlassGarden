// Known-answer check for ../index.html (three.js r170 from ./vendor/).
// 1. The page is on r170 (no r160 left), its pane shader's chunk include exists in r170, the canvas sky and the
//    hemisphere light are gone, and its texture files exist.
// 2. VIEW_YAW, run through three.js's own background-rotation convention, puts photo column 0.68 at the centre;
//    the sun light, turned the same way, points back at the HDR's sun and lands top-left of the view.
// 3. The page's own leaf clusters, run as written, keep the top-left of the view open (200 seeds).
// Run: node checks/gg-check.mjs   Control (must fail): add --control (drops the renderer's sign flip).
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as THREE from './vendor/three.module.js';
import { RGBELoader } from './vendor/RGBELoader.js';

const page = fileURLToPath(new URL('../index.html', import.meta.url));
const CONTROL = process.argv.includes('--control');
const html = readFileSync(page, 'utf8');
const dir = dirname(page);

// 1. version, shader chunks, light and files
assert.ok(html.includes('three@0.170.0') && !/three@0\.1[0-6]\d\./.test(html), 'not pinned to three r170');
for (const [, chunk] of html.matchAll(/#include <(\w+)>/g)) assert.ok(chunk in THREE.ShaderChunk, `shader chunk <${chunk}> is not in r170`);
assert.equal(THREE.REVISION, '170');
assert.ok(!/makeSky|HemisphereLight|RoomEnvironment/.test(html), 'the painted sky or a stand-in light is still there');
for (const f of ['textures/chinese_garden_1k.hdr.b64.txt', 'textures/chinese_garden_4k.jpg']) {
  assert.ok(html.includes(f), `page does not load ${f}`);
  assert.ok(existsSync(join(dir, f)), `${f} is missing next to the page`);
}
console.log('r170, shader chunks exist in r170, lit by chinese_garden HDR, no painted sky, texture files present: ok');

// 2. view and sun
const yawDeg = Number(html.match(/VIEW_YAW = THREE\.MathUtils\.degToRad\(([-\d.]+)\)/)[1]);
const sunPhoto = new THREE.Vector3(...html.match(/SUN = new THREE\.Vector3\(([^)]+)\)/)[1].split(',').map(Number)).normalize();
const yaw = THREE.MathUtils.degToRad(yawDeg);
// WebGLBackground / WebGLMaterials (r170): sample direction = R(-euler) * world direction.
const e = new THREE.Euler(0, yaw, 0);
if (!CONTROL) { e.x *= -1; e.y *= -1; e.z *= -1; }
const toPhoto = new THREE.Matrix4().makeRotationFromEuler(e);
const fwd = new THREE.Vector3(0, 0, -1).applyMatrix4(toPhoto);
const u = Math.atan2(fwd.z, fwd.x) / (2 * Math.PI) + 0.5;
assert.ok(Math.abs(u - 0.68) < 0.002, `screen centre shows photo column ${u.toFixed(4)}, expected 0.68`);
const sunWorld = sunPhoto.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);   // as the page places the sun
assert.ok(sunWorld.clone().applyMatrix4(toPhoto).dot(sunPhoto) > 0.9999, 'sun light does not point back at the photo sun');
const b64 = readFileSync(join(dir, 'textures/chinese_garden_1k.hdr.b64.txt'), 'utf8');
const bytes = Buffer.from(b64, 'base64');
const tex = new RGBELoader().setDataType(THREE.FloatType).parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
const { width: W, height: H, data } = tex;
const lum = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) lum[i] = 0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2];
const cut = Float32Array.from(lum).sort()[Math.floor(W * H * 0.9995)];
const s = new THREE.Vector3();
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (lum[y * W + x] < cut) continue;
  const phi = ((x + 0.5) / W - 0.5) * 2 * Math.PI, lat = (0.5 - (y + 0.5) / H) * Math.PI;
  s.x += Math.cos(lat) * Math.cos(phi); s.y += Math.sin(lat); s.z += Math.cos(lat) * Math.sin(phi);
}
s.normalize();
assert.ok(s.dot(sunPhoto) > Math.cos(THREE.MathUtils.degToRad(0.5)), 'SUN is not the HDR\'s brightest 0.05%');
// Where the sun sits in the page's camera at rest: (0, 0, 6) looking at (0, 0, -3), 50° fov, 16:9.
const cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 60);
cam.position.set(0, 0, 6);
cam.lookAt(0, 0, -3);
cam.updateMatrixWorld();
const ndc = cam.position.clone().add(sunWorld).project(cam);
assert.ok(ndc.x < -0.3 && ndc.y > 0.8 && ndc.z < 1, `sun at ndc ${ndc.x.toFixed(2)}, ${ndc.y.toFixed(2)}: not top-left in front`);
console.log(`centre shows photo column ${u.toFixed(4)} (want 0.68); sun maps back to the HDR sun and sits top-left at ndc ${ndc.x.toFixed(2)}, ${ndc.y.toFixed(2)}: ok`);

// 3. the page's own cluster placement, run as written
const i0 = html.indexOf('const clusters ='), i1 = html.indexOf('});', i0) + 3;
const makeClusters = new Function('THREE', 'rand', `${html.slice(i0, i1)}; return clusters;`);
const rand = (a, b) => a + Math.random() * (b - a);
let n = 0;
for (let k = 0; k < 200; k++) for (const c of makeClusters(THREE, rand)) {
  assert.ok(!(c.x < 0.5 && c.y > 0.5), `cluster at ${c.x}, ${c.y} blocks the open top-left`);
  n++;
}
console.log(`${n} leaf clusters over 200 runs: none in the open top-left: ok`);

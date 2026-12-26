// KayKit City Builder Bits + autos estacionados (Realistic Car Pack) -> cliente/public/modelos/utileria.{json,bin}
// Todo queda con color por vértice (muestreado de la paleta) y material por vértice (rugosidad, metal, emisión): se dibuja con un solo material.
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const RAIZ = fileURLToPath(new URL('..', import.meta.url)), KK = join(RAIZ, 'assets/KayKit_City_Builder_Bits_1.0_FREE/Assets/gltf'), RC = join(RAIZ, 'assets/Realistic Car Pack - Nov 2018/OBJ');
await MeshoptSimplifier.ready;
const { data: T, info } = await sharp(join(KK, 'citybits_texture.png')).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const io = new NodeIO(), modelos = [], partes = []; let off = 0;
const lin = (c) => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
/** baja saturación y aclara menos: de caricatura a pintura de calle */
const retocar = (r, g, b, sat, val) => { const l = r * .3 + g * .59 + b * .11; return [r, g, b].map((c) => Math.max(0, Math.min(1, (l + (c - l) * sat) * val))); };
function guardar(nombre, pos, nor, col, mat, idx, escala) {
  const n = pos.length / 3, P = new Float32Array(pos.map((v) => v * escala)), Q = new Int8Array(n * 4), K = new Uint8Array(n * 4), A = new Uint8Array(n * 4), I = new Uint16Array(idx.length + (idx.length & 1)); I.set(idx);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { Q[i * 4 + k] = Math.round(nor[i * 3 + k] * 127); K[i * 4 + k] = Math.round(col[i * 3 + k] * 255); A[i * 4 + k] = Math.round(mat[i * 3 + k] * 255); }
  modelos.push({ nombre, o: off, v: n, i: idx.length }); for (const a of [P, Q, K, A, I]) { partes.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); off += a.byteLength; } console.log(nombre, n, 'v', idx.length / 3, 't');
}
const KAY = { bench: [4.2, .75, .7], box_A: [4.5, .8, .8], box_B: [4.5, .8, .8], bush: [3.6, .5, .3], dumpster: [3.5, .6, .5], firehydrant: [3.7, .85, .75], streetlight: [9, .5, .55], trafficlight_A: [6, .8, .8], trafficlight_B: [6.4, .8, .8], trafficlight_C: [6.6, .8, .8], trash_A: [4.5, .6, .6], trash_B: [5, .6, .6], watertower: [6.7, .65, .7],
  car_hatchback: [4.75, .8, .8], car_sedan: [4.7, .7, .7], car_stationwagon: [4.7, .65, .75], car_taxi: [4.7, .9, .85], car_police: [4.7, .8, .8],
  building_A: [6.6, .55, .72], building_B: [6.6, .5, .72], building_C: [6.6, .55, .7], building_D: [6.6, .5, .7], building_E: [6.6, .55, .72], building_F: [6.6, .5, .7], building_G: [6.6, .5, .7], building_H: [6.6, .55, .7] };
for (const [id, [esc, sat, val]] of Object.entries(KAY)) {
  const doc = await io.read(join(KK, id + (id.startsWith('building') ? '_withoutBase' : '') + '.gltf')), pos = [], nor = [], col = [], mat = [], idx = [], auto = id.startsWith('car');
  for (const nodo of doc.getRoot().listNodes()) { const m = nodo.getMesh(); if (!m) continue; const t = nodo.getWorldTranslation(), rueda = /wheel/.test(nodo.getName());
    for (const p of m.listPrimitives()) { const b = pos.length / 3, aP = p.getAttribute('POSITION'), aN = p.getAttribute('NORMAL'), aU = p.getAttribute('TEXCOORD_0'), v = [];
      for (let i = 0; i < aP.getCount(); i++) { aP.getElement(i, v); let y = v[1] + t[1]; if (id.startsWith('building')) y -= .1; pos.push(v[0] + t[0], y, v[2] + t[2]); aN.getElement(i, v); nor.push(...v); aU.getElement(i, v); const x = Math.min(info.width - 1, Math.max(0, (v[0] * info.width) | 0)), yy = Math.min(info.height - 1, Math.max(0, (v[1] * info.height) | 0)), k = (yy * info.width + x) * 3, c = [T[k] / 255, T[k + 1] / 255, T[k + 2] / 255], l = Math.max(...c); 
        col.push(...retocar(...c, sat, val).map(lin)); mat.push(rueda ? .85 : auto ? (l < .35 ? .12 : .3) : /light/.test(id) ? .5 : .78, auto && !rueda ? .25 : /street|traffic|dump/.test(id) ? .4 : 0, 0); }
      for (const i of p.getIndices().getArray()) idx.push(i + b); } }
  let mn = 1e9; for (let i = 1; i < pos.length; i += 3) mn = Math.min(mn, pos[i]); for (let i = 1; i < pos.length; i += 3) pos[i] -= mn;
  guardar(id, pos, nor, col, mat, idx, esc);
}
// Autos estacionados: [archivo, color de chapa por material]
const PINT = { Black: [.02, .02, .022, .6, .1], Grey: [.32, .33, .35, .3, .8], Headlights: [.75, .75, .72, .1, .1], TailLights: [.4, .015, .012, .2, 0], Windows: [.012, .015, .018, .05, .3], BlueLights: [.02, .05, .5, .2, 0], WhiteLights: [.8, .8, .8, .2, 0] };
for (const [arch, chapa] of [['NormalCar1', [.55, .56, .58]], ['NormalCar2', [.3, .03, .025]], ['SUV', [.05, .06, .075]], ['Taxi', [.012, .012, .014]]]) {
  const L = readFileSync(join(RC, arch + '.obj'), 'utf8').split('\n'), V = [], Nn = [], pos = [], nor = [], col = [], mat = [], idx = [], ya = new Map(); let m = '';
  for (const l of L) { const a = l.trim().split(/\s+/); if (a[0] === 'v') V.push(a.slice(1, 4).map(Number)); else if (a[0] === 'vn') Nn.push(a.slice(1, 4).map(Number)); else if (a[0] === 'usemtl') m = a[1]; else if (a[0] === 'f') {
    const f = a.slice(1).map((c) => { const k = m + c; let i = ya.get(k); if (i === undefined) { const [p, , n] = c.split('/').map(Number), P = V[p - 1]; let c2 = PINT[m] ?? [...chapa, .28, .35]; if (arch === 'Taxi' && m === 'Yellow') c2 = P[1] > .86 ? [.75, .5, .03, .35, .1] : c2; i = pos.length / 3; ya.set(k, i); pos.push(...P); nor.push(...Nn[n - 1]); col.push(...c2.slice(0, 3)); mat.push(c2[3], c2[4], 0); } return i; });
    for (let i = 2; i < f.length; i++) idx.push(f[0], f[i - 1], f[i]); } }
  let mn = 1e9; for (let i = 1; i < pos.length; i += 3) mn = Math.min(mn, pos[i]); for (let i = 1; i < pos.length; i += 3) pos[i] -= mn; guardar(arch, pos, nor, col, mat, idx, 1.06);
  const at = new Float32Array(pos.length * 2); for (let i = 0; i < pos.length / 3; i++) { at.set(nor.slice(i * 3, i * 3 + 3), i * 6); at.set(col.slice(i * 3, i * 3 + 3), i * 6 + 3); }
  const [s] = MeshoptSimplifier.simplifySloppy(new Uint32Array(idx), new Float32Array(pos), 3, null, 330 * 3, 1), usa = new Map(), p2 = [], n2 = [], c2 = [], m2 = [], i2 = [];
  for (const i of s) { let k = usa.get(i); if (k === undefined) { k = p2.length / 3; usa.set(i, k); for (let c = 0; c < 3; c++) { p2.push(pos[i * 3 + c]); n2.push(nor[i * 3 + c]); c2.push(col[i * 3 + c]); m2.push(mat[i * 3 + c]); } } i2.push(k); } guardar(arch + '_lejos', p2, n2, c2, m2, i2, 1.06);
}
mkdirSync(join(RAIZ, 'cliente/public/modelos'), { recursive: true }); writeFileSync(join(RAIZ, 'cliente/public/modelos/utileria.json'), JSON.stringify(modelos)); writeFileSync(join(RAIZ, 'cliente/public/modelos/utileria.bin'), Buffer.concat(partes)); console.log((off / 1024) | 0, 'KB');

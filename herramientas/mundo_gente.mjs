// Público, fotógrafos y camarógrafos de la largada. Universal Base Characters + Universal Animation Library (Quaternius, CC0)
// -> cliente/public/modelos/gente.{json,bin}: pocas caras, ropa por color de vértice y dos poses por figura (el sombreador va de una a otra).
import { NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const RAIZ = fileURLToPath(new URL('..', import.meta.url)), UB = join(RAIZ, 'assets/Universal Base Characters[Standard]'), UA = join(RAIZ, 'assets/Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb');
await MeshoptSimplifier.ready; const io = new NodeIO(), V3 = THREE.Vector3, Q4 = THREE.Quaternion;
const anim = new Map((await io.read(UA)).getRoot().listAnimations().map((a) => [a.getName(), a]));

/** sólo malla y huesos: las texturas no se usan (y el paquete trae rutas rotas) */
async function leerGltf(f) { const j = JSON.parse(readFileSync(f)), R = {}; for (const b of j.buffers) R[b.uri] = new Uint8Array(readFileSync(join(dirname(f), decodeURIComponent(b.uri)))); delete j.images; delete j.textures; delete j.samplers; j.materials = (j.materials ?? []).map((m) => ({ name: m.name })); return io.readJSON({ json: j, resources: R }); }
function esqueleto(doc) { // nodos de gltf-transform -> Object3D
  const M = new Map(), hacer = (n) => { const o = new THREE.Bone(); o.name = n.getName(); o.position.fromArray(n.getTranslation()); o.quaternion.fromArray(n.getRotation()); o.scale.fromArray(n.getScale()); M.set(n, o); for (const h of n.listChildren()) o.add(hacer(h)); return o; };
  const raiz = new THREE.Group(); for (const n of doc.getRoot().listScenes()[0].listChildren()) raiz.add(hacer(n)); raiz.updateMatrixWorld(true); const por = {}; raiz.traverse((o) => (por[o.name] ??= o)); return { raiz, M, por };
}
function posar(E, nombre, t) { const a = anim.get(nombre); if (!a) throw new Error('sin animación ' + nombre); for (const c of a.listChannels()) { const o = E.por[c.getTargetNode().getName()], s = c.getSampler(), T = s.getInput().getArray(), O = s.getOutput(), p = c.getTargetPath(); if (!o || p === 'scale' || (p === 'translation' && !/pelvis/.test(o.name))) continue; const f = t * T.at(-1); let i = 0; while (i < T.length - 2 && T[i + 1] < f) i++; const k = Math.max(0, Math.min(1, (f - T[i]) / (T[i + 1] - T[i] || 1))), A = O.getElement(i, []), B = O.getElement(Math.min(i + 1, T.length - 1), []); if (p === 'rotation') o.quaternion.fromArray(A).slerp(new Q4().fromArray(B), k); else o.position.fromArray(A).lerp(new V3().fromArray(B), k); } E.raiz.updateMatrixWorld(true); }
/** apunta un hueso hacia una dirección del mundo */
function apuntar(E, hueso, hijo, d) { const h = E.por[hueso], a = h.getWorldPosition(new V3()), b = E.por[hijo].getWorldPosition(new V3()).sub(a).normalize(), q = new Q4().setFromUnitVectors(b, new V3(...d).normalize()), w = q.multiply(h.getWorldQuaternion(new Q4())), p = h.parent.getWorldQuaternion(new Q4()).invert(); h.quaternion.copy(p.multiply(w)); E.raiz.updateMatrixWorld(true); }
const brazo = (E, l, a, b) => { const s = l === 'l' ? 1 : -1; apuntar(E, 'upperarm_' + l, 'lowerarm_' + l, [a[0] * s, a[1], a[2]]); apuntar(E, 'lowerarm_' + l, 'hand_' + l, [b[0] * s, b[1], b[2]]); };

const PIEL = [.62, .4, .29], CUERPOS = {};
for (const [sexo, pelos] of [['Male', ['Hair_SimpleParted', 'Hair_Buzzed']], ['Female', ['Hair_Long', 'Hair_Buns']]]) {
  const doc = await leerGltf(join(UB, `Base Characters/Godot - UE/Superhero_${sexo}_FullBody.gltf`)), E = esqueleto(doc), piel = doc.getRoot().listSkins()[0], J = piel.listJoints(), nj = J.map((j) => j.getName()), ibm = piel.getInverseBindMatrices(), inv = J.map((_, i) => new THREE.Matrix4().fromArray(ibm.getElement(i, [])));
  const pos = [], idx = [], jo = [], we = [], col = [], mas = [], ropa = []; const cab = nj.indexOf('Head');
  const sumar = (d, tipo) => { for (const n of d.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue; for (const p of m.listPrimitives()) { const P = p.getAttribute('POSITION'), j = p.getAttribute('JOINTS_0'), w = p.getAttribute('WEIGHTS_0'), b = pos.length / 3, nm = tipo ?? p.getMaterial()?.getName() ?? ''; const T = tipo && !j ? n.getWorldMatrix() : null, v = new V3();
    for (let i = 0; i < P.getCount(); i++) { v.fromArray(P.getElement(i, [])); if (T) v.applyMatrix4(new THREE.Matrix4().fromArray(T)); pos.push(v.x, v.y, v.z); if (j && !tipo) { jo.push(...j.getElement(i, [])); we.push(...w.getElement(i, [])); } else { jo.push(cab, 0, 0, 0); we.push(1, 0, 0, 0); } let c = PIEL, k = 0, r = 0;
      if (/Hair/.test(nm)) c = [.05, .03, .02]; else if (/Eyes/.test(nm)) c = [.5, .5, .5]; else { let q = 0; const J4 = j.getElement(i, []), W4 = w.getElement(i, []); for (let e = 1; e < 4; e++) if (W4[e] > W4[q]) q = e; const h = nj[J4[q]]; if (/foot|ball/.test(h)) { c = [.5, .5, .5]; r = 1; } else if (/thigh|calf/.test(h) || (/pelvis/.test(h) && v.y < .98)) { c = [.035, .05, .09]; r = 2; } else if (/pelvis|spine|clavicle|upperarm/.test(h) || (/neck/.test(h) && v.y < 1.44)) { c = [.8, .8, .8]; k = 1; r = 3; } }
      col.push(...c); mas.push(k); ropa.push(r); } for (const i of p.getIndices().getArray()) idx.push(i + b); } } };
  sumar(doc); const n0 = pos.length / 3, i0 = idx.length;
  // la ropa: se alisan los músculos y se separa un poco de la piel
  const sol = new Map(), rep = new Int32Array(n0); for (let i = 0; i < n0; i++) { const k = pos.slice(i * 3, i * 3 + 3).map((v) => Math.round(v * 2e4)).join(); if (!sol.has(k)) sol.set(k, i); rep[i] = sol.get(k); }
  const vec = Array.from({ length: n0 }, () => new Set()); for (let i = 0; i < i0; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const u = rep[idx[i + a]], v = rep[idx[i + b]]; vec[u].add(v); vec[v].add(u); }
  for (let it = 0; it < 26; it++) { const q = pos.slice(0, n0 * 3); for (let i = 0; i < n0; i++) if (rep[i] === i && ropa[i] > 1 && vec[i].size) { for (let k = 0; k < 3; k++) { let s = 0; for (const v of vec[i]) s += pos[v * 3 + k]; q[i * 3 + k] = pos[i * 3 + k] * .45 + (s / vec[i].size) * .55; } } for (let i = 0; i < n0; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = q[rep[i] * 3 + k]; }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos.slice(0, n0 * 3), 3)); g.setIndex(idx.slice(0, i0).map((i) => rep[i])); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < n0; i++) { const o = [0, .008, .026, .024][ropa[i]]; for (let k = 0; k < 3; k++) pos[i * 3 + k] += N.array[rep[i] * 3 + k] * o; } }
  CUERPOS[sexo] = {}; for (const h of pelos) { const b = [pos.length, idx.length, jo.length, col.length, mas.length]; sumar(await leerGltf(join(UB, `Hairstyles/Origin at 0/glTF (Godot)/${h}.gltf`)), 'Hair'); const hy = pos.slice(b[0]).filter((_, i) => i % 3 === 1); console.log(sexo, h, 'y', Math.min(...hy).toFixed(2), Math.max(...hy).toFixed(2), 'cuerpo', Math.max(...pos.slice(0, n0 * 3).filter((_, i) => i % 3 === 1)).toFixed(2)); CUERPOS[sexo][h] = { doc, inv, nj, pos: pos.slice(), idx: idx.slice(), jo: jo.slice(), we: we.slice(), col: col.slice(), mas: mas.slice(), M: E.M, J }; pos.length = b[0]; idx.length = b[1]; jo.length = we.length = b[2]; col.length = b[3]; mas.length = b[4]; ropa.length = b[4]; }
}
function reducir(C, meta) {
  const sol = new Map(), mapa = [], P = [], A = [], o = []; const n = C.pos.length / 3; for (let i = 0; i < n; i++) { const k = C.pos.slice(i * 3, i * 3 + 3).map((v) => Math.round(v * 5e3)).join() + '|' + C.col.slice(i * 3, i * 3 + 3).map((v) => v.toFixed(2)).join(); let j = sol.get(k); if (j === undefined) { j = P.length / 3; sol.set(k, j); P.push(...C.pos.slice(i * 3, i * 3 + 3)); A.push(...C.col.slice(i * 3, i * 3 + 3)); o.push(i); } mapa.push(j); }
  const I = new Uint32Array(C.idx.map((i) => mapa[i])), [R] = MeshoptSimplifier.simplifyWithAttributes(I, new Float32Array(P), 3, new Float32Array(A), 3, [.35, .35, .35], null, meta * 3, .5, ['Permissive']); let r = R; if (r.length > meta * 3.6) r = MeshoptSimplifier.simplifySloppy(R, new Float32Array(P), 3, null, meta * 3, .5)[0];
  const us = new Map(), v = [], ix = []; for (const i of r) { let k = us.get(i); if (k === undefined) { us.set(i, (k = v.length)); v.push(o[i]); } ix.push(k); } return { v, ix };
}
function deformar(C, E, v) { const S = C.J.map((_, i) => new THREE.Matrix4().multiplyMatrices(E.por[C.nj[i]].matrixWorld, C.inv[i])), O = [], p = new V3(), q = new V3(); for (const i of v) { p.fromArray(C.pos, i * 3); let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { const w = C.we[i * 4 + k]; if (!w) continue; q.copy(p).applyMatrix4(S[C.jo[i * 4 + k]]); x += q.x * w; y += q.y * w; z += q.z * w; } O.push(x, y, z); } return O; }
const caja = (F, c, t, col, m = 0) => { const g = new THREE.BoxGeometry(...t).translate(...c), b = F.a.length / 3; F.a.push(...g.attributes.position.array); F.b.push(...g.attributes.position.array); for (let i = 0; i < 24; i++) { F.c.push(...col); F.m.push(m); } F.i.push(...[...g.index.array].map((i) => i + b)); };
const NEG = [.02, .02, .022], GR = [.12, .12, .13];
/** [nombre, sexo, pelo, pose(E, k), extras] · adelante es +z */
const FIG = [
  ['festejo_m', 'Male', 'Hair_SimpleParted', (E, k) => { posar(E, 'Idle_Loop', .1 + k * .4); for (const l of 'lr') brazo(E, l, k ? [.55, .8, .1] : [.35, 1, .05], k ? [-.35, .9, .3] : [.12, 1, 0]); }],
  ['festejo_f', 'Female', 'Hair_Long', (E, k) => { posar(E, 'Dance_Loop', .1 + k * .5); for (const l of 'lr') brazo(E, l, k ? [.5, .85, .15] : [.3, 1, .1], k ? [-.5, .8, .3] : [.25, 1, 0]); }],
  ['aplauso_m', 'Male', 'Hair_Buzzed', (E, k) => { posar(E, 'Idle_Talking_Loop', .2); for (const l of 'lr') brazo(E, l, [.35, -.75, .5], k ? [-.62, .35, .8] : [-.15, .45, .85]); }],
  ['aplauso_f', 'Female', 'Hair_Buns', (E, k) => { posar(E, 'Idle_Talking_Loop', .6); for (const l of 'lr') brazo(E, l, [.32, -.7, .5], k ? [-.55, .55, .75] : [-.1, .6, .8]); }],
  ['celu_f', 'Female', 'Hair_Long', (E, k) => { posar(E, 'Idle_Loop', .2 + k * .5); brazo(E, 'r', [.1, .45, .8], [-.25, .8, .55]); brazo(E, 'l', k ? [.4, 1, 0] : [.6, .7, .1], [.1, 1, .1]); }, 'celu'],
  ['charla_m', 'Male', 'Hair_SimpleParted', (E, k) => posar(E, 'Idle_Talking_Loop', k ? .75 : .25)],
  ['foto_m', 'Male', 'Hair_Buzzed', (E, k) => { posar(E, 'Crouch_Idle_Loop', k * .5); for (const l of 'lr') brazo(E, l, [.35, -.35, .75], [-.62, .95, .35]); }, 'foto'],
  ['camara_m', 'Male', 'Hair_Buzzed', (E, k) => { posar(E, 'Idle_Loop', k * .5); for (const l of 'lr') brazo(E, l, [.25, -.45, .8], [-.2, .25 + k * .05, 1]); }],
];
const dir = [], partes = []; let off = 0; const LOD = [560, 130];
for (const [nombre, sexo, pelo, pose, ex] of FIG) for (const [li, meta] of LOD.entries()) {
  const C = CUERPOS[sexo][pelo], { v, ix } = reducir(C, meta), P = []; let mano, cara; for (const k of [0, 1]) { const E = esqueleto(C.doc); pose(E, k); P.push(deformar(C, E, v)); if (!k) { mano = E.por.hand_r.getWorldPosition(new V3()); cara = E.por.Head.getWorldPosition(new V3()); } }
  const F = { a: P[0], b: P[1], c: v.flatMap((i) => C.col.slice(i * 3, i * 3 + 3)), m: v.map((i) => C.mas[i]), i: ix };
  if (ex === 'celu') caja(F, [mano.x, mano.y + .1, mano.z + .03], [.08, .15, .012], NEG); if (ex === 'foto') { caja(F, [cara.x, cara.y + .1, cara.z + .2], [.17, .12, .09], NEG); caja(F, [cara.x, cara.y + .1, cara.z + .36], [.1, .1, .26], GR); }
  let y = 1e9; for (let i = 1; i < F.a.length; i += 3) y = Math.min(y, F.a[i]); for (const q of [F.a, F.b]) for (let i = 1; i < q.length; i += 3) q[i] -= y;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(F.a, 3)); g.setIndex(F.i); g.computeVertexNormals(); const N = g.attributes.normal, n = F.a.length / 3, B8 = new Int8Array(n * 4), K = new Uint8Array(n * 4), I = new Uint16Array(F.i.length + (F.i.length & 1)); I.set(F.i); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { B8[i * 4 + k] = Math.round(N.array[i * 3 + k] * 127); K[i * 4 + k] = Math.round(Math.sqrt(F.c[i * 3 + k]) * 255); } K[i * 4 + 3] = F.m[i] * 255; }
  dir.push({ nombre, lod: li, o: off, v: n, i: F.i.length }); for (const a of [new Float32Array(F.a), new Float32Array(F.b), B8, K, I]) { partes.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); off += a.byteLength; } console.log(nombre, li, n, 'v', F.i.length / 3, 't');
}
writeFileSync(join(RAIZ, 'cliente/public/modelos/gente.json'), JSON.stringify(dir)); writeFileSync(join(RAIZ, 'cliente/public/modelos/gente.bin'), Buffer.concat(partes)); console.log((off / 1024) | 0, 'KB');

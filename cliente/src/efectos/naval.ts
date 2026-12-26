// Piezas propias de la SÚPER del carguero: contenedores abollados, proa de chapas, estela y bigote de espuma, y haces de luz con polvo.
import * as THREE from 'three';
import { Azar, lim, mez } from './azar';
import { Obra } from './modelado';

type V3 = [number, number, number];
const COLS = [0x1c5fa8, 0xc2451d, 0x1f7a4d, 0xd9a417];

/** superficie curva con normales suaves: f(u, v) con u, v de 0 a 1 */
export function manto(nu: number, nv: number, f: (u: number, v: number) => V3, uv = (u: number, v: number): [number, number] => [u, v]) {
  const P: number[] = [], U: number[] = [], I: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...f(i / nu, j / nv)); U.push(...uv(i / nu, j / nv)); if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b + 1, a, b + 1, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}

/** cada cara con su propia normal: la chapa golpeada tiene quiebres, no curvas */
const facetas = (g: THREE.BufferGeometry) => { const q = g.toNonIndexed(); g.dispose(); q.computeVertexNormals(); return q; };
/** Contenedor que ya la pasó mal. Es una caja de acero: los largueros siguen derechos, las paredes se hunden en puntas angulosas, una esquina queda aplastada, falta una puerta y la otra cuelga. Mismo tamaño, color y marca que el sano */
export function contenedorAbollado(i: number) {
  const a = new Azar(500 + i * 7), T = new Obra(), w = 1.2, h = 1.29, l = 6.08, col = COLS[i % 4], o = { rug: 0.62, met: 0.25 }, NU = 32;
  const esq = { x: i & 1 ? w : -w, y: i & 2 ? -h : h, z: -l, r: a.r(1.7, 2.6), p: a.r(0.5, 0.8) }; // esquina que pegó
  const B = Array.from({ length: 4 }, (_, k) => ({ lado: [1, -1, 0, i & 1 ? 1 : -1][k], z: [-0.45, 0.35, 0.05, 0.7][k] * l + a.s() * 0.8, c: a.s() * 0.35, rz: a.r(1.1, 2.4), rc: a.r(0.7, 1.05), p: a.r(0.35, 0.7) }));
  /** pirámide: hunde solo el paño, nunca llega al marco */
  const hund = (lado: number, c: number, z: number) => { let m = 0; for (const b of B) if (b.lado === lado) m = Math.max(m, b.p * Math.min(1, 1.35 * lim(1 - Math.max(Math.abs(z - b.z) / b.rz, Math.abs(c - b.c) / b.rc)))); return m * lim(((lado ? h : w) - Math.abs(c)) / 0.4) * lim((l - Math.abs(z)) / 0.5); };
  const choque = (p: V3): V3 => { const k = lim(1 - Math.max(Math.abs(p[0] - esq.x) / 1.5, Math.abs(p[1] - esq.y) / 1.7, Math.abs(p[2] - esq.z) / esq.r)); return [p[0] - Math.sign(esq.x) * k * esq.p, p[1] - Math.sign(esq.y) * k * esq.p * 0.9, p[2] + k * esq.p * 1.2]; };
  for (const s of [-1, 1]) T.geo(facetas(manto(NU, 5, (u, v) => { const z = s * mez(l, -l, u), y = mez(-h, h, v), k = Math.round(u * NU) % 4; return choque([s * (w - (v < 0.01 || v > 0.99 ? 0.05 : k > 1 ? 0.07 : 0) - hund(s, y, z)), y, z]); })), 0, 0, 0, 0xffffff, { ...o, reg: 'cont' + (i % 4) });
  T.geo(facetas(manto(16, 3, (u, v) => { const x = mez(-w, w, v), z = mez(-l, l, u); return choque([x, h - 0.03 - hund(0, x, z), z]); })), 0, 0, 0, new THREE.Color(col).multiplyScalar(0.95), { ...o, reg: 'chapaV' }); T.geo(manto(4, 1, (u, v) => choque([mez(w, -w, v), -h, mez(-l, l, u)])), 0, 0, 0, 0x3a3632, o); T.geo(facetas(manto(4, 3, (u, v) => { const x = mez(w, -w, u); return choque([x, mez(-h, h, v), -l + 0.03 + 0.25 * lim(1 - Math.abs(x) / 0.8) * (v > 0.2 && v < 0.8 ? 1 : 0)]); })), 0, 0, 0, col, { ...o, reg: 'chapaV' });
  T.geo(manto(1, 1, (u, v) => [mez(-w, w, u) * 0.97, mez(-h, h, v) * 0.97, l - 1.1]), 0, 0, 0, 0x0a0909, { rug: 1, met: 0 }); // boca negra
  { const s = i & 1 ? 1 : -1, an = a.r(1.2, 2.2), dx = -s * Math.cos(an) * 0.6, dz = Math.sin(an) * 0.6; T.caja(1.18, 2.5, 0.07, s * w + dx, -0.12, l + dz, col, { ...o, reg: 'contP', ry: s * an, rz: s * 0.09 }); if (i % 4 === 2) T.caja(1.18, 2.5, 0.07, -s * 0.6, 0, l - 0.02, col, { ...o, reg: 'contP' }); }
  // marco: cuatro largueros, parantes y cabezales de una pieza; solo se quiebra el tramo de la esquina que pegó
  const viga = (A: V3, C: V3, corte: boolean) => { if (!corte) T.barra(A, C, 0.15, col, o); else { const M: V3 = [mez(A[0], C[0], 0.5), mez(A[1], C[1], 0.5), mez(A[2], C[2], 0.5)], q = Math.abs(A[2] - C[2]) > 1 ? [C[0], C[1], -l + esq.r] as V3 : M; T.barra(choque(A), choque(q), 0.15, col, o); T.barra(choque(q), choque(C), 0.15, col, o); } };
  for (const x of [-w, w]) for (const y of [-h, h]) viga([x, y, -l], [x, y, l], x === esq.x && y === esq.y); for (const z of [-l, l]) { for (const x of [-w, w]) viga([x, -h, z], [x, h, z], z < 0 && x === esq.x); for (const y of [-h, h]) viga([-w, y, z], [w, y, z], z < 0 && y === esq.y); }
  // hollín que se come una punta y sube desde los golpes; óxido en los bordes. Nada de esto brilla
  const g = T.geometria(), p = g.attributes.position, c = g.attributes.color, R = [0.23, 0.115, 0.06]; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), n = 0.5 + 0.25 * Math.sin(z * 1.9 + i * 2 + y) + 0.25 * Math.sin(y * 3.1 + x * 2.3 + z * 0.7), q = lim((-z - 1.6 + n * 2.4) / 4.2), f = 1 - 0.86 * q, ox = lim(n * 1.5 - 0.95) * 0.55 * (1 - q); c.setXYZ(k, mez(c.getX(k) * f, R[0], ox), mez(c.getY(k) * f, R[1], ox), mez(c.getZ(k) * f, R[2], ox)); } return g;
}

export type Fila = [number, (z: number) => number, number];
/** Media proa de carguero: chapas curvas, roda lanzada, amurada, ancla en su escobén, ojos de buey, nombre y marcas de calado. Sale con el origen en la bisagra (costado, x = s·ancho) */
export function mediaProa(s: number, L: number, y1: number, filas: Fila[]) {
  const o = new Obra(), wL = filas[filas.length - 1][1](L), alto = y1 + 1.5, F = filas.map(([y, f, c]) => [y === 99 ? alto : y, f(L), c] as const), ys: number[] = []; for (let f = 0; f < F.length - 1; f++) { const n = f === F.length - 2 ? 5 : 1; for (let k = 0; k < n; k++) ys.push(mez(F[f][0], F[f + 1][0], k / n)); } ys.push(alto);
  const ancho = (y: number) => { for (let f = 1; f < F.length; f++) if (y <= F[f][0] + 1e-6) return mez(F[f - 1][1], F[f][1], (y - F[f - 1][0]) / (F[f][0] - F[f - 1][0])); return wL; }, roda = (y: number) => 9.5 + 8.6 * lim((y + 9.5) / 19) ** 1.5 + (y < -2.6 ? 2.2 * Math.sin(lim((y + 9.5) / 6.9) * Math.PI) : 0);
  /** u: 0 en el costado, 1 en la roda. `m` corre la superficie hacia adentro */
  const sup = (u: number, y: number, m = 0): V3 => { const k = lim((y + 2.5) / 11), p = mez(1.55, 2.5, k), e = 1 - (1 - u) ** 1.35; return [s * Math.max(0, (ancho(y) - m) * (1 - e ** p)) - s * wL, y + (y >= alto - 0.01 ? 1.5 * u * u : y > y1 - 3 ? 1.5 * u * u * (y - y1 + 3) / 4.5 : 0), e * (roda(y) - m * 1.3)]; };
  const nf = ys.length - 1, piel = (m: number, col: (y: number) => number, reg: string | undefined) => { for (let j = 0; j < nf; j++) { const a = ys[j], b = ys[j + 1], v = (y: number) => lim((y + 2.5) / 11.5); const g = manto(12, 1, (u, k) => sup(s > 0 ? 1 - u : u, mez(a, b, k), m), (u, k) => [s > 0 ? 1 - u : u, v(mez(a, b, k))]); o.geo(g, 0, 0, 0, col((a + b) / 2), { reg, rug: 0.5, met: 0.25 }); } };
  piel(0, (y) => { for (let f = 1; f < F.length; f++) if (y < F[f][0]) return F[f][2]; return F[F.length - 1][2]; }, 'casco'); piel(0.28, () => 0x8a4a34, 'oxido');
  // canto de la amurada, cinta blanca y verduguillo
  for (let k = 0; k < 12; k++) { const a = sup(k / 12, alto), b = sup((k + 1) / 12, alto); o.barra(a, b, 0.34, 0xe9e6dc); const c = sup(k / 12, y1 - 1.1, -0.06), d = sup((k + 1) / 12, y1 - 1.1, -0.06); o.barra(c, d, 0.2, 0xe9e6dc); } o.geo(manto(12, 1, (u, k) => { const p = sup(s > 0 ? 1 - u : u, y1 + 0.02, 0.2); return k ? [p[0], y1 + 0.02, p[2]] : [-s * wL, y1 + 0.02, p[2]]; }), 0, 0, 0, 0x6d2f22, { rug: 0.8 });
  for (let k = 1; k < 6; k++) { let ant = sup(k / 6.5, -4, 0.5); for (const y of [-1, 2, 5, y1 - 0.2]) { const q = sup(k / 6.5, y, 0.5); o.barra(ant, q, 0.3, 0x6a3826); ant = q; } } for (const y of [1.2, 4.2]) for (let k = 0; k < 7; k++) o.barra(sup(k / 7.4, y, 0.45), sup((k + 1) / 7.4, y, 0.45), 0.22, 0x6a3826); // cuadernas: se ven cuando se abre
  // sobre el costado: rumbo de la chapa en ese punto para orientar lo que va pegado
  const en = (u: number, y: number) => { const p = sup(u, y, -0.05), a = sup(u - 0.03, y), b = sup(u + 0.03, y), ry = Math.atan2(b[0] - a[0], b[2] - a[2]); return { p, ry }; };
  for (let k = 0; k < 5; k++) { const { p, ry } = en(0.1 + k * 0.085, y1 - 2.1); o.cil(0.42, 0.42, 0.14, ...p, 0xcfd2cf, { seg: 14, rz: Math.PI / 2, ry, rug: 0.35, met: 0.8 }); o.cil(0.3, 0.3, 0.2, ...p, 0x0e1a22, { seg: 14, rz: Math.PI / 2, ry, rug: 0.05, met: 0.9 }); }
  o.geo(manto(10, 1, (u, k) => sup(mez(0.16, 0.6, s > 0 ? 1 - u : u), mez(y1 - 4.4, y1 - 2.9, k), -0.07), (u, k) => [u, k]), 0, 0, 0, 0xffffff, { reg: 'buque', rug: 0.5 });
  { const { p, ry } = en(0.74, y1 - 2.4), T = new Obra(), G = 0x23262a, m = { rug: 0.7, met: 0.6 }; T.cil(0.75, 0.62, 0.5, 0, 0, 0, 0x3a3d40, { seg: 14, rx: Math.PI / 2, ...m }); T.cil(0.5, 0.5, 0.56, 0, 0, 0, 0x050505, { seg: 12, rx: Math.PI / 2 }); T.barra([0, 0.1, 0.3], [0, -2, 0.36], 0.26, G, m); T.barra([-0.95, -1.95, 0.4], [0.95, -1.95, 0.4], 0.42, G, m); for (const q of [-1, 1]) { T.barra([q * 0.85, -2, 0.4], [q * 1.15, -0.75, 0.46], 0.3, G, m); T.caja(0.5, 0.5, 0.14, q * 1.14, -0.75, 0.5, G, m); } T.caja(1.0, 2.6, 0.05, 0.1, -3.3, 0.1, 0x7a3a1c, { rug: 0.9 }); const g = T.geometria(); o.sumar(g, new THREE.Matrix4().makeRotationY(s > 0 ? ry - Math.PI / 2 + Math.PI : ry - Math.PI / 2).setPosition(...p)); g.dispose(); }
  for (let k = 0; k < 9; k++) { const { p, ry } = en(0.93, -1.6 + k * 0.42); o.caja(0.05, 0.16, k % 2 ? 0.42 : 0.24, ...p, 0xf0efe8, { ry }); }
  // maniobra del castillo: malacate, bitas y palo chico
  { const x = -s * wL + s * 3.4; o.cil(0.55, 0.55, 2, x, y1 + 0.75, 4.5, 0x2f6b4f, { rz: Math.PI / 2, seg: 12, rug: 0.5 }); for (const q of [-1.1, 1.1]) o.cil(0.85, 0.85, 0.16, x + q, y1 + 0.85, 4.5, 0x2f6b4f, { rz: Math.PI / 2, seg: 12 }); for (const [u, z] of [[8, 5], [5.5, 9]]) for (const q of [-0.35, 0.35]) o.cil(0.2, 0.22, 0.9, -s * wL + s * u, y1 + 0.45, z + q, 0x1b1d20, { seg: 10 }); }
  return o;
}

const RUIDO = /* glsl */ `uniform sampler2D tRuido; uniform vec3 uSol, uCielo, uNieblaC; uniform float uNieblaD, uT, uV;`;
export interface Luz { [k: string]: THREE.IUniform }
const espumaFrag = (cuerpo: string) => /* glsl */ `${RUIDO} varying vec2 vU; varying float vA, vZ; varying vec2 vM;
void main(){ vec2 n = texture2D(tRuido, vM * .045 + vec2(uT * .01, 0.)).rg; float cr = texture2D(tRuido, vM * .11 - vec2(0., uT * .02)).g * .6 + n.g * .5, fi = texture2D(tRuido, vM * .37).g; float a = 0.; ${cuerpo}
  a = clamp(a, 0., .96); if (a < .01) discard; float ni = uNieblaD > 0. ? 1. - exp(-uNieblaD * uNieblaD * vZ * vZ) : 0.; vec3 c = vec3(.80, .87, .90) * (.42 + .55 * fi + .3 * n.r) * (uSol * .5 + uCielo); gl_FragColor = vec4(mix(c, uNieblaC, ni), a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const opc = { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } as const;

/** Estela en V que dejó la proa: `P` es la trayectoria (x, z, rumbo) cada `paso` segundos. Se abre y se rompe sola con el reloj uT */
export function crearEstela(P: V3[], paso: number, luz: Luz, y: number) {
  const N = 13, pos: number[] = [], e: number[] = [], I: number[] = []; let m = 0; P.forEach(([x, z, r], i) => { if (i) m += Math.hypot(x - P[i - 1][0], z - P[i - 1][1]); for (let k = 0; k < N; k++) { const w = (k / (N - 1)) * 2 - 1; pos.push(x, y, z); e.push(i * paso, w, r, m); if (i < P.length - 1 && k < N - 1) { const a = i * N + k; I.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 4)); g.setIndex(I);
  const mat = new THREE.ShaderMaterial({ ...opc, uniforms: { ...luz, uT: { value: 0 }, uV: { value: 0 } }, vertexShader: /* glsl */ `attribute vec4 aE; uniform float uT; varying vec2 vU; varying float vA, vZ; varying vec2 vM;
void main(){ float ed = max(0., uT - aE.x); vA = uT < aE.x ? -1. : ed; float w = 13. + 11. * ed / (1. + ed * .22); vec3 p = position; p.x += cos(aE.z) * aE.y * w; p.z -= sin(aE.z) * aE.y * w; vU = vec2(aE.y, ed); vM = p.xz; vec4 v = viewMatrix * vec4(p, 1.); vZ = -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: espumaFrag(`if (vA < 0.) discard; float l = abs(vU.x), br = exp(-pow((l - .86) / (.075 + .05 * n.r), 2.)), vida = exp(-vA * .3); a = vida * (br * smoothstep(.25, .75, cr + .25) * 1.15 + .85 * smoothstep(.52 + .05 * vA, .88 + .04 * vA, cr + .16 * (1. - l)) * smoothstep(1., .6, l)) * smoothstep(0., .1, vA);`) });
  const x = new THREE.Mesh(g, mat); x.frustumCulled = false; x.renderOrder = 3; x.name = 'fx_estela'; return x;
}

/** Bigote y faja de espuma pegados a la línea de flotación. `B` = contorno de un costado de popa a proa [x, z]. uV = 0 quieto, 1 lanzado */
export function crearBigote(B: [number, number][], luz: Luz, y: number) {
  const N = 7, pos: number[] = [], e: number[] = [], I: number[] = [], n = B.length, zp = B[n - 1][1]; for (const s of [-1, 1]) { const b0 = pos.length / 3; let m = 0; for (let i = 0; i < n; i++) { const a = B[Math.max(0, i - 1)], c = B[Math.min(n - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(a[1] - c[1]) / l, nz = -(c[0] - a[0]) / l; if (i) m += Math.hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1]); const pr = lim(1 - (zp - B[i][1]) / 46); for (let k = 0; k < N; k++) { const w = k / (N - 1); pos.push(s * B[i][0], y, B[i][1]); e.push(w, pr, s * nx, nz); if (i < n - 1 && k < N - 1) { const q = b0 + i * N + k; I.push(q, q + N, q + 1, q + 1, q + N, q + N + 1); } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 4)); g.setIndex(I);
  const mat = new THREE.ShaderMaterial({ ...opc, uniforms: { ...luz, uT: { value: 0 }, uV: { value: 0 } }, vertexShader: /* glsl */ `attribute vec4 aE; uniform float uT, uV; varying vec2 vU; varying float vA, vZ; varying vec2 vM;
void main(){ float pr = aE.y * uV, w = aE.x, an = mix(1.1, 4.5, uV) + 9. * pr * smoothstep(0., .5, pr); vec3 p = position; p.x += aE.z * w * an; p.z += aE.w * w * an - w * an * .5 * uV; float ola = 4.4 * pr * pr * (.82 + .18 * sin(uT * 9. + position.z * .5)); p.y += ola * (1. - w) * (1. + 1.2 * w) + .1; vU = vec2(w, pr); vA = pr; vM = vec2(position.x + w * an, position.z + uT * 26. * uV); vec4 v = viewMatrix * modelMatrix * vec4(p, 1.); vZ = -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: espumaFrag(`float w = vU.x, f = mix(.12, .95, uV); a = f * smoothstep(.30 + .55 * w - .3 * vA, .72 + .4 * w - .2 * vA, cr + .12) * smoothstep(1., .72, w); a = max(a, vA * .92 * smoothstep(1., .25, w + .5 * (fi - .5)) * smoothstep(.18, .75, cr + .12 + .25 * vA * (1. - w)));`) });
  const x = new THREE.Mesh(g, mat); x.frustumCulled = false; x.renderOrder = 4; x.name = 'fx_bigote'; return x;
}

/** Láminas de sol con polvo que entran por las escotillas abiertas; caen según dónde está el sol. `H` = [z, x0, x1, yTecho, yPiso] */
export function crearHaces(H: [number, number, number, number, number][], luz: Luz) {
  const pos: number[] = [], e: number[] = [], I: number[] = []; for (const [z, x0, x1, y1, y0] of H) { const b = pos.length / 3; for (const [x, v] of [[x0, 0], [x1, 0], [x1, 1], [x0, 1]]) { pos.push(x, y1, z); e.push(v, y1 - y0, (x - x0) / (x1 - x0)); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 3)); g.setIndex(I);
  const mat = new THREE.ShaderMaterial({ ...opc, polygonOffset: false, blending: THREE.AdditiveBlending, uniforms: { ...luz, uT: { value: 0 }, uV: { value: 0 } }, vertexShader: /* glsl */ `attribute vec3 aE; uniform vec3 uSolDir; varying vec3 vE; varying float vZ; varying vec3 vP;
void main(){ vec4 p = modelMatrix * vec4(position, 1.); vec3 d = uSolDir / max(uSolDir.y, .42); p.xyz -= vec3(d.x, 1., d.z) * aE.x * aE.y; vE = aE; vP = p.xyz; vec4 v = viewMatrix * p; vZ = -v.z; gl_Position = vZ > 95. ? vec4(2., 2., 2., 1.) : projectionMatrix * v; }`,
    fragmentShader: /* glsl */ `${RUIDO} varying vec3 vE; varying float vZ; varying vec3 vP;
void main(){ float n = texture2D(tRuido, vec2(vE.z * 1.1 + uT * .012, vE.x * .5 - uT * .02) + vP.xz * .013).r; float b = smoothstep(0., .1, vE.z) * smoothstep(1., .9, vE.z) * (1. - .55 * vE.x) * smoothstep(1., .85, vE.x); float a = b * (.35 + 1.1 * n) * smoothstep(1.5, 9., vZ) * smoothstep(95., 45., vZ); gl_FragColor = vec4(uSol * vec3(1., .93, .8) * a * .082, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const x = new THREE.Mesh(g, mat); x.frustumCulled = false; x.renderOrder = 6; x.name = 'fx_haces'; return x;
}

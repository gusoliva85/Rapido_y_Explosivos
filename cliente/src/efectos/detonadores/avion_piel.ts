// Lo que va pegado encima de las cosas del avión caído: el hollín, las juntas y los remaches de la chapa, las abolladuras, los charcos de combustible, el resplandor del fuego en el piso y la tierra que se deshace en los bordes.
// Son dos materiales: una calcomanía transparente (`Capa.malla()`) y tierra de verdad, opaca, con el borde comido por ruido (`Capa.malla(true)`).
import * as THREE from 'three';
import { az, Malla, type RGB, type V3 } from '../../mundo/geo';
import { materialMundo, type Uniformes } from '../../mundo/materiales';
import { pielEn, type Marco3, perfil } from '../../mundo/costanera/avion';
import type { Ruta } from '../../nucleo/pista';
import type { Azar } from '../azar';

/** qué es cada mancha: va en `mat[2]`. `mat` = [u, v, tipo, opacidad] */
export const MANCHA = 0, PIEL = 1, CHARCO = 2, LUZ = 3, BARRO = 4;
/** metros que cubre una repetición de la textura de chapa */
export const TEJA = 2.4;
const ola = (x: number, s: number) => { const i = Math.floor(x), t = x - i, k = t * t * (3 - 2 * t); return az(i, s) * (1 - k) + az(i + 1, s) * k; };
/** R: juntas y remaches · G: suciedad chorreada y rayones · B: ruido para comer bordes · A: abolladuras (0,5 = liso) */
let tex: THREE.DataTexture | null = null;
function textura() {
  if (tex) return tex; const n = 512, d = new Uint8Array(n * n * 4), G = [4, 8, 16, 32, 64, 128].map((f, s) => { const g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = az(i, 700 + s); return [f, g] as [number, Float32Array]; });
  const r = (o: number, x: number, y: number, kx = 1, ky = 1) => { const [f, g] = G[o], u = ((x / n) * f * kx) % f, v = ((y / n) * f * ky) % f, X = u | 0, Y = v | 0, a = u - X, b = v - Y, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), X1 = (X + 1) % f, Y1 = (Y + 1) % f; return (g[Y * f + X] * (1 - p) + g[Y * f + X1] * p) * (1 - q) + (g[Y1 * f + X] * (1 - p) + g[Y1 * f + X1] * p) * q; };
  const M = n / TEJA; // puntos por metro
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x / M, Y = y / M, i = (y * n + x) * 4; let j = 0, a = 0; // X corre a lo largo del avión; Y, alrededor
    for (const [k, w] of [[0, 0.011], [1.3, 0.008]]) { const e = Math.abs(X - k), q = Math.min(e, TEJA - e); j = Math.max(j, 1 - Math.max(0, q - w) / 0.006); const t = Math.abs(q - 0.045), f = ((Y / 0.08) % 1) - 0.5; j = Math.max(j, 0.8 * (1 - Math.max(0, Math.hypot(t, f * 0.08) - 0.008) / 0.006)); }
    for (const [k, w] of [[0.02, 0.009], [1.22, 0.007]]) { const e = Math.abs(Y - k), q = Math.min(e, TEJA - e); j = Math.max(j, 1 - Math.max(0, q - w) / 0.006); const f = ((X / 0.08) % 1) - 0.5; j = Math.max(j, 0.75 * (1 - Math.max(0, Math.hypot(q - 0.04, f * 0.08) - 0.008) / 0.006)); if (Y > k && e < 0.5) a = Math.max(a, (1 - e / 0.5) * r(4, x, 0) * 0.5); }
    for (const k of [0.43, 0.87, 1.73, 2.13]) { const t = Math.abs(X - k), f = ((Y / 0.16) % 1) - 0.5; j = Math.max(j, 0.45 * (1 - Math.max(0, Math.hypot(t, f * 0.16) - 0.007) / 0.006)); }
    const mug = r(0, x, y) * 0.34 + r(1, x, y) * 0.26 + r(3, x, y) * 0.22 + r(4, x, y) * 0.18, cho = r(4, x, y, 1, 0.0625) * 0.55 + r(5, x, y, 1, 0.0625) * 0.45, ray = Math.max(0, 1 - Math.abs(r(2, x, y, 0.25, 1) - 0.5) * 70) * (r(1, x, y) > 0.55 ? 1 : 0);
    // abolladuras: hondonadas redondas con el filo de luz abajo y la sombra arriba; entre costilla y costilla, el pandeo en diagonal
    let h = 0; for (let k = 0; k < 9; k++) { const cx = az(k, 801) * n, cy = az(k, 802) * n, R = (0.07 + 0.2 * az(k, 803) ** 2) * M; let dx = x - cx, dy = y - cy; dx -= Math.round(dx / n) * n; dy -= Math.round(dy / n) * n; const q = Math.hypot(dx * 0.8, dy) / R; if (q < 1) h += (dy / R) * (1 - q * q) * 1.7; }
    const di = Math.sin(((x + y) / n) * Math.PI * 2 * 7) * 0.16 * (r(0, x, y) > 0.5 ? 1 : 0.25);
    d[i] = 255 * Math.max(0, Math.min(1, j)); d[i + 1] = 255 * Math.min(1, mug * 0.62 + cho * 0.34 + a * 0.5 + ray * 0.5); d[i + 2] = 255 * (r(1, x, y) * 0.3 + r(2, x, y) * 0.26 + r(3, x, y) * 0.2 + r(4, x, y) * 0.14 + r(5, x, y) * 0.1); d[i + 3] = 255 * Math.max(0, Math.min(1, 0.5 + 0.5 * (h + di))); }
  tex = new THREE.DataTexture(d, n, n); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true; return tex;
}
const ATR = 'attribute vec4 aCol; attribute vec4 aUv; varying vec3 vCol; varying vec4 vUq;', VER = 'vCol=aCol.rgb*aCol.rgb; vUq=aUv;', PARS = 'varying vec3 vCol; varying vec4 vUq; uniform sampler2D tPielA;';
/** tierra removida: la textura real, terrones con su sombra y el borde que se corta por ruido */
const SUELO = `vec3 pT=texture(tSup,vec3(vMundo.xz*.37,8.)).rgb; vec3 nT=texture(tSupN,vec3(vMundo.xz*.37,8.)).rgb*2.-1.; float g1=texture2D(tPielA,vMundo.xz*.19).b,g2=texture2D(tPielA,vMundo.zx*.67).b; float lT=dot(pT,vec3(.4,.45,.15));
vec2 e2=vec2(.014,0.); float h0=texture2D(tPielA,vMundo.xz*.45).b+g2*.5; vec2 gr=vec2(texture2D(tPielA,(vMundo.xz+e2.xy*3.)*.45).b+texture2D(tPielA,(vMundo.zx+e2.yx*3.)*.67).b*.5-h0,texture2D(tPielA,(vMundo.xz+e2.yx*3.)*.45).b+texture2D(tPielA,(vMundo.zx+e2.xy*3.)*.67).b*.5-h0);
float kTi=1.-smoothstep(30.,110.,length(vViewPosition)); vec3 cTi=vCol*mix(vec3(.82,.84,.9),vec3(1.05,1.,.95),g1)*clamp(.35+lT*3.,.5,1.5)*(.6+.75*g1)*mix(.92,.74+.5*smoothstep(.5,1.,h0),kTi); nM=normalize(nM+vec3(-gr.x*2.2+nT.x*.45,0.,-gr.y*2.2-nT.y*.45)*kTi);`;
const mats = new Map<string, THREE.Material>();
/** el material de las capas comparte los uniformes del mundo (texturas, faroles, hora): se los pide al material con que está hecho */
function material(base: THREE.Material, tierra: boolean) {
  const k = base.uuid + tierra; let m = mats.get(k); if (m) return m; const s = { uniforms: {} as Uniformes, vertexShader: '', fragmentShader: '' }; if (base.onBeforeCompile) base.onBeforeCompile(s as never, undefined as never); const U: Uniformes = { ...s.uniforms, tPielA: { value: textura() } };
  m = tierra ? materialMundo(U, { clave: 'avion_tierra', atributos: ATR, vertice: VER, pars: PARS, color: SUELO + 'diffuseColor=vec4(cTi,step(.5,vUq.w*1.25+(g1*.5+g2*.5-.5)*1.5)); rug=.97; ocl=.9;' }, { alphaTest: 0.5, side: THREE.DoubleSide })
    : materialMundo(U, { clave: 'avion_capa', atributos: ATR, vertice: VER, pars: PARS, color: `float k=vUq.z,a=vUq.w; rug=.95; vec3 c=vCol;
if(k>.5&&k<1.5){ vec4 q=texture2D(tPielA,vUq.xy),q2=texture2D(tPielA,vUq.xy*.31+.37); float ds=length(vViewPosition),cer=1.-smoothstep(25.,90.,ds); float mu=a*smoothstep(.62-a*.62,.92-a*.45,q.g*.6+q2.g*.55); float ju=q.r*.8*mix(.35,1.,cer); float ab=(q.a*2.-1.)*.8+(q2.a*2.-1.)*.6; float sA=clamp(abs(ab)*.42,0.,.4)*cer; c=mix(ab>0.?vec3(.62,.66,.72):vec3(.015),c,mu/(mu+sA*(1.-mu)+1e-4)); a=mu+(1.-mu)*sA; c=mix(c,vec3(.022),ju/(ju+a*(1.-ju)+1e-4)); a=a+(1.-a)*ju; rug=mix(.5,.96,mu); }
else if(k<.5){ float n=texture2D(tPielA,vMundo.xz*.17).b*.55+texture2D(tPielA,vMundo.zx*.71).b*.45; a*=smoothstep(0.,.62,a-(1.-n)*.5+.1)*(.7+.6*n); }
else if(k<2.5){ float n=texture2D(tPielA,vMundo.xz*.09).b*.7+texture2D(tPielA,vMundo.zx*.4).b*.3; float f=smoothstep(.42,.5,a+n*.5-.1); a=f*.88; rug=.24; vec2 on=vec2(texture2D(tRuido,vMundo.xz*.13).g,texture2D(tRuido,vMundo.zx*.13).g)-.5; nM=normalize(vec3(on.x*.03,1.,on.y*.03)); float ir=texture2D(tRuido,vMundo.xz*.07).r; c=mix(c,c*3.+.012*(.5+.5*cos(ir*28.+vec3(0.,2.1,4.2))),.6); }
else if(k<3.5){ float t=.78+.14*sin(uTiempo*11.+vUq.x*9.)+.1*sin(uTiempo*23.+vUq.x*31.); float n=texture2D(tPielA,vMundo.xz*.11+uTiempo*.02).b; a*=t*(.55+.9*n)*mix(.3,.62,uFarol); emi=c*mix(.55,2.1,uFarol); c=vec3(0.); }
else { ${SUELO} c=cTi; a=smoothstep(0.,.16,a*1.15+(g1*.5+g2*.5-.5)*1.5-.5); rug=.97; }
diffuseColor=vec4(c,clamp(a,0.,1.));` }, { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, forceSinglePass: true });
  mats.set(k, m); return m;
}
const TIERRA: RGB[] = [[0.16, 0.1, 0.055], [0.22, 0.145, 0.085], [0.12, 0.078, 0.045], [0.25, 0.17, 0.1]], TI0 = [0, 0, MANCHA, 1];
export class Capa extends Malla {
  private w(a: V3, c: RGB, o: number, t = MANCHA, u = 0) { this.v(a[0], a[1], a[2], 0, 1, 0, c, [u, 0, t, o]); return this.n - 1; }
  /** nube suelta de borde difuso */
  nube(c: V3, R: number, es: number, g: number, col: RGB, o: number, a: Azar, tipo = MANCHA) { const n = tipo === LUZ ? 14 : 9, s = Math.sin(g), k = Math.cos(g), fa = a.n(), m = this.w(c, col, o, tipo, fa), A: number[] = [], B: number[] = [], re = tipo === LUZ; for (let j = 0; j < n; j++) { const t = (j / n) * 6.283, d = R * (re ? 1 : a.r(0.55, 1.15)), q = (e: number): V3 => { const u = Math.cos(t) * d * es * e, v = Math.sin(t) * d * e; return [c[0] + s * u + k * v, c[1], c[2] + k * u - s * v]; }; A.push(this.w(q(0.5), col, o * (re ? 0.42 : a.r(0.35, 0.95)), tipo, fa)); B.push(this.w(q(1.25), col, 0, tipo, fa)); } for (let j = 0; j < n; j++) { const h = (j + 1) % n; this.idx.push(m, A[j], A[h], A[j], B[j], A[h], A[h], B[j], B[h]); } }
  /** rayón: se corta, se afina y cambia de fuerza */
  raya(pts: (k: number, l: number) => V3, n: number, lat: number[], a: Azar, ancho = 1, y = 0.03, col: RGB = [0.03, 0.027, 0.025]) { for (const l0 of lat) { let f = a.r(0.2, 1), an: number[] | null = null, o0 = 0; for (let k = 0; k <= n; k++) { f = Math.max(0, Math.min(1, f + a.s() * 0.45)); const w = (0.04 + 0.34 * f * f) * ancho, l = l0 + 0.5 * ola(k * 0.16, 90 + ((l0 * 10) | 0)) + a.s() * 0.05, o = f < 0.22 || k === n ? 0 : 0.55 + 0.45 * f, q = [l - w * 1.5, l, l + w * 1.5].map((z, j) => { const p = pts(k, z); p[1] += y; return this.w(p, col, j === 1 ? o : 0); }); if (an && (o || o0)) for (const j of [0, 1]) this.idx.push(an[j], an[j + 1], q[j], q[j], an[j + 1], q[j + 1]); an = q; o0 = o; } } }
  /** reparte nubes sobre un tramo de la ruta, amontonadas */
  tramo(r: Ruta, i0: number, i1: number, a: Azar, den: number, tierra = 0.3) { for (let i = i0; i < i1; i += a.r(0.3, 2.6) / den) { const j = Math.max(0, Math.min(r.n - 1, Math.round(i))), w = r.ancho[j] / 2, f = ola(i * 0.2, 71), l = a.s() * w * 1.5, c: V3 = [r.x[j] - r.tz[j] * l, r.y[j], r.z[j] + r.tx[j] * l]; if (c[1] > 0.25) continue; c[1] = 0.022 + 0.01 * a.n(); const ti = a.n() < tierra; this.nube(c, 0.25 + 2.3 * a.n() ** 2 * (0.5 + f), a.r(1, 3), Math.atan2(r.tx[j], r.tz[j]) + a.s() * 0.6, ti ? TIERRA[a.i(4)] : [0.035, 0.032, 0.03], (ti ? 0.8 : 0.75) * a.r(0.45, 1), a); } }
  geo() { const n = this.n, C = new Uint8Array(n * 4), N = new Int8Array(n * 4), c = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 255); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { C[i * 4 + k] = c(Math.sqrt(Math.max(0, this.col[i * 3 + k]))); N[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, this.nor[i * 3 + k])) * 127); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aUv', new THREE.BufferAttribute(new Float32Array(this.mat), 4)); g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.idx), 1) : new THREE.BufferAttribute(new Uint16Array(this.idx), 1)); g.computeBoundingSphere(); return g; }
  /** `base`: el material del mundo, de donde salen las texturas */
  malla(base: THREE.Material, tierra = false) { const m = new THREE.Mesh(this.geo(), material(base, tierra)); m.receiveShadow = true; m.userData.sinSombra = true; m.castShadow = false; m.name = tierra ? 'ruina_tierra' : 'ruina_manchas'; if (!tierra) m.renderOrder = 4; return m; }
}
void TI0;
/** Forro de suciedad para cualquier pieza: copia los triángulos grandes un centímetro afuera, con las juntas corriendo a lo largo de z. Hollín amontonado, más fuerte cerca de las puntas */
export function ensucia(Z: Capa, M: Malla, sem: number, fuerza = 0.6, col: RGB = [0.035, 0.03, 0.026], desde = 0, minimo = 0.12) {
  const P = M.pos, N = M.nor, I = M.idx; let z0 = 1e9, z1 = -1e9; for (let i = desde * 3; i < P.length; i += 3) { z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); } const V = new Map<number, number>();
  for (let t = 0; t < I.length; t += 3) { if (I[t] < desde || M.mat[I[t] * 4] > 0.85) continue; const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (Math.hypot(x, y, z) < minimo * 2) continue;
    for (const q of [I[t], I[t + 1], I[t + 2]]) { let n = V.get(q); if (n === undefined) { const i = q * 3, X = P[i], Y = P[i + 1], W = P[i + 2], nx = N[i], ny = N[i + 1], nz = N[i + 2], pu = Math.min(W - z0, z1 - W), ar = Math.abs(ny) > 0.62 ? X : Y, k = ola(W * 0.45 + 3, sem) * 0.75 + ola(ar * 0.9 + W * 0.2, sem + 1) * 0.55, o = fuerza * Math.max(0, Math.min(1, k * 1.1 - 0.15 + Math.max(0, 1 - pu / 1.8) * 0.5)); n = Z.n; Z.v(X + nx * 0.014, Y + ny * 0.014, W + nz * 0.014, nx, ny, nz, col, [(Math.abs(nz) > 0.7 ? X : W) / TEJA, ar / TEJA, PIEL, o]); V.set(q, n); } Z.idx.push(n); } }
}
/** lo mismo para un caño de fuselaje entre dos estaciones, siguiendo el borde roto: `bA`/`bB` corren la punta en cada ángulo */
export function forro(Z: Capa, P: Marco3, d: number, h: number, seg: number, sem: number, op: { bA?: (a: number) => number; bB?: (a: number) => number; fuerza?: number; esc?: number; a0?: number; a1?: number; panza?: number } = {}) {
  const fs: number[] = []; for (let f = h; f > d + 0.4; f -= 1.1) fs.push(f); fs.push(d); const E = op.esc ?? 1, fu = op.fuerza ?? 0.55, n = fs.length - 1, col: RGB = [0.03, 0.026, 0.023], b0 = Z.n, o0 = P(0, 0, 0), dir = (u: number, v: number): V3 => { const p = P(u, v, 0), x = p[0] - o0[0], y = p[1] - o0[1], z = p[2] - o0[2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  for (let i = 0; i <= n; i++) for (let k = 0; k <= seg; k++) { const a = ((k + 0.5) / seg) * 6.28319; let f = fs[i]; if (i === 0 && op.bA) f += op.bA(a); if (i === n && op.bB) f += op.bB(a); const pu = Math.min(op.bA ? h - f : 99, op.bB ? f - d : 99), s = Math.sin(a), q = pielEn(P, f, a, 0.012), N = dir(Math.cos(a), s), R = (perfil(f)[1] + perfil(f)[2]) / 2, o = fu * Math.max(0, Math.min(1, ola(f * 0.5 + 40, sem) * 0.6 + ola(a * 1.6 + f * 0.13, sem + 1) * 0.5 - 0.2 + Math.max(0, 1 - Math.max(0, pu) / 3.5) * 1.1 + (s < -0.3 ? (op.panza ?? 0.45) : 0))); Z.v(q[0], q[1], q[2], N[0], N[1], N[2], col, [(f * E) / TEJA, (a * R * E) / TEJA, PIEL, o]); void k; }
  for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const A = b0 + i * (seg + 1) + k, B = A + 1, C = A + seg + 1, D = C + 1; Z.idx.push(A, B, C, B, D, C); }
}

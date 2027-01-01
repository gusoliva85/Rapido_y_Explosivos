// SÚPER de la 9 de Julio: Obelisco, Torre de los Ingleses y Casa Rosada.
// Lo que se cae es el modelo de verdad que puso el mundo (mallas con userData.cae): se corta en pedazos y cada pedazo tiene su recorrido hasta donde queda para siempre.
import * as THREE from 'three';
import type { DefDetonador } from '../../nucleo/tipos';
import type { Ruta } from '../../nucleo/pista';
import { Azar, lin, mez, tramo } from '../azar';
import { Obra } from '../modelado';
import { Base, type Taller } from './base';
import { CASCOTE, CHAPA, LADRILLO, VIDRIO } from '../fx';
import { geoTrozo } from '../escombros';
import { camionCisterna } from './causas';
import { Piezas, Sigue } from './sigue';
import { SubteTren } from './subte_tren';
import { RT, TORRE } from '../../mundo/nueve/retiro';
import { construirRosadaAdentro, materialLamina } from '../../mundo/nueve/rosada_adentro';

type V3 = [number, number, number];
const HO = { reg: 'hormigon', rug: 0.9, met: 0 }, ARRIBA = new THREE.Vector3(0, 1, 0);
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();

/** corta con planos (n·p = d) y agrupa por `clave`; devuelve un pedazo por clave, centrado en su medio */
function trocear(fuentes: THREE.Mesh[], planos: { n: V3; d: number }[], clave: (c: V3) => string | null) {
  const G = new Map<string, number[][]>(), S = 15, AT = ['normal', 'aCol', 'aMat'];
  for (const m of fuentes) {
    const g = m.geometry, P = g.attributes.position, A = AT.map((k) => g.attributes[k]), ix = g.index!, vert = (i: number) => { const v = [P.getX(i), P.getY(i), P.getZ(i)]; for (const a of A) for (let k = 0; k < 4; k++) v.push((a.array as unknown as number[])[i * 4 + k]); return v; };
    for (let t = 0; t < ix.count; t += 3) {
      let L = [[vert(ix.getX(t)), vert(ix.getX(t + 1)), vert(ix.getX(t + 2))]];
      for (const { n, d } of planos) { const N: number[][][] = []; for (const p of L) { const e = p.map((v) => v[0] * n[0] + v[1] * n[1] + v[2] * n[2] - d); if (e.every((x) => x > -1e-3) || e.every((x) => x < 1e-3)) { N.push(p); continue; } const a: number[][] = [], b: number[][] = []; for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; if (e[i] >= 0) a.push(p[i]); if (e[i] <= 0) b.push(p[i]); if (e[i] * e[j] < 0) { const k = e[i] / (e[i] - e[j]), v = p[i].map((x, q) => x + (p[j][q] - x) * k); a.push(v); b.push(v); } } if (a.length > 2) N.push(a); if (b.length > 2) N.push(b); } L = N; }
      for (const p of L) { const c: V3 = [0, 0, 0]; for (const v of p) for (let k = 0; k < 3; k++) c[k] += v[k] / p.length; const k = clave(c); if (k === null) continue; let l = G.get(k); if (!l) G.set(k, (l = [])); for (let i = 1; i < p.length - 1; i++) l.push(p[0], p[i], p[i + 1]); }
    }
  }
  const R = new Map<string, { g: THREE.BufferGeometry; c: THREE.Vector3 }>();
  for (const [k, l] of G) {
    const b = new THREE.Box3(); for (const v of l) b.expandByPoint(_v.set(v[0], v[1], v[2])); const c = b.getCenter(new THREE.Vector3()), pos = new Float32Array(l.length * 3), at = [new Int8Array(l.length * 4), new Uint8Array(l.length * 4), new Uint8Array(l.length * 4)];
    l.forEach((v, i) => { pos[i * 3] = v[0] - c.x; pos[i * 3 + 1] = v[1] - c.y; pos[i * 3 + 2] = v[2] - c.z; for (let a = 0; a < 3; a++) for (let q = 0; q < 4; q++) at[a][i * 4 + q] = Math.round(v[3 + a * 4 + q]); }); void S;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); AT.forEach((n, a) => g.setAttribute(n, new THREE.BufferAttribute(at[a], 4, true))); g.computeBoundingSphere(); R.set(k, { g, c });
  } return R;
}
export interface Trozo { k: string; m: THREE.Mesh; c: THREE.Vector3; /** dónde queda; sin B no se mueve */ B?: { p: THREE.Vector3; q: THREE.Quaternion }; t0: number; dur: number; alto: number; giro: THREE.Vector3; vueltas: number; /** al llegar se pierde en el polvo */ polvo?: boolean }

export abstract class Icono extends Base {
  /** todo lo que arma en coordenadas de mundo */
  protected W = new THREE.Group(); protected tr: Trozo[] = []; private orig: THREE.Object3D[] = []; protected ruina = new THREE.Group(); private cas!: THREE.InstancedMesh; private cD: { a: V3; b: V3; r: V3; t: number; e: number }[] = []; private o = new THREE.Object3D();
  protected abstract TC: number; protected R: Ruta; protected hoyo: ((x: number, z: number) => number) | null = null;
  constructor(def: DefDetonador, T: Taller) { super(def, T); this.R = T.pista.ruta(def.abreRuta!); this.cambiaRutaEn = 1; this.W.name = 'icono_' + def.id; T.fx.ctx.escena.add(this.W); this.W.add(this.ruina); }
  protected tomar(cae: string, planos: { n: V3; d: number }[], clave: (c: V3) => string | null) {
    const F: THREE.Mesh[] = []; this.T.fx.ctx.escena.traverse?.((o) => { if (o.userData?.cae === cae && (o as THREE.Mesh).isMesh) F.push(o as THREE.Mesh); }); this.orig = F; if (!F.length) return;
    for (const [k, { g, c }] of trocear(F, planos, clave)) { const m = new THREE.Mesh(g, F[0].material); m.castShadow = this.T.sombras; m.receiveShadow = true; m.position.copy(c); m.visible = false; m.name = 'trozo_' + k; this.W.add(m); this.tr.push({ k, m, c, t0: 0, dur: 1, alto: 0, giro: new THREE.Vector3(1, 0, 0), vueltas: 0 }); }
  }
  /** ¿pisa el camino nuevo? */
  protected pisa(x: number, z: number, m: number) { const r = this.R; for (let i = 0; i < r.n; i++) if ((r.x[i] - x) ** 2 + (r.z[i] - z) ** 2 < (r.ancho[i] / 2 + m) ** 2) return true; return false; }
  /** corre un punto hasta que no moleste */
  protected afuera(x: number, z: number, m: number): [number, number] { const r = this.R; for (let v = 0; v < 4; v++) { let b = -1, d = 1e9; for (let i = 0; i < r.n; i++) { const e = Math.hypot(r.x[i] - x, r.z[i] - z) - r.ancho[i] / 2; if (e < d) { d = e; b = i; } } if (d >= m) break; const l = (x - r.x[b]) * -r.tz[b] + (z - r.z[b]) * r.tx[b], s = l >= 0 ? 1 : -1, w = r.ancho[b] / 2 + m + 0.1; x = r.x[b] - r.tz[b] * w * s; z = r.z[b] + r.tx[b] * w * s; } return [x, z]; }
  protected P(i: number, l: number, y = 0): V3 { const r = this.R; return [r.x[i] - r.tz[i] * l, r.y[i] + y, r.z[i] + r.tx[i] * l]; }
  /** franja de piso entre dos muestras */
  protected cinta(o: Obra, i: number, j: number, w0: number, w1: number, y: number, col: number, op: object = HO) { const A = this.P(i, w0, y), B = this.P(i, w1, y), C = this.P(j, w1, y), D = this.P(j, w0, y), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...A, ...B, ...C, ...A, ...C, ...D], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { g.setAttribute('position', new THREE.Float32BufferAttribute([...A, ...C, ...B, ...A, ...D, ...C], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1], 2)); g.computeVertexNormals(); } o.geo(g, 0, 0, 0, col, op); }
  /** cordón de escombro a los dos lados: marca el borde de verdad y nunca pisa la calzada */
  protected cordon(o: Obra, i0: number, i1: number, cols: number[], a: Azar, e = 1, cada = 1) { const r = this.R; for (let i = i0; i <= i1; i += cada) for (const s of [-1, 1]) for (let q = 0; q < 2; q++) { const t = a.r(0.6, 1.5) * e * (q ? 1.5 : 1), p = this.P(i, s * (r.ancho[i] / 2 + 0.35 + t * 0.7 + q * a.r(0.8, 2.6))); o.geo(geoTrozo(t * 1.4, t, t * 1.2, 1700 + a.i(40), 2, 0.42), p[0], p[1] + t * 0.22, p[2], cols[a.i(cols.length)], { ...HO, ry: a.n() * 3, rz: a.s() * 0.5 }); if (a.n() < 0.3) o.barra([p[0], p[1] + t * 0.5, p[2]], [p[0] + a.s() * 1.4, p[1] + t + a.r(0.4, 1.6), p[2] + a.s() * 1.4], 0.055, 0x6a3a22, { met: 0.5 }); } }
  /** pedazos que llueven alrededor del golpe y cierran la calle vieja */
  protected lluvia(x: number, z: number, radio: number, color: number, n: number) {
    const a = this.az, N = Math.round(n * (0.45 + 0.55 * this.T.densidad)), ob = new Obra(); ob.geo(geoTrozo(3, 1.2, 2.4, 21, 3, 0.45), 0, 0, 0, color, HO); ob.geo(geoTrozo(1.6, 1.6, 1.3, 22, 2, 0.5), 0.9, 0.5, 0.3, 0xb9b2a4, { ...HO, rz: 0.4 }); ob.geo(geoTrozo(1.4, 1.1, 1.6, 23, 2, 0.5), -1, -0.3, -0.4, color, { ...HO, rx: 0.5 }); for (let i = 0; i < 5; i++) ob.barra([-1.3 + i * 0.6, 0, 1], [-1.4 + i * 0.66, 0.3 + a.s() * 0.3, 1.9 + a.n()], 0.06, 0x6a3a22, { met: 0.5 });
    this.cas = new THREE.InstancedMesh(ob.geometria(), this.mats.base, N); this.cas.castShadow = this.T.sombras; this.cas.receiveShadow = true; this.cas.frustumCulled = false; this.cas.visible = false; this.W.add(this.cas);
    for (let i = 0; i < N; i++) { const an = a.r(0, 6.283), d = radio * Math.sqrt(a.r(0.04, 1)), e = a.r(0.4, 1.45), [X, Z] = this.afuera(x + Math.sin(an) * d, z + Math.cos(an) * d, 1.6 + 1.8 * e); this.cD.push({ a: [mez(x, X, 0.25), a.r(14, 34), mez(z, Z, 0.25)], b: [X, 0.4 * e, Z], r: [a.s() * 0.6, a.r(0, 6), a.s() * 0.6], t: this.TC - 0.35 + a.r(0, 0.9), e }); }
  }
  protected poseLluvia(t: number) { if (!this.cas) return; const o = this.o; this.cas.visible = t > this.TC - 0.4; if (!this.cas.visible) return; this.cD.forEach((c, i) => { const k = lin(t, c.t, c.t + 1.1); o.scale.setScalar(t < c.t ? 0.0001 : c.e); o.position.set(mez(c.a[0], c.b[0], k), mez(c.a[1], c.b[1], k) + 26 * k * (1 - k), mez(c.a[2], c.b[2], k)); o.rotation.set(c.r[0] + (1 - k) * 7, c.r[1], c.r[2] + (1 - k) * 5); o.updateMatrix(); this.cas.setMatrixAt(i, o.matrix); }); this.cas.instanceMatrix.needsUpdate = true; }
  /** el golpe contra la ciudad: lo mismo que se siente con la torre de Puerto Madero */
  protected golpazo(x: number, z: number, rumbo: number, linea: [number, number][]) {
    const F = this.fx, az = this.az, TC = this.TC, id = this.def.abreRuta!; this.golpeEn = TC;
    this.en(TC, () => { F.explosion(x, 2, z, 2.7, { semilla: 351, escombros: 60, humo: 0.6 }); F.derrumbe(x, 0, z, 18, 34, 20, 8, 10); for (const r of [rumbo, rumbo + Math.PI]) { F.ola(x, z, r, 24, 76, 62, 15, 7.5); F.ola(x, z, r, 20, 30, 30, 19, 9); } F.escombrar(CASCOTE, az, 80, x, 6, z, 10, 4, 12, 0, 9, 0, 17, 1.2, 0xc4bdae, 11, 1.2); F.escombrar(VIDRIO, az, 80, x, 9, z, 10, 6, 12, 0, 6, 0, 16, 0.5, 0xbfd8e2, 9); F.escombrar(CHAPA, az, 24, x, 8, z, 10, 5, 12, 0, 10, 0, 16, 1.5, 0x7d8a90, 9); F.sonar('derrumbe', x, 5, z, 2); F.sonar('golpe', x, 2, z, 2); F.sacudir(x, 0, z, 2.6); });
    this.en(TC, () => linea.forEach(([X, Z], i) => { F.derrumbe(X, 0, Z, 11, 12, 15, 4.2, 9); F.explosion(X, 3, Z, 1.4 + (i % 3) * 0.4, { semilla: 370 + i, mudo: true, escombros: 16, humo: 0.5, onda: false }); }));
    this.en(TC + 0.3, () => void this.T.armadas?.add(id));
    for (let i = 0; i < 8; i++) this.en(TC + 0.05 + i * 0.05, () => F.humareda(x, 6 + i * 13, z, 9 + i, 34, 24, 0.1, 0.055, 9 + i, 13, 0.85));
    this.en(TC + 0.95, () => { const [X, Z] = linea[linea.length >> 1]; F.derrumbe(X, 0, Z, 13, 20, 15, 8, 9); F.rafaga(X, 3, Z, 140, 26, 1.4); F.sonar('golpe', X, 3, Z, 1.6); F.sacudir(X, 0, Z, 1.5); });
    for (let i = 0; i < 3; i++) this.en(TC + 1.4 + i * 0.5, () => { const [X, Z] = linea[(i * 2 + 1) % linea.length]; F.explosion(X, 3, Z, 0.8, { semilla: 360 + i, humo: 0.4, marca: false }); });
    this.impactar(x, z, TC);
  }
  /** la calle se parte por donde sale la ruta nueva */
  protected parte(i0: number, i1: number, n = 7) { const F = this.fx, az = this.az, b = this.R; for (let i = 0; i < n; i++) this.en(this.TC + 0.02 + i * 0.09, () => { const k = Math.round(mez(i0, i1, i / (n - 1))), X = b.x[k] + az.s() * 6, Z = b.z[k] + az.s() * 6; F.derrumbe(X, 0, Z, 7, 9, 9, 3, 6); F.explosion(X, 1.5, Z, 1 + (i % 3) * 0.35, { semilla: 390 + i, mudo: i % 2 === 1, escombros: 22, humo: 0.4, onda: false }); F.escombrar(CASCOTE, az, 18, X, 1, Z, 4, 2, 4, 0, 9, 0, 9, 0.6, 0x77736b, 9); }); }
  private ver(roto: boolean) { for (const m of this.orig) { m.userData.caido = roto; m.visible = !roto; } for (const q of this.tr) q.m.visible = roto; }
  protected override alReiniciar() { this.ver(false); }
  protected moverTrozo(q: Trozo, t: number) { const k = lin(t, q.t0, q.t0 + q.dur), B = q.B!; if (k <= 0) { q.m.position.copy(q.c); q.m.quaternion.identity(); return; } const f = k * k; q.m.position.set(mez(q.c.x, B.p.x, k), mez(q.c.y, B.p.y, f) + q.alto * 4 * k * (1 - k), mez(q.c.z, B.p.z, k)); q.m.quaternion.identity().slerp(B.q, k); if (q.vueltas && k < 1) q.m.quaternion.multiply(_q.setFromAxisAngle(q.giro, q.vueltas * k * Math.PI * 2)); if (q.polvo) q.m.visible = k < 1; }
  protected pose(t: number) {
    if (t <= 0) { if (this.hoyo && this.fx.esc?.hoyo === this.hoyo) { this.fx.esc.hoyo = null; this.fx.marcas?.agujerear(null); } this.ruina.visible = false; if (this.cas) this.cas.visible = false; for (const q of this.tr) { q.m.position.copy(q.c); q.m.quaternion.identity(); } this.ver(false); return; }
    this.ver(true); this.ruina.visible = t > this.TC - 0.03; for (const m of this.orig) m.userData.hundido = this.ruina.visible; /* recién con el golpe aparece lo que el mundo guardaba roto */ if (this.hoyo && this.fx.esc && this.ruina.visible) { this.fx.esc.hoyo = this.hoyo; this.fx.marcas?.agujerear(this.hoyo); } this.caer(t); this.poseLluvia(t);
  }
  protected abstract caer(t: number): void;
  private cercaCam: boolean | null = null;
  /** de lejos los restos no proyectan sombra ni se dibujan los chicos */
  override actualizar(dt: number) { super.actualizar(dt); const c = this.fx.cam, d = Math.hypot(c.x - this.def.x, c.z - this.def.z), s = d < 260; if (s !== this.cercaCam) { this.cercaCam = s; this.W.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = s && this.T.sombras && !o.userData.sinSombra; }); } const v = d < 340; for (const o of this.ruina.children) o.visible = v; if (this.cas && !v) this.cas.visible = false; else if (this.cas && this.usado && this.ti > this.TC) this.cas.visible = true; }
  override liberar() { super.liberar(); this.W.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); this.W.removeFromParent(); }
}

/** Una torre que cae entera hacia un lado: cede en `hb`, gira cada vez más rápido y al pegar se quiebra en las juntas */
abstract class Vertical extends Icono {
  protected TC = 3.7; protected D = new THREE.Vector3(); private eje = new THREE.Vector3(); private seg: { q: Trozo; h0: number; h1: number; j: number }[] = []; protected cortes: number[] = []; protected T0 = 0.95; /** centro y giro de la planta, si la torre no está derecha ni justo en el punto de la trampa */ protected planta: { x: number; z: number; giro: number } | null = null;
  /** medio ancho del cuerpo a la altura h: lo que levanta del piso cuando queda acostado */ protected abstract medio(h: number): number;
  /** medio ancho de la losa que tapa cada corte: siempre adentro de la pared */ protected medioTapa(h: number) { return this.medio(h) * 0.95; }
  private get cx() { return this.planta?.x ?? this.def.x; } private get cz() { return this.planta?.z ?? this.def.z; }
  protected armarTorre(cae: string, cortes: number[], col: number, planos: { n: V3; d: number }[] = [], aparte: (c: V3) => string | null = () => null) {
    this.D.set(Math.sin(this.def.rumbo), 0, Math.cos(this.def.rumbo)); this.eje.crossVectors(ARRIBA, this.D).normalize(); this.cortes = cortes;
    this.tomar(cae, [...cortes.map((d) => ({ n: [0, 1, 0] as V3, d })), ...planos], (c) => aparte(c) ?? String(cortes.filter((h) => c[1] > h).length));
    const a = new Azar(911); for (const q of this.tr) { const j = Number(q.k); if (Number.isNaN(j)) continue; if (!j) { this.tapa(q, cortes[0], 1, col, a); continue; } const h0 = cortes[j - 1], h1 = cortes[j] ?? q.c.y * 2 - h0; q.c.x = this.cx; q.c.z = this.cz; /* gira alrededor del eje, no del centro de la caja */ this.recentrar(q); this.seg.push({ q, h0, h1, j }); this.tapa(q, h0, -1, col, a); if (cortes[j]) this.tapa(q, h1, 1, col, a); }
  }
  private recentrar(q: Trozo) { const b = new THREE.Box3().setFromBufferAttribute(q.m.geometry.attributes.position as THREE.BufferAttribute), c0 = q.m.position.clone(); void b; q.m.geometry.translate(c0.x - q.c.x, 0, c0.z - q.c.z); q.m.geometry.computeBoundingSphere(); q.m.position.copy(q.c); }
  /** interior roto que asoma en cada corte: hormigón, losa y hierros */
  private tapa(q: Trozo, h: number, s: number, col: number, a: Azar) { const o = new Obra(), w = this.medioTapa(h), y = h - q.c.y; o.caja(w * 2, 0.5, w * 2, 0, y - s * 0.3, 0, 0x8f897d, HO); for (let i = 0; i < 16; i++) { const x = a.s() * w * 0.72, z = a.s() * w * 0.72, t = a.r(0.5, 1.3) * Math.min(1.6, w / 2.4); o.geo(geoTrozo(t * 1.5, t, t * 1.3, 2000 + a.i(60), 2, 0.45), x, y + s * t * 0.25, z, a.n() < 0.5 ? col : 0xa59c8c, { ...HO, ry: a.n() * 3, rz: a.s() * 0.4 }); if (i % 2) o.barra([x, y, z], [x + a.s() * 0.7, y + s * a.r(0.8, 2.2), z + a.s() * 0.7], 0.07, 0x6a3a22, { met: 0.5 }); } const m = o.malla(this.mats.base, this.T.sombras); m.position.set(this.cx - q.m.position.x, 0, this.cz - q.m.position.z); m.rotation.y = this.planta?.giro ?? 0; q.m.add(m); }
  protected ang(t: number) { const k = lin(t, this.T0, this.TC); return 1.5708 * (0.03 * Math.min(1, k * 4) * (1 - k) + Math.pow(k, 2.45)); }
  /** punto del eje a la altura h en el instante t */
private junta = new THREE.Vector3();
  protected punta(t: number, h: number): V3 { const a = this.ang(t), hb = this.cortes[0], y0 = mez(hb, this.medio(hb), tramo(t, this.TC - 1.1, this.TC)), l = h - hb; return [this.cx + this.D.x * (l * Math.sin(a) + 1.5 * tramo(t, 1, this.TC)), y0 + l * Math.cos(a), this.cz + this.D.z * (l * Math.sin(a) + 1.5 * tramo(t, 1, this.TC))]; }
  protected reposa(q: { h0: number; h1: number; j: number }): { d: number; y: number; yaw: number; roll: number } | null { const m = (q.h0 + q.h1) / 2, z = [0, 0.04, -0.05, 0.03, -0.04, 0.02][q.j] ?? 0; return { d: m - this.cortes[0] + 1.5 + q.j * 0.5, y: this.medio(m), yaw: z, roll: q.j * 0.11 }; }
  protected override caer(t: number) {
    const a = this.ang(t), k = lin(t, this.T0, this.TC), tiembla = t < this.T0 ? Math.sin(t * 60) * 0.12 * lin(t, 0, 0.4) : 0;
    // cada pedazo se apoya en la junta del de abajo: la torre se quiebra, pero ningún piso se sale de la pared
    const jt = this.junta.fromArray(this.punta(t, this.cortes[0])); for (const s of this.seg) {
      const q = s.q, h = (s.h0 + s.h1) / 2, aj = Math.max(0, a - 0.05 * (s.j - 1) * Math.sin(Math.PI * k) * k), sn = Math.sin(aj), cs = Math.cos(aj), l0 = q.c.y - s.h0, l1 = s.h1 - s.h0;
      q.m.position.set(jt.x + this.D.x * l0 * sn + this.eje.x * tiembla, jt.y + l0 * cs, jt.z + this.D.z * l0 * sn + this.eje.z * tiembla); q.m.quaternion.setFromAxisAngle(this.eje, aj); jt.x += this.D.x * l1 * sn; jt.y += l1 * cs; jt.z += this.D.z * l1 * sn; if (this.aparte(s, t)) continue;
      if (t > this.TC) { const f = this.reposa(s); if (!f) { q.m.visible = t < this.TC + 0.25; continue; } const u = lin(t, this.TC, this.TC + 0.45), l = f.d + (q.c.y - h), y = f.y + 0.9 * Math.sin(Math.min(1, (t - this.TC) / 0.45) * Math.PI) * (s.j % 2 ? 1 : 0.4); _v.set(this.cx + this.D.x * l, y, this.cz + this.D.z * l); q.m.position.lerp(_v, u); _q2.setFromAxisAngle(ARRIBA, f.yaw).multiply(_q.setFromAxisAngle(this.eje, 1.5708)); _q2.multiply(_q.setFromAxisAngle(ARRIBA, f.roll)); q.m.quaternion.slerp(_q2, u); }
    }
  }
  /** pedazo con recorrido propio (la cúpula de la torre del reloj); llega ya puesto donde iría con el resto */
  protected aparte(_s: { q: Trozo; h0: number; h1: number; j: number }, _t: number) { return false; }
  /** cargas en la base, estallidos por el cuerpo y polvo siguiendo la caída */
  protected secuencia(H: number, w: number, col: number) {
    const F = this.fx, az = this.az, { x, z } = this.def; [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([a, b], i) => this.en(i * 0.13, () => { F.explosion(x + a * (w + 1), 3, z + b * (w + 1), 1, { semilla: 300 + i, humo: 0.4, escombros: 22, mudo: i % 2 === 1 }); F.sacudir(x, 0, z, 0.6); }));
    for (let i = 0; i < 6; i++) this.en(0.5 + i * 0.08, () => F.explosion(x + (i % 2 ? 1 : -1) * w, 6 + i * 1.2, z + ((i % 3) - 1) * w, 0.75, { semilla: 310 + i, aire: true, humo: 0.2, escombros: 12, mudo: i % 3 !== 0, onda: false }));
    this.en(0.95, () => { F.derrumbe(x, 0, z, 14, 24, 12, 5, 9); F.sonar('metal', x, 10, z, 1.6); F.sonar('derrumbe', x, 5, z, 1.3); F.sacudir(x, 0, z, 1.1); });
    for (let i = 0; i < 10; i++) this.en(1.2 + i * 0.23, () => { const p = this.punta(this.ti, 10 + ((i * 17) % (H - 14))); F.explosion(p[0], p[1], p[2], 0.6 + (i % 3) * 0.25, { aire: true, semilla: 380 + i, humo: 0.4, escombros: 10, mudo: i % 3 !== 0, onda: false }); F.escombrar(CASCOTE, az, 14, p[0], p[1], p[2], 3, 3, 3, 0, -2, 0, 6, 0.9, col, 8); F.derrumbe(p[0], p[1], p[2], 5, 5, 8, 2.4, 3); });
    this.en(this.TC - 0.3, () => { const p = this.punta(this.ti, H); F.explosion(p[0], p[1], p[2], 1.5, { aire: true, semilla: 350, escombros: 24 }); });
    this.peligros.push({ x, z, radio: 22, desde: 0, hasta: 2.2, tipo: 'letal', fuerza: 1 });
  }
}

/** OBELISCO: un camión cisterna sin frenos cruza la plaza y revienta contra la base; cede a los siete metros, cae hacia el oeste cruzado sobre la 9 de Julio y la parte; abajo aparece la estación del subte. El cuerpo queda de puente sobre el agujero y se pasa por debajo.
 *  La punta se desprende: se mete en el subte, le pega a la formación que está saliendo y sigue a los saltos por el túnel (regla 213). */
export class ObeliscoCae extends Vertical {
  private fuegos: V3[] = []; private camion: THREE.Mesh; private tren: SubteTren | null = null; private puntaSuelta = false; private reposo0: THREE.Vector3 | null = null;
  protected medio(h: number) { return h < 63 ? 3.4 - (1.65 * h) / 63 : 1.75 - (1.55 * (Math.min(67.4, h) - 63)) / 4.5; }
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 7.8; this.retraso(1.15); const C = 0xd6d2c6, r = this.R, l0 = r.labio.indexOf(1), a = new Azar(515), o = new Obra(); this.armarTorre('obelisco', [7, 24, 41, 62.4], C); this.secuencia(67, 3.4, 0xcfcabd);
    const ini = r.propio.indexOf(1), fin = r.propio.indexOf(0, ini) - 1; // el otro tramo propio es el Teatro Colón
    // calzada partida: la avenida se levanta, se corta y del otro lado las losas bajan de rampa hasta los andenes
    for (let i = ini; i < fin; i++) { const roto = i >= l0; if (roto ? (i - l0) % 2 : (i - ini) % 2) continue; let j = Math.min(fin, i + 2); if (!roto && j > l0) j = l0; const w = r.ancho[i] / 2, abajo = r.y[i] < -6.9; if (abajo) break; // abajo se ve la vía de verdad
      if (!roto) /* de ahí para abajo las losas partidas las pone el mundo (`crater.ts`) */ for (let k = 0; k < 4; k++) this.cinta(o, i, j, -w + (k * w) / 2, -w + ((k + 1) * w) / 2, 0.02 + (roto ? ((i + k) % 3) * 0.02 : 0), roto ? ((i / 2 + k) % 3 ? 0x66625c : 0x57534d) : (i / 2 + k) % 4 ? 0x3a3a3c : 0x424244); if (!roto) { for (const u of [-w + 0.3, w - 0.5]) this.cinta(o, i, j, u, u + 0.2, 0.04, 0xe8e4da, { rug: 0.7 }); if (((i - ini) / 2) % 4 < 2) this.cinta(o, i, j, -0.1, 0.1, 0.04, 0xe8e4da, { rug: 0.7 }); }
      // canto roto a los lados de la rampa
      if (roto && r.y[i] > -6.8) for (const s of [-1, 1]) for (let q = 0; q < 6; q++) { const t = 0.45 + 1.3 * a.n() ** 2, p = this.P(i, s * (w + a.r(0.5, 1 + q * 0.4))); o.geo(geoTrozo(t * 1.4, t, t * 1.2, 1500 + a.i(40), 2, 0.42), p[0], p[1] - a.r(0, 1) + 0.2, p[2], [0x8f897e, 0x6d6860, 0x4a4a4c, 0x9a5a44, 0xa39c90][a.i(5)], { ...HO, ry: a.n() * 3, rz: a.s() * 0.5 }); } }
    for (let u = -9; u < 9; u += 0.8) { const p = this.P(l0 - 1, u, -0.35), q = this.P(l0, u + a.s() * 0.4, -0.5 - a.n() * 0.7); o.barra(p, q, 0.08, 0x6a3a22, { met: 0.5 }); const t = this.P(l0 - 1, u, -0.7); o.caja(0.9, 0.5 + a.n() * 0.8, 0.9, t[0], t[1], t[2], 0x9a958a, { ...HO, ry: a.n() * 3, rz: a.s() * 0.5 }); }
    this.cordon(o, ini + 12, l0 + 2, [0x8f897e, 0x6d6860, 0x4a4a4c, C], a, 0.9);
    // borde del agujero a nivel de calle: asfalto mordido, losa y hierros que cuelgan sobre los andenes
    for (let i = l0 + 2; i < r.n && r.z[i] > 33; i++) for (const s of [-1, 1]) { const w = r.ancho[i] / 2 + 0.6, p = this.P(i, s * (w + a.r(0, 0.9))); p[1] = 0; o.geo(geoTrozo(a.r(1.4, 2.8), 0.8, a.r(1.6, 2.8), 1800 + a.i(30), 2, 0.45), p[0], -0.35, p[2], a.n() < 0.6 ? 0x47474a : 0x8f897e, { ...HO, ry: a.n() * 3, rz: a.s() * 0.2 }); if (a.n() < 0.6) { const q = this.P(i, s * (w - 0.2)); o.barra([q[0], -0.3, q[2]], [q[0] + a.s() * 0.6 - s * 0.2, -a.r(1, 2.8), q[2] + a.s() * 0.8], 0.07, 0x6a3a22, { met: 0.5 }); } }
    // pedazos del monumento al costado de las vías y sobre los andenes
    for (let i = fin; i < r.n && r.z[i] > 10; i += 2) for (const s of [-1, 1]) if (a.n() < 0.75) { const t = a.r(0.6, 1.7), p = this.P(i, s * (r.ancho[i] / 2 + 0.5 + t * 0.7)); o.geo(geoTrozo(t * 1.5, t, t * 1.3, 1900 + a.i(40), 2, 0.4), p[0], p[1] + t * 0.3, p[2], a.n() < 0.6 ? C : 0x6d6860, { ...HO, ry: a.n() * 3 }); if (this.fuegos.length < 4 && a.n() < 0.2) this.fuegos.push([p[0], p[1] + 0.8, p[2]]); }
    this.ruina.add(o.malla(this.mats.base, T.sombras)); this.lluvia(-48, 84, 46, C, 70);
    const i80 = this.cerca(-54, 81); this.golpazo(r.x[i80] + 2, r.z[i80], Math.PI, [[-12, 84], [-24, 83], [-36, 82], [-46, 82], [-58, 81], [-68, 80]]); this.parte(ini + 10, fin); this.pose(0);
    const pozo: [number, number, number, number][] = []; for (let i = l0; i < r.n; i++) if (r.y[i] < -0.6 && r.z[i] > 31) pozo.push([r.x[i], r.z[i], r.y[i], (r.ancho[i] / 2 + 0.5) ** 2]);
    this.camion = camionCisterna(T); this.camion.visible = false; this.W.add(this.camion); this.causa(); this.seguir();
    this.hoyo = (x, z) => { if (x < -75 || x > -25 || z < 29 || z > 160) return 0; let f = 0; for (const q of pozo) if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < q[3]) f = Math.min(f, q[2]); return f; };
  }
  private cerca(x: number, z: number) { const r = this.R; let b = 0, d = 1e9; for (let i = 0; i < r.n; i++) { const e = (r.x[i] - x) ** 2 + (r.z[i] - z) ** 2; if (e < d) { d = e; b = i; } } return b; }
  protected override reposa(q: { h0: number; h1: number; j: number }) { const m = (q.h0 + q.h1) / 2; return { d: m + [0, -2.5, -1.2, 0.6, 2][q.j], y: q.j === 3 ? this.medio(m) * 0.9 : this.medio(m) * 0.95, yaw: [0, 0.07, -0.06, 0.02, 0.3][q.j], roll: [0, 0.12, -0.2, 0.06, 0.4][q.j] }; }
  /** el camión: entra por la vereda sur de la plaza y pega en la base. Después del golpe queda hecho chatarra al costado, lejos de la calle */
  private static DESDE: V3 = [-13, 0, 131]; private static CONTRA: V3 = [-1.2, 0, 94];
  private causa() {
    const F = this.fx, D = ObeliscoCae.DESDE, C = ObeliscoCae.CONTRA, ru = Math.atan2(C[0] - D[0], C[2] - D[2]), m = this.camion; m.rotation.y = ru;
    this.en(0, () => { F.explosion(C[0], 2, C[2] - 3, 2.1, { semilla: 299, escombros: 40, humo: 0.5 }); F.escombrar(CHAPA, this.az, 40, C[0], 3, C[2] - 2, 1.5, 1, 1.5, 2, 9, 5, 10, 0.9, 0xd3181e, 9); F.rafaga(C[0], 2, C[2] - 4, 200, 30, 1.2); F.sonar('explosion_grande', C[0], 2, C[2], 1.8); F.sonar('metal', C[0], 2, C[2], 2); F.sacudir(C[0], 0, C[2], 1.6); m.material = this.mats.chamuscado; });
  }
  protected override previa(k: number, t: number, dt: number) {
    const D = ObeliscoCae.DESDE, C = ObeliscoCae.CONTRA, m = this.camion, F = this.fx, g = k * (0.8 + 0.2 * k); m.visible = true; m.position.set(mez(D[0], C[0], g), 0.06 + 0.05 * Math.abs(Math.sin(t * 19)), mez(D[2], C[2], g)); m.rotation.z = 0.03 * Math.sin(t * 9); if (t <= dt * 1.5) { F.sonar('bocina_barco', D[0], 2, D[2], 0.9); F.sonar('derrape', D[0], 1, D[2], 1.4); }
    const a = F.az; for (const s of [-1, 1]) if (a.n() < dt * 30) F.polvareda(m.position.x + s * 1.1 - Math.sin(m.rotation.y) * 4, 0, m.position.z - Math.cos(m.rotation.y) * 4, 0.5, 2, 2, 1.5, 0.4, 1.4); if (a.n() < dt * 30) F.rafaga(m.position.x + a.s(), 0.3, m.position.z, 12, 8, 0.5);
  }
  private poseCamion(t: number) { const m = this.camion, C = ObeliscoCae.CONTRA, k = lin(t, 0, 1.15); if (t <= 0) return; m.visible = true; m.position.set(mez(C[0], 13, k), 1.25 * k + 7 * 4 * k * (1 - k) * 0.8, mez(C[2], 101, k)); m.rotation.set(0.5 * Math.sin(k * 3.14), 2.9 - k * 1.6, 1.52 * k + (k < 1 ? k * 6.283 : 0), 'YXZ'); }
  /** lo que se sigue rompiendo por el camino: la punta que va a los saltos, el subte que pierde pedazos y la bóveda que se descascara */
  private seguir() {
    const S = (this.secuelas = new Sigue(this.T, this.R, 'sigue_obelisco')), P = new Piezas(this.T, 0.62), C = 0xc9c4b6, B = 0x8f897e, punta = this.tr.find((q) => q.k === '4'); this.tren = new SubteTren(this.T, S);
    if (punta) { const m = new THREE.Mesh(punta.m.geometry, punta.m.material); for (const h of punta.m.children) m.add((h as THREE.Mesh).clone()); m.name = 'punta_obelisco';
      S.cae(m, { s: 268, de: [-60, -11, 9], vivo: () => { const p = punta.m.position.clone(); return p.y > -900 ? p : null; }, a: [[0, -(S.w(268) + 1.9), 5.2], [54, 1.5, 1.3, 2.6], [110, -6.5, 1.3, 2.3], [160, 6.5, 1.3, 1.8], [190, 11.2, 1.5, 1]], hecho: 'piedra', color: C, e: 1, margen: 0.95, vueltas: 5, fin: [1.5, 0.6, 0.3], pega: 1.5, frena: 0.1, alSoltar: () => { this.puntaSuelta = true; punta.m.visible = false; }, alPegar: (k, p) => { if (k === 1) this.tren?.golpe(p); } }); }
    // el cuerpo, al pasar por abajo, y el borde de la calle
    for (const [s, l, fin, e] of [[150, 6, 10.6, 1], [163, -6, -11.2, 1.2], [176, 5, 11.4, 0.9], [196, 9, 11.6, 1.1]]) S.cae(P.piedra(1.5 * e, 1 * e, 1.3 * e, e > 1 ? B : C), { s, de: [0, l * 1.1, -this.yDe(s) + (s < 170 ? 1.6 : -0.6)], a: [[0, (l + fin) / 2, 0.5], [3, fin, 1.4, 1.1]], hecho: 'piedra', color: C, e: 0.9 * e, margen: 0.7, vueltas: 1, fino: e < 1 });
    // la bóveda: cascotes a la derecha, luces que quedan colgando y un perfil que se descuelga
    for (const [s, l, e] of [[306, 7, 1], [345, 9, 0.8], [396, 7.5, 1.2], [455, 8.5, 0.9], [498, 7, 1.1], [548, 8, 0.9], [604, 6.5, 1.3]]) S.cae(P.piedra(1.5 * e, 0.8 * e, 1.5 * e, B), { s, de: [-2, l, 7], a: [[0, l + 0.8, 0.4], [5, 11.3, 0.5, 0.7]], hecho: 'piedra', color: B, e: 0.8 * e, margen: 0.75, vueltas: 1, fino: e < 1 });
    for (const [s, l, g] of [[285, 3, 1.1], [372, -3, 0.8], [430, 3, 1.25], [520, -3, 1], [580, 3, 0.9]]) S.cuelga(P.tubo(3.4), s, l, 7.05, g, 1, [1, 0, 0], () => { const p = S.P(s, l, 6.6); this.fx.rafaga(p.x, p.y, p.z, 60, 9, 0.9, 7, 10, 17, 0.035); this.fx.sonar('metal', p.x, p.y, p.z, 0.8); });
    // el cráter de Libertad: la tierra del borde se sigue desmoronando mientras se sube
    for (const [s, k] of [[664, -1], [682, 1], [700, -1], [716, 1]]) S.cae(P.piedra(1.7, 1.2, 1.5, k > 0 ? B : 0x6d5a48), { s, de: [3, k * 13.5, -this.yDe(s) + 0.6], a: [[2, k * 11.2, 1.2], [-1, k * 10.4, 0.5, 0.3]], hecho: 'piedra', color: 0x6d5a48, e: 1, margen: 0.8, vueltas: 1.3, fino: k > 0 });
  }
  private yDe(s: number) { return this.R.y[Math.round(s / (this.R.largo / (this.R.n - 1)))]; }
  protected override aparte(s: { q: Trozo; j: number }, t: number) { // la punta se suelta con el golpe, salta por encima del agujero y queda en el borde, esperando
    if (s.j !== 4 || t < this.TC) return false; const m = s.q.m; if (t > this.TC + 2) m.visible = !this.puntaSuelta; this.reposo0 ??= m.position.clone(); const k = lin(t, this.TC, this.TC + 1.5), A = this.reposo0, f = this.secuelas?.P(208, -12.4) ?? A; m.position.set(mez(A.x, f.x, k), mez(A.y, 1.3, k) + 9 * 4 * k * (1 - k), mez(A.z, f.z, k)); m.quaternion.setFromEuler(_e.set(1.55 + (1 - k) * 9, 0.5 * k, (1 - k) * 2)); return true;
  }
  protected override caer(t: number) { super.caer(t); this.poseCamion(t); }
  protected override alReiniciar() { super.alReiniciar(); this.puntaSuelta = false; this.reposo0 = null; this.camion.visible = false; this.camion.material = this.mats.base; this.camion.rotation.set(0, Math.atan2(ObeliscoCae.CONTRA[0] - ObeliscoCae.DESDE[0], ObeliscoCae.CONTRA[2] - ObeliscoCae.DESDE[2]), 0); this.tren?.reiniciar(); }
  override actualizar(dt: number) { super.actualizar(dt); const s = this.secuelas; if (s?.grupo.visible) this.tren?.actualizar(dt); this.W.visible = !(s && s.sCam > 330); /* desde el túnel ya no se ve lo que quedó en la avenida */ }
  override liberar() { super.liberar(); this.tren?.liberar(); }
  protected override continuo(t: number, dt: number) { if (t > 0.2 && t < 1.3) this.fx.humareda(this.def.x, 4, this.def.z, 9, 8, 9, dt, 0.42, 3, 3); if (t > 1.2 && t < this.TC) for (const h of [20, 45, 64]) { const p = this.punta(t, h); this.fx.humareda(p[0], p[1], p[2], 4, 7, 14, dt, 0.3, -2, 2, 0.4); } if (t > this.TC + 0.6) this.animarRestos(dt); }
  protected override animarRestos(dt: number) { this.fx.fuego(this.def.x, 7.4, this.def.z, 2, 3.4, dt, 1); this.fx.fuego(-24, 2, 86, 2.4, 4, dt, 1); for (const f of this.fuegos) this.fx.fuego(f[0], f[1], f[2], 1, 1.8, dt, 0.6); this.fx.humareda(-14, 20, 86, 9, 24, 4, dt, 0.06, 12, 9, 0.75); }
}

/** TORRE DE LOS INGLESES: cae hacia Ramos Mejía y corta la vuelta de la plaza; casi al llegar al piso la cúpula se desprende, sigue unos metros con el envión y queda tirada adelante. El golpe hunde el frente de la estación Retiro y se entra por ahí a los andenes. */
export class TorreInglesaCae extends Vertical {
  private H = 60; private W2 = 4.6; private yCup = 45.4;
  protected override planta = { x: TORRE[0], z: TORRE[1], giro: RT };
  protected override medioTapa(h: number) { return h < 9 ? 4.7 : h < 35 ? 4.4 : 3.9; }
  protected medio(h: number) { return h < 34 ? 5.1 - (0.46 * h) / 34 : h < 45.4 ? 4.6 : h < 53.4 ? 4.5 - (1.5 * (h - 45.4)) / 8 : 2; }
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 8; let H = 0; T.fx.ctx.escena.traverse?.((o) => { const m = o as THREE.Mesh; if (o.userData?.cae === 'torre' && m.isMesh) { m.geometry.computeBoundingBox(); H = Math.max(H, m.geometry.boundingBox!.max.y); } }); if (H) this.H = H; const C = 0xa8482c, P = 0xcfc4ae, r = this.R, a = new Azar(616), o = new Obra(), ini = r.propio.indexOf(1), fin = r.propio.lastIndexOf(1);
    const TX = 52.4 / 93.14, TZ = -77 / 93.14, X0 = 615.3, Z0 = -1257.2, ts = [23, 29, 35, 41], qs = [-3, -14, -32, -56], lt = (x: number, z: number) => (x - X0) * TX + (z - Z0) * TZ, lq = (x: number, z: number) => -(x - X0) * TZ + (z - Z0) * TX;
    // el frente y el hall de Retiro que tapan el paso se parten aparte y se hunden con el golpe
    this.armarTorre('torre', [8.5, 21, 34, this.yCup], C, [...ts.map((d) => ({ n: [TX, 0, TZ] as V3, d: d + X0 * TX + Z0 * TZ })), ...qs.map((d) => ({ n: [-TZ, 0, TX] as V3, d: d - X0 * TZ + Z0 * TX }))], (c) => (lq(c[0], c[2]) > 60 ? null : `e${ts.filter((d) => lt(c[0], c[2]) > d).length}_${qs.filter((d) => lq(c[0], c[2]) > d).length}_${c[1] > 8.5 ? 1 : 0}`));
    for (const q of this.tr) if (q.k[0] === 'e') { const hondo = lq(q.c.x, q.c.z); q.t0 = this.TC + 0.02 + Math.max(0, -hondo) * 0.012 + a.n() * 0.2; q.dur = 0.8 + a.n() * 0.4; q.polvo = true; q.giro.set(a.s(), a.s() * 0.3, a.s()).normalize(); q.B = { p: new THREE.Vector3(q.c.x + TZ * a.r(1, 5), -4 - q.c.y * 0.3, q.c.z - TX * a.r(1, 5)), q: new THREE.Quaternion().setFromEuler(_e.set(a.s() * 1.1, a.s() * 0.4, a.s() * 1.1)) }; } this.secuencia(this.H, 4.5, 0xa8482c);
    // lo que se pisa (losas, escalinata, salón, andén y vías) es parte del mundo: mundo/nueve/retiro_adentro.ts. Acá, el ladrillo de la torre a los dos lados hasta el pie de la escalinata
    const en = (t: number, q: number) => { const x = X0 + TX * t - TZ * q, z = Z0 + TZ * t + TX * q; let b = 0, d = 1e9; for (let i = 0; i < r.n; i++) { const e = (r.x[i] - x) ** 2 + (r.z[i] - z) ** 2; if (e < d) { d = e; b = i; } } return b; }, pie = en(31, 11.2), medio = en(26, 17);
    this.cordon(o, Math.max(0, ini - 7), pie, [C, P, 0x8f897e, 0xb5654a], a, 1.25);
    for (const s of [-1, 1]) for (let q = 0; q < 9; q++) { const i = pie - 9 + a.i(9), t = a.r(1.4, 2.8), p = this.P(i, s * (r.ancho[i] / 2 + 1.4 + t * 0.7 + a.r(0, 3))); o.geo(geoTrozo(t * 1.3, t, t, 1300 + q + (s > 0 ? 20 : 0), 3, 0.42), p[0], t * 0.35, p[2], [P, C, 0xa59c8c][q % 3], { ...HO, ry: a.n() * 3, rz: a.s() * 0.6 }); }
    this.ruina.add(o.malla(this.mats.base, T.sombras)); const g = this.P(medio, 0); this.lluvia(g[0] + 12, g[2] + 8, 44, 0xb06a4c, 80);
    const L: [number, number][] = [0.25, 0.45, 0.65, 0.85, 1].map((k) => [def.x + this.D.x * this.H * k, def.z + this.D.z * this.H * k]); this.golpazo(mez(L[4][0], g[0], 0.4), mez(L[4][1], g[2], 0.4), def.rumbo + Math.PI / 2, [...L, [g[0], g[2]]]);
    this.en(this.TC + 0.12, () => { const F = this.fx; F.explosion(g[0], 5, g[2], 2.4, { semilla: 356, escombros: 50, humo: 0.6 }); F.escombrar(LADRILLO, this.az, 90, g[0], 6, g[2], 9, 4, 4, 0, 8, 0, 14, 0.7, 0xb5654a, 10); F.escombrar(VIDRIO, this.az, 90, g[0], 9, g[2], 9, 4, 5, 0, 5, 0, 13, 0.5, 0xbfd8e2, 9); F.sonar('metal', g[0], 6, g[2], 2); }); this.parte(Math.max(0, ini - 12), en(36.5, -60)); this.seguir(); this.pose(0);
  }
  /** la estación, que quedó a medio caer: vidrios y hierros del techo de los andenes, y una esfera del reloj que se va rodando */
  private seguir() {
    const S = (this.secuelas = new Sigue(this.T, this.R, 'sigue_torre_ing')), P = new Piezas(this.T, 0.85), FE = 0x3c4a44, o = new Obra(); o.cil(1.7, 1.7, 0.16, 0, 0, 0, 0xe9e4d2, { seg: 20, rug: 0.5, rz: Math.PI / 2 }); o.cil(1.85, 1.85, 0.12, -0.05, 0, 0, 0x3a2f22, { seg: 20, met: 0.6, rz: Math.PI / 2 }); o.caja(0.04, 1.2, 0.14, 0.1, 0.5, 0, 0x14110e, { rx: 0.5 }); o.caja(0.04, 0.9, 0.18, 0.1, 0.2, 0.3, 0x14110e, { rx: 1.7 });
    S.cae(o.malla(this.mats.base, this.T.sombras), { s: 262, de: [-34, 3, 7], a: [[0, 1.5, 1.8, 0.5], [34, -4, 1.8, 0.8], [66, -8, 1.8, 0.6], [84, -(S.w(346) + 1.6), 1.8, 0.3]], hecho: 'chapa', color: 0xe9e4d2, e: 0.7, margen: 1.2, vueltas: 6, fin: [0, 0.3, 0.3], pega: 1.5, frena: 0.06 });
    for (const [s, l, f] of [[285, 7, 1], [318, -6, 0], [352, 5, 1], [392, -7, 1]] as const) S.cae(f ? P.ventana(2.8, 2.2, FE) : P.viga(6, 0.5, FE), { s, de: [0, l, 11], a: [[0, l * 1.05, 0.3], [3, Math.sign(l) * (S.w(s) + 1.6), 0.4, 0.7]], hecho: f ? 'vidrio' : 'chapa', color: f ? 0xbfd8e2 : FE, e: 1, margen: 0.75, vueltas: 1, fin: [0.1, 0.5, 0.2] });
    for (const [s, l] of [[300, 3], [372, -3]]) S.cuelga(P.tubo(3.4), s, l, 8.6, 1, 1, [1, 0, 0], () => { const p = S.P(s, l, 8); this.fx.rafaga(p.x, p.y, p.z, 60, 9, 0.9, 7, 10, 17, 0.035); this.fx.sonar('metal', p.x, p.y, p.z, 0.8); });
  }
  protected override reposa(q: { h0: number; h1: number; j: number }) { return { d: (q.h0 + q.h1) / 2 - 3 + q.j * 1.4, y: this.W2 * 0.96, yaw: [0, 0.1, -0.12, 0.06][q.j] ?? 0, roll: [0, 0.2, -0.35, 0.3][q.j] ?? 0 }; }
  protected override caer(t: number) { super.caer(t); for (const q of this.tr) if (q.B) this.moverTrozo(q, t); }
  private CU: { t0: number; p: THREE.Vector3; v: THREE.Vector3; a: number; w: number; cae: number; fin: THREE.Vector3; q: THREE.Quaternion; q1: THREE.Quaternion } | null = null;
  /** la cúpula va pegada a la torre casi hasta el final. Recién ahí se suelta, con la velocidad que traía, cae por su peso, resbala unos metros y queda acostada */
  protected override aparte(s: { q: Trozo; h0: number; h1: number; j: number }, t: number) {
    if (s.j !== 4) return false; const t0 = this.TC - 0.42, m = s.q.m; if (t < t0) return false; const eje = _v.crossVectors(ARRIBA, this.D).normalize();
    if (!this.CU) { const y = s.q.c.y, p = new THREE.Vector3(...this.punta(t0, y)), v = new THREE.Vector3(...this.punta(t0 + 0.01, y)).sub(p).multiplyScalar(100), a = this.ang(t0), w = (this.ang(t0 + 0.01) - a) * 60, Y = 3.7, cae = (v.y + Math.sqrt(v.y * v.y + 2 * 9.8 * (p.y - Y))) / 9.8, d = v.dot(this.D) * cae + 4.5, [x, z] = this.afuera(p.x + this.D.x * d, p.z + this.D.z * d, 6.5), q1 = new THREE.Quaternion().setFromAxisAngle(eje, a + w * cae);
      this.CU = { t0, p, v, a, w, cae, fin: new THREE.Vector3(x, Y, z), q1, q: new THREE.Quaternion().setFromAxisAngle(ARRIBA, 0.3).multiply(new THREE.Quaternion().setFromAxisAngle(eje, 1.77)) }; }
    const C = this.CU, u = t - C.t0; if (u < C.cae) { m.position.copy(C.v).multiplyScalar(u).add(C.p); m.position.y -= 4.9 * u * u; m.quaternion.setFromAxisAngle(eje, C.a + C.w * u); return true; }
    const k = lin(u, C.cae, C.cae + 0.9), f = 1 - (1 - k) ** 2; m.position.copy(C.v).multiplyScalar(C.cae).add(C.p); m.position.y = C.fin.y; m.position.lerp(C.fin, f); m.position.y += 0.35 * Math.sin(Math.min(1, k * 2) * Math.PI); m.quaternion.copy(C.q1).slerp(C.q, f); return true;
  }
  protected override continuo(t: number, dt: number) { if (t > 0.2 && t < 1.3) this.fx.humareda(this.def.x, 4, this.def.z, 10, 8, 9, dt, 0.42, 3, 3); if (t > 1.2 && t < this.TC) for (const h of [18, 36, 52]) { const p = this.punta(t, h); this.fx.humareda(p[0], p[1], p[2], 5, 7, 14, dt, 0.3, -2, 2, 0.4); } if (t > this.TC + 0.6) this.animarRestos(dt); }
  protected override animarRestos(dt: number) { const i = this.R.propio.indexOf(1), w = this.R.ancho[i] / 2 + 3.4; this.fx.fuego(this.def.x, 8.4, this.def.z, 2.4, 4, dt, 1); for (const s of [-1, 1]) { const p = this.P(i + 2, s * w); this.fx.fuego(p[0], 2.6, p[2], 2, 3.4, dt, 0.9); } const d = this.H * 0.6; this.fx.fuego(this.def.x + this.D.x * d, 4, this.def.z + this.D.z * d, 2.4, 4, dt, 1); this.fx.humareda(this.def.x + this.D.x * 20, 22, this.def.z + this.D.z * 20, 9, 24, 4, dt, 0.06, 12, 9, 0.75); }
}

/** CASA ROSADA: las cargas corren por la fachada, se arranca el frente del ala norte con su cúpula y se viene abajo el remate del cuerpo central. Los escombros quedan de rampa hasta el primer piso: se pasa por el Salón de los Bustos y el despacho, y se sale rompiendo la pared de Paseo Colón. */
export class RosadaCae extends Icono {
  protected TC = 3.6; private fu: V3[] = []; private salas = new THREE.Group();
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 8; const a = new Azar(717), r = this.R, C = 0xd98a74, XF = 1000.6, ZN = [543.1, 554.4], ZM = 566.2, Z0 = 577.3, Z1 = 603.7, ZE = 595, ZQ = 596, ZF = 626, XE = 1098.5, X = 992, Z = 551, planos: { n: V3; d: number }[] = []; for (const z of [534.1, ...ZN, ZM, Z0, 586, ZQ, ZE, Z1, ZF]) planos.push({ n: [0, 0, 1], d: z }); for (const y of [4.8, 9.4, 12.9, 14.2, 20.6]) planos.push({ n: [0, 1, 0], d: y }); for (const x of [984.4, XF, XE, XE + 6]) planos.push({ n: [1, 0, 0], d: x }); const n = (l: number[], v: number) => l.filter((q) => v > q).length;
    this.tomar('rosada', planos, ([x, y, z]) => x < 984.4 && y < 4.8 ? (z < ZE ? 'reja' : 'fijo') : x < XF && z > ZN[1] && z < ZM && y > 12.9 ? 'fijo' /* la cúpula del balcón queda en pie */ : x < XF && z > 534.1 && z < ZM && y > 4.8 ? `n${n([9.4, 14.2], y)}_${n(ZN, z)}` : x < XF && z > Z0 && z < Z1 && y > 14.2 ? `c${n([20.6], y)}_${n([586, ZE], z)}` : x > XE + 6 && z > ZQ && z < ZF && y < 4.8 ? 'planta' /* donde se cae: las columnas de abajo se van con el derrumbe */ : x > XE && z > ZQ && z < ZF && y > 4.8 && y < 14.2 ? `e${n([9.4], y)}` : 'fijo');
    /** dónde queda cada pedazo: x, z, altura, giro. Lo que no está acá se pierde en el polvo */ const Q: Record<string, [number, number, number, number, number, number]> = { n2_2: [966, 571, 1.6, 0.35, 0.5, 0.42], n1_2: [981, 571, 1.2, 1.35, 0.2, 0.3], n1_1: [958, 527, 1, 1.45, 0.4, 0.2], n2_1: [972, 527, 1.8, -0.5, 0.3, 0.6], n2_0: [944, 524, 1.4, 0.7, -0.5, 0.5], c1_1: [966, 590, 1.6, 0.2, 0.15, 0.95], c1_0: [975, 583, 1.4, -0.4, 0.3, 1.2], c1_2: [974, 600, 1.4, 0.5, -0.3, 1.1], c0_1: [977, 591, 0.8, 1.2, 0.2, 0.4], e1: [1119, 596, 0.9, 0.3, 0.4, -1.3] };
    for (const q of this.tr) { if (q.k === 'fijo') continue; const o = Q[q.k], norte = q.k[0] === 'n', este = q.k[0] === 'e' || q.k === 'planta'; q.t0 = q.k === 'reja' ? 2.2 : este ? this.TC - 0.55 : this.TC - 0.35 - Math.sqrt((2 * Math.max(3, q.c.y - 1)) / 9.8) * 0.72 + (norte ? 0 : 0.1); q.dur = this.TC + 0.05 + a.r(0, 0.3) - q.t0; q.giro.set(a.s(), a.s(), a.s()).normalize(); q.vueltas = 0; q.alto = o ? 2.2 : 0; q.polvo = !o;
      const [x, z] = o ? this.afuera(o[0], o[1], 7) : [q.c.x + (este ? 9 : -9), q.c.z]; q.B = { p: new THREE.Vector3(x, o ? o[2] : -4, z), q: new THREE.Quaternion().setFromEuler(o ? _e.set(o[3], o[4], o[5]) : _e.set(a.s(), a.s(), a.s())) }; }
    this.adentro(); this.afueraDe(a, C); this.lluvia(958, 556, 34, C, 60);
    const F = this.fx; for (let i = 0; i < 12; i++) this.en(0.05 + i * 0.16, () => { const z = 541 + ((i * 37) % 80), y = i % 3 ? 10 : 4; F.explosion(983, y, z, 0.75 + (i % 3) * 0.25, { aire: y > 6, semilla: 300 + i, humo: 0.35, escombros: 16, mudo: i % 2 === 1, onda: false }); F.escombrar(VIDRIO, this.az, 24, 982, y, z, 1, 2, 2, -7, 3, 0, 6, 0.4, 0xbfd8e2, 7); F.escombrar(LADRILLO, this.az, 10, 982, y, z, 1, 2, 2, -8, 3, 0, 6, 0.6, C, 8); F.sacudir(983, 0, z, 0.5); });
    this.en(2.05, () => { F.explosion(X, 9, Z, 2.3, { semilla: 340, escombros: 50, humo: 0.4 }); F.explosion(994, 18, 561, 1.8, { aire: true, semilla: 341, escombros: 30, mudo: true }); F.explosion(990, 20, 590, 1.7, { aire: true, semilla: 342, escombros: 30, mudo: true, humo: 0.4 }); F.escombrar(LADRILLO, this.az, 110, 984, 10, Z, 3, 6, 10, -13, 9, 0, 13, 0.8, C, 10); F.sonar('derrumbe', 990, 8, Z, 1.6); F.sacudir(990, 0, Z, 1.6); });
    for (let i = 0; i < 6; i++) this.en(2.3 + i * 0.2, () => { F.derrumbe(988 + i * 2, 6, Z + this.az.s() * 11, 8, 10, 11, 3.4, 5); F.explosion(i % 2 ? 992 : 988, 14, i % 2 ? 578 + ((i * 23) % 24) : Z + this.az.s() * 10, 1, { aire: true, semilla: 344 + i, mudo: true, escombros: 14, humo: 0.4, onda: false }); });
    this.en(this.TC - 0.5, () => { F.explosion(1106, 9, 612, 1.8, { semilla: 352, escombros: 40, humo: 0.4 }); F.escombrar(LADRILLO, this.az, 60, 1108, 9, 612, 2, 4, 8, 12, 6, 3, 9, 0.8, C, 9); });
    this.golpazo(968, 562, 0, [[984, 540], [982, 556], [970, 548], [984, 582], [980, 600], [1116, 622]]); this.parte(r.propio.indexOf(1), r.propio.lastIndexOf(1), 8); this.peligros.push({ x: 985, z: 566, radio: 30, desde: 0, hasta: 3.4, tipo: 'letal', fuerza: 1 }); this.seguir(); this.pose(0);
  }
  /** los salones se siguen viniendo abajo a medida que se los cruza: molduras, arañas que quedan colgando y un paño de pared al salir */
  private seguir() {
    const S = (this.secuelas = new Sigue(this.T, this.R, 'sigue_rosada')), P = new Piezas(this.T, 0.85), F = this.fx, Y = 0xd8cfba, arana = () => { const o = new Obra(); o.barra([0, 0, 0], [0, 0, 1.7], 0.06, 0xb8902c, { met: 0.8 }); for (let i = 0; i < 8; i++) { const g = i * 0.785, x = Math.cos(g) * 0.85, y = Math.sin(g) * 0.85; o.barra([0, 0, 1.7], [x, y, 1.6], 0.07, 0xb8902c, { met: 0.8 }); o.caja(0.13, 0.13, 0.26, x, y, 1.5, 0xfff0cc, { em: 2.2 }); } o.cil(0.12, 0.3, 0.5, 0, 0, 1.9, 0xd9c48a, { rx: Math.PI / 2, met: 0.6 }); return o.malla(this.mats.base, false); };
    for (const [s, l, e] of [[192, -6, 0.9], [224, 6.5, 1], [258, -7, 0.9], [296, 7, 1.1], [330, -6, 1]]) S.cae(P.piedra(1.5 * e, 0.8 * e, 1.3 * e, Y), { s, de: [0, l, 6.4], a: [[0, l * 1.1, 0.4], [3, Math.sign(l) * (S.w(s) + 0.5), 0.6, 0.6]], hecho: 'piedra', color: Y, e: 0.9 * e, margen: 0.75 });
    for (const [s, l, g] of [[208, 2, 0.9], [274, -2.5, 1.1]]) S.cuelga(arana(), s, l, 6.9, g, 1.1, [1, 0, 0], () => { const p = S.P(s, l, 5.6); F.escombrar(VIDRIO, this.az, 30, p.x, p.y, p.z, 0.8, 0.4, 0.8, 0, 1, 0, 4, 0.25, 0xfff0cc, 6, 0, p.y - 5.4); F.rafaga(p.x, p.y, p.z, 50, 8, 0.8, 7, 10, 17, 0.035); F.sonar('vidrio', p.x, p.y, p.z, 1.1); });
    S.cae(P.chapa(1.6, 2.2, 0x6a4a2c, 0xb8902c), { s: 242, de: [0, 7, 3], a: [[0, 4.4, 0.3, 0.3], [6, 2.6, 0.2, 0.5]], hecho: 'madera', color: 0x6a4a2c, e: 0.7, margen: 0.9, pega: 0.9, frena: 0.05 });
  }
  /** las dos salas usan el material del mundo y se dibujan sólo si se las puede ver */
  private adentro() { const m = this.tr[0]?.m.material as THREE.Material | undefined; this.salas.name = 'rosada_adentro'; this.ruina.add(this.salas); if (!m) return; const bajo = !this.T.sombras, { solido, lamina } = construirRosadaAdentro(this.R, bajo), ren = this.fx.ctx.render; /* repartidas en tandas, cada una con el tramo del recorrido desde donde se la puede llegar a ver; comparten los vértices */
    const tanda = (x: number, z: number) => (x < 1016.4 ? 0 : x < 1064.3 ? 1 : z < 591 && x < 1100 ? 3 : 2); for (const [g, mt] of [[solido.geometria(), m], [lamina.geometria(), materialLamina(bajo, (t) => ren.initTexture(t))]] as [THREE.BufferGeometry, THREE.Material][]) { const I = g.index!.array, P = g.attributes.position.array, L: number[][] = [[], [], [], []]; for (let i = 0; i < I.length; i += 3) L[tanda(P[I[i] * 3], P[I[i] * 3 + 2])].push(I[i], I[i + 1], I[i + 2]); L.forEach((l, k) => { if (!l.length) return; const h = new THREE.BufferGeometry(); for (const n of Object.keys(g.attributes)) h.setAttribute(n, g.attributes[n]); h.setIndex(l); h.boundingSphere = g.boundingSphere; const x = new THREE.Mesh(h, mt); x.receiveShadow = true; x.userData.tanda = k; this.salas.add(x); }); } }
  /** la rampa que sube al primer piso, la bajada a Paseo Colón, sus taludes y los bordes mordidos de los dos agujeros */
  private afueraDe(a: Azar, C: number) {
    const o = new Obra(), r = this.R, ini = r.propio.indexOf(1), fin = r.propio.lastIndexOf(1), K = 0xe8a792, L = 0xb5654a, G = 0xb9b2a4, cols = [C, K, G, L]; let sube = ini; while (r.x[sube] < 987) sube++; let baja = sube; while (r.x[baja] < 1104) baja++;
    const HOMBRO = 1.9; /* de cada lado de la calzada queda un hombro llano donde apoyan los bloques; recién después cae el talud */ const talud = (i: number, j: number, s: number) => { const p = (k: number, f: number): V3 => { const w = r.ancho[k] / 2, h = Math.max(0, r.y[k]), q = this.P(k, s * (w + (f ? HOMBRO + (f - 1) * h * 1.25 : 0))); return [q[0], f > 1 ? -0.05 : r.y[k] + 0.03, q[2]]; }, v: V3[] = []; for (const f of [0, 1]) { const A = p(i, f), B = p(i, f + 1), D = p(j, f + 1), E = p(j, f); v.push(...(s > 0 ? [A, E, D, A, D, B] : [A, B, D, A, D, E])); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); o.geo(g, 0, 0, 0, [0x8a5a4a, 0x7c6a5e, 0x9a6a58][a.i(3)], HO); };
    /** bloque con el largo acompañando el camino y la cara interna en el borde mismo de la calzada, que es donde la física frena (regla 71) */
    const borde = (i: number, s: number, an: number, al: number, la: number, col: number) => { const gi = a.s() * 0.09, m = (an * Math.cos(gi) + la * Math.abs(Math.sin(gi))) * 0.55 + 0.04, p = this.P(i, s * (r.ancho[i] / 2 + m)); o.geo(geoTrozo(an, al, la, 1700 + a.i(60), 2, 0.3), p[0], r.y[i] + al * 0.36, p[2], col, { ...HO, ry: Math.atan2(r.tx[i], r.tz[i]) + gi, rz: a.s() * 0.08 }); };
    /* el piso roto lo pone `rosada_adentro.ts`; en Paseo Colón no hay bajada: se cae desde el primer piso */ while (r.y[baja] > 0.1) baja++; for (const [i0, i1] of [[ini, sube], [baja, fin]]) for (let i = i0; i < i1; i++) { const w = r.ancho[i] / 2; for (const s of [-1, 1]) { talud(i, i + 1, s); const n = (i - i0) % 9, ru = Math.atan2(r.tx[i], r.tz[i]);
        borde(i, s, a.r(0.8, 1.3), a.r(1.05, 1.7), 2.5, cols[a.i(4)]);
        // cada tanto, algo que se reconoce: un paño de la fachada con su moldura, una columna partida, una viga
        if (n === (s > 0 ? 2 : 6)) { const p = this.P(i, s * (w + 1.75)), al = a.r(1.9, 2.7), t = { ...HO, ry: ru, rz: s * a.r(-0.3, -0.12) }; o.caja(0.55, al, 3.1, p[0], r.y[i] + al * 0.42, p[2], C, t); o.caja(0.8, 0.28, 3.3, p[0] - s * r.tz[i] * -0.12, r.y[i] + al * 0.88, p[2] - s * r.tx[i] * 0.12, K, t); for (let q = 0; q < 3; q++) o.barra([p[0] + r.tx[i] * (q - 1), r.y[i] + al * 0.8, p[2] + r.tz[i] * (q - 1)], [p[0] + r.tx[i] * (q - 1) + a.s() * 0.4, r.y[i] + al + a.r(0.4, 1), p[2] + r.tz[i] * (q - 1) + a.s() * 0.4], 0.055, 0x6a3a22, { met: 0.5 }); }
        else if (n === (s > 0 ? 5 : 1)) { const p = this.P(i, s * (w + 1.5)); o.geo(new THREE.CylinderGeometry(0.42, 0.48, 2.7, 10), p[0], r.y[i] + 1.15, p[2], K, { ...HO, rx: Math.PI / 2 - 0.12, ry: 0, rz: -ru }); }
        else if (n === (s > 0 ? 8 : 4)) { const A = this.P(i, s * (w + 0.7), 1.25), B = this.P(Math.min(r.n - 1, i + 2), s * (w + 2.6), 1.9); o.barra(A, B, 0.26, 0x4a2c18, { rug: 0.85 }); }
        // y más grandes cuesta abajo
        for (let q = 1; q < 3; q++) { const t = a.r(0.85, 1.75) * (i < baja ? 1 : 1.3), l = w + HOMBRO + t * 0.6 + (q - 1) * a.r(1.4, 3), h = Math.max(0, r.y[i] - Math.max(0, l - w - HOMBRO) / 1.25), p = this.P(i, s * l); o.geo(geoTrozo(t * 1.35, t, t * 1.2, 1700 + a.i(40), 2, 0.42), p[0], h + t * 0.2, p[2], cols[a.i(4)], { ...HO, ry: a.n() * 3, rz: a.s() * 0.5 }); if (a.n() < 0.3) o.barra([p[0], h + t * 0.5, p[2]], [p[0] + a.s(), h + t + a.r(0.4, 1.4), p[2] + s * a.r(0, 1)], 0.055, 0x6a3a22, { met: 0.5 }); } } }
    // boca del ala norte: canto de la losa del primer piso, jambas y dintel mordidos, con los hierros a la vista
    const muerde = (x: number, y: number, z: number, e: number) => { const [u, v] = this.libre(x, y, z, e * 1.05); o.geo(geoTrozo(e * 1.5, e, e * 1.3, 1480 + a.i(30), 2, 0.42), u, y, v, cols[a.i(4)], { ...HO, ry: a.n() * 3, rz: a.s() * 0.4 }); if (a.n() < 0.45) o.barra([u, y, v], [u - a.r(0.4, 1.4), y + a.s() * 0.9, v + a.s() * 0.6], 0.07, 0x6a3a22, { met: 0.5 }); };
    for (let z = 534; z < 553; z += 1.5) { muerde(987.2, 5.1, z, a.r(1, 1.7)); muerde(1000.4, 14 + a.r(-0.1, 0.4), z, a.r(1, 1.6)); } for (let y = 5.5; y < 17.5; y += 1.35) { if (y > 12) muerde(989 + a.r(0, 3), y, 553.8, a.r(0.7, 1.2)); if (y < 13.5) muerde(988 + a.r(0, 2), y, 533.6, a.r(0.9, 1.5)); } for (let x = 989; x < 1001; x += 1.5) { if (x > 993) muerde(x, 13.8, 533, a.r(0.9, 1.4)); }
    // remate arrancado del cuerpo central y la salida a Paseo Colón
    for (let z = 577.5; z < 604; z += 1.6) muerde(986.6, 14.4 + a.r(-0.3, 0.8), z, a.r(1.1, 1.9)); for (let z = 596.5; z < 625; z += 1.5) muerde(1105.3, 14 + a.r(-0.1, 0.4), z, a.r(1, 1.5)); for (let y = 4.4; y < 13.6; y += 1.3) { muerde(1105.4 + a.s() * 0.5, y, 595.6 - a.r(0, 0.6), a.r(1.1, 1.8)); if (y < 11.5) muerde(1106 + a.s() * 0.5, y, 625.4 + a.r(0, 0.6), a.r(1.1, 1.8)); }
    this.fu.push([964, 5.5, 572], [989, 6, 535], [990, 15.4, 598], [1110, 5, 627]); this.ruina.add(o.malla(this.mats.base, this.T.sombras));
  }
  /** corre un bloque que quedaría adentro del gálibo: 7 m sobre la ruta */
  private libre(x: number, y: number, z: number, m: number): [number, number] { let b = 0, d = 1e9; const r = this.R; for (let i = 0; i < r.n; i++) { const e = (r.x[i] - x) ** 2 + (r.z[i] - z) ** 2; if (e < d) { d = e; b = i; } } return y - m > r.y[b] + 7.1 || y + m < r.y[b] + 0.02 ? [x, z] : this.afuera(x, z, 0.5 + m); }
  protected caer(t: number) { for (const q of this.tr) if (q.B) this.moverTrozo(q, t); }
  override actualizar(dt: number) { super.actualizar(dt); const c = this.fx.cam; this.salas.visible = c.x > 780 && c.x < 1190 && c.z > 480 && c.z < 700; if (this.salas.visible) for (const s of this.salas.children) s.visible = [c.x < 1034, c.x < 1092, c.x > 940, c.x > 984 && c.x < 1106][s.userData.tanda as number]; }
  protected override continuo(t: number, dt: number) { if (t > 0.3 && t < this.TC) { this.fx.humareda(986, 6, 548, 6, 8, 5, dt, 0.2, 4, 3, 0.5); this.fx.humareda(986, 6, 618, 6, 8, 5, dt, 0.2, 4, 3, 0.5); } if (t > this.TC + 0.6) this.animarRestos(dt); }
  protected override animarRestos(dt: number) { for (const f of this.fu) this.fx.fuego(f[0], f[1], f[2], 1.4, 2.6, dt, 0.8); this.fx.fuego(990, 15.5, 582, 2, 3.4, dt, 1); this.fx.humareda(1006, 26, 592, 9, 24, 4, dt, 0.06, 12, 9, 0.75); }
}

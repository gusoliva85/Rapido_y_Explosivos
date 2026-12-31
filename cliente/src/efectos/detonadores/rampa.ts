// Base de las SÚPER que dejan un camino armado con lo que se cayó: losas que vuelan y caen en su lugar, costados apoyados en escombro y pedazos modelados con el mundo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, type Azar } from '../azar';
import { geoTrozo } from '../escombros';
import { Obra } from '../modelado';
import type { Malla } from '../../mundo/geo';
import { Icono, type Trozo } from './icono';

export type V3 = [number, number, number];
export type Estilo = 'asfalto' | 'via' | 'lajas';
export const HO = { reg: 'hormigon', rug: 0.9, met: 0 }, ASF = [0x4a4a4d, 0x58585b, 0x505053, 0x5f5e5f], CONC = [0xd8d1c4, 0xb9b2a5, 0x958f85, 0xcfc4b0];
const _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();

export abstract class Rampa extends Icono {
  /** pedazos que recién aparecen cuando salen volando */
  private nacen = new Set<Trozo>(); private matM?: THREE.Material;
  /** el material con que está hecho el mundo: para usar sus mismos modelos */
  protected get matMundo(): THREE.Material { if (!this.matM) this.T.fx.ctx.escena.traverse?.((o) => { if (!this.matM && o.userData?.cae) this.matM = (o as THREE.Mesh).material as THREE.Material; }); return this.matM ?? this.mats.base; }
  /** muestra de la ruta nueva más cercana a un punto */
  protected idx(x: number, z: number) { const r = this.R; let b = 0, m = 1e9; for (let i = 0; i < r.n; i++) { const d = (r.x[i] - x) ** 2 + (r.z[i] - z) ** 2; if (d < m) { m = d; b = i; } } return b; }
  /** cuadrado que se ve de los dos lados */
  protected cuadro(o: Obra, a: V3, b: V3, c: V3, d: V3, col: number, op: object = HO) { for (const [p, q, r, s] of [[a, b, c, d], [d, c, b, a]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...p, ...q, ...r, ...p, ...r, ...s], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); g.computeVertexNormals(); o.geo(g, 0, 0, 0, col, op); } }
  /** losa entre dos puntos: `ancho` corre a lo largo de `t` */
  protected losa(o: Obra, a: V3, b: V3, ancho: number, esp: number, t: [number, number], col: number, op: object = HO) { _y.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = _y.length(); _y.normalize(); _z.set(t[0], 0, t[1]).addScaledVector(_y, -(t[0] * _y.x + t[1] * _y.z)).normalize(); _x.crossVectors(_y, _z); const g = new THREE.BoxGeometry(esp, l, ancho).applyMatrix4(_m.makeBasis(_x, _y, _z)); o.geo(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, col, op); }
  /** calzada partida entre dos muestras: asfalto por paños, cantos y panza de hormigón */
  protected tablero(o: Obra, i0: number, i1: number, a: Azar, esp = 0.9, raya = true, est: Estilo = 'asfalto') {
    const PAL = est === 'via' ? [0xa79f92, 0x978f83, 0xb3ab9c, 0x8b8479] : est === 'lajas' ? [0x8e8c8a, 0x9d9a96, 0x807f80, 0xa5938a] : ASF; if (est !== 'asfalto') raya = false;
    const r = this.R; for (let i = i0; i < i1; i++) { const w = r.ancho[i] / 2, w1 = r.ancho[i + 1] / 2; for (let k = 0; k < 4; k++) this.cinta(o, i, i + 1, -w + (k * w) / 2, -w + ((k + 1) * w) / 2, 0.02 + ((i + k) % 3) * 0.01, PAL[((i >> 1) + k * 3) % 4]);
      if (est === 'via') { for (const u of [-3.9, -2.4, 2.4, 3.9]) this.cinta(o, i, i + 1, u - 0.07, u + 0.07, 0.07, 0x4c4642, { met: 0.75, rug: 0.35 }); for (const s of [-1, 1]) if (a.n() < 0.86) { const h = a.r(0.35, 1), q = (l: number, y: number, j = i): V3 => this.P(j, s * (r.ancho[j] / 2 + l), y), c = [0x9a4a30, 0x86402a, 0xa85a3c][a.i(3)], L = { reg: 'ladrillo', rug: 0.9, met: 0 }; this.cuadro(o, q(0.05, 0), q(0.05, 0, i + 1), q(0.05, h, i + 1), q(0.05, h), c, L); this.cuadro(o, q(0.5, -0.6), q(0.5, -0.6, i + 1), q(0.5, h, i + 1), q(0.5, h), c, L); this.cuadro(o, q(0.05, h), q(0.05, h, i + 1), q(0.5, h, i + 1), q(0.5, h), 0xb9ad98); } } if (raya) { for (const u of [-w + 0.6, w - 0.8]) this.cinta(o, i, i + 1, u, u + 0.18, 0.055, 0xd9d5ca, { rug: 0.7 }); if ((i - i0) % 6 < 3) this.cinta(o, i, i + 1, -0.1, 0.1, 0.055, 0xd9d5ca, { rug: 0.7 }); }
      if (est !== 'via') for (const s of [-1, 1]) { /* cordón partido: marca el borde de verdad; donde está comido queda bajito, nunca un hueco sin nada */ const h = (i + (s > 0 ? 2 : 0)) % 5 ? a.r(0.3, 0.75) : 0.3, q = (l: number, y: number, j = i): V3 => this.P(j, s * (r.ancho[j] / 2 + l), y), c = CONC[a.i(4)]; this.cuadro(o, q(0.04, 0), q(0.04, 0, i + 1), q(0.1, h, i + 1), q(0.1, h), c); this.cuadro(o, q(0.55, -0.5), q(0.55, -0.5, i + 1), q(0.5, h, i + 1), q(0.5, h), c); this.cuadro(o, q(0.1, h), q(0.1, h, i + 1), q(0.5, h, i + 1), q(0.5, h), c); }
      for (const s of [-1, 1]) this.cuadro(o, this.P(i, s * w, 0.02), this.P(i + 1, s * w1, 0.02), this.P(i + 1, s * w1 * 0.97, -esp), this.P(i, s * w * 0.97, -esp), CONC[(i >> 2) % 2]); if (r.y[i] > 1.4) this.cuadro(o, this.P(i, -w, -esp), this.P(i + 1, -w1, -esp), this.P(i + 1, w1, -esp), this.P(i, w, -esp), 0x5a5650); }
    for (const i of [i0, i1]) { const w = r.ancho[i] / 2, s = i === i0 ? -1 : 1; this.cuadro(o, this.P(i, -w, 0), this.P(i, w, 0), this.P(i, w, -esp), this.P(i, -w, -esp), 0x8a847a); for (let u = -w + 0.6; u < w; u += 1.5) { const p = this.P(i, u + a.s() * 0.3, -0.35); o.barra(p, [p[0] + r.tx[i] * s * a.r(0.3, 0.9), p[1] - a.r(0, 0.3), p[2] + r.tz[i] * s * a.r(0.3, 0.9)], 0.05, 0x6a3a22, { met: 0.5 }); } }
  }
  /** junta oscura con hierros cada tanto, para que se lea que son pedazos */
  protected junta(o: Obra, i: number, a: Azar) { const w = this.R.ancho[i] / 2; for (let u = -w; u < w - 0.1; u += 1.1) { const p = this.P(i, u + 0.55, 0.05), t = a.r(0.5, 1); o.geo(geoTrozo(t, 0.12, 0.5, 1700 + a.i(40), 1, 0.4), p[0], p[1], p[2], 0x2a2927, { ...HO, ry: a.n() * 3 }); } }
  /** costados: losas paradas de punta que sostienen el borde y cascote al pie */
  protected apoyos(o: Obra, i0: number, i1: number, a: Azar, cols: number[], piso = 0, cada = 2) {
    const r = this.R; for (let i = i0; i < i1; i += cada) for (const s of [-1, 1]) { const w = r.ancho[i] / 2, y = r.y[i] - piso; if (y > 1.1) { const f = a.r(0.12, 0.5) * y + 0.8, A = this.P(i, s * (w + f + 0.5)), B = this.P(i, s * (w + 0.25)); A[1] = piso - 0.3; B[1] = r.y[i] - a.r(0.1, 0.5); this.losa(o, A, B, a.r(2.2, 4.4), a.r(0.3, 0.55), [r.tx[i], r.tz[i]], cols[a.i(cols.length)]); }
        const n = 1 + (y > 1 ? 2 : 1); for (let q = 0; q < n; q++) { const t = a.r(0.6, 1.3) * (1 + Math.min(1, y * 0.12)), p = this.P(i, s * (w + 0.6 + t * 0.75 + a.r(0, 1 + y * 0.6))); o.geo(geoTrozo(t * 1.5, t, t * 1.3, 1500 + a.i(40), 2, 0.42), p[0], piso + t * 0.25 + (q ? a.r(0, y * 0.3) : 0), p[2], cols[a.i(cols.length)], { ...HO, ry: a.n() * 3, rz: a.s() * 0.5 }); } }
  }
  /** malla que sale volando desde `desde` en `t0` y termina en su lugar (la geometría ya está en coordenadas de mundo) */
  protected suelta(k: string, g: THREE.BufferGeometry, mat: THREE.Material, desde: V3, t0: number, dur: number, alto: number, giro = new THREE.Vector3(1, 0, 0.3), vueltas = 1) {
    g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = this.T.sombras; m.receiveShadow = true; m.visible = false; m.name = 'trozo_' + k; this.W.add(m);
    const q: Trozo = { k, m, c: new THREE.Vector3(...desde), B: { p: c, q: new THREE.Quaternion() }, t0, dur, alto, giro: giro.clone().normalize(), vueltas }; m.position.copy(q.c); this.tr.push(q); this.nacen.add(q); return q;
  }
  /** pedazo modelado con las piezas del mundo, en coordenadas propias */
  protected pieza(k: string, M: Malla, c: V3, B?: Trozo['B']) { const g = M.geometria(), m = new THREE.Mesh(g, this.matMundo); g.computeBoundingSphere(); m.castShadow = this.T.sombras; m.receiveShadow = true; m.visible = false; m.name = 'trozo_' + k; this.W.add(m); m.position.set(...c); const q: Trozo = { k, m, c: new THREE.Vector3(...c), B, t0: 0, dur: 1, alto: 0, giro: new THREE.Vector3(1, 0, 0), vueltas: 0 }; this.tr.push(q); return q; }
  /** quieto para siempre, con el resto de las ruinas */
  protected fija(M: Malla) { if (!M.n) return; const m = new THREE.Mesh(M.geometria(), this.matMundo); m.castShadow = this.T.sombras; m.receiveShadow = true; m.name = 'ruina_mundo'; this.ruina.add(m); }
  /** la calle salta por el aire y vuelve a caer hecha rampa: un pedazo cada `paso` muestras */
  protected calleRota(i0: number, i1: number, a: Azar, op: { paso?: number; esp?: number; t0?: number; alto?: number; bajo?: number; raya?: boolean; est?: (k: number) => Estilo } = {}) {
    const p = op.paso ?? 7, n = Math.max(1, Math.round((i1 - i0) / p)); for (let k = 0; k < n; k++) { const u = Math.round(i0 + ((i1 - i0) * k) / n), v = Math.round(i0 + ((i1 - i0) * (k + 1)) / n), o = new Obra(); this.tablero(o, u, v, a, op.esp ?? 0.9, op.raya, op.est?.(k)); if (k) this.junta(o, u, a); const m = (u + v) >> 1, [x, , z] = this.P(m, a.s() * 3), t0 = (op.t0 ?? this.TC - 1.15) + a.r(0, 0.18); this.suelta('losa' + u, o.geometria(), this.mats.base, [x, op.bajo ?? -3, z], t0, this.TC + 0.12 + (k % 3) * 0.06 - t0, (op.alto ?? 13) * a.r(0.8, 1.2), new THREE.Vector3(a.s(), 0.15, a.s()), a.n() < 0.5 ? 1 : -1); }
  }
  protected override caer(t: number) { for (const q of this.tr) { if (q.B) this.moverTrozo(q, t); if (this.nacen.has(q)) q.m.visible = t >= q.t0; } }
  private quietas: THREE.Mesh[] = [];
  /** cuando todo dejó de moverse, los cien pedazos pasan a ser un par de mallas: se calcula acá, al armar, y no en carrera */
  protected sellar() {
    this.pose(this.duracion); this.W.updateMatrixWorld(true); const G = new Map<string, { mat: THREE.Material; l: THREE.BufferGeometry[] }>(), fin = new Set(this.tr.map((q) => q.m as THREE.Object3D));
    for (const r of fin) if (r.visible) r.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.visible) return; const mat = m.material as THREE.Material, k = mat.uuid + !!m.geometry.index; let g = G.get(k); if (!g) G.set(k, (g = { mat, l: [] })); g.l.push(m.geometry.clone().applyMatrix4(m.matrixWorld)); });
    for (const { mat, l } of G.values()) { const g = mergeGeometries(l, false); for (const x of l) x.dispose(); if (!g) continue; g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.name = 'quietas'; m.castShadow = this.T.sombras; m.receiveShadow = true; m.visible = false; m.matrixAutoUpdate = false; this.W.add(m); this.quietas.push(m); }
    this.pose(0);
  }
  protected override pose(t: number) { super.pose(t); const ya = this.quietas.length > 0 && t >= this.duracion - 0.02; for (const m of this.quietas) m.visible = ya; if (ya) for (const q of this.tr) q.m.visible = false; }
  /** 0..1 suave */
  protected paso(t: number, a: number, b: number) { const k = lin(t, a, b); return k * k * (3 - 2 * k); }
}

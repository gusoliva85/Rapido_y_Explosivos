// SÚPER de la Villa 31: vuelan los pilares de la Autopista Illia, las dos calzadas caen de a tramos sobre el barrio y las losas de la mano al norte quedan en fila, haciendo de rampa: se sube y se sigue por arriba.
import * as THREE from 'three';
import type { DefDetonador } from '../../nucleo/tipos';
import { Azar, lin, mez } from '../azar';
import { Obra } from '../modelado';
import type { Taller } from './base';
import { CASCOTE, CHAPA } from '../fx';
import { geoTrozo } from '../escombros';
import { Icono, type Trozo } from './icono';
import { Malla } from '../../mundo/geo';
import { ALTO, auto, NORTE, SUR } from '../../mundo/costanera/illia';

const HO = { reg: 'hormigon', rug: 0.9, met: 0 }, Z0 = 1857, LARGO = 14, N = 8, _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
/** punto y rumbo de una calzada a la altura z */
const eje = (L: [number, number][], z: number) => { for (let i = 0; i < L.length - 1; i++) { const [a, b] = [L[i], L[i + 1]]; if (b[1] <= z && a[1] >= z) { const k = (a[1] - z) / (a[1] - b[1]); return { x: a[0] + (b[0] - a[0]) * k, z, tx: b[0] - a[0], tz: b[1] - a[1] }; } } return { x: 2041, z, tx: 0, tz: -1 }; };
const giro = (tx: number, ty: number, tz: number, rolido = 0) => { _a.set(tx, ty, tz).normalize(); _b.set(-_a.z, 0, _a.x).normalize(); _c.crossVectors(_b, _a).normalize(); /* x derecha, y arriba, z adelante */ const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(_b.clone().negate(), _c.clone(), _a.clone())); return rolido ? q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rolido)) : q; };

export class AutopistaCae extends Icono {
  protected TC = 3.3; readonly trasCurva = true; private fuegos: [number, number, number][] = []; private bases: [number, number][] = [];
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 7.4; const a = new Azar(3131), r = this.R, ini = r.propio.indexOf(1), fin = r.propio.lastIndexOf(1);
    const planos = Array.from({ length: N - 1 }, (_, i) => ({ n: [0, 0, 1] as [number, number, number], d: Z0 + (i + 1) * LARGO }));
    this.tomar('illia', [...planos, { n: [0, 1, 0], d: 5.88 }], (c) => { const k = Math.max(0, Math.min(N - 1, Math.floor((c[2] - Z0) / LARGO))), dn = Math.abs(c[0] - eje(NORTE, c[2]).x), ds = Math.abs(c[0] - eje(SUR, c[2]).x); return (c[1] > 5.88 ? '' : 'p') + (dn < ds + 2 ? 'n' : 's') + k; });
    for (const q of this.tr) this.destino(q, a);
    // autos y un micro que se vienen con la calzada
    const mat = this.tr[0]?.m.material as THREE.Material | undefined; if (mat) for (const [i, L, k, l] of [[1, NORTE, 4.6, -4], [2, NORTE, 6.2, 3], [3, SUR, 2.4, 2], [0, SUR, 5.2, -3], [4, SUR, 6.8, 3]] as [number, [number, number][], number, number][]) { const z = Z0 + k * LARGO, e = eje(L, z), M = new Malla(); auto(M, 0, 0, 0, 0, i); const m = new THREE.Mesh(M.geometria(), mat); m.castShadow = T.sombras; m.visible = false; m.name = 'trozo_auto' + i; this.W.add(m); const c = new THREE.Vector3(e.x + l, ALTO - 0.05, z); m.position.copy(c); const [x, z2] = this.afuera(e.x + l + a.s() * 6, z + a.s() * 5, 3.4); this.tr.push({ k: 'auto' + i, m, c, B: { p: new THREE.Vector3(x, 2.5 + a.n(), z2), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(a.s() * 0.6, a.s() * 3, 0.5 + a.s())) }, t0: 1.1 + (N - k) * 0.2, dur: 1.3, alto: 2.2, giro: new THREE.Vector3(1, 0, 0.4).normalize(), vueltas: 0.5 }); }
    const o = new Obra();
    // la rampa: las losas caídas, con el asfalto partido en escalones chicos y la junta abierta en cada unión
    for (let i = ini; i < fin; i++) { const w = r.ancho[i] / 2, junta = (i - ini) % 7 === 6; for (let k = 0; k < 4; k++) this.cinta(o, i, i + 1, -w + (k * w) / 2, -w + ((k + 1) * w) / 2, 0.03 + ((i + k) % 3) * 0.012, junta ? 0x75706a : (((i >> 1) + k) % 4 ? 0x3b3b3d : 0x454547)); for (const u of [-w + 0.7, w - 0.9]) if (!junta) this.cinta(o, i, i + 1, u, u + 0.18, 0.062, 0xd9d5ca, { rug: 0.7 }); if ((i - ini) % 6 < 3) this.cinta(o, i, i + 1, -0.1, 0.1, 0.062, 0xd9d5ca, { rug: 0.7 });
      if (junta) for (let u = -w + 0.6; u < w; u += 1.7) { const p = this.P(i, u + a.s() * 0.4, 0.05); o.barra(p, [p[0] + a.s() * 0.5, p[1] + 0.05, p[2] + a.s() * 0.5], 0.05, 0x6a3a22, { met: 0.5 }); }
      // costados: panza de la losa a la vista hasta el piso, tapada de cascote
      if (i % 2 === 0) for (const s of [-1, 1]) { const y = r.y[i]; for (let q = 0; q < 2 + y * 0.5; q++) { const t = a.r(0.7, 1.9), p = this.P(i, s * (w + 0.9 + t * 0.7 + a.r(0, 1 + y * 0.35))); p[1] = Math.max(t * 0.25, a.r(0, y * 0.5)); o.geo(geoTrozo(t * 1.5, t, t * 1.3, 1500 + a.i(40), 2, 0.42), p[0], p[1], p[2], [0x9a948a, 0x7a756c, 0x5a5650, 0xa65a3c][a.i(4)], { ...HO, ry: a.n() * 3, rz: a.s() * 0.5 }); } } }
    this.cordon(o, Math.max(0, ini - 16), ini + 5, [0x9a948a, 0x7a756c, 0xa65a3c, 0x5a5650], a, 0.95, 2);
    this.ruina.add(o.malla(this.mats.base, T.sombras)); for (const [x, z] of [[2014, 1930], [2036, 1952], [2020, 1886]] as [number, number][]) this.fuegos.push([x, 1.6, z]);
    this.lluvia(2040, 1915, 42, 0x9a948a, 70); for (const L of [NORTE, SUR]) for (const z of [1948, 1920, 1892, 1866]) this.bases.push([eje(L, z).x, z]);
    const F = this.fx, az = this.az; // cargas en los pilares, de sur a norte
    this.bases.forEach(([x, z], i) => this.en((i % 4) * 0.2 + (i > 3 ? 0.1 : 0), () => { F.explosion(x, 3.4, z, 1.25, { semilla: 420 + i, escombros: 26, humo: 0.45, mudo: i % 2 === 1 }); F.escombrar(CASCOTE, az, 22, x, 4, z, 2, 2, 2, 0, 3, 0, 9, 0.8, 0x9a948a, 8); F.sacudir(x, 0, z, 0.8); }));
    for (let k = N - 1; k >= 0; k--) { const t = this.cae(k), z = Z0 + (k + 0.5) * LARGO; this.en(t + 0.85, () => { const x = eje(SUR, z).x; F.derrumbe(x, 0, z, 11, 13, 13, 4.5, 8); F.sonar('derrumbe', x, 3, z, 1.2); F.sacudir(x, 0, z, 1.1); F.escombrar(CHAPA, az, 8, x, 3, z, 8, 2, 5, 0, 5, 0, 8, 1, 0x7d8a90, 8); }); if (k % 2) this.en(t, () => { F.sonar('metal', eje(NORTE, z).x, 7, z, 1.3); F.explosion(eje(NORTE, z).x, 7, z, 0.9, { aire: true, semilla: 440 + k, humo: 0.4, escombros: 14, mudo: true, onda: false }); }); }
    this.golpazo(2050, 1902, 0.75, [[2028, 1948], [2030, 1926], [2024, 1904], [2032, 1884], [2046, 1900], [2060, 1920]]); this.parte(Math.max(0, ini - 14), fin, 6); for (const [x, z] of this.bases) this.peligros.push({ x, z, radio: 15, desde: 0, hasta: 2.6, tipo: 'letal', fuerza: 1 });
    this.pose(0);
  }
  /** segundo en que se desprende el tramo k: el derrumbe corre de sur a norte y el de la rampa es el último */
  private cae(k: number) { return 0.95 + (N - 1 - k) * 0.21; }
  private destino(q: Trozo, a: Azar) {
    const m = /^(p?)([ns])(\d)$/.exec(q.k); if (!m) return; const k = +m[3], e = eje(m[2] === 'n' ? NORTE : SUR, q.c.z), r = this.R; q.t0 = this.cae(k); q.dur = 0.95; q.alto = 0;
    if (m[1]) { /* pilar: se quiebra y se acuesta */ const [x, z] = this.afuera(q.c.x + a.s() * 3, q.c.z + a.s() * 4, 3.5); q.t0 = 0.25 + (N - 1 - k) * 0.12; q.B = { p: new THREE.Vector3(x, 1.3, z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(1.35 + a.s() * 0.2, 0, a.s())) }; return; }
    const ref = new THREE.Vector3(e.x, ALTO, q.c.z), de = giro(e.tx, 0, e.tz), pone = (p: THREE.Vector3, hacia: THREE.Quaternion) => { const g = hacia.clone().multiply(de.clone().invert()); q.B = { p: q.c.clone().sub(ref).applyQuaternion(g).add(p), q: g }; };
    const mio = (k + 0.5) * LARGO; let j = -1; if (m[2] === 'n') { let d = 0; for (let i = r.propio.lastIndexOf(1); i > 0 && r.propio[i]; i--) { d += Math.hypot(r.x[i] - r.x[i - 1], r.z[i] - r.z[i - 1]); if (d >= mio) { j = i; break; } } }
    if (j > 0) { const i = Math.min(r.n - 2, j), dy = (r.y[i + 1] - r.y[i - 1]) / Math.hypot(r.x[i + 1] - r.x[i - 1], r.z[i + 1] - r.z[i - 1]); q.t0 = this.TC - 0.95 - (k < 2 ? 0 : 0.15); pone(new THREE.Vector3(r.x[i], r.y[i] - 0.06, r.z[i]), giro(r.tx[i], dy, r.tz[i])); return; }
    const baja = new THREE.Vector3(e.x + a.s() * 2 - 3, 2.05 + a.r(0.1, 1), q.c.z + a.s() * 1.5); pone(baja, giro(e.tx + a.s() * 4, a.s() * 7, e.tz, a.s() * 0.16));
  }
  protected override caer(t: number) { for (const q of this.tr) if (q.B) this.moverTrozo(q, t); }
  protected override continuo(t: number, dt: number) { if (t < 1.4) for (const [x, z] of this.bases) if (this.az.n() < 0.5) this.fx.humareda(x, 3, z, 5, 5, 6, dt, 0.2, 2, 3); if (t > 0.9 && t < this.TC) { const z = mez(1960, 1862, lin(t, 0.9, this.TC)); this.fx.humareda(eje(NORTE, z).x, 4, z, 9, 8, 10, dt, 0.4, 2, 3, 0.5); } if (t > this.TC + 0.6) this.animarRestos(dt); }
  protected override animarRestos(dt: number) { for (const f of this.fuegos) this.fx.fuego(f[0], f[1], f[2], 1.8, 3, dt, 0.9); this.fx.humareda(2022, 14, 1920, 9, 20, 4, dt, 0.06, 12, 9, 0.7); }
}

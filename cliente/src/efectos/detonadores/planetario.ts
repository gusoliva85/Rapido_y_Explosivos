// SÚPER del Planetario: el anillo revienta, la cúpula se parte al medio y las dos mitades quedan abiertas como un huevo. La explanada salta y arma una rampa: se sube, se cruza por adentro a nueve metros y se baja saltando el lago.
import * as THREE from 'three';
import type { DefDetonador } from '../../nucleo/tipos';
import { Azar, lin, mez } from '../azar';
import { Obra } from '../modelado';
import type { Taller } from './base';
import { CASCOTE, CHAPA, VIDRIO } from '../fx';
import type { Trozo } from './icono';
import { CONC, HO, Rampa, type V3 } from './rampa';
import { Malla, type RGB } from '../../mundo/geo';
import { PLA } from '../../mundo/costanera/planetario';
import { bola, ENCENDIDO, METAL, PINTADO, VIDRIO as M_V } from '../../mundo/nueve/piezas';

const { x: X, z: Z, R: RC, RA, Y0, Y1, YD } = PLA, AZUL = 0x2a48ff, BIS = 12.2;

export class PlanetarioAbre extends Rampa {
  protected TC = 3.5; readonly trasCurva = true; private mitad: { q: Trozo; s: number; H: THREE.Vector3; d: THREE.Vector3 }[] = []; private eje = new THREE.Vector3(); private nor = new THREE.Vector3(); private fuegos: V3[] = [];
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 7.8; const a = new Azar(6161), r = this.R, ini = r.propio.indexOf(1), fin = r.propio.lastIndexOf(1), ic = this.idx(X, Z), tx = r.tx[ic], tz = r.tz[ic]; this.eje.set(tx, 0, tz); this.nor.set(-tz, 0, tx);
    const lado = (c: V3) => ((c[0] - X) * -tz + (c[2] - Z) * tx > 0 ? 1 : -1), W = r.ancho[ic] / 2 + 1.5, d0 = X * -tz + Z * tx;
    this.tomar('planetario', [{ n: [0, 1, 0], d: YD - 1.25 }, { n: [-tz, 0, tx], d: d0 }, { n: [-tz, 0, tx], d: d0 + W }, { n: [-tz, 0, tx], d: d0 - W }], (c) => {
      if (Math.hypot(c[0] - X, c[2] - Z) < RC + 1.1 && c[1] > YD - 1.25) return 'c' + lado(c); if (this.pisa(c[0], c[2], 1.4)) return 'f' + lado(c) + ((((Math.atan2(c[2] - Z, c[0] - X) / 6.2832) * 14 + 14) | 0) % 14); return 'r'; });
    for (const q of this.tr) {
      if (q.k[0] === 'c') { const s = q.k === 'c1' ? 1 : -1, H = new THREE.Vector3(X, BIS, Z).addScaledVector(this.nor, s * RC * 0.9); this.mitad.push({ q, s, H, d: q.c.clone().sub(H) }); this.adentro(q, s); }
      else if (q.k[0] === 'f') { const [x, z] = this.afuera(X + (q.c.x - X) * 1.25 + a.s() * 5, Z + (q.c.z - Z) * 1.25 + a.s() * 5, 3.6); q.t0 = a.r(1.7, 2.6); q.dur = a.r(0.9, 1.2); q.alto = a.r(2, 7); q.vueltas = a.s() * 0.6; q.giro.set(a.s(), a.s(), a.s()).normalize(); q.B = { p: new THREE.Vector3(x, a.r(0.6, 1.5), z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(a.s() * 0.9, a.s() * 3, a.s() * 0.9)) }; }
    }
    this.calleRota(ini, fin, a, { paso: 8, esp: 0.8, alto: 15, est: () => 'lajas' });
    const o = new Obra(), ag = this.idx(-822, 148), fa = this.idx(-752, 160); this.apoyos(o, ini + 6, ag, a, [...CONC, 0xa9adb5, 0xc6cad2]); this.apoyos(o, ag, fa, a, [...CONC, 0xa9adb5], -1.3); this.apoyos(o, fa, fin, a, CONC);
    // corte del anillo: pisos, tabiques y salas con la luz todavía prendida, a los dos lados del paso
    for (let i = ini; i < fin; i++) { const D = Math.hypot(r.x[i] - X, r.z[i] - Z); if (D > RA + 2) continue; for (const s of [-1, 1]) { const w = r.ancho[i] / 2 + 1.7, p = (y: number, j = i): V3 => { const q = this.P(j, s * w); q[1] = y; return q; }; const m = p(0); if (Math.hypot(m[0] - X, m[2] - Z) > RA - 0.6) continue; const luz = (i >> 1) % 3; this.cuadro(o, p(Y0 - 0.6), p(Y0 - 0.6, i + 1), p(Y0 + 0.8, i + 1), p(Y0 + 0.8), CONC[i % 2]); this.cuadro(o, p(Y0 + 0.8), p(Y0 + 0.8, i + 1), p(Y1 - 0.9, i + 1), p(Y1 - 0.9), luz === 0 ? 0x6b5a48 : luz === 1 ? 0xffb871 : 0x4a4f66, { rug: 0.8, em: luz === 1 ? 0.75 : 0.12 }); this.cuadro(o, p(Y1 - 0.9), p(Y1 - 0.9, i + 1), p(Y1 + 0.55, i + 1), p(Y1 + 0.55), CONC[(i + 1) % 2]); if (i % 4 === 0) { const q = this.P(i, s * (w - 0.1)); o.caja(0.35, Y1 - Y0 - 1.4, 0.35, q[0], (Y0 + Y1) / 2, q[2], 0x8f97a3, { met: 0.6, rug: 0.4 }); } if (a.n() < 0.7) { const q = p(a.n() < 0.5 ? Y1 - 0.7 : Y0 + 0.6), v = this.P(i, s * (w - a.r(0.5, 1.4))); o.barra(q, [v[0], q[1] - a.r(0.3, 1.4), v[2]], 0.06, 0x6a3a22, { met: 0.5 }); } if (a.n() < 0.35) { const q = this.P(i, s * (w - 0.7)); o.caja(0.6, 1, 0.55, q[0], r.y[i] + 0.5, q[2], 0x9c1d22, { rug: 0.9, ry: a.n() * 3, rz: a.s() * 0.6 }); } } }
    // filo de luz azul a los dos lados de la rampa: es lo que queda prendido
    for (let i = ini + 4; i < fin - 2; i++) if ((i >> 2) % 5 !== 4) for (const s of [-1, 1]) this.cinta(o, i, i + 1, s * (r.ancho[i] / 2 - 0.42) - 0.09, s * (r.ancho[i] / 2 - 0.42) + 0.09, 0.075, AZUL, { rug: 0.4, em: 1 });
    this.cordon(o, Math.max(0, ini - 14), ini + 6, CONC, a, 0.95, 2); this.ruina.add(o.malla(this.mats.base, T.sombras));
    // el proyector de estrellas, tirado en la explanada con las lentes prendidas
    { const M = new Malla(), [px, pz] = this.afuera(X + tx * -34 + this.nor.x * -16, Z + tz * -34 + this.nor.z * -16, 4), N: RGB = [0.04, 0.042, 0.05]; for (const [u, y] of [[-2.1, 1.9], [2.1, 2.6]]) { bola(M, [px + u, y, pz], 1.75, N, [0.3, 0.5, 0], 16); for (let i = 0; i < 26; i++) { const g = i * 2.4, e = Math.asin(((i + 0.5) / 26) * 1.8 - 0.9), q: V3 = [px + u + Math.cos(e) * Math.cos(g) * 1.72, y + Math.sin(e) * 1.72, pz + Math.cos(e) * Math.sin(g) * 1.72]; bola(M, q, 0.17, i % 3 ? [0.75, 0.85, 1] : [1, 0.8, 0.5], ENCENDIDO, 6); } } M.tubo([px - 1.6, 1.95, pz], [px + 1.6, 2.5, pz], 0.75, 0.75, 14, [0.4, 0.42, 0.46], METAL); for (const e of [0, 2.1, 4.2]) M.viga([px, 2.2, pz], [px + Math.cos(e) * 3, 0.1, pz + Math.sin(e) * 3], 0.16, 0.16, [0.4, 0.42, 0.46], METAL); this.fija(M); }
    for (const [u, v] of [[-14, 16], [18, -17], [-20, -13]] as [number, number][]) { const [x, z] = this.afuera(X + tx * u + this.nor.x * v, Z + tz * u + this.nor.z * v, 3); this.fuegos.push([x, 1.4, z]); }
    this.lluvia(X, Z, 40, 0x8f949c, 60);
    const F = this.fx, az = this.az; for (let i = 0; i < 9; i++) this.en(0.05 + i * 0.13, () => { const g = i * 2.1, x = X + Math.cos(g) * RA, z = Z + Math.sin(g) * RA; F.explosion(x, Y0 + 2, z, 0.95, { aire: true, semilla: 610 + i, humo: 0.3, escombros: 16, mudo: i % 2 === 1, onda: false }); F.escombrar(VIDRIO, az, 26, x, Y0 + 2, z, 2, 1, 2, Math.cos(g) * 9, 4, Math.sin(g) * 9, 5, 0.6, 0xbfd8e2, 8); F.rafaga(x, Y0 + 2, z, 60, 22, 0.9, 1.2, 2.2, 9); F.sacudir(x, 5, z, 0.5); if (i % 3 === 0) F.sonar('vidrio', x, 8, z, 1.3); });
    // la grieta corre por el medio de la cúpula, de punta a punta
    for (let i = 0; i < 12; i++) this.en(1.15 + i * 0.05, () => { const e = -1.35 + (i / 11) * 2.7, l = Math.sin(e) * RC, y = YD + Math.cos(e) * RC; F.explosion(X + tx * l, y, Z + tz * l, 0.7, { aire: true, semilla: 630 + i, humo: 0.25, escombros: 8, mudo: i % 4 !== 0, onda: false }); F.rafaga(X + tx * l, y, Z + tz * l, 90, 30, 0.8, 2.5, 3.5, 10); });
    this.en(1.75, () => { F.explosion(X, 16, Z, 2.2, { aire: true, semilla: 645, escombros: 60, humo: 0.5 }); F.escombrar(CHAPA, az, 60, X, 16, Z, 8, 5, 8, 0, 12, 0, 16, 1.2, 0x4a4d66, 10); F.escombrar(VIDRIO, az, 90, X, 18, Z, 8, 6, 8, 0, 10, 0, 18, 0.5, 0xc8d4ff, 9); F.rafaga(X, 15, Z, 320, 44, 1.5, 4, 5, 12, 0.06); F.onda(X, 12, Z, 60, 1); F.sonar('metal', X, 14, Z, 1.8); F.sonar('derrumbe', X, 10, Z, 1.4); F.sacudir(X, 0, Z, 1.8); });
    const L: [number, number][] = [ini + 8, ini + 18, ini + 28, ic, ic + 14, ic + 30].map((i) => [r.x[Math.min(fin, i)], r.z[Math.min(fin, i)]]); const g = this.idx(-912, 232); this.golpazo(r.x[g], r.z[g], Math.atan2(tx, tz), L); this.parte(Math.max(0, ini - 6), fin, 7); this.peligros.push({ x: X, z: Z, radio: 34, desde: 1.2, hasta: this.TC, tipo: 'letal', fuerza: 1 });
    this.en(this.TC + 0.15, () => { for (const u of [-806, -780]) { F.agua(u, -1.1, 152, 9, 12, 22, 5); F.ondaAgua(u, -1.1, 152, 18); } F.sonar('agua', -795, 0, 150, 1.5); });
    this.sellar();
  }
  /** la sala de adentro: bóveda azul noche con el cielo del sur pintado de luces y el filo del corte encendido */
  private adentro(q: Trozo, s: number) {
    const M = new Malla(), R = RC - 0.55, H = RC * 1.08 - 0.5, g0 = Math.atan2(this.nor.z * s, this.nor.x * s) - Math.PI / 2, P = (g: number, e: number, k = 1): V3 => [X + Math.cos(g) * Math.cos(e) * R * k - q.c.x, YD + Math.sin(e) * H * k - q.c.y, Z + Math.sin(g) * Math.cos(e) * R * k - q.c.z], n = 16, m = 7, a = new Azar(77 + s);
    const mira = (A: V3, B: V3, C: V3, D: V3, c: RGB, mt: [number, number, number]) => { const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2], cx = X - q.c.x, cy = YD - q.c.y, cz = Z - q.c.z, nn = (uy * vz - uz * vy) * (cx - A[0]) + (uz * vx - ux * vz) * (cy - A[1]) + (ux * vy - uy * vx) * (cz - A[2]); if (nn > 0) M.quad(A, B, C, D, c, mt); else M.quad(D, C, B, A, c, mt); };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a0 = g0 + (i / n) * Math.PI, a1 = g0 + ((i + 1) / n) * Math.PI, e0 = (j / m) * 1.5708, e1 = ((j + 1) / m) * 1.5708; mira(P(a0, e0), P(a1, e0), P(a1, e1), P(a0, e1), j === 0 ? [0.12, 0.05, 0.2] : [0.018, 0.024, 0.09 + 0.03 * (i % 2)], j === 0 ? [0.8, 0, 0.12] : [0.85, 0, 0.08]); }
    for (let i = 0; i < 130; i++) { const g = g0 + a.r(0.04, 3.1), e = Math.asin(a.r(0.05, 0.98)), t = a.r(0.05, 0.17) * (i % 11 ? 1 : 1.9) / R; mira(P(g - t / Math.cos(e), e, 0.985), P(g, e - t, 0.985), P(g + t / Math.cos(e), e, 0.985), P(g, e + t, 0.985), i % 5 ? [0.9, 0.95, 1] : [1, 0.78, 0.5], ENCENDIDO as [number, number, number]); }
    for (let k = 0; k < 5; k++) { let g = g0 + a.r(0.4, 2.7), e = a.r(0.35, 1); for (let j = 0; j < 4; j++) { const g2 = g + a.s() * 0.3, e2 = Math.min(1.3, Math.max(0.2, e + a.s() * 0.25)); M.viga(P(g, e, 0.98), P(g2, e2, 0.98), 0.06, 0.06, [0.35, 0.5, 1], ENCENDIDO); g = g2; e = e2; } }
    for (const g of [g0, g0 + Math.PI]) for (let j = 0; j < 14; j++) { const e0 = (j / 14) * 1.5708, e1 = ((j + 1) / 14) * 1.5708; M.viga(P(g, e0, 1.03), P(g, e1, 1.03), 0.34, 0.34, [0.45, 0.5, 1], [0.3, 0, 0.8]); if (j % 2) M.viga(P(g, e0, 1.02), P(g + (g === g0 ? -1 : 1) * a.r(0.03, 0.12), e0 + a.s() * 0.08, 1.04), 0.1, 0.1, [0.4, 0.4, 0.45], METAL); }
    void PINTADO; void M_V; const c = new THREE.Mesh(M.geometria(), q.m.material); c.name = 'boveda'; q.m.add(c);
  }
  protected override caer(t: number) {
    super.caer(t); const k = lin(t, 1.7, this.TC), an = 1.02 * (k < 1 ? 1 - (1 - k) ** 2.4 : 1) + (t > this.TC ? 0.05 * Math.sin((t - this.TC) * 9) * Math.exp(-(t - this.TC) * 2.4) : 0), v = new THREE.Vector3(), ti = t < 1.7 ? 0.12 * Math.sin(t * 57) * lin(t, 0, 1.2) : 0; for (const h of this.mitad) { h.q.m.quaternion.setFromAxisAngle(this.eje, h.s * an); v.copy(h.d).applyQuaternion(h.q.m.quaternion).add(h.H); h.q.m.position.set(v.x + this.nor.x * ti, v.y, v.z + this.nor.z * ti); }
  }
  protected override continuo(t: number, dt: number) { if (t < 2 && this.az.n() < dt * 30) { const g = this.az.r(0, 6.28); this.fx.rafaga(X + Math.cos(g) * RA, Y0 + 2, Z + Math.sin(g) * RA, 24, 14, 0.7, 1.5, 2.5, 9); } if (t > 1.6 && t < this.TC) this.fx.humareda(X, mez(14, 4, lin(t, 1.7, this.TC)), Z, 13, 9, 12, dt, 0.3, 3, 3, 0.5); if (t > this.TC + 0.6) this.animarRestos(dt); }
  protected override animarRestos(dt: number) { for (const f of this.fuegos) this.fx.fuego(f[0], f[1], f[2], 1.6, 2.8, dt, 0.8); this.fx.humareda(X - this.nor.x * 20, 9, Z - this.nor.z * 20, 6, 16, 3, dt, 0.07, 10, 8, 0.6); }
}
void HO;

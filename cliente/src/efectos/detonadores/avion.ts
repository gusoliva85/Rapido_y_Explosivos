// SÚPER de Aeroparque: un jumbo sin motores pasa rozando la terminal, clava la trompa en la plataforma y se parte en tres. El medio queda cruzado en el camino, abierto de los dos lados: se pasa por adentro, entre los asientos.
import * as THREE from 'three';
import type { DefDetonador } from '../../nucleo/tipos';
import { Azar, lin, mez } from '../azar';
import { Obra } from '../modelado';
import type { Taller } from './base';
import { CASCOTE, CHAPA, VIDRIO } from '../fx';
import type { Trozo } from './icono';
import { CONC, HO, Rampa, type V3 } from './rampa';
import { Malla, type RGB } from '../../mundo/geo';
import { avion, LIBREAS, type Marco3 } from '../../mundo/costanera/avion';
import { cara } from '../../mundo/costanera/cosas';
import { ENCENDIDO, MATE, METAL, PINTADO, VIDRIO as M_V } from '../../mundo/nueve/piezas';

/** cuánto más grande que uno de cabotaje: a lo ancho y a lo largo */
const EA = 3.05, EL = 2.5, RF = 1.97 * EA, PIS = 3.05, MED = 1;
/** centro del pedazo del medio y rumbo del camino por adentro */
const MX = -1128, MZ = -1050, RU = 0, D: [number, number] = [Math.sin(RU), Math.cos(RU)];
const LOC: Marco3 = (u, h, f) => [u * EA, (h - 3.5) * EA, f * EL];
const CORTES: [string, number, number][] = [['trompa', 11, 99], ['medio', -9, 11], ['cola', -99, -9]];

export class AvionCae extends Rampa {
  protected TC = 3.7; readonly trasCurva = true; private p: { q: Trozo; f: number; B: V3; r: V3; t: number; dur: number; alto: number }[] = []; private motor: Trozo[] = []; private lata = new Malla(); private latas: THREE.Mesh[] = []; private fuegos: V3[] = []; private E = new THREE.Euler(0, 0, 0, 'YXZ'); private Q = new THREE.Quaternion(); private V = new THREE.Vector3();
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 8.6; const a = new Azar(9191), r = this.R, F = this.fx, az = this.az, TC = this.TC, seg = T.densidad < 0.5 ? 16 : 28, li = LIBREAS[2];
    const fin: Record<string, [V3, V3, number, number]> = { trompa: [[MX + D[0] * 62 + D[1] * 34, RF * 0.62, MZ + D[1] * 62 - D[0] * 34], [0.06, RU + 0.75, 0.5], 1.5, 4], medio: [[MX, PIS + 0.06, MZ], [0, RU, 0], 0.95, 1.2], cola: [[MX - D[0] * 52 - D[1] * 30, RF * 0.74, MZ - D[1] * 52 + D[0] * 30], [-0.05, RU - 0.62, -0.42], 1.35, 6] };
    for (const [k, d, h] of CORTES) { const M = new Malla(), op: Parameters<typeof avion>[5] = { tren: false, alas: k === 'medio', cola: k === 'cola' }; if (d > -99) op.desde = d; if (h < 99) op.hasta = h; avion(M, null, LOC, li, seg, op); this.interior(M, Math.max(d, -15), Math.min(h, 15), k === 'medio', a); const f = ((Math.max(d, -18) + Math.min(h, 18)) / 2) * EL, q = this.pieza('avion_' + k, M, [0, -200, 0]), e = fin[k]; if (this.lata.n) { const c = new THREE.Mesh(this.lata.geometria(), this.matMundo); c.name = 'lata'; q.m.add(c); this.latas.push(c); } this.p.push({ q, f: k === 'medio' ? 0 : f, B: e[0], r: e[1], t: TC + (k === 'trompa' ? 0 : k === 'medio' ? 0.1 : 0.16), dur: e[2], alto: e[3] }); }
    // el medio tiene su centro corrido: lo que importa es dónde queda el corte
    const m = this.p[1]; m.f = MED * EL; m.B = [MX, PIS + 0.06, MZ];
    // surco que abrió la trompa y tierra a los costados del camino
    const o = new Obra(), i0 = this.idx(-1128, -1118), i1 = this.idx(-1123, -968); this.cordon(o, i0, this.idx(MX - D[0] * 27, MZ - D[1] * 27), [...CONC, 0x4a3a2a, 0x57452f], a, 0.9, 1); this.cordon(o, this.idx(MX + D[0] * 27, MZ + D[1] * 27), i1, [...CONC, 0x4a3a2a, 0x57452f], a, 0.9, 1);
    // plataforma levantada en paños: hormigón claro y juntas negras, sin raya que marque el camino
    const piso = new Obra(); // aparte y sin hacer sombra: son chapas de dos caras, y su propia sombra las llenaba de rayas
    for (let i = this.idx(-1129, -1150); i < this.idx(-1121, -950); i++) { const w = r.ancho[i] / 2, w1 = r.ancho[i + 1] / 2; for (let k = 0; k < 4; k++) this.cuadro(piso, this.P(i, -w + (k * w) / 2, 0.045), this.P(i, -w + ((k + 1) * w) / 2 - 0.06, 0.045), this.P(i + 1, -w1 + ((k + 1) * w1) / 2 - 0.06, 0.045), this.P(i + 1, -w1 + (k * w1) / 2, 0.045), [0xa8a59d, 0xb6b2a9, 0x9c9992][(((i / 3) | 0) + k * 2) % 3]); if (i % 3 === 0) this.cinta(piso, i, i + 1, -w, w, 0.03, 0x2b2a28); }
    for (let i = i0; i < i1; i += 1) { const w = r.ancho[i] / 2; if (a.n() < 0.5) { const u = a.s() * w * 0.9; this.cinta(piso, i, i + 2, u - 0.12, u + 0.12, 0.066, 0x1c1b1a); } }
    { const m = piso.malla(this.mats.base, false); m.userData.sinSombra = true; this.ruina.add(m); }
    for (let i = 0; i < 40; i++) { const u = a.r(-60, 90), v = a.s() * 46, [x, z] = this.afuera(MX + D[0] * u + D[1] * v, MZ + D[1] * u - D[0] * v, 1.8), s = a.r(0.5, 1.8), c = [0xd9dcdf, 0x1f8a4a, 0x9aa0a5, 0xe5d92a][a.i(4)]; if (i % 3) o.caja(s * 1.6, 0.08, s, x, 0.15 + s * 0.3, z, c, { rx: a.s() * 0.8, ry: a.n() * 3, rz: a.s() * 0.8, met: 0.4, rug: 0.4 }); else if (i % 2) { o.caja(0.55, 0.12, 0.55, x, 0.42, z, 0x24407a, { ry: a.n() * 3, rug: 0.95 }); o.caja(0.55, 0.8, 0.12, x, 0.8, z, 0x24407a, { ry: a.n() * 3, rug: 0.95 }); } else o.caja(0.7, 0.5, 0.35, x, 0.26, z, [0x7a1f1c, 0x24324f, 0x2f5a35, 0x222222][a.i(4)], { ry: a.n() * 3 }); }
    this.ruina.add(o.malla(this.mats.base, T.sombras));
    // las dos turbinas salen rodando
    for (const s of [-1, 1]) { const M = new Malla(), R = 1.12 * EA * 0.8; M.tubo([0, 0, 3.6], [0, 0, 2.6], R * 0.9, R, 18, [0.6, 0.61, 0.63], METAL); M.tubo([0, 0, 2.6], [0, 0, -2.4], R, R * 0.86, 18, li.a, PINTADO); M.tubo([0, 0, -2.4], [0, 0, -4], R * 0.62, R * 0.36, 14, [0.2, 0.19, 0.18], METAL, true); M.tubo([0, 0, 2.7], [0, 0, 3.3], R * 0.88, R * 0.88, 18, [0.05, 0.05, 0.055], METAL, true); for (let i = 0; i < 14; i++) { const g = i * 0.4488; M.viga([0, 0, 3.4], [Math.cos(g) * R * 0.85, Math.sin(g) * R * 0.85, 3.4], 0.2, 0.06, [0.42, 0.43, 0.45], METAL); } const [x, z] = this.afuera(MX + D[0] * (s > 0 ? 40 : 6) + D[1] * s * 30, MZ + D[1] * (s > 0 ? 40 : 6) - D[0] * s * 30, 6), q = this.pieza('turbina' + s, M, [MX + D[1] * s * 14, 3, MZ - D[0] * s * 14], { p: new THREE.Vector3(x, R * 0.86, z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, RU + s * 1.1, 0.4)) }); q.t0 = TC + 0.05; q.dur = 1.9; q.alto = 6; q.giro.set(1, 0.2, 0).normalize(); q.vueltas = 2; this.motor.push(q); this.fuegos.push([x, 2.4, z]); }
    this.fuegos.push([fin.cola[0][0] + D[0] * 14, 4, fin.cola[0][2] + D[1] * 14], [fin.trompa[0][0] - D[0] * 14, 4, fin.trompa[0][2] - D[1] * 14]); this.lluvia(MX, MZ, 52, 0xb9bdc1, 50);
    // viene prendido fuego desde el río
    this.en(0, () => { F.sonar('avion', MX - D[0] * 160, 60, MZ - D[1] * 160, 1.6); F.sonar('sirena', -1080, 10, -1180, 0.8); }); for (let i = 0; i < 5; i++) this.en(0.35 + i * 0.6, () => { const p = this.punto(this.t, 2, (i % 2 ? 1 : -1) * 17); F.explosion(p.x, p.y, p.z, 1.3, { aire: true, semilla: 810 + i, humo: 0.4, escombros: 12, mudo: i % 2 === 0, onda: false }); });
    this.en(TC - 0.12, () => { const p = this.punto(this.t, 40, 0); F.explosion(p.x, 3, p.z, 2, { semilla: 820, escombros: 50, humo: 0.5 }); F.sonar('metal', p.x, 2, p.z, 2); });
    this.golpazo(MX - D[0] * 6, MZ - D[1] * 6, RU, [[-40, 0], [-24, 12], [-8, -14], [10, 15], [30, -12], [52, 10]].map(([u, v]) => [MX + D[0] * u + D[1] * v, MZ + D[1] * u - D[0] * v]) as [number, number][]);
    for (let i = 0; i < 9; i++) this.en(TC + 0.1 + i * 0.13, () => { const u = -30 + i * 14, x = MX + D[0] * u, z = MZ + D[1] * u; F.escombrar(CHAPA, az, 26, x, 3, z, 6, 2, 6, D[0] * 16, 8, D[1] * 16, 11, 1.4, i % 2 ? 0xd3d7da : 0x1f8a4a, 10); F.escombrar(CASCOTE, az, 18, x, 1, z, 5, 1, 5, D[0] * 8, 8, D[1] * 8, 9, 0.8, 0x5a4a38, 9); F.derrumbe(x, 0, z, 9, 9, 10, 3.4, 8); F.rafaga(x, 1, z, 70, 26, 1.1); if (i % 3 === 0) { F.explosion(x + D[1] * 14, 3, z - D[0] * 14, 1.7, { semilla: 830 + i, humo: 0.5, escombros: 20, mudo: true }); F.sonar('metal', x, 2, z, 1.8); F.sacudir(x, 0, z, 1.4); } if (i === 4) F.escombrar(VIDRIO, az, 80, x, 5, z, 12, 3, 12, 0, 6, 0, 14, 0.5, 0xbfd8e2, 9); });
    this.parte(i0, i1, 7); this.sellar();
  }
  /** la cabina de pasajeros: forro, costillas, ventanillas, portaequipajes, butacas arrancadas y los bordes de chapa desgarrada */
  private interior(M: Malla, d: number, h: number, piso: boolean, a: Azar) {
    const Ri = RF - 0.35, n = 20, L = (g: number, f: number, k = 1): V3 => [Math.cos(g) * Ri * k, Math.sin(g) * Ri * k, f], z0 = d * EL, z1 = h * EL, FOR: RGB = [0.56, 0.55, 0.52], AISL: RGB = [0.5, 0.4, 0.13], g0 = -Math.asin(PIS / Ri); d; const pasos = Math.round((z1 - z0) / 2.6);
    const ad = (A: V3, B: V3, C: V3, E: V3, c: RGB, m: [number, number, number] | typeof MATE) => { const w: V3 = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2, (A[2] + C[2]) / 2]; cara(M, A, B, C, E, [w[0] * 2, w[1] * 2, w[2]], c, m as typeof MATE); };
    for (let j = 0; j < pasos; j++) { const f0 = mez(z0, z1, j / pasos), f1 = mez(z0, z1, (j + 1) / pasos); for (let i = 0; i < n; i++) { const a0 = g0 + (i / n) * (Math.PI - 2 * g0), a1 = g0 + ((i + 1) / n) * (Math.PI - 2 * g0), roto = (j < 2 || j > pasos - 3 || a.n() < 0.08); ad(L(a0, f0), L(a1, f0), L(a1, f1), L(a0, f1), roto ? AISL : i < 2 || i > n - 3 ? [0.2, 0.24, 0.33] : FOR, MATE); }
      for (let i = 0; i < n; i++) { const a0 = g0 + (i / n) * (Math.PI - 2 * g0), a1 = g0 + ((i + 1) / n) * (Math.PI - 2 * g0); M.viga(L(a0, f0, 0.985), L(a1, f0, 0.985), 0.16, 0.16, j % 3 ? [0.62, 0.63, 0.64] : [0.2, 0.42, 0.3], METAL); }
      for (const s of [0, 1]) { const g = s ? Math.PI - 0.16 : 0.16, q = (da: number, f: number) => L(g + (s ? -da : da), f, 0.975), fm = (f0 + f1) / 2; if (a.n() < 0.86) ad(q(0, fm - 0.42), q(0, fm + 0.42), q(0.2, fm + 0.42), q(0.2, fm - 0.42), a.n() < 0.7 ? [0.95, 0.72, 0.42] : [0.03, 0.03, 0.04], a.n() < 0.7 ? [0.3, 0, 0.55] : M_V); const p = (r: number, g2: number, f: number): V3 => [Math.cos(s ? Math.PI - g2 : g2) * r, Math.sin(g2) * r, f]; if (a.n() < 0.8 && piso) { const A = p(Ri, 0.62, f0), B = p(Ri * 0.8, 0.62, f0), C = p(Ri * 0.8, 0.95, f0), E = p(Ri, 1, f0), z = (v: V3): V3 => [v[0], v[1], f1 - 0.1]; for (const [u, v] of [[A, B], [B, C], [C, E]]) cara(M, u, v, z(v), z(u), [p(Ri * 0.92, 0.78, (f0 + f1) / 2)[0], p(Ri * 0.92, 0.78, 0)[1], (f0 + f1) / 2], [0.66, 0.66, 0.63], PINTADO); } } }
    // tira de luz del techo, mangueras y mascarillas colgando
    for (const s of [-1, 1]) for (let f = z0 + 2; f < z1 - 2; f += 3.4) if (a.n() < 0.8) { const x = s * 1.5, y = Math.sqrt(Ri * Ri - x * x) - 0.12; M.quad([x - 0.16, y, f], [x + 0.16, y, f], [x + 0.16, y, f + 2.5], [x - 0.16, y, f + 2.5], [0.85, 0.93, 1], ENCENDIDO); M.quad([x - 0.16, y, f + 2.5], [x + 0.16, y, f + 2.5], [x + 0.16, y, f], [x - 0.16, y, f], [0.85, 0.93, 1], ENCENDIDO); }
    for (let i = 0; i < 24; i++) { const f = a.r(z0 + 1, z1 - 1), g = a.r(0.75, 2.4), A = L(g, f, 0.97), l = a.r(0.6, 1.6); M.viga(A, [A[0] + a.s() * 0.3, A[1] - l, A[2] + a.s() * 0.3], 0.05, 0.05, i % 3 ? [0.8, 0.78, 0.7] : [0.6, 0.08, 0.04], MATE); if (i % 3) M.caja(A[0], A[1] - l - 0.2, A[2], 0.2, 0.24, 0.2, 0, [0.9, 0.62, 0.05], PINTADO); }
    if (piso) { const y = -PIS, w = Math.sqrt(Ri * Ri - PIS * PIS); for (let f = z0; f < z1 - 0.1; f += 2) { const j = Math.round((f - z0) / 2); M.quad([-w, y, f + 2], [w, y, f + 2], [w, y, f], [-w, y, f], j % 2 ? [0.075, 0.085, 0.12] : [0.09, 0.1, 0.14], MATE); for (const s of [-1, 1]) { const x = s * (w - 0.55); if (j % 2) M.quad([x - 0.14, y + 0.03, f + 1.6], [x + 0.14, y + 0.03, f + 1.6], [x + 0.14, y + 0.03, f + 0.2], [x - 0.14, y + 0.03, f + 0.2], [0.2, 1, 0.45], [0.3, 0, 0.9]); } M.quad([-0.08, y + 0.03, f + 1.3], [0.08, y + 0.03, f + 1.3], [0.08, y + 0.03, f], [-0.08, y + 0.03, f], [0.8, 0.8, 0.76], MATE); }
      // butacas contra las paredes: lo que quedó atornillado
      for (let f = z0 + 1.6; f < z1 - 1; f += 1.9) for (const s of [-1, 1]) if (a.n() < 0.72) { const x = s * (w + 0.12), c: RGB = a.n() < 0.2 ? [0.6, 0.06, 0.04] : [0.05, 0.22, 0.42]; M.caja(x, y + 0.35, f, 0.62, 0.16, 0.6, 0, c, MATE); M.caja(x, y + 0.45, f - 0.32, 0.62, 0.95, 0.15, 0, c, MATE); M.caja(x, y + 1.25, f - 0.32, 0.42, 0.24, 0.17, 0, [0.75, 0.74, 0.7], MATE); } }
    // bordes rotos: lenguas de chapa para afuera y largueros pelados
    this.lata = new Malla(); const M0 = M; M = this.lata; for (const [f, s, hay] of [[z0, -1, d > -15], [z1, 1, h < 15]] as [number, number, boolean][]) if (hay) for (let i = 0; i < 34; i++) { const g = ((i + a.r(-0.3, 0.3)) / 34) * 6.2832, g2 = ((i + a.r(0.6, 1.9)) / 34) * 6.2832, l = 0.25 + 2.6 * a.n() ** 2.4, ab = a.r(0.93, 1.09), C = (q: number, k: number, z: number): V3 => [Math.cos(q) * RF * k, Math.sin(q) * RF * k, z], c: RGB = Math.sin(g) < -0.62 ? li0.p : [0.6, 0.61, 0.62], A = C(g, 1, f), B = C(g2, 1, f), P = C((g + g2) / 2 + a.s() * 0.05, ab, f + s * l); M.quad(A, B, P, P, c, METAL); M.quad(P, P, B, A, [0.45, 0.36, 0.14], METAL); if (i % 2) M.viga(C(g, 0.97, f), C(g + a.s() * 0.04, a.r(0.86, 0.99), f + s * a.r(0.8, 3)), 0.12, 0.12, [0.5, 0.42, 0.18], METAL); } M = M0;
  }
  /** centro del avión entero en vuelo: baja en picada cada vez más, y toca con la trompa justo en TC */
  private rumbo(t: number) { const k = lin(t, 0, this.TC), cab = mez(0.07, 0.52, k ** 2.2), s = -330 * (1 - k) - 44, y = 8 + Math.sin(0.52) * 44 + 74 * (1 - k ** 1.7); return { x: MX + D[0] * (s + 32), y, z: MZ + D[1] * (s + 32), cab, rol: 0.16 * Math.sin(t * 2.1) * (1 - k) + 0.1 * k }; }
  private punto(t: number, f: number, u: number) { const r = this.rumbo(t); this.Q.setFromEuler(this.E.set(r.cab, RU, r.rol)); return this.V.set(u, 0, f).applyQuaternion(this.Q).add(new THREE.Vector3(r.x, r.y, r.z)).clone(); }
  protected override caer(t: number) {
    super.caer(t); for (const m of this.motor) m.m.visible = t > this.TC; for (const l of this.latas) l.visible = t > this.TC; const v = this.rumbo(Math.min(t, this.TC));
    for (const p of this.p) { const m = p.q.m; m.visible = true; this.Q.setFromEuler(this.E.set(v.cab, RU, v.rol)); m.position.set(v.x, v.y, v.z); m.quaternion.copy(this.Q); if (t <= p.t) continue; const k = lin(t, p.t, p.t + p.dur), f = 1 - (1 - k) ** 1.8, ce = p.f, B = new THREE.Quaternion().setFromEuler(this.E.set(...p.r)), P0 = this.V.set(0, 0, ce).applyQuaternion(this.Q).add(m.position).clone(); m.quaternion.slerp(B, f); const x = mez(P0.x, p.B[0], f), z = mez(P0.z, p.B[2], f), y = mez(P0.y, p.B[1], k < 0.7 ? (k / 0.7) ** 2 : 1) + p.alto * 4 * k * (1 - k) * (k < 0.7 ? 1 : 0.3); this.V.set(0, 0, -ce).applyQuaternion(m.quaternion); m.position.set(x + this.V.x, y + this.V.y, z + this.V.z); }
  }
  protected override continuo(t: number, dt: number) {
    const F = this.fx; if (t < this.TC) for (const u of [-17, 17]) { const p = this.punto(t, 2, u); F.fuego(p.x, p.y, p.z, 2.4, 5, dt * 1.6, 1); F.humareda(p.x, p.y, p.z, 2, 11, 26, dt, 0.05, 1, 3.4, 0.75); }
    else if (t < this.TC + 1.4) for (const p of this.p) { const q = p.q.m; this.V.set(0, 0, p.f).applyQuaternion(q.quaternion).add(q.position); F.humareda(this.V.x, 1.5, this.V.z, 9, 11, 12, dt, 0.28, 3, 4, 0.6); F.rafaga(this.V.x, 0.6, this.V.z, 10, 18, 0.8); }
    if (t > this.TC + 1) this.animarRestos(dt);
  }
  protected override animarRestos(dt: number) { for (const f of this.fuegos) this.fx.fuego(f[0], f[1], f[2], 2.2, 3.8, dt, 1); const q = this.fuegos[2]; this.fx.humareda(q[0], 9, q[2], 6, 20, 4, dt, 0.05, 12, 10, 0.7); }
}
const li0 = LIBREAS[2]; void HO;

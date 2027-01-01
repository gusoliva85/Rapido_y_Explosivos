// Las tres SÚPER de Tigre. Las tres empiezan con un motivo que se ve venir: el tren que entra a la terminal sin frenar, el carrito de la montaña rusa que se sale de la vía y la lancha almacén que entra a fondo por la dársena.
// Todo es función del tiempo: en línea se ve igual en todas las máquinas, y al reiniciar vuelve a su lugar.
import * as THREE from 'three';
import type { DefDetonador } from '../../nucleo/tipos';
import { Azar, lin, mez } from '../azar';
import { Obra } from '../modelado';
import type { Taller } from './base';
import { CASCOTE, CHAPA, LADRILLO, LISTON, VIDRIO } from '../fx';
import type { Trozo } from './icono';
import { HO, Rampa, type V3 } from './rampa';
import { Piezas, Sigue } from './sigue';
import { Malla } from '../../mundo/geo';
import { Chapa, coche, LARGO, LARGO_P, materialCoche, MEDIO } from '../../mundo/costanera/coche_mitre';
import { almacen, colectiva, marcoEn } from '../../mundo/tigre/partes';
import { FRENTE, LT, marcoVias } from '../../mundo/tigre/estacion';
import { barquilla, NORIA, patas, rueda } from '../../mundo/tigre/parque';
import { atado, cajonFruta, canastos, maceta, silla } from '../../mundo/tigre/frutos';
import { NIVEL_DELTA } from '../../mundo/terreno';

const UP = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), suave = (k: number) => k * k * (3 - 2 * k);

/** lo que comparten las tres */
abstract class Tigre extends Rampa {
  protected readonly bajo: boolean;
  constructor(def: DefDetonador, T: Taller) { super(def, T); this.bajo = !T.sombras; }
  protected malla(g: THREE.BufferGeometry, mat: THREE.Material, n: string) { g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.name = n; m.castShadow = this.T.sombras; m.receiveShadow = true; return m; }
  protected mundoM(f: (M: Malla) => void, n: string) { const M = new Malla(); f(M); return this.malla(M.geometria(), this.matMundo, n); }
  /** pedazo que maneja la propia SÚPER; al final se junta con los demás */
  protected propio(k: string, m: THREE.Mesh): Trozo { m.visible = false; this.W.add(m); const q: Trozo = { k, m, c: m.position.clone(), t0: 0, dur: 1, alto: 0, giro: new THREE.Vector3(1, 0, 0), vueltas: 0 }; this.tr.push(q); return q; }
  protected chispas(p: V3, n: number, v = 26) { this.fx.rafaga(p[0], p[1], p[2], n, v, 1.3, 15, 8, 2.6, 0.045); }
  /** montón de escombro a los costados de un tramo, sin pisar la calzada */
  protected monton(x: number, z: number, n: number, cols: number[], tipo: 'ladrillo' | 'madera' | 'chapa' = 'ladrillo') { const P = new Piezas(this.T), a = this.az; for (let i = 0; i < n; i++) { const e = a.r(0.9, 1.8), [X, Z] = this.afuera(x + a.s() * 7, z + a.s() * 7, 2.2 * e), c = cols[a.i(cols.length)], m = tipo === 'ladrillo' ? P.piedra(2.2 * e, 1.3 * e, 1.8 * e, c, 2) : tipo === 'madera' ? P.viga(3.4 * e, 0.3, c) : P.chapa(2.6 * e, 2 * e, c); m.position.set(X, 0.45 * e, Z); m.rotation.set(a.s() * 0.4, a.r(0, 6), a.s() * 0.5); this.ruina.add(m); } }
}

// ------------------------------------------------------------------ el tren
const V0 = 50, TORRE_T = LT - 3.1, TORRE_Q = 1.2, CAE_H = [8.5, 15.6];
interface Coche { q: Trozo; d: number; t0: number; t1: number; fin: [number, number, number]; giro: number; rol: number; cab: number; alto: number }
/** El tren entra a la terminal a fondo: se lleva la pared, cruza el hall, voltea la torre del reloj sobre la avenida y los coches de atrás se descarrilan uno encima del otro. */
export class TrenTigre extends Tigre {
  protected TC = 3.3; private coches: Coche[] = []; private at: (u: number, l: number) => [number, number]; private ru: number; private uw = -27; private torre: Trozo[] = []; private pie = new THREE.Vector3(); private eje = new THREE.Vector3(); private Dx = 0; private Dz = 0; private fuegos: V3[] = [];
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 7.6; this.retraso(1.9); const P = T.pista, TC = this.TC, F = this.fx, az = this.az, V = marcoVias(P); this.at = V.at; this.ru = V.rumbo + Math.PI; { const a = FRENTE.Q(0, 0, 0), b = FRENTE.Q(0, 0, 1); this.Dx = b[0] - a[0]; this.Dz = b[2] - a[2]; }
    // ---- los coches: la punta y cuatro más ----
    const mat = materialCoche(this.bajo, 'anda').m, g = [true, false].map((punta) => { const M = new Chapa(); coche(M, { punta, cerca: !this.bajo }); return M.geometria(); });
    const F0: [[number, number, number], number, number, number, number, number, number][] = [[[-84, 20.5, 0], 0.07, 0.04, 0, 1.0, 2.6, 0], [[-53, 27, 1.5], 0.34, -0.1, -0.1, 0.85, 3, 2.2], [[24, 67.5, 2.3], 0.1, 4.62, 0, 0.45, 3.45, 15] /* éste pasa por arriba de la calle y cae del otro lado */, [[-16, 33, 0.6], 0.55, 0.42, 0.03, 0.4, 3, 3], [[38, 19.5, 0.1], -0.12, 0.07, 0, 0.6, 2.8, 0.6]];
    let d = LARGO_P / 2; F0.forEach(([fin, giro, rol, cab, t0, t1, alto], i) => { const m = this.malla(i ? g[1] : g[0], mat, 'tren_' + i); this.coches.push({ q: this.propio('coche' + i, m), d, t0, t1, fin, giro, rol, cab, alto }); d += i ? LARGO + 0.3 : (LARGO + LARGO_P) / 2 + 0.3; });
    // ---- la torre del reloj y el costado del hall: se cortan de la estación de verdad ----
    const A = FRENTE.Q(0, 0, 0), B = FRENTE.Q(1, 0, 0), ax: V3 = [B[0] - A[0], 0, B[2] - A[2]], nx: V3 = [this.Dx, 0, this.Dz], da = ax[0] * A[0] + ax[2] * A[2], dn = nx[0] * A[0] + nx[2] * A[2], pT = (d2: number) => ({ n: ax, d: da + d2 }), pQ = (d2: number) => ({ n: nx, d: dn + d2 }), pY = (h: number) => ({ n: [0, 1, 0] as V3, d: h });
    this.tomar('tigre', [pT(33), pT(40.2), pT(TORRE_T - 3.9), pQ(-2.1), pQ(-5), pQ(-17), pQ(-29), pQ(-41), pY(1.4), pY(6.3), ...CAE_H.map(pY)], ([x, y, z]) => {
      const t = ax[0] * x + ax[2] * z - da, q = nx[0] * x + nx[2] * z - dn; if (t > TORRE_T - 3.9 && q > -2.1 && q < 5.4 && t < LT + 4) return y < 1.4 ? 'fijo' : 'reloj' + CAE_H.filter((h) => y > h).length; if (t > 40.2 && y > 1.4 && q < 1) return `h${q > -5 ? 0 : q > -17 ? 1 : q > -29 ? 2 : q > -41 ? 3 : 4}`; if (t > 33 && y > 6.3 && q < -5) return `g${q > -17 ? 1 : q > -29 ? 2 : q > -41 ? 3 : 4}`; return 'fijo'; });
    for (const q of this.tr) { if (q.k.startsWith('reloj')) { this.torre.push(q); continue; } if (q.k[0] !== 'h' && q.k[0] !== 'g') continue; const n = +q.k[1], g2 = q.k[0] === 'g'; q.t0 = 0.95 - n * 0.24 + (g2 ? 0.25 : 0); q.dur = az.r(0.7, 1); q.alto = g2 ? 0.4 : 1.6; q.giro.set(az.s(), 0, az.s()).normalize(); q.B = { p: new THREE.Vector3(q.c.x + ax[0] * (g2 ? 2 : 3.5) - nx[0] * 2, g2 ? 3 : 2.1, q.c.z + ax[2] * (g2 ? 2 : 3.5) - nx[2] * 2), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(az.s() * 0.3, az.s() * 0.2, (g2 ? 0.5 : 0.35) * (az.n() < 0.5 ? -1 : 1))) }; }
    { const p = FRENTE.Q(TORRE_T, 1.4, TORRE_Q + 3.3); this.pie.set(...p); this.eje.crossVectors(UP, _v.set(this.Dx, 0, this.Dz)).normalize(); }
    // ---- la calle que se abre: el cruce queda quebrado ----
    { const a = new Azar(551), o = new Obra(), i0 = this.idx(-396, 480), i1 = this.idx(-338, 490); this.calleRota(i0, i1, a, { paso: 9, esp: 0.5, alto: 7, t0: TC - 0.25, bajo: -1.5 }); this.cordon(o, i0, i1 + 8, [0x8f3f2a, 0xa5533a, 0xb9ad98], a, 0.8, 3); this.ruina.add(o.malla(this.mats.base, T.sombras)); }
    { const [x, z] = this.at(-40, 33); this.monton(x, z, this.bajo ? 5 : 9, [0x8f3f2a, 0xa5533a, 0xc2b49a]); const [x2, z2] = this.at(-6, 38); this.monton(x2, z2, this.bajo ? 2 : 5, [0x4d2a14, 0x6a3c1e], 'madera'); }
    // ---- lo que se ve y se oye ----
    const pared = (u: number, l = 16.4, y = 3): V3 => { const [x, z] = this.at(u, l); return [x, y, z]; };
    this.en(0, () => { const p = pared(this.uw); F.explosion(p[0], 3, p[2], 2.2, { semilla: 901, escombros: 60, humo: 0.5 }); F.derrumbe(p[0], 0, p[2], 12, 18, 12, 4, 9); F.escombrar(LADRILLO, az, 90, p[0], 3, p[2], 5, 2, 5, this.Dx * 14, 8, this.Dz * 14, 12, 0.9, 0x8f3f2a, 9); this.chispas(p, 260, 34); F.sonar('explosion_grande', p[0], 2, p[2], 1.8); F.sonar('metal', p[0], 2, p[2], 2); F.sacudir(p[0], 0, p[2], 1.8); });
    for (let i = 1; i < 5; i++) this.en(i * 0.24, () => { const p = pared(this.uw - i * 11, 18, 6); F.explosion(p[0], 6, p[2], 1.1, { aire: true, semilla: 905 + i, escombros: 24, humo: 0.35, mudo: i % 2 === 1, onda: false }); F.derrumbe(p[0], 2, p[2], 8, 9, 9, 3, 6); F.escombrar(LISTON, az, 34, p[0], 7, p[2], 5, 2, 5, this.Dx * 8, 6, this.Dz * 8, 10, 1.1, 0x5a3016, 9); F.escombrar(LADRILLO, az, 34, p[0], 8, p[2], 5, 2, 5, 0, 7, 0, 10, 0.6, 0x9a4226, 9); F.sonar(i % 2 ? 'golpe' : 'vidrio', p[0], 4, p[2], 1.5); });
    this.en(1.12, () => { const p = FRENTE.Q(TORRE_T - 2, 3, 2); F.explosion(p[0], 4, p[2], 2.4, { semilla: 912, escombros: 60, humo: 0.45 }); F.escombrar(CASCOTE, az, 60, p[0], 4, p[2], 4, 3, 4, this.Dx * 16, 8, this.Dz * 16, 12, 1, 0xc2ad80, 10); F.escombrar(VIDRIO, az, 60, p[0], 4, p[2], 5, 2, 5, this.Dx * 12, 6, this.Dz * 12, 10, 0.5, 0xbfd8e2, 8); F.derrumbe(p[0], 1, p[2], 9, 12, 10, 3, 8); this.chispas(p, 240, 34); F.sonar('explosion_grande', p[0], 3, p[2], 2); F.sonar('metal', p[0], 3, p[2], 2); F.sacudir(p[0], 0, p[2], 2); });
    for (let i = 0; i < 4; i++) this.en(1.5 + i * 0.4, () => { const p = pared([-20, 8, -24, -50][i], 28, 2); this.chispas(p, 180, 28); F.derrumbe(p[0], 0, p[2], 7, 8, 8, 2.6, 6); F.escombrar(CHAPA, az, 26, p[0], 3, p[2], 5, 2, 5, 0, 9, 0, 11, 1.1, 0xc9d3da, 9); F.sonar('metal', p[0], 2, p[2], 1.9); F.sonar('golpe', p[0], 1, p[2], 1.4); F.sacudir(p[0], 0, p[2], 1); });
    const L = [16, 34, 52, 72, 96].map((u) => P.punto(P.envolver(P.sDe(-404, 505) + u), 0)).map((p) => [p.x, p.z] as [number, number]), [gx, gz] = [this.pie.x + this.Dx * 13, this.pie.z + this.Dz * 13]; this.lluvia(gx, gz, 24, 0xb8a37a, 34); this.golpazo(gx, gz, Math.atan2(this.Dx, this.Dz), [...L, [gx, gz]]); this.parte(this.idx(-400, 492), this.idx(-320, 505), 6);
    this.peligros.push({ x: def.x, z: def.z, radio: 24, desde: 0, hasta: TC, tipo: 'letal', fuerza: 1 }); { const [a, b] = this.at(-22, 26), [c, e] = this.at(12, 28), [h, i] = this.at(-66, 23); this.fuegos = [[a, 2.5, b], [c, 1.5, e], [h, 3, i]]; }
    this.seguir(); this.sellar();
  }
  private tren(ti: number) {
    const n = ti < 0 ? V0 * ti : 72 * (1 - (1 - lin(ti, 0, 2.7)) ** ((V0 * 2.7) / 72)), R = this.ru;
    for (const c of this.coches) { const k = suave(lin(ti, c.t0, c.t1)), u = this.uw - n + c.d, l = 16.4 + 4 * suave(lin(n, 20, 70)) * (c.d < 20 ? 1 : 0), U = mez(u, c.fin[0], k), Lt = mez(l, c.fin[1], k), [x, z] = this.at(U, Lt), m = c.q.m, tie = ti > 0 && ti < c.t1 ? 0.05 * Math.sin(ti * 31 + c.d) : 0; m.visible = true; m.position.set(x, 0.14 + c.fin[2] * k + c.alto * 4 * k * (1 - k), z); m.rotation.set(c.cab * k + tie * 0.5, R + c.giro * k, c.rol * k + tie, 'YXZ'); }
  }
  protected override previa(_k: number, t: number, dt: number) { const F = this.fx; this.tren(this.ti); const p = this.coches[0].q.m.position; if (t <= dt * 1.5) F.sonar('bocina_barco', p.x, 3, p.z, 1.4); for (const c of this.coches) if (F.az.n() < dt * 26) { const s = F.az.n() < 0.5 ? -1 : 1, q = c.q.m.position; this.chispas([q.x + s * MEDIO * this.Dz, 0.4, q.z - s * MEDIO * this.Dx], 26, 12); } }
  protected override caer(t: number) {
    super.caer(t); if (!this.coches.length) return; this.tren(t);
    const k = lin(t, 1.2, this.TC), a = 1.5708 * (0.05 * k + 0.95 * k ** 2.5), d = lin(t, this.TC, this.TC + 0.5), fin = 1 - (1 - d) ** 2; _q.setFromAxisAngle(this.eje, a);
    this.torre.forEach((q) => { const j = +q.k[5]; q.m.position.copy(q.c).sub(this.pie).applyQuaternion(_q).add(this.pie); q.m.position.y -= 1.3 * k ** 3; q.m.position.x += this.Dx * (1.2 + j * 1.5) * fin; q.m.position.z += this.Dz * (1.2 + j * 1.5) * fin; q.m.position.y += Math.sin(d * Math.PI) * (0.5 + 0.5 * j); q.m.quaternion.setFromAxisAngle(_v.set(this.Dx, 0, this.Dz), [0.05, -0.16, 0.3][j] * fin).multiply(_q2.setFromAxisAngle(UP, [0.03, -0.1, 0.2][j] * fin)).multiply(_q); });
  }
  protected override continuo(t: number, dt: number) { const F = this.fx; for (const c of this.coches) if (t < c.t1 && F.az.n() < dt * 22) { const p = c.q.m.position; this.chispas([p.x + F.az.s() * 5, 0.5, p.z + F.az.s() * 5], 30, 15); F.polvareda(p.x, 0.5, p.z, 5, 5, 3, 5, 0.45, 2.2); } if (t > 1) this.fuegos.forEach((f, i) => { if (t > 1.4 + i * 0.4) F.fuego(f[0], f[1], f[2], 1.6, 3.4, dt, 0.8); }); }
  protected override animarRestos(dt: number) { for (const f of this.fuegos) this.fx.fuego(f[0], f[1], f[2], 1.3, 2.9, dt, 0.7); }
  /** al costado de la calle los coches que estaban parados se van volcando, y caen los postes de la vía */
  private seguir() {
    const S = (this.secuelas = new Sigue(this.T, this.R, 'sigue_tren')), P = new Piezas(this.T), F = this.fx, mat = materialCoche(this.bajo, 'anda').m, M = new Chapa(); coche(M, { cerca: false }); const g = M.geometria();
    const vuelca = (s: number, yaw: number) => S.cae(this.malla(g.clone(), mat, 'vuelca'), { s, de: [0, -17.5, 0.2], a: [[0, -12.6, 2.2, 0.5]], hecho: 'chapa', color: 0xc9d3da, e: 2.2, margen: 1.0, vueltas: 0, fin: [0, yaw, -1.5], antes: true, alPegar: () => { const p = S.P(s, -10, 0.5); this.chispas([p.x, p.y, p.z], 220, 24); F.sacudir(p.x, 0, p.z, 0.9); } });
    vuelca(172, 0.05); if (!this.bajo) vuelca(232, -0.07);
    const poste = (s: number, l: number, hacia: number) => { const o = new Obra(); o.caja(0.34, 9, 0.34, 0, 4.5, 0, 0x6f7478, { met: 0.5, rug: 0.5 }); o.caja(3.6, 0.22, 0.22, -Math.sign(l) * 1.6, 8.3, 0, 0x6f7478, { met: 0.5, rug: 0.5 }); for (const y of [7.9, 8.1]) o.barra([-Math.sign(l) * 3.2, y, 0], [-Math.sign(l) * 3.4, y - 3, 2.4], 0.04, 0x1a1a1c); S.cuelga(o.malla(this.mats.base, this.T.sombras), s, l, 0, hacia, 1, [0, 0, 1], () => { const p = S.P(s, l, 1); this.chispas([p.x, p.y, p.z], 120, 16); F.sonar('metal', p.x, 1, p.z, 1.3); }); };
    poste(118, 9.2, 0.45); poste(204, 9.2, 0.6); poste(290, -9.2, -0.5);
    S.cae(P.viga(5, 0.5, 0x5a3016), { s: 92, de: [3, -12, 9], a: [[0, -8.8, 0.5, 2], [4, -10.5, 0.4, 0.8]], hecho: 'madera', color: 0x5a3016, e: 1.1, margen: 0.8, vueltas: 1 });
    S.cae(P.piedra(1.7, 1.2, 1.6, 0xc2ad80), { s: 128, de: [6, -14, 8], a: [[0, -4.5, 0.5, 3], [7, -6, 0.4, 1.1]], hecho: 'piedra', color: 0xc2ad80, e: 1, margen: 0.85, pega: 1.2, frena: 0.06 });
    S.cae(P.chapa(3, 2.2, 0xd8dde0, 0x1680c8), { s: 262, de: [4, -15, 6], a: [[0, 2.4, 0.3, 4], [7, 4.4, 0.2, 1]], hecho: 'chapa', color: 0xd8dde0, e: 0.9, margen: 0.9, vueltas: 2, fin: [0, 0.8, 0], pega: 1.2, frena: 0.05 });
    S.cae(P.ventana(2.6, 1.6), { s: 325, de: [2, -13, 5], a: [[0, -8.4, 0.4, 3], [4, -9.4, 0.3, 0.6]], hecho: 'vidrio', color: 0xbfd8e2, e: 0.8, margen: 0.8, fino: true });
    S.cae(P.chapa(2.6, 2.4, 0x17402c), { s: 372, de: [3, 12, 8], a: [[0, 3.6, 0.3, 1.4], [6, 1.8, 0.2, 0.8]], hecho: 'chapa', color: 0x17402c, e: 0.9, margen: 0.9, vueltas: 1.5, fin: [0, 1, 0], pega: 1.1, frena: 0.05 });
    S.pasa(150, 0.8, () => { const p = S.P(150, -14, 2); F.explosion(p.x, 2, p.z, 1.5, { semilla: 930, escombros: 34, humo: 0.5 }); F.sonar('explosion_grande', p.x, 2, p.z, 1.2); F.sacudir(p.x, 0, p.z, 0.8); });
  }
}

// ------------------------------------------------------------------ la vuelta al mundo
/** La rueda está siempre, girando. Un carrito de la montaña rusa le pega en el eje, se sale de las patas y se va rodando por el medio del parque hasta el agua. */
export class VueltaMundo extends Tigre {
  protected TC = 3.5; private aro: THREE.Mesh; private gajos: THREE.InstancedMesh[] = []; private sanas: THREE.Mesh; private rotas: THREE.Mesh; private carro: THREE.Mesh; private ang = 0; private N: number; private cam: THREE.Vector3[] = []; private ac: number[] = []; private dHit = 0; private tFin = 11.2;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 13; this.retraso(1.5); const F = this.fx, az = this.az, bajo = this.bajo, TC = this.TC, r = this.R; this.N = bajo ? 8 : 16;
    this.aro = this.malla(rueda(bajo).geometria(), this.matMundo, 'noria'); this.aro.rotation.order = 'YZX'; this.sanas = this.malla(patas(bajo).geometria(), this.matMundo, 'noria_patas'); this.rotas = this.malla(patas(bajo, true).geometria(), this.matMundo, 'noria_rotas'); this.W.add(this.aro, this.sanas, this.rotas);
    const C = bajo ? 2 : 4; for (let k = 0; k < C; k++) { const im = new THREE.InstancedMesh(barquilla(k).geometria(), this.matMundo, this.N / C); im.name = 'barquillas'; im.frustumCulled = false; im.castShadow = T.sombras; im.userData.sinSombra = bajo; this.gajos.push(im); this.W.add(im); }
    this.carro = this.mundoM((M) => { for (let i = 0; i < 3; i++) { const z = (i - 1) * 2.5; M.caja(0, -0.3, z, 1.7, 0.9, 2.2, 0, [0.68, 0.03, 0.02], [0.4, 0.1, 0]); M.caja(0, 0.6, z - 0.8, 1.5, 0.8, 0.25, 0, [0.05, 0.05, 0.06], [0.8, 0, 0]); } }, 'carro_rusa'); this.carro.visible = false; this.W.add(this.carro);
    // ---- por dónde rueda: sale para donde mira, dobla en la kermese, cae en el camino y sigue por el parque hasta el agua ----
    { const ru = NORIA.rumbo, sx = Math.sin(ru), sz = Math.cos(ru), A = [[NORIA.x, NORIA.z], [NORIA.x + sx * 46, NORIA.z + sz * 46], [306, -272], def.objetivo]; const pts: [number, number][] = []; for (let i = 0; i < 20; i++) { const k = i / 20, j = 1 - k, w = [j ** 3, 3 * j * j * k, 3 * j * k * k, k ** 3]; pts.push([0, 1].map((c) => w.reduce((s, x, q) => s + x * A[q][c], 0)) as [number, number]); } const nH = pts.length; pts.push([...def.objetivo] as [number, number]); for (let i = this.idx(268, -210); i < this.idx(322, 2); i += 5) pts.push([r.x[i], r.z[i]]); pts.push([340, 12], [356, 11], [374, -2]); const cu = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = 260; this.cam = cu.getPoints(n); let d = 0; this.ac = this.cam.map((p, i) => (i ? (d += p.distanceTo(this.cam[i - 1])) : 0)); let b = 1e9; this.cam.forEach((p, i) => { const e = Math.hypot(p.x - def.objetivo[0], p.z - def.objetivo[1]); if (e < b && i < (n * nH * 1.6) / pts.length) { b = e; this.dHit = this.ac[i]; } }); }
    // ---- el surco: piso partido donde cayó y la huella que dejó ----
    { const a = new Azar(771), o = new Obra(), i0 = this.idx(283, -233), i1 = this.idx(262, -200), iF = this.idx(322, 2); this.calleRota(i0, i1 + 6, a, { paso: 8, esp: 0.5, alto: 9, t0: TC - 0.2, bajo: -1.5, est: () => 'lajas' }); this.cordon(o, i0, i1 + 8, [0xb0aba2, 0x8f8a82, 0x9c5a40], a, 0.9, 3); for (let i = i1 + 6; i < iF; i++) { for (const s of [-1, 1]) { if (a.n() < 0.16) continue; const w = a.r(0.22, 0.62), c = s * 1.5 + a.s() * 0.16; this.cinta(o, i, i + 1, c - w, c + w, 0.035, [0x2b2622, 0x3d352d, 0x4a4138][a.i(3)]); } if (i % 3 === 0) for (const s of [-1, 1]) { const p = this.P(i, s * (2.3 + a.n() * 0.5), 0.04); o.caja(a.r(0.5, 1.2), 0.07, a.r(0.5, 1.1), p[0], p[1], p[2], 0x6a645c, { ...HO, ry: a.n() * 3 }); } } this.ruina.add(o.malla(this.mats.base, T.sombras)); }
    { const [x, z] = [262, -322]; this.monton(x, z, bajo ? 3 : 6, [0xd07a1e, 0xa81c14, 0xd8d8d4], 'chapa'); }
    // ---- golpes ----
    const H: V3 = [NORIA.x, NORIA.eje, NORIA.z]; this.en(0, () => { F.explosion(...H, 2.3, { aire: true, semilla: 941, escombros: 60, humo: 0.5 }); F.escombrar(CHAPA, az, 50, ...H, 4, 3, 4, 0, 6, 0, 15, 1, 0xa81c14, 9); this.chispas(H, 320, 40); F.sonar('explosion_grande', ...H, 1.8); F.sonar('metal', ...H, 2); F.sacudir(H[0], 0, H[2], 1.5); });
    this.en(0.35, () => { this.chispas([H[0], 20, H[2]], 260, 30); F.sonar('metal', ...H, 2); F.escombrar(CHAPA, az, 40, H[0], 14, H[2], 7, 6, 7, 0, 2, 0, 9, 1.3, 0xd07a1e, 10); });
    this.en(0.85, () => { F.derrumbe(H[0], 0, H[2], 12, 16, 11, 3.5, 9); F.explosion(H[0], 1, H[2], 1.6, { semilla: 943, escombros: 50, humo: 0.4 }); F.escombrar(CASCOTE, az, 50, H[0], 1, H[2], 6, 1, 6, 6, 9, 4, 11, 1, 0xa29c90, 9); F.sonar('derrumbe', H[0], 1, H[2], 1.8); F.sonar('golpe', H[0], 1, H[2], 2); F.sacudir(H[0], 0, H[2], 2); });
    for (let i = 0; i < 6; i++) this.en(1.25 + i * 0.36, () => { const p = this.donde(this.dist(1.25 + i * 0.36)), x = p.x, z = p.z; F.derrumbe(x, 0, z, 7, 9, 8, 2.6, 6); F.escombrar(LISTON, az, 26, x, 1.5, z, 5, 1, 5, 0, 8, 0, 11, 1, [0xc2281e, 0x2a68b0, 0xe0a020][i % 3], 9); F.escombrar(CHAPA, az, 16, x, 2, z, 5, 1, 5, 0, 9, 0, 11, 1, 0xd8d8d4, 9); F.sonar(i % 2 ? 'metal' : 'golpe', x, 2, z, 1.6); F.sacudir(x, 0, z, 1.1); });
    const [ox, oz] = def.objetivo, q = T.pista, s0 = q.sDe(ox, oz); this.lluvia(ox, oz, 24, 0xb0aba2, 34); this.golpazo(ox, oz, 0.24, [-60, -38, -18, 0, 20, 42, 64].map((d) => { const p = q.punto(q.envolver(s0 + d), 0); return [p.x, p.z] as [number, number]; })); this.parte(0, this.idx(262, -200), 6); this.en(TC, () => this.chispas([ox, 2, oz], 300, 40));
    for (let t = TC + 0.7, i = 0; t < this.tFin - 0.6; t += 0.55, i++) this.en(t, () => { const p = this.donde(this.dist(t)); F.derrumbe(p.x, 0, p.z, 5, 6, 6, 2, 5); F.escombrar(CASCOTE, az, 18, p.x, 0.5, p.z, 2, 0.4, 2, 0, 8, 0, 8, 0.6, 0x8a847a, 8); this.chispas([p.x, 1, p.z], 90, 18); F.sonar(i % 2 ? 'metal' : 'golpe', p.x, 1, p.z, 1.3); F.sacudir(p.x, 0, p.z, 0.8); });
    this.en(this.tFin, () => { const p = this.cam[this.cam.length - 1]; for (const d of [-14, -5, 5, 14]) F.agua(p.x + d * 0.3, -1, p.z + d, 7, 22, 26, 6); F.ondaAgua(p.x, -1, p.z, 30, 2.5); F.sonar('agua', p.x, 0, p.z, 2); F.sonar('metal', p.x, 2, p.z, 1.8); F.sacudir(p.x, 0, p.z, 1.4); });
    this.seguir(); this.sellar();
  }
  /** metros rodados */
  private dist(t: number) { const D = this.dHit, L = this.ac[this.ac.length - 1]; if (t <= 0.8) return 0; if (t <= this.TC) { const k = (t - 0.8) / (this.TC - 0.8); return D * (0.35 * k + 0.65 * k * k); } const k = lin(t, this.TC, this.tFin); return D + (L - D) * (1 - (1 - k) ** 1.35); }
  private dir = new THREE.Vector3(); private p = new THREE.Vector3();
  private donde(d: number) { let a = 0, b = this.ac.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.ac[m] <= d) a = m; else b = m; } const k = Math.min(1, (d - this.ac[a]) / (this.ac[b] - this.ac[a] || 1)); this.dir.subVectors(this.cam[Math.min(this.cam.length - 1, b + 3)], this.cam[Math.max(0, a - 3)]).normalize(); return this.p.lerpVectors(this.cam[a], this.cam[b], k); }
  private girar(t: number) {
    if (!this.aro) return; const R = NORIA.R, suelta = t > 0.35, d = this.dist(t), p = this.donde(d), ca = lin(t, 0.35, 0.8) ** 2; let ru = NORIA.rumbo, y = NORIA.eje, a = this.ang; const aro = this.aro;
    if (suelta) { ru = d > 2 ? Math.atan2(this.dir.x, this.dir.z) : NORIA.rumbo; y = mez(NORIA.eje, R, ca); if (t > 0.8 && t < this.TC) y += 5 * Math.abs(Math.sin(((t - 0.8) / (this.TC - 0.8)) * Math.PI * 2)) * (0.5 + 0.5 * lin(t, 1.5, 3)); if (t >= this.TC) y += 3.2 * Math.abs(Math.sin((t - this.TC) * 2.6)) * Math.exp(-(t - this.TC) * 0.8); a = this.ang + d / R; }
    const vol = lin(t, this.tFin - 1.5, this.tFin) ** 2, bam = suelta ? 0.07 * Math.sin(t * 3.1) * (1 - vol) * lin(t, 0.8, 1.6) : 0; aro.position.set(suelta ? p.x : NORIA.x, mez(y, 5.5, vol), suelta ? p.z : NORIA.z); aro.rotation.set(a, ru, bam - 1.12 * vol); aro.updateMatrix();
    // barquillas: cuelgan derechas; al soltarse la rueda cada una revienta cuando le toca abajo
    const n = this.N, C = this.gajos.length; for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI * 2, al = a0 - a, im = this.gajos[i % C], k = (i / C) | 0, baja = (((a0 - this.ang + Math.PI / 2) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) * R; if (suelta && (d > baja - 9 || (ca >= 1 && Math.sin(al) < -0.8))) { im.setMatrixAt(k, _m.makeScale(0, 0, 0)); continue; } _v.set(0, Math.sin(a0) * R, Math.cos(a0) * R).applyMatrix4(aro.matrix); _q.setFromAxisAngle(UP, ru); if (suelta) _q.multiply(_q2.setFromEuler(_e.set(-0.5 * ca + 0.4 * Math.sin(t * 5 + i), 0, 0.3 * Math.sin(t * 4 + i)))); im.setMatrixAt(k, _m.compose(_v, _q, _s.setScalar(1))); }
    for (const im of this.gajos) im.instanceMatrix.needsUpdate = true; this.sanas.visible = t < 0.4; this.rotas.visible = !this.sanas.visible;
  }
  protected override quieto(t: number) { this.ang = t * 0.16; this.girar(-1); }
  protected override previa(_k: number, t: number, dt: number) {
    const k = lin(t, 0.15, 1.5), c = this.carro, A: V3 = [243, 19, -240], y = mez(A[1], NORIA.eje, k) + 13 * 4 * k * (1 - k) * 0.5; c.visible = k > 0; c.position.set(mez(A[0], NORIA.x, k), y, mez(A[2], NORIA.z + 2, k)); c.rotation.set(-0.9 + 1.5 * k, Math.atan2(NORIA.x - A[0], NORIA.z - A[2]), k * 5, 'YXZ'); if (t <= dt * 1.5) { this.fx.sonar('metal', ...A, 2); this.chispas(A, 240, 26); this.fx.explosion(...A, 1, { aire: true, semilla: 940, escombros: 20, humo: 0.3 }); } if (k > 0 && this.fx.az.n() < dt * 40) this.chispas([c.position.x, c.position.y, c.position.z], 24, 9);
  }
  protected override pose(t: number) { super.pose(t); if (t > 0 && this.carro) this.carro.visible = false; this.girar(t > 0 ? t : -1); }
  protected override alReiniciar() { super.alReiniciar(); if (this.carro) this.carro.visible = false; this.ang = 0; }
  /** los carteles y las barquillas que fue perdiendo caen de costado mientras uno la corre de atrás */
  private seguir() {
    const S = (this.secuelas = new Sigue(this.T, this.R, 'sigue_rueda')), P = new Piezas(this.T), F = this.fx, bar = (k: number) => this.mundoM((M) => { const b = barquilla(k); for (const q of ['pos', 'nor', 'col', 'mat', 'idx'] as const) (M[q] as number[]).push(...(b[q] as number[])); for (let i = 1; i < M.pos.length; i += 3) M.pos[i] += 1.6; }, 'barquilla_suelta');
    const cae = (k: number, s: number, l: number, l2: number, pega = false) => S.cae(bar(k), { s, de: [5, l, 17], a: [[0, l2, 1.3], [8, l2 + Math.sign(l2) * 1.6, 1.2, 1.5]], hecho: 'chapa', color: [0xc2281e, 0x2a68b0, 0xe0a020, 0x1e7a3c][k % 4], e: 1.5, margen: 0.9, vueltas: 1, fin: [1.4, 1, 0.3], ...(pega ? { pega: 1.3, frena: 0.06 } : {}) });
    cae(0, 62, -4, -9.4); cae(1, 104, 5, 9.2); cae(2, 148, 2, 3.4, true); cae(3, 196, -5, -9.4); cae(4, 236, -2, -4, true); if (!this.bajo) cae(5, 272, 6, 10.6);
    S.cae(P.chapa(3.4, 2.2, 0xe0a020, 0xc2281e), { s: 84, de: [3, 9, 9], a: [[0, 3.6, 0.3, 1], [6, 2, 0.2, 0.8]], hecho: 'chapa', color: 0xe0a020, e: 0.9, margen: 0.9, vueltas: 1.5, fin: [0, 0.6, 0], pega: 1.2, frena: 0.05 });
    S.cae(P.viga(6, 0.5, 0xd8d8d4), { s: 126, de: [4, -3, 16], a: [[0, -8.6, 0.5], [3, -10.4, 0.5, 0.8]], hecho: 'chapa', color: 0xd8d8d4, e: 1.2, margen: 0.8, vueltas: 1 });
    S.cae(P.viga(5, 0.5, 0xc2281e), { s: 176, de: [4, 4, 16], a: [[0, 8.8, 0.5], [3, 10.6, 0.5, 0.8]], hecho: 'chapa', color: 0xc2281e, e: 1.2, margen: 0.8, vueltas: 1 });
    S.pasa(215, 0.8, () => { const p = S.P(215, -13, 2); F.explosion(p.x, 2, p.z, 1.4, { semilla: 955, escombros: 30, humo: 0.5 }); F.escombrar(LISTON, this.az, 30, p.x, 2, p.z, 3, 1, 3, 0, 9, 0, 10, 0.9, 0xe0a020, 8); F.sonar('explosion_grande', p.x, 2, p.z, 1.1); F.sacudir(p.x, 0, p.z, 0.8); });
  }
}

// ------------------------------------------------------------------ la lancha almacén
const BOCA: V3 = [0.441, 0, -0.897], PIE: [number, number] = [617.5, 4.5], CHOCA = 100, VL = 60, LLEGA = (CHOCA - 7) / VL;
/** La lancha almacén entra a fondo por la dársena, se lleva puestas las que estaban amarradas, sube la escalinata como si fuera una rampa y cae en el medio de la feria con toda la mercadería. */
export class LanchaAlmacen extends Tigre {
  protected TC = LLEGA + 1.45; private barco: Trozo; private rumbo = Math.atan2(-BOCA[0], -BOCA[2]);
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 7.8; this.retraso(1.5); const F = this.fx, az = this.az, TC = this.TC, bajo = this.bajo, [ox, oz] = def.objetivo;
    this.barco = this.propio('lancha', this.mundoM((M) => almacen(M, marcoEn(0, 0, 0), true), 'lancha_almacen'));
    // ---- las amarradas que salen despedidas y quedan tiradas en los muelles ----
    ([[78, -11, 0.9, 0], [58, 12, -0.7, 1], [38, -13, 0.5, 2], [22, 14, -1.1, 3]] as [number, number, number, number][]).slice(0, bajo ? 2 : 4).forEach(([d, l, g, k], i) => { const M = new Malla(), c = this.sitio(d, l); colectiva(M, c[0], c[1], this.rumbo + g, k, 0.5); const e = this.sitio(d, l * 0.35); this.suelta('amarrada' + i, M.geometria(), this.matMundo, [e[0], NIVEL_DELTA + 0.8, e[1]], (CHOCA - d) / VL, 1.5, 8 + i * 1.5, new THREE.Vector3(az.s(), 0.3, az.s()), i % 2 ? 1 : -1); });
    // ---- la mercadería: cajones de fruta, canastos, cañas, macetas y sillas que vuelan y quedan a los costados ----
    { const T2 = [cajonFruta, canastos, atado, maceta, silla, cajonFruta], a = new Azar(617), n = bajo ? 6 : 24; for (let i = 0; i < n; i++) { const M = new Malla(), f = T2[i % 6]; f(M); const g = M.geometria(), e = a.r(1.3, 2), an = a.r(0, 6.283), d = a.r(7, 30), [x, z] = this.afuera(ox + Math.sin(an) * d, oz + Math.cos(an) * d, 1.4 * e); g.applyMatrix4(_m.compose(_v.set(x, 0, z), _q.setFromEuler(_e.set(i % 3 === 1 ? 1.45 : a.s() * 0.25, a.n() * 6, a.s() * 0.3)), _s.setScalar(e))); g.computeBoundingBox(); g.translate(0, -g.boundingBox!.min.y, 0); this.suelta('carga' + i, g, this.matMundo, [ox + a.s() * 2, a.r(3, 7), oz + a.s() * 2], TC - 0.5 + a.r(0, 0.55), a.r(0.9, 1.5), a.r(3, 8), new THREE.Vector3(a.s(), a.s(), a.s()), a.n() < 0.5 ? 1 : -2); } }
    // ---- el empedrado que se parte ----
    { const a = new Azar(881), o = new Obra(), i0 = this.idx(662, 28), i1 = this.idx(634, 81); this.calleRota(i0, i1, a, { paso: 8, esp: 0.5, alto: 8, t0: TC - 0.15, bajo: -1.5, est: () => 'lajas' }); this.cordon(o, i0 - 3, i1 + 6, [0xa0826a, 0x8f8a82, 0x7a5a3a], a, 0.8, 3); this.ruina.add(o.malla(this.mats.base, T.sombras)); this.monton(638, 58, bajo ? 4 : 8, [0x8a5c30, 0x6e4522, 0xa5793f], 'madera'); this.monton(620, 30, bajo ? 2 : 5, [0xa81c14, 0x8b9196, 0x1e7a3c], 'chapa'); }
    const agua = (p: [number, number], n: number, v: number) => { F.agua(p[0], NIVEL_DELTA, p[1], 7, n, v, 5); F.ondaAgua(p[0], NIVEL_DELTA, p[1], 16); };
    this.en(0, () => { const p = this.sitio(CHOCA - 8, 0); F.explosion(p[0], 1.5, p[1], 2, { semilla: 961, escombros: 50, humo: 0.5 }); F.escombrar(LISTON, az, 80, p[0], 1.5, p[1], 6, 1, 6, -BOCA[0] * 12, 9, -BOCA[2] * 12, 12, 1.2, 0x6b3a1a, 9); agua(p, 26, 24); F.sonar('explosion_grande', p[0], 1, p[1], 1.6); F.sonar('agua', p[0], 1, p[1], 2); F.sonar('golpe', p[0], 1, p[1], 1.6); F.sacudir(p[0], 0, p[1], 1.4); });
    for (let i = 1; i < 5; i++) this.en((i * LLEGA) / 5, () => { const p = this.sitio(CHOCA - 8 - i * 18, i % 2 ? 5 : -5); agua(p, 18, 20); F.escombrar(LISTON, az, 44, p[0], 1, p[1], 5, 1, 5, -BOCA[0] * 9, 8, -BOCA[2] * 9, 10, 1, [0x6b3a1a, 0xb0b0a8][i % 2], 9); F.explosion(p[0], 1.5, p[1], 0.9, { semilla: 963 + i, escombros: 16, humo: 0.3, mudo: i % 2 === 0, onda: false }); F.sonar('golpe', p[0], 1, p[1], 1.5); F.sonar('agua', p[0], 0, p[1], 1.3); F.sacudir(p[0], 0, p[1], 0.9); });
    this.en(LLEGA, () => { const [x, z] = PIE; agua([x + BOCA[0] * 8, z + BOCA[2] * 8], 34, 26); F.derrumbe(x, 0, z, 9, 12, 9, 3, 8); F.escombrar(CASCOTE, az, 60, x, 0.5, z, 6, 0.5, 6, -BOCA[0] * 10, 10, -BOCA[2] * 10, 11, 1, 0x98928a, 9); this.chispas([x, 0.5, z], 240, 30); F.sonar('golpe', x, 0, z, 2); F.sonar('derrumbe', x, 0, z, 1.4); F.sacudir(x, 0, z, 2); });
    const P = T.pista, s0 = P.sDe(ox, oz); this.lluvia(ox, oz, 22, 0xa0826a, 30); this.golpazo(ox, oz, this.rumbo, [-54, -36, -18, 0, 18, 36, 54].map((d) => { const p = P.punto(P.envolver(s0 + d), 0); return [p.x, p.z] as [number, number]; })); this.parte(this.idx(676, 4), this.idx(630, 90), 7);
    this.en(TC, () => { const C = [0xe08a1a, 0xc2281e, 0x3c8a2c, 0xe6c52a, 0x8a5c30]; C.forEach((c, i) => F.escombrar(i < 4 ? CASCOTE : LISTON, az, i < 4 ? 40 : 90, ox, 3, oz, 4, 2, 4, -BOCA[0] * 5, 11, -BOCA[2] * 5, 14, i < 4 ? 0.28 : 1, c, 11, 0)); this.chispas([ox, 2, oz], 200, 30); agua([ox - 2, oz - 4], 10, 14); });
    this.seguir(); this.sellar();
  }
  /** punto de la dársena a `d` metros de la escalinata y `l` al costado */
  private sitio(d: number, l: number): [number, number] { return [PIE[0] + BOCA[0] * d - BOCA[2] * l, PIE[1] + BOCA[2] * d + BOCA[0] * l]; }
  private navegar(ti: number) {
    const m = this.barco.m, [ox, oz] = this.def.objetivo; m.visible = true; m.scale.setScalar(1.25);
    if (ti < LLEGA) { const d = CHOCA - VL * ti, p = this.sitio(d, 2.4 * Math.sin(ti * 1.7) * lin(d, 10, 60)), s = suave(lin(d, 16, 7)), salta = ti > 0 ? Math.abs(Math.sin(ti * 9)) * 0.9 : 0.35 * Math.abs(Math.sin(ti * 8)); m.position.set(p[0], NIVEL_DELTA + 0.4 + salta + 1.6 * s, p[1]); m.rotation.set(-0.12 - 0.3 * s, this.rumbo + 0.06 * Math.sin(ti * 3.4), 0.1 * Math.sin(ti * 5.5), 'YXZ'); return; }
    const k = lin(ti, LLEGA, this.TC), a = this.sitio(7, 0), f = lin(ti, this.TC, this.TC + 1.1), r = 1 - (1 - f) ** 2.4, x = mez(a[0], ox, k) - 5 * r, z = mez(a[1], oz, k) + 5.5 * r; // vuela con la proa para arriba, da una vuelta entera y cae de panza, torcida
    m.position.set(x, mez(NIVEL_DELTA + 2, 1.15, k) + 9.5 * 4 * k * (1 - k) + 0.9 * Math.sin(f * Math.PI) * (1 - f), z); m.rotation.set(mez(-0.55, 0.1, k) - 0.05 * r, this.rumbo + 0.25 * k + 0.8 * r, Math.PI * 2 * suave(k) + 0.3 * r, 'YXZ');
  }
  protected override previa(_k: number, t: number, dt: number) { const F = this.fx, p = this.barco.m.position; this.navegar(this.ti); if (t <= dt * 1.5) F.sonar('bocina_barco', p.x, 2, p.z, 1.8); this.estela(dt); }
  private estela(dt: number) { const F = this.fx, p = this.barco.m.position; if (F.az.n() < dt * 30) for (const s of [-1, 1]) F.agua(p.x - BOCA[2] * s * 2.6 - BOCA[0] * 6, NIVEL_DELTA, p.z + BOCA[0] * s * 2.6 - BOCA[2] * 6, 2, 4, 11, 3); if (F.az.n() < dt * 20) F.agua(p.x + BOCA[0] * 9, NIVEL_DELTA, p.z + BOCA[2] * 9, 3, 4, 8, 3.4); }
  protected override caer(t: number) { super.caer(t); if (this.barco) this.navegar(t); }
  protected override continuo(t: number, dt: number) { const F = this.fx, p = this.barco.m.position; if (t < LLEGA) this.estela(dt); else if (t < this.TC && F.az.n() < dt * 30) { F.escombrar(CASCOTE, this.az, 4, p.x, p.y, p.z, 2, 1, 2, 2, 2, 4, 6, 0.3, [0xe08a1a, 0xc2281e, 0xe6c52a][F.az.i(3)], 7); F.agua(p.x, p.y - 1, p.z, 2, 2, 4, 2); } if (t > this.TC + 0.4) this.animarRestos(dt); }
  protected override animarRestos(dt: number) { this.fx.fuego(this.def.objetivo[0] - 4, 3.2, this.def.objetivo[1] + 3, 1.5, 3, dt, 0.8); }
  /** los puestos de la feria se siguen cayendo: toldos, pilas de cajones, canastos y cañas */
  private seguir() {
    const S = (this.secuelas = new Sigue(this.T, this.R, 'sigue_lancha')), P = new Piezas(this.T), F = this.fx, cosa = (f: (M: Malla) => void, e: number, n = 1) => { const m = this.mundoM((M) => { for (let i = 0; i < n; i++) { const N = new Malla(); f(N); const b = M.n; for (let j = 0; j < N.pos.length; j += 3) M.pos.push(N.pos[j] + (i % 2) * 0.64 - 0.3, N.pos[j + 1] + (i >> 1) * 0.5 - 0.3, N.pos[j + 2]); M.nor.push(...N.nor); M.col.push(...N.col); M.mat.push(...N.mat); M.idx.push(...N.idx.map((q) => q + b)); } }, 'mercaderia'); m.scale.setScalar(e); return m; };
    S.cae(cosa(cajonFruta, 1.7, 4), { s: 128, de: [2, 10, 6], a: [[0, 6.2, 0.6], [5, 4.6, 0.5, 1]], hecho: 'madera', color: 0xe08a1a, e: 1, margen: 0.85, vueltas: 1, pega: 1.3, frena: 0.05 });
    S.cae(cosa(canastos, 1.8, 1), { s: 146, de: [2, -10, 7], a: [[0, -3, 0.6, 0.5], [9, -1.6, 0.6, 1.6]], hecho: 'madera', color: 0x9a6a34, e: 0.7, margen: 0.9, vueltas: 2, fin: [1.5, 0.4, 0], pega: 1, frena: 0.03 });
    S.cae(P.chapa(4, 3, 0xa81c14, 0xe8e4d8), { s: 166, de: [2, 11, 7], a: [[0, 8.8, 0.5], [3, 9.8, 0.5, 0.5]], hecho: 'chapa', color: 0xa81c14, e: 1.2, margen: 0.8, vueltas: 0.5 });
    S.cae(cosa(cajonFruta, 1.7, 6), { s: 184, de: [2, -10, 6], a: [[0, -8.9, 0.7], [3, -9.8, 0.6, 0.7]], hecho: 'madera', color: 0xc2281e, e: 1.1, margen: 0.8, vueltas: 0.6 });
    S.cae(cosa(atado, 1.6, 1), { s: 204, de: [3, 9, 6], a: [[0, 2.5, 0.6, 1], [7, 1, 0.5, 1]], hecho: 'madera', color: 0xa5793f, e: 0.8, margen: 0.9, vueltas: 1, fin: [1.5, 1.2, 0], pega: 1.2, frena: 0.04 });
    S.cae(P.viga(5, 0.35, 0x17402c), { s: 222, de: [2, -11, 8], a: [[0, -8.8, 0.5], [3, -10.2, 0.4, 0.6]], hecho: 'chapa', color: 0x17402c, e: 1, margen: 0.8 });
    S.cae(cosa(silla, 1.6, 1), { s: 240, de: [3, 10, 6], a: [[0, 4.2, 0.5, 1], [6, 5.6, 0.4, 1]], hecho: 'madera', color: 0x9a6a34, e: 0.7, margen: 0.9, vueltas: 2, pega: 1, frena: 0.03, fino: true });
    S.pasa(156, 0.9, () => { const p = S.P(156, 12, 2); F.explosion(p.x, 2, p.z, 1.3, { semilla: 975, escombros: 26, humo: 0.4 }); F.escombrar(LISTON, this.az, 40, p.x, 2, p.z, 3, 1, 3, 0, 9, 0, 10, 0.9, 0xa5793f, 8); F.sonar('explosion_grande', p.x, 2, p.z, 1); F.sacudir(p.x, 0, p.z, 0.8); });
  }
}

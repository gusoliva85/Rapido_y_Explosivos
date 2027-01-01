// Trampas donde no cae nada de arriba: el carrito de la Costanera, las cloacas, el camión de pirotecnia, el caño maestro, el pajonal de la Reserva, el transformador y los barriles.
// El grupo queda en el eje de la calzada mirando hacia adelante: z local = avance, x local = −lateral. `X(lat)` = lateral hacia el lado de la trampa.
import * as THREE from 'three';
import type { DefDetonador } from '../../nucleo/tipos';
import { matCentro, Obra, type Op } from '../modelado';
import { vuelo, type Pose, type Taller } from './base';
import { DeTramo } from './tramos';
import { CASCOTE, CHAPA, LISTON, VIDRIO } from '../fx';
import { geoTrozo } from '../escombros';
import { Azar, lin, tramo } from '../azar';

type P3 = [number, number, number];
interface Suelto { a: P3; b: P3; /** altura extra */ h: number; t0: number; d: number; /** vueltas en el aire */ v: P3; /** giro final */ r: P3; e?: number }
const _o = new THREE.Object3D(), MET: Op = { rug: 0.35, met: 0.8 }, PIN: Op = { rug: 0.5, met: 0.25 }, MATE: Op = { rug: 0.9, met: 0 };
/** Montón de piezas chicas iguales que salen volando, cada una con su parábola y un pique al caer: una sola malla y función pura del tiempo */
class Enjambre {
  m: THREE.InstancedMesh; private fin = 0; private ult = NaN;
  /** `antes`: se ven quietas en su lugar hasta que vuelan */
  constructor(g: THREE.BufferGeometry, mat: THREE.Material, private L: Suelto[], sombras: boolean, private antes = false) { this.m = new THREE.InstancedMesh(g, mat, L.length); this.m.frustumCulled = false; this.m.castShadow = sombras; this.m.receiveShadow = true; for (const s of L) this.fin = Math.max(this.fin, s.t0 + s.d * 1.5); }
  poner(t: number) {
    t = Math.min(Math.max(t, 0), this.fin); if (t === this.ult) return; this.ult = t; this.m.visible = this.antes || t > 0; const o = _o;
    this.L.forEach((s, i) => { const k = lin(t, s.t0, s.t0 + s.d), f = 1 - (1 - k) * (1 - k * 0.3), T = (t - s.t0 - s.d) / (s.d * 0.4), pique = T > 0 && T < 1 ? s.h * 0.22 * T * (1 - T) : 0; o.position.set(s.a[0] + (s.b[0] - s.a[0]) * f, s.a[1] + (s.b[1] - s.a[1]) * k + 4 * s.h * k * (1 - k) + pique, s.a[2] + (s.b[2] - s.a[2]) * f); const w = (1 - k) * 6.283, z = this.antes ? k : 1; o.rotation.set(s.r[0] * z + (k > 0 ? s.v[0] * w : 0), s.r[1] * z + (k > 0 ? s.v[1] * w : 0), s.r[2] * z + (k > 0 ? s.v[2] * w : 0)); o.scale.setScalar(!this.antes && t <= s.t0 ? 0.0001 : (s.e ?? 1)); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); }); this.m.instanceMatrix.needsUpdate = true;
  }
}
abstract class Callejera extends DeTramo {
  protected mc = matCentro(this.mats); protected S = this.semi; protected cub = 0; private enj: Enjambre[] = [];
  protected X(lat: number) { return -this.lado * lat; }
  /** suma un montón de piezas que salen de alrededor de `de` y terminan entre esos avances y laterales (medidos hacia el lado de la trampa) */
  protected tirar(o: Obra, n: number, de: P3, disp: number, av: [number, number], lat: [number, number], y: number, h: [number, number], d: [number, number], t0 = 0.1, acostado = false) {
    const a = this.az, L: Suelto[] = []; n = Math.max(3, Math.round(n * (0.4 + 0.6 * this.T.densidad))); for (let i = 0; i < n; i++) L.push({ a: [de[0] + a.s() * disp, de[1] + a.n() * disp, de[2] + a.s() * disp], b: this.calle(a.r(...av), this.lado * a.r(...lat), y), h: a.r(...h), t0: a.r(0, t0), d: a.r(...d), v: [Math.round(a.r(1, 4)), 0, Math.round(a.r(-3, 3))], r: [acostado ? Math.PI / 2 : 0, a.r(0, 6.28), 0], e: a.r(0.85, 1.2) }); return this.enjambre(o.geometria(), L);
  }
  protected enjambre(g: THREE.BufferGeometry, L: Suelto[], antes = false) { const e = new Enjambre(g, this.mc.base, L, this.T.sombras, antes); this.enj.push(e); this.grupo.add(e.m); return e; }
  protected volar(t: number) { for (const e of this.enj) e.poner(t); }
  protected suma(o: Obra) { const m = o.malla(this.mc.base, this.T.sombras); this.grupo.add(m); return m; }
  protected de(o: THREE.Object3D) { return this.mundo(o.position.x, o.position.y, o.position.z); }
}
/** camión chico: cabina y chasis, con el centro en el medio y el piso en y=0. Mira a +z */
function camioncito(o: Obra, color: number, largo: number) {
  o.caja(1, 0.24, largo, 0, 0.78, 0, 0x24282b, MET); const z = largo / 2 - 0.95; o.caja(2.3, 1.15, 1.9, 0, 1.25, z, color, PIN); o.caja(2.2, 0.95, 1.5, 0, 2.25, z - 0.15, color, PIN); o.caja(2, 0.7, 0.08, 0, 2.25, z + 0.62, 0x10181e, { rug: 0.08, met: 0.6 }); for (const s of [-1, 1]) { o.caja(0.06, 0.6, 1, s * 1.11, 2.28, z - 0.1, 0x10181e, { rug: 0.08, met: 0.6 }); o.caja(0.4, 0.2, 0.08, s * 0.82, 1.1, z + 0.97, 0xfff2cc, { em: 0.6 }); for (const q of [z - 0.1, -largo / 2 + 1.2]) o.rueda(s * 1.02, 0.5, q, 0.5, 0.32); } o.caja(2.35, 0.26, 0.2, 0, 0.62, z + 1, 0x1b1d1f, MET);
}

const TC = 0.8;
/** Carrito de la Costanera: explotan las dos garrafas, cruza dando una vuelta y llueven chorizos, pan, sillas y sombrillas */
export class Carrito extends Callejera {
  private carro: THREE.Mesh; private som: THREE.Mesh[] = []; private A: Pose; private B: Pose; private As: Pose[] = []; private Bs: Pose[] = [];
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4.6; const l = this.lado, S = this.S, cub = (this.cub = this.cubre(0.56, 28, 2)), x0 = this.X(S + 2.7), o = new Obra(), L = 5, P = 2.2, roj = 0xb8231c;
    // casa rodante: mostrador abierto a la calle, toldo, parrilla y chimenea
    o.caja(P, 0.2, L, 0, -1.15, 0, 0x2a2e30, MET); o.caja(P, 0.12, L, 0, 1.15, 0, 0xe9e2cf, PIN); o.caja(0.1, 2.3, L, (-l * P) / 2, 0, 0, 0xffffff, { rug: 0.5, caras: { px: 'l_carro', nx: 'l_carro' } }); for (const s of [-1, 1]) o.caja(P, 2.3, 0.1, 0, 0, (s * L) / 2, 0xffffff, { rug: 0.55, caras: { pz: 'l_menu', nz: 'l_menu' } }); o.caja(0.1, 1.05, L, (l * P) / 2, -0.6, 0, 0xffffff, { rug: 0.5, caras: { px: 'l_carro', nx: 'l_carro' } }); o.caja(0.6, 0.08, L - 0.2, l * (P / 2 + 0.2), -0.05, 0, 0xd9dcde, MET); o.caja(0.1, 0.36, L, (l * P) / 2, 1, 0, roj, PIN);
    o.caja(0.9, 0.3, 2.4, 0, -0.1, -0.7, 0x2b2623, MET); o.caja(0.8, 0.06, 2.2, 0, 0.06, -0.7, 0xff5a18, { em: 1.8 }); for (let i = 0; i < 11; i++) o.cil(0.06, 0.06, 0.6, 0, 0.16, -1.65 + i * 0.19, 0x8e2f1c, { rz: Math.PI / 2, seg: 6, ...MATE }); o.cil(0.16, 0.16, 1.3, -l * 0.5, 1.75, -1.2, 0x33373a, { ...MET, seg: 10 }); o.cil(0.3, 0.05, 0.25, -l * 0.5, 2.45, -1.2, 0x33373a, { ...MET, seg: 10 }); for (let i = 0; i < 8; i++) o.caja(1.5, 0.06, L / 8, l * (P / 2 + 0.7), 1.12 - 0.001 * i, ((i + 0.5) / 8 - 0.5) * L, i % 2 ? 0xf6f1e4 : roj, MATE); for (const s of [-1, 1]) { o.barra([l * (P / 2 + 1.35), 1.1, s * 2.3], [l * (P / 2), 0, s * 2.3], 0.05, 0xd9dcde, MET); for (const z of [-0.5, 0.5]) o.rueda(s * 0.98, -1.12, z, 0.38, 0.24); } this.carro = this.suma(o); const y0 = 1.55;
    // lo que queda en la vereda: pallets, tacho y conservadoras
    for (const [z, c] of [[-4, 0xd23a2a], [-4.7, 0x2f6fb5]] as const) { o.caja(0.7, 0.5, 0.5, x0, 0.25, z, c, PIN); o.caja(0.74, 0.1, 0.54, x0, 0.55, z, 0xf4f1e8, PIN); } o.cil(0.34, 0.4, 0.95, this.X(S + 2.2), 0.48, 4.6, 0x2f5d3c, { seg: 12, ...PIN }); this.suma(o);
    for (const i of [0, 1]) { const col = i ? 0xf2b81e : roj; for (let k = 0; k < 8; k++) { const g = new THREE.ConeGeometry(1.35, 0.55, 1, 1, true, (k * Math.PI) / 4, Math.PI / 4); o.geo(g, 0, 1.15, 0, k % 2 ? 0xf6f1e4 : col, MATE); } o.cil(0.035, 0.035, 2.5, 0, 0.1, 0, 0xe9ebec, { ...MET, seg: 6 }); o.cil(0.5, 0.5, 0.06, 0, -0.35, 0, 0xf4f1e8, { seg: 12, ...PIN }); const m = this.suma(o), z = i ? 6.4 : -6.4; this.som.push(m); this.As.push({ p: [this.X(S + 2.4), 1.25, z], r: [0, 0, 0] }); this.Bs.push(this.enCalle(i ? 15 : -7, l * (S + (i ? 1.6 : 3)), 0.75, i, 0.4, 1.75)); }
    this.A = { p: [x0, y0, 0], r: [0, 0, 0] }; this.B = this.enCalle(3.5, l * (S - cub + 3.1), 1.12, l * 0.95, 0, l * 1.571); this.cuerpos.push(this.carro); this.queda(this.carro, TC + 0.02); this.listo();
    // la comida: chorizos, medio pan abierto y sillas de plástico
    o.geo(new THREE.CapsuleGeometry(0.15, 0.62, 3, 7), 0, 0, 0, 0x9a3420, { rug: 0.4 }); this.tirar(o, 64, [x0, 1.6, 0], 1.2, [-12, 18], [-S * 0.6, S + 3], 0.1, [4, 12], [1.5, 2.7], 0.35, true);
    { const g = new THREE.SphereGeometry(0.42, 8, 6); g.scale(1.25, 0.5, 0.62); o.geo(g, 0, 0, 0, 0xd8a052, MATE); } this.tirar(o, 48, [x0, 1.7, 0], 1.2, [-12, 18], [-S * 0.6, S + 3], 0.14, [4, 13], [1.6, 2.9], 0.35);
    o.caja(0.5, 0.06, 0.5, 0, 0, 0, 0xf2f3f3, PIN); o.caja(0.5, 0.6, 0.06, 0, 0.32, -0.24, 0xf2f3f3, PIN); for (const x of [-0.22, 0.22]) for (const z of [-0.22, 0.22]) o.caja(0.05, 0.45, 0.05, x, -0.23, z, 0xf2f3f3, PIN); this.tirar(o, 9, [x0 + l * 1.2, 0.8, 0], 2.5, [-9, 14], [S - 2.5, S + 5], 0.26, [2.5, 7], [1.2, 2], 0.1, true);
    this.en(0, () => { const m = this.mundo(x0, 0, -2.9); this.estallido(m.x, 1, m.z, 1.2, { semilla: 701, escombros: 22, humo: 0.5 }); this.fx.brasas(m.x, 2, m.z, 110, 2.6, 9); this.fx.sonar('metal', m.x, 1, m.z, 1.3); });
    this.en(0.18, () => { const m = this.mundo(x0, 0, 1.8); this.estallido(m.x, 1.4, m.z, 0.95, { semilla: 702, escombros: 14, humo: 0.4, mudo: true }); this.fx.escombrar(LISTON, this.az, 20, m.x, 1.6, m.z, 1, 1, 2, -this.dx * l * 5, 7, -this.dz * l * 5, 8, 0.6, 0xc9a15e, 8); });
    this.en(0.3, () => { const c = this.calle(6, l * (S - cub * 0.4)), m = this.mundo(c[0], 0, c[2]); this.estallido(m.x, 0.8, m.z, 0.6, { semilla: 703, mudo: true, escombros: 6, humo: 0 }); this.fx.brasero(m.x, m.z, 1.2, 2, 5); });
    this.en(TC, () => { const m = this.de(this.carro); this.fx.polvareda(m.x, 0, m.z, 2, 12, 7, 2.4, 0.3, 0.9); this.fx.escombrar(CHAPA, this.az, 18, m.x, 1, m.z, 2, 0.5, 2, 0, 6, 0, 8, 0.6, 0xb8231c, 8); this.fx.brasas(m.x, 0.8, m.z, 90, 2, 7); this.fx.sonar('metal', m.x, 1, m.z, 1.4); this.fx.sonar('golpe', m.x, 1, m.z, 1.2); this.fx.sacudir(m.x, 0, m.z, 1); this.carro.material = this.mc.chamuscado; });
    this.pilar(0.03, -2.5, 0.85, 2.8); this.zona(2, 21, cub, 0.02, 1.0); this.pose(0);
  }
  protected override alReiniciar() { this.carro.material = this.mc.base; }
  protected override quieto(t: number, dt: number) { this.fx.humareda(...this.humo(), 0.2, 0.8, 3, dt, 0.5, 2, 2.4, 0.3); void t; }
  private humo(): P3 { const m = this.mundo(this.A.p[0] - this.lado * 0.5, 4.1, -1.2); return [m.x, m.y, m.z]; }
  protected override previa(k: number, t: number, dt: number) { this.carro.rotation.z = Math.sin(t * 43) * 0.016 * k; const m = this.mundo(this.A.p[0], 0, -2.9); this.fx.fuego(m.x, 0.8, m.z, 0.5, 1 + 2.2 * k, dt * 4, 0.3); if (this.fx.az.n() < dt * 18) this.fx.rafaga(m.x, 0.9, m.z, 24 + 30 * k, 12, 0.8); }
  protected pose(t: number) { vuelo(this.carro, this.A, this.B, t, 0, TC, 2.4, [0, 0, 0], 0.16); this.som.forEach((m, i) => vuelo(m, this.As[i], this.Bs[i], t, 0.04 + i * 0.08, 2.2 + i * 0.4, 8 + i * 2, [1, 0, 2], 0.03)); this.volar(t); }
  protected override continuo(t: number, dt: number) { if (t > 0.5) this.animarRestos(dt); }
  protected override animarRestos(dt: number) { const m = this.mundo(this.B.p[0], 0, this.B.p[2]); this.fx.fuego(m.x, 2, m.z, 1.5, 2.8, dt, 0.7); const q = this.mundo(this.A.p[0], 0, -2); this.fx.fuego(q.x, 0.4, q.z, 1, 1.8, dt, 0.5); }
}

/** Gas en las cloacas: las tapas saltan una atrás de la otra, con un chorro de fuego en cada boca, y la calle queda llena de agujeros ardiendo */
export class Cloacas extends Callejera {
  private bocas: { x: number; z: number; t: number }[] = []; private huecos: THREE.InstancedMesh; private hv = false;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4.4; const l = this.lado, S = this.S, cub = (this.cub = this.cubre(0.56, 40, 2)), o = new Obra(), a = new Azar(711), tapas: Suelto[] = [], N = 6;
    for (let i = 0; i < N; i++) { const av = -15 + i * 6.6, c = this.calle(av, l * (S - cub * (i % 2 ? 0.26 : 0.7)), 0.03), t = 0.02 + i * 0.13; this.bocas.push({ x: c[0], z: c[2], t }); tapas.push({ a: c, b: this.calle(av + a.r(3, 12), l * (S + a.r(1, 5)), 0.08), h: a.r(9, 17), t0: t, d: a.r(2, 2.8), v: [a.de([2, 3, 4]), 0, a.de([-1, 1])], r: [0, a.r(0, 6), 0] }); }
    o.cil(0.62, 0.62, 0.07, 0, 0, 0, 0x4a4d50, { ...MET, seg: 20 }); o.geo(new THREE.CircleGeometry(0.6, 20), 0, 0.04, 0, 0xffffff, { reg: 'l_tapa', rx: -Math.PI / 2, rug: 0.5, met: 0.5 }); this.enjambre(o.geometria(), tapas, true);
    // la boca abierta: anillo de asfalto quebrado y el fondo negro
    o.geo(new THREE.CircleGeometry(0.95, 18), 0, 0.035, 0, 0x050505, { rx: -Math.PI / 2, rug: 1, met: 0 }); for (let i = 0; i < 11; i++) { const g = (i / 11) * 6.283; o.geo(geoTrozo(0.55, 0.16, 0.42, 712 + i, 2, 0.4), Math.cos(g) * 1.02, 0.05, Math.sin(g) * 1.02, 0x3c3d3f, { ry: -g, rug: 0.95, met: 0 }); } this.huecos = new THREE.InstancedMesh(o.geometria(), this.mc.base, N); this.huecos.frustumCulled = false; this.huecos.receiveShadow = true; this.grupo.add(this.huecos); this.listo();
    o.geo(geoTrozo(0.75, 0.24, 0.6, 725, 2, 0.4), 0, 0, 0, 0x46484a, { rug: 0.95, met: 0 }); { const L: Suelto[] = []; for (const b of this.bocas) for (let i = 0; i < Math.round(2 + 4 * T.densidad); i++) L.push({ a: [b.x, 0, b.z], b: [b.x - l * a.r(-2, 5), 0.1, b.z + a.r(-4, 6)], h: a.r(2, 8), t0: b.t, d: a.r(0.9, 1.8), v: [2, 0, 1], r: [0, a.r(0, 6), 0], e: a.r(0.5, 1.2) }); this.enjambre(o.geometria(), L); }
    this.bocas.forEach((b, i) => this.en(b.t, () => { const m = this.mundo(b.x, 0, b.z), F = this.fx; this.estallido(m.x, 0.9, m.z, i === N - 1 ? 1 : 0.72, { semilla: 730 + i, escombros: 12, humo: 0.25, mudo: i % 2 === 1 }); for (let k = 0; k < 3; k++) F.fuego(m.x, 1.5 + k * 2.4, m.z, 0.5 + k * 0.3, 3.4, 0.2, 0.15); F.rafaga(m.x, 1, m.z, 70, 21, 1); F.polvareda(m.x, 0, m.z, 1, 9, 3, 1.8, 0.35, 0.9); F.sonar('metal', m.x, 1, m.z, 1.1); F.sacudir(m.x, 0, m.z, 0.8); if (i % 2 === 0) F.brasero(m.x, m.z, 0.8, 1.8, 6); }));
    this.pilar(0.7, 18, 0.7, 2.5); this.zona(1.5, 30, cub, 0.02, 1.1); this.pose(0);
  }
  protected override previa(k: number, t: number, dt: number) { const F = this.fx, a = F.az; for (const [i, b] of this.bocas.entries()) if (a.n() < dt * (4 + 22 * k)) { const m = this.mundo(b.x + a.s() * 0.5, 0, b.z + a.s() * 0.5); if (i % 2) F.rafaga(m.x, 0.2, m.z, 8 + 18 * k, 5 + 6 * k, 0.6); else F.polvareda(m.x, 0.1, m.z, 0.3, 2.5, 1, 0.9, 0.4, 0.9, 0.7, 0.7, 0.7); } void t; }
  protected pose(t: number) { this.volar(t); const n = this.bocas.filter((b) => t > b.t).length, v = n > 0; this.huecos.visible = v; if (!v && !this.hv) return; this.hv = v; this.bocas.forEach((b, i) => { _o.position.set(b.x, 0, b.z); _o.rotation.set(0, i, 0); _o.scale.setScalar(t > b.t ? 1 : 0.0001); _o.updateMatrix(); this.huecos.setMatrixAt(i, _o.matrix); }); this.huecos.instanceMatrix.needsUpdate = true; }
  protected override continuo(t: number, dt: number) { if (t > 0.9) this.animarRestos(dt); }
  protected override animarRestos(dt: number) { for (const i of [0, 2, 4]) { const b = this.bocas[i], m = this.mundo(b.x, 0, b.z); this.fx.fuego(m.x, 0.3, m.z, 0.4, 1.5, dt, 0.4); } }
}

const TP = 0.9, COLORES: P3[] = [[14, 2.2, 1.6], [2, 12, 3], [2.4, 5, 15], [14, 10, 2.4], [12, 3, 13], [13, 13, 13]];
/** Camión de pirotecnia: vuela la caja, el camión se tumba y durante tres segundos salen cañitas y bombas de colores para todos lados */
export class Pirotecnia extends Callejera {
  private cam: THREE.Mesh; private techo: THREE.Mesh; private pan: THREE.Mesh; private A: Pose; private B: Pose; private At: Pose; private Bt: Pose; private Ap: Pose; private Bp: Pose; private tiros: { t: number; d: number; a: P3; v: P3; c: P3 }[] = []; private tiro = 0;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4.8; const l = this.lado, S = this.S, cub = (this.cub = this.cubre(0.56, 30, 2)), x0 = this.X(S + 2.1), o = new Obra(), LC = 4.6, zc = -1.15, neg = 0x1a1550;
    camioncito(o, 0xd8a318, 7.2); o.caja(2.4, 0.14, LC, 0, 0.97, zc, 0x33373a, MET); o.caja(0.1, 2.3, LC, (-l * 2.4) / 2, 2.15, zc, 0xffffff, { rug: 0.5, caras: { px: 'l_piro', nx: 'l_piro' } }); for (const s of [-1, 1]) o.caja(2.4, 2.3, 0.1, 0, 2.15, zc + (s * LC) / 2, neg, PIN); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) o.caja(0.95, 0.62, 0.52, (j - 0.5) * 1, 1.36 + (i % 2) * 0.64, zc - 1.75 + (i >> 1) * 1.15, [0xc23a26, 0xb98a4a, 0x2b6fa8, 0xb98a4a][i % 4], MATE); this.cam = this.suma(o);
    o.caja(2.5, 0.12, LC + 0.1, 0, 0, 0, 0x6d6a78, { rug: 0.8, met: 0 }); this.techo = this.suma(o); o.caja(0.1, 2.3, LC, 0, 0, 0, 0xffffff, { rug: 0.5, caras: { px: 'l_piro', nx: 'l_piro' } }); this.pan = this.suma(o);
    this.A = { p: [x0, 0, 0], r: [0, 0, 0] }; this.B = this.enCalle(3.4, l * (S - cub + 3.55), 1.24, l * 0.5, 0, l * 1.5); this.At = { p: [x0, 3.36, zc], r: [0, 0, 0] }; this.Bt = this.enCalle(-9, l * (S + 3.5), 0.12, 0.7, 0.05, 0); this.Ap = { p: [x0 + l * 1.2, 2.15, zc], r: [0, 0, 0] }; this.Bp = this.enCalle(11, l * (S + 0.7), 0.12, 0.3, 0, 1.52);
    this.cuerpos.push(this.cam, this.pan); this.queda(this.cam, TP + 0.02); this.listo(); const a = this.az;
    o.cil(0.07, 0.07, 0.7, 0, 0, 0, 0xd23a2a, { seg: 7, ...MATE }); o.cil(0.09, 0.01, 0.2, 0, 0.45, 0, 0xf2b81e, { seg: 7, ...MATE }); o.barra([0.07, -1.1, 0], [0.07, 0, 0], 0.03, 0xc9a15e, MATE); this.tirar(o, 26, [x0, 2, zc], 1.3, [-14, 20], [-S * 0.4, S + 4], 0.08, [3, 14], [1.2, 2.4], 0.6, true);
    for (let i = 0; i < 44; i++) { const g = a.r(0, 6.283), sube = a.r(10, 30), r = a.r(3, 17); this.tiros.push({ t: 0.08 + 3.2 * (i / 44) ** 1.2, d: a.r(0.45, 0.95), a: [x0, 2.4, zc], v: [Math.cos(g) * r + l * 4, sube, Math.sin(g) * r], c: COLORES[i % 6] }); }
    this.en(0, () => { const m = this.mundo(x0, 0, zc); this.estallido(m.x, 2, m.z, 1.35, { semilla: 741, escombros: 26, humo: 0.5 }); for (const c of COLORES) this.fx.rafaga(m.x, 2.4, m.z, 60, 24, 1.3, ...c, 0.05); this.fx.sonar('explosion_grande', m.x, 2, m.z, 1.1); this.fx.sacudir(m.x, 0, m.z, 1.3); });
    this.en(0.24, () => { const c = this.calle(7, l * (S - cub * 0.4)), m = this.mundo(c[0], 0, c[2]); this.estallido(m.x, 0.8, m.z, 0.65, { semilla: 742, mudo: true, escombros: 8, humo: 0.1 }); this.fx.rafaga(m.x, 1, m.z, 90, 16, 1, 3, 12, 4, 0.05); });
    this.en(TP, () => { const m = this.de(this.cam); this.fx.polvareda(m.x, 0, m.z, 2, 12, 7, 2.4, 0.3, 0.9); this.fx.escombrar(CHAPA, this.az, 20, m.x, 1, m.z, 2, 0.5, 2, 0, 6, 0, 8, 0.7, 0xd8a318, 8); this.fx.rafaga(m.x, 1, m.z, 120, 18, 1.1, 14, 10, 2.4); this.fx.sonar('metal', m.x, 1, m.z, 1.5); this.fx.sonar('golpe', m.x, 1, m.z, 1.3); this.fx.sacudir(m.x, 0, m.z, 1); this.cam.material = this.mc.chamuscado; });
    this.pilar(0.04, zc, 0.8, 3); this.zona(2.4, 28, cub, 0.02, 1.15); this.pose(0);
  }
  protected override alReiniciar() { this.cam.material = this.mc.base; this.tiro = 0; }
  protected override previa(k: number, t: number, dt: number) { this.cam.rotation.z = Math.sin(t * 40) * 0.012 * k; this.techo.position.y = 3.36 + Math.abs(Math.sin(t * 37)) * 0.09 * k; const a = this.fx.az; if (a.n() < dt * (6 + 26 * k)) { const m = this.mundo(this.A.p[0], 3.2, this.At.p[2] + a.s() * 2); this.fx.rafaga(m.x, m.y, m.z, 14 + 26 * k, 11, 0.8, ...COLORES[Math.floor(a.n() * 5.99)]); } }
  protected pose(t: number) { vuelo(this.cam, this.A, this.B, t, 0, TP, 1.5, [0, 0, 0], 0.12); vuelo(this.techo, this.At, this.Bt, t, 0, 1.9, 9, [1, 0, 2], 0.03); vuelo(this.pan, this.Ap, this.Bp, t, 0, 1.0, 3.4, [0, 1, 1], 0.05); this.volar(t); }
  protected override continuo(t: number, dt: number) {
    const F = this.fx, a = F.az; if (!F.callado) { const vis = Math.hypot(F.cam.x - this.ox, F.cam.z - this.oz) < 260; for (const q of this.tiros) { const u = t - q.t; if (u < 0 || u - dt > q.d) continue; const p = this.mundo(q.a[0] + q.v[0] * u, q.a[1] + q.v[1] * u - 9 * u * u, q.a[2] + q.v[2] * u), y = Math.max(0.8, p.y); if (u >= q.d) { F.rafaga(p.x, y, p.z, vis ? 80 : 40, 15, 1.2, ...q.c, 0.055, 0); if (this.tiro++ % 5 === 0) F.sonar('explosion', p.x, y, p.z, 0.35); } else if (vis) for (let i = 0; i < 2; i++) F.chis.emitir(p.x, y + this.oy, p.z, a.s(), a.s(), a.s(), a.r(0.25, 0.5), q.c[0], q.c[1], q.c[2], 0.05); } }
    if (t > 0.6) this.animarRestos(dt);
  }
  protected override animarRestos(dt: number) { const m = this.mundo(this.B.p[0], 0, this.B.p[2] - 1.5); this.fx.fuego(m.x, 2, m.z, 1.6, 3, dt, 0.7); if (this.fx.az.n() < dt * 2.5) this.fx.rafaga(m.x, 2, m.z, 30, 13, 1, ...COLORES[Math.floor(this.fx.az.n() * 5.99)]); }
}

const TA = 1.02;
/** Caño maestro: la calle se hincha, revienta, un chorro de veinte metros levanta el asfalto en pedazos y revolea el caño nuevo que esperaba en la vereda */
export class CanoMaestro extends Callejera {
  private cano: THREE.Mesh; private losa: THREE.Mesh; private A: Pose; private B: Pose; private Al: Pose; private Bl: Pose; private boca: THREE.Mesh; private c: P3; private foco: P3;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4.6; const l = this.lado, S = this.S, cub = (this.cub = this.cubre(0.56, 28, 1.5)), o = new Obra(), a = new Azar(751), az = 0x2467a6, c = (this.c = this.calle(0, l * (S - cub * 0.45), 0)), X = this.X(S + 2.4);
    // obra en la vereda: cartel, vallas, tierra y el caño nuevo sobre dos tacos
    o.caja(3.4, 1.1, 0.08, X, 1.75, -6.4, 0xffffff, { rug: 0.6, caras: { pz: 'l_agua', nz: 'l_agua' } }); for (const s of [-1.4, 1.4]) o.caja(0.1, 2.3, 0.1, X + s, 1.15, -6.32, 0x8b979c, MET); for (const z of [-4.6, 4.6]) for (let i = 0; i < 6; i++) o.caja(0.42, 0.24, 0.06, X - 1.05 + i * 0.42, 0.85, z, i % 2 ? 0xf4f1e8 : 0xe0541c, PIN); for (const z of [-4.6, 4.6]) for (const s of [-1, 1]) o.caja(0.07, 0.9, 0.4, X + s, 0.45, z, 0x33373a, MET); o.geo(geoTrozo(2.4, 1.3, 2.6, 752, 3, 0.4), this.X(S + 5), 0.4, 3, 0x7a5c3c, MATE); for (const z of [-1.8, 1.8]) o.caja(1.2, 0.22, 0.25, X, 0.11, z, 0x8c6a42, MATE); this.suma(o);
    const R = 0.62; o.cil(R, R, 6.4, 0, 0, 0, az, { rx: Math.PI / 2, seg: 20, abierto: true, rug: 0.4, met: 0.35 }); o.cil(R - 0.08, R - 0.08, 6.38, 0, 0, 0, 0x14181b, { rx: Math.PI / 2, seg: 20, abierto: true, rug: 0.8 }); for (const z of [-3.1, 3.1]) o.geo(new THREE.TorusGeometry(R + 0.03, 0.09, 6, 20), 0, 0, z, 0x1a4d80, PIN); this.cano = this.suma(o);
    o.geo(geoTrozo(3.4, 0.4, 2.8, 753, 3, 0.35), 0, 0, 0, 0x4b4d4f, { rug: 0.95, met: 0 }); o.geo(geoTrozo(3.1, 0.22, 2.5, 754, 3, 0.3), 0, -0.26, 0, 0x9d978b, MATE); this.losa = this.suma(o); o.geo(new THREE.CircleGeometry(2, 16), 0, 0, 0, 0x0c1014, { rx: -Math.PI / 2, rug: 0.08, met: 0.4 }); for (let i = 0; i < 14; i++) { const g = (i / 14) * 6.283; o.geo(geoTrozo(1, 0.2, 0.7, 760 + i, 2, 0.4), Math.cos(g) * 2.1, 0.02, Math.sin(g) * 2.1, 0x46484a, { ry: -g, rz: 0.16, rug: 0.95, met: 0 }); } this.boca = this.suma(o); this.boca.position.set(c[0], 0.05, c[2]);
    this.A = { p: [X, 0.86, 0], r: [0, 0, 0] }; this.B = this.enCalle(5, l * (S - cub + 3.2), R + 0.04, -l * 0.34, 0, 0); this.Al = { p: [c[0], -0.6, c[2] - 1], r: [0, 0, 0] }; this.Bl = this.enCalle(-3.4, l * (S - 1.9), 0.72, l * 0.5, -0.5, l * 0.1); this.cuerpos.push(this.cano, this.losa); this.queda(this.cano, TA + 0.02); this.queda(this.losa, 0.96); this.listo(); this.foco = [c[0], 0, c[2]];
    o.geo(geoTrozo(1.3, 0.3, 1.1, 780, 2, 0.4), 0, 0, 0, 0x46484a, { rug: 0.95, met: 0 }); { const L: Suelto[] = []; for (let i = 0; i < Math.round(10 + 16 * T.densidad); i++) L.push({ a: [c[0] + a.s() * 1.6, 0, c[2] + a.s() * 2.4], b: this.calle(a.r(-11, 14), l * a.r(S + 0.6, S + 7), 0.14), h: a.r(5, 15), t0: a.r(0, 0.16), d: a.r(1.5, 2.6), v: [a.de([1, 2, 3]), 0, a.de([-1, 1, 2])], r: [a.s() * 0.2, a.r(0, 6), 0], e: a.r(0.5, 1.15) }); this.enjambre(o.geometria(), L); }
    this.en(0, () => { const m = this.mundo(...this.foco), F = this.fx; F.agua(m.x, 0.4, m.z, 1, 26, 25, 2.6); F.agua(m.x, 0.6, m.z, 1.8, 12, 11, 3.2); this.estallido(m.x, 0.8, m.z, 0.5, { semilla: 751, escombros: 26, humo: 0.1 }); F.polvareda(m.x, 0, m.z, 3, 14, 9, 2.6, 0.35, 1); F.escombrar(CASCOTE, this.az, 60, m.x, 0.8, m.z, 2.4, 0.4, 2.4, 0, 14, 0, 8, 0.6, 0x4b4d4f, 9); F.sonar('agua', m.x, 1, m.z, 1.8); F.sonar('derrumbe', m.x, 1, m.z, 1.3); F.sonar('golpe', m.x, 1, m.z, 1.4); F.sacudir(m.x, 0, m.z, 1.3); });
    this.en(0.3, () => { const p = this.calle(8, l * (S - cub * 0.5)), m = this.mundo(p[0], 0, p[2]); this.fx.agua(m.x, 0.3, m.z, 1, 9, 13, 2.4); this.fx.escombrar(CASCOTE, this.az, 24, m.x, 0.6, m.z, 1.5, 0.4, 1.5, 0, 9, 0, 6, 0.5, 0x4b4d4f, 8); this.fx.sacudir(m.x, 0, m.z, 0.8); });
    this.en(TA, () => { const m = this.de(this.cano); this.fx.sonar('metal', m.x, 1, m.z, 1.7); this.fx.sonar('golpe', m.x, 1, m.z, 1.2); this.fx.agua(m.x, 0.4, m.z, 1.4, 6, 6, 2.6); this.fx.rafaga(m.x, 0.5, m.z, 60, 13, 0.8); this.fx.sacudir(m.x, 0, m.z, 1); });
    this.zona(1.8, 26, cub, 0.02, 1.15); this.pose(0);
  }
  protected override previa(k: number, t: number, dt: number) { const F = this.fx, a = F.az, m = this.mundo(this.c[0] + a.s() * 2.4, 0, this.c[2] + a.s() * 3); if (a.n() < dt * (10 + 40 * k)) F.agua(m.x, 0.1, m.z, 0.5, 1, 3 + 8 * k, 1.2); if (a.n() < dt * 14 * k) F.escombrar(CASCOTE, a, 3, m.x, 0.1, m.z, 0.5, 0.1, 0.5, 0, 3, 0, 2, 0.3, 0x4b4d4f, 4); this.losa.visible = k > 0.3; this.losa.position.y = this.Al.p[1] + 0.55 * k * k + Math.sin(t * 33) * 0.02 * k; }
  protected override quieto() { this.alEje(this.losa, this.Al); }
  protected pose(t: number) { this.boca.visible = this.losa.visible = t > 0; if (t <= 0) this.quieto(); else vuelo(this.losa, this.Al, this.Bl, t, 0, 0.94, 3.6, [1, 0, 0], 0.05); vuelo(this.cano, this.A, this.B, t, 0.06, TA - 0.06, 4.6, [0, 1, 0], 0.08); this.volar(t); }
  private chorro(dt: number, alto: number) { const F = this.fx, m = this.mundo(...this.foco); if (F.az.n() < dt * 13) F.agua(m.x, 0.3, m.z, 0.5, 1, alto, 1.7); }
  protected override continuo(t: number, dt: number) { this.chorro(dt, 21 * (1 - tramo(t, 1.4, 4.4)) + 7);  }
  protected override animarRestos(dt: number) { this.chorro(dt * 0.7, 7); }
}

/** Pajonal de la Reserva: el gas del bañado se prende y una pared de fuego sale de las cortaderas y barre media huella. No queda nada en el camino, sólo pasto negro humeando */
export class Pajonal extends Callejera {
  private mata: THREE.InstancedMesh; private seco: THREE.Material; private L: { x: number; y: number; z: number; e: number; g: number; lat: number }[] = []; private sc = NaN;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4; const l = this.lado, S = this.S, cub = (this.cub = this.cubre(0.54, 40, 1)), o = new Obra(), a = this.az, n = Math.round(34 + 46 * T.densidad);
    // cortadera: penacho de hojas arqueadas y plumeros
    for (let i = 0; i < 20; i++) { const g = (i / 20) * 6.283 + a.s() * 0.2, r = a.r(0.5, 1), h = a.r(0.9, 1.5), q = new THREE.PlaneGeometry(0.09, 1, 1, 3), p = q.attributes.position; for (let k = 0; k < p.count; k++) { const v = p.getY(k) + 0.5; p.setXYZ(k, p.getX(k) * (1 - v * 0.8), h * (v - 0.35 * v * v * v), r * v * v); } q.computeVertexNormals(); o.geo(q, 0, 0, 0, i % 3 ? 0x8f8a45 : 0xb5a45c, { ry: g, ...MATE }); } for (let i = 0; i < 6; i++) { const g = i * 1.05 + a.s() * 0.3, r = a.r(0.15, 0.5), h = a.r(1.8, 2.7); o.barra([0, 0, 0], [Math.cos(g) * r, h, Math.sin(g) * r], 0.03, 0xb5a45c, MATE); /* plumero: huso finito, no cono */ o.cil(0.015, 0.07, 0.26, Math.cos(g) * r, h + 0.05, Math.sin(g) * r, 0xe8cf94, { seg: 6, ...MATE }); o.cil(0.07, 0.008, 0.62, Math.cos(g) * r, h + 0.48, Math.sin(g) * r, 0xf0dba6, { seg: 6, ...MATE }); }
    const geo = o.geometria(); this.mata = new THREE.InstancedMesh(geo, this.mc.base, n); this.mata.frustumCulled = false; this.mata.castShadow = false; this.mata.receiveShadow = true; this.grupo.add(this.mata); this.seco = this.mc.chamuscado; for (let i = 0; i < n; i++) { const lat = S + 1 + a.n() ** 1.4 * 6.5, c = this.calle(a.r(-19, 21), l * lat, 0); this.L.push({ x: c[0], y: c[1] - 0.05, z: c[2], e: a.r(0.8, 1.35), g: a.r(0, 6.28), lat }); } this.listo();
    { const g = new THREE.PlaneGeometry(0.1, 0.9); o.geo(g, 0, 0, 0, 0xffa030, { em: 1.5 }); o.geo(new THREE.PlaneGeometry(0.1, 0.8), 0.1, 0, 0, 0xc98a3a, { ry: 1, em: 0.6 }); this.tirar(o, 40, [this.X(S + 3), 0.8, 0], 2, [-20, 22], [-S * 0.5, S + 6], 0.03, [5, 13], [1.8, 3.4], 0.7, true); }
    for (let i = 0; i < 6; i++) this.en(0.02 + i * 0.11, () => { const c = this.calle(-15 + i * 6.4, l * (S + 2.6 - (i % 2) * 1.6)), m = this.mundo(c[0], 0, c[2]); this.estallido(m.x, 1, m.z, 0.85, { semilla: 790 + i, escombros: 4, humo: 0.35, mudo: i % 3 > 0 }); this.fx.brasas(m.x, 1.5, m.z, 46, 2.4, 9); if (!i) this.fx.sacudir(m.x, 0, m.z, 0.9); if (i % 2 === 0) this.fx.brasero(m.x, m.z, 1.4, 2.4, 7); });
    this.en(0.3, () => { for (const av of [-10, 0, 10]) { const c = this.calle(av, l * (S - cub * 0.5)), m = this.mundo(c[0], 0, c[2]); this.fx.escombrar(CASCOTE, this.az, 14, m.x, 0.4, m.z, 2, 0.2, 2, -this.dx * l * 3, 6, -this.dz * l * 3, 5, 0.35, 0x3d2c1c, 6); } });
    this.pilar(0.1, -12, 0.8, 4); this.pilar(0.45, 13, 0.8, 4); this.zona(1, 30, cub, 0.04, 1.0); this.pose(0);
  }
  protected override alReiniciar() { this.mata.material = this.mc.base; this.sc = NaN; }
  protected override previa(k: number, t: number, dt: number) { const F = this.fx, a = F.az; for (let i = 0; i < 2; i++) { const c = this.calle(-17 + a.n() * 36 * Math.max(0.25, k), this.lado * (this.S + a.r(2, 6))), m = this.mundo(c[0], 0, c[2]); F.fuego(m.x, 0.5, m.z, 0.8, 1 + 2 * k, dt * 5 * k, 0.4); } if (a.n() < dt * 14) { const c = this.calle(a.r(-15, 17), this.lado * (this.S + a.r(1, 5))), m = this.mundo(c[0], 0, c[2]); F.brasas(m.x, 1, m.z, 10, 1, 4); } void t; }
  protected pose(t: number) { const q = t <= 0 ? 0 : tramo(t, 0.15, 1.3); if (q !== this.sc) { this.sc = q; for (const [i, s] of this.L.entries()) { _o.position.set(s.x, s.y, s.z); _o.rotation.set(0, s.g, 0); _o.scale.set(s.e * (1 - 0.35 * q), s.e * (1 - 0.68 * q), s.e * (1 - 0.35 * q)); _o.updateMatrix(); this.mata.setMatrixAt(i, _o.matrix); } this.mata.instanceMatrix.needsUpdate = true; } this.volar(t); }
  protected override continuo(t: number, dt: number) {
    const F = this.fx, l = this.lado; if (t > 0.5) this.mata.material = this.seco; if (t < 1.25) { const f = tramo(t, 0, 0.5), lat = this.S + 5 - f * (this.cub + 3.4), alto = 1 - tramo(t, 0.75, 1.25); for (let i = 0; i < 7; i++) { const c = this.calle(-16 + i * 5.6, l * (lat + (i % 2) * 1.4)), m = this.mundo(c[0], 0, c[2]); F.fuego(m.x, 0.9, m.z, 1.5, 1.6 + 3.4 * alto, dt * 5, 0.15); } } if (t > 0.6) this.animarRestos(dt);
  }
  protected override animarRestos(dt: number) { for (const [av, f] of [[-11, 3], [3, 4.4], [14, 2.6]]) { const c = this.calle(av, this.lado * (this.S + f)), m = this.mundo(c[0], 0, c[2]); this.fx.fuego(m.x, 0.4, m.z, 1.3, 1.7, dt, 0.7); } }
}

const TT = 0.86, NS = 30;
/** Transformador de la vereda: revienta con un fogonazo azul, cae ardiendo a la calle y el cable cortado queda dando latigazos sobre la mano */
export class Transformador extends Callejera {
  private tra: THREE.Mesh; private cable: THREE.InstancedMesh; private A: Pose; private B: Pose; private top: P3; private pts: THREE.Vector3[] = Array.from({ length: NS + 1 }, () => new THREE.Vector3()); private cQ = new THREE.Quaternion(); private cZ = new THREE.Vector3(0, 0, 1); private cD = new THREE.Vector3(); private cM = new THREE.Matrix4(); private cS = new THREE.Vector3(); private cP = new THREE.Vector3();
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4.4; const l = this.lado, S = this.S, cub = (this.cub = this.cubre(0.56, 28, 2)), o = new Obra(), X = this.X(S + 2), gr = 0x7d878c, H = 8.6;
    for (const z of [-1.5, 1.5]) { o.cil(0.2, 0.14, H + 1, X, (H + 1) / 2, z, 0xb8b4aa, { reg: 'l_asfalto', seg: 10, ...MATE }); o.caja(0.6, 0.12, 0.12, X, H + 0.7, z, 0x6b5136, MATE); for (const x of [-0.5, 0, 0.5]) o.cil(0.07, 0.04, 0.3, X + x * 0.55, H + 0.92, z, 0x7a2f1c, { seg: 8, rug: 0.2 }); } for (const y of [4.6, H + 0.2]) for (const s of [-0.22, 0.22]) o.caja(0.12, 0.16, 3.6, X + s, y, 0, 0x59636a, MET); o.caja(1.5, 0.1, 2.4, X, 4.72, 0, 0x59636a, MET); o.caja(0.05, 0.9, 0.9, X + l * 0.22, 2.6, -1.5, 0xffffff, { caras: { px: 'l_trafo', nx: 'l_trafo' }, em: 0.1 }); this.suma(o);
    o.caja(1.15, 1.6, 1.6, 0, 0, 0, gr, PIN); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) o.caja(0.28, 1.2, 0.05, s * 0.7, -0.05, -0.68 + i * 0.17, 0x6b757a, PIN); o.caja(1.25, 0.12, 1.7, 0, 0.84, 0, 0x6b757a, PIN); for (const z of [-0.5, 0, 0.5]) { o.cil(0.12, 0.06, 0.5, 0, 1.12, z, 0x7a2f1c, { seg: 8, rug: 0.2 }); } o.cil(0.24, 0.24, 1.1, 0.1, 1.15, 0.0, gr, { rx: Math.PI / 2, seg: 12, ...PIN }); o.caja(0.04, 0.8, 0.8, l * 0.86, 0, 0, 0xffffff, { caras: { px: 'l_trafo', nx: 'l_trafo' } }); this.tra = this.suma(o);
    o.caja(0.14, 0.14, 1, 0, 0, 0, 0x17191b, { rug: 0.6, met: 0.3 }); this.cable = new THREE.InstancedMesh(o.geometria(), this.mc.base, NS); this.cable.frustumCulled = false; this.grupo.add(this.cable); this.top = [X, H + 1, 1.5]; this.A = { p: [X, 5.6, 0], r: [0, 0, 0] }; this.B = this.enCalle(-1.2, l * (S - cub + 2.4), 0.72, l * 0.5, 0, l * 1.5); this.cuerpos.push(this.tra); this.queda(this.tra, TT + 0.02); this.listo();
    this.en(0, () => { const m = this.mundo(X, 6, 0), F = this.fx; F.explosion(m.x, 6, m.z, 0.9, { semilla: 801, aire: true, humo: 0.5, escombros: 16 }); F.rafaga(m.x, 6.5, m.z, 200, 24, 1.1, 5, 9, 18, 0.05); F.sonar('metal', m.x, 5, m.z, 1.5); F.sacudir(m.x, 0, m.z, 1.1); });
    this.en(0.34, () => { const c = this.calle(9, l * (S - cub * 0.5)), m = this.mundo(c[0], 0, c[2]); this.estallido(m.x, 0.7, m.z, 0.5, { semilla: 802, escombros: 10, humo: 0.1, mudo: true }); this.fx.rafaga(m.x, 0.6, m.z, 150, 20, 0.9, 5, 9, 18, 0.05); });
    this.en(TT, () => { const m = this.de(this.tra), F = this.fx; this.estallido(m.x, 0.9, m.z, 0.9, { semilla: 803, escombros: 20, humo: 0.4 }); F.brasero(m.x, m.z, 2, 2.6, 8); F.rafaga(m.x, 0.8, m.z, 160, 19, 1, 6, 10, 18); F.escombrar(CHAPA, this.az, 16, m.x, 1, m.z, 1, 0.5, 1, 0, 7, 0, 8, 0.5, gr, 8); F.escombrar(VIDRIO, this.az, 18, m.x, 1, m.z, 1, 0.5, 1, 0, 6, 0, 7, 0.25, 0x7a2f1c, 7); F.sonar('golpe', m.x, 1, m.z, 1.5); F.sonar('metal', m.x, 1, m.z, 1.2); F.sacudir(m.x, 0, m.z, 1.1); this.tra.material = this.mc.chamuscado; });
    this.zona(2.4, 26, cub, 0.12, 1.1); this.pose(0);
  }
  protected override alReiniciar() { this.tra.material = this.mc.base; }
  protected override previa(k: number, t: number, dt: number) { this.tra.rotation.z = Math.sin(t * 60) * 0.01 * k; const F = this.fx, a = F.az, m = this.mundo(this.A.p[0] + a.s() * 0.5, 6.6 + a.n() * 2.6, a.s() * 1.4); if (a.n() < dt * (14 + 30 * k)) F.rafaga(m.x, m.y, m.z, 18 + 34 * k, 10, 0.7, 5, 9, 18); if (k > 0.4 && a.n() < dt * 9) F.luz(m.x, 7, m.z, 1.6, 0.12); }
  /** el cable: colgado de poste a poste hasta el estallido; después la punta suelta barre su mano y se queda quieta en el piso */
  private tender(t: number) {
    const [X, H, Z] = this.top, P = this.pts, viva = 1 - tramo(t, 1.5, 3.4), w = t * 13, punta = this.calle(4 + 5 * Math.sin(w * 0.55) * viva, this.lado * (this.S - this.cub * (0.52 + 0.32 * Math.sin(w * 0.8) * viva)), 0.12), pega = lin(t, 0, 0.3);
    for (let i = 0; i <= NS; i++) { const u = i / NS; if (t <= 0) P[i].set(X, H - 1.1 * 4 * u * (1 - u), Z - 3 * u); else { const cae = Math.min(1, u * 1.9), y = H * (1 - cae) ** 1.6 + 0.08, x = X + (punta[0] - X) * u ** 0.85, z = Z + (punta[2] - Z) * u, la = Math.sin(u * 9 - w) * viva * u; P[i].set(X + (x - X) * pega, Math.max(0.07, H + (y - H) * pega + Math.abs(la) * 2.4 * u), Z - 3 * u * (1 - pega) + (z - Z) * pega + la * 1.7); } }
    for (let i = 0; i < NS; i++) { this.cD.copy(P[i + 1]).sub(P[i]); const L = Math.max(0.001, this.cD.length()); this.cQ.setFromUnitVectors(this.cZ, this.cD.divideScalar(L)); this.cP.copy(P[i]).add(P[i + 1]).multiplyScalar(0.5); this.cable.setMatrixAt(i, this.cM.compose(this.cP, this.cQ, this.cS.set(1, 1, L * 1.06))); } this.cable.instanceMatrix.needsUpdate = true;
  }
  protected pose(t: number) { vuelo(this.tra, this.A, this.B, t, 0, TT, 1.6, [0, 0, 0], 0.12); if (t < 3.5 || !this.fija) this.tender(Math.min(t, 3.5)); this.fija = t >= 3.5; } private fija = false;
  private chispa(n: number) { const p = this.pts[NS], m = this.mundo(p.x, p.y, p.z); this.fx.rafaga(m.x, 0.3, m.z, n, 14, 0.7, 5, 9, 18, 0.045); }
  protected override continuo(t: number, dt: number) { const v = 1 - tramo(t, 1.5, 3.4); if (this.fx.az.n() < dt * (4 + 34 * v)) { this.chispa(30); if (v > 0.5) { const p = this.pts[NS], m = this.mundo(p.x, p.y, p.z); this.fx.luz(m.x, 1, m.z, 1.4, 0.1); } } if (t > TT) this.animarRestos(dt); }
  protected override animarRestos(dt: number) { const m = this.mundo(this.B.p[0], 0, this.B.p[2]); this.fx.fuego(m.x, 1.2, m.z, 1.2, 2.4, dt, 0.8); if (this.fx.az.n() < dt * 2) this.chispa(24); }
}

/** Reparto de cerveza: revienta el tubo de gas y los barriles salen como cañonazos, pican en la calle y estallan en espuma */
export class Barriles extends Callejera {
  private pegan: { p: P3; t: number }[] = []; private vuelan: Suelto[] = []; private pal: THREE.Mesh;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4.2; const l = this.lado, S = this.S, cub = (this.cub = this.cubre(0.56, 34, 2)), o = new Obra(), a = this.az, X = this.X(S + 2.1), R = 0.4, H = 1;
    // pila de barriles sobre tarimas, con la heladera de la marca y el tubo de gas
    for (const z of [-1.5, 0, 1.5]) for (let i = 0; i < 5; i++) o.caja(0.24, 0.05, 1.3, X + (i - 2) * 0.33, 0.16, z, 0x9a7546, MATE); this.pal = this.suma(o); o.caja(1.1, 2.1, 1.3, this.X(S + 2.4), 1.05, -3.3, 0xffffff, { rug: 0.4, em: 0.25, caras: { px: 'l_cerv', nx: 'l_cerv', pz: 'l_cerv', nz: 'l_cerv' } }); for (const s of [-1, 1]) o.caja(0.08, 1.9, 0.08, X + s * 0.9, 0.95, 3.3, 0x33373a, MET); o.caja(1.9, 0.9, 0.08, X, 1.6, 3.3, 0xffffff, { caras: { pz: 'l_cerv', nz: 'l_cerv' }, rug: 0.5 }); this.suma(o);
    o.cil(R, R, H, 0, 0, 0, 0xc3c8cb, { ...MET, seg: 14 }); for (const y of [-H * 0.3, H * 0.3]) o.cil(R + 0.035, R + 0.035, 0.08, 0, y, 0, 0x9ea4a8, { ...MET, seg: 14 }); for (const y of [-H / 2, H / 2]) o.cil(R + 0.02, R + 0.02, 0.1, 0, y, 0, 0xb3261e, { seg: 14, ...PIN }); const L: Suelto[] = []; for (let c = 0; c < 2; c++) for (let j = 0; j < 5; j++) for (let i = 0; i < 2; i++) { const n = L.length, va = n % 3 !== 2, t0 = 0.02 + ((n * 7) % 18) * 0.035, d = va ? a.r(0.42, 0.6) : a.r(1.4, 2.2); const b = va ? this.calle(-13 + ((n * 11) % 20) * 1.55, l * (S - cub * a.r(0.12, 0.8)), R) : this.calle(a.r(-14, 16), l * (S + a.r(2, 6)), R); L.push({ a: [X + (i - 0.5) * 0.82, 0.68 + c * 0.96, (j - 2) * 0.84], b, h: va ? a.r(0.8, 2.6) : a.r(6, 13), t0, d, v: [va ? 2 : 3, 0, 1], r: [Math.PI / 2, a.r(0, 6), 0] }); }
    // los que pegan en la calle siguen de largo hacia el cordón: no queda nada en la mano
    for (const q of L) if (q.d < 1) this.pegan.push({ p: q.b, t: q.t0 + q.d }); this.vuelan = L; this.enjambre(o.geometria(), L, true); this.listo(); const seg: Suelto[] = []; o.geo(geoTrozo(0.6, 0.5, 0.1, 811, 2, 0.4), 0, 0, 0, 0xc3c8cb, MET); for (const q of this.pegan) for (let i = 0; i < 2; i++) seg.push({ a: q.p, b: this.calle(a.r(-15, 20), l * (S + a.r(0.5, 4)), 0.08), h: a.r(1.5, 5), t0: q.t, d: a.r(0.7, 1.3), v: [3, 0, 2], r: [0, a.r(0, 6), 0], e: a.r(0.7, 1.3) }); this.enjambre(o.geometria(), seg);
    this.en(0, () => { const m = this.mundo(X, 0, 0); this.estallido(m.x, 1.2, m.z, 0.8, { semilla: 811, escombros: 16, humo: 0.35 }); this.espuma(X, 0, 26, 13); this.fx.escombrar(LISTON, this.az, 26, m.x, 0.6, m.z, 1, 0.4, 2, 0, 8, 0, 8, 0.6, 0x9a7546, 8); this.fx.sonar('metal', m.x, 1, m.z, 1.5); this.fx.sacudir(m.x, 0, m.z, 1); });
    this.pegan.sort((p, q) => p.t - q.t).forEach((q, i) => this.en(q.t, () => { const m = this.mundo(...q.p); this.espuma(q.p[0], q.p[2], 9, 9); if (i % 5 === 0) this.estallido(m.x, 0.7, m.z, 0.42, { semilla: 812 + i, escombros: 6, humo: 0, mudo: i > 0 }); this.fx.rafaga(m.x, 0.5, m.z, 30, 13, 0.6); this.fx.escombrar(CHAPA, this.az, 5, m.x, 0.6, m.z, 0.4, 0.3, 0.4, 0, 6, 0, 8, 0.45, 0xc3c8cb, 7); this.fx.sonar('metal', m.x, 1, m.z, 0.9); this.fx.sacudir(m.x, 0, m.z, 0.5); }));
    this.zona(2, 24, cub, 0.12, 0.8); this.pose(0);
  }
  private espuma(x: number, z: number, n: number, vel: number) { const m = this.mundo(x, 0, z); this.fx.agua(m.x, 0.6, m.z, 0.8, n, vel, 2.6); this.fx.polvareda(m.x, 0.3, m.z, 0.7, vel * 0.7, 3, 1.5, 0.55, 0.9, 0.95, 0.9, 0.78); }
  protected override alReiniciar() { this.pal.visible = true; }
  protected override previa(k: number, t: number, dt: number) { const F = this.fx, a = F.az, p = this.pal.position; p.x = Math.sin(t * 47) * 0.02 * k; if (a.n() < dt * (8 + 30 * k)) { const m = this.mundo(this.X(this.S + 2.1) + a.s() * 0.6, 0, a.s() * 1.8); F.agua(m.x, 1 + a.n(), m.z, 0.2, 1, 5 + 5 * k, 1); } if (a.n() < dt * 10) { const m = this.mundo(this.X(this.S + 2.1), 0, 2.2); F.rafaga(m.x, 1.2, m.z, 22, 10, 0.6); } }
  /** el barril que pega en la calle se abre ahí mismo: desaparece en la espuma y siguen las chapas */
  protected pose(t: number) { if (t <= 0) this.pal.position.x = 0; for (const q of this.vuelan) if (q.d < 1) q.e = t > q.t0 + q.d ? 0.0001 : 1; this.volar(t); this.pal.visible = t <= 0.05; }
  protected override continuo(t: number, dt: number) { if (t > 0.6) this.animarRestos(dt); }
  protected override animarRestos(dt: number) { const m = this.mundo(this.X(this.S + 2.1), 0, 0); this.fx.fuego(m.x, 0.5, m.z, 1.2, 1.9, dt, 0.5); }
}

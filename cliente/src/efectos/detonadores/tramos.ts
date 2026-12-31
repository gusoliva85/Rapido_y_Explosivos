// Trampas de los tramos que abre una SÚPER: adentro de la torre acostada, sobre el muelle, en la cubierta, en la bodega y del otro lado del dique.
// Mismas reglas que las de la vuelta (avisan, caen de un solo lado, dejan carril libre), pero ninguna se repite con aquellas.
// El grupo queda en el eje de la calzada mirando hacia adelante: z local = avance, x local = −lateral.
import * as THREE from 'three';
import type { DefDetonador } from '../../nucleo/tipos';
import { Obra } from '../modelado';
import { Base, vuelo, type Pose, type Taller } from './base';
import { CASCOTE, CHAPA, LISTON, VIDRIO } from '../fx';
import { geoTrozo } from '../escombros';
import { Azar, lin, tramo } from '../azar';
import { reticulado } from './estructuras';

const HO = { reg: 'hormigon', rug: 0.9, met: 0 }, NEG = 0x1b1d1f;
export abstract class DeTramo extends Base {
  constructor(def: DefDetonador, T: Taller) { super(def, T); this.grupo.position.set(this.ox, this.oy, this.oz); this.grupo.rotation.y = Math.atan2(this.tx, this.tz); }
  protected alEje(o: THREE.Object3D, p: Pose) { o.position.set(...p.p); o.rotation.set(...p.r); }
  protected listo() { this.T.fx.ctx.escena.add(this.grupo); }
  /** el estallido que lo suelta, el golpe contra la calzada y el fuego que queda */
  protected cae(o: THREE.Object3D, t: number, choca: number) { this.cuerpos.push(o); this.queda(o, choca); void t; }
}

/** Torre acostada: un pedazo de losa del techo cuelga de los hierros, se corta y se planta sobre media calzada */
/** segundo en que la losa que `seDeshace` termina de hacerse cascotes: justo cuando deja de ser letal */
const ROTA = 0.98;
export class Losa extends DeTramo {
  protected override deLaSuper = true; private losa: THREE.Mesh; private resto: THREE.Mesh; private hierros: THREE.Mesh; private A: Pose; private B: Pose; private A2: Pose; private B2: Pose; private c: number;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 3.8; this.galibo = 7.1; const l = this.lado, cub = this.cubre(0.44, 26), c = (this.c = l * (this.semi - cub / 2)), o = new Obra(), a = new Azar(61), W = cub - 1.2;
    o.caja(W, 0.55, 7.6, 0, 0, 0, 0xd2ccc0, HO); o.geo(geoTrozo(W * 0.7, 0.7, 2.4, 71, 3, 0.4), 0.3, 0, 4, 0xcfc8ba, HO); o.geo(geoTrozo(W * 0.8, 0.7, 2, 72, 3, 0.4), -0.2, 0, -4, 0xcfc8ba, HO); o.caja(W * 0.9, 0.04, 7, 0, 0.3, 0, 0x8a5a34, { reg: 'madera', rug: 0.7 }); o.caja(0.16, 1.1, 5.2, W / 2 - 0.5, 0.7, -0.6, 0xe9dcc0, { rug: 0.9 }); for (let i = 0; i < 14; i++) { const x = (i / 13 - 0.5) * W; o.barra([x, 0, 4.6], [x + a.s() * 0.5, a.r(-0.5, 0.9), 5.6 + a.n()], 0.06, 0x6a3a22, { met: 0.5 }); }
    this.losa = o.malla(this.mats.base, T.sombras); o.geo(geoTrozo(2.2, 1.3, 1.9, 73, 3, 0.45), 0, 0, 0, 0xcfc8ba, HO); for (let i = 0; i < 5; i++) o.barra([0, 0, 0], [a.s() * 1.4, a.r(0.6, 1.5), a.s() * 1.4], 0.06, 0x6a3a22, { met: 0.5 }); this.resto = o.malla(this.mats.base, T.sombras);
    for (const x of [-W * 0.4, 0, W * 0.4]) for (const z of [-3, 0.4, 3.2]) { o.barra([-c + x, 7.65, z], [-c + x * 1.06 + 0.25, 6.2 + 0.5 * a.n(), z + 0.5 * a.s()], 0.09, 0x6a3a22, { met: 0.5 }); } o.caja(W * 0.94, 0.05, 7.4, -c, 7.62, 0, 0x060607, { rug: 1 }); for (const [x, z, w, d] of [[-W * 0.46, 0, 0.9, 7.6], [W * 0.46, 0.4, 0.8, 7.2], [0, 3.9, W * 0.9, 0.9], [0.3, -3.9, W * 0.9, 0.8]]) o.geo(geoTrozo(w, 0.5, d, 74 + Math.round(x + z), 3, 0.4), -c + x, 7.55, z, 0x9d978b, HO); /* el agujero: boca negra, borde roto y hierros colgando, todo por debajo del techo del túnel */ this.hierros = o.malla(this.mats.base, false); this.grupo.add(this.losa, this.resto, this.hierros); this.listo();
    this.A = this.enCalle(0, c, 7.2); this.B = this.enCalle(0.4, c, 0.66, 0.05, 0.06, -l * 0.1); this.A2 = this.enCalle(8.6, l * (this.semi - 1.6), 7, 0.6); this.B2 = this.enCalle(8.2, l * (this.semi - 2), 0.55, 1.1, 0.1, 0.2); if (def.seDeshace) { this.cuerpos.push(this.losa, this.resto); this.en(ROTA, () => { const m = this.mundo(-c, 0, 0); this.fx.derrumbe(m.x, 0, m.z, 5, 16, 5, 2.2, 5); for (const tam of [1.1, 0.6]) this.fx.escombrar(CASCOTE, this.az, 44, m.x, 0.7, m.z, W * 0.45, 0.3, 3.6, 0, 3.5, 0, 6, tam, 0xcfc8ba, 7); this.fx.sonar('derrumbe', m.x, 1, m.z, 1); }); } else { this.cae(this.losa, 0, 0.62); this.cae(this.resto, 0, 0.72); }
    this.en(0, () => { const m = this.mundo(-c, 6, 0); this.estallido(m.x, m.y, m.z, 0.55, { aire: true, semilla: 611, humo: 0.3, escombros: 14 }); this.fx.escombrar(CASCOTE, this.az, 24, m.x, 6, m.z, 3, 0.4, 4, 0, -2, 0, 3, 0.6, 0xb8b2a6, 8); });
    this.en(0.5, () => { const m = this.mundo(-c, 0, 0); this.fx.derrumbe(m.x, 0, m.z, 4.5, 9, 4.4, 2.4, 4); this.fx.escombrar(CASCOTE, this.az, 46, m.x, 0.8, m.z, 3, 0.4, 4, 0, 5, 0, 7, 0.7, 0xb8b2a6, 9); this.fx.escombrar(VIDRIO, this.az, 30, m.x, 1, m.z, 3, 0.5, 4, 0, 4, 0, 7, 0.35, 0xbfd8e2, 7); this.fx.sonar('derrumbe', m.x, 1, m.z, 1.2); this.fx.sonar('golpe', m.x, 0, m.z, 1.4); this.fx.sacudir(m.x, 0, m.z, 1.1); });
    this.zona(2.5, 20, cub, 0.38, 1.0);
  }
  protected override previa(k: number, t: number, dt: number) { const m = this.mundo(-this.c + this.fx.az.s() * 3, 6.6, this.fx.az.s() * 4); if (this.fx.az.n() < dt * 20) this.fx.escombrar(CASCOTE, this.fx.az, 4, m.x, m.y, m.z, 0.6, 0.2, 0.6, 0, -1, 0, 1, 0.3, 0xb8b2a6, 4); if (this.fx.az.n() < dt * 14) this.fx.rafaga(m.x, m.y, m.z, 12 + 12 * k, 7, 0.8); this.losa.position.y = this.A.p[1] - 1.1 * k * k + Math.sin(t * 34) * 0.05 * k; this.losa.rotation.z = this.A.r[2] + this.lado * 0.09 * k; }
  protected override quieto() { this.losa.visible = this.resto.visible = true; this.alEje(this.losa, this.A); this.alEje(this.resto, this.A2); }
  protected pose(t: number) { if (t <= 0) this.quieto(); else { vuelo(this.losa, { p: [this.A.p[0], this.A.p[1] - 1.1, this.A.p[2]], r: this.A.r }, this.B, t * t * 1.05, 0, 0.27, 0, [0, 0, 0], 0); vuelo(this.resto, this.A2, this.B2, t, 0.1, 0.55, 0.4, [0, 0, 0], 0.3); } this.losa.visible = this.resto.visible = !this.def.seDeshace || t < ROTA + 0.06; this.hierros.visible = t > 0; }
  protected override animarRestos(dt: number) { const m = this.mundo(-this.c, 0, 3); this.fx.humareda(m.x, 1, m.z, 2, 3, 1.4, dt, 0.4, 1, 3, 0.4); }
}

/** Muelle: tanque de agua sobre patas. Revientan dos patas, se viene de costado y larga toda el agua */
export class Tanque extends DeTramo {
  private tanque: THREE.Mesh; private patas: THREE.Mesh; private A: Pose; private M: Pose; private B: Pose; private xl: number;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4.2; const l = this.lado, cub = this.cubre(0.44, 26), o = new Obra(), X = l * (this.semi + 3.4), R = 2.35, H = 5; this.xl = X; const az = 0x2f6fa8;
    o.cil(R, R, H, 0, 0, 0, 0xb9c4c9, { seg: 26, rug: 0.4, met: 0.45 }); o.cil(R + 0.02, 0.5, 1.2, 0, H / 2 + 0.6, 0, az, { seg: 26, rug: 0.4, met: 0.3 }); for (const y of [-H / 2 + 0.3, 0, H / 2 - 0.3]) o.cil(R + 0.08, R + 0.08, 0.16, 0, y, 0, 0x8b979c, { seg: 26, met: 0.6 }); o.cil(R + 0.05, R + 0.05, 1.3, 0, 1, 0, az, { seg: 26, rug: 0.45 }); o.barra([0, -H / 2, R + 0.25], [0, H / 2 + 0.4, R + 0.25], 0.12, 0xd9dcdd); for (let y = -2; y < 2.6; y += 0.45) o.caja(0.5, 0.05, 0.05, 0, y, R + 0.25, 0xd9dcdd); this.tanque = o.malla(this.mats.base, T.sombras);
    for (const x of [-1.7, 1.7]) for (const z of [-1.7, 1.7]) { o.caja(0.32, 6.4, 0.32, x, 3.2, z, 0x59636a, { rug: 0.5, met: 0.5 }); o.caja(1, 0.5, 1, x, 0.25, z, 0xffffff, HO); } for (const s of [-1.7, 1.7]) { o.barra([-1.7, 0.6, s], [1.7, 5.8, s], 0.13, 0x59636a, { met: 0.5 }); o.barra([1.7, 0.6, s], [-1.7, 5.8, s], 0.13, 0x59636a, { met: 0.5 }); o.barra([s, 0.6, -1.7], [s, 5.8, 1.7], 0.13, 0x59636a, { met: 0.5 }); } o.caja(4.4, 0.3, 4.4, 0, 6.35, 0, 0x59636a, { met: 0.4 }); o.caja(3.4, 0.6, 0.1, 0, 2.2, -1.95, 0xffffff, { reg: 'franjas' }); this.patas = o.malla(this.mats.base, T.sombras);
    const base = this.calle(0, X); this.patas.position.set(...base); this.grupo.add(this.tanque, this.patas); this.listo();
    this.A = this.enCalle(0, X, 9.05); this.B = this.enCalle(1, l * (this.semi - cub + R + 1), R - 0.1, 0, 0, 0); this.B.r = [Math.PI / 2, 0, 0]; this.M = { p: this.enCalle(0.4, l * (this.semi - R - 0.5), R).p, r: this.B.r }; this.cae(this.tanque, 0, 1.24);
    this.en(0, () => { for (const z of [-1.7, 1.7]) { const m = this.mundo(base[0] + l * 1.7, 0.8, z); this.fx.explosion(m.x, 0.8, m.z, 0.65, { semilla: 621 + z, humo: 0.35, escombros: 14, mudo: z > 0 }); } this.fx.sonar('metal', def.x, 3, def.z, 1.4); });
    this.en(0.82, () => { const m = this.mundo(this.M.p[0], 0, this.M.p[2]); this.fx.agua(m.x, 1.4, m.z, 3, 26, 13, 7); this.fx.agua(m.x, 0.6, m.z, 4, 22, 8, 9); this.fx.sonar('agua', m.x, 1, m.z, 1.6); this.fx.sonar('golpe', m.x, 1, m.z, 1.4); this.fx.sacudir(m.x, 0, m.z, 1); this.fx.escombrar(CHAPA, this.az, 16, m.x, 2, m.z, 2, 1, 2, 0, 7, 0, 8, 0.9, 0xb9c4c9, 8); }); this.en(1.15, () => { const m = this.mundo(this.B.p[0], 0, 4); this.fx.agua(m.x, 0.4, m.z, 3, 12, 6, 6); });
    this.pilar(0.03, 0, 0.7, 4.5); this.zona(1.5, 22, cub, 0.66, 1.0);
  }
  protected override previa(k: number, t: number, dt: number) { this.tanque.rotation.z = this.lado * 0.07 * k * k + Math.sin(t * 27) * 0.008 * k; const m = this.mundo(this.patas.position.x, 5, 0); if (this.fx.az.n() < dt * 30 * k) this.fx.agua(m.x, 4.5, m.z, 1.2, 1, 3, 1.6); if (this.fx.az.n() < dt * 16) this.fx.rafaga(m.x, 1, m.z, 14, 8, 0.6); }
  protected override quieto() { this.alEje(this.tanque, this.A); }
  protected pose(t: number) { if (t <= 0) { this.quieto(); this.patas.rotation.z = 0; return; } if (t < 0.82) vuelo(this.tanque, this.A, this.M, 0.82 * (t / 0.82) ** 1.5, 0, 0.82, 0.5, [0, 0, 0], 0); else vuelo(this.tanque, this.M, this.B, t, 0.82, 0.4, 0.3, [0, 0, 0], 0.1); this.patas.rotation.z = this.lado * 0.5 * tramo(t, 0, 0.8); }
  protected override animarRestos(dt: number) { const m = this.mundo(this.B.p[0], 0, this.B.p[2]); if (this.fx.az.n() < dt * 7) this.fx.agua(m.x, 0.5, m.z + 2, 0.7, 1, 2.2, 1.6); const f = this.mundo(-this.xl, 0, 0); this.fx.fuego(f.x, 0.8, f.z, 1.2, 1.8, dt, 0.6); }
}

/** Dique: la carga estaba debajo del agua. El velero sale volando y cae acostado en la calle */
export class Velero extends DeTramo {
  private casco: THREE.Mesh; private palo: THREE.Mesh; private A: Pose; private B: Pose; private A2: Pose; private B2: Pose; private xl: number;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4.4; const l = this.lado, cub = this.cubre(0.44, 26), o = new Obra(), X = l * (this.semi + 8), bl = 0xf3f1ea, LG = 9.6; this.xl = X;
    // casco: cuadernas que se afinan hacia la proa
    const N = 12, sec = (k: number): [number, number][] => { const u = k / N, w = 1.5 * Math.pow(Math.sin(Math.PI * Math.min(0.5, 0.17 + u * 0.36) ) , 1) * (1 - Math.pow(Math.max(0, (u - 0.45) / 0.55), 2.2)), y0 = -0.9 + 0.9 * Math.pow(Math.max(0, (u - 0.6) / 0.4), 2); return [[0, y0], [w * 0.72, y0 + 0.35], [w, 0.15], [w * 0.97, 0.85 + 0.25 * u]]; }, pos: number[] = []; for (let k = 0; k < N; k++) { const a = sec(k), b = sec(k + 1), z0 = (k / N - 0.5) * LG, z1 = ((k + 1) / N - 0.5) * LG; for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const A = [s * a[j][0], a[j][1], z0], B = [s * b[j][0], b[j][1], z1], C = [s * b[j + 1][0], b[j + 1][1], z1], D = [s * a[j + 1][0], a[j + 1][1], z0]; pos.push(...(s > 0 ? [...A, ...D, ...C, ...A, ...C, ...B] : [...A, ...B, ...C, ...A, ...C, ...D])); } const A = [-a[3][0], a[3][1], z0], B = [a[3][0], a[3][1], z0], C = [b[3][0], b[3][1], z1], D = [-b[3][0], b[3][1], z1]; pos.push(...A, ...D, ...C, ...A, ...C, ...B); if (!k) pos.push(-a[3][0], a[3][1], z0, a[3][0], a[3][1], z0, 0, a[0][1], z0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); o.geo(g, 0, 0, 0, bl, { rug: 0.25, met: 0.1 }); for (const s of [-1, 1]) o.barra([s * 1.36, 0.42, -4.4], [s * 1.4, 0.5, 1.4], 0.14, 0x173a63, { rug: 0.3 }); o.caja(1.7, 0.62, 3.4, 0, 1.25, 0.2, bl, { rug: 0.3 }); o.caja(1.74, 0.26, 2.7, 0, 1.3, 0.2, 0x10181e, { rug: 0.06, met: 0.7 }); o.caja(1.8, 0.06, 1.9, 0, 0.98, -2.9, 0x9a6a3c, { reg: 'madera', rug: 0.7 }); o.cil(0.42, 0.42, 0.06, 0, 1.75, -3.4, 0xc9ccd0, { rx: 1.2, met: 0.8 }); o.caja(0.22, 1.35, 1.9, 0, -1.45, -0.1, 0x173a63, { rug: 0.4 }); o.caja(0.5, 0.35, 2.2, 0, -2.1, -0.1, 0x2b2e31, { rug: 0.5, met: 0.5 }); this.casco = o.malla(this.mats.base, T.sombras);
    o.cil(0.09, 0.06, 11.5, 0, 6.6, 0.9, 0xd9dcdd, { met: 0.7, rug: 0.3, seg: 8 }); o.cil(0.07, 0.07, 4.2, 0, 2.3, -1.2, 0xd9dcdd, { rx: Math.PI / 2, met: 0.7, seg: 8 }); o.cil(0.2, 0.2, 3.9, 0, 2.5, -1.2, 0x1d4f86, { rx: Math.PI / 2, rug: 0.9, seg: 10 }); this.palo = o.malla(this.mats.base, T.sombras); this.grupo.add(this.casco, this.palo); this.listo();
    this.A = this.enCalle(-6, X, -2.05 - this.oy, 0.12); this.B = this.enCalle(1.2, l * (this.semi - cub * 0.5), 1.15, -l * 0.24, 0, l * 1.18); this.A2 = { p: [...this.A.p], r: [...this.A.r] }; this.B2 = this.enCalle(9, l * (this.semi + 13), -2.4 - this.oy, 1.1, 0.2, 1.5); this.cae(this.casco, 0, 1.3);
    this.en(0, () => { const m = this.mundo(this.A.p[0], 0, this.A.p[2]); this.fx.agua(m.x, -2, m.z, 5, 46, 24, 10); this.fx.explosion(m.x, 0, m.z, 0.9, { aire: true, semilla: 631, humo: 0.25, escombros: 12 }); this.fx.sonar('agua', m.x, 0, m.z, 1.8); this.fx.sacudir(m.x, 0, m.z, 0.9); });
    this.en(1.0, () => { const m = this.mundo(this.B.p[0], 0, this.B.p[2]); this.fx.agua(m.x, 0.6, m.z, 3, 14, 7, 6); this.fx.escombrar(LISTON, this.az, 34, m.x, 1, m.z, 1.5, 0.6, 3.5, 0, 7, 0, 8, 0.8, 0xe9e4d6, 9); this.fx.escombrar(VIDRIO, this.az, 24, m.x, 1.4, m.z, 1.4, 0.4, 2, 0, 5, 0, 7, 0.3, 0xbfd8e2, 7); this.fx.explosion(m.x, 0.8, m.z, 0.6, { semilla: 632, humo: 0.3, escombros: 10 }); this.fx.sonar('golpe', m.x, 0, m.z, 1.5); this.fx.sonar('metal', m.x, 0, m.z, 1); this.fx.sacudir(m.x, 0, m.z, 1); });
    this.zona(1.2, 20, cub, 0.84, 1.0);
  }
  protected override previa(k: number, t: number, dt: number) { const m = this.mundo(this.A.p[0], 0, this.A.p[2]); if (this.fx.az.n() < dt * (12 + 40 * k)) this.fx.agua(m.x + this.fx.az.s() * 3, -2.2, m.z + this.fx.az.s() * 4, 1.4, 1, 3 + 5 * k, 2.4); this.casco.position.y = this.A.p[1] + Math.sin(t * 15) * 0.16 * k + 0.4 * k * k; this.casco.rotation.z = this.A.r[2] + Math.sin(t * 13) * 0.12 * k; this.palo.position.copy(this.casco.position); this.palo.rotation.copy(this.casco.rotation); }
  protected override quieto(t = 0) { this.alEje(this.casco, this.A); this.casco.position.y += Math.sin(t * 0.8) * 0.06; this.casco.rotation.z += Math.sin(t * 0.6) * 0.03; this.palo.position.copy(this.casco.position); this.palo.rotation.copy(this.casco.rotation); }
  protected pose(t: number) { if (t <= 0) { this.quieto(); return; } vuelo(this.casco, this.A, this.B, t, 0, 1.0, 5.4, [0, 0, 0], 0.09); vuelo(this.palo, this.A2, this.B2, t, 0, 1.3, 6.5, [0, 0, 1], 0); }
  protected override animarRestos(dt: number) { const m = this.mundo(this.B.p[0], 0, this.B.p[2] - 2); this.fx.fuego(m.x, 1.3, m.z, 1.1, 2, dt, 0.6); void this.xl; }
}

/** Cubierta: la pluma de la grúa de a bordo se quiebra en la base y se acuesta a lo largo de la banda */
export class GruaBordo extends DeTramo {
  protected override deLaSuper = true; private pluma: THREE.Mesh; private A: Pose; private B: Pose; private pie: [number, number, number]; private largo = 13.5;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4; const l = this.lado, cub = this.cubre(0.34, 30), o = new Obra(), am = 0xe8b21e, op = { rug: 0.45, met: 0.3 }, X = l * (this.semi + 1.7), H = 5.2;
    this.pie = this.calle(-7.4, X); o.cil(0.85, 0.7, H, ...([this.pie[0], H / 2, this.pie[2]] as const), am, { ...op, seg: 16 }); o.cil(1.15, 1.15, 0.5, this.pie[0], 0.25, this.pie[2], 0x2b2e31, { seg: 16, met: 0.6 }); o.caja(1.9, 1.7, 1.9, this.pie[0], H + 0.6, this.pie[2], am, op); o.caja(1.3, 0.9, 0.1, this.pie[0], H + 0.8, this.pie[2] - 0.98, 0x10181e, { rug: 0.08, met: 0.6 }); this.grupo.add(o.malla(this.mats.base, T.sombras));
    const b = new Obra(); reticulado(b, this.largo, 1.05, 0.16, am, 0, 0, -this.largo / 2); b.caja(1.2, 1.2, 1.3, 0, 0, -this.largo / 2 + 0.5, am, op); b.cil(0.5, 0.5, 0.3, 0, 0, this.largo / 2 - 0.1, 0x33373a, { rz: Math.PI / 2 }); b.caja(1, 1.1, 0.9, 0, 0, this.largo / 2 - 1.2, 0xffffff, { reg: 'franjas' }); b.caja(0.3, 0.3, 0.3, 0, 0.75, this.largo / 2 - 0.3, 0xff2010, { em: 6 }); this.pluma = b.malla(this.mats.base, T.sombras); this.grupo.add(this.pluma); this.listo();
    const an = -1.12; this.A = { p: [this.pie[0], H + 1.4 + (Math.sin(-an) * this.largo) / 2, this.pie[2] + (Math.cos(an) * this.largo) / 2], r: [an, 0, 0] }; this.B = this.enCalle(1.4, l * (this.semi - cub * 0.5 + 0.2), 0.62, -l * 0.13); this.cae(this.pluma, 0, 0.94);
    this.en(0, () => { const m = this.mundo(this.pie[0], H + 1, this.pie[2]); this.fx.explosion(m.x, m.y, m.z, 0.85, { aire: true, semilla: 641, humo: 0.4, escombros: 20 }); this.fx.rafaga(m.x, m.y, m.z, 80, 13, 1.2); this.fx.sonar('metal', m.x, 5, m.z, 1.5); });
    this.en(0.78, () => { for (const f of [-4, 1, 6]) { const m = this.mundo(this.B.p[0], 0, this.B.p[2] + f); this.fx.rafaga(m.x, 0.6, m.z, 60, 11, 0.9); this.fx.escombrar(CHAPA, this.az, 8, m.x, 0.8, m.z, 0.8, 0.3, 1.5, 0, 6, 0, 7, 0.7, am, 8); } const m = this.mundo(this.B.p[0], 0, this.B.p[2]); this.fx.polvareda(m.x, 0, m.z, 2, 9, 9, 2.4, 0.3, 0.9); this.fx.sonar('golpe', m.x, 0, m.z, 1.4); this.fx.sonar('metal', m.x, 0, m.z, 1.6); this.fx.sacudir(m.x, 0, m.z, 1); });
    this.zona(1.4, 24, cub, 0.5, 1.0);
  }
  protected override previa(k: number, t: number, dt: number) { this.pluma.rotation.x = this.A.r[0] + 0.1 * k * k + Math.sin(t * 29) * 0.012 * k; const m = this.mundo(this.pie[0], 6, this.pie[2]); if (this.fx.az.n() < dt * 24) this.fx.rafaga(m.x, m.y, m.z, 16 + 16 * k, 9, 0.9); if (k > 0.4) this.fx.fuego(m.x, 5.6, m.z, 0.5, 1.1, dt * 2, 0.3); }
  protected override quieto() { this.alEje(this.pluma, this.A); }
  protected pose(t: number) { if (t <= 0) { this.quieto(); return; } const k = lin(t, 0, 0.78); vuelo(this.pluma, this.A, this.B, 0.78 * k * k + Math.max(0, t - 0.78), 0, 0.78, 0, [0, 0, 0], 0); }
  protected override animarRestos(dt: number) { const m = this.mundo(this.pie[0], 0, this.pie[2]); this.fx.fuego(m.x, 5.6, m.z, 0.9, 2, dt, 0.7); }
}

/** Bodega: un contenedor cuelga de la boca de la escotilla. Se corta el cable y cae contra el costado del casco */
export class Cuelga extends DeTramo {
  protected override deLaSuper = true; private cont: THREE.Mesh; private cable: THREE.Mesh; private A: Pose; private B: Pose; private c: number;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 3.8; const l = this.lado, cub = this.cubre(0.34, 24), c = (this.c = l * (this.semi - cub * 0.5)), o = new Obra(); if (T.densidad > 0.4) o.contenedor(6.06, 0, 0, 0, 3); else o.caja(2.44, 2.6, 6.06, 0, 0, 0, 0xd9a417, { caras: { px: 'cont3', nx: 'cont3', pz: 'contP' }, rug: 0.6, met: 0.25 }); for (const x of [-1.1, 1.1]) for (const z of [-2.8, 2.8]) o.caja(0.22, 0.2, 0.22, x, 1.36, z, 0x55585c, { met: 0.7 }); this.cont = o.malla(this.mats.base, T.sombras);
    for (const x of [-1.1, 1.1]) for (const z of [-2.8, 2.8]) o.barra([x, 1.4, z], [0, 4.6, 0], 0.07, NEG); o.barra([0, 4.6, 0], [0, 12, 0], 0.1, NEG); o.caja(0.5, 0.7, 0.4, 0, 4.7, 0, 0xe8b21e, { met: 0.4 }); this.cable = o.malla(this.mats.base, false); this.grupo.add(this.cont, this.cable); this.listo();
    this.A = this.enCalle(0, c, 6, 0.1); this.B = this.enCalle(0.6, c, 1.32, -l * 0.26); this.cae(this.cont, 0, 0.86);
    this.en(0, () => { const m = this.mundo(-c, 9.5, 0); this.fx.explosion(m.x, m.y, m.z, 0.4, { aire: true, semilla: 651, humo: 0.2, escombros: 6 }); this.fx.rafaga(m.x, m.y, m.z, 60, 11, 1); this.cable.visible = false; });
    this.en(0.46, () => { const m = this.mundo(-c, 0, 0); this.fx.explosion(m.x, 0.7, m.z, 0.75, { semilla: 652, humo: 0.35, escombros: 18 }); this.fx.rafaga(m.x, 0.6, m.z, 130, 13, 1.1); this.fx.escombrar(CHAPA, this.az, 12, m.x, 1.4, m.z, 1, 0.6, 2.4, 0, 7, 0, 8, 0.8, 0xd9a417, 8); this.fx.sonar('golpe', m.x, 0, m.z, 1.6); this.fx.sonar('metal', m.x, 0, m.z, 1.6); this.fx.sacudir(m.x, 0, m.z, 1.1); });
    this.zona(0.6, 18, cub, 0.3, 1.0);
  }
  protected override previa(k: number, t: number, dt: number) { this.cont.position.y = this.A.p[1] - 0.8 * k * k; this.cont.rotation.z = Math.sin(t * 9) * 0.12 * k; this.cable.position.y = this.cont.position.y; const m = this.mundo(-this.c, 10, 0); if (this.fx.az.n() < dt * 24) this.fx.rafaga(m.x, m.y, m.z, 14 + 18 * k, 9, 1); }
  protected override quieto(t = 0) { this.alEje(this.cont, this.A); this.cont.rotation.z += Math.sin(t * 0.8) * 0.03; this.cont.rotation.y += Math.sin(t * 0.4) * 0.08; this.cable.position.copy(this.cont.position); this.cable.rotation.copy(this.cont.rotation); }
  protected override alReiniciar() { this.cable.visible = true; }
  protected pose(t: number) { if (t <= 0) { this.quieto(); return; } const k = Math.min(1, t / 0.46), M: Pose = { p: [this.A.p[0], this.A.p[1] - 0.8, this.A.p[2]], r: this.A.r }; vuelo(this.cont, M, this.B, 0.46 * k * k + Math.max(0, t - 0.46), 0, 0.46, 0, [0, 0, 0], 0); const T = t - 0.46; if (T > 0 && T < 0.36) this.cont.position.y += 0.55 * Math.sin((T / 0.36) * Math.PI); }
  protected override animarRestos(dt: number) { const m = this.mundo(-this.c, 0, 1); this.fx.fuego(m.x, 2.5, m.z, 1.1, 1.8, dt, 0.5); }
}

/** Obra del otro lado del dique: el silo de cemento se quiebra en las patas y se acuesta en diagonal sobre la calle */
export class Silo extends DeTramo {
  private silo = new THREE.Group(); private cuerpo: THREE.Mesh; private eje = new THREE.Vector3(); private d: [number, number]; private dest: [number, number, number]; private pie: [number, number, number]; private H = 11;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4.4; const l = this.lado, cub = this.cubre(0.46, 30), o = new Obra(), R = 1.75, H = this.H, gr = 0xd8d8d2; this.pie = this.calle(-3, l * (this.semi + 2.6));
    o.cil(R, R, H - 3.4, 0, 3.2 + (H - 3.4) / 2, 0, gr, { seg: 22, rug: 0.5, met: 0.25 }); o.cil(0.35, R, 2, 0, 2.2, 0, gr, { seg: 22, rug: 0.5 }); o.cil(R, 0.9, 0.7, 0, H + 0.15, 0, 0xb9bab4, { seg: 22 }); for (const y of [3.4, 6, 8.6, H - 0.4]) o.cil(R + 0.07, R + 0.07, 0.18, 0, y, 0, 0xa9aba6, { seg: 22, met: 0.4 }); o.cil(R + 0.04, R + 0.04, 1.5, 0, 7.3, 0, 0xc2451d, { seg: 22 }); o.barra([R + 0.2, 3, 0], [R + 0.2, H, 0], 0.1, 0x7b7f82); for (let y = 3.2; y < H; y += 0.5) o.caja(0.05, 0.05, 0.5, R + 0.2, y, 0, 0x7b7f82); this.cuerpo = o.malla(this.mats.base, T.sombras); this.silo.add(this.cuerpo);
    for (const x of [-1.25, 1.25]) for (const z of [-1.25, 1.25]) { o.caja(0.26, 1.6, 0.26, this.pie[0] + x, 0.8, this.pie[2] + z, 0x59636a, { met: 0.5 }); o.barra([this.pie[0] + x, 1.5, this.pie[2] + z], [this.pie[0] + x * 1.3, 2.3, this.pie[2] + z * 0.8], 0.16, 0x59636a, { met: 0.5 }); o.caja(0.9, 0.4, 0.9, this.pie[0] + x, 0.2, this.pie[2] + z, 0xffffff, HO); } for (let i = 0; i < 10; i++) o.caja(0.8, 0.22, 0.5, this.pie[0] - l * 2.2 + (i % 2) * 0.1, 0.12 + (i >> 1) * 0.23, this.pie[2] - 2 + (i % 2) * 0.6, 0xcbb994, { rug: 0.95 }); this.grupo.add(this.silo, o.malla(this.mats.base, T.sombras)); this.listo();
    const sf = Math.min(0.9, (cub + 0.6) / (H + 0.4)), gi = l * Math.asin(sf), dx = Math.sin(gi), dz = Math.cos(gi); this.d = [dx, dz]; this.eje.set(dz, 0, -dx); this.dest = [this.pie[0] + dx * 0.4, R, this.pie[2] + dz * 0.4]; this.cae(this.cuerpo, 0, 1.24);
    this.en(0, () => { const m = this.mundo(this.pie[0], 1, this.pie[2]); this.fx.explosion(m.x, 1, m.z, 0.95, { semilla: 661, humo: 0.5, escombros: 24 }); this.fx.sonar('metal', m.x, 2, m.z, 1.4); });
    this.en(1.12, () => { for (const f of [3.5, 6.5, 9.5]) { const m = this.mundo(this.dest[0] + dx * f, 0, this.dest[2] + dz * f); this.fx.polvareda(m.x, 0.4, m.z, 2, 9, 9, 3.2, 0.5, 1.6, 0.62, 0.6, 0.56); this.fx.escombrar(CASCOTE, this.az, 12, m.x, 0.8, m.z, 1.5, 0.4, 1.5, 0, 5, 0, 6, 0.5, 0xd0cfc8, 8); } const m = this.mundo(this.dest[0] + dx * 6, 0, this.dest[2] + dz * 6); this.fx.sonar('golpe', m.x, 0, m.z, 1.6); this.fx.sonar('derrumbe', m.x, 0, m.z, 1); this.fx.sacudir(m.x, 0, m.z, 1.1); });
    this.pilar(0.03, -4, 0.7, 5); this.zona(2.2, 25, cub, 0.72, 1.0);
  }
  protected override previa(k: number, t: number, dt: number) { this.silo.quaternion.setFromAxisAngle(this.eje, 0.06 * k * k + Math.sin(t * 25) * 0.006 * k); const m = this.mundo(this.pie[0], 2, this.pie[2]); if (this.fx.az.n() < dt * 22) this.fx.rafaga(m.x, 1.6, m.z, 14 + 14 * k, 9, 0.7); if (this.fx.az.n() < dt * 18 * k) this.fx.polvareda(m.x, 2, m.z, 1, 3, 2, 1.4, 0.4, 0.9, 0.62, 0.6, 0.56); }
  protected override quieto() { this.silo.position.set(...this.pie); this.silo.quaternion.identity(); }
  protected pose(t: number) { if (t <= 0) { this.quieto(); return; } const k = lin(t, 0, 1.12), T = t - 1.12, reb = T > 0 && T < 0.4 ? 0.035 * Math.sin((T / 0.4) * Math.PI) : 0, u = tramo(t, 0.2, 1.12); this.silo.quaternion.setFromAxisAngle(this.eje, 0.06 + (Math.PI / 2 - 0.06) * k * k * (0.3 + 0.7 * k) - reb); this.silo.position.set(this.pie[0] + (this.dest[0] - this.pie[0]) * u, this.pie[1] + this.dest[1] * u, this.pie[2] + (this.dest[2] - this.pie[2]) * u); }
  protected override animarRestos(dt: number) { const m = this.mundo(this.pie[0], 0, this.pie[2]); this.fx.fuego(m.x, 1, m.z, 1.1, 2, dt, 0.6); const p = this.mundo(this.dest[0] + this.d[0] * 9, 0, this.dest[2] + this.d[1] * 9); this.fx.humareda(p.x, 0.8, p.z, 1.4, 3, 1, dt, 0.55, 0.7, 3, 0.35); }
}

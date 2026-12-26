// Trampas de los tramos que abren las SÚPER de la 9 de Julio: el túnel del subte, los andenes de Retiro y la vuelta por la Casa Rosada.
// Mismas reglas que todas: avisan, caen de un solo lado y dejan carril libre. z local = avance, x local = −lateral.
import * as THREE from 'three';
import type { DefDetonador } from '../../nucleo/tipos';
import { Obra } from '../modelado';
import { type Pose, type Taller, vuelo } from './base';
import { DeTramo } from './tramos';
import { CASCOTE, CHAPA, LADRILLO, LISTON, VIDRIO } from '../fx';
import { geoTrozo } from '../escombros';
import { Azar, lin } from '../azar';

const HO = { reg: 'hormigon', rug: 0.9, met: 0 };

/** Coche de subte o de tren parado al costado: revientan los bogies y se acuesta sobre media calzada */
export class Vagon extends DeTramo {
  private coche: THREE.Mesh; private vias: THREE.Mesh; private A: Pose; private B: Pose; private X: number;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4.2; const l = this.lado, cub = this.cubre(0.46, 26), o = new Obra(), tren = /mitre/i.test(def.nombre), LG = 13, X = (this.X = l * (this.semi + 1.95)), c = tren ? 0xe9edf0 : 0xf0ede4, f = tren ? 0x2f7fc4 : 0x1f8a55, W = 2.5, H = 2.75; if (!tren) this.galibo = 7;
    o.caja(W, H, LG, 0, 0, 0, c, { rug: 0.35, met: 0.25 }); o.caja(W + 0.04, 0.5, LG + 0.02, 0, -0.95, 0, f, { rug: 0.35 }); o.caja(W + 0.04, 0.2, LG + 0.02, 0, 1.2, 0, f, { rug: 0.35 }); o.caja(W - 0.3, 0.28, LG - 0.3, 0, H / 2 + 0.12, 0, 0x8d9498, { met: 0.5 }); for (const z of [-3.6, 0, 3.6]) o.caja(1.3, 0.3, 1.9, 0, H / 2 + 0.36, z, 0x6d7478, { met: 0.5 });
    for (const s of [-1, 1]) { for (const z of [-5, -2.7, 0, 2.7, 5]) { const p = z === -2.7 || z === 2.7; o.caja(0.06, p ? 2.1 : 0.95, p ? 1.25 : 1.6, s * (W / 2 + 0.01), p ? -0.15 : 0.35, z, p ? 0xb8bec2 : 0x10181e, { rug: p ? 0.4 : 0.06, met: 0.6 }); if (p) o.caja(0.08, 0.9, 0.42, s * (W / 2 + 0.02), 0.4, z, 0x10181e, { rug: 0.06, met: 0.7 }); } }
    for (const s of [-1, 1]) { o.caja(W - 0.3, 1.05, 0.08, 0, 0.45, s * (LG / 2 + 0.02), 0x10181e, { rug: 0.06, met: 0.7 }); o.caja(1.2, 0.26, 0.1, 0, 1.12, s * (LG / 2 + 0.03), 0xffb52e, { em: 1.8 }); for (const x of [-0.85, 0.85]) o.caja(0.28, 0.2, 0.1, x, -0.6, s * (LG / 2 + 0.03), s > 0 ? 0xfff0cc : 0xff2010, { em: 2.6 }); for (const d of [-0.9, 0.9]) { o.rueda(-0.75, -H / 2 - 0.42, s * 4.2 + d, 0.42, 0.14); o.rueda(0.75, -H / 2 - 0.42, s * 4.2 + d, 0.42, 0.14); } o.caja(1.9, 0.3, 2.5, 0, -H / 2 - 0.3, s * 4.2, 0x25282b, { met: 0.5 }); }
    this.coche = o.malla(this.mats.base, T.sombras); const p = this.calle(0, X); for (const x of [-0.72, 0.72]) o.caja(0.09, 0.12, 20, p[0] + x, 0.14, 0, 0x8f8a84, { met: 0.8, rug: 0.35 }); for (let z = -9.6; z < 10; z += 0.8) o.caja(2.3, 0.12, 0.26, p[0], 0.06, z, 0x4a3a2a, { rug: 0.9 }); this.vias = o.malla(this.mats.base, false); this.grupo.add(this.coche, this.vias); this.listo();
    this.A = this.enCalle(0, X, 2.35); this.B = this.enCalle(1.2, l * (this.semi - cub * 0.5 + 0.35), W / 2 + 0.05, -l * 0.17, 0, l * 1.5); this.cae(this.coche, 0, 1.02);
    this.en(0, () => { for (const z of [-4.2, 4.2]) { const m = this.mundo(p[0], 0.8, z); this.estallido(m.x, 0.8, m.z, 0.7, { semilla: 671 + z, humo: 0.35, escombros: 16, mudo: z > 0 }); } const m = this.mundo(p[0], 1, 0); this.fx.rafaga(m.x, 1, m.z, 120, 14, 1); this.fx.sonar('metal', m.x, 1, m.z, 1.6); });
    this.en(0.7, () => { for (const z of [-4, 0, 4]) { const m = this.mundo(this.B.p[0], 0, z); this.fx.rafaga(m.x, 0.5, m.z, 90, 13, 1.1); this.fx.escombrar(VIDRIO, this.az, 22, m.x, 1.2, m.z, 1, 0.5, 2, 0, 5, 0, 7, 0.3, 0xbfd8e2, 7); this.fx.escombrar(CHAPA, this.az, 6, m.x, 1, m.z, 1, 0.5, 2, 0, 6, 0, 7, 0.8, c, 8); } const m = this.mundo(this.B.p[0], 0, 0); this.fx.polvareda(m.x, 0, m.z, 2, 9, 9, 2.4, 0.3, 0.9); this.fx.sonar('golpe', m.x, 0, m.z, 1.6); this.fx.sonar('metal', m.x, 0, m.z, 1.8); this.fx.sacudir(m.x, 0, m.z, 1.1); });
    if (tren) this.pilar(0.03, 0, 0.7, 4.5); this.zona(0.6, 24, cub, 0.2, 1.1);
  }
  protected override previa(k: number, t: number, dt: number) { this.coche.rotation.z = this.A.r[2] + Math.sin(t * 24) * 0.02 * k + this.lado * 0.05 * k * k; const m = this.mundo(-this.X, 0.5, this.fx.az.s() * 5); if (this.fx.az.n() < dt * 26) this.fx.rafaga(m.x, 0.6, m.z, 16 + 20 * k, 10, 0.8); }
  protected override quieto() { this.alEje(this.coche, this.A); }
  protected pose(t: number) { if (t <= 0) { this.quieto(); return; } vuelo(this.coche, this.A, this.B, t < 0.72 ? 0.72 * (t / 0.72) ** 1.5 : t, 0, 0.72, 0.8, [0, 0, 0], 0.12); }
  protected override animarRestos(dt: number) { const m = this.mundo(this.B.p[0], 0, 4); this.fx.fuego(m.x, 2.4, m.z, 1.2, 2, dt, 0.5); }
}

/** Algo parado en la vereda que se quiebra en la base y se acuesta a lo ancho, siempre hasta la mitad de la calle */
abstract class Volcado extends DeTramo {
  protected eje = new THREE.Group(); protected cuerpo!: THREE.Mesh; protected pie!: [number, number, number]; protected cae0 = 0.95; protected alza = 0.6;
  protected plantar(o: Obra, X: number, avance: number, alza: number) { this.cuerpo = o.malla(this.mats.base, this.T.sombras); this.eje.add(this.cuerpo); this.pie = this.calle(avance, X); this.alza = alza; this.eje.position.set(...this.pie); this.grupo.add(this.eje); this.listo(); this.cae(this.cuerpo, 0, this.cae0 + 0.14); }
  protected override previa(k: number, t: number, dt: number) { this.eje.rotation.z = -this.lado * (0.05 * k * k + Math.sin(t * 26) * 0.008 * k); const m = this.mundo(this.pie[0], 0.6, this.pie[2]); if (this.fx.az.n() < dt * 20) this.fx.rafaga(m.x, 0.8, m.z, 14 + 16 * k, 9, 0.8); if (this.fx.az.n() < dt * 14 * k) this.fx.polvareda(m.x, 1, m.z, 1, 3, 2, 1.4, 0.3, 0.8); }
  protected override quieto() { this.eje.position.set(...this.pie); this.eje.rotation.set(0, 0, 0); }
  protected pose(t: number) { if (t <= 0) { this.quieto(); return; } const k = lin(t, 0, this.cae0), T = t - this.cae0, reb = T > 0 && T < 0.3 ? 0.03 * Math.sin((T / 0.3) * Math.PI) : 0; this.eje.rotation.z = -this.lado * (0.05 + (Math.PI / 2 - 0.05) * k * k - reb); this.eje.position.y = this.pie[1] + this.alza * k; }
}
/** andamio tubular con sus tablones y su media sombra */
export class Andamio extends Volcado {
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4; const bajo = /subte/i.test(def.nombre), l = this.lado, cub = this.cubre(0.46, 28), H = Math.min(bajo ? 5.8 : 9, cub + 0.7), o = new Obra(), a = new Azar(77), LG = 11, AN = 1.1, N = Math.round(H / 1.9), am = 0xd9a21e; if (bajo) this.galibo = 7;
    for (let i = 0; i <= 5; i++) { const z = (i / 5 - 0.5) * LG; for (const x of [-AN / 2, AN / 2]) o.barra([x, 0, z], [x, H, z], 0.085, am, { met: 0.5 }); for (let n = 1; n <= N; n++) o.barra([-AN / 2, (n * H) / N, z], [AN / 2, (n * H) / N, z], 0.07, am, { met: 0.5 }); if (i < 5) for (let n = 0; n < N; n++) if ((i + n) % 2) o.barra([AN / 2 * l, (n * H) / N, z], [AN / 2 * l, ((n + 1) * H) / N, z + LG / 5], 0.055, 0xb9bec2, { met: 0.6 }); }
    for (let n = 1; n <= N; n++) { const y = (n * H) / N; for (const x of [-AN / 2, AN / 2]) o.barra([x, y - 0.05, -LG / 2], [x, y - 0.05, LG / 2], 0.07, am, { met: 0.5 }); for (let i = 0; i < 5; i++) if (a.n() < 0.85) o.caja(AN, 0.07, LG / 5 - 0.1, 0, y, ((i + 0.5) / 5 - 0.5) * LG, 0x9a7446, { reg: 'madera', rug: 0.85 }); if (n > 1) o.caja(0.04, H / N - 0.2, LG * 0.96, -l * (AN / 2 + 0.06), y - H / N / 2, 0, 0x1c6b45, { rug: 0.95 }); }
    o.caja(0.06, 1.1, 6, l * (AN / 2 + 0.08), H * 0.62, 0, 0xffffff, { reg: 'cartelObra', caras: { px: 'cartelObra', nx: 'cartelObra' } }); this.plantar(o, l * (this.semi + 1), 0, 0.62);
    this.en(0, () => { for (const z of [-3.6, 3.6]) { const m = this.mundo(this.pie[0], 0.6, z); this.estallido(m.x, 0.7, m.z, 0.6, { semilla: 681 + z, humo: 0.3, escombros: 12, mudo: z > 0 }); } this.fx.sonar('metal', this.ox, 2, this.oz, 1.5); });
    this.en(this.cae0, () => { for (const z of [-3.5, 0, 3.5]) { const m = this.mundo(this.pie[0] + l * H * 0.5, 0, z); this.fx.escombrar(LISTON, this.az, 14, m.x, 0.8, m.z, 2, 0.3, 1.6, 0, 6, 0, 7, 0.9, 0x9a7446, 9); this.fx.rafaga(m.x, 0.5, m.z, 50, 11, 0.9); this.fx.polvareda(m.x, 0, m.z, 2, 8, 6, 2.2, 0.35, 0.9); } this.fx.sonar('metal', this.ox, 1, this.oz, 1.8); this.fx.sonar('golpe', this.ox, 0, this.oz, 1.4); this.fx.sacudir(this.ox, 0, this.oz, 1); }); this.zona(0, 20, cub, 0.58, 1.0);
  }
  protected override animarRestos(dt: number) { const m = this.mundo(this.pie[0], 0, 3); this.fx.fuego(m.x, 0.9, m.z, 1.1, 2, dt, 0.5); }
}
/** palmera del Patio: tronco largo y copa; cae de punta a la mitad del camino */
export class Palmera extends Volcado {
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4; const l = this.lado, cub = this.cubre(0.46, 24), H = cub - 0.2, o = new Obra(), a = new Azar(83); let p: [number, number, number] = [0, 0, 0]; for (let k = 0; k < 8; k++) { const q: [number, number, number] = [0.12 * Math.sin(k), ((k + 1) * H) / 8, 0.1 * Math.cos(k * 1.4)]; o.barra(p, q, 1 - k * 0.04, k % 2 ? 0xb09c78 : 0x86714f, { rug: 0.95 }); p = q; } o.cil(0.75, 0.6, 1, 0, 0.4, 0, 0x5d4a35, { rug: 0.95, seg: 10 });
    for (let k = 0; k < 20; k++) { const an = (k / 20) * 6.283, L = a.r(2.4, 3.4), up = k % 3 === 0 ? 0.9 : 0.2; let b = p; for (let j = 1; j <= 4; j++) { const t = j / 4, q: [number, number, number] = [p[0] + Math.sin(an) * L * t * 0.8, Math.min(H + 0.75, p[1] + up * Math.sin(t * 2.2) - 1.7 * t * t), p[2] + Math.cos(an) * L * t]; const d = Math.hypot(q[0] - b[0], q[2] - b[2]); o.caja(0.8 - 0.13 * j, 0.06, Math.hypot(d, q[1] - b[1]) + 0.08, (b[0] + q[0]) / 2, (b[1] + q[1]) / 2, (b[2] + q[2]) / 2, [0x4f7d34, 0x3f6b2c, 0x7d7a34][k % 3], { ry: an, rx: -Math.atan2(q[1] - b[1], d), rug: 0.85 }); b = q; } }
    this.plantar(o, l * (this.semi + 1.2), 0, 0.45); this.en(0, () => { const m = this.mundo(this.pie[0], 0.4, 0); this.fx.explosion(m.x, 0.7, m.z, 0.8, { semilla: 691, humo: 0.35, escombros: 20 }); this.fx.escombrar(LISTON, this.az, 24, m.x, 1, m.z, 0.8, 0.5, 0.8, 0, 7, 0, 7, 0.6, 0x7f684b, 8); });
    this.en(this.cae0, () => { for (const f of [0.35, 0.7, 1]) { const m = this.mundo(this.pie[0] + l * H * f, 0, 0); this.fx.escombrar(LISTON, this.az, 14, m.x, 0.7, m.z, 1.4, 0.4, 1.8, 0, 5, 0, 6, 0.8, 0x4f7d34, 8); this.fx.polvareda(m.x, 0, m.z, 2, 8, 6, 2.2, 0.35, 0.9); } this.fx.sonar('golpe', this.ox, 0, this.oz, 1.5); this.fx.sacudir(this.ox, 0, this.oz, 1); }); this.zona(0, 17, cub, 0.58, 1.0);
  }
  protected override animarRestos(dt: number) { const m = this.mundo(this.pie[0], 0, 0); this.fx.fuego(m.x, 0.9, m.z, 1.1, 2, dt, 0.6); }
}
/** Campanario de San Ignacio: la torre queda y se le viene abajo el cuerpo de campanas, con la campana y todo */
export class Campanario extends DeTramo {
  private cima: THREE.Mesh; private A: Pose; private B: Pose; private X: number;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4.2; const l = this.lado, cub = this.cubre(0.46, 26), W = Math.min(5, cub - 1.6), X = (this.X = l * (this.semi + 3.6)), o = new Obra(), bl = 0xe9e3d3, g = 0xcfc7b4, b = this.calle(0, X), HB = 11.5;
    o.caja(W, HB, W, b[0], HB / 2, 0, bl, { rug: 0.85 }); for (const y of [0.6, 5.6, HB - 0.2]) o.caja(W + 0.5, 0.45, W + 0.5, b[0], y, 0, g, { rug: 0.8 }); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) o.caja(0.6, HB, 0.6, b[0] + (x * W) / 2, HB / 2, (z * W) / 2, g, { rug: 0.8 }); for (const z of [-1, 1]) { o.caja(1.3, 2.4, 0.1, b[0], 8.4, z * (W / 2 + 0.03), 0x2a2622, { rug: 0.4 }); o.caja(1.7, 0.2, 0.2, b[0], 9.7, z * (W / 2 + 0.05), g, {}); } o.caja(0.1, 2.4, 1.3, b[0] + l * (W / 2 + 0.03), 8.4, 0, 0x2a2622, { rug: 0.4 }); o.caja(0.12, 2.6, 1.6, b[0] + l * (W / 2 + 0.04), 1.6, 0, 0x4a2f1c, { reg: 'madera' }); this.grupo.add(o.malla(this.mats.base, T.sombras));
    const w = W * 0.84, a = new Azar(97); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) o.caja(w * 0.28, 3, w * 0.28, x * w * 0.36, -0.4, z * w * 0.36, bl, { rug: 0.85 }); o.caja(w + 0.4, 0.4, w + 0.4, 0, -2, 0, g, {}); o.caja(w + 0.5, 0.5, w + 0.5, 0, 1.3, 0, g, {}); o.geo(new THREE.SphereGeometry(w * 0.46, 14, 7, 0, 6.283, 0, Math.PI / 2), 0, 1.5, 0, 0x3f6f8f, { rug: 0.3, met: 0.2 }); o.cil(0.3, 0.1, 1, 0, 1.5 + w * 0.46 + 0.4, 0, g, {}); o.cil(0.75, 0.3, 1, 0, -0.1, 0, 0x7a5a24, { met: 0.8, rug: 0.35, seg: 14 }); o.geo(geoTrozo(w * 0.9, 0.8, w * 0.9, 98, 3, 0.45), 0, -2.4, 0, 0xb5654a, HO); void a; this.cima = o.malla(this.mats.base, T.sombras); this.grupo.add(this.cima); this.listo();
    this.A = this.enCalle(0, X, HB + 2.2); this.B = this.enCalle(0.6, l * (this.semi - cub * 0.5), w * 0.5 + 0.1, 0.2, 0, l * 1.35); this.cae(this.cima, 0, 1.12);
    this.en(0, () => { const m = this.mundo(b[0], HB, 0); this.fx.explosion(m.x, HB, m.z, 0.9, { aire: true, semilla: 701, humo: 0.4, escombros: 22 }); this.fx.escombrar(LADRILLO, this.az, 30, m.x, HB, m.z, 2, 0.5, 2, 0, 4, 0, 6, 0.6, 0xb5654a, 9); this.fx.sonar('metal', m.x, HB, m.z, 1.2); });
    this.en(0.92, () => { const m = this.mundo(this.B.p[0], 0, 0); this.fx.derrumbe(m.x, 0, m.z, 4.5, 9, 4.4, 2.4, 4); this.fx.escombrar(CASCOTE, this.az, 40, m.x, 1, m.z, 3, 0.6, 3, 0, 6, 0, 8, 0.7, bl, 9); this.fx.escombrar(LADRILLO, this.az, 30, m.x, 1, m.z, 3, 0.6, 3, 0, 6, 0, 8, 0.6, 0xb5654a, 9); this.fx.sonar('golpe', m.x, 0, m.z, 1.6); this.fx.sonar('metal', m.x, 0, m.z, 2); this.fx.sacudir(m.x, 0, m.z, 1.2); }); this.pilar(0.03, 0, 0.6, 7); this.zona(0.6, 18, cub, 0.6, 1.0);
  }
  protected override previa(k: number, t: number, dt: number) { this.cima.rotation.z = this.A.r[2] + Math.sin(t * 22) * 0.015 * k; const m = this.mundo(-this.X, 11.5, 0); if (this.fx.az.n() < dt * 18) this.fx.escombrar(LADRILLO, this.fx.az, 3, m.x, 11.5, m.z, 2, 0.3, 2, 0, -1, 0, 2, 0.4, 0xb5654a, 5); if (this.fx.az.n() < dt * 14) this.fx.rafaga(m.x, 11.5, m.z, 14 + 14 * k, 8, 0.8); }
  protected override quieto() { this.alEje(this.cima, this.A); }
  protected pose(t: number) { if (t <= 0) { this.quieto(); return; } vuelo(this.cima, this.A, this.B, 0.92 * Math.min(1, t / 0.92) ** 1.6 + Math.max(0, t - 0.92), 0, 0.92, 0.6, [0, 0, 0], 0.15); }
  protected override animarRestos(dt: number) { const m = this.mundo(-this.X, 11, 0); this.fx.fuego(m.x, 12, m.z, 1.4, 2.6, dt, 0.8); }
}

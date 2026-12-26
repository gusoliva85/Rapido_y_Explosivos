// Trampas del Centro: la marquesina de un cine de Lavalle, la pantalla gigante de publicidad y el puesto de diarios.
// Las tres se apoyan en la vereda (3,5 m entre el cordón y la fachada), caen sobre su lado y dejan libre el otro.
import * as THREE from 'three';
import type { DefDetonador } from '../../nucleo/tipos';
import { matCentro, Obra, type Op } from '../modelado';
import { Base, vuelo, type Pose, type Taller } from './base';
import { CASCOTE, CHAPA, LISTON, VIDRIO } from '../fx';
import { lin, tramo } from '../azar';

const MET: Op = { rug: 0.35, met: 0.8 }, PIN: Op = { rug: 0.5, met: 0.3 };
/** Punto del mundo del centro de una pieza, con la altura relativa al piso */
abstract class DeVereda extends Base {
  /** hacia la calle en x local: el grupo mira para donde se corre, +z = adelante */
  protected ha = 1; protected S = 0; protected cub = 0; protected mc = matCentro(this.mats);
  protected plantar(def: DefDetonador, T: Taller, largo: number, parte: number) { this.marco(T.pista.sDe(def.x, def.z)); this.grupo.position.set(this.ox, this.oy, this.oz); this.grupo.rotation.y = Math.atan2(this.tx, this.tz); this.ha = this.lado; this.S = this.semi; this.cub = this.cubre(parte, largo, 2); }
  /** x local de un lateral medido hacia afuera desde el eje */
  protected X(lat: number) { return -this.lado * lat; }
  protected en3(o: THREE.Object3D) { return this.mundo(o.position.x, o.position.y, o.position.z); }
}

/** cuándo se corta el último tensor y cuándo toca el piso */
const TM = 0.32, TP = 0.82;
export class Marquesina extends DeVereda {
  private techo: THREE.Mesh; private letra: THREE.Mesh; private A2: Pose; private Bt: Pose; private Bl: Pose; private xF: number; private Al: Pose;
  static Y = 5.3; static D = 3.5; static W = 9.6;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.plantar(def, T, 28, 0.56); this.duracion = 4.2; const { Y, D, W } = Marquesina, h = this.ha, S = this.S, cub = this.cub, xF = (this.xF = this.X(S + 3.45)), o = new Obra(), H = 1.35;
    // frente del cine: puertas, afiches, boletería y dos pilastras; queda en pie, quemado
    o.caja(0.24, 4.9, W, xF, 2.45, 0, 0xffffff, { rug: 0.4, caras: { px: 'l_puertas', nx: 'l_puertas' } }); o.caja(0.34, 8.6, W + 0.8, xF - h * 0.3, 4.3, 0, 0x7a2a2c, { rug: 0.7, met: 0 }); for (const z of [-W / 2 - 0.2, W / 2 + 0.2]) { o.caja(0.55, 9, 0.6, xF - h * 0.02, 4.5, z, 0xd8c69a, { rug: 0.6, met: 0.1 }); o.caja(0.7, 0.35, 0.8, xF, 9.1, z, 0xe8dab4, PIN); } for (const y of [6.9, 7.5, 8.1]) o.caja(0.5, 0.14, W, xF - h * 0.05, y, 0, 0xe8dab4, PIN); for (const [z, r] of [[-3.7, 'l_afiche1'], [3.7, 'l_afiche2']] as const) o.caja(0.14, 1.9, 1.5, xF + h * 0.14, 1.9, z, 0xffffff, { em: 0.35, caras: { px: r, nx: r } });
    const f = o.malla(this.mc.base, T.sombras); this.grupo.add(f);
    // la marquesina: cajón de chapa con el título en letras negras sobre acrílico prendido y lamparitas abajo
    o.caja(D, 0.16, W, 0, H / 2, 0, 0x8c1f22, PIN); o.caja(D - 0.1, 0.1, W - 0.1, 0, -H / 2 + 0.05, 0, 0xf0d9a0, { rug: 0.4, met: 0.2 }); o.caja(0.12, H - 0.2, W - 0.1, (h * D) / 2, 0, 0, 0xffffff, { em: 0.95, caras: { px: 'l_cine', nx: 'l_cine' } }); for (const s of [-1, 1]) o.caja(D - 0.1, H - 0.2, 0.12, 0, 0, (s * W) / 2, 0xffffff, { em: 0.95, caras: { pz: 'l_cineL', nz: 'l_cineL' } });
    for (const y of [-H / 2, H / 2]) { o.caja(0.2, 0.17, W + 0.16, h * (D / 2 + 0.03), y, 0, 0xd9a93a, MET); for (const s of [-1, 1]) o.caja(D, 0.17, 0.2, 0, y, s * (W / 2 + 0.03), 0xd9a93a, MET); } for (let i = 0; i <= 24; i++) for (const y of [-H / 2, H / 2]) o.caja(0.13, 0.13, 0.13, h * (D / 2 + 0.16), y, (i / 24 - 0.5) * W, 0xffd98a, { em: 2.4 }); for (let i = 0; i < 8; i++) for (const x of [-1.1, 0, 1.1]) o.cil(0.11, 0.11, 0.09, x, -H / 2 - 0.02, ((i + 0.5) / 8 - 0.5) * W, 0xffe0a0, { em: 2.2, seg: 6 });
    for (const z of [-3.6, 0, 3.6]) o.barra([h * D * 0.4, H / 2, z], [-h * D * 0.1, H / 2 + 1.2, z + 0.3], 0.07, 0x9aa0a4, MET); this.techo = o.malla(this.mc.base, T.sombras); this.grupo.add(this.techo);
    // letrero vertical de neón
    { const L = 7.4; o.caja(1.75, L, 0.44, 0, L / 2, 0, 0xffffff, { em: 1.1, caras: { pz: 'l_vert', nz: 'l_vert' } }); for (const x of [-0.92, 0.92]) o.caja(0.14, L + 0.2, 0.54, x, L / 2, 0, 0xc52a22, { em: 0.5, ...PIN }); for (const y of [0, L]) o.caja(1.98, 0.16, 0.54, 0, y, 0, 0xc52a22, PIN); for (let i = 0; i <= 18; i++) for (const x of [-0.92, 0.92]) for (const z of [-0.3, 0.3]) o.caja(0.11, 0.11, 0.07, x, (i / 18) * L, z, 0xffd070, { em: 2.6 }); o.cil(0.7, 0.05, 1.1, 0, L + 0.6, 0, 0xffcf5a, { em: 1.5, seg: 5 }); this.letra = o.malla(this.mc.base, T.sombras); this.grupo.add(this.letra); }
    this.Al = { p: [xF + h * 1.35, Y + H - 0.1, -W / 2 + 1.1], r: [0, 0, 0] }; this.A2 = this.colgado(1); const giro = this.lado * 0.8; /* el título queda mirando al que viene */
    this.Bt = this.enCalle(1.5, this.lado * (S - cub + 5.05), 0.98, giro, 0, this.lado * 0.09); this.Bl = this.enCalle(5.4, this.lado * (S - cub + 1.7), 0.42, this.lado * 0.12, Math.PI / 2 - 0.02, 0);
    this.cuerpos.push(this.techo, this.letra); this.queda(this.techo, TP + 0.02); this.queda(this.letra, TP + 0.24); T.fx.ctx.escena.add(this.grupo);
    this.en(0, () => { { const m = this.mundo(xF + h * 1.4, 0, 0); this.fx.explosion(m.x, 3.6, m.z, 1.25, { semilla: 500, humo: 0.5, escombros: 34, marca: false }); /* revienta la sala de proyección por las puertas */ this.fx.escombrar(VIDRIO, this.az, 50, m.x, 2, m.z, 0.5, 1.5, 4, this.dx * -this.lado * 9, 3, this.dz * -this.lado * 9, 6, 0.22, 0xffdf9a, 6); } for (const [i, z] of [-3.6, 0.2, 3.8].entries()) { const m = this.mundo(xF + h * 0.6, 0, z); this.fx.explosion(m.x, Y + 1.2, m.z, i === 1 ? 0.9 : 0.6, { semilla: 501 + i, aire: true, humo: 0.5, escombros: 14, mudo: i > 0 }); this.fx.rafaga(m.x, Y + 1, m.z, 90, 17, 1.1); } });
    this.en(0.05, () => { const m = this.mundo(xF + h * 2, 0, 0); this.fx.escombrar(VIDRIO, this.az, 70, m.x, Y, m.z, 2, 0.4, 5, this.dx * -this.lado * 4, 1, this.dz * -this.lado * 4, 6, 0.2, 0xffe9b0, 6); this.fx.sonar('metal', m.x, Y, m.z, 1.2); });
    this.en(TP, () => { const m = this.en3(this.techo); this.fx.polvareda(m.x, 0, m.z, 3, 14, 9, 2.8, 0.3, 1); this.fx.escombrar(VIDRIO, this.az, 60, m.x, 1, m.z, 4, 0.4, 4, 0, 6, 0, 10, 0.2, 0xfff0c8, 7); this.fx.escombrar(CHAPA, this.az, 22, m.x, 1, m.z, 4, 0.4, 3, 0, 6, 0, 9, 0.7, 0x8c1f22, 9); this.fx.rafaga(m.x, 0.8, m.z, 150, 18, 1.1); this.fx.sonar('metal', m.x, 1, m.z, 1.4); this.fx.sonar('derrumbe', m.x, 1, m.z, 1.2); this.fx.sacudir(m.x, 0, m.z, 1.1); this.estallido(m.x + this.dx * this.lado * 3, 1.4, m.z + this.dz * this.lado * 3, 1.05, { semilla: 506, escombros: 18, humo: 0.5, mudo: true }); this.techo.material = this.mc.chamuscado; });
    this.en(TP + 0.2, () => { const m = this.en3(this.letra); this.estallido(m.x, 0.8, m.z, 0.7, { semilla: 507, escombros: 12, humo: 0.3 }); this.fx.rafaga(m.x, 0.7, m.z, 120, 16, 1); this.fx.sonar('golpe', m.x, 1, m.z, 1.2); this.fx.sacudir(m.x, 0, m.z, 0.6); });
    this.pilar(0.06, 0, 0.95, 2.6); this.zona(2.5, 28, cub, 0.5, 1.1); this.pose(0);
  }
  /** colgada de la fachada: k = 0 derecha, 1 colgando de la bisagra de atrás */
  private colgado(k: number): Pose { const a = -this.ha * 0.95 * k, x = (this.ha * Marquesina.D) / 2; return { p: [this.xF + this.ha * 0.1 + x * Math.cos(a), Marquesina.Y + 0.6 + x * Math.sin(a), 0], r: [0, 0, a] }; }
  protected override previa(k: number, t: number, dt: number) { const c = this.colgado(0.13 * k * k + Math.sin(t * 38) * 0.008 * k); this.techo.position.set(...c.p); this.techo.rotation.set(...c.r); this.letra.rotation.z = Math.sin(t * 31) * 0.02 * k; const a = this.fx.az, l = a.n() < 0.25 + 0.5 * k; this.techo.material = this.letra.material = l ? this.mc.apagado : this.mc.base; if (a.n() < dt * 26) { const m = this.mundo(this.xF + this.ha * a.r(0.3, 3.4), Marquesina.Y + a.r(0, 1.3), a.s() * 4.6); this.fx.rafaga(m.x, m.y, m.z, 16 + 26 * k, 9, 0.9); } if (a.n() < dt * 9) { const m = this.mundo(this.xF + this.ha * 0.4, 6.4, a.s() * 4.4); this.fx.escombrar(CASCOTE, a, 4, m.x, m.y, m.z, 0.3, 0.2, 0.6, 0, 0, 0, 1.4, 0.26, 0xcdb98a, 5); } }
  protected override alReiniciar() { this.techo.material = this.letra.material = this.mc.base; }
  protected pose(t: number) { const L = this.letra; if (t < TM) { const c = this.colgado(tramo(t, 0, TM * 1.15)); this.techo.position.set(...c.p); this.techo.rotation.set(...c.r); } else vuelo(this.techo, this.colgado(tramo(TM, 0, TM * 1.15)), this.Bt, t, TM, TP - TM, 0.25, [0, 0, 0], 0.5); vuelo(L, this.Al, this.Bl, t, 0.12, TP + 0.08, 0.7, [0, 0, 0], 0.15); if (t <= 0) L.rotation.set(0, 0, 0); }
  protected override continuo(t: number, dt: number) { if (t > 0.3) this.animarRestos(dt); }
  protected override animarRestos(dt: number) { const F = this.fx, a = F.az, m = this.mundo(this.xF + this.ha * 0.5, 0, 1.5); F.fuego(m.x, 5.4, m.z, 2, 3.8, dt, 0.9); const q = this.mundo(this.Bt.p[0], 0, this.Bt.p[2]); F.fuego(q.x, 1.5, q.z, 1.5, 2, dt, 0.5); /* el neón caído titila hasta que se muere */ this.letra.material = a.n() < 0.86 ? this.letra.material : a.n() < 0.6 ? this.mc.base : this.mc.apagado; if (a.n() < dt * 3) { const c = this.mundo(this.Bl.p[0], 0.8, this.Bl.p[2] + a.s() * 2); F.rafaga(c.x, 0.8, c.z, 22, 8, 0.8); } }
}

const TS = 0.95;
/** Pantalla gigante sobre un mástil: le revienta el pie, se dobla y clava la publicidad en la calle, de frente al que viene */
export class Pantalla extends DeVereda {
  private pan: THREE.Mesh; private mas: THREE.Mesh; private A: Pose; private B: Pose; private Bm: Pose; private Am: Pose;
  static W = 9; static H = 5.1; static Y = 9;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.plantar(def, T, 30, 0.56); this.duracion = 4.2; const { W, H, Y } = Pantalla, l = this.lado, S = this.S, cub = this.cub, xM = this.X(S + 2.3), o = new Obra(), reg = /mate/i.test(def.nombre) ? 'l_pant1' : 'l_pant0';
    o.muro(1.9, 0.9, 1.9, xM, 0.45, 0, 0xb5b2aa, { rug: 0.9, met: 0 }); o.cil(0.5, 0.5, 1.5, xM, 1.5, 0, 0x3b4248, { ...MET, seg: 14 }); for (let i = 0; i < 9; i++) { const g = (i / 9) * 6.283; o.barra([xM + Math.cos(g) * 0.48, 2.1, Math.sin(g) * 0.48], [xM + Math.cos(g) * 0.66, 2.75, Math.sin(g) * 0.66], 0.13, 0x3b4248, MET); } this.grupo.add(o.malla(this.mc.base, T.sombras));
    o.cil(0.48, 0.4, Y - 2 + H / 2, 0, (Y - 2 + H / 2) / 2, 0, 0x3b4248, { ...MET, seg: 14 }); for (const y of [Y - 3.2, Y - 0.4]) o.cil(0.56, 0.56, 0.18, 0, y, 0, 0xf0b428, { ...PIN, seg: 14 }); this.mas = o.malla(this.mc.base, T.sombras);
    // pantalla: dos caras prendidas, marco, módulos y pasarela de servicio
    o.caja(W, H, 0.7, 0, 0, 0, 0x15181b, { rug: 0.5, met: 0.5 }); o.caja(W - 0.3, H - 0.3, 0.06, 0, 0, -0.38, 0xffffff, { em: 1.15, rug: 0.25, caras: { nz: reg } }); o.caja(W - 0.3, H - 0.3, 0.06, 0, 0, 0.38, 0xffffff, { em: 1.15, rug: 0.25, caras: { pz: reg === 'l_pant0' ? 'l_pant1' : 'l_pant0' } });
    for (const y of [-H / 2, H / 2]) o.caja(W + 0.24, 0.2, 1, 0, y, 0, 0x2a3036, MET); for (const x of [-W / 2, W / 2]) o.caja(0.2, H + 0.2, 1, x, 0, 0, 0x2a3036, MET); o.caja(W, 0.08, 0.8, 0, -H / 2 - 0.25, -0.75, 0x6c7378, MET); for (let i = 0; i <= 8; i++) o.barra([(i / 8 - 0.5) * W, -H / 2 - 0.2, -1.1], [(i / 8 - 0.5) * W, -H / 2 + 0.75, -1.1], 0.05, 0xf0b428, PIN); o.caja(W, 0.05, 0.05, 0, -H / 2 + 0.75, -1.1, 0xf0b428, PIN); this.pan = o.malla(this.mc.base, T.sombras); this.grupo.add(this.mas, this.pan); T.fx.ctx.escena.add(this.grupo);
    const gi = l * 0.26; this.A = { p: [this.X(S + 0.2), Y, -0.75], r: [0, gi, 0] }; this.B = this.enCalle(1.5, l * (S - cub + W / 2 + 0.25), 2.08, l * 0.2, 0.62, -l * 0.05); this.Am = { p: [xM, 2.05, 0], r: [0, 0, 0] }; this.Bm = { p: [xM + this.ha * 0.2, 0.5, 1], r: [1.52, 0, 0] };
    this.cuerpos.push(this.pan); this.queda(this.pan, TS + 0.02);
    this.en(0, () => { const m = this.mundo(xM, 0, 0); this.fx.explosion(m.x, 1.8, m.z, 1.05, { semilla: 521, humo: 0.6, escombros: 26 }); this.fx.rafaga(m.x, 2, m.z, 150, 20, 1.1); });
    this.en(0.16, () => { const m = this.en3(this.pan); this.fx.explosion(m.x, Y - 1, m.z, 0.7, { semilla: 522, aire: true, humo: 0.4, escombros: 10, mudo: true }); this.fx.escombrar(VIDRIO, this.az, 50, m.x, Y, m.z, 4, 2, 1, -this.dx * l * 2, 0, -this.dz * l * 2, 6, 0.24, 0x9fd0ff, 6); });
    this.en(TS, () => { const m = this.en3(this.pan); this.fx.polvareda(m.x, 0, m.z, 4, 15, 10, 3, 0.32, 1); this.fx.escombrar(VIDRIO, this.az, 120, m.x, 1.6, m.z, 4, 1, 2, -this.tx * 5, 6, -this.tz * 5, 10, 0.22, 0xbfe0ff, 7); this.fx.escombrar(CHAPA, this.az, 22, m.x, 1, m.z, 4, 0.5, 2, 0, 6, 0, 9, 0.75, 0x2a3036, 9); this.fx.rafaga(m.x, 1.5, m.z, 190, 20, 1.2, 8, 11, 16); this.fx.sonar('metal', m.x, 1, m.z, 1.5); this.fx.sonar('golpe', m.x, 1, m.z, 1.4); this.fx.sacudir(m.x, 0, m.z, 1.2); });
    this.pilar(0.03, 0, 0.9, 2.6); this.zona(2, 28, cub, 0.6, 1.1); this.pose(0);
  }
  private titila(p: number) { const a = this.fx.az; this.pan.material = a.n() < p ? this.mc.apagado : this.mc.base; }
  protected override previa(k: number, t: number, dt: number) { const v = 0.05 * k * k; this.pan.rotation.z = Math.sin(t * 24) * 0.012 * k + this.lado * v * 0.6; this.mas.rotation.z = this.lado * v * 0.6; this.pan.position.y = this.A.p[1] - v * 2; this.titila(0.2 + 0.45 * k); const a = this.fx.az; if (a.n() < dt * 24) { const m = a.n() < 0.5 ? this.mundo(this.Am.p[0], 2 + a.n(), a.s() * 0.4) : this.mundo(this.A.p[0] + a.s() * 4, Pantalla.Y + a.s() * 2.4, -1); this.fx.rafaga(m.x, m.y, m.z, 16 + 26 * k, 10, 0.9); } }
  protected override alReiniciar() { this.pan.material = this.mc.base; }
  protected pose(t: number) { vuelo(this.pan, this.A, this.B, t, 0.1, TS - 0.1, 0.35, [0, 0, 0], 0.5); vuelo(this.mas, this.Am, this.Bm, t, 0.04, 0.95, 0.5, [0, 0, 0], 0.2); }
  protected override continuo(t: number, dt: number) { this.titila(t < TS ? 0.45 : 0.6); if (t > 0.4) this.animarRestos(dt); }
  protected override animarRestos(dt: number) { const F = this.fx, a = F.az; if (a.n() < 0.12) this.titila(0.5); const m = this.mundo(this.Am.p[0], 0, 0); F.fuego(m.x, 2.2, m.z, 0.9, 2, dt, 0.8); const q = this.mundo(this.B.p[0] - this.ha * 2.6, 0, this.B.p[2] + 1.6); F.fuego(q.x, 1.6, q.z, 1.2, 2.2, dt, 0.5); if (a.n() < dt * 4) { const c = this.mundo(this.B.p[0] + a.s() * 4, 2.5, this.B.p[2]); F.rafaga(c.x, c.y, c.z, 26, 9, 0.9, 8, 11, 16); } }
}

const TK = 0.78, NP = 90;
/** Puesto de diarios y revistas: vuela la garrafa del que hace café al lado, el puesto cruza de costado y la calle se llena de diarios */
export class Kiosco extends DeVereda {
  private cuerpo: THREE.Mesh; private techo: THREE.Mesh; private carro: THREE.Mesh; private pap: THREE.InstancedMesh; private A: Pose; private B: Pose; private At: Pose; private Bt: Pose; private Ac: Pose; private Bc: Pose; private o3 = new THREE.Object3D(); private vuela: { x0: number; z0: number; x1: number; z1: number; h: number; t0: number; d: number; g: number; y1: number }[] = [];
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.plantar(def, T, 28, 0.56); this.duracion = 5; const l = this.lado, h = this.ha, S = this.S, cub = this.cub, x0 = this.X(S + 1.7), ver = 0x1d5a3c, o = new Obra(), L = 4.4, P = 2.1;
    o.caja(P, 0.16, L, 0, -1.22, 0, 0x2a2e30, MET); o.caja(0.1, 2.4, L, (-h * P) / 2, 0, 0, ver, PIN); for (const s of [-1, 1]) { o.caja(P, 2.4, 0.1, 0, 0, (s * L) / 2, 0xffffff, { rug: 0.6, caras: { pz: 'l_diarios', nz: 'l_diarios' } }); for (const x of [-P / 2, P / 2]) o.caja(0.14, 2.5, 0.14, x, 0, (s * L) / 2, 0x123d28, PIN); }
    o.caja(0.12, 1.55, L - 0.3, h * 0.55, 0.32, 0, 0xffffff, { rug: 0.5, em: 0.12, caras: { px: 'l_diarios', nx: 'l_diarios' } }); o.caja(0.8, 0.72, L - 0.2, h * 0.62, -0.8, 0, ver, PIN); for (let i = 0; i < 9; i++) o.caja(0.34, 0.08 + (i % 3) * 0.07, 0.4, h * 0.82, -0.38 + (i % 3) * 0.035, (i / 8 - 0.5) * (L - 0.8), 0xffffff, { rug: 0.9, caras: { py: 'l_diario' } }); this.cuerpo = o.malla(this.mc.base, T.sombras);
    o.caja(P + 1.1, 0.1, L + 0.7, h * 0.35, 0, 0, 0x174a31, PIN); o.caja(0.12, 0.62, L + 0.7, h * (P / 2 + 0.88), 0.18, 0, 0xffffff, { em: 0.6, caras: { px: 'l_kiosco', nx: 'l_kiosco' } }); for (const s of [-1, 1]) o.caja(P + 1.1, 0.42, 0.1, h * 0.35, 0.1, s * (L / 2 + 0.33), 0x1d5a3c, PIN); for (let i = 0; i < 7; i++) o.caja(P + 0.9, 0.06, 0.1, h * 0.35, 0.08, (i / 6 - 0.5) * L, 0x2d7a53, PIN); this.techo = o.malla(this.mc.base, T.sombras);
    // carrito de garrapiñadas, con su garrafa
    o.caja(1.1, 0.85, 1.7, 0, 0.75, 0, 0xc4281f, PIN); o.caja(1.2, 0.08, 1.8, 0, 1.2, 0, 0xd9dcde, MET); o.cil(0.36, 0.42, 0.3, 0, 1.38, 0.3, 0xc98a3a, { ...MET, seg: 12 }); for (const s of [-1, 1]) { o.rueda(s * 0.6, 0.36, -0.4, 0.36, 0.1); for (const z of [-0.8, 0.8]) o.barra([s * 0.5, 1.2, z], [s * 0.5, 2.3, z], 0.06, 0xd9dcde, MET); } for (let i = 0; i < 6; i++) o.caja(1.5, 0.06, 0.36, 0, 2.34, (i - 2.5) * 0.36, i % 2 ? 0xf4f0e6 : 0xc4281f, { rug: 0.8 }); o.cil(0.24, 0.24, 0.6, 0, 0.42, 0.65, 0xd8dcdf, { ...MET, seg: 10 }); this.carro = o.malla(this.mc.base, T.sombras); this.grupo.add(this.cuerpo, this.techo, this.carro);
    this.A = { p: [x0, 1.32, 0], r: [0, 0, 0] }; this.At = { p: [x0, 2.6, 0], r: [0, 0, 0] }; this.Ac = { p: [x0, 0, -3.6], r: [0, 0, 0] };
    this.B = this.enCalle(3.5, l * (S - cub + 2.75), 1.15, l * 0.95, 0, l * 1.571); this.Bt = this.enCalle(-0.5, l * (S - 2.2), 0.72, -l * 0.5, 0.05, -l * 0.3); this.Bc = this.enCalle(8.5, l * (S - 1.6), 0.72, 0.9, 0, 1.5);
    this.cuerpos.push(this.cuerpo, this.techo, this.carro); this.queda(this.cuerpo, TK + 0.02); this.queda(this.techo, 1.27); this.queda(this.carro, 1.07); T.fx.ctx.escena.add(this.grupo);
    { const g = new THREE.PlaneGeometry(0.62, 0.8), q = new Obra(); q.geo(g, 0, 0, 0, 0xffffff, { reg: 'l_diario', rug: 0.9, met: 0, em: 0.06 }); this.pap = new THREE.InstancedMesh(q.geometria(), this.mc.base, NP); this.pap.frustumCulled = false; this.pap.receiveShadow = true; this.grupo.add(this.pap); const a = this.az; for (let i = 0; i < NP; i++) { const e = this.calle(a.r(-11, 17), l * a.r(-S * 0.8, S + 2.5), 0.05 + i * 0.0006); this.vuela.push({ x0: x0 + a.s() * 0.8, z0: a.s() * 2, x1: e[0], z1: e[2], y1: e[1], h: a.r(4, 13), t0: a.r(0, 0.3), d: a.r(2.4, 4.2), g: a.r(0, 6.28) }); } }
    this.en(0, () => { const m = this.mundo(x0, 0, -2.6); this.estallido(m.x, 1, m.z, 1.15, { semilla: 541, escombros: 26, humo: 0.5 }); this.fx.escombrar(LISTON, this.az, 24, m.x, 1.5, m.z, 1, 1, 2, -this.dx * l * 4, 6, -this.dz * l * 4, 8, 0.6, ver, 8); this.fx.brasas(m.x, 2, m.z, 60, 2.5, 8); });
    this.en(0.22, () => { const c = this.calle(5, l * (S - cub * 0.4)), m = this.mundo(c[0], 0, c[2]); this.estallido(m.x, 0.8, m.z, 0.6, { semilla: 542, mudo: true, escombros: 6, humo: 0 }); this.fx.brasero(m.x, m.z, 1.2, 2, 5); });
    this.en(TK, () => { const m = this.en3(this.cuerpo); this.fx.polvareda(m.x, 0, m.z, 2, 12, 7, 2.4, 0.3, 0.9); this.fx.escombrar(CHAPA, this.az, 18, m.x, 1, m.z, 2, 0.5, 2, 0, 6, 0, 8, 0.55, ver, 8); this.fx.rafaga(m.x, 0.8, m.z, 90, 16, 1); this.fx.sonar('metal', m.x, 1, m.z, 1.3); this.fx.sonar('golpe', m.x, 1, m.z, 1.1); this.fx.sacudir(m.x, 0, m.z, 0.9); this.cuerpo.material = this.mc.chamuscado; });
    this.en(1.25, () => { const m = this.en3(this.techo); this.fx.sonar('metal', m.x, 1, m.z, 0.9); this.fx.polvareda(m.x, 0, m.z, 1.5, 8, 4, 2, 0.3, 0.9); });
    this.pilar(0.03, -2.5, 0.85, 2.2); this.zona(2, 26, cub, 0.02, 1.15); this.pose(0);
  }
  protected override alReiniciar() { this.cuerpo.material = this.mc.base; }
  protected override previa(k: number, t: number, dt: number) { this.cuerpo.rotation.z = Math.sin(t * 43) * 0.014 * k; this.techo.position.y = 2.6 + Math.abs(Math.sin(t * 36)) * 0.08 * k; this.carro.rotation.y = Math.sin(t * 40) * 0.03 * k; const m = this.mundo(this.Ac.p[0], 0, this.Ac.p[2] + 0.65); this.fx.fuego(m.x, 0.8, m.z, 0.5, 0.9 + 2 * k, dt * 4, 0.3); if (this.fx.az.n() < dt * 16) this.fx.rafaga(m.x, 0.9, m.z, 24 + 30 * k, 12, 0.8); }
  protected pose(t: number) {
    vuelo(this.cuerpo, this.A, this.B, t, 0, TK, 1.7, [0, 0, 0], 0.18); vuelo(this.techo, this.At, this.Bt, t, 0, 1.25, 6.5, [1, 0, 1], 0.06); vuelo(this.carro, this.Ac, this.Bc, t, 0, 1.05, 3.4, [1, 0, 0], 0.12);
    const o = this.o3; for (let i = 0; i < NP; i++) { const v = this.vuela[i], k = lin(t, v.t0, v.t0 + v.d), s = 1 - (1 - k) ** 2, sub = lin(k, 0, 0.16), baja = lin(k, 0.16, 1), y = 1.4 + (v.h - 1.4) * (1 - (1 - sub) ** 2), viva = k < 1 ? 1 - baja * 0.4 : 0, b = t * 3.1 + v.g; o.position.set(v.x0 + (v.x1 - v.x0) * s + Math.sin(b) * 1.1 * viva * baja, k < 0.16 ? y : v.h + (v.y1 - v.h) * baja ** 1.15, v.z0 + (v.z1 - v.z0) * s + Math.cos(b * 0.8) * 0.9 * viva * baja); o.rotation.set(-Math.PI / 2 + (k < 1 ? Math.sin(b * 1.7) * 0.8 : 0), k < 1 ? Math.cos(b * 1.3) * 0.7 : 0, v.g + (k < 1 ? (1 - k) * 5 : 0)); o.scale.setScalar(t <= v.t0 ? 0.0001 : 1); o.updateMatrix(); this.pap.setMatrixAt(i, o.matrix); } this.pap.instanceMatrix.needsUpdate = true; this.pap.visible = t > 0;
  }
  protected override continuo(t: number, dt: number) { if (t > 0.5) this.animarRestos(dt); }
  protected override animarRestos(dt: number) { const m = this.mundo(this.B.p[0], 0, this.B.p[2]); this.fx.fuego(m.x, 2, m.z, 1.5, 2.8, dt, 0.7); const q = this.mundo(this.A.p[0], 0, -1.5); this.fx.fuego(q.x, 0.4, q.z, 1, 1.8, dt, 0.5); }
}

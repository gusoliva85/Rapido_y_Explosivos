import * as THREE from 'three';
import type { DefDetonador } from '../../nucleo/tipos';
import { Obra } from '../modelado';
import { Base, vuelo, type Pose, type Taller } from './base';
import { CHAPA, VIDRIO } from '../fx';
import { lin, tramo } from '../azar';
import { cola, fogonazo } from './llamas';

/** el camión de la cisterna y el colectivo tocan el piso */
const TC2 = 1.12, TB2 = 1.1;
/** uv plana vista desde los costados (para textos que se leen de ambos lados) */
export function uvLateral(g: THREE.BufferGeometry, largo: number, alto: number, y0 = 0) { if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i += 3) { const s = p.getX(i) + p.getX(i + 1) + p.getX(i + 2) >= 0 ? -1 : 1; for (let k = i; k < i + 3; k++) { u[k * 2] = 0.5 + (s * p.getZ(k)) / largo; u[k * 2 + 1] = (p.getY(k) - y0) / alto + 0.5; } } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; }

export class Cisterna extends Base {
  private camion: THREE.Mesh; private tanque: THREE.Mesh | null = null; private rolT = 0; private tapa: THREE.Mesh; private A: Pose; private B: Pose; private Tb: Pose; private gar: THREE.InstancedMesh | null = null; private gA: Pose[] = []; private gB: Pose[] = []; private gT: number[] = []; private o3 = new THREE.Object3D();
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4.5; this.repetible = true; const lado = this.despejar(1.4, true), o = new Obra(), garrafas = /garrafa/i.test(def.nombre), cr = { rug: 0.22, met: 0.85 }, neg = 0x15171a;
    o.caja(0.9, 0.28, 10.6, 0, 0.95, 0, neg, { rug: 0.7 });
    if (garrafas) this.cajaGarrafas(o); else { const o2 = new Obra(); {
    const o = o2; // el tanque es una pieza aparte: queda blanco y con el nombre a la vista aunque el camión se queme
    const tq = new THREE.CylinderGeometry(1.22, 1.22, 7.3, 26, 1, true); tq.rotateX(Math.PI / 2); o.geo(uvLateral(tq, 7.3, 2.44), 0, 2.36, -1.35, 0xffffff, { reg: 'cisterna', rug: 0.24, met: 0.35 });
    for (const [z, s] of [[-5, 1], [2.3, -1]]) { const c = new THREE.SphereGeometry(1.22, 26, 8, 0, 6.2832, 0, Math.PI / 2); c.scale(1, 0.32, 1); c.rotateX((-s * Math.PI) / 2); if (s > 0) o.geo(c, 0, 2.36, z, 0xdfe2e4, { rug: 0.22, met: 0.5 }); else o.geo(c, 0, 2.36, z, 0xdfe2e4, { rug: 0.22, met: 0.5 }); }
    for (const z of [-4.2, -2.6, -1, 0.6]) o.cil(1.26, 1.26, 0.09, 0, 2.36, z, 0xb9bdc0, { rx: Math.PI / 2, seg: 26, ...cr, abierto: true }); for (const z of [-3.6, -1.4, 0.8]) { o.cil(0.3, 0.3, 0.2, 0, 3.64, z, 0x9a9da0, cr); o.cil(0.22, 0.22, 0.08, 0, 3.76, z, 0xd3181e); }
    o.caja(0.6, 0.05, 6.6, 0, 3.6, -1.35, 0x8b8f92, { ...cr }); for (const x of [-0.4, 0.4]) o.barra([x, 3.9, -4.6], [x, 3.9, 1.9], 0.05, 0x8b8f92, cr); for (const y of [0.9, 1.4, 1.9, 2.4, 2.9, 3.4]) o.caja(0.5, 0.05, 0.05, 0, y, -5.5, 0x8b8f92, cr); for (const x of [-0.27, 0.27]) o.barra([x, 0.6, -5.5], [x, 3.9, -5.4], 0.05, 0x8b8f92, cr);
    } const g = o2.malla(this.mats.base, T.sombras); g.geometry.translate(0, -2.36, 1.35); g.position.set(0, 2.36, -1.35); this.tanque = g; }
    // cabina frontal
    o.caja(2.5, 2.5, 2.1, 0, 2.05, 4.2, 0xd3181e, { rug: 0.28, met: 0.3, caras: { pz: 'cabina', px: 'cabLado', nx: 'cabLado' } }); o.geo(new THREE.CylinderGeometry(0.9, 1.25, 0.7, 4, 1), 0, 3.62, 3.9, 0xd3181e, { ry: Math.PI / 4, rug: 0.3, met: 0.3 }); o.caja(2.5, 0.5, 2.5, 0, 0.75, 4.2, 0x24272a, { rug: 0.6 });
    for (const x of [-1.42, 1.42]) { o.caja(0.18, 0.6, 0.12, x, 2.5, 5.15, neg); o.cil(0.09, 0.09, 2.6, x * 0.75, 2.6, 2.75, 0xc9ccd0, cr); } for (const x of [-0.7, -0.35, 0, 0.35, 0.7]) o.caja(0.16, 0.08, 0.08, x, 3.4, 5.2, 0xffa030, { em: 2.2 }); for (const x of [-0.92, 0.92]) { o.caja(0.44, 0.2, 0.06, x, 0.82, 5.46, 0xfff2d0, { em: 1.8 }); o.caja(0.32, 0.16, 0.06, x, 1, -5.42, 0xff1a10, { em: 1.8 }); }
    for (const z of [4.2, 1.5, 0.35, -3, -4.15]) for (const x of [-1.05, 1.05]) o.rueda(x, 0.52, z, 0.52, 0.36); for (const x of [-1.15, 1.15]) { o.caja(0.05, 0.6, 3.2, x, 0.85, -1.3, 0xc9ccd0, cr); o.caja(0.5, 0.06, 2.6, x * 0.92, 1.12, -3.6, neg); }
    this.camion = o.malla(this.mats.base, T.sombras); if (this.tanque) this.camion.add(this.tanque); const p = new Obra(), c = new THREE.SphereGeometry(1.22, 20, 7, 0, 6.2832, 0, Math.PI / 2); c.scale(1, 0.4, 1); p.geo(c, 0, 0, 0, 0xdfe2e4, { rug: 0.3, met: 0.6 }); this.tapa = p.malla(this.mats.quemado, false); this.tapa.visible = false; this.grupo.add(this.camion, this.tapa); T.fx.ctx.escena.add(this.grupo);
    const af = this.calle(0, lado * (this.semi + 3.4)), g0 = this.calle(0, lado * this.semi); const fx = af[0] - g0[0]; const angosta = this.semi < 11, giro = garrafas ? -0.55 : angosta ? 0.3 : 0.62; this.A = { p: [0, 0, 0], r: [0, 0, 0] }; const roll = (fx > 0 ? -1 : 1) * (garrafas ? 1 : -1); /* la cisterna muestra el tanque al que viene, no el chasis */ this.rolT = -roll * 1.3; this.B = this.enCalle(garrafas ? 3 : 5, lado * (this.semi - (garrafas ? 5 : angosta ? 3.7 : 5.6)), 1.36, lado * giro, 0, 0); { const e = new THREE.Euler(0, this.enCalle(5, 0, 0, lado * giro).r[1], roll * 1.52, 'YXZ'); e.reorder('XYZ'); this.B.r = [e.x, e.y, e.z]; } this.Tb = { p: this.calle(20, lado * (this.semi + 3), 0.5), r: [1.2, 0.4, 0.2] };
    const cb = this.cubre(0.56, 30); this.cuerpos.push(this.camion); this.queda(this.camion, TC2 + 0.02);
    this.en(0.0, () => { const m = this.mundo(-Math.sign(fx) * 2.6, 2, -1); this.estallido(m.x, 1.4, m.z, garrafas ? 1.25 : 1.4, { semilla: 4, escombros: 40 }); /* del lado de afuera: el camión sale volando de la bola, no adentro */ this.camion.material = this.mats.chamuscado; this.tapa.visible = !garrafas; this.fx.escombrar(VIDRIO, this.az, 40, m.x, 3, m.z, 1, 1, 2, 0, 9, 0, 10, 0.18, 0xbfd4dc, 6); });
    if (!garrafas) for (const [t, a, d] of [[0.12, 7, 0.45], [0.24, -8, 0.4]]) this.en(t, () => { const c2 = this.calle(a, lado * (this.semi - cb * d)), m = this.mundo(c2[0], 1, c2[2]); this.estallido(m.x, 0.8, m.z, 0.62, { semilla: 5 + a, mudo: true, escombros: 8, humo: 0 }); this.fx.brasero(m.x, m.z, 1.2, 2, 5); }); // la nafta corre por la calle y prende
    this.en(TC2, () => { const m = this.mundo(this.B.p[0], 1, this.B.p[2]); this.estallido(m.x + this.dx * this.lado * 3, 1.2, m.z + this.dz * this.lado * 3, 0.8, { semilla: 6, escombros: 16, humo: 0.4, mudo: true }); this.fx.rafaga(m.x, 1, m.z, 110, 18, 1); this.fx.escombrar(CHAPA, this.az, 14, m.x, 1.5, m.z, 3, 0.5, 2, 0, 6, 0, 8, 0.7, 0x2e2c2b, 8); this.fx.polvareda(m.x, 0, m.z, 2.5, 12, 7, 2.6, 0.28, 0.9); this.fx.sonar('metal', m.x, 1, m.z, 1.3); this.fx.sacudir(m.x, 1, m.z, 0.8); });
    if (garrafas) this.armarGarrafas(cb); this.pilar(0.03, 1, garrafas ? 0.95 : 1.1); this.zona(2, 30, cb, 0.02, 1.2);
  }
  /** jaula baja con las garrafas paradas; las que vuelan son instancias aparte */
  private cajaGarrafas(o: Obra) { const cr = { rug: 0.4, met: 0.7 }; o.caja(2.5, 0.14, 7.6, 0, 1.12, -1.6, 0x3a3f44, { rug: 0.8 }); for (const y of [1.75, 2.35]) for (const x of [-1.2, 1.2]) o.caja(0.06, 0.1, 7.6, x, y, -1.6, 0xd9dcde, cr); for (const x of [-1.2, 1.2]) for (let z = -5.3; z <= 2.2; z += 1.25) o.caja(0.07, 1.3, 0.07, x, 1.78, z, 0xd9dcde, cr); for (const z of [-5.35, 2.15]) for (const y of [1.75, 2.35]) o.caja(2.4, 0.1, 0.06, 0, y, z, 0xd9dcde, cr); for (const x of [-1.24, 1.24]) o.caja(0.03, 0.5, 4.2, x, 2.05, -1.6, 0xf2b81e, { rug: 0.5 }); for (const x of [-0.8, -0.27, 0.27, 0.8]) for (let k = 0; k < 11; k++) { const z = -5 + k * 0.66; o.cil(0.23, 0.23, 0.62, x, 1.52, z, 0xc9ced2, { rug: 0.35, met: 0.6, seg: 10 }); o.cil(0.23, 0.1, 0.16, x, 1.9, z, 0xc9ced2, { rug: 0.35, met: 0.6, seg: 10 }); o.cil(0.09, 0.09, 0.14, x, 2.02, z, 0xd3181e, { seg: 8 }); } }
  private armarGarrafas(c: number) {
    const o = new Obra(), N = 9; o.cil(0.26, 0.26, 0.7, 0, 0, 0, 0xd8dcdf, { rug: 0.3, met: 0.6 }); o.cil(0.26, 0.1, 0.2, 0, 0.45, 0, 0xd8dcdf, { rug: 0.3, met: 0.6 }); o.cil(0.1, 0.1, 0.16, 0, 0.6, 0, 0xd3181e); this.gar = new THREE.InstancedMesh(o.geometria(), this.mats.base, N); this.gar.castShadow = this.T.sombras; this.gar.frustumCulled = false; this.grupo.add(this.gar);
    for (let i = 0; i < N; i++) { const av = -13 + (i * 26) / (N - 1), la = this.lado * (this.semi - 1 - ((i * 0.37) % 1) * (c - 2)); this.gA.push({ p: [((i % 3) - 1) * 0.7, 2.1, -4 + i * 0.7], r: [0, 0, 0] }); this.gB.push({ p: this.calle(av, la, 0.35), r: [1.5, i, 0] }); this.gT.push(0.55 + ((i * 5) % N) * 0.065); }
    this.gB.forEach((b, i) => this.en(this.gT[i], () => { const m = this.mundo(...b.p); this.fx.explosion(m.x, 0.5, m.z, 0.5, { semilla: 140 + i, humo: 0.25, polvo: false, escombros: 5, mudo: i % 3 !== 0, marca: i % 2 === 0, onda: false }); }));
  }
  private llamita(x: number, z: number, dt: number, k: number) { const m = this.mundo(x, 0, z); this.fx.fuego(m.x, 0.7, m.z, 0.8, 1 + 2.4 * k, dt * 4, 0.3); if (this.fx.az.n() < dt * 14) this.fx.rafaga(m.x, 1.2, m.z, 24 + 30 * k, 13, 0.8); }
  protected override previa(k: number, t: number, dt: number) { this.camion.rotation.z = Math.sin(t * 41) * 0.014 * k; this.camion.position.y = Math.abs(Math.sin(t * 33)) * 0.05 * k; this.llamita(-Math.sign(this.B.p[0]) * 1.3, -4 + 5 * k, dt, k); }
  protected override alReiniciar() { this.camion.material = this.mats.base; this.tapa.visible = false; }
  protected pose(t: number) { if (this.tanque) this.tanque.rotation.z = this.rolT * tramo(t, 0.1, TC2); vuelo(this.camion, this.A, this.B, t, 0, TC2, 2.6, [0, 0, 0], 0.08); if (this.tapa.visible) vuelo(this.tapa, { p: [0, 2.4, -5], r: [0, 0, 0] }, this.Tb, t, 0, 1.6, 9, [2, 0, 1], 0.12);
    const g = this.gar; if (g) { const o = this.o3; for (let i = 0; i < g.count; i++) { vuelo(o, this.gA[i], this.gB[i], t, 0.02, this.gT[i] - 0.02, 5 + (i % 3) * 2, [2, 0, 1], 0); o.scale.setScalar(t <= 0 || t >= this.gT[i] ? 0.0001 : 1); o.updateMatrix(); g.setMatrixAt(i, o.matrix); } g.instanceMatrix.needsUpdate = true; g.visible = t > 0 && t < 1.2; } }
  protected override continuo(t: number, dt: number) { if (t > TC2) this.animarRestos(dt); else { const p = this.camion.position, m = this.mundo(p.x, p.y, p.z), v = 1 / Math.max(dt, 1e-3), n = this.antes; if (t < 0.03) n.copy(m); cola(this.fx, m.x, 1.2 + m.y, m.z, this.grupo.rotation.y, 7, (m.x - n.x) * v, (m.z - n.z) * v, 3.4, 60, dt); n.copy(m); } if (this.gar && t < 1.1) for (let i = 0; i < this.gB.length; i += 2) { if (t > this.gT[i]) continue; const f = t / this.gT[i], a = this.gA[i].p, b = this.gB[i].p, m = this.mundo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + 4 * (5 + (i % 3) * 2) * f * (1 - f), a[2] + (b[2] - a[2]) * f); this.fx.fuego(m.x, m.y, m.z, 0.2, 0.9, dt * 5, 0); } }
  private antes = new THREE.Vector3();
  protected override animarRestos(dt: number) { this.arde(0, dt, 1.15, 2.3); }
}

/** camión con contenedor del Paseo del Bajo: mismas medidas que el colectivo, así rueda igual. El frente mira a +z */
function furgon() {
  const o = new Obra(), cr = { rug: 0.25, met: 0.9 }, rojo = 0xb2281c, neg = 0x141517;
  o.caja(1, 0.36, 11, 0, 0.82, 0, neg, { rug: 0.7 }); o.caja(2.5, 1.95, 8, 0, 2.0, -1.5, 0xc65a1e, { rug: 0.55, met: 0.3, reg: 'chapaV', caras: { nz: 'contP' } });
  for (const x of [-1, 1]) { for (const y of [1.08, 2.93]) o.caja(0.1, 0.13, 8.04, x * 1.22, y, -1.5, 0x8f3f14, { rug: 0.5, met: 0.3 }); for (const z of [2.46, -5.46]) o.caja(0.14, 1.98, 0.14, x * 1.2, 2, z, 0x8f3f14, { rug: 0.5, met: 0.3 }); o.caja(0.02, 0.62, 3.6, x * 1.262, 2.15, -1.3, 0xe9e2d2, { rug: 0.6 }); }
  o.caja(2.44, 1.2, 2.3, 0, 1.3, 4.45, rojo, { rug: 0.28, met: 0.35 }); o.caja(2.36, 1, 2.05, 0, 2.38, 4.35, rojo, { rug: 0.28, met: 0.35 }); o.caja(2.14, 0.78, 0.05, 0, 2.4, 5.39, 0x0c1116, { rug: 0.06, met: 0.6 }); o.caja(1.5, 0.62, 0.05, 0, 1.36, 5.61, 0x1c1d1f, { rug: 0.5, met: 0.5 }); for (let i = 0; i < 4; i++) o.caja(1.46, 0.05, 0.05, 0, 1.14 + i * 0.15, 5.65, 0xd6d9dc, cr);
  o.caja(2.5, 0.34, 0.26, 0, 0.62, 5.56, 0xd6d9dc, cr);
  for (const x of [-1, 1]) { o.caja(0.04, 0.72, 1.05, x * 1.185, 2.42, 4.7, 0x0c1116, { rug: 0.06, met: 0.6 }); o.caja(0.42, 0.24, 0.05, x * 0.92, 1.0, 5.62, 0xfff1cc, { em: 2 }); o.caja(0.34, 0.2, 0.05, x * 0.95, 0.9, -5.54, 0xd01810, { em: 1.4 }); o.caja(0.2, 0.56, 0.1, x * 1.42, 2.3, 5.2, neg); o.cil(0.09, 0.09, 1.9, x * 1.08, 2.15, 2.95, 0xc9ccd0, { ...cr, seg: 8 }); o.cil(0.34, 0.34, 1.3, x * 0.95, 0.85, 2.6, 0xb9bdc1, { ...cr, rx: Math.PI / 2, seg: 14 }); for (const z of [4.4, 1.5, -3.1, -4.35]) o.rueda(x * 1.06, 0.5, z, 0.5, 0.34); }
  return o;
}

/** carrocería del colectivo porteño, con las ruedas; el frente mira a +z */
function carroceria(linea: string) {
  const o = new Obra(), cr = { rug: 0.2, met: 0.95 };
  o.caja(2.5, 2.36, 11.2, 0, 1.66, 0, 0xe9e4d6, { rug: 0.3, met: 0.25, caras: { px: 'colectivo' + linea, nx: 'colectivo' + linea, pz: 'colFrente' + linea, nz: 'colCola' + linea } });
  const f = new THREE.Shape(); f.moveTo(-1.25, 0); f.lineTo(1.25, 0); f.lineTo(1.12, 0.2); f.lineTo(0.8, 0.32); f.lineTo(-0.8, 0.32); f.lineTo(-1.12, 0.2); const te = new THREE.ExtrudeGeometry(f, { depth: 11.2, bevelEnabled: false }); te.translate(0, 0, -5.6); o.geo(te, 0, 2.84, 0, 0xe9e4d6, { rug: 0.35, met: 0.1 });
  o.caja(1.7, 0.3, 2.6, 0, 3.25, -2.2, 0xd8d8d4, { rug: 0.6 }); o.caja(1.2, 0.16, 1.2, 0, 3.2, 2.2, 0xd8d8d4); for (const y of [0.42]) { o.caja(2.56, 0.24, 0.24, 0, y, 5.62, 0xd6d9dc, cr); o.caja(2.56, 0.24, 0.24, 0, y, -5.62, 0xd6d9dc, cr); }
  for (const x of [-1, 1]) { o.barra([x * 1.2, 2.7, 5.55], [x * 1.62, 2.5, 5.95], 0.05, 0x222, cr); o.caja(0.24, 0.5, 0.08, x * 1.64, 2.25, 5.98, 0x15171a); o.caja(0.36, 0.26, 0.05, x * 0.92, 0.94, 5.64, 0xfff1cc, { em: 2 }); for (const z of [3.55, -3.35]) { o.cil(0.62, 0.62, 0.04, x * 1.245, 0.58, z, 0x0c0d0e, { rz: Math.PI / 2, seg: 20 }); o.rueda(x * 1.1, 0.5, z, 0.5, 0.32); } o.caja(0.03, 0.1, 10.6, x * 1.26, 0.72, 0, 0xe8c040, cr); }
  return o;
}

export class Colectivo extends Base {
  private bus: THREE.Mesh; private hacia = 1;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4.5; const lado = this.despejar(1.35, true), camion = /^Cami/.test(def.nombre), o = camion ? furgon() : carroceria(/152/.test(def.nombre) ? '152' : '');
    this.bus = o.malla(this.mats.base, T.sombras); this.grupo.add(this.bus); T.fx.ctx.escena.add(this.grupo);
    // le explota el tanque de abajo y la explosión lo manda rodando de costado hasta el otro cordón: barre la calle entera
    this.repetible = true; const S = this.semi; this.L0 = lado * (S + 1.95); this.L1 = -lado * (S - 4.9); const e = this.calle(0, 0); this.hacia = Math.sign(e[0]) || 1; this.cuerpos.push(this.bus);
    this.en(0.0, () => { const m = this.mundo(-this.hacia * 3.2, 0.6, -1.5); this.estallido(m.x, 0.9, m.z, 1.35, { semilla: 11, escombros: 34, humo: 0.7 }); /* del lado de la vereda: lo empuja y lo deja a la vista */ this.bus.material = this.mats.chamuscado; this.fx.escombrar(VIDRIO, this.az, 110, m.x, 2.4, m.z, 3, 0.5, 3, 0, 7, 0, 11, 0.2, 0xcfe2ea, 6); });
    for (let i = 1; i < 6; i++) this.en(TB2 * (0.08 + i * 0.13), () => { const p = this.bus.position, d = i % 2 ? 4 : -4, m = this.mundo(p.x - this.hacia * 6.2, 0, p.z + d); fogonazo(this.fx, m.x, m.z, 0.8 + (i % 3) * 0.12); if (i % 2) this.fx.sonar('explosion', m.x, 1, m.z, 0.7); /* detrás del colectivo, por donde ya pasó */ this.fx.brasero(m.x, m.z, 1.3, 2, i < 3 ? 2.2 : 7); this.fx.sonar('metal', m.x, 1, m.z, 1.1); this.fx.sacudir(m.x, 1, m.z, 0.7); this.fx.escombrar(CHAPA, this.az, 9, m.x, 1.5, m.z, 2, 0.6, 2, 0, 7, 0, 9, 0.7, camion ? 0x8a3a16 : 0x123a86, 8); });
    this.en(TB2, () => { const m = this.mundo(this.bus.position.x, 1, this.bus.position.z); { const l = this.lado * 4.5; this.estallido(m.x + this.dx * l, 1.6, m.z + this.dz * l, 1.25, { semilla: 12, escombros: 24, humo: 0.6 }); } this.fx.rafaga(m.x, 0.5, m.z, 120, 20, 1); this.fx.polvareda(m.x, 0, m.z, 3, 13, 8, 2.8, 0.28, 0.9); this.fx.escombrar(VIDRIO, this.az, 40, m.x, 2, m.z, 4, 0.5, 4, 0, 3, 0, 6, 0.2, 0xcfe2ea, 6); this.fx.sonar('golpe', m.x, 1, m.z, 1.4); this.fx.sacudir(m.x, 1, m.z, 1.1); });
    this.barrido(2, 21, 0.04, TB2 * 0.96, (t) => this.donde(t).l); this.queda(this.bus, TB2 + 0.02); this.pilar(TB2, 3, 1.1, 3.5);
  }
  private L0 = 0; private L1 = 0;
  /** a los t segundos: metros a la derecha del eje y avance 0..1 */
  private donde(t: number) { const k = lin(t, 0, TB2), u = 1 - (1 - k) ** 1.5; return { l: this.L0 + (this.L1 - this.L0) * u, u, k }; }
  protected override previa(k: number, t: number, dt: number) { this.bus.rotation.z = Math.sin(t * 37) * 0.016 * k; this.bus.position.y = Math.abs(Math.sin(t * 29)) * 0.06 * k; const m = this.mundo(this.hacia * 0.6, 0, -5.4); this.fx.fuego(m.x, 0.9, m.z, 0.8, 1 + 2.4 * k, dt * 4, 0.4); if (this.fx.az.n() < dt * 14) this.fx.rafaga(m.x, 1.2, m.z, 24 + 30 * k, 13, 0.8); }
  protected override alReiniciar() { this.bus.material = this.mats.base; }
  protected pose(t: number) {
    const g = this.bus; g.rotation.order = 'YXZ'; if (t <= 0) { g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); return; }
    // una vuelta entera de campana, apoyado siempre en el canto que toca el piso, con un salto corto al salir
    const { l, u, k } = this.donde(t), P = this.enCalle(5 * u, l, 0, this.hacia * 0.62 * tramo(k, 0.45, 1)), th = 2 * Math.PI * tramo(k, 0, 0.94), C = 1.55, c = Math.cos(th), s = Math.sin(th), alto = Math.abs(c) * C + Math.abs(s) * 1.3 + 1.5 * Math.sin(Math.PI * Math.min(1, k * 1.9)) * (k < 0.53 ? 1 : 0) + 0.35 * Math.abs(Math.sin(k * 9)) * (1 - k) + 0.38 * Math.exp(-(((k - 0.63) / 0.07) ** 2)) /* el canto del techo no se entierra */;
    const y = P.r[1], dx = this.hacia * s * C; g.rotation.set(0, y, -this.hacia * th); g.position.set(P.p[0] - dx * Math.cos(y), P.p[1] + alto - c * C, P.p[2] + dx * Math.sin(y));
  }
  protected override continuo(t: number, dt: number) { if (t >= TB2) { this.animarRestos(dt); return; } const p = this.bus.position, m = this.mundo(p.x, 0, p.z), n = this.antes, r = this.grupo.rotation.y + this.bus.rotation.y, v = 1 / Math.max(dt, 1e-3); if (t < 0.03) n.copy(m); const vx = (m.x - n.x) * v, vz = (m.z - n.z) * v, q = Math.hypot(vx, vz) || 1, f = Math.min(1, 0.35 + q / 30); n.copy(m); /* al frenar la cola se achica: no se lo come */ cola(this.fx, m.x - (vx / q) * 3.4, 1.5, m.z - (vz / q) * 3.4, r, 10.5, vx, vz, 4.8 * f, 170 * f, dt); cola(this.fx, m.x - (vx / q) * 6.5, 0.5, m.z - (vz / q) * 6.5, r, 10, vx * 0.3, vz * 0.3, 4, 80, dt); }
  private antes = new THREE.Vector3();
  protected override animarRestos(dt: number) { this.arde(0, dt, 1.1, 2.7); }
}

/** Colectivo estacionado: le revienta el motor, se le va el freno y cruza la avenida en llamas hasta clavarse contra el otro cordón */
const TX = 2.4, LARGO_CRUCE = 48;
export class ColectivoCruza extends Base {
  private bus: THREE.Mesh; private L0: number; private L1: number; private park: number; private guia = new THREE.Object3D();
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4.6; this.repetible = true; this.llega = TX * 0.86; const S = this.semi, park = (this.park = this.lado); this.lado = -park; this.barre = park; this.L0 = park * (S + 1.95); this.L1 = -park * (S - 4.9); { const p = T.pista.punto(T.pista.envolver(this.s - LARGO_CRUCE), this.L0); this.grupo.position.set(p.x, p.y, p.z); this.oy = p.y; this.grupo.rotation.y = p.rumbo; }
    this.bus = carroceria(/152/.test(def.nombre) ? '152' : '').malla(this.mats.base, T.sombras); this.bus.rotation.order = 'YXZ'; this.guia.rotation.order = 'YXZ'; this.grupo.add(this.bus); T.fx.ctx.escena.add(this.grupo); this.cuerpos.push(this.bus); this.queda(this.bus, TX + 0.02);
    this.en(0, () => { const m = this.mundo(0, 1, -7.5); this.estallido(m.x, 1.2, m.z, 1.25, { semilla: 15, escombros: 24, humo: 0.6 }); this.bus.material = this.mats.chamuscado; this.fx.escombrar(VIDRIO, this.az, 90, m.x, 2.2, m.z, 2, 0.5, 2, 0, 5, 0, 9, 0.2, 0xcfe2ea, 6); });
    for (const f of [0.14, 0.32, 0.55, 0.8]) this.en(TX * f, () => { const p = this.bus.position, r = this.bus.rotation.y, m = this.mundo(p.x - Math.sin(r) * 7, 0, p.z - Math.cos(r) * 7); fogonazo(this.fx, m.x, m.z, 0.8); this.fx.sonar('explosion', m.x, 1, m.z, 0.6); this.fx.brasero(m.x, m.z, 1, 1.9, 4); /* reguero de gasoil prendido */ this.fx.sonar('metal', m.x, 1, m.z, 0.9); this.fx.sacudir(m.x, 1, m.z, 0.5); this.fx.escombrar(CHAPA, this.az, 6, m.x, 1, m.z, 1.5, 0.5, 1.5, 0, 6, 0, 6, 0.6, 0x1d6b46, 8); });
    this.en(TX * 0.86, () => { const p = this.donde(TX), m = this.mundo(p.x, 0, p.z); { const l = this.lado * 4.5; this.estallido(m.x + this.dx * l, 1.4, m.z + this.dz * l, 1.25, { semilla: 16, escombros: 30, humo: 0.6 }); } this.fx.rafaga(m.x, 0.8, m.z, 120, 20, 1.1); this.fx.sonar('golpe', m.x, 1, m.z, 1.5); this.fx.sacudir(m.x, 1, m.z, 1.1); this.fx.polvareda(m.x, 0, m.z, 3, 14, 9, 3, 0.3, 1); });
    this.pilar(TX * 0.86, 1, 1, 4); // tres círculos que viajan con el colectivo: solo mata donde está
    const paso = 0.05; for (let t = 0.02; t < TX * 0.94; t += paso) { const p = this.donde(t), y = p.rotation.y; for (const d of [-4.1, 0, 4.1]) { const m = this.mundo(p.x + Math.sin(y) * d, 0, p.z + Math.cos(y) * d); this.peligros.push({ x: m.x, z: m.z, radio: 2.6, desde: t - 0.03, hasta: Math.max(t + 0.05, Math.min(t + 0.62, TX * 0.94)) /* el reguero que deja sigue ardiendo atrás */, tipo: 'letal', fuerza: 1 }); } }
    { const p = this.donde(TX), m = this.mundo(p.x, 0, p.z); this.peligros.push({ x: m.x, z: m.z, radio: 20, desde: TX * 0.86, hasta: TX * 0.86 + 0.4, tipo: 'onda', fuerza: 20 }); }
    this.zonas.push({ s: this.s, s0: this.s - LARGO_CRUCE, s1: this.s + 5, lado: this.lado, cubre: 6.4, desde: 0, hasta: TX, cruza: [this.L0 * 0.98, this.L1] });
  }
  /** lugar y rumbo del colectivo a los t segundos, en coordenadas del grupo */
  private donde(t: number) { const k = lin(t, 0, TX), u = 1 - (1 - k) ** 1.35, e = u * u * (1.7 - 0.7 * u), de = Math.max(0.001, 3.4 * u - 2.1 * u * u), l = this.L0 + (this.L1 - this.L0) * e, giro = -Math.atan2((this.L1 - this.L0) * de, LARGO_CRUCE) * tramo(k, -0.05, 0.12), fin = tramo(k, 0.76, 1), g = giro * (1 - fin) + this.park * 0.785 * fin; const P = this.enCalle(-LARGO_CRUCE * (1 - u), l, 0, g), o = this.guia; o.position.set(...P.p); o.rotation.set(0, P.r[1], 0); return Object.assign(this.lugar, { x: o.position.x, y: o.position.y, z: o.position.z, rotation: o.rotation }); }
  private lugar = { x: 0, y: 0, z: 0, rotation: new THREE.Euler() };
  protected override previa(k: number, t: number, dt: number) { this.bus.rotation.z = Math.sin(t * 37) * 0.014 * k; this.bus.position.y = Math.abs(Math.sin(t * 29)) * 0.05 * k; this.bus.position.z = 0.5 * k * k; const m = this.mundo(0, 0, -5.6); this.fx.fuego(m.x, 1.2, m.z, 0.9, 1.2 + 2.4 * k, dt * 4, 0.5); if (this.fx.az.n() < dt * 14) this.fx.rafaga(m.x, 1.2, m.z, 24 + 30 * k, 13, 0.8); }
  protected override alReiniciar() { this.bus.material = this.mats.base; }
  protected pose(t: number) { const b = this.bus; if (t <= 0) { b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); return; } const p = this.donde(t), k = lin(t, 0, TX), v = (1 - k) ** 0.7; b.position.set(p.x, p.y + Math.abs(Math.sin(t * 17)) * 0.1 * v, p.z); b.rotation.set(-0.03 * v, p.rotation.y, this.park * (0.09 * Math.sin(k * 5) * v - 0.05 * tramo(k, 0.7, 1))); }
  protected override continuo(t: number, dt: number) { const p = this.bus.position, r = this.bus.rotation.y, a = this.fx.az; if (t < TX) { const w = r + this.grupo.rotation.y, v = 46 * (1 - t / TX), k = Math.min(1, 2.2 - (2 * t) / TX); for (const [d, y, tam, n, l] of [[-6.6, 2, 3.8, 70, 1], [-9.5, 0.5, 3.4, 50, 6], [-3, 3.4, 2.4, 26, 5]]) { const m = this.mundo(p.x + Math.sin(r) * d, 0, p.z + Math.cos(r) * d); cola(this.fx, m.x, y, m.z, w, l, Math.sin(w) * v * (d > -4 ? 3 : 1), Math.cos(w) * v * (d > -4 ? 3 : 1), tam, n * k, dt); } for (const [x, z] of [[-1.2, -4], [1.2, -4], [1.2, 3.5], [-1.2, 3.5]]) { const m = this.mundo(p.x + Math.cos(r) * x + Math.sin(r) * z, 0, p.z - Math.sin(r) * x + Math.cos(r) * z); if (a.n() < dt * 24) this.fx.rafaga(m.x, 0.15, m.z, 12, 9, 0.5); } } else this.animarRestos(dt); }
  protected override animarRestos(dt: number) { this.arde(0, dt, 1.1, 2.7); }
}

/** el helicóptero toca el piso */
const TH = 1.4;
export class Helicoptero extends Base {
  private nave = new THREE.Group(); private cuerpo: THREE.Mesh; private cola: THREE.Mesh; private rotor: THREE.Mesh; private rotCola: THREE.Mesh; private disco: THREE.Mesh; private red: THREE.Mesh; private barriles: THREE.Mesh[] = []; private Bb: Pose[] = []; private B: Pose; private r = 0; private discoMat: THREE.MeshBasicMaterial; private P0: [number, number, number] = [0, 0, 0]; private Bc: Pose;
  static ALT = 17;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 4.5; this.repetible = true; const lado = this.lado, cub = this.cubre(0.55, 36), o = new Obra(), b = 0xe8ebee, az = 0x0d2f63, ne = 0x14171a, cr = { rug: 0.3, met: 0.8 };
    { const h = lado * (this.semi - cub * 0.5); this.grupo.position.set(this.ox + this.dx * h, this.oy, this.oz + this.dz * h); }
    const cu = new THREE.SphereGeometry(1, 28, 18); cu.scale(1.25, 1.32, 3.1); o.geo(uvLateral(cu, 6.4, 2.7), 0, 0, 0.6, 0xffffff, { reg: 'heli', rug: 0.25, met: 0.3 }); const vi = new THREE.SphereGeometry(1, 24, 14, Math.PI * 0.02, Math.PI * 0.96, 0.62, 1.25); vi.scale(1.28, 1.36, 3.14); o.geo(vi, 0, 0.04, 0.62, 0x0d161d, { rug: 0.04, met: 0.75 });
    o.caja(1.1, 0.75, 2.6, 0, 1.35, 0.1, b, { rug: 0.4 }); o.cil(0.32, 0.24, 0.5, 0.34, 1.45, -1.4, ne, { rx: Math.PI / 2, ...cr }); o.cil(0.32, 0.24, 0.5, -0.34, 1.45, -1.4, ne, { rx: Math.PI / 2, ...cr }); o.cil(0.14, 0.12, 0.9, 0, 2, 0.3, 0x8a8d90, cr);
    for (const x of [-1.15, 1.15]) { o.cil(0.06, 0.06, 4.4, x, -1.95, 0.7, 0x2a2d30, { rx: Math.PI / 2, ...cr }); for (const z of [-0.5, 1.7]) o.barra([x * 0.5, -1.1, z], [x, -1.95, z], 0.07, 0x2a2d30, cr); } o.caja(0.18, 0.12, 0.18, 0, -1.36, 2, 0xff2010, { em: 5 });
    this.cuerpo = o.malla(this.mats.base, T.sombras);
    o.geo(new THREE.CylinderGeometry(0.2, 0.52, 5.4, 14), 0, 0.42, -4.7, b, { rx: -Math.PI / 2, rug: 0.35, met: 0.3 }); o.caja(0.12, 1.9, 1, 0, 1.3, -7.3, az, { rx: -0.35, rug: 0.35 }); o.caja(2.2, 0.08, 0.6, 0, 0.6, -6.3, b); o.caja(0.05, 0.05, 0.05, 0, 2.2, -7.6, 0xff3010, { em: 6 }); this.cola = o.malla(this.mats.base, T.sombras);
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; o.caja(0.34, 0.05, 5.3, Math.sin(a) * 2.85, 0, Math.cos(a) * 2.85, 0x1b1d20, { ry: a, rug: 0.6 }); o.caja(0.34, 0.055, 0.5, Math.sin(a) * 5.3, 0, Math.cos(a) * 5.3, 0xf2c21e, { ry: a }); } o.cil(0.26, 0.2, 0.3, 0, 0.05, 0, 0x55585b, cr); this.rotor = o.malla(this.mats.base, false); this.rotor.position.set(0, 2.45, 0.3);
    for (let i = 0; i < 2; i++) o.caja(0.04, 1.9, 0.16, 0, 0, 0, 0x1b1d20, { rx: (i * Math.PI) / 2 }); this.rotCola = o.malla(this.mats.base, false); this.rotCola.position.set(0.2, 1.5, -7.5);
    this.discoMat = new THREE.MeshBasicMaterial({ color: 0x20262b, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }); this.disco = new THREE.Mesh(new THREE.RingGeometry(0.8, 5.5, 40), this.discoMat); this.disco.rotation.x = -Math.PI / 2; this.disco.position.copy(this.rotor.position);
    const bar = () => { const q = new Obra(); q.cil(0.42, 0.42, 1.2, 0, 0, 0, 0xffffff, { reg: 'barril', rug: 0.45, met: 0.4, seg: 16 }); for (const y of [-0.6, -0.2, 0.2, 0.6]) q.cil(0.45, 0.45, 0.06, 0, y, 0, 0x7a1515, { seg: 16, rug: 0.5, met: 0.6 }); return q; };
    for (const [x, z] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) o.barra([0, 5.4, 0], [x, 1.5, z], 0.05, 0x2b2b2b); o.barra([0, 5.4, 0], [0, 7.4, 0], 0.07, 0x2b2b2b); o.caja(3.6, 0.16, 3.6, 0, -0.75, 0, 0x7d5c38, { reg: 'madera' }); for (const x of [-1.75, 1.75]) for (const z of [-1.75, 1.75]) o.barra([x, -0.7, z], [x, 1.6, z], 0.06, 0x2b2b2b); this.red = o.malla(this.mats.base, T.sombras);
    this.red.position.set(0, -9.2, 0.3); this.nave.add(this.cuerpo, this.cola, this.rotor, this.rotCola, this.disco, this.red); this.grupo.add(this.nave); const gb = bar().geometria();
    for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(gb, this.mats.base); m.castShadow = T.sombras; this.barriles.push(m); this.grupo.add(m); const av = -15 + (i * 30) / 7, la = lado * (this.semi - 1.2 - ((i * 0.37) % 1) * (cub - 2.4)); this.Bb.push({ p: this.calle(av, la, 0.5), r: [this.az.r(0, 3), this.az.r(0, 6), 1.57] }); }
    T.fx.ctx.escena.add(this.grupo); this.cuerpos.push(this.cuerpo, ...this.barriles); this.B = this.enCalle(5, lado * (this.semi - 2.6), 1.12, lado * 0.5, 0.06, lado * 0.5); this.queda(this.cuerpo, TH + 0.04); this.queda(this.cola, TH + 0.04); this.Bc = { p: this.calle(-6, -lado * (this.semi + 3.5), 0.7), r: [0.1, 1.2, 0.5] };
    this.en(0.0, () => { const m = this.punto(-6); this.fx.explosion(m.x, m.y, m.z, 0.75, { aire: true, semilla: 21, humo: 0.5 }); this.fx.sonar('helicoptero', m.x, m.y, m.z, 1); this.cola.material = this.mats.chamuscado; });
    this.barriles.forEach((_, i) => this.en(this.tb(i), () => { const m = this.mundo(...this.Bb[i].p); this.fx.explosion(m.x, 0.6, m.z, 0.62 + (i % 3) * 0.12, { semilla: 30 + i, humo: 0.25, escombros: 9, polvo: i % 2 === 0, mudo: i % 2 === 1 }); this.barriles[i].visible = false; }));
    this.en(TH, () => { const m = this.mundo(...this.B.p); this.cuerpo.material = this.rotor.material = this.mats.chamuscado; this.rotor.visible = this.disco.visible = false; this.red.visible = false; this.fx.explosion(m.x, 1.3, m.z, 1.3, { semilla: 41, escombros: 44 }); this.fx.escombrar(VIDRIO, this.az, 50, m.x, 2, m.z, 1, 1, 1, 0, 8, 0, 10, 0.2, 0xcfe2ea, 6); });
    this.en(TH + 0.02, () => { const m = this.mundo(...this.B.p); this.fx.pilar(m.x, m.z, 1); }); this.zona(0, 36, cub, 0.62, 1.1);
  }
  protected override previa(k: number, _t: number, dt: number) { const m = this.punto(-3.6); this.fx.fuego(m.x, m.y, m.z, 0.5, 1 + 2 * k, dt * 5, 0.8); if (this.fx.az.n() < dt * 16) this.fx.rafaga(m.x, m.y, m.z, 14 + 16 * k, 10, 0.8); this.nave.rotation.z += Math.sin(this.reposo * 17) * 0.12 * k; this.nave.rotation.x += Math.sin(this.reposo * 13) * 0.08 * k; this.nave.position.y -= 1.5 * k * k; this.P0 = [this.nave.position.x, this.nave.position.y, this.nave.position.z]; this.acomodar(); }
  private tb(i: number) { return 0.66 + (i % 4) * 0.12 + (i > 3 ? 0.06 : 0); }
  private pv = new THREE.Vector3(); private punto(z: number) { this.nave.updateWorldMatrix(true, false); this.pv.set(0, 0, z).applyMatrix4(this.nave.matrixWorld); this.pv.y -= this.oy; return this.pv; }
  protected override alReiniciar() { for (const m of [this.cuerpo, this.cola, this.rotor]) m.material = this.mats.base; this.rotor.visible = this.disco.visible = this.red.visible = true; this.cola.position.set(0, 0, 0); this.cola.rotation.set(0, 0, 0); for (const b of this.barriles) b.visible = true; }
  private flotar(t: number) { const n = this.nave; n.position.set(Math.sin(t * 0.33) * 2, Helicoptero.ALT + Math.sin(t * 0.8) * 0.6, Math.sin(t * 0.21) * 3); n.rotation.set(0.06 * Math.sin(t * 0.5), Math.sin(t * 0.17) * 0.5 + 0.4, -0.1 * Math.cos(t * 0.33)); this.P0 = [n.position.x, n.position.y, n.position.z]; this.acomodar(); }
  private acomodar() { const n = this.nave; for (let i = 0; i < 8; i++) { const b = this.barriles[i], x = ((i % 3) - 1) * 1.02, z = (Math.floor(i / 3) - 1) * 1.02; b.position.set(x, -9.2 + 0.02, z + 0.3).applyEuler(n.rotation).add(n.position); b.rotation.copy(n.rotation); } }
  protected override quieto(t: number, dt: number) { this.r += dt * 26; this.rotor.rotation.y = this.r; this.rotCola.rotation.x = this.r * 1.7; this.flotar(t); if (this.az && Math.hypot(this.fx.cam.x - this.ox, this.fx.cam.z - this.oz) < 90) this.fx.humareda(this.ox, 0.4, this.oz, 9, 5, 0.5, dt, 0.4, 0.4, 1, 0.25); }
  protected pose(t: number) {
    if (t <= 0) { this.flotar(this.reposo); return; } const n = this.nave, A: Pose = { p: this.P0, r: [0, 0.4, 0] }, k = lin(t, 0, TH);
    if (t < TH) { const f = k * k; n.position.set(A.p[0] + (this.B.p[0] - A.p[0]) * k, A.p[1] + 1.8 * Math.sin(k * 3) * (1 - k) + (this.B.p[1] - A.p[1]) * f, A.p[2] + (this.B.p[2] - A.p[2]) * k); n.rotation.set(0.25 * Math.sin(k * 9), 0.4 + k * k * 11, 0.5 * Math.sin(k * 7) * k + k * 0.6); this.r += 0.3; this.rotor.rotation.y = this.r; }
    else { n.position.set(...this.B.p); n.rotation.set(...this.B.r); }
    if (t > 0.05) { this.rotCola.visible = false; } else this.rotCola.visible = true;
    for (let i = 0; i < 8; i++) { const b = this.barriles[i], ti = this.tb(i); vuelo(b, { p: [A.p[0] + ((i % 3) - 1), A.p[1] - 9.2, A.p[2] + (Math.floor(i / 3) - 1)], r: [0, 0, 0] }, this.Bb[i], t, 0.05, ti - 0.05, 0.6, [1, 0, 0], 0); if (t > 0) b.visible = t < ti; }
    this.cola.position.set(0, 0, 0); if (t > TH) { this.cola.position.set(-1.4, -0.3, -0.6); this.cola.rotation.set(0.2, 0.7, 0); } else this.cola.rotation.set(0, 0, 0);
  }
  protected override continuo(t: number, dt: number) { if (t < TH) { const m = this.punto(-4.6); this.fx.fuego(m.x, m.y, m.z, 0.8, 2.4, dt * 6, 0.8); } else this.animarRestos(dt); }
  protected override animarRestos(dt: number) { this.arde(0, dt, 1.1, 1.8); }
}

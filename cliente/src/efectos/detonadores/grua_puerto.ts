// SÚPER de la grúa del puerto: el ferry rápido entra al puerto sin frenar, se sube al muelle y se lleva puesta la grúa. Revientan las patas, se cortan los cables y la pluma se parte en dos. La mitad larga se clava en la avenida y la levanta de un palancazo; la corta se incrusta en la esquina de la terminal y queda de rampa de salida.
// La torre no se cae: queda torcida, con los cables sueltos colgando. Todo es función del tiempo: en línea se ve igual en todas las máquinas.
import * as THREE from 'three';
import type { DefDetonador } from '../../nucleo/tipos';
import { Azar, lin, mez } from '../azar';
import { Obra } from '../modelado';
import { vuelo, type Pose, type Taller } from './base';
import { CASCOTE, CHAPA, LISTON, VIDRIO } from '../fx';
import { Rampa, type V3 } from './rampa';
import { FERRY, ferry } from './causas';
import { Piezas, Sigue } from './sigue';
import { CABEZA, GRUA, mallaCabeza, mallaCarga, mallaColgado, mallaPercha, mallaPluma, mallaTorre, PT, TER, UW } from '../../mundo/terminal';
import { terminalRota } from '../../mundo/terminal_rota';
import type { Malla } from '../../mundo/geo';

/** cuánto se corre la torre por cada metro de alto cuando queda torcida */
const KX = -0.25, KZ = 0.335;
/** la carga: segundo en que se le cortan los cables, largo de esos cables y dónde termina cada contenedor. La cabeza de la torre se suelta en TH y cae en el patio */
const TL = 2.3, CABLE = 17, TH = 2.25, DH = 1.45, CAE: V3 = [-318, 5.5, -1324], GR = 1.3, RUMBO = Math.atan2(-117.3, 39.2);
const FIN: Pose[] = [{ p: [-447, 3, -1231.5], r: [0.16, 1.2, 0.5] }, { p: [-429, 1.9, -1228], r: [0.05, 1.9, 1.62] }, { p: [-411, 2.4, -1231], r: [-0.12, 0.7, 0.2] }, { p: [-436, 5.4, -1233], r: [0.34, 2.2, 0.35] }];
/** la pluma larga y la plataforma: [punta de la torre, otra punta], antes y después */
const B0: [V3, V3] = [[-368.7, 43.1, -1290.8], [-486, 43.1, -1251.6]], B1: [V3, V3] = [[-357, 17, -1277], [-474, 1.2, -1238]], A0: [V3, V3] = [[-344, 43.1, -1299], [-368.7, 43.1, -1290.8]];
/** dónde termina la proa del ferry (planta de la terminal) y hacia dónde viene. Queda a más de seis metros de la calzada */
const PROA = PT(106, 0, 31), HX = -0.5, HZ = 0.866;
interface Cable { /** de dónde cuelga */ a: () => V3; /** a qué está atado mientras no se corta */ b?: () => V3; /** segundo en que se corta (o en que aparece, si no estaba atado) */ corte: number; largo: number; fase: number; g: number; dir: V3; dir0?: V3 }
const _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), ALTO = new THREE.Vector3(0, 1, 0), _e = new THREE.Euler();
const dist = (a: V3, b: V3) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), entre = (a: V3, b: V3, k: number, ky = k): V3 => [mez(a[0], b[0], k), mez(a[1], b[1], ky), mez(a[2], b[2], k)];

export class GruaCae extends Rampa {
  protected TC = 3.5; readonly trasCurva = true;
  private torre: THREE.Mesh; private plA: THREE.Mesh; private plB: THREE.Mesh; private colgado: THREE.Mesh; private avenida = new THREE.Group(); private caja = new THREE.Group(); private sala: THREE.Object3D | null = null; private A1: [V3, V3];
  private cabeza: THREE.Mesh; private percha: THREE.Mesh; private carga: THREE.Mesh[] = []; private zT = 84; private cargaVe = true; private suelta0: Pose[] | null = null;
  private barco: THREE.Mesh; private cede = 0; private empujon = 0;
  private cables: Cable[] = []; private hilos: THREE.InstancedMesh; private SEG: number; private corte = 0; private T1 = 0; private lamparas: V3[]; private fuegos: V3[]; private reloj = 0; private chorro = 0;
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 8.2; this.retraso(1.3); this.barco = ferry(T); this.barco.visible = false; this.W.add(this.barco); const a = new Azar(8181), bajo = !T.sombras, r = this.R, TC = this.TC, ini = r.propio.indexOf(1), iL = this.idx(-352, -1279), iS = this.idx(-474, -1265);
    // ---- la grúa: está siempre, parada hasta que la vuelan ----
    const malla = (M: Malla, n: string) => { const m = new THREE.Mesh(M.geometria(), this.matMundo); m.name = n; m.castShadow = T.sombras; m.receiveShadow = true; return m; };
    this.torre = malla(mallaTorre(bajo), 'grua_torre'); this.torre.matrixAutoUpdate = false; this.torre.geometry.boundingSphere!.radius += 14; this.plA = malla(mallaPluma(GRUA.A.largo, GRUA.A.an, 6, true), 'grua_plataforma'); this.plB = malla(mallaPluma(GRUA.B.largo, GRUA.B.an, bajo ? 14 : 22, false), 'grua_pluma'); this.colgado = malla(mallaColgado(25), 'grua_colgado'); this.cabeza = malla(mallaCabeza(), 'grua_cabeza'); this.cabeza.matrixAutoUpdate = false; this.percha = malla(mallaPercha(CABLE), 'grua_percha'); for (const col of [[0.07, 0.2, 0.42], [0.5, 0.1, 0.05], [0.06, 0.3, 0.16], [0.55, 0.33, 0.04]] as [number, number, number][]) this.carga.push(malla(mallaCarga(col), 'grua_carga')); this.W.add(this.torre, this.plA, this.plB, this.colgado, this.cabeza, this.percha, ...this.carga);
    // la plataforma queda apoyada justo al ras del camino: del labio del salto, 26 m para adentro
    { const paso = r.largo / (r.n - 1), i = iL - Math.round(GRUA.A.largo / paso), p = this.P(iL, 0, 0.1), q = this.P(i, 0, 0.1), l = dist(p, q); this.A1 = [p, entre(p, q, GRUA.A.largo / l)]; }
    // ---- lo que queda roto ----
    const rota = terminalRota(T.pista, bajo); this.lamparas = rota.lamparas; const suma = (M: Malla, g: THREE.Object3D, n: string) => { const m = malla(M, n); m.matrixAutoUpdate = false; g.add(m); return m; };
    suma(rota.calle, this.avenida, 'grua_calle'); suma(rota.caja, this.caja, 'grua_caja'); suma(rota.fin, this.ruina, 'grua_derrumbe'); this.sala = suma(rota.sala, this.ruina, 'grua_sala'); this.W.add(this.avenida, this.caja);
    rota.volados.forEach((v, i) => { const g = v.m.geometria(); g.translate(...v.c); this.suelta('cont' + i, g, this.matMundo, v.desde, i ? TC + 0.02 + i * 0.05 : TC - 1.25, i ? 0.85 + i * 0.12 : 1.3, i ? 7 + i * 1.6 : 0.5, new THREE.Vector3(a.s(), a.s() * 0.4, a.s()), i ? 1 : 0.4); });
    // ---- frente y esquina de la terminal: se cortan de la terminal de verdad ----
    const { ux, uz } = TER, du = -464 * ux - 1280 * uz, dw = -464 * uz + 1280 * ux; this.tomar('terminal', [...[0, 9, 18, 27, 80, 93].map((d) => ({ n: [ux, 0, uz] as V3, d: d + du })), ...[1, 13, 20].map((d) => ({ n: [uz, 0, -ux] as V3, d: d + dw })), ...[4.9, 9].map((d) => ({ n: [0, 1, 0] as V3, d }))], ([x, y, z]) => {
      const [u, w] = UW(x, z); if (x > -356 && z > -1266) return 'fijo'; if (y > 4.9 && u > 0 && u < 27 && w < 13) return `f${Math.floor(u / 9)}_${y > 9 ? 1 : 0}_${w < 1 ? 0 : 1}`; if (y > 4.9 && u > 80 && w < 20) return `e${u > 93 ? 1 : 0}_${y > 9 ? 1 : 0}_${w < 1 ? 0 : u > 105 ? 2 : 1}`; return 'fijo'; });
    for (const q of this.tr) { if (q.B || q.k === 'fijo') continue; const f = q.k[0] === 'f', [u, w] = UW(q.c.x, q.c.z), p = PT(u + a.s() * 3, f ? a.r(1, 4) : a.r(-1, 2), w + (f ? a.r(5, 12) : a.r(-6, 3))); q.t0 = f ? TC - 0.12 + a.r(0, 0.12) : 2.85 + a.r(0, 0.35); q.dur = a.r(0.55, 0.85); q.alto = f ? a.r(0.5, 2) : 0; q.giro.set(a.s(), a.s(), a.s()).normalize(); q.polvo = true; q.B = { p: new THREE.Vector3(...p), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(a.s() * 1.4, a.s(), a.s() * 1.4)) }; }

    // ---- cables ----
    const torre = (p: V3) => () => this.tuerce(p), enB = (x: number, z: number) => (): V3 => { _p.set(x, 3.4, z).applyMatrix4(this.plB.matrix); return [_p.x, _p.y, _p.z]; }, enA = (x: number, z: number) => (): V3 => { _p.set(x, 3.4, z).applyMatrix4(this.plA.matrix); return [_p.x, _p.y, _p.z]; }, V = GRUA.vertice, c = (o: Partial<Cable> & Pick<Cable, 'a' | 'corte' | 'largo'>) => this.cables.push({ fase: a.r(0, 6.28), g: 0.1, dir: [a.s(), 0, a.s()], ...o });
    const punta = (p: V3) => (): V3 => { if (this.T1 < TH) return this.tuerce(p); _p.set(p[0] - CABEZA[0], p[1] - CABEZA[1], p[2] - CABEZA[2]).applyMatrix4(this.cabeza.matrix); return [_p.x, Math.max(0.5, _p.y), _p.z]; };
    for (const s of [-1, 1]) { const e: V3 = [V[0], V[1], V[2] + s * 0.8]; c({ a: punta(e), b: enB(s * 4.2, 100), corte: TH + 0.25 + s * 0.1, largo: 24 + s * 4, g: 0.11 }); c({ a: enB(s * 4.2, 100), corte: TH + 0.25 + s * 0.1, largo: 9, g: 0.09, dir: [0.2, 0.9, 0.2] }); c({ a: punta(e), b: enB(s * 4.2, 48), corte: s > 0 ? 0.85 : 1.15, largo: s > 0 ? 42 : 33, g: 0.11 }); c({ a: punta(e), b: enA(s * 6.9, 25), corte: s > 0 ? 1.5 : 1.75, largo: s > 0 ? 27 : 36 }); c({ a: punta(e), b: punta([-307 + s, 48.6, -1318 + s]), corte: 2.1 + s * 0.12, largo: 31 + s * 3 }); c({ a: enB(s * 4.2, 48), corte: s > 0 ? 0.85 : 1.15, largo: 7, g: 0.09, dir: [0.2, 0.9, 0.2] }); }
    // los del aparejo, que quedan colgando sobre la salida
    for (const [p, l, t] of [[[-345, 40, -1291], 25, 1.95], [[-339, 40, -1288], 26, 2.1], [[-334.8, 40, -1286], 23, 2.25], [[-342, 40, -1290], 20, 2.4], [[-348.2, 40, -1302], 24, 2.05]] as [V3, number, number][]) c({ a: torre(p), corte: t, largo: l, dir: [a.s(), 0.6, a.s()] });
    rota.cuelgan.forEach((p, i) => c({ a: () => p, corte: TC, largo: [4.6, 3.6, 5, 4.2, 4.4, 3.4, 4][i], g: 0.05, dir: [a.s(), 0.5, a.s()] }));
    this.SEG = bajo ? 7 : 12; { const o = new Obra(); o.geo(new THREE.CylinderGeometry(1, 1, 1, bajo ? 4 : 5, 1, true), 0, 0.5, 0, 0x17171a, { met: 0.35, rug: 0.55 }); this.hilos = new THREE.InstancedMesh(o.geometria(), this.mats.base, this.cables.length * (this.SEG + 3)); this.hilos.name = 'grua_cables'; this.hilos.frustumCulled = false; this.hilos.castShadow = T.sombras; this.W.add(this.hilos); }

    // ---- la función: patas, cables, pluma, palancazo ----
    const F = this.fx, az = this.az, chispazo = (p: V3, n: number, v = 26) => { F.rafaga(p[0], p[1], p[2], n, v, 1.1, 14, 9, 4, 0.045); F.rafaga(p[0], p[1], p[2], n >> 1, v * 0.5, 0.7, 6, 9, 16, 0.04); };
    GRUA.pie.forEach((p, i) => this.en(i * 0.17, () => { F.explosion(p[0], 2, p[2], 1.05 + (i % 2) * 0.3, { semilla: 810 + i, humo: 0.35, escombros: 26, mudo: i === 2 }); F.escombrar(CHAPA, az, 14, p[0], 2, p[2], 1, 1, 1, 0, 9, 0, 9, 0.8, 0xb8481c, 8); F.sacudir(p[0], 0, p[2], 0.7); if (i % 2) F.sonar('metal', p[0], 5, p[2], 1.5); }));
    for (const q of this.cables.filter((x) => x.b && x.corte < 9)) this.en(q.corte, () => { const p = q.a(), e = entre(p, q.dir0 ? [p[0] + q.dir0[0] * 60, p[1] + q.dir0[1] * 60, p[2] + q.dir0[2] * 60] : p, 1); chispazo(p, 70, 30); chispazo(e, 60, 24); F.sonar('metal', p[0], p[1], p[2], 1.7); F.sacudir(-430, 0, -1255, 0.35); });
    this.en(1.25, () => { const p = B0[0]; F.explosion(p[0], p[1], p[2], 1.7, { aire: true, semilla: 820, escombros: 40, humo: 0.35 }); F.escombrar(CHAPA, az, 40, p[0], p[1], p[2], 3, 2, 3, 0, 6, 0, 13, 1.1, 0xb8481c, 9); chispazo(p, 200, 38); F.sonar('metal', p[0], 30, p[2], 2); F.sacudir(p[0], 0, p[2], 1.2); });
    for (let i = 0; i < 5; i++) this.en(1.6 + i * 0.3, () => { const p = this.tuerce([-342 + az.s() * 5, 14 + i * 6, -1300 + az.s() * 8]); chispazo(p, 80); F.explosion(p[0], p[1], p[2], 0.55, { aire: true, semilla: 825 + i, humo: 0.2, escombros: 8, mudo: i % 2 === 0, onda: false }); });
    this.en(2.9, () => { const p = PT(93, 13, 8); F.explosion(p[0], 12, p[2], 1.5, { aire: true, semilla: 832, escombros: 34, humo: 0.35 }); F.escombrar(VIDRIO, az, 80, p[0], 9, p[2], 9, 4, 8, 3, 3, 5, 9, 0.5, 0xbfd8e2, 9); F.escombrar(CASCOTE, az, 40, p[0], 11, p[2], 8, 2, 7, 0, -2, 0, 7, 0.9, 0xc9c4b8, 9); F.sonar('vidrio', p[0], 9, p[2], 1.6); F.sonar('metal', p[0], 9, p[2], 1.8); F.sacudir(p[0], 0, p[2], 1); });
    // la carga se suelta y cae delante de la terminal; atrás se viene abajo toda la cabeza de la torre
    this.en(1.3, () => { const p = this.gancho(1.3); chispazo(p, 160, 30); F.sonar('metal', p[0], p[1], p[2], 2); });
    this.en(TL, () => { const p = this.gancho(TL); chispazo(p, 220, 34); F.explosion(p[0], p[1], p[2], 1.1, { aire: true, semilla: 850, escombros: 24, humo: 0.25 }); F.sonar('metal', p[0], p[1], p[2], 2); });
    FIN.forEach((f, i) => this.en(TC - 0.08 + i * 0.15, () => { const [x, , z] = f.p; F.derrumbe(x, 1, z, 7, 9, 8, 3, 6); F.escombrar(CHAPA, az, 26, x, 2, z, 3, 1, 3, 0, 10, 0, 11, 1.2, [0x1b4a86, 0xa8301c, 0x1f6a3c, 0xb8781a][i], 9); F.escombrar(LISTON, az, 30, x, 2, z, 3, 1, 3, 0, 9, 0, 10, 0.9, 0xb08a52, 9); chispazo([x, 1.5, z], 130, 28); F.sonar('metal', x, 1, z, 2); F.sonar('golpe', x, 1, z, 1.6); F.sacudir(x, 0, z, 1.2); if (i % 2) F.explosion(x, 1.5, z, 1.3, { semilla: 852 + i, escombros: 24, humo: 0.35 }); }));
    this.en(TH, () => { const p = this.tuerce([-336, 41, -1301]); for (const d of [-6, 0, 6]) F.explosion(p[0] + d, p[1], p[2] - d * 0.6, 1.4, { aire: true, semilla: 860 + d, escombros: 28, humo: 0.35, mudo: d !== 0 }); chispazo(p, 260, 36); F.escombrar(VIDRIO, az, 60, p[0], p[1], p[2], 5, 2, 5, 0, 3, 0, 9, 0.5, 0xbfd8e2, 9); F.sonar('explosion_grande', p[0], 30, p[2], 1.6); });
    this.en(TH + DH, () => { const [x, , z] = CAE; F.derrumbe(x, 2, z, 16, 22, 15, 5, 9); F.agua(x + 6, 0, z - 8, 8, 30, 24, 7); F.explosion(x, 4, z, 2.3, { semilla: 864, escombros: 60, humo: 0.5 }); F.escombrar(CHAPA, az, 60, x, 5, z, 8, 3, 8, 0, 14, 0, 14, 1.5, 0xb8481c, 11, 1); F.escombrar(CASCOTE, az, 40, x, 3, z, 8, 2, 8, 0, 12, 0, 12, 1.2, 0x8f897e, 10); chispazo([x, 4, z], 300, 40); F.sonar('derrumbe', x, 3, z, 2); F.sonar('golpe', x, 3, z, 2); F.sacudir(x, 0, z, 2); });
    this.en(TC + 1.5, () => { const p = this.tuerce([-343, 20, -1298]); chispazo(p, 160, 24); F.sonar('metal', p[0], p[1], p[2], 2); F.sonar('derrumbe', p[0], p[1], p[2], 0.9); F.sacudir(p[0], 0, p[2], 0.8); F.escombrar(CHAPA, az, 30, p[0], 26, p[2], 6, 6, 6, 0, 0, 0, 5, 1, 0xb8481c, 9); });
    // la punta entra en la avenida y la avenida salta, desde el golpe hacia los dos lados
    const X = -478, Z = -1243; this.lluvia(-492, -1240, 34, 0x8f897e, 46); this.golpazo(X, Z, Math.PI / 2, [[-556, -1236], [-536, -1239], [-516, -1240], [-494, -1238], [-478, -1238], [-458, -1240], [-430, -1240], [-404, -1241]]); this.parte(Math.max(0, ini), iS, 9);
    this.en(TC, () => { chispazo([X, 2, Z], 320, 46); F.escombrar(CASCOTE, az, 70, X - 14, 2, Z - 6, 12, 1, 6, 0, 15, 0, 11, 1.3, 0x3a3a3c, 11, 1.2); F.sonar('metal', X, 2, Z, 2); });
    this.en(TC + 0.08, () => { for (const u of [4, 13, 22]) { const p = PT(u, 9, 1); F.escombrar(VIDRIO, az, 60, p[0], 9, p[2], 4, 3, 1, uz * 4, 2, -7, 8, 0.5, 0xbfd8e2, 9, 0, 0); } const p = PT(14, 8, 2); F.explosion(p[0], 7, p[2], 1.7, { aire: true, semilla: 840, escombros: 36, humo: 0.4 }); F.derrumbe(p[0], 5, p[2], 11, 14, 11, 4, 5); F.sonar('vidrio', p[0], 8, p[2], 1.8); });
    this.en(TC + 0.3, () => { const [p] = this.A1; F.explosion(p[0], 5, p[2], 1.6, { aire: true, semilla: 842, escombros: 36, humo: 0.35 }); chispazo([p[0], 8, p[2]], 200, 32); F.derrumbe(p[0], 2, p[2], 12, 14, 11, 4, 6); F.escombrar(CHAPA, az, 40, p[0], 8, p[2], 6, 2, 6, 3, 7, 4, 10, 1, 0xb8481c, 9); F.sonar('metal', p[0], 8, p[2], 2); F.sonar('golpe', p[0], 4, p[2], 1.8); F.sacudir(p[0], 0, p[2], 1.8); });
    // la baranda del puente vuela y los pedazos levantan el agua del dique
    this.en(TC + 0.45, () => { F.escombrar(CHAPA, az, 30, -334, 3, -1262, 9, 2, 3, 2, 8, -4, 9, 1.2, 0x8c1c14, 9); for (const [x, z] of [[-322, -1276], [-309, -1270]]) { F.agua(x, -1.1, z, 7, 12, 19, 4.5); F.ondaAgua(x, -1.1, z, 15); } F.sonar('agua', -318, 0, -1272, 1.4); });
    for (let i = 0; i < 4; i++) this.en(TC + 1 + i * 0.55, () => { const p = this.lamparas[(i * 5) % Math.max(1, this.lamparas.length)] ?? [-410, 10, -1300]; chispazo(p, 60, 14); F.derrumbe(p[0], 6, p[2], 4, 4, 6, 1.6, 3); if (i % 2) F.sonar('metal', p[0], 8, p[2], 0.9); });
    this.peligros.push({ x: def.x, z: def.z, radio: 26, desde: 0, hasta: TC, tipo: 'letal', fuerza: 1 });
    { const p = this.tuerce([-342, 41.5, -1300]), [x, z] = this.afuera(-486, -1228, 4), q = this.P(iS + 2, -13); this.fuegos = [p, [x, 2.4, z], [q[0], 1.2, q[2]], [-333, 1.6, -1286]]; }
    this.en(0, () => { const [x, z] = [PROA[0] - HX * 10, PROA[2] - HZ * 10]; F.explosion(x, 4, z, 2.2, { semilla: 808, escombros: 50, humo: 0.5 }); F.derrumbe(x, 0, z, 14, 20, 12, 4, 9); for (const d of [-9, 0, 9]) F.agua(x - HX * 12 + d * HZ, 0, z - HZ * 12 + d * 0.5, 6, 18, 26, 6); F.escombrar(CASCOTE, az, 60, x, 2, z, 9, 1, 5, HX * 12, 9, HZ * 12, 12, 1.3, 0x8f897e, 10, 1); chispazo([x, 4, z], 260, 34); F.sonar('explosion_grande', x, 2, z, 1.8); F.sonar('metal', x, 3, z, 2); F.sonar('agua', x, 0, z, 1.6); F.sacudir(x, 0, z, 2); });
    this.seguir(); this.sellar();
  }
  /** el ferry: antes del golpe viene a fondo; después se arrastra sobre el muelle hasta meter la proa en la terminal */
  private navegar(ti: number) { const k = lin(ti, 0, 1.7), d = ti < 0 ? 12 - ti * 36 : 12 * (1 - k) ** 2, q = FERRY.largo / 2 + d - 1.6 * this.cede, sube = ti < 0 ? 0 : Math.min(1, k * 1.4), b = this.barco; b.position.set(PROA[0] - HX * q, -1.2 + 1.9 * sube + 0.35 * Math.sin(ti * 5) * (1 - k), PROA[2] - HZ * q); b.rotation.set(-0.035 * sube - (ti < 0 ? 0.012 : 0), Math.atan2(HX, HZ), 0.05 * sube + 0.03 * this.cede + 0.05 * Math.sin(k * 9) * (1 - k), 'YXZ'); }
  protected override previa(_k: number, t: number, dt: number) {
    const F = this.fx, a = F.az, b = this.barco; b.visible = true; this.navegar(this.ti); if (t <= dt * 1.5) F.sonar('bocina_barco', PROA[0], 5, PROA[2], 2.2); for (const s of [-1, 1]) if (a.n() < dt * 34) { const z = FERRY.largo / 2 - 8 - a.n() * 20, l = s * (FERRY.manga / 2 - 2); F.agua(b.position.x + HX * z + HZ * l, 0, b.position.z + HZ * z - HX * l, 3, 5, 15 + a.n() * 6, 3.4); } if (a.n() < dt * 20) F.agua(b.position.x - HX * 52, 0, b.position.z - HZ * 52, 6, 4, 9, 4);
  }
  /** adentro de la terminal y al salir se sigue rompiendo, pero poco: cielorraso, luces, una viga y los últimos pedazos de la grúa */
  private seguir() {
    const S = (this.secuelas = new Sigue(this.T, this.R, 'sigue_grua')), P = new Piezas(this.T, 0.9), F = this.fx, H = TER.techo - TER.piso - 0.9, B = 0xc9c4b8, N = 0xb8481c, chispas = (s: number, l: number, y: number) => () => { const p = S.P(s, l, y); F.rafaga(p.x, p.y, p.z, 70, 10, 0.9, 7, 10, 17, 0.035); F.sonar('metal', p.x, p.y, p.z, 0.8); };
    S.cae(P.panel(3.4, 2.6, B, true), { s: 176, de: [0, 6, H], a: [[0, 8.6, 0.5], [3, 10.6, 0.7, 0.6]], hecho: 'madera', color: B, e: 0.9, margen: 0.7, vueltas: 1, fin: [0.3, 0.6, -0.9] });
    S.cae(P.viga(6.5, 0.7, 0xa9aba8), { s: 194, de: [0, -5, H], a: [[0, -8.5, 0.6], [2, -11.4, 1, 0.5]], hecho: 'chapa', color: 0xa9aba8, e: 1.2, margen: 0.75, vueltas: 0.5, fin: [0.3, 0.3, 0.2] });
    S.cae(P.panel(2.6, 2, B), { s: 211, de: [0, -1, H], a: [[0, 3, 0.25], [5, 4.4, 0.15, 0.7]], hecho: 'madera', color: B, e: 0.8, margen: 0.85, vueltas: 1, fin: [0, 0.7, 0], pega: 1.1, frena: 0.05 });
    S.cae(P.piedra(1.8, 1.1, 1.5, B), { s: 226, de: [-2, 9, H * 0.7], a: [[0, 8.6, 0.6], [3, 10.4, 0.6, 0.6]], hecho: 'piedra', color: B, e: 1, margen: 0.7 });
    S.cae(P.chapa(3.2, 2.6, N, 0xd9a417), { s: 252, de: [0, -6, 13], a: [[0, -3, 0.3], [6, -5.4, 0.2, 0.9]], hecho: 'chapa', color: N, e: 0.9, margen: 0.9, vueltas: 2, fin: [0, 1, 0], pega: 1.2, frena: 0.06 });
    S.cae(P.viga(5, 0.8, N), { s: 272, de: [0, 9, 16], a: [[0, 8.6, 0.6], [3, 10.5, 0.8, 0.7]], hecho: 'chapa', color: N, e: 1.2, margen: 0.8, vueltas: 1, fin: [0.2, 0.5, 0.4] });
    for (const [s, l, g] of [[170, -3, 1.1], [188, 4, 0.9], [206, -4, 1.2], [222, 3, 0.8]]) S.cuelga(P.tubo(3.6), s, l, H, g, 1, [1, 0, 0], chispas(s, l, H - 0.4));
    S.pasa(216, 0.9, () => { this.empujon = 1; const p = PT(99, 6, 27); F.derrumbe(p[0], 5, p[2], 7, 9, 7, 2.6, 4); F.rafaga(p[0], 8, p[2], 200, 22, 1.1); F.escombrar(VIDRIO, this.az, 50, p[0], 9, p[2], 5, 3, 3, -3, 3, 5, 8, 0.5, 0xbfd8e2, 8, 0, TER.piso); F.sonar('metal', p[0], 6, p[2], 2); F.sonar('vidrio', p[0], 6, p[2], 1.4); F.sacudir(p[0], 5, p[2], 1); }); // la proa se acomoda y empuja un poco más
  }
  protected override alReiniciar() { super.alReiniciar(); this.cede = this.empujon = 0; if (this.barco) this.barco.visible = false; }
  /** la torre se tuerce como un mazo de cartas: las patas quedan en el muelle y lo de arriba se corre */
  private tuerce(p: V3): V3 { return [p[0] + p[1] * KX * this.corte, p[1] * (1 - 0.035 * this.corte), p[2] + p[1] * KZ * this.corte]; }
  /** acuesta una pluma entre dos puntos, con algo de rolido */
  private tender(m: THREE.Mesh, a: V3, b: V3, rol = 0) { _z.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); _x.crossVectors(ALTO, _z).normalize(); _y.crossVectors(_z, _x); m.matrixAutoUpdate = false; m.matrix.makeBasis(_x, _y, _z); if (rol) m.matrix.multiply(_m.makeRotationZ(rol)); m.matrix.setPosition(a[0], a[1], a[2]); m.matrixWorldNeedsUpdate = true; }
  protected override caer(t: number) { super.caer(t); for (const q of this.tr) if (q.k === 'fijo') q.m.visible = t < this.TC - 0.03; }
  protected override pose(t: number) {
    super.pose(t); if (!this.hilos) return; const TC = this.TC, roto = t > TC - 0.03; this.T1 = Math.max(0, t); this.avenida.visible = this.caja.visible = roto;
    // la torre: tiembla, cede y rebota en su propia chapa
    { const k = lin(t, 1.05, TC + 0.2), d = t - TC - 0.2; this.corte = t < 1.05 ? 0.012 * Math.sin(t * 46) * lin(t, 0, 0.3) * (t > 0 ? 1 : 0) : k * k * (1 - 0.12 * k) + (d > 0 ? 0.12 * (1 - Math.exp(-d * 2)) * 1 + 0.05 * Math.sin(d * 5.2) * Math.exp(-d * 1.3) : 0) + 0.17 * lin(t, TC + 1.5, TC + 2.2) ** 2; const c = this.corte; this.torre.matrix.set(1, KX * c, 0, 0, 0, 1 - 0.035 * c, 0, 0, 0, KZ * c, 1, 0, 0, 0, 0, 1); this.torre.matrixWorldNeedsUpdate = true; }
    // la pluma larga cae de punta: primero cede el extremo y atrás viene la raíz
    { const f = lin(t, 1.3, TC), n = lin(t, 1.55, TC + 0.05), d = Math.max(0, t - TC), re = d > 0 ? Math.sin(Math.min(1, d / 0.5) * Math.PI) * 0.9 + 0.25 * Math.sin(d * 11) * Math.exp(-d * 3) : 0, b = entre(B0[1], B1[1], f, f ** 2.1), a = entre(B0[0], B1[0], n, n ** 2.2); a[1] += re; this.tender(this.plB, a, b, 0.09 * Math.sin(f * 3) * (1 - f) + 0.07 * n); }
    // la plataforma gira y se incrusta en la esquina
    { const k = lin(t, 1.95, TC + 0.3), f = lin(t, 2.05, TC + 0.3); this.tender(this.plA, entre(A0[0], this.A1[0], k, k ** 2.2), entre(A0[1], this.A1[1], f, f ** 1.9), 0.16 * Math.sin(k * Math.PI)); }
    this.soltar(t);
    // la calle salta: sube de golpe, se pasa y se asienta
    { const k = lin(t, TC - 0.03, TC + 0.34), d = t - TC - 0.34; this.avenida.scale.y = roto ? Math.max(0.02, 1 - (1 - k) ** 2.6) + (d > 0 ? 0.075 * Math.sin(Math.min(1, d / 0.42) * Math.PI) : 0) : 1; }
    if (t > 0) { this.barco.visible = true; this.navegar(t); } this.mecer(t);
  }
  /** dónde está el carro que lleva la carga, sobre la pluma: con la grúa sana va y viene; cuando la pluma se inclina, se va de largo hacia la punta */
  private gancho(t: number): V3 { const f = lin(t, 1.3, this.TC); _p.set(0, -0.6, this.zT + 14 * f * f).applyMatrix4(this.plB.matrix); return [_p.x, _p.y, _p.z]; }
  private colgada(t: number) { const w = this.reloj, d = t - 0.1, e = d > 0 ? Math.min(1, d) : 0; this.percha.position.set(...this.gancho(t)); this.percha.rotation.set(0.03 * Math.sin(w * 0.7) + e * 0.3 * Math.sin(d * 2.1), RUMBO + 0.03 * Math.sin(w * 0.4) + e * 0.25 * Math.sin(d * 1.2), 0.025 * Math.sin(w * 0.9) + e * 0.34 * Math.sin(d * 2.6 + 0.4), 'YXZ'); this.percha.updateMatrix(); }
  private soltar(t: number) {
    const TC = this.TC; if (t <= 0) this.suelta0 = null; const pone = (i: number) => { const c = this.carga[i], q = this.percha; c.scale.setScalar(GR); c.position.set((i % 2 ? 1 : -1) * 1.27 * GR, -CABLE - 0.3 - (1.32 + (i >> 1) * 2.64) * GR, 0).applyMatrix4(q.matrix); c.quaternion.copy(q.quaternion); };
    if (t < TL) { this.colgada(t); for (let i = 0; i < 4; i++) pone(i); this.percha.visible = true; }
    else { if (!this.suelta0) { const B = this.plB.matrix.clone(), f = lin(TL, 1.3, TC), n = lin(TL, 1.55, TC + 0.05); this.tender(this.plB, entre(B0[0], B1[0], n, n ** 2.2), entre(B0[1], B1[1], f, f ** 2.1)); this.colgada(TL); this.suelta0 = this.carga.map((c, i) => { pone(i); const e = new THREE.Euler().setFromQuaternion(c.quaternion); return { p: c.position.toArray(), r: [e.x, e.y, e.z] }; }); this.plB.matrix.copy(B); }
      this.colgada(t); this.percha.visible = t < TC - 0.02; for (let i = 0; i < 4; i++) { const du = TC - 0.08 + i * 0.15 - TL, u = lin(t, TL, TL + du); vuelo(this.carga[i], this.suelta0[i], FIN[i], t < TL + du ? TL + du * u ** 1.25 : t, TL, du, 1.6 + i * 0.5, [0, 0, 0], 0.5); } }
    // la cabeza: sigue a la torre hasta que se quiebra; ahí cae girando al patio con el contenedor que colgaba atrás
    { const c = this.corte, [x, y, z] = this.tuerce(CABEZA), m = this.cabeza.matrix; if (t < TH) m.set(1, KX * c, 0, x, 0, 1 - 0.035 * c, 0, y, 0, KZ * c, 1, z, 0, 0, 0, 1); else { const k = lin(t, TH, TH + DH), h = k * k, d = t - TH - DH, re = d > 0 ? Math.sin(Math.min(1, d / 0.45) * Math.PI) * 1.1 : 0; _e.set(-0.35 * k - 0.95 * h, 0.2 * h, 0.38 * h); m.compose(_p.set(mez(x, CAE[0], k), mez(y, CAE[1], h) + re, mez(z, CAE[2], k)), _q.setFromEuler(_e), _s.set(1, 1, 1)); } this.cabeza.matrixWorldNeedsUpdate = true; }
  }
  /** contenedor colgado y cables: lo que nunca se queda quieto */
  private mecer(t: number) {
    const w = this.reloj, d = t - 1.05, e = d > 0 ? 0.5 * Math.exp(-d * 0.16) : 0; { const [x, y, z] = this.tuerce(GRUA.gancho); this.colgado.position.set(x, y, z); if (t > TH) { const k = lin(t, TH, TH + DH + 0.2), h = k * k, G = GRUA.gancho; _p.set(G[0] - CABEZA[0], G[1] - CABEZA[1], G[2] - CABEZA[2]).applyMatrix4(this.cabeza.matrix); this.colgado.position.set(_p.x, Math.max(1.7, _p.y), _p.z); this.colgado.rotation.set(1.5 * h, 0.6 + 0.5 * h, 0.1 * h); } else this.colgado.rotation.set(0.035 * Math.sin(w * 0.8) + e * Math.sin(d * 0.75), 0.6 + 0.06 * Math.sin(w * 0.3) + e * 0.5 * Math.sin(d * 0.4), 0.02 * Math.sin(w * 0.63) + e * 0.45 * Math.sin(d * 0.7)); }
    const N = this.SEG, H = this.hilos; let i = 0; const seg = (a: V3, b: V3, g: number) => { _y.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = _y.length() || 1e-3; _q.setFromUnitVectors(ALTO, _y.divideScalar(l)); H.setMatrixAt(i++, _m.compose(_p.set(...a), _q, _s.set(g, l * 1.02, g))); }, nada = () => H.setMatrixAt(i++, _m.makeScale(0, 0, 0));
    for (const c of this.cables) {
      const a = c.a(), suelto = t - c.corte;
      if (suelto < 0 || c.corte === Infinity) { // atado: tirante mientras la grúa está sana, panza cuando sobra cable
        if (!c.b) { for (let k = 0; k < N + 3; k++) nada(); continue; } const b = c.b(), l = dist(a, b); if (t <= 0) { c.largo ||= l; if (c.corte === Infinity) c.largo = l * 1.002; c.dir0 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; } const panza = c.corte === Infinity ? l * Math.sqrt(0.375 * Math.max(0.0004, c.largo / l - 1)) : 0.6, mv = 0.02 * panza * Math.sin(w * 1.1 + c.fase); let p = a; for (let k = 1; k <= N; k++) { const u = k / N, q = entre(a, b, u); q[1] = Math.max(0.2, q[1] - 4 * panza * u * (1 - u)); q[0] += 4 * mv * u * (1 - u); seg(p, q, c.g); p = q; } for (let k = 0; k < 3; k++) nada(); continue; }
      // cortado: el latigazo baja por el cable y después se hamaca para siempre
      const o = c.dir0 ?? c.dir, L = c.largo / N, viento = 0.045 + 0.3 * Math.exp(-suelto * 0.22); let p = a; for (let k = 1; k <= N; k++) { const u = k / N, s = suelto - u * 0.55, am = s < 0 ? 1 : Math.exp(-s * 0.85) * Math.cos(s * 2.5), m = Math.abs(am), x = o[0] * am + c.dir[0] * 0.1 * u + viento * u * Math.sin(w * 0.95 + c.fase - u * 1.6), y = o[1] * am - (1 - m) - 0.12, z = o[2] * am + c.dir[2] * 0.1 * u + viento * u * Math.cos(w * 0.83 + c.fase * 1.7 - u * 1.4), l = Math.hypot(x, y, z) || 1, q: V3 = [p[0] + (x / l) * L, Math.max(0.15, p[1] + (y / l) * L), p[2] + (z / l) * L]; seg(p, q, c.g); p = q; }
      for (let k = 0; k < 3; k++) { const g = k * 2.1 + c.fase; seg(p, [p[0] + Math.cos(g) * 0.45, p[1] - 0.55 - 0.2 * k, p[2] + Math.sin(g) * 0.45], c.g * 0.4); } // la punta deshilachada
    }
    H.instanceMatrix.needsUpdate = true;
  }
  private cerca(d: number) { const c = this.fx.cam; return Math.hypot(c.x + 400, c.z + 1275) < d; }
  protected override quieto(_t: number, dt: number) { this.reloj += dt; if (this.cerca(330)) { this.zT = 84 + 15 * Math.sin(this.reloj * 0.17); this.soltar(-1); this.mecer(-1); } }
  protected override continuo(t: number, dt: number) { this.reloj += dt; const F = this.fx; if (t > 0.15 && t < 1.5) F.humareda(this.def.x, 3, this.def.z, 11, 7, 8, dt, 0.34, 3, 2.6, 0.5); if (t > 1.3 && t < this.TC && this.az.n() < dt * 26) { _p.set(this.az.s() * 4, 1.7, this.az.r(5, 120)).applyMatrix4(this.plB.matrix); F.rafaga(_p.x, _p.y, _p.z, 16, 12, 0.8, 14, 8, 3); } if (t > this.TC + 0.35) this.animarRestos(dt); }
  /** pocos fuegos y chicos: acá el espectáculo son la chapa, el vidrio, el agua y las chispas */
  protected override animarRestos(dt: number) {
    if (this.t >= this.duracion) { this.reloj += dt; if (this.cerca(330)) this.mecer(this.ti); } const F = this.fx, a = F.az; if (!this.cerca(380)) return; for (const [i, f] of this.fuegos.entries()) F.fuego(f[0], f[1], f[2], i ? 0.9 : 1.6, i ? 1.6 : 2.8, dt, i ? 0.35 : 0.8); F.humareda(-478, 5, -1236, 7, 13, 1.6, dt, 0.26, 4, 6, 0.35);
    this.chorro += dt; if (this.chorro > 0.16 && this.cerca(190)) { this.chorro = 0; F.agua(-500, 2.6, -1261, 0.5, 2, this.ti < this.TC + 9 ? 12 : 7, 1.5); } // el caño maestro
    if (!this.cerca(120)) return; const L = this.lamparas; if (L.length && a.n() < dt * 2.2) { const p = L[a.i(L.length)]; F.rafaga(p[0], p[1], p[2], 22, 7, 0.9, 7, 10, 17, 0.032); if (a.n() < 0.4) F.sonar('metal', p[0], p[1], p[2], 0.25); }
    if (a.n() < dt * 1.6) { const u = a.n() < 0.5 ? a.r(1, 26) : a.r(80, 104), p = PT(u, TER.techo - 0.4, u < 27 ? 13 : 19.5); F.escombrar(a.n() < 0.6 ? VIDRIO : CASCOTE, a, 5, p[0], p[1], p[2], 1.2, 0.2, 0.6, 0, -1, 0, 1, 0.3, 0xc4c8c6, 5, 0, TER.piso); F.polvareda(p[0], p[1] - 0.6, p[2], 1, 1.4, 2, 1.6, 0.3, 1.6); }
  }
  override actualizar(dt: number) { super.actualizar(dt); if (this.cede < this.empujon) { this.cede = Math.min(this.empujon, this.cede + dt * 1.6); this.navegar(this.ti); } const c = this.fx.cam, bajo = !this.T.sombras, d = Math.hypot(c.x + 400, c.z + 1275); if (this.sala) this.sala.visible = d < (bajo ? 130 : 190) && this.T1 > 0; this.hilos.visible = d < (bajo ? 230 : 420); this.torre.visible = this.plA.visible = this.plB.visible = this.colgado.visible = this.cabeza.visible = this.cargaVe = d < (bajo ? 420 : 1100); for (const m of this.carga) m.visible = this.cargaVe; if (!this.cargaVe || this.T1 >= this.TC - 0.02) this.percha.visible = false; else this.percha.visible = true; }
}

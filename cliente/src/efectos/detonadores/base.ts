import * as THREE from 'three';
import type { Alcance, DefDetonador, Detonable, Obstaculo, Peligro } from '../../nucleo/tipos';
import type { Pista } from '../../nucleo/pista';
import type { Fx } from '../fx';
import type { Mats } from '../modelado';
import { Azar, lim } from '../azar';
import { BRILLO, HUMO } from '../particulas';
import { CHAPA, type OpExp } from '../fx';
import { Aviso, type Zona } from './aviso';
import { hongo, incendio } from './llamas';
import type { Sigue } from './sigue';

/** segundos de aviso antes de que una trampa común haga daño */
export const AVISO = 1.2;
/** carril que siempre queda libre, en metros */
export const LIBRE = 9.6;

export interface Taller { fx: Fx; mats: Mats; pista: Pista; densidad: number; sombras: boolean; /** rutas cuyo escenario (la torre acostada, el barco clavado) ya está puesto */ armadas?: Set<string> }
export interface Pose { p: [number, number, number]; r: [number, number, number] }
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
/** Vuelo exacto de A a B: parábola con altura extra, vueltas completas y rebote corto al llegar. Función pura del tiempo. */
export function vuelo(o: THREE.Object3D, A: Pose, B: Pose, t: number, t0: number, dur: number, alto: number, vueltas: [number, number, number] = [0, 0, 0], rebote = 0.12) {
  const k = lim((t - t0) / dur), f = k < 1 ? k : 1; let y = A.p[1] + (B.p[1] - A.p[1]) * f + 4 * alto * f * (1 - f);
  const s = 1 - (1 - f) * (1 - f * 0.25), T = t - t0 - dur; if (T > 0 && rebote > 0) { const d1 = 0.42; if (T < d1) { const u = T / d1; y += 4 * rebote * alto * u * (1 - u); } else if (T < d1 * 1.6) { const u = (T - d1) / (d1 * 0.6); y += 4 * rebote * 0.25 * alto * u * (1 - u); } }
  o.position.set(A.p[0] + (B.p[0] - A.p[0]) * s, y, A.p[2] + (B.p[2] - A.p[2]) * s);
  _q.setFromEuler(_e.set(A.r[0], A.r[1], A.r[2])); _q2.setFromEuler(_e.set(B.r[0], B.r[1], B.r[2])); _q.slerp(_q2, f); const g = f * Math.PI * 2; if (f < 1 && (vueltas[0] || vueltas[1] || vueltas[2])) { _q2.setFromEuler(_e.set(vueltas[0] * g, vueltas[1] * g, vueltas[2] * g)); _q.multiply(_q2); }
  o.quaternion.copy(_q);
}

/** rectángulo más chico (en planta) que encierra lo que hay por debajo de la altura de un auto; `y0` es el piso */
export function cajaDe(o: THREE.Object3D, y0: number): Omit<Obstaculo, 'desde'> {
  const X: number[] = [], Z: number[] = [], v = new THREE.Vector3(); let alto = 0.4;
  o.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh) return; const p = m.geometry.attributes.position, paso = Math.max(1, Math.floor(p.count / 6000)); for (let i = 0; i < p.count; i += paso) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); const y = v.y - y0; if (y < -0.5) continue; if (y < 1.8) { X.push(v.x); Z.push(v.z); } alto = Math.max(alto, Math.min(3, y)); } });
  let mejor = Infinity, R = { x: 0, z: 0, rumbo: 0, largo: 1, ancho: 1, alto }; for (let g = 0; g < 90; g += 1.5) { const s = Math.sin((g * Math.PI) / 180), c = Math.cos((g * Math.PI) / 180); let u0 = 1e9, u1 = -1e9, w0 = 1e9, w1 = -1e9; for (let i = 0; i < X.length; i++) { const u = X[i] * s + Z[i] * c, w = X[i] * c - Z[i] * s; if (u < u0) u0 = u; if (u > u1) u1 = u; if (w < w0) w0 = w; if (w > w1) w1 = w; }
    const a = u1 - u0, b = w1 - w0; if (a * b < mejor) { mejor = a * b; const U = (u0 + u1) / 2, W = (w0 + w1) / 2, r = (g * Math.PI) / 180; R = { x: U * s + W * c, z: U * c - W * s, rumbo: a >= b ? r : r + Math.PI / 2, largo: Math.max(a, b), ancho: Math.min(a, b), alto }; } }
  return R;
}

/** luz roja de las bengalas sobre el piso: discos aditivos que siguen la altura de la calzada, en una sola malla */
function manchas(p: Pista, B: [number, number][]) {
  const R = 6.5, N = 6, P: number[] = [], U: number[] = [], I: number[] = []; for (const [x, z] of B) { const b = P.length / 3; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = (i / N) * 2 - 1, v = (j / N) * 2 - 1, X = x + u * R, Z = z + v * R, s = p.sDe(X, Z), q = p.muestra(s), l = (X - q.x) * -q.tz + (Z - q.z) * q.tx; P.push(X, p.punto(s, l).y + 0.07, Z); U.push(u, v); if (i < N && j < N) { const k = b + j * (N + 1) + i; I.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uF: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; uniform float uF; void main(){ float r = length(vU), k = max(0.0, 1.0 - r); gl_FragColor = vec4(vec3(1.0, 0.07, 0.03) * k * k * (0.9 + 2.2 * k * k) * uF, 1.0); }' })); m.name = 'fx_bengala'; m.renderOrder = 5; return m;
}

/** Lo que agarra una SÚPER, igual para todas (regla 125), en metros. Explota sólo el que está adentro de lo que se ve: el derrumbe (`nucleo`, alrededor del golpe) o la calle que se está partiendo (`tramo`: lo que se corta, hasta esa distancia del golpe, y siempre los primeros metros desde el desvío, `boca`). Más lejos (`sacudon`) vibra el auto y nada más */
export const IMPACTO = { nucleo: 110, tramo: 260, boca: 150, sacudon: 430 };
export abstract class Base implements Detonable {
  impacto?: Alcance[];
  /** el golpe de una SÚPER en ese lugar: el derrumbe, la calle que revienta por tramos hacia los dos lados y, más lejos, sólo el sacudón */
  protected impactar(x: number, z: number, TC: number) {
    const F = this.fx, { nucleo, tramo, boca, sacudon } = IMPACTO, pi = this.T.pista, P = this.peligros, r = pi.ruta(this.def.abreRuta!), c1 = this.def.corta![1], a = r.desde, L = Math.min(700, pi.delta(a, pi.sDe(...c1))); this.impacto = [{ x, z, radio: nucleo }];
    P.push({ x, z, radio: nucleo, desde: TC - 0.05, hasta: TC + 0.3, tipo: 'letal', fuerza: 1 });
    const rompe = (m: ReturnType<typeof pi.muestra>, k: number, ve: boolean) => { const d = Math.hypot(m.x - x, m.z - z); if (d > tramo && k > boca) return; const radio = m.ancho / 2 + 9, t = TC + Math.min(0.24, d / 1000) /* corre desde el golpe para afuera */; this.impacto!.push({ x: m.x, z: m.z, radio }); P.push({ x: m.x, z: m.z, radio, desde: t, hasta: t + 0.14, tipo: 'letal', fuerza: 1 });
      if (ve && d > 45) { const l = Math.sin(k) * m.ancho * 0.3, X = m.x - m.tz * l, Z = m.z + m.tx * l, y = m.y; this.en(t, () => { F.derrumbe(X, y, Z, 9, 11, 9, 3, 6); F.explosion(X, y + 1.5, Z, 1.3, { semilla: 420 + k, mudo: true, escombros: 14, humo: 0.4, onda: false }); }); } };
    for (let k = -64; k < 0; k += 16) rompe(pi.muestra(pi.envolver(a + k)), k, k % 32 === 0); // los que le llevan unos metros al que la tira, y todavía no llegaron al desvío
    for (let k = 0; k <= L; k += 16) rompe(pi.muestra(pi.envolver(a + k)), k, k % 32 === 0);
    for (let k = 40; k < Math.min(500, r.largo - 20); k += 16) rompe(pi.muestra(k, r.id), k, k % 48 === 40); /* el camino nuevo lo abre el golpe: el que ya se había metido queda abajo */
    P.push({ x, z, radio: sacudon, desde: TC + 0.4, hasta: TC + 0.9, tipo: 'onda', fuerza: 18 });
    this.en(TC, () => { F.onda(x, 3, z, tramo, 1.6); for (let i = 0; i < 12; i++) F.ola(x + Math.sin(i * 0.5236) * 40, z + Math.cos(i * 0.5236) * 40, i * 0.5236, 46, 150, 5, 13, 3.2); });
  }
  barre?: number; repetible = false; vez = 1; private dos: { peligros: Peligro[]; cartel: Aviso | null; x: number; z: number; hasta: number } | null = null; private uno: { peligros: Peligro[]; duracion: number } | null = null;
  s: number; usado = false; duracion = 4; ritmo = 1; get aviso() { return this.def.nivel === 1 ? this.av : 0; /* lo que causa una SÚPER no es un aviso: nadie frena por eso */ } peligros: Peligro[] = []; cambiaRutaEn?: number; golpeEn?: number;
  grupo = new THREE.Group(); t = -1; protected az: Azar; private ev: { t: number; f: () => void }[] = []; private ie = 0; protected reposo = 0;
  /** marco de la pista en el objetivo: punto, tangente, derecha y semiancho */
  protected ox = 0; protected oy = 0; protected oz = 0; protected tx = 0; protected tz = 0; protected dx = 0; protected dz = 0; protected semi = 0;
  /** lado de la calzada donde pasa todo: +1 = derecha del sentido de marcha. El otro queda libre */
  lado = 1; zonas: Zona[] = []; private cartel: Aviso | null = null; private av: number; private fin = 0;
  /** piezas grandes que se ven enteras: la prueba del contrato controla que no crucen el carril libre ni queden sobre la pista */
  cuerpos: THREE.Object3D[] = [];
  /** cajas sólidas de lo que queda en la calzada: se miden de la malla ya quieta, así que coinciden con lo que se ve */
  restos?: Obstaculo[]; private quedan: { o: THREE.Object3D; desde: number; k: number }[] = []; private bengalas: [number, number][] = []; private firme = Infinity; private brillo: THREE.Mesh | null = null; private pulso = 0;
  protected fx: Fx; protected mats: Mats; private q = new THREE.Vector3();
  constructor(public def: DefDetonador, protected T: Taller) {
    this.fx = T.fx; this.mats = T.mats; this.az = new Azar(def.id); this.av = def.nivel === 1 ? AVISO : 0; this.s = 0; this.marco(T.pista.sDe(def.objetivo[0], def.objetivo[1])); this.grupo.name = 'det_' + def.id; this.grupo.position.set(def.x, this.oy, def.z); this.grupo.rotation.y = def.rumbo;
    const l = (def.x - this.ox) * this.dx + (def.z - this.oz) * this.dz; if (Math.abs(l) > 1.5) this.lado = Math.sign(l);
  }
  protected marco(s: number) { const m = this.T.pista.muestra(s); this.s = s; this.ox = m.x; this.oy = this.def.nivel === 1 ? m.y : 0; this.oz = m.z; this.tx = m.tx; this.tz = m.tz; this.dx = -m.tz; this.dz = m.tx; this.semi = m.ancho / 2; this.grupo.position.y = this.oy; }
  /** pasa los tiempos propios (0 = estallido) a tiempos desde el disparo y arma la señal de aviso. Lo llama `armar` */
  cerrar() { this.fin = this.duracion; this.medirRestos(); if (this.av) { this.duracion += this.av; if (this.cambiaRutaEn !== undefined) this.cambiaRutaEn += this.av; if (this.golpeEn !== undefined && this.def.nivel === 2) this.golpeEn += this.av; for (const p of this.peligros) { p.desde += this.av; p.hasta += this.av; } for (const o of this.restos ?? []) o.desde += this.av; for (const z of this.zonas) { z.desde += this.av; z.hasta += this.av; } if (this.zonas.length) { this.cartel = new Aviso(this.T.pista, this.zonas); this.fx.ctx.escena.add(this.cartel.malla); } } if (this.repetible && this.restos?.length) this.prepararSegunda(); return this; }
  /** la segunda vez no salta: lo que quedó ardiendo estalla ahí mismo y tapa su lado; el otro queda libre */
  private prepararSegunda() {
    const r = this.restos![0], pel = this.peligros, zon = this.zonas; this.uno = { peligros: pel, duracion: this.duracion }; this.peligros = []; this.zonas = []; const s1 = this.T.pista.sDe(r.x, r.z), av = this.T.pista.delta(this.s, s1);
    this.zona(av, 26, this.cubre(0.54, 28, av), 0.02, 1.1); for (const p of this.peligros) { p.desde += this.av; p.hasta += this.av; } for (const z of this.zonas) { z.desde += this.av; z.hasta += this.av; } const cartel = new Aviso(this.T.pista, this.zonas); this.fx.ctx.escena.add(cartel.malla);
    this.dos = { peligros: this.peligros, cartel, x: r.x, z: r.z, hasta: this.zonas[0].hasta }; this.peligros = pel; this.zonas = zon;
  }
  recargar() { if (!this.dos) return; this.vez = 2; this.usado = false; this.ritmo = 1; this.t = -1; this.peligros = this.dos.peligros; this.duracion = this.av + 2.2; }
  /** segundo en que lo que barre toca el otro cordón: hasta ahí el humo se va para el lado de donde salió */
  protected llega = 0;
  /** gálibo en metros si la trampa está bajo techo */
  protected galibo = Infinity;
  /** explosión sin el agrandado de las trampas: para que la bola no tape lo que está cruzando la calle */
  protected estallido(x: number, y: number, z: number, e: number, o: OpExp = {}) { const g = this.fx.gran; this.fx.gran = 1; this.fx.explosion(x, y, z, e, { limpia: true, ...o }); this.fx.gran = g; }
  /** el resto `i` arde a todo su largo, justo donde quedó */
  protected arde(i: number, dt: number, e = 1, y = 2.4) { const r = this.restos?.[i]; if (r) incendio(this.fx, r.x, y, r.z, r.rumbo, r.largo, r.ancho, e, dt); }
  /** estallido en el lugar de algo que ya estaba prendido fuego: el tanque revienta para arriba y el fuego corre al ras de su lado */
  protected reventar(x: number, z: number) {
    const F = this.fx, a = this.az, l = this.lado; hongo(F, x, z, 1.15); this.estallido(x, 1.2, z, 1.15, { semilla: 400 + this.s % 50, escombros: 46, humo: 0.5, mudo: true }); for (const [av, d] of [[-8, 1], [7, -1], [-3, 2.6]]) { const p = this.alLado(x, z, av, d); F.brasero(p.x, p.z, 1.2, 2.2, 6); }
    F.escombrar(CHAPA, a, 26, x, 2, z, 3, 1, 3, 0, 10, 0, 10, 0.8, 0x2e2c2b, 9); F.rafaga(x, 1.5, z, 150, 24, 1.1); F.sonar('explosion_grande', x, 1, z, 1.5); F.sonar('metal', x, 1, z, 1.2); F.sacudir(x, 1, z, 1.7); void l;
  }
  /** punto de la calzada a `av` metros de (x,z), a `4 - d` metros del borde de su lado */
  private alLado(x: number, z: number, av: number, d: number) { const q = this.T.pista, s = q.envolver(q.sDe(x, z) + av); return q.punto(s, this.lado * (q.muestra(s).ancho / 2 - 4 + d)); }
  /** réplicas cortas, una atrás de la otra a lo largo de su lado */
  protected replica(i: number, x: number, z: number) { const p = this.alLado(x, z, [-7, 6, -2][i], [1, -0.5, 1.5][i]); this.estallido(p.x, 0.8, p.z, [0.6, 0.7, 0.8][i], { semilla: 410 + i, mudo: i < 2, escombros: 12, humo: 0.25, marca: i < 2 }); }
  private segunda(dt: number) {
    const D = this.dos!, F = this.fx; if (this.t < 0) { this.animarRestos(dt); this.senalar(dt); return; } const a = this.t; this.t += a < this.av ? dt * this.ritmo : dt; D.cartel?.poner(this.t < D.hasta + 0.3 ? this.t : -1, D.hasta, this.av + 0.1);
    if (this.t < this.av) { const k = this.t / this.av; F.fuego(D.x, 1.4, D.z, 1.6 + 1.6 * k, 3 + 4 * k, dt * 4, 0.6); if (F.az.n() < dt * 20) F.rafaga(D.x, 2, D.z, 20 + 34 * k, 14, 0.9); } else if (a < this.av) this.reventar(D.x, D.z); else for (let i = 0; i < 3; i++) { const q = this.av + 0.16 + i * 0.2; if (a < q && this.t >= q) this.replica(i, D.x, D.z); }
    this.animarRestos(dt); this.senalar(dt);
  }
  /** Barrido: lo que cruza la calzada de lado a lado y la va prendiendo. Todo lo que tocó sigue matando hasta que termina de pasar; después queda libre el lado de donde salió.
   *  `lat(t)` = metros a la derecha del eje a los t segundos; `t0`..`t1` = cuánto dura el cruce. */
  protected barrido(avance: number, largo: number, t0: number, t1: number, lat: (t: number) => number) {
    const p = this.T.pista, r = 3.3; this.llega = t1; const na = Math.max(2, Math.ceil((largo - 2 * r) / 4.6) + 1), sale = Math.sign(lat(t0)) || 1; let ult = NaN; this.barre = sale; this.lado = -sale;
    for (let t = t0; t <= t1 + 1e-6; t += 0.02) { const l = lat(t); if (Math.abs(l - ult) < 2.6 && t < t1 - 0.02) continue; if (Math.abs(l) > this.semi + r) continue; ult = l; for (let i = 0; i < na; i++) { const q = p.punto(p.envolver(this.s + avance + (i / (na - 1) - 0.5) * (largo - 2 * r)), l); this.peligros.push({ x: q.x, z: q.z, radio: r, desde: Math.max(t0, t - 0.05), hasta: t1 + 0.1, tipo: 'letal', fuerza: 1 }); } }
    if (Math.abs(ult) + r < this.semi) for (let i = 0; i < na; i++) { const q = p.punto(p.envolver(this.s + avance + (i / (na - 1) - 0.5) * (largo - 2 * r)), Math.sign(ult) * (this.semi - 2)); this.peligros.push({ x: q.x, z: q.z, radio: r, desde: t1 - 0.05, hasta: t1 + 0.1, tipo: 'letal', fuerza: 1 }); } // hasta el cordón
    const m = p.punto(p.envolver(this.s + avance), 0); this.peligros.push({ x: m.x, z: m.z, radio: this.semi + 19, desde: t0, hasta: t1, tipo: 'onda', fuerza: 22 }); this.zonas.push({ s: this.s + avance, s0: this.s + avance - largo / 2, s1: this.s + avance + largo / 2, lado: sale, cubre: this.semi * 2 - 0.4, desde: t0, hasta: t1 + 0.1, barre: true });
  }
  /** `o` queda tirado y choca desde el segundo `desde` (0 = estallido), cuando ya no se mueve de lugar. k achica la caja en lo que es blando (follaje) */
  protected queda(o: THREE.Object3D, desde: number, k = 1) { this.quedan.push({ o, desde, k }); }
  private medirRestos() {
    if (!this.quedan.length) return; this.pose(this.fin); this.grupo.updateMatrixWorld(true); this.restos = this.quedan.map(({ o, desde, k }) => { const c = cajaDe(o, this.oy); this.firme = Math.min(this.firme, desde); return { ...c, largo: c.largo * k, ancho: c.ancho * k, desde }; }).filter((c) => c.largo > 0 && c.ancho > 0); /* un pedazo que quedó en el aire no tiene planta: daba un resto infinito que tapaba toda la pista */
    // una bengala en cada punta de cada resto: de las dos esquinas de esa punta, la que mira al que viene y al carril libre
    const p = this.T.pista, L: [number, number, number][] = []; for (const r of this.restos) for (const a of [-1, 1]) { let m: [number, number, number] = [0, 0, 0], mc = Infinity; for (const b of [-1, 1]) { const u = a * (r.largo / 2 + 0.6), v = b * (r.ancho / 2 + 0.5), x = r.x + Math.sin(r.rumbo) * u + Math.cos(r.rumbo) * v, z = r.z + Math.cos(r.rumbo) * u - Math.sin(r.rumbo) * v, q = p.muestra(p.sDe(x, z)), l = ((x - q.x) * -q.tz + (z - q.z) * q.tx) * this.lado, c = l + (x - this.ox) * this.tx + (z - this.oz) * this.tz; if (c < mc) { mc = c; m = [x, z, l]; } } L.push(m); }
    L.sort((a, b) => a[2] - b[2]); for (const [x, z, l] of L) if (l < this.semi - 0.8 && this.bengalas.length < 4 && this.bengalas.every((b) => Math.hypot(b[0] - x, b[1] - z) > 3.6)) this.bengalas.push([x, z]);
    if (this.av && this.bengalas.length) { this.brillo = manchas(p, this.bengalas); this.brillo.visible = false; this.fx.ctx.escena.add(this.brillo); }
  }
  /** bengalas rojas en las puntas de los restos: chorro de dos metros y medio, piso colorado y un hilo de humo. El halo crece con la distancia para que a 150 m siga siendo una luz y no un punto */
  private senalar(dt: number) {
    const f = this.fx, a = f.az; if (f.callado || (this.vez < 2 && this.t < this.firme + this.av)) return; let cerca = false; this.pulso += dt;
    for (const [x, z] of this.bengalas) {
      const d = Math.hypot(f.cam.x - x, f.cam.z - z); if (d > 340) continue; cerca = true; const T = (3 + d * 0.042) * (this.repetible ? 0.62 : 1), cho = this.repetible ? 0.45 : 1; /* donde ya arde, la llama es la señal: la bengala acompaña */
      if (a.n() < dt * 12) f.vol.emitir(BRILLO, x, 1.1, z, 0, 0.3, 0, 0.26, T, T * 1.25, 0, 0, 1, 0.1, 0.045, 0.95, 3.4, 0, 0); if (a.n() < dt * 10 * cho) f.vol.emitir(BRILLO, x, 0.9, z, 0, 5, 0, 0.3, 1.5 + d * 0.008, 1.1, 0, 0, 1, 0.42, 0.3, 1, 5, 0, 0);
      if (d < 200) { if (a.n() < dt * 46) f.chis.emitir(x, 0.4, z, a.s() * 1.3, a.r(5, 8.5), a.s() * 1.3, a.r(0.45, 0.9), 18, 2.8, 1.3, 0.045); if (a.n() < dt * 9 * cho) f.vol.emitir(HUMO, x, 1.8, z, this.dx * this.lado * 0.8, a.r(3, 4.4), this.dz * this.lado * 0.8, a.r(1.6, 2.2), 0.6, a.r(1.5, 2.1), a.r(5, 9), 50, 0.62, 0.075, 0.05, 0.2, 0, 0.3, 0.3); }
    }
    if (this.brillo) { this.brillo.visible = cerca; if (cerca) (this.brillo.material as THREE.ShaderMaterial).uniforms.uF.value = 0.8 + 0.14 * Math.sin(this.pulso * 23) + 0.1 * Math.sin(this.pulso * 61); }
  }
  /** acerca o aleja el grupo hasta dejarlo pegado a la calzada, con `medio` metros de fondo propio; queda paralelo a la pista si `alinear` */
  protected despejar(medio: number, alinear = false) { const p = this.T.pista, g = this.grupo.position, m = p.muestra(this.s), l = this.lado, a = (g.x - m.x) * m.tx + (g.z - m.z) * m.tz, q = p.punto(p.envolver(this.s + a), l * (p.muestra(p.envolver(this.s + a)).ancho / 2 + medio + 0.6)); g.set(q.x, q.y, q.z); this.oy = q.y; if (alinear) { const r = Math.atan2(q.m.tx, q.m.tz); this.grupo.rotation.y = Math.cos(r - this.def.rumbo) < 0 ? r + Math.PI : r; } return l; }
  protected en(t: number, f: () => void) { this.ev.push({ t, f }); this.ev.sort((a, b) => a.t - b.t); }
  /** punto del mundo a partir de coordenadas locales del grupo; la altura vuelve relativa al piso */
  protected mundo(x: number, y: number, z: number) { this.grupo.updateMatrixWorld(); this.q.set(x, y, z).applyMatrix4(this.grupo.matrixWorld); this.q.y -= this.oy; return this.q; }
  /** coordenadas locales del grupo a partir de un punto de la calzada: avance a lo largo, lateral a la derecha */
  protected calle(avance: number, lateral: number, y = 0): [number, number, number] { const p = this.T.pista.punto(this.T.pista.envolver(this.s + avance), lateral); this.grupo.updateMatrixWorld(); const v = this.grupo.worldToLocal(this.q.set(p.x, this.def.nivel === 1 ? p.y + y : y, p.z)); return [v.x, v.y, v.z]; }
  /** pose sobre la calzada: giro respecto de la marcha, después cabeceo y rolido propios */
  protected enCalle(avance: number, lateral: number, y: number, giro = 0, rx = 0, rz = 0): Pose { const p = this.T.pista.punto(this.T.pista.envolver(this.s + avance), lateral); _e.set(rx, p.rumbo + giro - this.grupo.rotation.y, rz, 'YXZ'); _q.setFromEuler(_e); _e.setFromQuaternion(_q, 'XYZ'); const r: Pose['r'] = [_e.x, _e.y, _e.z]; return { p: this.calle(avance, lateral, y), r }; }
  protected peligroCalle(avance: number, lateral: number, radio: number, desde: number, hasta: number, tipo: Peligro['tipo'], fuerza: number) { this.peligros.push({ x: this.ox + this.tx * avance + this.dx * lateral, z: this.oz + this.tz * avance + this.dz * lateral, radio, desde, hasta, tipo, fuerza }); }
  /** ancho de calzada que puede ocupar la trampa sin tapar el carril libre */
  protected cubre(parte = 0.6, largo = 30, avance = 0) { let w = Infinity; for (let a = -largo / 2; a <= largo / 2; a += 4) w = Math.min(w, this.T.pista.muestra(this.T.pista.envolver(this.s + avance + a)).ancho); return Math.max(1.2, Math.min(w - LIBRE, w * parte)); /* nunca cero: con una calzada angosta la zona se armaba con círculos infinitos y colgaba el juego */ }
  /** zona letal de una trampa común: banda de `cubre` metros desde el borde de su lado, armada con círculos que nunca pasan de ahí */
  protected zona(avance: number, largo: number, cubre: number, desde: number, dur: number) {
    const p = this.T.pista, l = this.lado, r = Math.max(cubre / 2, Math.min(cubre, 6)), n = Math.max(1, Math.ceil((largo - 2 * r) / (r * 0.95)) + 1); dur = Math.min(dur, 1.2);
    for (let i = 0; i < n; i++) { const s = p.envolver(this.s + avance + (n > 1 ? (i / (n - 1) - 0.5) * Math.max(0, largo - 2 * r) : 0)), m = p.muestra(s), q = p.punto(s, l * (m.ancho / 2 - cubre + r)); this.peligros.push({ x: q.x, z: q.z, radio: r, desde, hasta: desde + dur, tipo: 'letal', fuerza: 1 }); }
    const m = p.punto(p.envolver(this.s + avance), l * (p.muestra(p.envolver(this.s + avance)).ancho / 2 + 2)); this.peligros.push({ x: m.x, z: m.z, radio: cubre + 17, desde, hasta: desde + 0.4, tipo: 'onda', fuerza: 22 /* al que pasa cerca lo deja patinando: se salva con contravolante o revienta contra la pared */ }); this.zonas.push({ s: this.s + avance, s0: this.s + avance - largo / 2, s1: this.s + avance + largo / 2, lado: l, cubre, desde, hasta: desde + dur });
  }
  /** llamarada alta y columna de humo del lado de la trampa, siempre `fuera` metros más allá del borde de la calzada */
  protected pilar(t: number, avance: number, e = 1, fuera = 5.5, y0 = 0, lado = 0) { e *= 1.15; this.en(t, () => { const p = this.T.pista, s = p.envolver(this.s + avance), q = p.punto(s, (lado || this.lado) * (p.muestra(s).ancho / 2 + fuera)); this.fx.pilar(q.x, q.z, e, y0); }); }
  /** SÚPER: lo que pasa antes de la primera explosión y la causa (el camión, el barco). Corre todos los tiempos propios `s` segundos; se anima en `previa` */
  protected retraso(s: number) { this.av = s; }
  /** SÚPER: lo que se sigue rompiendo mientras se avanza por el camino nuevo (regla 213) */
  protected secuelas: Sigue | null = null;
  /** ¿el auto se llevó por delante un pedazo suelto? Devuelve con cuánta velocidad queda (1 = no tocó nada) */
  tropezar(e: { x: number; y: number; z: number; vx: number; vz: number }) { return this.secuelas?.tocar(e) ?? 1; }
  /** segundos propios: 0 = primera explosión, aunque antes haya pasado algo */
  protected get ti() { return this.t - this.av; }
  protected abstract pose(t: number): void;
  /** emisiones sostenidas mientras dura la animación */
  protected continuo(_t: number, _dt: number) {}
  /** fuegos y humos que quedan para siempre */
  protected animarRestos(_dt: number) {}
  /** 0..AVISO: el objeto da señales de que se viene abajo; k va de 0 a 1 */
  protected previa(_k: number, _t: number, _dt: number) {}
  /** vida en reposo (rotor, luces, balanceo) */
  protected quieto(_t: number, _dt: number) {}
  disparar() { if (this.t >= 0) return; this.usado = true; /* la carrera ya marca «usado» antes de llamar: manda el reloj */ this.t = 0; this.ie = 0; }
  saltarAlFinal() { this.usado = true; this.t = this.duracion; this.fx.callado = true; while (this.ie < this.ev.length) this.ev[this.ie++].f(); this.fx.callado = false; this.pose(this.fin); this.cartel?.poner(-1, 0); }
  reiniciar() { if (this.uno) { this.peligros = this.uno.peligros; this.duracion = this.uno.duracion; this.dos!.cartel?.poner(-1, 0); } this.vez = 1; this.usado = false; this.ritmo = 1; if (this.brillo) this.brillo.visible = false; this.t = -1; this.ie = 0; this.secuelas?.reiniciar(); this.alReiniciar(); this.pose(0); this.cartel?.poner(-1, 0); }
  protected alReiniciar() {}
  /** a más de esta distancia de la cámara no se dibuja */
  protected alcance = 520;
  /** vive adentro de lo que dejó una SÚPER: no existe hasta que ese escenario está puesto */
  protected deLaSuper = false;
  actualizar(dt: number) { const f = this.fx; if (this.def.nivel === 1) { f.piso = this.oy; f.tope = this.galibo; const l = this.barre && this.vez < 2 && this.t < this.av + this.llega ? this.barre : this.lado; f.fugaX = this.dx * l; f.fugaZ = this.dz * l; if (this.t >= 0) f.gran = this.def.tipo === 'abre_atajo' ? 1.2 : 1.6; } else f.vol.paciencia = 2.2; this.avanzar(dt); this.secuelas?.actualizar(dt, this.usado && this.golpeEn !== undefined && this.t > this.golpeEn + 0.3); f.gran = 1; f.piso = 0; f.tope = Infinity; f.fugaX = f.fugaZ = 0; f.vol.paciencia = 1; }
  private avanzar(dt: number) {
    const g = this.grupo; if (this.def.nivel === 1) g.visible = (this.fx.cam.x - g.position.x) ** 2 + (this.fx.cam.z - g.position.z) ** 2 < this.alcance * this.alcance && (!this.deLaSuper || !!this.T.armadas?.has(this.def.ruta!));
    if (this.vez > 1) { this.segunda(dt); return; }
    if (this.t < 0) { this.reposo += dt; this.quieto(this.reposo, dt); return; }
    if (this.t < this.duracion) {
      const a = this.t; this.t = Math.min(this.duracion, a + (a < this.av ? dt * this.ritmo : dt)); /* igual que en la lógica: mismo reloj */ if (this.cartel) this.cartel.poner(this.t, this.zonas[0].hasta, this.av + 0.1); const ti = this.t - this.av;
      if (ti < 0) { if (a === 0 && this.def.nivel === 1) { const p = this.mundo(0, 1, 0); this.fx.sonar('metal', p.x, 1, p.z, 1.2); } this.reposo += dt; this.quieto(this.reposo, dt); this.previa(this.t / this.av, this.t, dt); return; }
      while (this.ie < this.ev.length && this.ev[this.ie].t <= ti) this.ev[this.ie++].f(); this.pose(ti); this.continuo(ti, dt); this.senalar(dt);
    } else { this.t += dt; this.animarRestos(dt); this.senalar(dt); }
  }
  /** para la prueba: deja la escena como se ve a los t segundos del disparo */
  congelar(t: number) { this.t = t; if (t < this.av) this.pose(0); else this.pose(Math.min(this.fin, t - this.av)); this.grupo.updateMatrixWorld(true); }
  liberar() { this.secuelas?.liberar(); this.grupo.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); this.grupo.removeFromParent(); this.cartel?.liberar(); this.dos?.cartel?.liberar(); if (this.brillo) { this.brillo.removeFromParent(); this.brillo.geometry.dispose(); (this.brillo.material as THREE.Material).dispose(); } }
}

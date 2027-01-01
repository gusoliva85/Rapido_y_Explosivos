// Reglas de la carrera, sin THREE ni DOM: se puede correr entera en Node.
import type { Accion, ConfigCarrera, DefAuto, Detonable, Entrada, EstadoAccion, EstadoAuto, FilaPosicion, ResultadoCarrera, TipoAviso, TipoDetonador } from '../nucleo/tipos.ts';
import type { Pista } from '../nucleo/pista.ts';
import { agarreLateral, motor, type EstadoFisico } from '../autos/fisica.ts';

export interface EventoFisico { tipo: string; valor: number; x: number; y: number; z: number; roce?: number }
/** Funciones de física inyectadas, para no acoplar la lógica al módulo de autos. */
export interface Fisica {
  estadoInicial(pista: Pista, s: number, lateral: number): EstadoAuto;
  simularAuto(e: EstadoAuto, entrada: Entrada, def: DefAuto, pista: Pista, dt: number, eventos: EventoFisico[]): void;
  colisionar(lista: Corredor[], dt: number): void;
  /** onda expansiva; ya contempla distancia, masa y resistencia */
  onda(e: EstadoAuto, def: DefAuto, x: number, z: number, radio: number, fuerza: number, eventos: EventoFisico[]): void;
  /** revienta el auto, despedido desde (x,z) */
  destruir(e: EstadoAuto, x: number, z: number, fuerza: number, eventos: EventoFisico[]): boolean;
}
export interface Cerebro { /** metros que le faltan para la meta */ resta?: number; /** en línea: las personas a las que puede atacar (la lógica lo mantiene al día) */ humanos?: EstadoAuto[] | null; /** ya hubo una SÚPER de los rivales */ superVista?: boolean; decidir(e: EstadoAuto, rivales: EstadoAuto[], pista: Pista, detonables: Detonable[], dt: number, energia: number): { entrada: Entrada; detonar?: string } }
export interface Corredor {
  id: string; nombre: string; jugador: boolean; remoto: boolean; def: DefAuto; color: number;
  e: EstadoAuto; ia: Cerebro | null; entrada: Entrada; eventos: EventoFisico[];
  energia: number; superUsada: boolean; progreso: number; sPrev: number; vuelta: number;
  tiempoVuelta: number; mejorVuelta: number; termino: number; eliminado: boolean; puesto: number;
  destrozos: number; /** auto remoto que maneja la máquina de otro jugador: no cuenta como humano */ bot?: boolean; /** se le cortó la conexión: se lo ve quieto pero no se choca */ fantasma?: boolean; /** se fue de la carrera */ abandono?: boolean; bloqueoDet: number; caido: boolean; contramano: number; acum: Record<string, number>; acciones: Record<Accion, EstadoAccion>;
}
/** qué tan cerca le pasó la muerte a un auto: metros hasta el borde de la zona letal, y cuándo fue la última vez que la tuvo al lado */
interface Roce { min: number; t: number }
/** Cómo venís al pasar uno de los seis puntos de control: contra el segundo si vas primero, contra el que tenés justo adelante si no. */
export interface Checkpoint { n: number; total: number; primero: boolean; /** el rival con el que se compara */ nombre: string; /** segundos entre los dos */ dif: number }
export interface Activa { d: Detonable; t: number; autor: Corredor | null; tocados: Set<string>; esquivado: Set<string>; roces: Map<Corredor, Roce>; pagado: Set<Corredor>; cambio: boolean; restos: number; golpe?: boolean }
/** a quién va dirigida una trampa y cómo le va a ir. En línea lo decide quien la tira y vale para todos */
export interface Orden { blanco: Corredor; destino: 'pleno' | 'esquiva' | 'tarde' }
export type Fase = 'espera' | 'cuenta' | 'corriendo' | 'fin';
export interface Salidas {
  aviso?(c: Corredor, tipo: TipoAviso, texto: string, puntos: number): void;
  detonado?(d: Detonable, autor: Corredor | null): void;
  recorrido?(d: Detonable): void;
  /** la SÚPER pegó contra el piso: lo sienten todos, estén donde estén */
  golpe?(d: Detonable): void;
  destruido?(c: Corredor): void;
  reaparecio?(c: Corredor): void;
  eliminado?(c: Corredor): void;
  cuenta?(n: number): void;
  checkpoint?(k: Checkpoint): void;
  /** en línea: un auto de esta máquina reventó por la trampa de alguien que maneja otra */
  destrozo?(victima: Corredor, autor: Corredor): void;
  fin?(): void;
}
export const CUENTA = 3.99; const INTERVALO_ELIM = 20, GANANCIA = { derrape: 0.136, rebufo: 0.046, salto: 0.09, esquive: 0.102, pelo: 0.147, destrozo: 0.136, sobrepaso: 0.08 } /* regla 194: por andar no se gana nada; cada cosa bien hecha suma medido, y el que las hace todo el tiempo junta bastante. Derrape y rebufo: cargas por segundo; el resto, cargas por vez */, CARGA_RIVAL = [0.57, 0.3] /* la carga de los rivales respecto de la de una persona: base, y lo que suma la dificultad */;
/** segundos en el aire para que cuente como salto */
const SALTO_MIN = 0.4;
/** "por un pelo": a menos de estos metros del borde de lo que mata. Se paga cuando ya pasó: segundos sin tenerla al lado */
const PELO = 5, ZAFO = 0.35, JUSTITO = 0.7 /* o pasó por el lugar donde mata, a menos de estos segundos de que reviente */;
/** puntos de control por carrera, repartidos parejo entre la largada y la meta (la meta no cuenta). `TRECHO`: metros entre una marca de tiempo y otra */
export const CHECKPOINTS = 6; const TRECHO = 20;
export const ENERGIA_MAX = 3;
/** segundos hasta la primera eliminación: da tiempo a salir del montón, y más a los que recién empiezan */
export const primeraElim = (dificultad: number) => 40 + 50 * Math.max(0, 0.6 - dificultad);
/** a qué distancia (m) se puede activar una trampa: de lejos, para que el que viene atrás la vea y la esquive */
export const TIRO_MIN = 110, TIRO_MAX = 430;
/** Una SÚPER siempre pasa ADELANTE de las personas (regla 36): ¿esta persona, por donde viene, va a tener la caída adelante y a la vista cuando termine el video, con lugar para llegar al desvío ya abierto?
 *  `margen`: metros de sobra hasta el desvío en el momento del golpe, mínimo y máximo. Con varias personas (en línea): si la tira una persona alcanza con que quede adelante de ella; si la tira un piloto de la máquina,
 *  tiene que quedar adelante de una por lo menos y ninguna puede estar pegada al desvío ni adentro del tramo que se corta (`superAdelante`). */
/** Por donde viene: acelera en las rectas lo que da SU auto y afloja antes de las curvas. Corta a los `seg` segundos o a los `metros`, lo que llegue antes */
function anticipa(pista: Pista, e: EstadoAuto, seg: number, metros = Infinity) {
  const r = pista.ruta(e.ruta), paso = r.largo / (r.cerrada ? r.n : r.n - 1), def = (e as EstadoFisico).auto, punta = def ? def.velMax : 62, dobla = def ? agarreLateral(def) * AGARRE : 20, tope = (k: number) => { let c = 0; for (let q = -2; q <= 2; q++) { const i = r.cerrada ? (k + q + r.n * 2) % r.n : Math.max(0, Math.min(r.n - 1, k + q)); c += Math.abs(r.curva[i]); } return Math.min(punta, Math.sqrt(dobla / Math.max(1e-4, c / 5))); };
  let v = Math.max(20, Math.hypot(e.vx, e.vz)), d = 0, t = 0; for (; t < seg && d < metros; t += 0.1) { const k = Math.floor((e.s + d) / paso), lim = Math.min(tope(k), tope(k + Math.round((v * 0.5) / paso)) + 5, tope(k + Math.round(v / paso)) + 12); v += v < lim ? Math.min(lim - v, 0.1 * Math.max(0.5, def ? motor(def, v) : 11 * (1 - v / 56))) : Math.max(lim - v, -2.4); d += v * 0.1; } return { d, t, v };
}
/** metros de camino que anda en `seg` segundos */
const recorre = (pista: Pista, e: EstadoAuto, seg: number) => anticipa(pista, e, seg).d;
/** parte del agarre de su auto con que se toman las curvas, medida con los pilotos de prueba */
const AGARRE = 1.25;
const golpeDe = (d: Detonable) => d.golpeEn ?? d.cambiaRutaEn ?? d.duracion * 0.6;
/** metros que le van a faltar para el desvío cuando pegue (`ya`: los que le faltan ahora) */
export function metrosAlDesvio(pista: Pista, d: Detonable, e: EstadoAuto, ya = false) {
  const s = pista.ruta(d.def.abreRuta!).desde, falta = e.ruta === 'principal' ? pista.delta(e.sPrincipal, s) : pista.falta(e, undefined, s); /* por el camino que abrió otra SÚPER se cuenta lo que falta andar, no la recta */ if (ya) return falta; if (falta < 0 || falta > 900) return falta - 200;
  return falta - recorre(pista, e, golpeDe(d));
}
export function superALaVista(pista: Pista, d: Detonable, e: EstadoAuto, min = 30, max = 130, /** vale también viniendo por una ruta que abrió otra SÚPER */ porRutas = false, vista = d.def.vista) {
  if (e.destruido > 0 || (e.ruta !== 'principal' && !(porRutas && e.ruta !== d.def.abreRuta))) return false; const q = metrosAlDesvio(pista, d, e); [min, max] = vista ?? [min, max]; if (q < min || q > max) return false;
  const a = pista.delta(e.sPrincipal, pista.ruta(d.def.abreRuta!).desde); return !pista.cortes.some((c) => { const x = pista.delta(e.sPrincipal, c.desde); return x > -5 && x < a; });
}
/** ¿va a estar adentro de la onda de la SÚPER cuando pegue? (regla 125) */
export function enAlcance(pista: Pista, d: Detonable, e: EstadoAuto, /** segundos que va a esperar armada */ espera = 0) {
  if (!d.impacto || e.destruido > 0) return false; const s = pista.envolver(e.sPrincipal + recorre(pista, e, (d.golpeEn ?? 0) + espera)), m = pista.muestra(s); return d.impacto.some((I) => Math.hypot(m.x - I.x, m.z - I.z) < I.radio);
}
/** metros de sobra hasta el desvío con los que ya se le ofrece a una persona: así tiene 5 segundos o más para decidirse (regla 174) */
const LEJOS_PROPIA = 340;
/** y con menos de estos ya no: no le daría tiempo a leer por dónde se sigue */
const MIN_PROPIA = 55;
/** El golpe de la SÚPER cae cuando la persona está LLEGANDO (regla 200): segundos que le faltan para el desvío en ese momento. Si aprieta antes, queda armada y sale sola en su punto */
export const LLEGADA = 1.9;
/** ¿apretando ahora el golpe caería justo, o todavía es temprano? */
export const esTemprano = (pista: Pista, d: Detonable, e: EstadoAuto) => esperaArmada(pista, d, e) > 0;
/** segundos que va a esperar armada si se aprieta ahora */
export const esperaArmada = (pista: Pista, d: Detonable, e: EstadoAuto) => {
  const falta = d.def.abreRuta ? metrosAlDesvio(pista, d, e, true) : 0; if (falta <= 0 || falta > 900) return 0;
  return Math.max(0, anticipa(pista, e, 40, falta).t - golpeDe(d) - LLEGADA);
};
/** s de carrera en que no se ofrecen trampas comunes: saliendo del montón, todavía acelerando, se la come el que la tira */
const ARRANQUE = 16;
/** lo menos que le tiene que faltar a una persona para el desvío cuando pega la que tiró la máquina: ahí empieza lo que explota */
const CERCA = 45;
/** a cuántos agarra: el que la tira se salva */
export const cuantosAgarra = (pista: Pista, d: Detonable, otros: readonly EstadoAuto[], espera = 0) => otros.reduce((n, e) => n + (enAlcance(pista, d, e, espera) ? 1 : 0), 0);
/** para los pilotos de la máquina, con todas las personas en carrera. La tiran cuando agarran a varios */
/** se tira ya: hay a quién agarrar, o a la persona se le está por pasar la ocasión de verla */
export const convieneSuper = (pista: Pista, d: Detonable, otros: readonly EstadoAuto[], personas: readonly EstadoAuto[]) => cuantosAgarra(pista, d, otros) > 0 || personas.some((e) => superALaVista(pista, d, e, CERCA) && metrosAlDesvio(pista, d, e) < (d.def.vista?.[0] ?? CERCA) + 35);
export function superAdelante(pista: Pista, d: Detonable, personas: readonly EstadoAuto[]) {
  if (!d.def.abreRuta) return false; const r = pista.ruta(d.def.abreRuta); let alguna = false;
  for (const e of personas) { if (superALaVista(pista, d, e, CERCA)) { alguna = true; continue; } const q = pista.delta(e.sPrincipal, r.desde); if ((q >= 0 && metrosAlDesvio(pista, d, e) < CERCA) || (q < 0 && pista.delta(e.sPrincipal, pista.envolver(r.hasta)) > 0)) return false; }
  return alguna;
}
/** Trampas del jugador: el botón aparece cuando a un rival le faltan unos 3 s para llegar, y la trampa se acomoda para caerle justo a él.
 *  Apretar al aparecer o en el medio, pega; apretar cuando se está yendo, cae tarde y le pasa raspando. */
/** Segundos antes del último momento útil en que apretar es "justo": el rival ya está encima y no llega a correrse. Más temprano la ve venir y a veces zafa. */
const JUSTO = 0.9, PLENO = { justo: 0.92, temprano: 0.44, dificil: 0.3 };
const VENTANA = 3.1, PREVIA_MIN = 0.45, PREVIA_MAX = 2.8, TARDE = 0.6;
/** cerca de su propia trampa no se la ofrece: metros, segundos hasta ella y segundos de ventaja del rival */
const PROPIA = { metros: 60, seg: 1.7, detras: 0.6 };
/** Punto y momento donde la trampa agarra a un auto: s sobre la pista, metros a la derecha del eje, y segundos desde el estallido. */
export interface Cita { s: number; lateral: number; t: number; /** lo más temprano que puede pasar y que igual lo agarre */ min: number; /** de qué lado cae la trampa: +1 derecha */ lado: number }
export function citaDe(entera: Pista, d: Detonable): Cita {
  const pista = entera.carril(d.def.ruta);
  const L = d.peligros.filter((p) => p.tipo === 'letal'), av = d.aviso ?? 0; if (!L.length) return { s: d.s, lateral: 0, t: 0.4, min: 0.1, lado: 1 };
  const t0 = Math.min(...L.map((p) => p.desde)), t1 = Math.max(...L.map((p) => p.desde)), viaja = t1 - t0 > 0.5, cuando = viaja ? L.reduce((m, p) => { const x = t0 + (t1 - t0) * (d.barre && (d.vez ?? 1) < 2 ? 0.55 : 0.9); return Math.abs(p.desde - x) < Math.abs(m - x) ? p.desde : m; }, t0) : t0, G = viaja ? L.filter((p) => Math.abs(p.desde - cuando) < 0.03) : L;
  let ds = 0, l = 0; for (const p of G) { const s = pista.sDe(p.x, p.z), m = pista.muestra(s); ds += pista.delta(d.s, s); l += (p.x - m.x) * -m.tz + (p.z - m.z) * m.tx; }
  let lateral = l / G.length; const lado = Math.sign(lateral) || 1, o = (d.vez ?? 1) > 1 ? d.restos?.[0] : undefined;
  if (o) { // lo que quedó tirado ocupa el medio de la zona: el que agarra es el que pasa pegado, por el lado libre
    const m = pista.muestra(pista.sDe(o.x, o.z)), c = Math.abs(Math.sin(o.rumbo) * m.tx + Math.cos(o.rumbo) * m.tz), lo = (o.x - m.x) * -m.tz + (o.z - m.z) * m.tx; lateral = lo - (Math.sign(lo) || 1) * ((o.largo * Math.sqrt(Math.max(0, 1 - c * c)) + o.ancho * c) / 2 + 1.7);
  }
  return { s: pista.envolver(d.s + ds / G.length), lateral, t: cuando - av + (viaja ? 0 : o ? 0.12 /* la segunda es más corta: que ya esté adentro cuando estalla, así la onda no lo corre antes */ : 0.35), min: (viaja ? t0 + (t1 - t0) * 0.3 : t0) - av, lado };
}
export interface Oferta { /** SÚPER: a cuántos agarra si se tira ahora */ agarra?: number; d: Detonable; a: Corredor | null; /** 1 recién aparece .. 0 ya no llega */ queda: number; /** si se aprieta ahora se dispara igual, pero el rival zafa por poco */ tarde: boolean; /** el mejor momento para apretar */ justo: boolean }

/** Trampas que quedan prendidas y se pueden volver a volar: segundos que dura la primera explosión y las que siguen. Lo usa el servidor, que no carga los efectos; `efectos-contrato` controla que coincida con ellos. */
export const REPETIBLES: Partial<Record<TipoDetonador, [number, number]>> = { camion_cisterna: [5.7, 3.4], colectivo: [5.7, 3.4], colectivo_cruza: [5.8, 3.4], estacion_servicio: [5.8, 3.4], helicoptero: [5.7, 3.4] };
/** segundos de respiro después de que termina una explosión, antes de poder repetirla */
export const RESPIRO = 3;
/** Autos de los rivales, del más parecido al menos: de tres a cinco modelos de velocidad cercana a la del jugador, y mejor uno más rápido que uno más lento. Con autos muy inferiores no hay piloto que alcance: contra un súper corrían camionetas a fondo y quedaban a dos kilómetros. */
export function autosRivales(autos: readonly DefAuto[], mio: DefAuto, n: number): DefAuto[] {
  const lejos = (a: DefAuto) => (a.velMax < mio.velMax ? 2 * (mio.velMax - a.velMax) : a.velMax - mio.velMax), t = autos.filter((a) => a.id !== mio.id).sort((a, b) => lejos(a) - lejos(b)).slice(0, 5), c = t.filter((a, i) => i < 3 || a.velMax > mio.velMax * 0.9); 
  // vienen preparados: a un modelo inferior se lo lleva casi al nivel del auto del jugador (mismo dibujo y mismo peso). Sin esto, con el auto más rápido del juego el más difícil era un paseo
  const piso = (v: number, m: number) => Math.max(v, m * 0.975), listos = c.map((a) => ({ ...a, velMax: piso(a.velMax, mio.velMax), aceleracion: piso(a.aceleracion, mio.aceleracion), agarre: piso(a.agarre, mio.agarre) }));
  return Array.from({ length: n }, (_, i) => listos[i % listos.length]);
}
const accionesNuevas = (): Record<Accion, EstadoAccion> => { const n = () => ({ activa: false, total: 0, previa: 0 }); return { derrape: n(), rebufo: n(), salto: n(), esquive: n(), pelo: n(), destrozo: n(), sobrepaso: n() }; };
export class LogicaCarrera {
  fase: Fase = 'espera'; reloj = 0; tiempo = 0; corredores: Corredor[] = []; activas: Activa[] = []; proximaElim = 40;
  meta: number; cfg: ConfigCarrera; pista: Pista; detonables: Detonable[]; fis: Fisica; sal: Salidas;
  /** en online las detonaciones las confirma el servidor */
  arbitro: ((idDet: string, c: Corredor, orden: Orden | null) => void) | null = null; private pedidas = new Map<string, number>();
  private orden: Corredor[] = []; private ultCuenta = 9; private estados: EstadoAuto[] = []; private vivos: Corredor[] = []; private usadas = new Map<Detonable, number>();
  constructor(cfg: ConfigCarrera, pista: Pista, detonables: Detonable[], fis: Fisica, sal: Salidas) {
    this.cfg = cfg; this.pista = pista; this.detonables = detonables; this.fis = fis; this.sal = sal;
    pista.obstaculos = []; this.proximaElim = primeraElim(cfg.dificultad);
    this.meta = cfg.modo === 'carrera' ? pista.largo * cfg.vueltas : cfg.modo === 'tramo' ? (pista.def.cerrado ? pista.largo * 0.93 : pista.largo - pista.sLargada - 20) : Infinity;
  }
  /** a qué hora pasó cada uno por cada trecho de la carrera: de ahí sale la diferencia en segundos entre dos autos */
  private marcas = new Map<Corredor, number[]>(); private hito = 0;
  private marcar(c: Corredor) { let m = this.marcas.get(c); if (!m) this.marcas.set(c, (m = [])); const k = Math.floor(c.progreso / TRECHO), a = m.length, de = a ? m[a - 1] : this.tiempo; for (let i = a; i <= k; i++) m.push(de + ((this.tiempo - de) * (i - a + 1)) / (k - a + 1)); }
  /** segundos que le saca un auto al que viene atrás: hace cuánto pasó por donde el otro está ahora */
  separacion(adelante: Corredor, atras: Corredor) { const m = this.marcas.get(adelante), p = Math.max(0, atras.progreso) / TRECHO, i = Math.floor(p); if (!m || !m.length) return 0; const a = m[Math.min(i, m.length - 1)], b = i + 1 < m.length ? m[i + 1] : this.tiempo; return Math.max(0, this.tiempo - (i < m.length ? a + (b - a) * (p - i) : this.tiempo)); }
  private checkpoints() {
    const j = this.jugador; if (!isFinite(this.meta) || j.termino || j.eliminado || this.hito >= CHECKPOINTS || j.progreso < (this.meta * (this.hito + 1)) / (CHECKPOINTS + 1)) return;
    this.hito++; const primero = j.puesto === 1, r = this.orden[primero ? 1 : j.puesto - 2]; if (r) this.sal.checkpoint?.({ n: this.hito, total: CHECKPOINTS, primero, nombre: r.nombre, dif: primero ? this.separacion(j, r) : this.separacion(r, j) });
  }
  private sumar(c: Corredor, n: number, por?: Accion) { const antes = c.energia; c.energia = Math.min(ENERGIA_MAX, c.energia + n * (c.jugador || c.remoto ? 1 : CARGA_RIVAL[0] + CARGA_RIVAL[1] * this.cfg.dificultad)); if (por) c.acciones[por].total += c.energia - antes; }
  agregar(id: string, nombre: string, def: DefAuto, color: number, ia: Cerebro | null, jugador: boolean, lugar: number, remoto = false): Corredor {
    // (los cajones pintados en calzada.ts hacen esta misma cuenta) grilla en cuatro carriles si la calle da (dos si es angosta): cada uno sale con aire a los costados y sin nadie pegado adelante
    const atras = 8 + Math.floor(lugar / 2) * 9 + (lugar % 2) * 4.5, ancho = this.pista.muestra(this.pista.envolver(this.pista.sLargada - atras)).ancho, a = Math.min(3.2, (ancho / 2 - 2.4) / 3), lat = (lugar % 2 ? 1 : -1) * (a < 1.7 ? Math.min(3.6, ancho / 2 - 2.4) : a * (lugar % 4 < 2 ? 1 : 3));
    const e = this.fis.estadoInicial(this.pista, this.pista.envolver(this.pista.sLargada - atras), lat);
    const c: Corredor = { id, nombre, jugador, remoto, def, color, e, ia, entrada: { acelerar: 0, frenar: 0, direccion: 0, derrape: false }, eventos: [], energia: 0 /* todos largan con la barra vacía (regla 194); servidor/salas.mjs hace lo mismo */, superUsada: false, progreso: -atras, sPrev: e.sPrincipal, vuelta: 1, tiempoVuelta: 0, mejorVuelta: 0, termino: 0, eliminado: false, puesto: lugar + 1, destrozos: 0, bloqueoDet: 8, caido: false, contramano: 0, acum: {}, acciones: accionesNuevas() };
    this.corredores.push(c); this.orden.push(c); this.estados.push(e); return c;
  }
  largar() { this.fase = this.libre ? 'corriendo' : 'cuenta'; this.reloj = 0; }
  /** recorrido libre: sin apuro, sin meta y con los poderes siempre listos */
  get libre() { return this.cfg.modo === 'libre'; }
  /** las personas que siguen corriendo: el jugador y, en línea, los demás que no maneja la máquina */
  personas(): EstadoAuto[] { return this.corredores.filter((c) => (c.jugador || (c.remoto && !c.bot)) && !c.eliminado && !c.termino).map((c) => c.e); }
  /** ¿alguna persona está pasando ahora por una trampa común, o por lo que quedó tirado? El video no le puede tapar justo eso */
  private ocupada() { return this.personas().some((e) => this.pista.obstaculos.some((o) => { const x = o.x - e.x, z = o.z - e.z, r = Math.hypot(x, z); return r < 12 || (r < 90 && x * e.vx + z * e.vz > 0); })) || this.activas.some((a) => a.d.def.nivel === 1 && a.t < a.d.duracion && this.personas().some((e) => { const f = this.falta(e, a.d); return f > -40 && f < 380; })); }
  /** ¿a esta persona le va a caer adelante esta trampa? (segundos que le faltan) */
  private apunta(d: Detonable) { return this.personas().some((e) => { const f = this.falta(e, d), t = f / Math.max(15, Math.hypot(e.vx, e.vz)); return f > 0 && t > 0.8 && t < 4; }); }
  get jugador() { return this.corredores.find((c) => c.jugador)!; }

  paso(dt: number, entradaJugador: Entrada) {
    if (this.fase === 'espera') return;
    this.reloj += dt;
    if (this.fase === 'cuenta') {
      const n = Math.ceil(CUENTA - this.reloj); if (n !== this.ultCuenta && n <= 3) { this.ultCuenta = n; this.sal.cuenta?.(Math.max(0, n)); }
      if (this.reloj >= CUENTA) { this.fase = 'corriendo'; if (this.arbitro) dt = this.reloj - CUENTA; /* todos cuentan desde el mismo instante */ } else return;
    }
    this.tiempo += dt; if (this.libre) { const j = this.jugador; j.energia = ENERGIA_MAX; j.superUsada = false; }
    // sigue corriendo tras la llegada del jugador: los demás completan con su tiempo real
    if (this.corredores.some((c) => c.remoto)) { const p = this.personas(); for (const c of this.corredores) if (c.ia) c.ia.humanos = p; }
    for (const c of this.corredores) {
      if (c.eliminado || c.remoto) continue;
      if (c.jugador && !c.termino) Object.assign(c.entrada, entradaJugador);
      else if (c.ia) {
        if (c.ia.resta !== undefined) c.ia.resta = this.meta - c.progreso;
        const r = c.ia.decidir(c.e, this.estados, this.pista, this.detonables, dt, c.termino ? 0 : c.energia); Object.assign(c.entrada, r.entrada);
        if (r.detonar && !c.termino && this.tiempo > 9) this.pedirDetonacion(r.detonar, c);
      }
      if (c.ia) this.llevar(c); c.eventos.length = 0; const antes = c.e.destruido;
      this.fis.simularAuto(c.e, c.entrada, c.def, this.pista, dt, c.eventos);
      if (c.e.destruido > 0 && !c.caido) { c.caido = true; this.sal.destruido?.(c); }
      if (c.caido && antes > 0 && c.e.destruido <= 0) { c.caido = false; /* lo que se corrió al reaparecer lo cuenta `avanzar`: si no, el puesto y la meta dejan de coincidir con el lugar real */ this.sal.reaparecio?.(c); }
      this.sumarEnergia(c, dt);
    }
    this.vivos.length = 0; for (const c of this.corredores) if (!c.eliminado && !c.fantasma) this.vivos.push(c);
    this.fis.colisionar(this.vivos, dt);
    for (const c of this.corredores) if (!c.eliminado) this.avanzar(c, dt);
    this.correrDetonaciones(dt); this.ordenar(); for (const c of this.corredores) if (!c.eliminado) this.marcar(c); this.checkpoints();
    if (this.cfg.modo === 'eliminacion' && this.fase === 'corriendo') this.correrEliminacion(dt);
  }
  /** Al que se la clavaron justo no la vio venir: va derecho al carril donde cae. El que la vio se tira al costado libre. Su piloto corrige desde la línea ideal, y si la línea se corre para el otro lado (o hay un resto que rodear) no llega. */
  private llevar(c: Corredor) {
    for (const { d } of this.activas) {
      const k = d.cita, e = c.e; if (d.blanco !== e || (d.destino !== 'pleno' && !(d.destino === 'esquiva' && !(d.barre && (d.vez ?? 1) < 2))) || !k || e.destruido > 0 || !e.enPiso || e.ruta !== (d.def.ruta ?? 'principal')) continue;
      const v = Math.hypot(e.vx, e.vz), falta = this.falta(e, d, k.s), T = falta / Math.max(12, v); if (T < 0.06 || T > 3 || v < 12) continue;
      const m = this.pista.muestra(e.s + v * 0.2, e.ruta), w = m.ancho / 2 - 1.6, quiere = Math.max(-w, Math.min(w, d.destino === 'esquiva' ? -Math.sign(k.lateral) * (w - 0.8) : k.lateral)) - e.lateral; if (Math.abs(quiere) < 0.8) continue;
      const giro = Math.asin(Math.max(-0.2, Math.min(0.2, quiere / Math.max(0.35, T * 0.75) / v))), dif = Math.atan2(m.tx, m.tz) - giro - Math.atan2(e.vx, e.vz), err = Math.atan2(Math.sin(dif), Math.cos(dif)); // rumbo + = izquierda
      c.entrada.direccion = Math.max(-1, Math.min(1, (m.curva * v - err * 5) * (v / 22))); c.entrada.derrape = false;
    }
  }
  private avanzar(c: Corredor, dt: number) {
    const d = this.pista.delta(c.sPrev, c.e.sPrincipal); c.sPrev = c.e.sPrincipal; if (Math.abs(d) < 400) c.progreso += d;
    const v = c.e.vx * Math.sin(c.e.rumbo) + c.e.vz * Math.cos(c.e.rumbo), m = this.pista.muestra(c.e.s, c.e.ruta);
    const av = Math.sin(c.e.rumbo) * m.tx + Math.cos(c.e.rumbo) * m.tz; c.contramano = av < -0.45 && v > 4 ? c.contramano + dt : 0;
    if (c.termino) return; c.tiempoVuelta += dt; const L = this.pista.largo;
    if (this.pista.def.cerrado && this.cfg.modo !== 'tramo' && c.progreso >= c.vuelta * L) {
      if (!c.mejorVuelta || c.tiempoVuelta < c.mejorVuelta) c.mejorVuelta = c.tiempoVuelta; c.tiempoVuelta = 0; c.vuelta++;
      if (c.progreso < this.meta) this.sal.aviso?.(c, 'vuelta', this.cfg.modo === 'carrera' && c.vuelta === this.cfg.vueltas ? '¡ÚLTIMA VUELTA!' : `VUELTA ${c.vuelta}`, 0);
    }
    if (!this.arbitro /* en línea la llegada la da el servidor */ && c.progreso >= this.meta) { c.termino = this.tiempo; if (c.jugador) { this.fase = 'fin'; this.sal.fin?.(); } }
  }
  private sumarEnergia(c: Corredor, dt: number) {
    const Q = c.acciones; if (c.termino || c.e.destruido > 0) { Q.derrape.activa = Q.rebufo.activa = Q.salto.activa = false; return; } const A = c.acum;
    const seguir = (k: 'derrape' | 'rebufo', activo: boolean) => { // lo que va ganando se lee en `acciones`: el HUD lo cuenta en vivo
      if (activo) { A[k] = (A[k] ?? 0) + dt; if (A[k] > 0.2) this.sumar(c, GANANCIA[k] * dt, k); } else A[k] = 0;
      Q[k].activa = A[k] > 0.12;
    };
    const v = Math.hypot(c.e.vx, c.e.vz);
    seguir('derrape', c.e.derrapando > 0.3 && v > 18 && c.e.enPiso); seguir('rebufo', c.e.rebufo > 0.4 && v > 30);
    A.vuelo = c.e.enPiso ? 0 : (A.vuelo ?? 0) + dt; Q.salto.activa = A.vuelo > 0.2; Q.salto.previa = Q.salto.activa ? Math.min(GANANCIA.salto, ENERGIA_MAX - c.energia) * Math.min(1, A.vuelo / SALTO_MIN) : 0;
    for (const ev of c.eventos) if (ev.tipo === 'salto' && ev.valor > SALTO_MIN) this.sumar(c, GANANCIA.salto, 'salto');
  }
  private alturas = new Map<Detonable, number>();
  /** altura de la calzada donde actúa una trampa */
  private altura(d: Detonable) { let y = this.alturas.get(d); if (y === undefined) this.alturas.set(d, (y = this.pista.carril(d.def.ruta).muestra(d.s).y)); return y; }
  private citas = new Map<Detonable, Cita>();
  cita(d: Detonable) { let c = this.citas.get(d); if (!c) this.citas.set(d, (c = citaDe(this.pista, d))); return c; }
  /** segundos que le faltan a un auto para llegar a ese punto */
  private llega(e: EstadoAuto, d: Detonable, s: number, seguro = false) { return this.falta(e, d, s, seguro) / Math.max(18, Math.hypot(e.vx, e.vz)); }
  /** metros de camino hasta una trampa, por donde va cada uno */
  falta(e: EstadoAuto, d: Detonable, s = d.s, seguro = false) { return this.pista.falta(e, d.def.ruta, s, seguro); }
  /** el rival al que le daría esta trampa si se dispara ahora: el primero que llega y todavía se puede agarrar; si no hay, el que ya casi pasó */
  private victima(c: Corredor, d: Detonable): { a: Corredor; queda: number; tarde: boolean; /** 0 en el momento justo .. 1 recién aparece */ antes: number } | null {
    const k = this.cita(d), minimo = PREVIA_MIN + k.min, mio = this.llega(c.e, d, k.s), falta = this.falta(c.e, d); if (falta < PROPIA.metros || falta > TIRO_MAX || mio < Math.max(PROPIA.seg, minimo + 0.7)) return null; const ventana = Math.max(VENTANA, minimo + 1);
    let a: Corredor | null = null, b: Corredor | null = null, ta = Infinity, tb = -Infinity;
    for (const r of this.corredores) { if (r === c || r.eliminado || r.e.destruido > 0 || r.e.invulnerable > 0.8) continue; const t = this.llega(r.e, d, k.s, true); if (t > ventana || t < minimo - TARDE || mio - t < PROPIA.detras) continue; if (t >= minimo) { if (t < ta) { ta = t; a = r; } } else if (t > tb) { tb = t; b = r; } }
    const q = a ?? b; return q ? { a: q, tarde: !a, antes: a ? Math.max(0, Math.min(1, (ta - minimo - JUSTO) / Math.max(0.3, ventana - minimo - JUSTO))) : 0, queda: Math.max(0, Math.min(1, ((a ? ta : tb) - minimo + TARDE) / (ventana - minimo + TARDE))) } : null;
  }
  /** en la última vuelta: la SÚPER caería cuando ya cruzó la meta, no la vería nadie */
  private pasadaLaMeta(c: Corredor, d: Detonable) { return !!d.def.abreRuta && c.progreso + this.pista.delta(c.e.sPrincipal, this.pista.ruta(d.def.abreRuta).desde) > this.meta - 60; }
  /** Lo que el corredor puede activar ya: adelante y a tiro. */
  objetivoDe(c: Corredor, nivel?: 1 | 2): Detonable | null { return this.ofertaDe(c, nivel)?.d ?? null; }
  ofertaDe(c: Corredor, nivel?: 1 | 2): Oferta | null {
    let mejor: Oferta | null = null, puntaje = -Infinity; if (c.e.destruido > 0 || c.eliminado) return null; // hecho pedazos no se le ofrece nada: el botón no haría caso
    for (const d of this.detonables) {
      if (d.usado || (nivel && d.def.nivel !== nivel)) continue; if (!this.alcanza(c, d)) continue; if (d.def.nivel === 1 && !this.libre && this.tiempo < ARRANQUE) continue; if (this.libre && d.def.nivel === 2 && this.activas.some((a) => a.d.def.nivel === 2)) continue; // recién tiró una: la próxima se ofrece cuando termina
      const dist = this.falta(c.e, d);
      if (d.def.nivel === 2 && d.def.abreRuta) { // se ofrece con tiempo para VERLA y llegar al desvío cuando ya se abrió
        if (this.pasadaLaMeta(c, d) || !superALaVista(this.pista, d, c.e, MIN_PROPIA, LEJOS_PROPIA, true /* también al que viene por el camino que abrió otra */, d.def.propia)) continue; // y con el golpe todavía adelante cuando termina el video
      } else if ((d.def.tipo === 'abre_atajo' || this.libre) && (dist < 135 || dist > TIRO_MAX)) continue;
      const v = d.def.nivel === 1 && d.def.tipo !== 'abre_atajo' ? this.victima(c, d) : null; if (d.def.nivel === 1 && d.def.tipo !== 'abre_atajo' && !v && !this.libre /* solo en la pista: se ofrecen igual, para ver cómo explota cada una */) continue;
      let rivales = d.impacto ? cuantosAgarra(this.pista, d, this.corredores.filter((r) => r !== c && !r.eliminado).map((r) => r.e), d.def.nivel === 2 ? esperaArmada(this.pista, d, c.e) : 0) : 0; if (!d.impacto) for (const r of this.corredores) if (r !== c && !r.eliminado && Math.abs(this.falta(r.e, d) - Math.hypot(r.e.vx, r.e.vz) * 0.9) < 55) rivales++;
      const p = rivales * 100 + (d.def.nivel === 2 ? 50 : 0) - dist * 0.2 + (v ? 60 + (!v.tarde ? 200 : 0) + (d === this.ofrecida.get(c) ? 150 : 0) : 0); if (p > puntaje) { puntaje = p; mejor = { d, agarra: d.impacto ? rivales : undefined, a: v?.a ?? null, queda: v?.queda ?? 1, tarde: v?.tarde ?? false, justo: !!v && !v.tarde && v.antes === 0 }; }
    }
    if (nivel !== 2) { if (mejor) this.ofrecida.set(c, mejor.d); else this.ofrecida.delete(c); } return mejor;
  }
  /** la que se le está mostrando a cada uno: no salta de una a otra mientras sirva */
  private ofrecida = new Map<Corredor, Detonable>();
  alcanza(c: Corredor, d: Detonable) { return d.def.nivel === 2 ? c.energia >= ENERGIA_MAX && !c.superUsada : c.energia >= 1; }
  /** mientras el jugador mira una SÚPER nadie le vuela una trampa encima */
  protegidoHasta = 0;
  /** SÚPER apretadas antes de tiempo: esperan a que su dueño esté llegando */
  private armadas = new Map<Corredor, Detonable>();
  armada(c: Corredor) { return this.armadas.get(c) ?? null; }
  /** el botón de la SÚPER: sale ya si va a caer justo cuando llega; si es temprano, queda armada */
  pedirSuper(id: string, c: Corredor): boolean {
    const d = this.detonables.find((x) => x.def.id === id); if (!d || d.usado || this.armadas.has(c) || !this.alcanza(c, d) || c.eliminado || c.e.destruido > 0) return false;
    if (d.def.abreRuta && esTemprano(this.pista, d, c.e)) { this.armadas.set(c, d); return true; } return this.pedirDetonacion(id, c);
  }
  private soltarArmadas() {
    for (const [c, d] of this.armadas) {
      if (d.usado || !this.alcanza(c, d) || c.eliminado || c.e.destruido > 0 || !superALaVista(this.pista, d, c.e, MIN_PROPIA, LEJOS_PROPIA + 60, true, d.def.propia)) { this.armadas.delete(c); continue; } // se le fue: la carga no se pierde
      if (!esTemprano(this.pista, d, c.e) && (this.pedirDetonacion(d.def.id, c) || d.usado)) this.armadas.delete(c);
    }
  }
  pedirDetonacion(id: string, c: Corredor): boolean {
    const d = this.detonables.find((x) => x.def.id === id); if (!d || d.usado || !this.alcanza(c, d) || c.eliminado || c.e.destruido > 0) return false;
    if (!c.jugador && this.tiempo < this.protegidoHasta && Math.abs(this.falta(this.jugador.e, d)) < 320) return false;
    if (d.def.nivel === 2) {
      if (this.activas.some((a) => a.d.def.nivel === 2)) return false; // de a una por vez
      // los rivales no le roban el espectáculo al jugador: una sola SÚPER entre todos y nunca al principio
      if (!c.jugador && !c.remoto && (this.tiempo < 50 || this.corredores.some((x) => !x.jugador && x.superUsada) || this.esDeUnaPersona(d))) return false;
    }
    // los rivales no le vacían la pista al jugador: con carga, le dejan dos de cada tres trampas que tiene adelante
    if (d.def.nivel === 1 && !c.jugador && !c.remoto && !this.jugador.eliminado && this.jugador.energia >= 1 && !this.apunta(d) /* la que es para él, sí */) { const j = this.jugador, q = this.falta(j.e, d); if (q > 90 && q < 900 && (this.detonables.indexOf(d) + j.vuelta) % 3 !== 0) return false; }
    // la SÚPER de un rival cae siempre adelante de las personas, a la vista y con tiempo de llegar al desvío; si ahora no se puede, el rival se guarda la carga
    if (d.def.nivel === 2 && !c.jugador && !c.remoto && (this.pasadaLaMeta(this.jugador, d) || !superAdelante(this.pista, d, this.personas()) || this.ocupada())) return false;
    if (!c.jugador && !c.remoto) { if (c.bloqueoDet > this.tiempo) return false; c.bloqueoDet = this.tiempo + 7; }
    if (this.arbitro) { if (this.tiempo - (this.pedidas.get(id) ?? -9) < 0.8) return false; this.pedidas.set(id, this.tiempo); this.arbitro(id, c, this.apuntar(c, d)); return true; }
    this.detonar(d, c); return true;
  }
  /** a quién le pega si se dispara ahora. Los rivales de la máquina no apuntan: tiran y listo */
  private apuntar(c: Corredor, d: Detonable): Orden | null {
    if (c.ia || d.def.nivel !== 1 || d.def.tipo === 'abre_atajo') return null; const v = this.victima(c, d); if (!v) return null;
    return { blanco: v.a, destino: v.tarde ? 'tarde' : this.azar() < PLENO.justo - (PLENO.justo - PLENO.temprano) * v.antes - PLENO.dificil * this.cfg.dificultad * v.antes ? 'pleno' : 'esquiva' };
  }
  detonar(d: Detonable, c: Corredor | null, orden: Orden | null = c && !this.arbitro ? this.apuntar(c, d) : null) {
    if (d.usado) return; if (c) { c.energia = d.def.nivel === 2 ? 0 : c.energia - 1; if (d.def.nivel === 2) { if (c.ia || c.bot) c.superUsada = true; /* una persona puede tirar todas las que llegue a cargar */ if (c.ia) for (const x of this.corredores) if (x.ia) x.ia.superVista = true; } }
    d.usado = true; d.ritmo = 1; d.reloj = 0; d.blanco = null; d.destino = undefined;
    if (orden) { { d.blanco = orden.blanco.e; d.destino = orden.destino; { const k = this.cita(d); d.cita = { s: k.s, lateral: d.destino === 'esquiva' ? k.lado * Math.max(4, Math.abs(k.lateral)) : k.lateral, t: d.destino === 'esquiva' && d.barre && (d.vez ?? 1) < 2 ? (d.aviso ?? 0) - 0.4 /* un barrido no se esquiva de costado: pasa justo antes de que salga */ : k.t + (d.aviso ?? 0) - (d.destino === 'esquiva' ? 0.3 : 0) }; } this.sincronizar(d); } }
    if (d.def.nivel === 1 && !d.def.abreRuta) this.usadas.set(d, this.tiempo); d.disparar(); this.activas.push({ d, t: 0, autor: c, tocados: new Set(), esquivado: new Set(), roces: new Map(), pagado: new Set(), cambio: false, restos: 0 }); this.sal.detonado?.(d, c);
  }
  /** Las SÚPER son primero de las personas (regla 174): un rival sólo tira la que ya nadie va a poder tirar, porque no le queda otra pasada o porque llega sin las tres cargas */
  private esDeUnaPersona(d: Detonable) {
    return this.enCarrera().some((c) => { if (c.energia >= ENERGIA_MAX) return true; if (this.cfg.modo === 'eliminacion') return this.corredores.filter((x) => !x.eliminado).length > 3; /* todavía le quedan vueltas */ if (this.cfg.modo !== 'carrera') return false; const otra = c.progreso + this.pista.delta(c.e.sPrincipal, this.pista.ruta(d.def.abreRuta!).desde) + this.pista.largo; return otra < this.meta - 60; });
  }
  private enCarrera() { return this.corredores.filter((c) => (c.jugador || c.remoto) && !c.eliminado && !c.termino); }
  /** repetible y sin Math.random: sale de la hora y del lugar de los autos */
  private azar() { let h = 0; for (const c of this.corredores) h += c.e.x * 12.9898 + c.e.z * 78.233; const r = Math.sin(h + this.tiempo) * 43758.5453; return r - Math.floor(r); }
  /** Acomoda el aviso para que el golpe coincida con el auto elegido, aunque frene o acelere en el camino. Nunca pasan más de 3 s. */
  private sincronizar(d: Detonable) {
    const av = d.aviso ?? 0; if (!d.blanco || !av || (d.reloj ?? 0) >= av) return; const k = this.cita(d), quedan = (av - d.reloj!) / av;
    const previa = d.blanco.destruido > 0 ? av * quedan : this.llega(d.blanco, d, k.s) - (d.cita ? d.cita.t - av : k.t); d.ritmo = (av - d.reloj!) / Math.max(PREVIA_MIN * quedan, Math.min(PREVIA_MAX * quedan, previa), 1e-3);
  }
  /** Las trampas comunes se rearman cuando nadie las ve: siempre hay algo para volar. */
  private rearmar() {
    for (const [d, t] of this.usadas) {
      if (d.repetible && d.recargar) { if (this.tiempo - t > d.duracion + RESPIRO && !this.activas.some((a) => a.d === d)) { d.recargar(); d.usado = false; this.citas.delete(d); this.usadas.delete(d); } continue; } // sigue ardiendo ahí: a la próxima pasada se la puede volver a volar
      if (this.arbitro) continue; // en línea las demás no vuelven: el servidor las da por usadas
      if (this.tiempo - t < d.duracion + 12) continue; const j = this.jugador; if (Math.abs(this.falta(j.e, d)) < 420 || Math.hypot(d.def.x - j.e.x, d.def.z - j.e.z) < 260) continue;
      if (!d.def.ruta && this.pista.enCorte(d.s)) { this.usadas.delete(d); continue; }
      this.barrer(d); d.reiniciar(); d.usado = false; this.usadas.delete(d);
    }
  }
  /** tramos cortados: quien quedó encerrado antes de los restos no los atraviesa, vuelve por el desvío */
  private derrumbes: { desde: number; d: Detonable }[] = [];
  private encerrados() {
    for (const k of this.derrumbes) for (const c of this.corredores) {
      if (c.eliminado || c.remoto || c.e.destruido > 0 || c.e.ruta !== 'principal' || c.e.invulnerable > 0) continue;
      if (this.pista.delta(k.desde, c.e.sPrincipal) < 8) continue; const falta = this.pista.delta(c.e.sPrincipal, k.d.s); if (falta < 0 || falta > 26) continue;
      if (this.fis.destruir(c.e, k.d.def.objetivo[0], k.d.def.objetivo[1], 8, c.eventos)) { c.caido = true; this.sal.destruido?.(c); }
    }
  }
  /** saca de la calzada los restos de una trampa */
  private barrer(d: Detonable) { if (d.restos) this.pista.obstaculos = this.pista.obstaculos.filter((o) => !d.restos!.includes(o)); }
  /** pone al día las trampas de quien vuelve a una carrera en marcha */
  adelantarTrampas(dt: number) { this.correrDetonaciones(dt); }
  private correrDetonaciones(dt: number) {
    this.soltarArmadas(); this.encerrados();
    this.rearmar();
    for (let i = this.activas.length - 1; i >= 0; i--) {
      const a = this.activas[i]; this.sincronizar(a.d); a.t += a.t < (a.d.aviso ?? 0) ? dt * (a.d.ritmo ?? 1) : dt; a.d.reloj = a.t; const R = a.d.restos;
      if (R && a.restos < R.length) { a.restos = 0; for (const o of R) { const ya = this.pista.obstaculos.includes(o); if (!ya && o.desde <= a.t) this.pista.obstaculos.push(o); if (ya || o.desde <= a.t) a.restos++; } }
      const cambia = a.d.cambiaRutaEn ?? (a.d.def.abreRuta ? a.d.duracion * 0.6 : Infinity);
      if (!a.cambio && a.t >= cambia) { a.cambio = true; this.pista.aplicarCambio(a.d.def.abreRuta, a.d.def.corta); this.sal.recorrido?.(a.d); }
      if (!a.golpe && a.d.golpeEn !== undefined && a.t >= a.d.golpeEn) { a.golpe = true; if (a.d.def.corta) this.derrumbes.push({ desde: this.pista.sDe(...a.d.def.corta[0]), d: a.d }); this.temblor(a.d); }
      if (a.d.destino === 'pleno' && a.d.blanco && a.d.cita && a.t < (a.d.aviso ?? 0) + 0.25) { // volantazo de pánico: si se la clavaron justo cuando salía de un derrape para el otro lado, solo con el volante no llega
        const e = a.d.blanco, f = this.falta(e, a.d, a.d.cita.s), q = a.d.cita.lateral - e.lateral; if (e.destruido <= 0 && e.enPiso && f > -12 && f < 90 && Math.abs(q) > 5 && this.corredores.some((c) => c.e === e && c.ia && !c.remoto)) { const m = this.pista.muestra(e.s, e.ruta), nx = -m.tz * Math.sign(q), nz = m.tx * Math.sign(q); if (e.vx * nx + e.vz * nz < 8) { e.vx += nx * 26 * dt; e.vz += nz * 26 * dt; /* las cubiertas se comen casi la mitad */ } } }
      const deMaquina = a.d.def.nivel === 2 && !!a.d.def.abreRuta && (!a.autor || !!a.autor.ia || !!a.autor.bot);
      for (const c of this.corredores) {
        if (c.eliminado || c.remoto || c.e.destruido > 0 || c.e.invulnerable > 0 || (a.d.def.nivel === 2 ? a.autor === c : c.jugador && this.tiempo < this.protegidoHasta)) continue; // la SÚPER se lleva a todos los que agarra menos al que la tiró
        if (a.d.def.nivel === 1 && Math.abs(c.e.y - this.altura(a.d)) > 5) continue; // va por arriba o por abajo: el túnel del Bajo pasa debajo de la calle, y la bodega debajo de la cubierta
        for (let k = 0; k < a.d.peligros.length; k++) {
          const p = a.d.peligros[k], dist = Math.hypot(c.e.x - p.x, c.e.z - p.z); if (a.t < p.desde && a.t > p.desde - JUSTITO && p.tipo === 'letal' && a.autor !== c && dist < p.radio) { a.esquivado.add(c.id); a.roces.set(c, { min: 0, t: a.t }); } if (a.t < p.desde || a.t > p.hasta) continue;
          if (p.tipo === 'letal' && deMaquina && !c.ia && !c.bot && c.e.ruta === 'principal' && this.pista.delta(c.e.sPrincipal, this.pista.ruta(a.d.def.abreRuta!).desde) > 0) continue; // la tiró la máquina: a la persona que todavía no llegó al desvío no la toca, aunque la curva la deje cerca
          if (p.tipo === 'letal') {
            if (dist < p.radio + (c.e === a.d.blanco && a.d.destino === 'pleno' ? 4 : 0)) { /* al que se la clavaron justo no lo salva pasar rozando el borde: en plena curva puede venir abierto sin agarre para cruzarse, y la segunda vez hay un resto en el medio que lo obliga a abrirse */ if (!this.fis.destruir(c.e, p.x, p.z, p.fuerza, c.eventos)) break; c.caido = true; this.sal.destruido?.(c);
              if (a.autor && a.autor !== c) { if (this.arbitro && a.autor.remoto) this.sal.destrozo?.(c, a.autor); else this.acreditar(a.autor, c); } break; }
            if (dist < p.radio + 6 && !a.tocados.has(c.id + 'o') && !a.d.peligros.some((x) => x.tipo === 'onda')) { a.tocados.add(c.id + 'o'); this.fis.onda(c.e, c.def, p.x, p.z, p.radio + 14, 14, c.eventos); } // las que no traen onda propia (el colectivo que cruza) también sacuden al que pasa finito
            if (dist < p.radio + 9 && a.autor !== c) { a.esquivado.add(c.id); const q = a.roces.get(c); if (q) { q.min = Math.min(q.min, dist - p.radio); q.t = a.t; } else a.roces.set(c, { min: dist - p.radio, t: a.t }); }
          } else { const suya = c.e === a.d.blanco, radio = p.radio + (suya ? 18 : 0); if (dist >= radio || a.tocados.has(c.id + k)) continue; // al que se la tiraron y zafó por poco, el sacudón le llega seguro
            a.tocados.add(c.id + k); this.fis.onda(c.e, c.def, p.x, p.z, radio, p.fuerza, c.eventos); if (a.autor !== c) a.esquivado.add(c.id); }
        }
      }
      // zafó: se le paga en el momento, no cuando termina de arder todo
      for (const [c, q] of a.roces) { if (c.e.destruido > 0 || c.caido || c.eliminado) { a.roces.delete(c); a.esquivado.delete(c.id); continue; } if (a.pagado.has(c) || a.t - q.t < ZAFO) continue; a.pagado.add(c); const k = q.min < PELO ? 'pelo' : 'esquive'; this.sumar(c, GANANCIA[k], k); }
      if (a.t >= a.d.duracion && (!R || a.restos >= R.length)) { for (const c of this.corredores) if (a.esquivado.has(c.id) && !a.pagado.has(c) && !c.caido && !c.eliminado) { a.pagado.add(c); this.sumar(c, GANANCIA.esquive, 'esquive'); } if (a.cambio || !a.d.def.abreRuta) this.activas.splice(i, 1); }
    }
  }
  acreditar(autor: Corredor, victima: Corredor) { autor.destrozos++; this.sumar(autor, GANANCIA.destrozo, 'destrozo'); this.sal.aviso?.(autor, 'destrozo', `¡DESTROZASTE A ${victima.nombre.toUpperCase()}!`, 0); }

  // ---- en línea: lo que resuelve el servidor ----
  /** cruzó la meta con ese tiempo (s) */
  llego(c: Corredor, tiempo: number) { if (c.termino) return; c.termino = Math.max(0.001, tiempo); this.ordenar(); if (c.jugador && this.fase !== 'fin') { this.fase = 'fin'; this.sal.fin?.(); } }
  /** quedó afuera en ese puesto; `proxima`: segundos hasta la siguiente eliminación */
  quedoAfuera(c: Corredor, puesto: number, quedan: number, proxima: number) {
    if (c.eliminado) return; this.sacar(c); this.proximaElim = proxima || INTERVALO_ELIM; this.ordenar(); c.puesto = puesto; this.sal.eliminado?.(c); this.sal.aviso?.(c, 'eliminado', c.jugador ? 'QUEDASTE AFUERA' : `${c.nombre.toUpperCase()} QUEDÓ AFUERA`, 0);
    if (this.fase !== 'fin' && (c.jugador || quedan <= 1)) { if (quedan <= 1) { const g = this.corredores.find((x) => !x.eliminado); if (g) g.termino ||= this.tiempo; } this.ordenar(); this.fase = 'fin'; this.sal.fin?.(); }
  }
  /** se fue o no volvió a tiempo: se lo saca de la pista */
  seFue(c: Corredor) { if (c.eliminado || c.termino) return; c.abandono = true; this.sacar(c); this.ordenar(); this.sal.aviso?.(c, 'eliminado', `${c.nombre.toUpperCase()} ABANDONÓ`, 0); }
  private sacar(c: Corredor) { c.eliminado = true; const i = this.estados.indexOf(c.e); if (i >= 0) this.estados.splice(i, 1); }
  /** el servidor aceptó un disparo */
  confirmar(id: string, c: Corredor | null, energia: number, orden: Orden | null, vez = 1) {
    const d = this.detonables.find((x) => x.def.id === id); if (!d) return; if (d.usado && vez > 1 && d.repetible && d.recargar) { for (let i = this.activas.length - 1; i >= 0; i--) if (this.activas[i].d === d) this.activas.splice(i, 1); d.recargar(); d.usado = false; this.citas.delete(d); this.usadas.delete(d); } // a este le faltaba un pelito para recargarla
    if (d.usado) return; this.detonar(d, c, orden); if (c) c.energia = Math.min(c.energia, Math.max(energia, c.remoto ? 0 : c.energia));
  }
  /** esa trampa vuelve a estar lista para todos */
  volverAArmar(id: string) { const d = this.detonables.find((x) => x.def.id === id); if (!d || !d.usado || d.repetible) return; this.usadas.delete(d); for (let i = this.activas.length - 1; i >= 0; i--) if (this.activas[i].d === d) this.activas.splice(i, 1); if (!d.def.ruta && this.pista.enCorte(d.s)) return; this.barrer(d); d.reiniciar(); d.usado = false; }
  /** el piso pega un latigazo: los autos se despegan un instante y pierden algo de velocidad, más cuanto más cerca */
  private temblor(d: Detonable) {
    for (const c of this.corredores) { const e = c.e; if (c.eliminado || c.remoto || e.destruido > 0) continue; const k = 0.35 + 0.65 / (1 + (Math.hypot(e.x - d.def.objetivo[0], e.z - d.def.objetivo[1]) / 260) ** 2);
      if (e.enPiso && !this.pista.muestra(e.s, e.ruta).vacio) e.vy = Math.max(e.vy, 3.1 * k); e.vx *= 1 - 0.05 * k; e.vz *= 1 - 0.05 * k; e.velRumbo += (this.azar() - 0.5) * 0.5 * k; }
    this.sal.golpe?.(d);
  }
  private ordenar() {
    const cmp = (a: Corredor, b: Corredor) => (a.termino && b.termino ? a.termino - b.termino : a.termino ? -1 : b.termino ? 1 : a.eliminado !== b.eliminado ? (a.eliminado ? 1 : -1) : a.eliminado ? a.puesto - b.puesto : b.progreso - a.progreso);
    // dos autos a la par no se turnan el puesto en cada cuadro: para pasar hay que sacar más de un metro. Parte del orden anterior y corre a cada uno hasta su lugar
    const O = this.orden, antes = (a: Corredor, b: Corredor) => (a.termino || b.termino || a.eliminado || b.eliminado ? cmp(a, b) < 0 : a.progreso > b.progreso + 1.2); for (let i = 1; i < O.length; i++) for (let k = i; k > 0 && antes(O[k], O[k - 1]); k--) { const x = O[k]; O[k] = O[k - 1]; O[k - 1] = x; }
    for (let i = 0; i < this.orden.length; i++) {
      const c = this.orden[i], p = i + 1; if (p < c.puesto && this.fase === 'corriendo' && this.tiempo > 8 && !c.termino && !c.e.destruido && this.tiempo - (c.acum.sobrepaso ?? -9) > 2.5) { c.acum.sobrepaso = this.tiempo; this.sumar(c, GANANCIA.sobrepaso, 'sobrepaso'); }
      c.puesto = p;
    }
  }
  private correrEliminacion(dt: number) {
    this.proximaElim -= dt; if (this.arbitro) { this.proximaElim = Math.max(0, this.proximaElim); return; } if (this.proximaElim > 0) return; this.proximaElim = INTERVALO_ELIM;
    const vivos = this.orden.filter((c) => !c.eliminado), ult = vivos[vivos.length - 1]; if (!ult || vivos.length < 2) return;
    ult.eliminado = true; this.estados.splice(this.estados.indexOf(ult.e), 1); this.sal.eliminado?.(ult); this.sal.aviso?.(ult, 'eliminado', ult.jugador ? 'QUEDASTE AFUERA' : `${ult.nombre.toUpperCase()} QUEDÓ AFUERA`, 0);
    if (ult.jugador || vivos.length === 2) { if (vivos.length === 2) vivos[0].termino = this.tiempo; this.ordenar(); this.fase = 'fin'; this.sal.fin?.(); }
  }
  filas(): FilaPosicion[] { return this.orden.map((c) => ({ id: c.id, nombre: c.nombre, puesto: c.puesto, jugador: c.jugador, eliminado: c.eliminado, tiempo: c.termino, distancia: c.progreso, ...(c.abandono ? { abandono: true } : {}) })); }
  resultado(): ResultadoCarrera {
    const j = this.jugador, L = Math.max(1, ...this.corredores.map((c) => c.progreso)), prom = L / Math.max(1, this.tiempo);
    const filas = this.filas().map((f) => ({ ...f, tiempo: f.tiempo || (f.eliminado || !isFinite(this.meta) ? 0 : this.tiempo + Math.max(0.1, (this.meta - f.distancia) / prom)) }));
    return { config: this.cfg, filas, puesto: j.puesto, creditos: [1000, 700, 500, 350, 250, 150, 100, 50][j.puesto - 1] + j.destrozos * 75, destrozos: j.destrozos, mejorVuelta: j.mejorVuelta };
  }
}

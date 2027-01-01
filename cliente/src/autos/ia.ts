// Pilotos de la máquina. Módulo puro (navegador y Node).
import type { DefAuto, Detonable, Entrada, EstadoAuto, Obstaculo } from '../nucleo/tipos.ts';
import type { Pista, Ruta } from '../nucleo/pista.ts';
import { convieneSuper, superAdelante, TIRO_MAX, TIRO_MIN } from '../carrera/logica.ts';
import { manejoNuevo } from './dinamica.ts';
import { agarreLateral, frenada, giroMaximo, motor, tierraEn, volanteDerrape, type EstadoFisico } from './fisica.ts';

const lim = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const env = (a: number) => { a %= Math.PI * 2; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };

/** Recorrido completo (principal + desvíos elegidos) con la línea óptima ya calculada. */
interface Trazado { n: number; cerrado: boolean; x: Float32Array; z: Float32Array; tx: Float32Array; tz: Float32Array; medio: Float32Array; linea: Float32Array; curva: Float32Array; sP: Float32Array; ruta: Uint8Array; vacio: Uint8Array; /** de qué ruta y qué punto de ella salió cada uno */ punto: Int32Array; largo: number; paso: number }
const cache = new WeakMap<Pista, Map<string, Trazado>>();

/** Desvíos que evitan los cortes vigentes (obligatorios) más los optativos que quepan sin pisarse. */
function elegirDesvios(pista: Pista, quiere: (r: Ruta) => boolean, evita = ''): Ruta[] {
  const L = pista.largo, abiertas = pista.rutas.filter((r) => r !== pista.principal && !r.madre && r.abierta && r.id !== evita);
  const cubre = (r: Ruta, a: number, b: number) => { const ida = pista.delta(r.desde, a), fin = r.hasta - r.desde; return ida >= 0 && ida + Math.max(0, pista.delta(a, b)) <= fin; };
  const pisa = (r: Ruta, q: Ruta) => { const d = pista.def.cerrado ? (((q.desde - r.desde) % L) + L) % L : q.desde - r.desde; return d >= 0 ? d < r.hasta - r.desde || (pista.def.cerrado && d + (q.hasta - q.desde) > L) : -d < q.hasta - q.desde; };
  const res: Ruta[] = [];
  for (const c of pista.cortes) { if (res.some((r) => cubre(r, c.desde, c.hasta))) continue; const r = abiertas.find((q) => cubre(q, c.desde, c.hasta) && !res.some((o) => pisa(o, q))); if (r) res.push(r); }
  for (const r of abiertas) if (!res.includes(r) && !res.some((o) => pisa(o, r)) && quiere(r)) res.push(r);
  return [...res.sort((a, b) => a.desde - b.desde), ...pista.rutas.filter((h) => h.madre && h.abierta && res.includes(h.madre) && quiere(h))]; // al final, los ramales elegidos
}

/** dónde empieza cada ruta en una tabla con los puntos de todas */
const bases = (pista: Pista) => { const b = [0]; for (const r of pista.rutas) b.push(b[b.length - 1] + r.n); return b; };
/** la línea de un recorrido, buscable por ruta y punto; se arma una vez por recorrido */
const puntos = new WeakMap<Trazado, Float32Array>();
function porPunto(pista: Pista, u: Trazado) {
  let l = puntos.get(u); if (l) return l; const b = bases(pista); l = new Float32Array(b[b.length - 1]); for (let i = 0; i < u.n; i++) l[b[u.ruta[i]] + (u.punto[i] & 65535)] = u.linea[i]; puntos.set(u, l); return l;
}

function trazado(pista: Pista, desvios: Ruta[]): Trazado {
  let m = cache.get(pista); if (!m) cache.set(pista, (m = new Map())); const clave = desvios.map((r) => r.id).join('+'); const ya = m.get(clave); if (ya) return ya;
  const P = pista.principal, dp = P.largo / (P.cerrada ? P.n : P.n - 1), X: number[] = [], Z: number[] = [], W: number[] = [], S: number[] = [], R: number[] = [], V: number[] = [], I: number[] = [];
  const saltea = new Uint8Array(P.n), entra = new Map<number, Ruta>();
  for (const r of desvios) { if (r.madre) continue; const a = Math.round(r.desde / dp), b = Math.round(r.hasta / dp); for (let i = a; i <= b; i++) saltea[((i % P.n) + P.n) % P.n] = 1; entra.set(((a % P.n) + P.n) % P.n, r); }
  const meter = (r: Ruta, i: number, k: number) => { X.push(r.x[i]); Z.push(r.z[i]); W.push(r.ancho[i]); S.push(pista.sPrincipalDe(r, (i * r.largo) / (r.cerrada ? r.n : r.n - 1))); R.push(k); V.push(r.vacio[i]); I.push(k * 65536 + i); };
  let ini = 0; while (saltea[ini] && ini < P.n) ini++; if (!P.cerrada) ini = 0;
  for (let q = 0; q < P.n; q++) { const i = (ini + q) % P.n, r = entra.get(i); if (r) { const k = pista.rutas.indexOf(r); const h = desvios.find((q) => q.madre === r), kh = h ? pista.rutas.indexOf(h) : 0, pr = r.largo / (r.n - 1); let puso = false; for (let j = 0; j < r.n; j++) { if (h && j * pr >= h.ma && j * pr <= h.mb) { if (!puso) for (let q2 = 0; q2 < h.n; q2++) meter(h, q2, kh); puso = true; } else meter(r, j, k); } } if (!saltea[i]) meter(P, i, 0); }
  const n = X.length, cer = P.cerrada, ix = (i: number) => (cer ? ((i % n) + n) % n : lim(i, 0, n - 1));
  const F = () => new Float32Array(n), t: Trazado = { n, cerrado: cer, x: Float32Array.from(X), z: Float32Array.from(Z), tx: F(), tz: F(), medio: F(), linea: F(), curva: F(), sP: Float32Array.from(S), ruta: Uint8Array.from(R), vacio: Uint8Array.from(V), punto: Int32Array.from(I), largo: 0, paso: 2 };
  for (let i = 0; i < n; i++) { const a = ix(i - 2), b = ix(i + 2), dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz) || 1; t.tx[i] = dx / l; t.tz[i] = dz / l; }
  for (let i = 0; i < n; i++) { let w = W[i]; for (let k = -4; k <= 4; k++) w = Math.min(w, W[ix(i + k)]); t.medio[i] = Math.max(0.5, w / 2 - 2.5); }
  // línea óptima: mínima curvatura (abre, busca el vértice y vuelve a abrir), de lo grueso a lo fino
  const o = t.linea, px = (i: number) => t.x[i] - t.tz[i] * o[i], pz = (i: number) => t.z[i] + t.tx[i] * o[i];
  // con varios desvíos no se resuelve todo de nuevo (medio segundo en una pista larga, en plena carrera): cada uno por separado ya está resuelto, se toma la línea del más cercano y se repasan las uniones
  const madres = desvios.filter((r) => !r.madre), armada = madres.length > 1; let repaso: Int32Array | null = null; /* sólo los puntos cerca de un empalme: lo demás ya está resuelto */ if (armada) {
    const cerca = (i: number) => { let m = Infinity, g = madres[0]; for (const r of madres) { const a = r.desde / dp, l = (r.hasta - r.desde) / dp, q = (((i - a) % P.n) + P.n) % P.n, d = q <= l ? 0 : P.cerrada ? Math.min(q - l, P.n - q) : i < a ? a - i : i - a - l; if (d < m) { m = d; g = r; } } return g; };
    const base = bases(pista), solas = new Map(madres.map((r) => [r, porPunto(pista, trazado(pista, desvios.filter((q) => q === r || q.madre === r)))]));
    const de = new Array<Ruta>(n), marca = new Uint8Array(n); for (let i = 0; i < n; i++) { const r = pista.rutas[R[i]], g = R[i] ? (r.madre ?? r) : cerca(I[i]); de[i] = g; o[i] = lim(solas.get(g)![base[R[i]] + (I[i] & 65535)], -t.medio[i], t.medio[i]); }
    for (let i = 0; i < n; i++) if (de[i] !== de[ix(i + 1)]) for (let k = -90; k <= 90; k++) marca[ix(i + k)] = 1;
    repaso = Int32Array.from([...marca.keys()].filter((i) => marca[i]));
  }
  // es la cuenta más pesada de la carga (un millón y medio de pasos por recorrido): los puntos ya corridos se guardan en vez de volver a calcularlos
  const PX = new Float64Array(n), PZ = new Float64Array(n), { x: tX, z: tZ, tx: tTX, tz: tTZ, medio: tM } = t; for (let i = 0; i < n; i++) { PX[i] = px(i); PZ[i] = pz(i); }
  for (const [salto, vueltas] of armada ? [[8, 6], [4, 10], [2, 10]] : [[32, 60], [16, 90], [8, 120], [4, 120], [2, 40]]) { const A = Int32Array.from({ length: n }, (_, i) => ix(i - salto)), B = Int32Array.from({ length: n }, (_, i) => ix(i + salto)), C = Int32Array.from({ length: n }, (_, i) => ix(i - 2 * salto)), D = Int32Array.from({ length: n }, (_, i) => ix(i + 2 * salto));
    for (let it = 0, N = repaso ? repaso.length : n; it < vueltas; it++) for (let q0 = 0; q0 < N; q0++) { const i = repaso ? repaso[q0] : q0;
      const a = A[i], b = B[i]; if (a === i || b === i) continue; const c = C[i], d = D[i], sx = PX[a] + PX[b], sz = PZ[a] + PZ[b], nx = -tTZ[i], nz = tTX[i], m = tM[i];
      // 80 % curvatura + 20 % camino corto
      const mx = ((4 * sx - PX[c] - PX[d]) / 6) * 0.8 + sx * 0.1 - tX[i], mz = ((4 * sz - PZ[c] - PZ[d]) / 6) * 0.8 + sz * 0.1 - tZ[i], q = mx * nx + mz * nz;
      o[i] += ((q < -m ? -m : q > m ? m : q) - o[i]) * 0.55; PX[i] = tX[i] - tTZ[i] * o[i]; PZ[i] = tZ[i] + tTX[i] * o[i];
    } }
  for (let i = 0; i < n; i++) { const a = ix(i - 5), b = ix(i + 5), x1 = px(i) - px(a), z1 = pz(i) - pz(a), x2 = px(b) - px(i), z2 = pz(b) - pz(i), l = Math.hypot(x1, z1) + Math.hypot(x2, z2); t.curva[i] = l > 1 ? (2 * Math.asin(lim((x1 * z2 - z1 * x2) / ((Math.hypot(x1, z1) || 1) * (Math.hypot(x2, z2) || 1)), -1, 1))) / l : 0; }
  let L = 0; for (let i = 1; i < n; i++) L += Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]); t.largo = L; t.paso = L / Math.max(1, n - 1); m.set(clave, t); return t;
}
/** hasta dónde se puede correr el auto en el lugar más angosto de los obstáculos */
const q0 = (T: { m: number }[]) => { let m = Infinity; for (const q of T) m = Math.min(m, q.m); return m; };
/** agarre que se anima a usar un piloto parejo; la dificultad se aplica después, como ritmo */
const MARGEN = 1;
/** velocidad máxima en cada punto del recorrido, ya con las frenadas */
function perfil(t: Trazado, def: DefAuto, pista: Pista, frena: number) {
  const v = new Float32Array(t.n), fr = frenada(def, 0.6) * frena, tope = def.velMax * 1.12;
  for (let i = 0; i < t.n; i++) { const a = agarreLateral(def, tierraEn(pista, pista.rutas[t.ruta[i]].id, t.sP[i])) * MARGEN; v[i] = Math.min(tope, Math.sqrt(a / Math.max(1e-4, Math.abs(t.curva[i])))); }
  const vueltas = t.cerrado ? 2 : 1; for (let q = 0; q < vueltas; q++) for (let i = t.n - 1; i >= 0; i--) { const j = i + 1 < t.n ? i + 1 : t.cerrado ? 0 : i; v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * fr * t.paso)); } return v;
}
/** segundos que le lleva a un auto dar la vuelta por ese recorrido: compara autos entre sí */
const tiempos = new WeakMap<Trazado, Map<string, number>>();
function tiempoIdeal(t: Trazado, def: DefAuto, pista: Pista) {
  let m = tiempos.get(t); if (!m) tiempos.set(t, (m = new Map())); let T = m.get(def.id); if (T !== undefined) return T;
  const v = perfil(t, def, pista, 0.72); let u = 20; T = 0; for (let q = 0; q < 2; q++) { T = 0; for (let i = 0; i < t.n; i++) { const a = motor(def, u); u = Math.min(v[i], def.velMax, Math.sqrt(u * u + 2 * a * t.paso)); T += t.paso / Math.max(5, u); } }
  m.set(def.id, T); return T;
}
/** Ritmo en carrera. Cada rival tiene un lugar propio respecto del jugador y lo busca de a poco: el pelotón queda escalonado y no en malón. */
const RITMO = { lento: 1.045, gana: 0.19, gana2: 0.165, /** con el manejo nuevo una persona le saca más jugo al auto: en difícil los rivales aprietan un poco más */ nuevo2: 0.05, brioso: -0.12, porMetro: 0.1 / 90, masLento: 0.14, masRapido: 0.17, cambio: 0.025, paso: 20, vaiven: 20, /** el pelotón no se acomoda alrededor de la persona sino algo adelante, más cuanto más difícil (m) */ adelante: 260, /** lo que aprietan de más por encima de medio (desde 0,6): los topes de velocidad frenaban cualquier otro aumento */ dificil: 0.11, /** en eliminación la dificultad pesa menos en la velocidad: los primeros segundos son con la barra vacía y no hay trampas para remontar */ sinMeta: 0.5 };
/** Regla 55, nadie se escapa. Pasados estos metros por delante de la persona (2 a 3 s según la dificultad: ya casi nadie la puede atacar ni ella a él) el rival afloja de a poco, en todas las dificultades, hasta volver a estar a tiro. No clava los frenos ni espera parado: sigue corriendo, más lento. */
const FUGA = { desde: 90, conDif: 50, /** m más allá de los cuales afloja todo */ rango: 90, /** parte de la velocidad */ afloja: 0.34, /** por segundo */ cambio: 0.028, /** s de anticipo: afloja al ver que se despega (la persona chocó), no cuando ya se fue */ anticipo: 3.5, /** m antes de la meta en que dejan de esperar y defienden el puesto, más cuanto más difícil: ahí ya no llegan a despegarse */ cierre: 2200 };
/** cuándo se le puede volver a tirar una trampa adelante a cada jugador (reloj de los propios pilotos) */
const avisosA = new WeakMap<EstadoAuto, { libre: number }>();
/** parte de los ataques que van contra una persona */
const FOCO = 0.7;
/** ataques recibidos por las personas y por los demás, entre los que se pudieron elegir: mantiene el reparto aunque a unos cueste más agarrarlos que a otros */
const reparto = new WeakMap<EstadoAuto, { humano: number; otro: number }>();
/** cuánto más espera un rival después de tirarle a otro: guarda la carga para la persona, y el pelotón no se destroza solo */
const OTROS = 3.5;
/** segundos entre una trampa y la siguiente contra la misma persona (de todos los rivales juntos), y cuánto se acorta en difícil: que lo busquen, pero que nunca sea una cadena imposible */
const RESPIRA = { base: 27, dif: 13 };
/** segundos que tiene que tener el jugador para verla y esquivarla */
const VE_MIN = 2.05, VE_MAX = 3.6;
/** velocidad media (m/s) con que el jugador va a llegar a la trampa: los autos recuperan rápido, así que contar sólo la de ahora le daría menos aviso del prometido */
const llegaA = (r: EstadoAuto) => { const v = Math.hypot(r.vx, r.vz), d = (r as EstadoFisico).auto; return Math.max(15, d ? v + motor(d, v) * 0.35 : v); };
/** rapidez con que la IA corrige su línea (rad/s) */
const WN = 2;
/** Prepara de antemano los recorridos (llamar al cargar y así no hay tirón al detonar). */
export function prepararLineas(pista: Pista) {
  // una vez cada desvío (y cada uno con su ramal); las combinaciones se arman solas en el momento, con esto
  trazado(pista, []); for (const r of pista.rutas) if (r !== pista.principal && !r.madre) { trazado(pista, [r]); for (const h of pista.rutas) if (h.madre === r) trazado(pista, [r, h]); }
}

export interface Decision { entrada: Entrada; detonar?: string }

export class PilotoIA {
  /** Auto contra el que se estira el elástico (normalmente el jugador). Si no hay, usa el promedio del pelotón. */
  referencia: EstadoAuto | null = null;
  /** en línea: todas las personas a las que puede atacar. Sin esto, sólo `referencia` */
  humanos: EstadoAuto[] | null = null;
  /** contra quién fue el último ataque cuando podía elegir (null si no había a quién más tirarle); lo miran las pruebas */
  eligio: 'humano' | 'otro' | null = null;
  /** 0 desactiva el elástico */
  elastico = 1;
  /** 0 a 1: cuánto se le escapó a la persona */ private fuga = 0; /** metros hasta la meta (lo pone la carrera) */ resta = Infinity; private def: DefAuto; private dif: number; private azar: () => number;
  private entrada: Entrada = { acelerar: 0, frenar: 0, direccion: 0, derrape: false }; private salida: Decision = { entrada: this.entrada };
  private tr: Trazado | null = null; private clave = ''; private i = 0; private vel = new Float32Array(0); private gustos = new Map<string, boolean>();
  private corr = 0; private mano: number; private tError: number; private error = 0; private tipoError = 0; private esperaDet: number; private reaccion = 0;
  private vistos = new Map<string, number>(); private lados = new Map<string, number>(); private despistes = new Map<string, boolean>(); private lejos = false; private evita = ''; private derrapa = false; private vMeta = 60; private tRevisa = 0; private lado = 0; private media = 0; private audaz: number; private prev = 0; private pereza: number;
  private t = 0; private lugar: number; private fase: number; private el = 0; private ritmo = 1; private tRitmo = 0; private pedida = ''; private negadas = new Map<string, number>();
  /** lo que se apuran para volver cuando quedan atrás: más cuanto más difícil */
  private ajuste(pista: Pista) { return this.resta === Infinity && pista.def.sinMeta ? pista.def.sinMeta : pista.def; }
  /** la dificultad que se usa para el ritmo */
  private exige(pista: Pista) { return this.dif > 0.6 ? 0.6 + (this.dif - 0.6) * (pista.def.bravura ?? 1) : this.dif; }
  private aprieta(pista: Pista) { return RITMO.dificil * lim((this.exige(pista) - 0.6) / 0.3, 0, 1.3); }
  private apuro(pista: Pista) { return (this.ajuste(pista).apuro ?? 0) * (0.5 + 1.25 * this.dif); }
  constructor(def: DefAuto, dificultad: number, semilla: number) { this.turno = Math.abs(Math.round(semilla)) % 8;
    this.lugar = (((semilla % 7) + 7) % 7) - 3; this.ahorra = this.lugar === 0 || this.lugar === 1;
    this.def = def; this.pereza = lim((def.masa - 1100) / 6000, 0, 0.2); this.dif = lim(dificultad, 0, 1); let s = (semilla * 2654435761) >>> 0 || 1;
    this.azar = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let k = 0; k < 3; k++) this.azar();
    this.mano = (this.azar() - 0.5) * 2; this.audaz = this.azar(); this.tError = 6 + this.azar() * 14; this.esperaDet = 5 + this.azar() * 8; this.fase = this.azar() * 6.28;
  }

  /** en cuál de los ocho cuadros replanifica */ private turno = 0;
  private hondo = 0; /** cambió de idea a mitad de camino: decide de nuevo con el plan nuevo (con tope, por si dos reglas se contradicen) */
  private repensar(...a: Parameters<PilotoIA['decidir']>): Decision { this.hondo++; const d = this.decidir(...a); this.hondo--; return d; }
  private planear(e: EstadoAuto, pista: Pista) {
    let k = ''; for (const r of pista.rutas) k += r.abierta ? '1' : '0'; k += pista.cortes.length + this.evita; if (k === this.clave && this.tr) return; if (this.tr && this.clave.endsWith(this.evita) && this.clave && !this.hondo && Math.floor(this.t * 60) % 8 !== this.turno) return; /* cuando una SÚPER cambia la pista no replanifican los siete en el mismo cuadro: se reparten en ocho (0,13 s) */ this.clave = k;
    // los atajos abiertos tientan más a los buenos; cada piloto lo decide una vez
    const t = trazado(pista, elegirDesvios(pista, (r) => { let g = this.gustos.get(r.id); if (g === undefined) this.gustos.set(r.id, (g = this.azar() < 0.35 + 0.45 * this.dif)); return g; }, this.evita));
    if (t === this.tr) return; this.tr = t; this.i = this.buscar(t, e.x, e.z, pista, e);
    this.vel = perfil(t, this.def, pista, 0.6 + 0.2 * this.dif); this.tRitmo = 0;
  }
  private buscar(t: Trazado, x: number, z: number, pista: Pista, e: EstadoAuto) {
    let m = Infinity, b = 0; const r = pista.rutas.findIndex((q) => q.id === e.ruta);
    for (let i = 0; i < t.n; i++) { const d = (t.x[i] - x) ** 2 + (t.z[i] - z) ** 2 + (t.ruta[i] === r ? 0 : 150); if (d < m) { m = d; b = i; } } return b;
  }

  decidir(e: EstadoAuto, rivales: readonly EstadoAuto[], pista: Pista, detonables: readonly Detonable[], dt: number, energia = 0): Decision {
    const ent = this.entrada, sal = this.salida; sal.detonar = undefined; ent.acelerar = 0; ent.frenar = 0; ent.derrape = false; ent.direccion = 0;
    (e as EstadoFisico).tMaquina = 0.2; this.t += dt; this.planear(e, pista); const t = this.tr!, n = t.n; if (e.destruido > 0) { this.derrapa = false; this.corr = 0; return sal; }
    const ix = (i: number) => (t.cerrado ? ((i % n) + n) % n : lim(i, 0, n - 1));
    // índice sobre el trazado: avanza de a poco; si quedó lejos, busca de nuevo
    { let m = Infinity, b = this.i; for (let k = -6; k <= 14; k++) { const i = ix(this.i + k), d = (t.x[i] - e.x) ** 2 + (t.z[i] - e.z) ** 2; if (d < m) { m = d; b = i; } } this.i = m > 700 ? this.buscar(t, e.x, e.z, pista, e) : b; }
    // quedó en el corredor de al lado (se pasó el desvío, o reapareció en él): replanea por donde está de verdad
    if (this.evita) { const q = pista.ruta(this.evita); if (e.ruta === this.evita || pista.delta(e.sPrincipal, pista.envolver(q.hasta)) < 0 || pista.delta(pista.envolver(q.desde), e.sPrincipal) < -40) this.evita = ''; }
    else if (e.ruta === 'principal' && pista.cortes.length) for (const c of pista.cortes) { // el corte le cayó atrás: el recorrido nuevo ya no pasa por acá, sigue derecho hasta salir
      const l = pista.delta(c.desde, e.sPrincipal); if (l < 2 || l > pista.delta(c.desde, c.hasta)) continue;
      const r = pista.rutas.find((q) => q !== pista.principal && q.abierta && pista.delta(q.desde, c.desde) >= 0 && pista.delta(c.hasta, pista.envolver(q.hasta)) >= 0); if (r && this.hondo < 3) { this.evita = r.id; this.planear(e, pista); return this.repensar(e, rivales, pista, detonables, 0, energia); }
    }
    if (!this.evita && this.hondo < 3) { const rt = t.ruta[this.i], d = Math.hypot(t.x[this.i] - e.x, t.z[this.i] - e.z); if (rt && e.ruta === 'principal' && d > t.medio[this.i] + 5.5 && pista.cortes.every((c) => { const l = pista.delta(c.desde, e.sPrincipal); return l > 2 || l < -400 || pista.delta(c.desde, pista.envolver(pista.rutas[rt].desde)) > 0; })) { this.evita = pista.rutas[rt].id; this.planear(e, pista); return this.repensar(e, rivales, pista, detonables, dt, energia); } }
    { const rt = pista.rutas[t.ruta[this.i]], re = pista.ruta(e.ruta), h = rt.madre === re ? rt : re.madre === rt ? re : null; // lo empujaron al otro ramal: sigue por ese
      if (h && this.gustos.get(h.id) !== (re === h) && this.hondo < 3 && Math.hypot(t.x[this.i] - e.x, t.z[this.i] - e.z) > t.medio[this.i] + 3) { this.gustos.set(h.id, re === h); this.clave = ''; this.planear(e, pista); return this.repensar(e, rivales, pista, detonables, 0, energia); } }
    const i0 = this.i, v = Math.hypot(e.vx, e.vz), tx = t.tx[i0], tz = t.tz[i0], lat = (e.x - t.x[i0]) * -tz + (e.z - t.z[i0]) * tx;

    // --- humanidad: cada tanto se distrae, frena tarde o abre de más
    this.tError -= dt; if (this.error > 0) this.error -= dt; else if (this.tError <= 0) { this.tError = (11 + this.azar() * 24) * (0.8 + 1.4 * this.dif); this.error = 0.3 + this.azar() * 0.6 * (1.1 - this.dif); this.tipoError = this.azar() < 0.5 ? 1 : 2; this.lado = this.azar() < 0.5 ? -1 : 1; }
    const errando = this.error > 0;

    // --- esquivar autos: elige de qué lado pasar
    const mirarI = ix(i0 + Math.round((6 + v * 0.42) / t.paso)); let urgente = 0, base = t.linea[mirarI] + this.mano * Math.min(1.6, t.medio[mirarI] * 0.25);
    // --- largada: arranca derecho por su carril y se va acomodando a la línea ideal de a poco, cada uno a su tiempo. Antes iban los ocho al mismo punto y se amontonaban
    if (Number.isNaN(this.cajon)) { this.cajon = lat; this.reaccion = 0.04 + this.azar() * 0.3 * (1.15 - this.dif); }
    let sale = 0; if (this.t < 13) { const k = lim((this.t - 3 - 1.2 * this.fase) / 4.5, 0, 1); sale = 1 - k * k * (3 - 2 * k); if (Math.abs(t.curva[mirarI]) > 0.004) this.t = Math.max(this.t, 9); base += (lim(this.cajon, -t.medio[mirarI], t.medio[mirarI]) - base) * sale; }
    let meta = base, freno = 0, cerca = 0;
    for (const r of rivales) {
      if (r === e || r.destruido > 0) continue; const dx = r.x - e.x, dz = r.z - e.z; if (dx * dx + dz * dz > 3600 || Math.abs(r.y - e.y) > 3) continue;
      const av = dx * tx + dz * tz, la = dx * -tz + dz * tx, vr = v - (r.vx * tx + r.vz * tz), junta = lim(((r.vx - e.vx) * -tz + (r.vz - e.vz) * tx) * -Math.sign(la), 0, 6); /* a qué velocidad se arriman de costado */
      if (av > -5.5 && av < 6) { if (Math.abs(la) < 3.4 + junta * 0.5) { const l = la > 0 ? -1 : 1, aire = (r === this.referencia && this.t > 12 ? 2.7 - 0.6 * this.dif : 2.9) + junta * 0.35; /* a la persona le disputa el lugar */ meta = l > 0 ? Math.max(meta, lat + la + aire) : Math.min(meta, lat + la - aire); cerca = 1; } } // costado con costado: deja lugar
      else if (av >= 6 && av < 10 + Math.max(0, vr) * 1.5 && vr > -2) {
        const latR = lat + la, izq = latR - 2.6, der = latR + 2.6, m = t.medio[mirarI] + 0.5; if (Math.abs(meta - latR) < 2.5) { const cabeI = izq > -m, cabeD = der < m; meta = cabeI && (!cabeD || Math.abs(izq - lat) < Math.abs(der - lat)) ? izq : cabeD ? der : meta; }
        if (vr > 6 && av < 5 + vr * 0.45 && Math.abs(la) < 1.9) freno = Math.max(freno, 0.45);
      }
    }
    // --- la persona se le viene: le cierra el paso, sin frenarle adelante. Se decide una vez por acercada
    { const r = this.referencia; let tapa = false; if (r && r !== e && r.destruido <= 0 && this.t > 12 && !cerca && Math.abs(r.y - e.y) < 3) {
      const dx = r.x - e.x, dz = r.z - e.z, av = dx * tx + dz * tz, la = dx * -tz + dz * tx; tapa = av < -5 && av > -34 && Math.hypot(r.vx, r.vz) > v - 2;
      if (tapa) { if (this.cierra < 0) this.cierra = this.azar() < 0.3 + 0.6 * this.dif ? 1 : 0; if (this.cierra) { const k = (1.4 + 3.2 * this.dif) * lim((av + 34) / 12, 0, 1); meta += lim(lat + la - meta, -k, k); } } }
      if (!tapa) this.cierra = -1; }
    // --- trampas en curso: con el aviso a la vista elige carril antes de que caigan, y después rodea los restos hasta que se rearman
    let peligro = 0, vCita = 0, cae = NaN; /* de qué costado le va a caer encima: ahí va, sin mirar la línea ideal, que puede abrirse justo para el otro lado */ const m0 = t.medio[mirarI] + 0.6; for (const d of detonables) {
      if (!d.usado) { if (this.vistos.size) { this.vistos.delete(d.def.id); this.lados.delete(d.def.id); this.despistes.delete(d.def.id); } continue; }
      if (d.def.nivel === 2) continue; /* una SÚPER no se ve venir: nadie frena para zafar, ni el auto del que la tiró mientras mira el video (regla 200) */
      const seg = (this.vistos.get(d.def.id) ?? 0) + dt; this.vistos.set(d.def.id, seg); const av0 = d.aviso ?? 0, rel = d.reloj ?? seg, hasta = (p: number) => (rel < av0 ? (av0 - rel) / (d.ritmo ?? 1) + (p - av0) : p - rel); /* segundos de verdad que faltan para ese momento de la trampa */ 
      const falta = pista.falta(e, d.def.ruta, d.s), suya = d.blanco === e; if (suya && d.destino !== 'tarde' && d.cita && falta > -25) { // no la vio a tiempo: sigue acelerando y se va justo para el lado donde cae
        meta = d.destino === 'pleno' ? lim(d.cita.lateral, -m0, m0) : d.cita.lateral > 0 ? 1 - m0 : m0 - 1; /* el que la vio se tira al costado libre sin aflojar: zafa del golpe pero la onda lo cruza */ if (d.destino === 'pleno' && falta > -12) cae = meta; const T = hasta(d.cita.t); if (T > 0.12 && T < 2.2) vCita = lim(pista.falta(e, d.def.ruta, d.cita.s) / T, v * 0.8, v * 1.2); continue; }
      if (suya && d.destino === 'tarde') continue; // se la tiraron tarde: ni frena ni se corre, pasa y le cae atrás
      if (!suya && seg < 0.95 - 0.4 * this.dif + (this.distraido(d.def.id) ? 1.1 : 0)) continue;
      if (falta < -60 || falta > 330) continue; const vis = 120 + 110 * this.dif;
      let A = Infinity, B = -Infinity, cual = Infinity, mata = false; // franja tapada (unión de las zonas que se cruzan con el paso del auto)
      for (const p of d.peligros) {
        if (p.tipo !== 'letal') continue; const dx = p.x - e.x, dz = p.z - e.z, av = dx * tx + dz * tz, r = Math.hypot(dx, dz); if (av < -p.radio - 3 || r > vis) continue;
        const vv = Math.max(14, v), llega = Math.max(0, r - p.radio) / vv, sale = (r + p.radio) / vv, letal = sale > hasta(p.desde) - 0.35 && llega < hasta(p.hasta) + 0.2, resto = llega >= hasta(p.hasta); if (!letal && !resto) continue;
        const j = ix(i0 + Math.round(Math.max(-4, av < 0 ? av : r) / t.paso)); let q = j; { let mm = Infinity; for (let k = -30; k <= 30; k += 3) { const i = ix(j + k), D = (p.x - t.x[i]) ** 2 + (p.z - t.z[i]) ** 2; if (D < mm) { mm = D; q = i; } } }
        const lp = (p.x - t.x[q]) * -t.tz[q] + (p.z - t.z[q]) * t.tx[q], rad = (letal ? p.radio + 2.6 : p.radio * 0.8 + 1.6), m = t.medio[q] + 0.9; if (Math.abs(lp) > m + rad) continue;
        A = Math.min(A, lp - rad); B = Math.max(B, lp + rad); if (letal) mata = true; cual = Math.min(cual, llega);
      }
      if (cual === Infinity) continue; if (d.restos?.length && !mata) continue; /* lo que quedó tirado se esquiva abajo, con su forma real */ const cA = A > -m0, cB = B < m0;
      if (cA || cB) { if (meta > A && meta < B) { let L = this.lados.get(d.def.id); if (L === undefined || (L < 0 && !cA) || (L > 0 && !cB)) this.lados.set(d.def.id, (L = cA && (!cB || Math.abs(A - lat) < Math.abs(B - lat)) ? -1 : 1)); meta = L < 0 ? A : B; urgente = 1; } }
      else if (mata && cual > 0.2 && this.dif > 0.15) peligro = Math.max(peligro, lim(1.7 - cual * 0.65, 0.2, 1)); // no entra: espera a que termine
    }
    // --- restos sólidos en la calzada (y los que están por caer): busca el hueco con lugar, y si no llega a correrse, frena
    if (Math.abs(this.carril - lat) > 4.5) { this.carril = NaN; this.hueco = NaN; } /* reapareció en otro lado: la maniobra vieja no vale */
    let rodea = false; { const T = this.tapa; T.length = 0; let prim = Infinity; for (const o of pista.obstaculos) this.tapar(o, e, t, i0, mirarI, v); for (const r of pista.rutas) if (r.pozos.length && r.abierta) for (const q of r.pozos) this.tapar(q.resto, e, t, i0, mirarI, v); for (const d of detonables) if (d.usado && d.restos && !(d.blanco === e && d.destino) && (this.vistos.get(d.def.id) ?? 0) > 0.5) for (const o of d.restos) if (!pista.obstaculos.includes(o)) this.tapar(o, e, t, i0, mirarI, v);
      for (const q of T) prim = Math.min(prim, q.lejos);
      // si la línea ideal ya pasa con lugar por al lado del resto, y él viene por ahí, sigue a fondo: antes maniobraba igual y perdía 6 m/s un cuarto de la carrera
      if (prim < Infinity && !errando && Number.isNaN(this.carril) /* la maniobra que ya empezó se termina */ && Math.abs(meta - base) < 1 /* nadie lo está corriendo de la línea */ && T.every((q) => (q.l < q.a - 0.8 || q.l > q.b + 0.8) && (q.lejos > 60 || (lat - q.a) * (q.l - q.a) > 0 && (lat - q.b) * (q.l - q.b) > 0))) prim = Infinity;
      if (prim < Infinity) {
        let mejor = 0, costo = Infinity; const libre = (x: number) => { for (const q of T) if (q.lejos < prim + 26 && x > q.a && x < q.b) return false; return true; }; const M = q0(T);
        const ver = (x: number) => { if (x < -M - 0.01 || x > M + 0.01 || !libre(x)) return; let justo = 0; for (const q of T) if (q.lejos < prim + 26) justo = Math.max(justo, 2.2 - (x <= q.a ? q.a - x : x - q.b)); const c = justo * 4 + Math.abs(x - lat) + Math.abs(x - meta) * 0.3 + (Number.isNaN(this.hueco) ? 0 : Math.abs(x - this.hueco) * 0.5); if (c < costo) { costo = c; mejor = x; } };
        if (!Number.isNaN(this.hueco) && libre(this.hueco) && Math.abs(this.hueco) <= M) { mejor = this.hueco; costo = 0; } else { ver(lim(meta, -M, M)); for (const q of T) if (q.lejos < prim + 26) { for (const g of [2.2, 0.9, 0.05]) { ver(q.a - g); ver(q.b + g); } } }
        if (costo < Infinity) { this.hueco = mejor; meta = mejor; rodea = prim < 40 + v * 1.8; if (rodea) { urgente = 1; if (Number.isNaN(this.carril)) this.carril = lat; this.carril += lim(mejor - this.carril, -9 * dt, 9 * dt); } const falta = Math.abs(mejor - lat) - 0.6, llega = Math.max(0, prim - 4) / Math.max(8, v); if (falta > 0 && prim > 0 && falta / 5 > llega && v > 12) peligro = Math.max(peligro, 0.8); }
      } else this.hueco = NaN; if (!rodea && !Number.isNaN(cae)) { rodea = true; if (Number.isNaN(this.carril)) this.carril = lat; this.carril += lim(cae - this.carril, -9 * dt, 9 * dt); } if (!rodea) this.carril = NaN; }
    if (errando && this.tipoError === 2 && !urgente) meta += this.lado * 2.4;
    const m = t.medio[mirarI] + 0.6; meta = lim(meta, -m, m);
    let hueco = false; for (let k = 0; k < 40; k += 4) if (t.vacio[ix(i0 + k)]) { hueco = true; break; } if (hueco) meta = lim(meta, -m * 0.5, m * 0.5);
    this.corr += lim(meta - base - this.corr, -(7 + 4 * urgente) * dt, (7 + 4 * urgente) * dt); meta = lim(base + this.corr, -m, m);

    // --- seguimiento de la línea: curvatura que viene (el auto tarda en girar, hay que anticiparla) + corrección de rumbo y de costado
    const curso = v > 6 ? Math.atan2(e.vx, e.vz) : e.rumbo, tierra = (e as EstadoFisico).tierra ?? 0, gmax = giroMaximo(this.def, Math.max(v, 4), tierra);
    const j = ix(i0 + Math.round((v * (0.17 + this.pereza * 0.6)) / t.paso)), a0 = ix(i0 - 3), b0 = ix(i0 + 3), ax = t.x[a0] - t.tz[a0] * t.linea[a0], az = t.z[a0] + t.tx[a0] * t.linea[a0], bx = t.x[b0] - t.tz[b0] * t.linea[b0], bz = t.z[b0] + t.tx[b0] * t.linea[b0], rumboMeta = rodea || sale > 0.5 ? Math.atan2(tx, tz) : Math.atan2(bx - ax, bz - az);
    const deCostado = lim(lat - lim(rodea ? this.carril : t.linea[i0] + meta - t.linea[mirarI], -t.medio[i0] - 0.6, t.medio[i0] + 0.6), -7, 7), kv = rodea ? (t.tx[ix(j - 3)] * t.tz[ix(j + 3)] - t.tz[ix(j - 3)] * t.tx[ix(j + 3)]) / (6 * t.paso) : t.curva[j], giro = -kv * v - WN * 1.9 * lim(env(curso - rumboMeta), -0.9, 0.9) + (WN * WN * deCostado) / Math.max(12, v); let pide = -giro / Math.max(0.05, gmax);
    // --- velocidad según la curva que viene
    let vObj = this.vel[ix(i0 + Math.round((v * 0.08) / t.paso))]; if (errando && this.tipoError === 1) vObj *= 1.1;
    if (rodea) { // esquivando no va por la línea ideal: el radio que manda es el de la calle
      const fr = frenada(this.def, tierra) * 0.6, aL = agarreLateral(this.def, tierra) * (manejoNuevo() ? 0.53 + 0.1 * this.dif : 0.72), n = Math.ceil((14 + v * 1.4) / t.paso); for (let k = 0; k < n; k += 4) { const a = ix(i0 + k - 4), b = ix(i0 + k + 4), c = Math.abs(t.tx[a] * t.tz[b] - t.tz[a] * t.tx[b]) / (8 * t.paso); vObj = Math.min(vObj, Math.sqrt(aL / Math.max(1e-4, c) + 2 * fr * k * t.paso)); }
    }
    vObj *= 1 - 0.012 * Math.abs(this.mano);
    // --- ritmo: lo que da la dificultad con el auto del jugador como vara, más un elástico corto hacia el lugar propio en el pelotón
    if ((this.tRitmo -= dt) <= 0) {
      this.tRitmo = 0.4; const dif = this.resta === Infinity ? this.exige(pista) * RITMO.sinMeta : this.exige(pista), ref = this.referencia as EstadoFisico | null, f = (RITMO.lento - RITMO.gana * dif - (RITMO.gana2 + (manejoNuevo() ? RITMO.nuevo2 : 0)) * dif ** 3) * (1 + RITMO.brioso * lim(((ref?.auto ?? this.def).velMax - 60) / 20, 0, 1)); /* a los autos bravos una persona les saca más jugo: recuperan enseguida */ let meta = 0;
      if (ref) {
        this.ritmo = lim(tiempoIdeal(t, this.def, pista) / ((ref.auto ? tiempoIdeal(t, ref.auto, pista) : tiempoIdeal(t, this.def, pista)) * f), 0.7, 1.22 + this.aprieta(pista));
        const lugar = -this.lugar * RITMO.paso + RITMO.vaiven * Math.sin(this.t / (9 + this.audaz * 5) + this.fase); meta = lugar + RITMO.adelante * this.exige(pista) - (this.ajuste(pista).holgura ?? 0) * Math.min(1, this.dif * 2) - pista.delta(ref.sPrincipal, e.sPrincipal);
      } else { this.ritmo = 1 / f; let s = 0, c = 0; for (const r of rivales) if (r !== e) { s += pista.delta(e.sPrincipal, r.sPrincipal); c++; } meta = c ? s / c : 0; }
      this.media = this.elastico * lim(meta * RITMO.porMetro, -RITMO.masLento * (1 - 0.75 * dif) /* cuanto más difícil, menos lo espera */, RITMO.masRapido + this.apuro(pista));
      const lejos = ref ? pista.delta(ref.sPrincipal, e.sPrincipal) : 0; this.fuga = ref ? lim((lejos + (lejos > 40 ? FUGA.anticipo * lim(v - Math.hypot(ref.vx, ref.vz), 0, 25) : 0) - FUGA.desde - FUGA.conDif * this.dif) / FUGA.rango, 0, 1) * (this.resta < FUGA.cierre * this.dif ? 1 - 0.85 * this.dif : 1) : 0; if (this.fuga > 0) this.media += (-FUGA.afloja - this.media) * this.fuga;
    }
    { const k = (this.fuga > 0 ? FUGA.cambio : RITMO.cambio) * dt; this.el += lim(this.media - this.el, -k, k); } const empuje = this.ritmo * (1 + this.el);
    const ap = this.apuro(pista) + this.aprieta(pista); vObj *= Math.min(1.16 + ap, empuje);
    const topeAhora = this.def.velMax * Math.min(1.13 + ap, empuje); vObj = Math.min(vObj, topeAhora); if (vCita) vObj = Math.min(vCita, vObj * 1.12);
    // --- derrape a propósito en curvas cerradas
    let kMax = 0; for (let k = 2; k < 26; k += 3) { const c = t.curva[ix(i0 + k)]; if (Math.abs(c) > Math.abs(kMax)) kMax = c; }
    const cerrada = Math.abs(kMax) > 1 / 62, gana = 0.35 + 0.65 * this.def.derrape;
    if (!this.derrapa && cerrada && v > 24 && Math.abs(pide) > 0.62 && pide * kMax > 0 && this.audaz * 0.6 + 0.3 * this.dif + 0.2 * gana > 0.52 && !cerca) this.derrapa = true;
    if (this.derrapa && (Math.abs(pide) < 0.3 || v < 18 || pide * kMax < 0)) this.derrapa = false;
    if (e.derrapando > 0.25 || this.derrapa) { ent.derrape = this.derrapa && e.derrapando < 0.6; const s = Math.sign(e.derrapando > 0.25 ? this.signoDerrape(e, curso) || pide : pide) || 1, aD = agarreLateral(this.def, tierra), quiere = (-giro * v * s) / aD; pide = s * volanteDerrape(this.def, quiere); }
    const suave = 1 - Math.exp(-dt * 16); this.prev += (lim(pide, -1, 1) - this.prev) * suave; ent.direccion = lim(this.prev, -1, 1);

    if (this.t < this.reaccion) return sal; // todavía no soltó el freno
    if (peligro > 0) { ent.frenar = peligro; ent.acelerar = 0; }
    else if (v > vObj + 1.2) { ent.frenar = lim((v - vObj) / 7, 0.12, 1); if (v > topeAhora - 1 && this.vel[ix(i0)] > topeAhora) { ent.frenar = 0; } }
    else ent.acelerar = lim(0.35 + (vObj - v) * 0.5, 0, 1) * lim(empuje > 1 ? empuje : empuje * empuje, 0.5, 1.1);
    if (freno && !ent.frenar) { ent.acelerar *= 0.4; ent.frenar = freno * 0.6; }
    if (Math.abs(env(rumboMeta - e.rumbo)) > 1.9 && v < 14) { ent.frenar = 1; ent.acelerar = 0; ent.direccion = -Math.sign(-env(rumboMeta - e.rumbo)); } // quedó cruzado: marcha atrás

    // --- detonar
    if (this.pedida && this.eligio && this.referencia && detonables.some((x) => x.def.id === this.pedida && x.usado)) { const k = this.blanco ?? this.humanos?.find((h) => h.destruido <= 0) ?? this.referencia; let q = reparto.get(k); if (!q) reparto.set(k, (q = { humano: 0, otro: 0 })); q[this.eligio]++; }
    if (this.pedida) { const d = detonables.find((x) => x.def.id === this.pedida); if (d && !d.usado) { this.negadas.set(this.pedida, this.t + 4); this.esperaDet = 0.3; } else { if (this.blanco) avisosA.set(this.blanco, { libre: this.t + (RESPIRA.base - RESPIRA.dif * this.dif) * (0.7 + 0.6 * this.azar()) }); else this.esperaDet *= OTROS + 2 * this.dif; this.presa = null; } this.pedida = ''; } // se la negaron: prueba con otra
    if (this.esperaDet > 0) this.esperaDet -= dt; else if (energia >= 1) { sal.detonar = this.elegirDetonacion(e, rivales, pista, detonables, energia); if (sal.detonar) { this.justa = this.azar() < 0.2 + 0.4 * this.dif; this.lejos = this.azar() < 0.35; this.pedida = sal.detonar; } this.esperaDet = sal.detonar ? 4 + this.azar() * 8 * (1.4 - this.dif) : 0.1; }
    return sal;
  }
  private cierra = -1; /** carril de la grilla de donde salió */ private cajon = NaN;
  private tapa: { a: number; b: number; lejos: number; m: number; /** por dónde pasa ahí la línea ideal */ l: number }[] = []; private hueco = NaN; private carril = NaN;
  /** franja de la calzada (en desvío lateral, ya con el ancho del auto) que ocupa un obstáculo adelante */
  private tapar(o: Obstaculo, e: EstadoAuto, t: Trazado, i0: number, _j: number, v: number) {
    const ix = (i: number) => (t.cerrado ? ((i % t.n) + t.n) % t.n : lim(i, 0, t.n - 1)), dx = o.x - e.x, dz = o.z - e.z, R = Math.hypot(o.largo, o.ancho) / 2, av = dx * t.tx[i0] + dz * t.tz[i0], r = Math.hypot(dx, dz); if (r > 130 + v * 1.6 || av < -R - 4) return;
    let q = i0, mm = Infinity; const n = Math.ceil((r + 30) / t.paso); for (let k = -6; k <= n; k += 2) { const i = ix(i0 + k), D = (o.x - t.x[i]) ** 2 + (o.z - t.z[i]) ** 2; if (D < mm) { mm = D; q = i; } }
    const lp = (o.x - t.x[q]) * -t.tz[q] + (o.z - t.z[q]) * t.tx[q], ox = Math.sin(o.rumbo), oz = Math.cos(o.rumbo), c = Math.abs(ox * t.tx[q] + oz * t.tz[q]), s = Math.sqrt(Math.max(0, 1 - c * c)), ancho = (o.largo * s + o.ancho * c) / 2, fondo = (o.largo * c + o.ancho * s) / 2, m = t.medio[q] + 1.1; if (Math.abs(lp) > m + 3 + ancho) return;
    let k = q - i0; if (t.cerrado && k < -t.n / 2) k += t.n; else if (t.cerrado && k > t.n / 2) k -= t.n; const lejos = k * t.paso - fondo - 2.3; if (lejos < -2 * fondo - 5) return;
    this.tapa.push({ a: lp - ancho - 1.55, b: lp + ancho + 1.55, lejos, m, l: t.linea[q] + this.mano * Math.min(1.6, t.medio[q] * 0.25) });
  }
  /** cada tanto un piloto no ve venir la trampa: se decide una vez por disparo */
  private distraido(id: string) { let l = this.despistes.get(id); if (l === undefined) this.despistes.set(id, (l = this.azar() < 0.38 - 0.33 * this.dif)); return l; }
  private signoDerrape(e: EstadoAuto, curso: number) { const d = env(curso - e.rumbo); return Math.abs(d) > 0.05 ? Math.sign(d) : 0; }

  /** la próxima al jugador va justa: cae a su lado y la onda lo hace patinar */ private justa = false;
  /** 7 de cada 10 ataques van contra una persona y 3 contra los demás (regla 35). Se sortea antes de cada ataque, y espera un rato a que se dé */
  private presa: 'humano' | 'otro' | null = null; private tPresa = 0;
  /** a qué persona le tiró */ private blanco: EstadoAuto | null = null;
  /** dos pilotos por carrera juntan las tres cargas para la SÚPER en vez de gastarlas; la tira el primero que pueda ponerla adelante de una persona */ private ahorra: boolean;
  private elegirDetonacion(e: EstadoAuto, rivales: readonly EstadoAuto[], pista: Pista, detonables: readonly Detonable[], energia: number) {
    this.blanco = null; this.eligio = null; const gente = (this.humanos ?? (this.referencia ? [this.referencia] : [])).filter((h) => h !== e && h.destruido <= 0), vMia = Math.max(15, Math.hypot(e.vx, e.vz));
    let quedaSuper = false; for (const d of detonables) if (d.def.nivel === 2) { if (d.usado) continue; quedaSuper = true; if (energia < 3 || (this.negadas.get(d.def.id) ?? 0) > this.t) continue; const yo = pista.falta(e, d.def.ruta, d.s); if (yo > 120 && yo < 1900 && superAdelante(pista, d, gente) && convieneSuper(pista, d, rivales, gente)) return d.def.id; }
    if (this.ahorra && quedaSuper && (this.resta === Infinity || this.resta < pista.largo * 1.4) /* antes de la última vuelta las SÚPER son de las personas */ && energia < 3.01) { if (this.superVista) this.ahorra = false; else return undefined; }
    // ¿puede atacar a una persona? si va detrás de ella, o apenas adelante y la trampa cae cuando ya pasó
    let cerca = false; for (const h of gente) { const g = pista.delta(e.sPrincipal, h.sPrincipal); if (g > -60 && g < 330 && Math.hypot(h.vx, h.vz) > 18) cerca = true; }
    let bH: string | undefined, pH = -1, quien: EstadoAuto | null = null, bO: string | undefined, pO = 0.75 - 0.35 * this.dif;
    for (const d of detonables) {
      if (d.usado || d.def.nivel === 2) continue; const yo = pista.falta(e, d.def.ruta, d.s); if (yo < TIRO_MIN || yo > TIRO_MAX) continue; // las mismas distancias que el jugador
      if ((this.negadas.get(d.def.id) ?? 0) > this.t) continue;
      if (d.def.tipo === 'abre_atajo') { const p = yo < 330 ? 0.35 + 0.4 * this.audaz + (energia >= 2 ? 0.25 : 0) - 0.1 * this.azar() : 0; if (p > pO) { pO = p; bO = d.def.id; } continue; }
      let t0 = 1.1, t1 = 2, radio = 9, alguno = false; for (const p of d.peligros) if (p.tipo === 'letal') { if (!alguno || p.desde < t0) t0 = p.desde; t1 = alguno ? Math.max(t1, p.hasta) : p.hasta; radio = Math.max(radio, p.radio); alguno = true; }
      const llego = yo / vMia; if (llego < t1 + 0.15 && llego > t0 - 0.5 && t1 - t0 < 4) continue; // no suicidarse
      // a una persona se le tira para que la vea y la esquive: ni encima, ni una atrás de la otra
      let suya = false; for (const h of gente) { const ll = pista.falta(h, d.def.ruta, d.s) / llegaA(h); if (ll < 0.7 || ll > VE_MAX + 0.6) continue; suya = true; if (this.t < (avisosA.get(h)?.libre ?? 0) || ll < (this.justa ? 1.7 : VE_MIN) || ll > (this.justa ? 2.2 : Math.min(VE_MAX, t1 + 0.9))) continue; const p = 1 - Math.abs(ll - (this.justa ? 1.9 : 2.7)) * 0.4 + 0.2 * this.azar(); if (p > pH) { pH = p; bH = d.def.id; quien = h; } }
      if (suya) continue; // le caería a una persona: no es para los demás
      let p = 0; for (const r of rivales) { if (r === e || gente.includes(r) || r.destruido > 0) continue; const falta = pista.falta(r, d.def.ruta, d.s); if (falta < -5 || falta > 420) continue; const vr = Math.hypot(r.vx, r.vz), cruce = falta - vr * ((t0 + t1) / 2), ventana = radio + 4 + (vr * (t1 - t0)) / 2;
        // al que agarra justo lo revienta; al que le cae adelante con 1 a 3 s de margen lo obliga a maniobrar
        if (Math.abs(cruce) < ventana) p += this.lejos ? 0.45 : 1.1 - 0.5 * (Math.abs(cruce) / ventana); else if (cruce > 0 && cruce < ventana + vr * 1.7) p += this.lejos ? 0.95 : 0.12; }
      if (p * (0.7 + 0.6 * this.azar()) > pO) { pO = p; bO = d.def.id; }
    }
    if (!cerca && !bH) { this.presa = null; return bO; } // a la persona no la puede atacar: va por los otros
    const q = reparto.get(gente[0]) ?? { humano: 0, otro: 0 }, va = (q.humano + 2 * FOCO) / (q.humano + q.otro + 2);
    if (!this.presa) { this.presa = this.azar() < FOCO + (FOCO - va) * 3 ? 'humano' : 'otro'; this.tPresa = this.t + 24 + 8 * this.dif; }
    if (this.t > this.tPresa) { if (bH) { this.blanco = quien; this.eligio = 'humano'; return bH; } if (!bO || va < FOCO) return undefined; this.eligio = 'otro'; return bO; } // no se le dio en un buen rato: a otro sólo si ya le toca
    if (this.presa === 'humano') { if (bH) { this.blanco = quien; this.eligio = 'humano'; } return bH; }
    if (bO && va < FOCO - 0.03) { this.presa = 'humano'; return undefined; } // otro rival se adelantó: ahora toca la persona
    if (bO) this.eligio = 'otro'; return bO;
  }
  /** un rival ya tiró la SÚPER de esta carrera: no hay más para qué ahorrar */
  superVista = false;
}

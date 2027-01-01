// Física arcade de los autos. Módulo puro, sin THREE: corre igual en el navegador y en Node.
// Signos: rumbo crece hacia la IZQUIERDA (mirando desde +Z hacia +X); derecha = (-cos r, sin r) en (x,z).
//   cabeceo > 0 = trompa abajo; rolido > 0 = se recuesta sobre la derecha. Van directo a rotation.x / rotation.z (orden 'YXZ').
import type { DefAuto, Entrada, EstadoAuto, Obstaculo } from '../nucleo/tipos.ts';
import type { Pista, Proyeccion, Ruta } from '../nucleo/pista.ts';
import { aire, fichaDe, frenoVeloz, gravedad, manejoNuevo, rodar, volanteNuevo, volcar, type Pedido } from './dinamica.ts';

export { ponerManejo } from './dinamica.ts';

export interface EventoAuto {
  tipo: 'derrape' | 'salto' | 'golpe' | 'raspon' | 'rebufo' | 'destruido' | 'aterrizaje';
  /** derrape/rebufo: segundos acumulados (se emite cada 0,25 s) · salto: segundos en el aire (al caer) · golpe/raspon/aterrizaje: m/s del choque · destruido: 1 explosión, 2 pared, 3 agua */
  valor: number; x: number; y: number; z: number; /** golpe contra la pared: m/s que siguen a lo largo del muro */ roce?: number;
}
/** Campos internos que se agregan al estado compartido (no hace falta mandarlos por red). */
export interface EstadoFisico extends EstadoAuto {
  sentidoDerrape: number; tDerrape: number; tSuelta: number; soltura: number; tEvento: number; tRebufo: number; eRebufo: number;
  susCab: number; susRol: number; vCab: number; vRol: number; cabPiso: number; tAire: number; giroCab: number; giroRol: number;
  sSeguro: number; rutaSegura: string; tTrabado: number; tVaiven: number; xVaiven: number; zVaiven: number; tRaspon: number; accLat: number;
  /** 0..1 cuánto se fue abriendo la cola con el volante a fondo */ cola: number; /** ángulo (rad, + = trompa a la derecha de la marcha) que busca el derrape */ deriva: number;
  /** segundos que le quedan sin control por la onda de una trampa: patina, y contra un muro revienta */ tDescontrol: number; /** segundos que le quedan de ayuda para despegarse de la pared que viene rozando */ tPared: number; /** segundos que le quedan de "viene maniobrando": frenó, soltó el gas o derrapó hace poco */ tManiobra: number; /** segundos que lleva apoyado en la pared (se olvida solo) */ apoyado: number; /** m/s que traía al tocar la pared por primera vez */ vPared: number; /** de qué lado tiene esa pared: +1 derecha */ ladoPared: number; /** cuánto apunta ya para afuera de esa pared (rad): al llegar a unos 20° se termina la ayuda */ separa: number; /** segundos desde que rozó una pared en que, si suelta el volante, el auto se acomoda solo a la calle: sin esto cruza y pega enfrente */ tCalma: number;
  /** cuánto lo acuesta una losa torcida */ rolPiso?: number; /** 0 asfalto .. 1 tierra */ tierra: number; /** con qué auto se lo está simulando: la IA mide contra él su ritmo */ auto?: DefAuto;
  // manejo nuevo (dinamica.ts)
  /** m/s² hacia adelante, suavizada: corre el peso entre los ejes */ accLong: number; /** s que le quedan de trompa firme al salir de un derrape con gas */ tClava: number; /** s que sostiene el vuelco */ tVuelco: number; /** s hasta que el trompo se vuelve tonel, y con cuánto */ tTonel: number; rolLuego: number; /** s que hace que lo maneja la máquina (un rival, o vos durante el video de una SÚPER): aguanta más las paredes */ tMaquina: number;
}
export const LARGO_AUTO = 4.5, ANCHO_AUTO = 1.92;
export const T_DESTRUIDO = 2.5;
/** velocidad de frente (m/s) que destruye. Contra una pared sólo revienta el que viene descontrolado por una trampa; manejando normal, el choque frena de golpe pero no explota */
const OBSTACULO_MATA = 38, DESCONTROL_MATA = 10;
/** cuánto más golpe aguanta el que maneja la máquina */ const AGUANTE_IA = 1.6, /** y contra lo que quedó tirado: frena pero a veces no tiene por dónde pasar */ AGUANTE_IA_RESTO = 2.6; const PEDIDO = {} as Pedido; const PASO_MAX = 1 / 120, G = 23, MEDIO = ANCHO_AUTO / 2, R_MIN = 7.5, ACEL_LAT = 22.8;
const lim = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const envAng = (a: number) => { a %= Math.PI * 2; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };

/** Tramos sin asfalto por circuito: [desde, hasta] sobre la principal y rutas enteras. */
const TIERRA: Record<string, { tramos: [[number, number], [number, number]][]; rutas: string[] }> = { puerto_madero_diques: { tramos: [[[560, 176], [688, 688]]], rutas: [] }, /* la arena del Hipódromo */ costanera_lagos: { tramos: [[[-1716, -122], [-2184, 62]]], rutas: [] } };
const cacheTierra = new WeakMap<Pista, [number, number][]>();
/** 0 asfalto .. 1 tierra, con 24 m de transición */
export function tierraEn(pista: Pista, ruta: string, s: number) {
  const T = TIERRA[pista.def.id]; if (!T) return 0; if (T.rutas.includes(ruta)) return 1; if (ruta !== 'principal') return 0;
  let c = cacheTierra.get(pista); if (!c) cacheTierra.set(pista, (c = T.tramos.map(([a, b]) => [pista.sDe(...a), pista.sDe(...b)])));
  let m = 0; for (const [a, b] of c) m = Math.max(m, Math.min(1, Math.max(0, Math.min(s - a, b - s) / 24))); return m;
}
const AGARRE_TIERRA = 0.84;
/** aceleración lateral sostenida del auto (m/s²): la usan la física y la IA. Con el manejo nuevo depende de la velocidad (el aire aprieta) y de cada auto en la tierra */
export const agarreLateral = (def: DefAuto, tierra = 0, v = 38) => ACEL_LAT * (0.25 + 0.75 * def.agarre) * (manejoNuevo() ? aire(fichaDe(def), v) * (1 - (1 - fichaDe(def).tierra) * tierra) : 1 - (1 - AGARRE_TIERRA) * tierra);
/** desaceleración máxima frenando (m/s²) */
export const frenada = (def: DefAuto, tierra = 0, v = 38) => (22 + 7 * def.agarre) * (1 - 0.2 * tierra) * (manejoNuevo() ? frenoVeloz(v) : 1);
/** pereza al girar: 1 para un auto de 1300 kg, más de 1 para los pesados */
const inercia = (def: DefAuto) => lim(Math.pow(def.masa / 1300, 0.36), 0.88, 1.2);
/** empuje a fondo (m/s²) a esa velocidad: mucho abajo y al recuperar, y se apaga llegando a la máxima. Lo usan la física y la IA */
export const motor = (def: DefAuto, v: number, tope = def.velMax) => { const x = Math.max(0, v) / tope; return x >= 1 ? 0 : def.aceleracion * (1.48 + 0.03 * (def.aceleracion - 8)) * (1 - Math.pow(x, manejoNuevo() ? fichaDe(def).empuje : 1.35)); };
/** hasta dónde se abre el derrape (rad) con el volante a favor a fondo */
const anguloMaximo = (def: DefAuto, mano: boolean) => (0.375 + 0.185 * def.derrape) * (mano ? 1.18 : 1);
/** fracción del agarre que dobla el auto cuando va cruzado: a favor cierra, suelto se abre, contra casi sigue derecho */
const fuerzaDerrape = (angulo: number, favor: number) => lim(angulo / 0.2, 0, 1) * (0.34 + 0.9 * ((favor + 1) / 2));
/** volante (a favor del derrape) que da la fuerza lateral pedida, en fracción del agarre: para la IA */
export function volanteDerrape(def: DefAuto, pide: number) { if (manejoNuevo()) return volanteNuevo(def, pide); return lim(((pide - 0.34) / 0.9) * 2 - 1, -1, 1); }
/** velocidad de giro máxima sin derrapar (rad/s) */
export const giroMaximo = (def: DefAuto, v: number, tierra = 0) => { const a = v / R_MIN, b = agarreLateral(def, tierra, v) / Math.max(1, v); return (a * b) / Math.pow(a ** 4 + b ** 4 + 1e-9, 0.25); };

export function estadoInicial(pista: Pista, s: number, lateral = 0): EstadoAuto {
  const p = pista.punto(pista.envolver(s), lateral);
  const e: EstadoFisico = {
    x: p.x, y: p.y, z: p.z, rumbo: p.rumbo, cabeceo: 0, rolido: 0, vx: 0, vy: 0, vz: 0, velRumbo: 0, direccion: 0, enPiso: true,
    derrapando: 0, rebufo: 0, freno: 0, aceleracion: 0, ruta: 'principal', s: pista.envolver(s), sPrincipal: pista.envolver(s), lateral, destruido: 0, invulnerable: 0,
    ...internos(pista.envolver(s), 'principal'),
  };
  return e;
}
const internos = (s: number, ruta: string) => ({
  sentidoDerrape: 0, tDerrape: 0, tSuelta: 0, soltura: 0, tEvento: 0, tRebufo: 0, eRebufo: 0, susCab: 0, susRol: 0, vCab: 0, vRol: 0, cabPiso: 0,
  tAire: 0, giroCab: 0, giroRol: 0, sSeguro: s, rutaSegura: ruta, tTrabado: 0, tVaiven: 0, xVaiven: 0, zVaiven: 0, tRaspon: 0, accLat: 0, tierra: 0, cola: 0, deriva: 0, tDescontrol: 0, tPared: 0, tManiobra: 0, apoyado: 0, vPared: 0, ladoPared: 0, separa: 0, tCalma: 0, accLong: 0, tClava: 0, tVuelco: 0, tTonel: 0, rolLuego: 0, tMaquina: 0,
});
const completo = (e: EstadoAuto) => { const f = e as EstadoFisico; if (f.sSeguro === undefined) Object.assign(f, internos(e.s, e.ruta)); return f; };
export const rapidez = (e: EstadoAuto) => Math.hypot(e.vx, e.vz);

/** Avanza un auto. Subdivide en pasos de 1/120 s como máximo, sin resto acumulado: no tiembla con dt irregular. */
export function simularAuto(e: EstadoAuto, entrada: Entrada, def: DefAuto, pista: Pista, dt: number, eventos: EventoAuto[]) {
  const f = completo(e); f.auto = def; dt = lim(dt, 0, 0.12); if (dt <= 0) return;
  const n = Math.max(1, Math.ceil(dt / PASO_MAX - 1e-6)), h = dt / n;
  for (let i = 0; i < n; i++) paso(f, entrada, def, pista, h, eventos);
}

/** Revienta el auto con un impulso (m/s). No hace nada si es invulnerable. Devuelve si lo destruyó. */
export function destruirAuto(e: EstadoAuto, eventos?: EventoAuto[], motivo = 1, ix = 0, iy = 9, iz = 0) {
  if (e.destruido > 0 || e.invulnerable > 0) return false;
  const f = completo(e); f.destruido = T_DESTRUIDO; const vx0 = f.vx, vy0 = f.vy, vz0 = f.vz, w0 = f.velRumbo; f.vx = f.vx * 0.6 + ix; f.vz = f.vz * 0.6 + iz; f.vy = Math.max(f.vy, 0) + iy; f.enPiso = false; f.derrapando = 0; f.sentidoDerrape = 0; f.rebufo = 0; f.tDescontrol = 0;
  // tumbo repetible en todos los clientes: sale de la posición, no de Math.random
  const r = Math.sin(f.x * 12.9898 + f.z * 78.233) * 43758.5453, u = r - Math.floor(r); f.giroCab = (2 + u * 4) * (u > 0.5 ? 1 : -1); f.giroRol = (3 + u * 5) * (u > 0.25 && u < 0.75 ? 1 : -1); f.velRumbo += (u - 0.5) * 5;
  if (manejoNuevo() && motivo !== 3) { f.vx = vx0; f.vy = vy0; f.vz = vz0; f.velRumbo = w0; volcar(f, motivo, u, ix, iz, iy); if (motivo === 2) eventos?.push({ tipo: 'golpe', valor: Math.max(12, Math.hypot(ix, iz)), x: f.x, y: f.y + 0.5, z: f.z }); /* el palo se oye aparte de la explosión */ } else f.tVuelco = f.tTonel = 0;
  eventos?.push({ tipo: 'destruido', valor: motivo, x: f.x, y: f.y, z: f.z }); return true;
}

/** Onda expansiva: empuja, levanta y hace girar según distancia y resistencia. `fuerza` ≈ m/s en el centro. No destruye (para eso, destruirAuto). */
export function aplicarOnda(e: EstadoAuto, def: DefAuto, x: number, z: number, radio: number, fuerza: number, eventos?: EventoAuto[]) {
  const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz); if (d > radio || e.destruido > 0 || e.invulnerable > 0) return 0;
  const f = completo(e), k = fuerza * (1 - d / radio) * (1 - 0.65 * def.resistencia) * Math.sqrt(1300 / def.masa), q = 1 / Math.max(0.5, d);
  f.vx += dx * q * k; f.vz += dz * q * k; if (k > 5) { f.vy += Math.min(9, k * 0.4); f.enPiso = false; }
  const der = -dx * Math.cos(f.rumbo) + dz * Math.sin(f.rumbo); if (k > 3) f.tDescontrol = Math.max(f.tDescontrol, lim(0.9 + k * 0.13, 1.2, 2.6)); f.sentidoDerrape = 0; f.velRumbo += lim((der * q * k) / 8, -1.9, 1.9); f.vRol += lim((der * q * k) / 6, -4, 4); f.soltura = 1;
  eventos?.push({ tipo: 'golpe', valor: k, x: f.x, y: f.y, z: f.z }); return k;
}

/** ¿hay un obstáculo entre 9 m atrás y `libre` m adelante de ese lugar? */
function tapado(pista: Pista, r: Ruta, s: number, libre: number) {
  for (const o of pista.obstaculos) for (let q = -9; q <= libre; q += 6) { const m = pista.muestra(s + q, r), R = Math.hypot(o.largo, o.ancho) / 2; if ((o.x - m.x) ** 2 + (o.z - m.z) ** 2 < (R + m.ancho / 2) ** 2 && Math.abs((o.x - m.x) * m.tx + (o.z - m.z) * m.tz) < R + 3.5 && Math.abs(baseDe(pista, o) - m.y) < 4) return true; }
  return false;
}
/** Vuelve a poner el auto centrado en un corredor transitable, con envión y un rato invulnerable. */
export function reaparecer(e: EstadoAuto, pista: Pista) {
  const f = completo(e); let r = pista.ruta(f.rutaSegura), s = f.sSeguro;
  if (!r.abierta) { s = pista.sPrincipalDe(r, s); r = pista.principal; }
  if (r === pista.principal) for (const c of pista.cortes) { // no reaparecer en un callejón: ir al desvío que lo esquiva
    const largo = pista.delta(c.desde, c.hasta), d = pista.delta(c.desde, s); if (d < -170 || d > Math.max(0, largo)) continue;
    const alt = pista.rutas.find((q) => q !== pista.principal && q.abierta && pista.delta(q.desde, c.desde) >= 0 && pista.delta(c.hasta, pista.envolver(q.hasta)) >= 0);
    if (alt && pista.delta(alt.desde, s) > 0) { s = lim((pista.delta(alt.desde, s) / Math.max(1, alt.hasta - alt.desde)) * alt.largo * 0.92, 12, alt.largo * 0.92); r = alt; break; }
    if (!alt) s = pista.envolver(c.desde - 60);
  }
  for (let k = 0; k < 40; k++) { let libre = true; for (let q = -6; q <= 46; q += 2) if (pista.muestra(s + q, r).vacio) { libre = false; break; } if (libre && r.pozos.length && r.pozos.some((q) => s > q.s0 - 46 && s < q.s1 + 6)) libre = false; if (libre) break; s -= 4; }
  // ni adentro ni pegado a un obstáculo: retrocede hasta tener lugar para verlo; si la ruta no da, sale del otro lado
  if (pista.obstaculos.length) { const s0 = s; let k = 0; for (; k < 60 && tapado(pista, r, s, 50); k++) { s -= 5; if (!r.cerrada && s < 2) { k = 60; break; } } if (k >= 60) { s = s0; for (k = 0; k < 60 && tapado(pista, r, s, 14); k++) s += 5; } }
  if (r.cerrada) s = pista.envolver(s); else s = lim(s, 2, r.largo - 2);
  let lat = 0; { const q = r.pozos.find((x) => x.s1 > s && x.s0 < s + 70), W = pista.muestra(s, r).ancho / 2; if (q) lat = q.izq > -W + 3 ? (q.izq - W) / 2 : q.der < W - 3 ? (q.der + W) / 2 : 0; } // vuelve derecho al lado que tiene piso
  const p = pista.punto(s, lat, r), v = 22;
  f.x = p.x; f.y = p.y; f.z = p.z; f.rumbo = p.rumbo; f.vx = p.m.tx * v; f.vz = p.m.tz * v; f.vy = p.m.pendiente * v; f.velRumbo = 0; f.direccion = 0; f.enPiso = true;
  f.cabeceo = f.cabPiso = -Math.atan(p.m.pendiente); f.rolido = 0; f.derrapando = 0; f.freno = 0; f.destruido = 0; f.invulnerable = 2.2; f.rebufo = 0;
  f.ruta = r.id; f.s = s; f.sPrincipal = pista.sPrincipalDe(r, s); f.lateral = lat; f.y += p.m.incl * lat; Object.assign(f, internos(s, r.id));
}

function paso(e: EstadoFisico, ent: Entrada, def: DefAuto, pista: Pista, h: number, ev: EventoAuto[]) {
  if (e.destruido > 0) { restos(e, pista, h); return; }
  if (e.invulnerable > 0) e.invulnerable = Math.max(0, e.invulnerable - h); if (e.tMaquina > 0) e.tMaquina -= h;
  const gas = lim(ent.acelerar, 0, 1.15), freno = lim(ent.frenar, 0, 1), volante = lim(ent.direccion, -1, 1);
  // volante con inercia: entra de a poco, más pesado cuanto más rápido y más grande el auto; vuelve antes de lo que entra
  let sen = Math.sin(e.rumbo), cos = Math.cos(e.rumbo), v = Math.hypot(e.vx, e.vz), vf = e.vx * sen + e.vz * cos, vl = -e.vx * cos + e.vz * sen;
  const I = inercia(def), vuelve = Math.abs(volante) < Math.abs(e.direccion) || volante * e.direccion < 0, ritmo = ((vuelve ? 12 : 9.5 - Math.min(3, v * 0.045)) / I) * h;
  e.direccion += lim(volante - e.direccion, -ritmo, ritmo); e.freno = freno;
  const loco = e.tDescontrol > 0 ? Math.min(1, e.tDescontrol / 0.6) : 0; if (loco) e.tDescontrol = Math.max(0, e.tDescontrol - h);
  e.tManiobra = freno > 0.3 || gas < 0.3 || ent.derrape || e.sentidoDerrape || e.derrapando > 0.35 ? 2 : Math.max(0, e.tManiobra - h); e.apoyado = Math.max(0, e.apoyado - h * 0.4);
  const sale = e.tPared > 0 ? lim(-volante * e.ladoPared, 0, 1) * Math.min(1, e.tPared / 0.45) * lim((0.42 - e.separa) / 0.2, 0, 1) : 0; e.tPared = Math.max(0, e.tPared - h); // rozó una pared y apunta para afuera: dobla con más agarre hasta despegarse
  const T = e.tierra, nuevo = manejoNuevo(), A = agarreLateral(def, T, v) * (1 - 0.5 * loco) * (1 + 0.8 * sale), F = frenada(def, T, v), dir = e.direccion; let ax = 0, az = 0, af = 0, aDer = 0;

  if (e.enPiso) {
    // --- motor y frenos
    const tope = def.velMax * (1 + 0.075 * e.rebufo) * (gas > 1 ? gas : 1) * (1 - 0.05 * T), sobra = vf / tope;
    if (freno > 0.05 && vf > 0.5) af = -freno * F * Math.min(1, 0.75 + v * 0.01) + (gas > 0.5 && freno < 0.9 ? def.aceleracion * 0.25 : 0);
    else if (freno > 0.05) af = vf > -11 ? -freno * 8 : 0; // marcha atrás
    else if (gas > 0.02) af = sobra < 1 ? motor(def, vf, tope) * gas * (1 + 0.35 * e.rebufo) * (vf < -0.5 ? 2 : 1) * (1 - 0.12 * T) : (1 - sobra) * 9;
    else af = -Math.sign(vf) * Math.min(Math.abs(vf) / h, 2.2 + Math.abs(vf) * 0.055);
    e.aceleracion = gas;
    if (nuevo) {
      const q = PEDIDO; q.gas = gas; q.freno = freno; q.volante = volante; q.mano = ent.derrape; q.loco = loco; q.sale = sale; q.af = af; q.A = A; q.F = F; q.giroMax = giroMaximo(def, Math.abs(vf), T); q.I = I; q.tierra = T;
      const r = rodar(e, q, def, h, () => ev.push({ tipo: 'derrape', valor: e.tDerrape, x: e.x, y: e.y, z: e.z })); ax = r.ax; az = r.az; af = r.af; aDer = r.aDer;
    } else {
    // la goma reparte: lo que se gasta frenando no dobla (y la cola queda liviana)
    const usado = lim(-af / F, 0, 1), AL = A * Math.sqrt(1 - 0.3 * usado * usado);
    const beta = v > 4 ? envAng(Math.atan2(e.vx, e.vz) - e.rumbo) : 0; // beta > 0: la trompa mira a la derecha de la marcha
    // --- derrape grande: freno de mano y volante. Con el freno de mano y la flecha contraria se pasa derecho al derrape del otro lado
    if (ent.derrape && !loco && vf > 14 && Math.abs(volante) > 0.3 && Math.abs(dir) > 0.12 && dir * volante > 0 && e.sentidoDerrape !== Math.sign(volante)) {
      if (!e.sentidoDerrape) { e.deriva = beta; e.tDerrape = 0; e.tEvento = 0; } e.sentidoDerrape = Math.sign(volante); e.tSuelta = 0; }
    if (e.sentidoDerrape) {
      const d = e.sentidoDerrape, favor = lim((volante + dir) / 2, -1, 1) * d, angulo = lim(beta * d, -0.6, 1.2); e.tDerrape += h; e.soltura = 0; e.cola = 0;
      // el volante manda el ángulo: a favor lo abre de a poco, suelto se cierra solo, contra se endereza rápido. Hay un tope: no se hace trompo
      const meta = d * anguloMaximo(def, ent.derrape) * Math.pow(lim(favor, 0, 1), 0.7) * (1 + 0.1 * T), abre = (meta - e.deriva) * d > 0, vel = (abre ? (ent.derrape ? 1.35 : 1.05) : favor < -0.25 ? 2.3 : 1.35) * (0.85 + 0.3 * def.derrape) / I;
      e.deriva += lim(meta - e.deriva, -vel * h, vel * h);
      const aD = A * fuerzaDerrape(angulo, favor), ux = e.vx / Math.max(1, v), uz = e.vz / Math.max(1, v), giroCurso = (-d * aD) / Math.max(12, v);
      e.velRumbo += (giroCurso - lim((e.deriva - beta) * 6.5, -3, 3) - e.velRumbo) * Math.min(1, (19 / I) * h);
      // fuerza lateral perpendicular a la velocidad (no al auto): dobla sin clavar la marcha
      ax += -uz * aD * d; az += ux * aD * d; aDer = aD * d;
      const largo = (af > 0 ? af * 0.96 : af * 0.8) - (1 + 2 * (1 - def.derrape)) * Math.max(0, Math.sin(angulo)) - (ent.derrape ? 4.5 : 0);
      ax += ux * largo; az += uz * largo; af = largo;
      if (v < 11 || (e.tDerrape > 0.35 && favor < 0.2 && Math.abs(e.deriva) < 0.05 && Math.abs(beta) < 0.09)) e.sentidoDerrape = 0;
      if ((e.tEvento += h) >= 0.25 && angulo > 0.16) { e.tEvento = 0; ev.push({ tipo: 'derrape', valor: e.tDerrape, x: e.x, y: e.y, z: e.z }); }
    } else {
      e.soltura = Math.max(loco, e.soltura - 2 * h);
      // volante a fondo y rápido: la cola se va abriendo un poco sola; si además se toca el freno, más
      const pideCola = lim((Math.abs(dir) - 0.68) / 0.3, 0, 1) * lim((v - 18) / 12, 0, 1), toca = freno > 0.1 ? 1 : 0;
      e.cola += lim(pideCola * (1 + 0.9 * toca) - e.cola, -(pideCola > 0.5 ? 0.6 : 3) * h, (1.1 + 1.9 * toca) * h);
      // ese ángulo de más no toca la curva que hace el auto: la trompa se adelanta y la goma trabaja igual
      const abierto = Math.sign(dir) * (0.076 + 0.044 * def.derrape) * e.cola * (1 - loco), abre = Math.abs(abierto) > Math.abs(e.deriva) && abierto * e.deriva >= 0, gira = lim(abierto - e.deriva, -(abre ? 0.4 : 0.6) * h, (abre ? 0.4 : 0.6) * h); e.deriva += gira; e.rumbo -= gira;
      // la trompa vuelve a la marcha después de un golpe. Descontrolado vuelve poco: hay que buscarla con contravolante
      const salva = dir * beta < -0.02, vuelta = loco ? (salva ? 2 + 4.5 * Math.abs(dir) : 0.4) + Math.max(0, Math.abs(beta) - 0.9) * 8 : 5; if (loco && salva) e.tDescontrol = Math.max(0, e.tDescontrol - 1.5 * Math.abs(dir) * h);
      const giro = -dir * giroMaximo(def, Math.abs(vf), T) * (1 + 0.8 * sale) * (AL / A) * Math.sign(vf || 1) * (loco && salva ? 0.7 : 1) + (v > 8 && vf > 0 ? beta * vuelta * e.soltura : 0);
      e.velRumbo += (giro - e.velRumbo) * Math.min(1, ((9 + 4 * def.agarre) / I) * h * (1 - (loco ? 0.62 : 0.3) * e.soltura));
      const k = (9.5 - 2.5 * T) * (1 - 0.8 * e.soltura), tope2 = AL * (1.3 - 0.15 * e.soltura); aDer = lim(-(vl + Math.sin(e.deriva * beta > 0 ? Math.sign(beta) * Math.min(Math.abs(beta), Math.abs(e.deriva)) : 0) * v) * k, -tope2, tope2);
      ax += -cos * aDer + sen * af; az += sen * aDer + cos * af;
      // doblar cuesta velocidad: se devuelve buena parte de lo que la goma le roba a la marcha
      if (Math.abs(vl) < 14 && vf > 5) { const dev = Math.abs((aDer * vl) / Math.max(5, v)) * (0.85 + 0.1 * Math.min(1, e.cola)); ax += sen * dev; az += cos * dev; }
      if (ent.derrape && vf > 1) { ax -= sen * 5; az -= cos * 5; }
    }
    }
    const cruce = v > 4 ? Math.abs(envAng(Math.atan2(e.vx, e.vz) - e.rumbo)) : 0; e.derrapando += (lim((cruce - 0.125) / 0.26, 0, 1) * lim((v - 7) / 6, 0, 1) - e.derrapando) * Math.min(1, 7 * h);
  } else {
    const cae = nuevo && v > 14 && vf > 0 ? lim(envAng(Math.atan2(e.vx, e.vz) - e.rumbo), -0.5, 0.5) * 1.1 : 0; /* en el aire se acomoda hacia donde vuela: cae derecho */ e.velRumbo += (-dir * 0.4 + cae - e.velRumbo) * Math.min(1, (nuevo ? 2 : 1.2) * h); e.accLong *= 1 - Math.min(1, 6 * h); e.aceleracion = gas; e.derrapando = Math.max(0, e.derrapando - 3 * h); e.sentidoDerrape = 0; e.cola = 0; e.deriva = 0;
  }
  if (e.tCalma > 0) { e.tCalma -= h; if (e.tCalma < 1.85 && e.enPiso && !loco && !e.sentidoDerrape && v > 12 && Math.abs(volante) < 0.2) { const m = pista.muestra(e.s, e.ruta), va = Math.sign(e.vx * m.tx + e.vz * m.tz) || 1, dif = envAng(Math.atan2(m.tx * va, m.tz * va) - Math.atan2(e.vx, e.vz)); if (Math.abs(dif) < 0.6 && dif * e.ladoPared * va < 0) { const g = lim(dif * 5, -0.75, 0.75) * h, c = Math.cos(g), z = Math.sin(g), vx = e.vx; e.vx = vx * c + e.vz * z; e.vz = e.vz * c - vx * z; e.rumbo = envAng(e.rumbo + g); } } }
  if (e.enPiso && e.ruta === 'principal' && pista.cortes.length) embudo(e, pista, h);
  e.accLat = aDer; e.vx += ax * h; e.vz += az * h; e.rumbo = envAng(e.rumbo + e.velRumbo * h);
  const sA = e.sPrincipal, rA = e.ruta, x0 = e.x, z0 = e.z; e.x += e.vx * h; e.z += e.vz * h;

  if (pista.obstaculos.length) { choqueObstaculos(e, pista, ev); if (e.destruido > 0) return; }

  // --- corredor
  let p = pista.proyectar(e.x, e.z, e.y, e.ruta);
  if (p.exceso > -MEDIO - 0.1) { const q = pista.proyectar(e.x, e.z, e.y); if (q.exceso < p.exceso && (q.ruta === p.ruta || (Math.abs(q.m.y - e.y) < 3.5 /* otra ruta por abajo no cuenta */ && !otraParte(pista, p, q)))) p = q; }
  if (p.ruta === pista.principal && rA === 'principal' && pista.cortes.length && pista.chocaCorte(sA, pista.envolver(p.s + LARGO_AUTO / 2))) { // pared del corte
    const vn = e.vx * p.m.tx + e.vz * p.m.tz;
    if (vn > 0) { // sólo se frena lo que avanza: de costado o marcha atrás se puede salir
      const dn = (e.x - x0) * p.m.tx + (e.z - z0) * p.m.tz; e.x -= p.m.tx * dn; e.z -= p.m.tz * dn;
      e.vx -= p.m.tx * vn * 1.3; e.vz -= p.m.tz * vn * 1.3; ev.push({ tipo: 'golpe', valor: vn, x: e.x, y: e.y, z: e.z }); e.soltura = 1;
      if (vn > 5 && desvioDe(pista, e.sPrincipal)) { e.sSeguro = e.sPrincipal; e.rutaSegura = 'principal'; reaparecer(e, pista); return; } // la barrera no revienta: lo pone en el camino nuevo
    }
    p = pista.proyectar(e.x, e.z, e.y, e.ruta);
  }
  if (p.exceso > -MEDIO) { const inv = e.invulnerable; p = pared(e, p, pista, h, ev); if (e.invulnerable > inv) return; }
  if (e.destruido > 0) return;
  if (e.tPared > 0) { const va = Math.sign(e.vx * p.m.tx + e.vz * p.m.tz) || 1; e.separa = Math.max(0, -Math.atan2(e.vx * -p.m.tz + e.vz * p.m.tx, Math.abs(e.vx * p.m.tx + e.vz * p.m.tz)) * va * e.ladoPared); } else e.separa = 0;
  e.ruta = p.ruta.id; e.s = p.s; e.sPrincipal = p.sPrincipal; e.lateral = p.lateral; e.tierra += (tierraEn(pista, e.ruta, e.s) - e.tierra) * Math.min(1, 6 * h); e.tRaspon = Math.max(0, e.tRaspon - h);

  // --- altura
  const avance = e.vx * p.m.tx + e.vz * p.m.tz, pozo = p.ruta.pozos.length ? pista.pozo(p.ruta, p.s, p.lateral, -0.9, -0.5) : null, hueco = p.m.vacio || !!pozo, alto = p.m.y + p.m.incl * p.lateral, piso = hueco ? -1e3 : alto, vPiso = hueco ? -1e3 : (p.m.pendiente + p.m.tuerce * p.lateral) * avance + p.m.incl * (e.vz * p.m.tx - e.vx * p.m.tz);
  sen = Math.sin(e.rumbo); cos = Math.cos(e.rumbo);
  if (e.enPiso) {
    if (hueco || vPiso < e.vy - G * h - 0.9) { e.enPiso = false; e.tAire = 0; e.giroCab = 0; e.giroRol = 0; }
    else { e.y = piso; e.vy = vPiso; const g = p.m.pendiente * 7 * h; e.vx -= p.m.tx * g; e.vz -= p.m.tz * g; if (p.m.incl) { const c = p.m.incl * 9 * h; e.vx += p.m.tz * c; e.vz -= p.m.tx * c; } }
  }
  if (!e.enPiso) {
    e.vy -= G * h; e.y += e.vy * h; e.tAire += h;
    if (!hueco && e.y <= piso) {
      if (e.y < piso - 1.6) { e.y = Math.min(e.y, piso - 1.6); if (e.invulnerable > 0) reaparecer(e, pista); else destruirAuto(e, ev, 3, -e.vx * 0.8, 4, -e.vz * 0.8); return; } // no llegó al otro lado
      const golpe = vPiso - e.vy; e.y = piso; e.vy = vPiso; e.enPiso = true; e.vCab += lim(golpe * 0.05, 0, 1.1); e.vRol += e.giroRol * 0.3;
      if (e.tAire > 0.3) ev.push({ tipo: 'salto', valor: e.tAire, x: e.x, y: e.y, z: e.z });
      if (golpe > 2.5) ev.push({ tipo: 'aterrizaje', valor: golpe, x: e.x, y: e.y, z: e.z });
    } else if (pozo ? e.y < 0.5 : e.y < Math.min(-3.5, p.ruta.fondo - 3)) { const m = e.invulnerable; e.invulnerable = 0; if (!destruirAuto(e, ev, 3, 0, 3, 0)) e.invulnerable = m; return; }
  }
  // --- peso visible: resorte amortiguado sobre la suspensión
  const bl = inercia(def) * (nuevo ? 0.55 + 0.45 * (fichaDe(def).alto / 0.34) : 1), metaCab = e.enPiso ? lim(-af * 0.0031 * (nuevo ? bl : 1), -0.05, 0.066) : 0, metaRol = e.enPiso ? lim(-aDer * 0.0034 * (1 + 0.35 * e.derrapando) * bl, -0.115, 0.115) : 0, temblor = e.tierra * Math.min(1, v / 25) * Math.sin(e.x * 2.1 + e.z * 1.7) * 0.5;
  e.vCab += ((metaCab - e.susCab) * 165 - e.vCab * 14 + temblor) * h; e.susCab += e.vCab * h; e.vRol += (((metaRol - e.susRol) * 130) / bl - e.vRol * 12.5 + temblor * 0.8) * h; e.susRol += e.vRol * h;
  e.susRol = lim(e.susRol, -0.5, 0.5);
  const mira = sen * p.m.tx + cos * p.m.tz, metaPiso = e.enPiso ? -Math.atan(p.m.pendiente) * mira : lim(-Math.atan2(e.vy, Math.max(14, v)) * 0.75, -0.4, 0.45);
  e.cabPiso += (metaPiso - e.cabPiso) * Math.min(1, (e.enPiso ? 16 : 2.6) * h); e.cabeceo = e.cabPiso + e.susCab; e.rolPiso = (e.rolPiso ?? 0) + ((e.enPiso ? -Math.atan(p.m.incl) * mira : 0) - (e.rolPiso ?? 0)) * Math.min(1, 14 * h); e.rolido = e.susRol + e.rolPiso;
  // --- trabado: rescate sin castigo
  v = Math.min(Math.hypot(e.vx, e.vz), Math.hypot(e.x - x0, e.z - z0) / h); if (v < 3 && (gas > 0.3 || freno > 0.3)) e.tTrabado += h; else e.tTrabado = Math.max(0, e.tTrabado - 3 * h);
  if (Math.hypot(e.x - e.xVaiven, e.z - e.zVaiven) > 12) { e.xVaiven = e.x; e.zVaiven = e.z; e.tVaiven = 0; } else if (v < 9 && (gas > 0.3 || freno > 0.3)) e.tVaiven += h; // va y viene sin salir del lugar
  if (e.tTrabado > 2.6 || e.tVaiven > 5) { reaparecer(e, pista); return; }
  if (e.enPiso && !hueco && p.exceso < 0) { e.sSeguro = p.s; e.rutaSegura = p.ruta.id; }
}

/** ruta abierta que esquiva un corte, si `s` cae entre 60 m antes de la bifurcación y la barrera */
function desvioDe(pista: Pista, s: number) {
  for (const c of pista.cortes) { const d = pista.delta(s, c.desde); if (d < -6 || d > 260) continue;
    for (const r of pista.rutas) if (r !== pista.principal && r.abierta && pista.delta(r.desde, c.desde) >= 0 && pista.delta(c.hasta, pista.envolver(r.hasta)) >= 0 && pista.delta(r.desde, s) > -60) return r; }
  return null;
}
/** Con la avenida cortada, las vallas llevan al auto hacia el desvío: gira la marcha de a poco, sin robar velocidad. */
function embudo(e: EstadoFisico, pista: Pista, h: number) {
  const r = desvioDe(pista, e.sPrincipal), v = Math.hypot(e.vx, e.vz); if (!r || v < 6) return;
  let s = lim(pista.delta(r.desde, e.sPrincipal), 0, r.largo), m = pista.muestra(s, r); for (let k = 0; k < 2; k++) { s = lim(s + (e.x - m.x) * m.tx + (e.z - m.z) * m.tz, 0, r.largo); m = pista.muestra(s, r); }
  const q = pista.muestra(s + 10 + v * 0.45, r), lat = (e.x - q.x) * -q.tz + (e.z - q.z) * q.tx, sobra = Math.abs(lat) - (q.ancho / 2 - MEDIO - 2.5); if (sobra <= 0 || s > 78 || Math.abs((e.x - m.x) * -m.tz + (e.z - m.z) * m.tx) > m.ancho / 2 + 13) return; // más allá ya se separaron
  // apunta al borde de adentro del desvío, un poco adelante
  const L = Math.sign(lat) * (q.ancho / 2 - MEDIO - 2.5), dif = envAng(Math.atan2(q.x - q.tz * L - e.x, q.z + q.tx * L - e.z) - Math.atan2(e.vx, e.vz)); if (dif * lat < 0 || Math.abs(dif) > 1.4) return; // ya va hacia allá
  const g = lim(dif * 6, -1.7, 1.7) * h, c = Math.cos(g), z = Math.sin(g), vx = e.vx; e.vx = vx * c + e.vz * z; e.vz = e.vz * c - vx * z; e.rumbo = envAng(e.rumbo + g);
}

/** velocidad que se pierde a lo largo del muro según cuánto se le pega de frente: poca, el golpe desvía y no clava */
const robado = (vt: number, vn: number) => Math.min(Math.abs(vt) * 0.42, vn * 0.41 + 0.05 * Math.max(0, vn - 29) ** 2);
/** 0..1: cuán de punta fue el golpe contra la pared. De refilón, 0; a más de 45° y con velocidad, 1: el auto se queda en el lugar */
const dePunta = (vt: number, vn: number) => { const a = lim((Math.atan2(vn, Math.abs(vt)) - 0.36) / 0.44, 0, 1); return a * a * (3 - 2 * a) * lim((vn - 7) / 9, 0, 1); };
/** lo que le queda después de un golpe de punta (m/s): apenas para no quedar clavado */
const SOBRA_CHOQUE = 3;
const alturas = new WeakMap<Obstaculo, number>();
/** altura de la calzada donde está apoyado el obstáculo */
/** después de una SÚPER, la calle nueva puede cruzar a la vieja en otra parte de la vuelta: ahí no se pasa de una a otra aunque se vaya raspando la pared */
function otraParte(pista: Pista, p: Proyeccion, q: Proyeccion) { return pista.cortes.length > 0 && p.ruta === pista.principal && p.exceso <= 3 && Math.abs(pista.delta(p.sPrincipal, q.sPrincipal)) > 28; }
function baseDe(pista: Pista, o: Obstaculo) { let y = alturas.get(o); if (y === undefined) alturas.set(o, (y = pista.proyectar(o.x, o.z).m.y)); return y; }
/** Restos tirados en la pista: caja del auto contra caja del obstáculo. De costado desliza; de lleno frena y lo corre hacia el lado libre. */
function choqueObstaculos(e: EstadoFisico, pista: Pista, ev: EventoAuto[]) {
  const LA = LARGO_AUTO / 2; for (const o of pista.obstaculos) {
    const dx = e.x - o.x, dz = e.z - o.z, R = (o.largo + o.ancho) / 2 + LA + 1; if (dx > R || dx < -R || dz > R || dz < -R) continue;
    const alto = e.y - baseDe(pista, o); if (alto > o.alto - 0.1 || alto < -3) continue;
    const ox = Math.sin(o.rumbo), oz = Math.cos(o.rumbo), cx = Math.sin(e.rumbo), cz = Math.cos(e.rumbo), hl = o.largo / 2, ha = o.ancho / 2, c = Math.abs(ox * cx + oz * cz), q = Math.abs(ox * cz - oz * cx);
    let pen = 0, costo = Infinity, nx = 0, nz = 0, toca = true; const vv = Math.max(1, Math.hypot(e.vx, e.vz)); for (let i = 0; i < 4; i++) { // n = del obstáculo hacia el auto
      const ex = i === 0 ? ox : i === 1 ? -oz : i === 2 ? cx : -cz, ez = i === 0 ? oz : i === 1 ? ox : i === 2 ? cz : cx, D = dx * ex + dz * ez, r = i === 0 ? hl + LA * c + MEDIO * q : i === 1 ? ha + LA * q + MEDIO * c : i === 2 ? LA + hl * c + ha * q : MEDIO + hl * q + ha * c, p = r - Math.abs(D);
      if (p <= 0) { toca = false; break; } const k = p + 0.75 * Math.abs((e.vx * ex + e.vz * ez) / vv); /* enganchar apenas una punta cuenta como refilón */ if (k < costo) { costo = k; pen = p; const g = D < 0 ? -1 : 1; nx = ex * g; nz = ez * g; } }
    if (!toca) continue;
    const corr = Math.min(pen, 0.9); e.x += nx * corr; e.z += nz * corr; const vn = -(e.vx * nx + e.vz * nz); if (vn <= 0) continue;
    if ((manejoNuevo() ? gravedad(vn, Math.abs(nx * cx + nz * cz), e.tDescontrol > 0, e.auto) >= (e.tMaquina > 0 && e.tDescontrol <= 0 ? AGUANTE_IA_RESTO : 1) : vn > (e.tDescontrol > 0 ? DESCONTROL_MATA : OBSTACULO_MATA)) && destruirAuto(e, ev, 2, nx * vn * 0.9, 7, nz * vn * 0.9)) return;
    const tx = -nz, tz = nx; let vt = e.vx * tx + e.vz * tz; vt -= Math.sign(vt) * robado(vt, vn);
    // de lleno no queda clavado: se corre hacia el costado con más lugar
    if (Math.abs(vt) < 9) { const m = pista.muestra(e.s, e.ruta), lo = (o.x - m.x) * -m.tz + (o.z - m.z) * m.tx, g = Math.sign(-m.tz * tx + m.tx * tz) || 1; vt += (lo > 0 ? -1 : 1) * g * Math.min(6.5, 3.5 + vn * 0.3); }
    const reb = Math.min(5, vn * 0.25); e.vx = tx * vt + nx * reb; e.vz = tz * vt + nz * reb;
    const dif = envAng(Math.atan2(tx * Math.sign(vt || 1), tz * Math.sign(vt || 1)) - e.rumbo); if (Math.abs(dif) < 1.9) { e.rumbo = envAng(e.rumbo + dif * Math.min(0.2, 0.02 + vn * 0.006)); e.velRumbo = e.velRumbo * 0.5 + dif * 1.6; }
    if (vn > 9) { e.sentidoDerrape = 0; e.soltura = 0; e.cola = 0; e.deriva = 0; }
    const px = e.x - nx * MEDIO, pz = e.z - nz * MEDIO; if (vn > 5) { ev.push({ tipo: 'golpe', valor: vn, x: px, y: e.y + 0.5, z: pz }); e.tRaspon = 0.08; } else if (e.tRaspon <= 0 && Math.abs(vt) > 8) { ev.push({ tipo: 'raspon', valor: Math.abs(vt), x: px, y: e.y + 0.4, z: pz }); e.tRaspon = 0.06; }
  }
}
/** Regla 50. Tocar la pared en una maniobra (frenó, soltó el gas o viene derrapando) o rozarla en una recta sale barato: un 13 a 18 %.
 *  Usarla para doblar, a fondo y sin frenar, o quedarse apoyado más de `aguanta` segundos, cuesta cerca de un 30 %: `golpe` multiplica lo que saca el toque y `fijo` + `rapido` (m/s²) cobran todo el rato que sigue pegado. */
const APOYO = { fijo: 2, rapido: 0.35, golpe: 1.8, aguanta: 0.35, /** apoyado nunca baja de esta parte de lo que traía */ piso: 0.68, /** 1/m: más abierto que esto es recta */ curva: 1 / 260 };
/** Contra el borde: desliza y raspa. Sólo destruye un golpe de frente a toda velocidad, o uno cualquiera si viene descontrolado por una trampa. */
function pared(e: EstadoFisico, p: Proyeccion, pista: Pista, h: number, ev: EventoAuto[]) {
  for (let it = 0; it < 2 && p.exceso > -MEDIO; it++) {
    const m = p.m, lado = Math.sign(p.lateral) || 1, pen = p.exceso + MEDIO; let nx = -m.tz * lado, nz = m.tx * lado; // normal hacia afuera
    if (!p.ruta.cerrada && Math.abs(p.lateral) < m.ancho / 2 - MEDIO) { const fuera = (e.x - m.x) * m.tx + (e.z - m.z) * m.tz; nx = m.tx * Math.sign(fuera); nz = m.tz * Math.sign(fuera); } // punta de una ruta abierta
    const corr = Math.min(pen, 3); e.x -= nx * corr; e.z -= nz * corr;
    const vn = e.vx * nx + e.vz * nz;
    if (vn > 0) {
      if (vn > 9 && e.ruta === 'principal' && pista.cortes.length) { const r = desvioDe(pista, e.sPrincipal); if (r && pista.delta(r.desde, e.sPrincipal) > 30) { ev.push({ tipo: 'golpe', valor: vn, x: e.x, y: e.y, z: e.z }); e.sSeguro = e.sPrincipal; e.rutaSegura = 'principal'; reaparecer(e, pista); return p; } } // contra las vallas del corte: al camino nuevo
      const loco = e.tDescontrol > 0; if ((manejoNuevo() ? gravedad(vn, Math.abs(nx * Math.sin(e.rumbo) + nz * Math.cos(e.rumbo)), loco, e.auto, e.sentidoDerrape !== 0 || e.derrapando > 0.35) >= (e.tMaquina > 0 && !loco ? AGUANTE_IA : 1) : loco && vn > DESCONTROL_MATA) && destruirAuto(e, ev, 2, -nx * vn * 0.9, 7, -nz * vn * 0.9)) return p;
      let vt = e.vx * m.tx + e.vz * m.tz; const v0 = Math.abs(vt), cruzado = e.sentidoDerrape !== 0 || e.derrapando > 0.35; // el que venía derrapando ya estaba doblando: apoya la cola y sigue
      const pegado = e.tPared > 0.5 ? 0.9 - e.tPared : 0; /* s desde el toque anterior */ e.apoyado += pegado; if (e.tPared <= 0) e.vPared = Math.abs(vt);
      const mal = e.apoyado > APOYO.aguanta || (e.tManiobra <= 0 && Math.abs(m.curva) > APOYO.curva), apoyo = mal ? pegado : 0;
      const roce = Math.min(Math.abs(vt), (0.5 + Math.abs(vt) * 0.14) * h + (APOYO.fijo + Math.abs(vt) * APOYO.rapido) * apoyo), punta = cruzado ? 0 : dePunta(vt, vn), queda = Math.max(0, Math.abs(vt) - Math.min(Math.abs(vt) * 0.5, robado(vt, vn) * (mal ? APOYO.golpe * (manejoNuevo() ? 1.2 : 1) : 1)) - roce); vt = Math.sign(vt || 1) * (queda * (1 - punta) + Math.min(queda, SOBRA_CHOQUE) * punta); if (pegado > 0 && punta < 0.05) { const piso = Math.min(v0, e.vPared * APOYO.piso); if (Math.abs(vt) < piso) vt = Math.sign(vt || 1) * piso; } // pegado un rato largo no sigue restando sin fin
      // con el volante para afuera la pared lo suelta: sale despedido de a poco, no queda raspando
      const fuera = lim(-e.direccion * lado * Math.sign(vt || 1), 0, 1); e.tPared = 0.9; e.tCalma = 2.2; e.ladoPared = lado * Math.sign(vt || 1); const reb = Math.max(Math.min(3.5, vn * 0.22) * (1 + 0.5 * punta), fuera * Math.min(3.6, 0.9 + Math.abs(vt) * 0.075)); const tan = Math.abs(nx * m.tx + nz * m.tz) > 0.5 ? 0 : vt; e.vx = m.tx * tan - nx * reb; e.vz = m.tz * tan - nz * reb;
      // endereza la trompa contra la pared en vez de dejarla clavada
      const va = Math.sign(vt || 1), meta = Math.atan2(m.tx * va, m.tz * va) + lado * va * Math.min(0.09, vn * 0.008), dif = envAng(meta - e.rumbo), adentro = dif * lado * va > 0; /* la trompa mira al muro. Si ya mira para afuera no se toca: enderezarla era lo que lo dejaba pegado */ if (adentro && Math.abs(dif) < 1.6) { e.rumbo = envAng(e.rumbo + dif * Math.min(0.5, 3.5 * h + vn * 0.02)); e.velRumbo = e.velRumbo * 0.4 + dif * (1.5 + Math.min(6, vn * 0.35)); }
      if (vn > 9 && !cruzado) { e.sentidoDerrape = 0; e.soltura = 0; e.cola = 0; e.deriva = 0; } else if (!e.sentidoDerrape) { e.cola = 0; e.deriva = 0; }
      const cx = e.x + nx * MEDIO, cz = e.z + nz * MEDIO;
      if (vn > 5) { ev.push({ tipo: 'golpe', valor: vn, x: cx, y: e.y + 0.5, z: cz, roce: Math.abs(vt) }); e.vRol += -lado * Math.min(1.2, vn * 0.06); e.tRaspon = 0.08; }
      else if (e.tRaspon <= 0 && Math.abs(vt) > 8) { ev.push({ tipo: 'raspon', valor: Math.abs(vt), x: cx, y: e.y + 0.4, z: cz }); e.tRaspon = 0.06; }
    }
    p = pista.proyectar(e.x, e.z, e.y, e.ruta); if (p.exceso > -MEDIO) { const q = pista.proyectar(e.x, e.z, e.y); if (q.exceso < p.exceso && (q.ruta === p.ruta || (Math.abs(q.m.y - e.y) < 3.5 /* otra ruta por abajo no cuenta */ && !otraParte(pista, p, q)))) p = q; }
  }
  return p;
}

/** altura a la que queda el auto roto según cómo está dado vuelta: rueda sobre el costado y el techo, sin hundirse en la calle */
const apoyoRoto = (e: EstadoFisico) => 0.06 + 0.92 * Math.abs(Math.sin(e.rolido)) + 1.7 * Math.abs(Math.sin(e.cabeceo)) + 1.28 * Math.max(0, -Math.cos(e.rolido) * Math.cos(e.cabeceo));
/** Auto destruido: vuela, rebota y se arrastra hasta que toca reaparecer. */
function restos(e: EstadoFisico, pista: Pista, h: number) {
  e.vy -= G * h; e.x += e.vx * h; e.z += e.vz * h; e.y += e.vy * h; e.rumbo = envAng(e.rumbo + e.velRumbo * h);
  if (e.tVuelco > 0) e.tVuelco -= h; if (e.tTonel > 0 && (e.tTonel -= h) <= 0) { e.giroRol = e.rolLuego; e.velRumbo *= 0.35; } // primero trompea, después se da vuelta
  const p = pista.proyectar(e.x, e.z, e.y, e.ruta);
  if (p.exceso > -MEDIO && p.exceso < 14) { const l = Math.sign(p.lateral) || 1, nx = -p.m.tz * l, nz = p.m.tx * l, vn = e.vx * nx + e.vz * nz; if (vn > 0) { e.vx -= nx * vn * 1.4; e.vz -= nz * vn * 1.4; } }
  const agua = p.m.vacio || e.y < p.m.y - 1.5, piso = agua ? (p.ruta.fondo < -3 ? p.ruta.fondo : p.ruta.pozos.length ? apoyoRoto(e) : -1e3) : p.m.y + (manejoNuevo() ? apoyoRoto(e) : 0.12);
  if (e.y < piso && !(manejoNuevo() && e.vy > 0) /* recién sale volando: el piso no lo ataja (en el v1 casi nunca despegaba por esto) */) {
    e.y = piso; if (e.vy < -2.5) { e.vy *= -0.32; const gira = e.tVuelco > 0; e.giroCab *= gira ? 0.9 : 0.6; e.giroRol *= gira ? 0.94 : 0.7; } else { e.vy = 0; const r = Math.exp(-2.6 * h), q = Math.exp(-9 * h); e.vx *= r; e.vz *= r; e.velRumbo *= r; e.giroCab *= q; e.giroRol *= q; if (manejoNuevo()) { const c = Math.round(e.cabeceo / Math.PI) * Math.PI; e.cabeceo += (c - e.cabeceo) * Math.min(1, 7 * h); } else e.cabeceo *= q; const m = Math.round(e.rolido / Math.PI) * Math.PI; e.rolido += (m - e.rolido) * Math.min(1, 7 * h); }
  }
  if (agua && e.y < -4 && p.ruta.fondo > -3 && !p.ruta.pozos.length) { e.vx *= Math.exp(-4 * h); e.vz *= Math.exp(-4 * h); e.vy = Math.max(e.vy, -2); }
  e.cabeceo += e.giroCab * h; e.rolido += e.giroRol * h; e.destruido -= h; if (e.destruido <= 0) reaparecer(e, pista);
}

export interface AutoEnPista { e: EstadoAuto; def: DefAuto; eventos?: EventoAuto[]; /** auto remoto: empuja pero no lo movemos */ fijo?: boolean }
const LX = LARGO_AUTO / 2, LZ = MEDIO;
/** Último toque de cada par de autos. Dos autos que van arrimados se tocan muchas veces por segundo: eso es UN toque, no una ráfaga de golpes. */
const toques = new WeakMap<EstadoAuto, WeakMap<EstadoAuto, { t: number; fuerza: number }>>(); let reloj = 0;
const TOQUE = { /** m/s: por debajo se empujan sin ruido */ minimo: 2.2, /** s sin tocarse para que cuente como otro */ aire: 0.7, /** cuánto más fuerte tiene que ser para sonar igual */ mas: 1.7 };
function esNuevo(A: EstadoAuto, B: EstadoAuto, fuerza: number) {
  let m = toques.get(A); if (!m) toques.set(A, (m = new WeakMap())); const q = m.get(B); if (!q) { m.set(B, { t: reloj, fuerza }); return fuerza > TOQUE.minimo; }
  const pasaron = reloj - q.t, nuevo = pasaron > TOQUE.aire; q.t = reloj; if (nuevo) q.fuerza = 0; if (fuerza < TOQUE.minimo || fuerza < q.fuerza * TOQUE.mas) return false; q.fuerza = fuerza; return true;
}
/** Choques entre autos (cajas orientadas y masa) y cálculo del rebufo de cada uno. Llamar una vez por cuadro, después de simular a todos. */
export function colisionarAutos(lista: AutoEnPista[], dt: number) {
  reloj += dt;
  for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
    const a = lista[i], b = lista[j], A = a.e, B = b.e;
    if (A.destruido > 0 || B.destruido > 0 || A.invulnerable > 0.2 || B.invulnerable > 0.2 || Math.abs(A.y - B.y) > 1.5) continue;
    const dx = B.x - A.x, dz = B.z - A.z; if (dx * dx + dz * dz > 26) continue;
    // ejes separadores: adelante y costado de cada uno
    const fa = [Math.sin(A.rumbo), Math.cos(A.rumbo)], fb = [Math.sin(B.rumbo), Math.cos(B.rumbo)]; let pen = Infinity, nx = 0, nz = 0, separados = false;
    for (let q = 0; q < 4; q++) {
      const f = q < 2 ? fa : fb, ex = q & 1 ? -f[1] : f[0], ez = q & 1 ? f[0] : f[1], dist = dx * ex + dz * ez;
      const ra = LX * Math.abs(fa[0] * ex + fa[1] * ez) + LZ * Math.abs(-fa[1] * ex + fa[0] * ez), rb = LX * Math.abs(fb[0] * ex + fb[1] * ez) + LZ * Math.abs(-fb[1] * ex + fb[0] * ez), o = ra + rb - Math.abs(dist);
      if (o <= 0) { separados = true; break; } if (o < pen) { pen = o; const s = Math.sign(dist) || 1; nx = ex * s; nz = ez * s; }
    }
    if (separados) continue;
    const pa = a.fijo ? 0 : 1 / a.def.masa, pb = b.fijo ? 0 : 1 / b.def.masa; if (!(pa + pb)) continue; // el que viene empujando pierde poco y el empujado sale despedido: chocar no frena
    const nuevo = manejoNuevo(), pierde = nuevo ? 0.4 : 0.5, sale = nuevo ? 1.35 : 1; /* el embestido se vuelve liviano: sale despedido aunque sea una camioneta */ const ca = A.vx * nx + A.vz * nz > 0, cb = B.vx * nx + B.vz * nz < 0, ia = pa * (ca && !cb ? pierde : cb && !ca ? sale : 1), ib = pb * (cb && !ca ? pierde : ca && !cb ? sale : 1), t = ia + ib;
    const mov = Math.min(pen, 0.6) * 0.8; A.x -= (nx * mov * ia) / t; A.z -= (nz * mov * ia) / t; B.x += (nx * mov * ib) / t; B.z += (nz * mov * ib) / t;
    const vr = (B.vx - A.vx) * nx + (B.vz - A.vz) * nz; if (vr >= 0) continue;
    const suave = lim((-vr - 2) / 6, 0, 1), J = (-vr * (1 + 0.2 * suave)) / t; /* arrimados se acompañan; sólo rebota el golpe de verdad */ A.vx -= nx * J * ia; A.vz -= nz * J * ia; B.vx += nx * J * ib; B.vz += nz * J * ib;
    const fuerza = -vr, px = (A.x + B.x) / 2, pz = (A.z + B.z) / 2, F = completo(A), H = completo(B);
    // toque de cola: hace pivotear, sin llegar al trompo
    const giro = (E: EstadoAuto, sx: number, sz: number, im: number) => { const bx = px - E.x, bz = pz - E.z; E.velRumbo += lim((bz * sx - bx * sz) * J * im * (0.05 + 0.11 * suave), nuevo ? -0.5 : -0.9, nuevo ? 0.5 : 0.9); };
    if (!a.fijo) giro(A, -nx, -nz, ia); if (!b.fijo) giro(B, nx, nz, ib); if (fuerza > 6) { F.soltura = Math.max(F.soltura, 0.6); H.soltura = Math.max(H.soltura, 0.6); }
    if (esNuevo(A, B, fuerza)) { a.eventos?.push({ tipo: 'golpe', valor: fuerza, x: px, y: A.y + 0.5, z: pz }); b.eventos?.push({ tipo: 'golpe', valor: fuerza, x: px, y: B.y + 0.5, z: pz }); }
  }
  for (const a of lista) {
    const E = completo(a.e); let meta = 0; const v = Math.hypot(E.vx, E.vz);
    if (!E.destruido && v > 28) for (const b of lista) {
      if (b === a || b.e.destruido > 0) continue; const dx = b.e.x - E.x, dz = b.e.z - E.z, ux = E.vx / v, uz = E.vz / v, av = dx * ux + dz * uz; if (av < 4 || av > 34) continue;
      const lat = Math.abs(-dx * uz + dz * ux), al = (b.e.vx * ux + b.e.vz * uz) / v; if (lat < 2.4 && al > 0.6 && Math.abs(b.e.y - E.y) < 3) meta = Math.max(meta, (1 - av / 42) * (1 - lat / 3.4) * 1.5);
    }
    meta = Math.min(1, meta); E.rebufo += lim(meta - E.rebufo, -1.6 * dt, 1.3 * dt); E.rebufo = Math.max(0, E.rebufo);
    if (E.rebufo > 0.35) { E.tRebufo += dt; if ((E.eRebufo += dt) >= 0.25) { E.eRebufo = 0; a.eventos?.push({ tipo: 'rebufo', valor: E.tRebufo, x: E.x, y: E.y, z: E.z }); } } else E.tRebufo = 0;
  }
}

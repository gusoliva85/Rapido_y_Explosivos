// Manejo v2 (docs/FISICAS_Y_MANEJO.md): cómo rueda el auto cuando está apoyado. Dos ejes con su goma, peso que se corre, carga del aire y derrape con ayudas.
// La pared, los saltos, los choques y las reglas siguen en fisica.ts. Módulo puro, sin THREE. Signos internos: derecha = positivo (al revés que velRumbo).
import type { DefAuto } from '../nucleo/tipos.ts';
import type { EstadoFisico } from './fisica.ts';

/** Qué manejo se usa. «clasico» es exactamente el de respaldo/manejo-v1. */
export type Manejo = 'nuevo' | 'clasico';
let actual: Manejo = 'nuevo';
export const ponerManejo = (m: Manejo) => { actual = m; };
export const manejoNuevo = () => actual === 'nuevo';

const lim = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const env = (a: number) => { a %= Math.PI * 2; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };

/** Lo que distingue a un auto de otro, además de los números del catálogo. */
export interface Ficha {
  /** liviano: gana por trazada y velocidad · cola: hecho para ir de costado · pesado: empuja, aguanta y se balancea */ clase: 'liviano' | 'cola' | 'pesado';
  /** cuánto agarre suma el aire al ir rápido (y falta yendo despacio) */ carga: number;
  /** m: altura del centro de masas. Más alto, más peso se corre al frenar y al doblar */ alto: number;
  /** m²: cuánto cuesta hacerlo girar (radio de giro al cuadrado) */ giro: number;
  /** 0..1: cuánto se suelta la cola al frenar doblando */ freno: number;
  /** 0..1: cuánta velocidad conserva derrapando con gas */ sostiene: number;
  /** 1 = normal: qué tan rápido responde al contravolante */ contra: number;
  /** 0..1: cuánto agarra de costado cuando ya va deslizando */ lateral: number;
  /** forma del empuje: más alto, sigue empujando arriba; más bajo, todo abajo */ empuje: number;
  /** agarre fuera del asfalto */ tierra: number;
}
const f = (clase: Ficha['clase'], carga: number, alto: number, giro: number, freno: number, sostiene: number, contra: number, lateral: number, empuje: number, tierra: number): Ficha => ({ clase, carga, alto, giro, freno, sostiene, contra, lateral, empuje, tierra });
//                                  carga  alto  giro  freno  sost.  contra lat.  empuje tierra
export const FICHAS: Record<string, Ficha> = {
  gurrumin:    f('liviano',         0.050, 0.34, 1.85, 0.45,  0.45,  1.15,  0.64, 1.37,  0.82),
  don_carlos:  f('liviano',         0.050, 0.36, 2.15, 0.40,  0.45,  1.00,  0.62, 1.32,  0.82),
  remis:       f('cola',            0.040, 0.36, 2.25, 0.65,  0.85,  1.00,  0.58, 1.32,  0.83),
  tachero:     f('cola',            0.055, 0.36, 2.15, 0.60,  0.75,  1.05,  0.60, 1.33,  0.83),
  nordelta:    f('pesado',          0.035, 0.52, 2.55, 0.30,  0.45,  0.85,  0.64, 1.28,  0.93),
  turbina:     f('cola',            0.075, 0.32, 1.95, 0.80,  0.80,  1.20,  0.59, 1.34,  0.81),
  baqueana:    f('pesado',          0.030, 0.58, 2.60, 0.45,  0.55,  0.85,  0.62, 1.27,  0.95),
  patrullero:  f('pesado',          0.070, 0.40, 2.35, 0.50,  0.70,  1.00,  0.62, 1.36,  0.84),
  naranju:     f('cola',            0.085, 0.33, 2.05, 0.85,  0.90,  1.15,  0.58, 1.36,  0.81),
  cupe_tc:     f('cola',            0.070, 0.34, 2.35, 0.70,  0.95,  1.00,  0.57, 1.38,  0.83),
  flecha:      f('liviano',         0.110, 0.31, 1.95, 0.35,  0.55,  1.25,  0.66, 1.38,  0.80),
  pampero:     f('liviano',         0.120, 0.31, 1.95, 0.50,  0.60,  1.25,  0.65, 1.40,  0.80),
  yaguarete:   f('cola',            0.105, 0.32, 2.05, 0.90,  0.90,  1.15,  0.60, 1.42,  0.80),
  obelisco:    f('liviano',         0.130, 0.30, 1.90, 0.40,  0.55,  1.35,  0.67, 1.42,  0.80),
};
const COMUN = f('liviano', 0.06, 0.34, 2.1, 0.5, 0.6, 1, 0.61, 1.35, 0.82);
export const fichaDe = (def: DefAuto): Ficha => FICHAS[def.id] ?? COMUN;

/** Velocidad (m/s) a la que el agarre vale lo que dice el catálogo; por encima el aire aprieta el auto contra el piso, por debajo falta. */
const V_BASE = 38;
export const aire = (P: Ficha, v: number) => 1 + P.carga * (lim((v / V_BASE) ** 2, 0, 3.8) - 1);
/** los frenos rinden algo menos yendo muy rápido */
export const frenoVeloz = (v: number) => 1.03 - 0.0021 * v;

/** m entre el centro y cada eje: igual para todos los autos */
const EJE = 1.36;
/** rad de deslizamiento donde la goma da el máximo; después cae a una meseta alta: rompe pronto y casi no pierde agarre deslizando */
const PICO_D = 0.1, PICO_T = 0.165, MESETA = 0.84;
const goma = (a: number) => { const x = Math.abs(a), y = x < 1 ? x * (1.5 - 0.5 * x * x) : 1 - (1 - MESETA) * lim((x - 1) / 2.5, 0, 1); return a < 0 ? -y : y; };

/** Derrape: qué parte del agarre dobla el auto. La cola que arrastra siempre empuja hacia adentro; las ruedas de adelante suman a favor o restan en contra */
const ADELANTE = 0.5;
/** volante (a favor del derrape) que da la fuerza lateral pedida, en fracción del agarre: para la IA */
export const volanteNuevo = (def: DefAuto, pide: number) => lim((pide - fichaDe(def).lateral - 0.13) / ADELANTE, -1, 1);
/** hasta dónde se abre (rad) con el volante a fondo */
const anguloMaximo = (def: DefAuto, P: Ficha, mano: boolean, frena: number) => (0.36 + 0.2 * def.derrape - (P.clase === 'liviano' ? 0.03 : 0)) * (mano ? 1.18 : 1 + 0.12 * frena * P.freno);

export interface Pedido { /** ya limitados */ gas: number; freno: number; volante: number; mano: boolean; /** 0..1 sin control por una onda */ loco: number; /** 0..1 despegándose de una pared */ sale: number;
  /** aceleración del motor o de los frenos (m/s², + adelante) */ af: number; /** agarre lateral total ya con todo (m/s²) */ A: number; /** frenada máxima */ F: number; /** giro máximo parejo (rad/s) */ giroMax: number; /** pereza por peso */ I: number; tierra: number }
export interface Fuerzas { ax: number; az: number; af: number; aDer: number }
const R: Fuerzas = { ax: 0, az: 0, af: 0, aDer: 0 };

/** Un paso con las cuatro ruedas apoyadas: cambia el giro del auto y devuelve la aceleración en el mundo. */
export function rodar(e: EstadoFisico, q: Pedido, def: DefAuto, h: number, alDerrapar: () => void): Fuerzas {
  const P = fichaDe(def), sen = Math.sin(e.rumbo), cos = Math.cos(e.rumbo), v = Math.hypot(e.vx, e.vz), vf = e.vx * sen + e.vz * cos, vl = -e.vx * cos + e.vz * sen, dir = e.direccion;
  let w = -e.velRumbo, af = q.af; const beta = v > 4 ? env(Math.atan2(e.vx, e.vz) - e.rumbo) : 0; // > 0: la trompa mira a la derecha de la marcha

  // --- el peso se corre: frenando se va a la trompa y la cola queda liviana; acelerando, al revés
  e.accLong += (lim(af, -30, 16) - e.accLong) * Math.min(1, 9 * h);
  const corre = lim((-e.accLong * P.alto) / (2 * EJE * 23), -0.09, 0.24), usado = lim(-af / q.F, 0, 1), dobla = lim((Math.abs(dir) - 0.45) / 0.4, 0, 1);
  // agarre de cada eje. Casi todo el freno va atrás: por eso frenar doblando suelta la cola
  let topeD = q.A * (0.5 + corre) * Math.sqrt(1 - 0.22 * usado * usado), topeT = q.A * (0.5 - corre * (0.45 + 0.55 * P.freno)) * Math.sqrt(1 - (0.2 + 0.3 * P.freno) * usado * usado);
  e.tClava = Math.max(0, e.tClava - h); if (e.tClava > 0) topeD *= 1.1; // saliendo de un derrape a fondo, la trompa muerde

  const rapido = lim((v - 6) / 6, 0, 1); let ax = 0, az = 0, aDer = 0;
  // --- entrar en derrape: freno de mano y volante, o frenar fuerte doblando hasta que la cola pasa
  if (!q.loco && vf > 14 && Math.abs(q.volante) > 0.3 && Math.abs(dir) > 0.12 && dir * q.volante > 0) {
    const s = Math.sign(q.volante), frenando = q.freno > 0.35 && v > 22 && Math.abs(q.volante) > 0.8 && beta * s > 0.15 + 0.05 * (1 - P.freno);
    if ((q.mano || (frenando && !e.sentidoDerrape)) && e.sentidoDerrape !== s) { if (!e.sentidoDerrape) { e.deriva = beta; e.tDerrape = 0; e.tEvento = 0; } e.sentidoDerrape = s; e.tSuelta = 0; }
  }
  if (e.sentidoDerrape) {
    const d = e.sentidoDerrape, favor = lim((q.volante + dir) / 2, -1, 1) * d, ang = lim(beta * d, -0.6, 1.2), gas = Math.min(1, q.gas), frena = q.freno; e.tDerrape += h; e.soltura = 0; e.cola = 0;
    // el volante manda el ángulo; el gas lo sostiene, soltarlo endereza, frenar doblando lo abre más, y el contravolante lo saca activamente
    const meta = d * anguloMaximo(def, P, q.mano, frena) * Math.pow(lim(favor, 0, 1), 0.7) * (q.mano || frena > 0.3 ? 1 : 0.62 + 0.38 * gas) * (1 + 0.1 * q.tierra), abre = (meta - e.deriva) * d > 0;
    const vel = (abre ? (q.mano ? 1.35 : 1 + 0.35 * frena * P.freno) : favor < -0.25 ? 2 * P.contra : 1.05 + 0.35 * (1 - gas)) * (0.85 + 0.3 * def.derrape) / q.I; e.deriva += lim(meta - e.deriva, -vel * h, vel * h);
    // pasados los 15° el aire deja de apretar el auto contra el piso
    const suelta = lim((Math.abs(ang) - 0.26) / 0.45, 0, 1), A = q.A * (1 - (1 - 1 / Math.max(1, aire(P, v))) * suelta), entra = lim(ang / 0.2, 0, 1);
    const cola = A * P.lateral * entra, trompa = A * ADELANTE * favor * (0.55 + 0.45 * entra) * (1 + 1.1 * corre), ux = e.vx / Math.max(1, v), uz = e.vz / Math.max(1, v);
    // perpendicular a la marcha: goma de las cuatro ruedas más el empuje, que apunta para donde mira la trompa
    const empuja = Math.max(0, af), aD = lim(cola + trompa + empuja * Math.sin(Math.max(0, ang)) * 0.8, 0.04 * A, 1.3 * A), wCurso = (d * aD) / Math.max(12, v);
    // el par que busca ese ángulo tiene tope: lo que pesa el auto se siente
    const pide = wCurso + lim((e.deriva - beta) * 6.5, -3, 3), par = lim((pide - w) * (19 / q.I), -34 / P.giro, 34 / P.giro); w += par * h;
    ax = -uz * aD * d; az = ux * aD * d; aDer = aD * d;
    // arrastrar la cola frena; con gas se recupera casi todo según el auto. Levantar el pie sale caro
    const roza = A * 0.3 * Math.max(0, Math.sin(ang)), largo = (af > 0 ? af * (1 - lim(ang / 0.5, 0, 1) * (0.62 - 0.42 * P.sostiene)) : af * 0.82) - roza * (1 - 0.9 * P.sostiene * gas) - (q.mano ? 4.2 : 0);
    ax += ux * largo; az += uz * largo; af = largo;
    if (v < 11 || (e.tDerrape > 0.35 && favor < 0.2 && Math.abs(e.deriva) < 0.05 && Math.abs(beta) < 0.09)) { e.sentidoDerrape = 0; if (q.gas > 0.6) e.tClava = 0.45; }
    if ((e.tEvento += h) >= 0.25 && ang > 0.16) { e.tEvento = 0; alDerrapar(); }
  } else {
    e.soltura = Math.max(q.loco, e.soltura - 2 * h); e.deriva = beta; e.tDerrape = 0;
    // --- rodando: cada eje empuja de costado según cuánto desliza
    const u = Math.max(9, Math.abs(vf)), wMeta = dir * q.giroMax * Math.sign(vf || 1) * (1 + 0.8 * q.sale), alinea = lim((Math.abs(beta) - 0.1) / 0.4, 0, 1);
    const frente = Math.atan2(vl + EJE * w, u), atras = Math.atan2(vl - EJE * w, u);
    // las ruedas buscan el giro pedido; si el auto se cruza, solas apuntan para donde va
    const rueda = (wMeta * 2 * EJE) / u + (wMeta - w) * 0.17 + alinea * frente * 0.9 * (1 - 0.6 * q.loco), FD = topeD * goma((rueda - frente) / PICO_D), FT = topeT * goma(-atras / (PICO_T * (0.92 + 0.35 * def.derrape)));
    // ayuda que lo mantiene derecho: menos si frena doblando (deja pasar la cola) y casi nada si lo agarró una onda
    const firme = (1 - 0.72 * P.freno * usado * dobla) * (1 - 0.93 * q.loco) * (1 - 0.3 * Math.min(1, e.soltura)), cruza = Math.max(0, Math.abs(beta) - 0.125 - 0.05 * def.derrape) * Math.sign(beta);
    let par = (EJE * (FD - FT)) / P.giro + firme * ((wMeta - w) * (6 / q.I) * (1 + 1.2 * q.sale) - cruza * 26 - beta * 11 * (1 - lim(Math.abs(dir) * 2.5, 0, 1)));
    if (q.loco) { const salva = dir * beta < -0.02; par -= salva ? beta * 7 * Math.abs(dir) + w * 1.4 : Math.sign(beta) * Math.max(0, Math.abs(beta) - 0.8) * 16; if (salva) e.tDescontrol = Math.max(0, e.tDescontrol - 1.5 * Math.abs(dir) * h); }
    w += lim(par, -30, 30) * h * rapido;
    if (rapido < 1) w += (wMeta - w) * Math.min(1, 12 * h) * (1 - rapido); // despacio gira como un carrito: sin deslizar
    const lento = lim(-vl * 9.5, -1.3 * q.A, 1.3 * q.A); aDer = (FD + FT + q.sale * 0.35 * q.A * Math.sign(dir)) * rapido + lento * (1 - rapido);
    ax = -cos * aDer + sen * af; az = sen * aDer + cos * af;
    // doblar cuesta velocidad, pero se devuelve buena parte: levantar el pie en la curva no puede ser gratis ni una trampa
    if (Math.abs(vl) < 16 && vf > 5) { const dev = Math.abs((aDer * vl) / Math.max(5, v)) * (0.86 - 0.16 * q.loco); ax += sen * dev; az += cos * dev; }
    if (q.mano && vf > 1) { ax -= sen * 5; az -= cos * 5; }
  }
  e.velRumbo = -w; R.ax = ax; R.az = az; R.af = af; R.aDer = aDer; return R;
}

/** Cuándo se destruye chocando: por el golpe que recibe, mucho antes de punta que de costado. Contra la pared y contra restos quietos. */
export const MUERTE = { /** m/s que pierde de golpe */ frente: 20, lado: 45, /** sin control por una trampa */ frenteLoco: 9, ladoLoco: 24 };
/** `cara`: 0 pega de costado .. 1 de punta. Devuelve 1 o más si no la cuenta */
export function gravedad(golpe: number, cara: number, loco: boolean, def?: DefAuto, derrapando = false) {
  if (derrapando && !loco) golpe *= 0.7; // el que venía derrapando apoya la cola: no lo castiga igual
  const a = (golpe * cara) / (loco ? MUERTE.frenteLoco : MUERTE.frente), b = (golpe * Math.sqrt(Math.max(0, 1 - cara * cara))) / (loco ? MUERTE.ladoLoco : MUERTE.lado); return Math.hypot(a, b) / (def ? 0.94 + 0.2 * def.resistencia : 1);
}

/** Cómo sale volando el auto roto. Cada una fija el envión y lo que gira en cada eje (vueltas por segundo), y cuánto lo mantiene. */
interface Vuelco { sube: number; /** parte de la velocidad que conserva */ sigue: number; tonel: number; voltereta: number; trompo: number; /** s que sostiene el giro */ dura: number; /** s hasta que el trompo se vuelve tonel */ luego?: number }
const EXPLOTA: Vuelco[] = [
  { sube: 11, sigue: 0.75, tonel: 1.05, voltereta: 0.15, trompo: 0.1, dura: 1.1 }, { sube: 6, sigue: 0.8, tonel: 0.12, voltereta: 0, trompo: 1.2, dura: 0.7 },
  { sube: 9, sigue: 0.75, tonel: 1.15, voltereta: 0, trompo: 1, dura: 1, luego: 0.35 }, { sube: 13, sigue: 0.6, tonel: 0.08, voltereta: 0.75, trompo: 0, dura: 1.25 } ];
const CHOCA: Vuelco[] = [
  { sube: 8.5, sigue: 0.7, tonel: 1.15, voltereta: 0.25, trompo: 0.1, dura: 0.9 }, { sube: 4.5, sigue: 0.7, tonel: 0.1, voltereta: 0, trompo: 1.1, dura: 0.6 }, { sube: 6.5, sigue: 0.7, tonel: 1.25, voltereta: 0, trompo: 1, dura: 0.9, luego: 0.3 } ];
const DE_PUNTA: Vuelco = { sube: 5, sigue: 0.5, tonel: 0.08, voltereta: 0.22, trompo: 0.75, dura: 0.35 };
/** `u` 0..1 sale de la posición: igual en todas las máquinas. Empujón (ix, iz) en m/s */
export function volcar(e: EstadoFisico, motivo: number, u: number, ix: number, iz: number, subePedido: number) {
  const sen = Math.sin(e.rumbo), cos = Math.cos(e.rumbo), porFrente = Math.abs(ix * sen + iz * cos) > Math.abs(-ix * cos + iz * sen) * 1.3, lista = motivo === 2 ? CHOCA : EXPLOTA, V = motivo === 2 && porFrente ? DE_PUNTA : lista[Math.min(lista.length - 1, Math.floor(u * lista.length))];
  const der = -ix * cos + iz * sen, ade = ix * sen + iz * cos, T = Math.PI * 2, s = Math.sign(der) || (u > 0.5 ? 1 : -1), a = Math.sign(ade) || 1;
  e.vx = e.vx * V.sigue + ix; e.vz = e.vz * V.sigue + iz; e.vy = Math.max(e.vy, 0) + V.sube * 0.75 + subePedido * 0.4;
  e.giroRol = V.luego ? 0 : s * V.tonel * T; e.giroCab = a * V.voltereta * T; e.velRumbo = lim(e.velRumbo * 0.3 - s * V.trompo * T, -8, 8); e.tVuelco = V.dura; e.tTonel = V.luego ?? 0; e.rolLuego = V.luego ? s * V.tonel * T : 0;
}

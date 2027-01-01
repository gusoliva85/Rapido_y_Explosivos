// Lectura del recorrido: qué tema tiene cada tramo, de qué está hecho el piso y cómo ondula el terreno de la Reserva.
import type { Pista, Ruta } from '../nucleo/pista';
import { dentro, distPol, lim } from './geo';
import { madero, nueve, Z, type Tema } from './zona';
import { barranca } from './nueve/barranca';
import { PASARELA, PUENTECITO } from './reserva_paseo';

export type { Tema };
/** ancho del borde de la torre que cae y de la cámara que la filma: ahí no se levanta nada */
export const vistaTorre = (x: number, z: number) => madero() && x > -383 && x < -273 && z > -105 && z < 67;
/** plazoleta entre la curva de Sarmiento y el Palacio Libertad: libre para que se vean el frente y la cúpula */
export const vistaPalacio = (x: number, z: number) => madero() && ((x > -664 && x < -472 && z > -712 && z < -528) || (x > -640 && x < -482 && z >= -528 && z < -425));
/** Torre YPF (Macacha Güemes 515): prisma de acero con la proa a 90° y, detrás, el cuerpo curvo de vidrio que mira al río. Se la giró un cuarto de vuelta para que la proa y el jardín miren a quien llega por la avenida. */
const FH = 4.05, PROA = -21, ESQ: [number, number] = [19.6, -1.2], MOD_CARA = 8, MOD_JARDIN = 3;
export const TORRE = { x: 40, z: -447, /** pisos 26 a 31 */ jardin: [27 * FH, 33 * FH] as [number, number], piso: FH,
  /** techo del acero: baja hacia la proa, por eso se ve la tapa desde lejos */ techo: (z: number) => 149.8 + (z + 447 - PROA) * 0.42, /** techo del cristal: más bajo y con la pendiente al revés */ techoV: (z: number) => 150.5 + (z + 447 + 2.6) * 0.22,
  /** centro y normal del cartel, sobre la cara noreste */ cartel: (): [number, number, number, number] => { const a = cara(4), b = cara(6), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [TORRE.x + cara(5)[0], TORRE.z + cara(5)[1], -(a[1] - b[1]) / l, -(b[0] - a[0]) / l]; } };
/** punto k (0 = arista, 8 = esquina) de la cara noreste, apenas abombada */
function cara(k: number): [number, number] { const t = k / MOD_CARA, b = 4 * 1.7 * t * (1 - t); return [ESQ[0] * t + b * 0.71, PROA + (ESQ[1] - PROA) * t - b * 0.71]; }
export function plantaTorre() {
  const W = (v: [number, number][]) => v.map(([a, b]): [number, number] => [TORRE.x + a, TORRE.z + b]), der = Array.from({ length: MOD_CARA + 1 }, (_, k) => cara(k)), izq = der.map(([x, z]): [number, number] => [-x, z]).reverse(), fuera = [...izq.slice(MOD_CARA - MOD_JARDIN), ...der.slice(1, MOD_JARDIN + 1)], e = der[MOD_JARDIN], fondo: [number, number][] = [[-e[0] * 0.98, e[1] + 4.6], [e[0] * 0.98, e[1] + 4.6]], atras: [number, number][] = [[ESQ[0], 3], [-ESQ[0], 3]];
  const rio: [number, number][] = Array.from({ length: 15 }, (_, k) => { const a = (k / 14) * Math.PI; return [22.4 * Math.cos(a), 0.5 + 21 * Math.sin(a)]; });
  return { aceroBajo: W([...izq, ...der.slice(1), ...atras]).flat(), aceroMedio: W([...izq.slice(0, MOD_CARA - MOD_JARDIN + 1), ...fondo, ...der.slice(MOD_JARDIN), ...atras]).flat(), vidrio: W([[22.4, -2.6], ...rio, [-22.4, -2.6]]).flat(), jardin: { fuera: W(fuera), fondo: W(fondo) } };
}
/** Vecinos que la tapaban justo desde donde se la ve de frente: altura máxima, o 0 si no molestan */
export const tapaTorre = (e: { p: number[]; h: number }) => { if (!madero()) return 0; if (e.p[0] > 700 && e.p[0] < 775 && e.p[1] > 690 && e.p[1] < 770) return 4.2; /* casillas del Acceso Brasil: en el mapa vienen sin altura */ const c = (x: number, z: number) => e.p.some((_, i) => i % 2 === 0 && Math.hypot(e.p[i] - x, e.p[i + 1] - z) < 1.5); return c(37.7, -469.9) ? 16 : c(28.5, 72.4) ? 20 : c(42.3, -1.3) ? 24 : c(44.8, 24) || c(21.9, 0.7) ? 34 : 0; };
/** altura máxima que puede tener algo en (x,z), con medio ancho g, para no tapar la marca de la torre a quien llega por la avenida o vuelve por la Costanera */
export function altoLibre(pista: Pista, x: number, z: number, g: number) {
  let h = 999; if (madero()) for (const [a, b] of [[330, 760], [2870, 3440]]) for (let s = a; s < b; s += 12) { const m = pista.muestra(s), dx = TORRE.x - m.x, dz = TORRE.z - m.z, D = Math.hypot(dx, dz), av = ((x - m.x) * dx + (z - m.z) * dz) / D; if (av < 34 || av > D - 20 || Math.abs((x - m.x) * dz - (z - m.z) * dx) / D > g + (17 * av) / D) continue; h = Math.min(h, 2.4 + (124 * (av - g)) / D); } return h;
}
/** últimos 300 m antes de la curva de la Torre YPF: sin pórticos ni pasacalles, para verla entera */
export const vistaYPF = (x: number, z: number) => madero() && x > 40 && x < 120 && z > -960 && z < -640;
/** tramos rectos con la torre de frente: la pantalla LED, alta y opaca, quedaba justo sobre la marca */
export const frenteYPF = (x: number, z: number) => madero() && ((x > -45 && x < 60 && z > -1262 && z < -950) || (x > -22 && x < 22 && z > 0 && z < 235) || /* recta hacia el Palacio Libertad */ (x > -510 && x < -430 && z > -570 && z < -330));
/** la llegada al Luna Park por Bouchard: ni pantalla ni pórtico verde delante de la esquina */
export const frenteLuna = (x: number, z: number) => madero() && x > -690 && x < -560 && z > -900 && z < -690;
export const vistaCarguero = (x: number, z: number) => madero() && x > -240 && x < -60 && z > 610 && z < 960;

export interface Recorrido { temas: { s: number; t: Tema }[]; tierra: [number, number]; madera: [number, number][]; losa: [number, number]; baldosa: [number, number][]; suelos: [number, number, 4 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16, string][] }
let actual: Recorrido | null = null, dueña: Pista | null = null;
export function leer(pista: Pista): Recorrido {
  if (actual && dueña === pista) return actual; const S = (x: number, z: number) => pista.sDe(x, z);
  const pm = madero(), NO: [number, number] = [-1, -1]; dueña = pista; return (actual = { suelos: Z.suelos.map(([a, b, t, q]) => [S(...a), S(...b), t, q]), baldosa: Z.baldosa.map(([a, b]) => [S(...a), S(...b)]), temas: Z.inicios.map(([x, z, t]) => ({ s: S(x, z), t })).sort((a, b) => a.s - b.s), tierra: pm ? [S(...PASARELA[1]), S(...PUENTECITO[0])] : NO, madera: pm ? [[S(...PASARELA[0]), S(...PASARELA[1])], [S(...PUENTECITO[0]), S(...PUENTECITO[1])]] : [], losa: pm ? [S(-100, -156), S(-332, -134)] : NO });
}
export function temaEn(s: number): Tema { const T = actual!.temas; for (let i = T.length - 1; i >= 0; i--) if (s >= T[i].s) return T[i].t; return T[T.length - 1].t; }
/** borde propio del lugar en la principal, o nada */
let mir: { p: Pista; L: [number, number][] } | null = null;
/** ¿va abierto hacia el agua? (solo del lado derecho) */
export function miradorEn(pista: Pista, s: number) { if (mir?.p !== pista) mir = { p: pista, L: (Z.miradores ?? []).map(([a, b]) => [pista.sDe(...a), pista.sDe(...b)]) }; return mir.L.some(([a, b]) => s > a && s < b); }
/** la pista cruza una avenida real: es asfalto, pero sin cordón ni vereda a los costados */
export function cruceEn(s: number) { return madero() && actual!.suelos.some(([a, b, t]) => !(t as number) && s >= a && s < b); }
export function bordeEn(s: number) { for (const [a, b, , q] of actual!.suelos) if (s >= a && s < b) return q; return ''; }
/** 0 asfalto, 4 tierra, 5 madera, 6 losa clara, 8 baldosa de peatonal, 9 polvo de ladrillo, 10 andén con rieles, 11 mármol */
export function piso(pista: Pista, r: Ruta, i: number): 0 | 4 | 5 | 6 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 {
  if (r.id === 'subte') return 0; if (r.id === 'vereda') return 8; const R = leer(pista), s = (i % r.n) * (r.largo / (r.cerrada ? r.n : r.n - 1)); if (r.id === 'avion' || r.id === 'avion_lado') return 15; /* toda adentro del aeropuerto: el piso ya está */ if (r.id === 'almacen' || (r.id === 'rueda' && s < 190)) return 15; /* Tigre: la feria y la kermese */ if (r !== pista.principal) return 0;
  for (const [a, b, t] of R.suelos) if (s >= a && s < b) return t;
  const en = (a: [number, number]) => s >= a[0] && s < a[1]; return R.madera.some(en) ? 5 : en(R.tierra) ? 4 : en(R.losa) ? 6 : R.baldosa.some(en) ? 8 : 0;
}

/** Relieve de la Reserva: acompaña la altura de la pista y se arruga en médanos lejos de ella */
export class Relieve {
  static X0 = 430; static Z0 = -240; static P = 8; W = 84; H = 142; h: Float32Array;
  constructor(pista: Pista, aguas: { p: number[]; v?: number }[]) {
    const n = this.W * this.H, A = aguas.filter((a) => a.v); this.h = new Float32Array(n).fill(-3); const X: number[] = [], Z: number[] = [], Y: number[] = [], B: number[] = [], /** lo que no es tierra: puentes y paseo. Ahí la loma se aplasta, o tapa la calzada */ O: number[] = [];
    for (const r of pista.rutas) for (let i = 0; i < r.n; i += 2) { if (piso(pista, r, i) === 4) { X.push(r.x[i]); Z.push(r.z[i]); Y.push(r.y[i]); B.push(r.ancho[i] / 2); } else if (r === pista.principal && r.x[i] > 400 && r.z[i] < 900) O.push(r.x[i], r.z[i], r.ancho[i] / 2); }
    for (let j = 0; j < this.H; j++) for (let i = 0; i < this.W; i++) {
      const x = Relieve.X0 + i * Relieve.P, z = Relieve.Z0 + j * Relieve.P; let m = 1e9, y = 0; for (let k = 0; k < X.length; k++) { const d = Math.hypot(X[k] - x, Z[k] - z) - B[k]; if (d < m) { m = d; y = Y[k]; } }
      if (m > 96) { this.h[j * this.W + i] = -0.4; continue; } let orilla = 1e9, moja = false; for (const a of A) { orilla = Math.min(orilla, distPol(a.p, x, z)); if (dentro(a.p, x, z)) moja = true; }
      if (moja) { this.h[j * this.W + i] = m < 5 ? Math.min(-0.3, y - 1.5) : -3; continue; }
      const s = (a: number, b: number, v: number) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); }, duna = (0.5 + 0.5 * Math.sin(x * 0.043 + Math.sin(z * 0.031) * 1.7)) * (0.5 + 0.5 * Math.cos(z * 0.052 + x * 0.013)) * 2.9 + 0.25;
      let otro = 1e9; for (let k = 0; k < O.length; k += 3) otro = Math.min(otro, Math.hypot(O[k] - x, O[k + 1] - z) - O[k + 2]); const llano = s(-6, 12, otro - m); if (llano < 0.02) { this.h[j * this.W + i] = -0.4; continue; }
      this.h[j * this.W + i] = -0.4 * (1 - llano) + llano * ((y - 0.16) * (1 - s(4, 40, m)) + duna * s(7, 26, m) * (1 - s(58, 92, m)) * s(4, 26, orilla) - 0.4 * s(70, 92, m));
    }
  }
  en(x: number, z: number) { if (!madero()) return nueve() ? barranca(x, z) : 0; const u = (x - Relieve.X0) / Relieve.P, v = (z - Relieve.Z0) / Relieve.P, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= this.W - 1 || j >= this.H - 1) return 0; const a = u - i, b = v - j, k = j * this.W + i, H = this.h; return Math.max(-0.03, (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + this.W] * (1 - a) + H[k + this.W + 1] * a) * b); }
}

// Puertas de vidrio que cubren un vano y saltan cuando las cruza cualquier auto: las hojas salen girando con su marco de bronce, el vidrio estalla en cubitos y todo queda tirado el resto de la carrera.
// También de madera (tablones que se parten, con astillas: el fondo del escenario del Colón) y de ladrillo (lo que quedó de una pared, con cascotes: la salida de la Casa Rosada).
// Y de alambre (paños de tejido olímpico con su bastidor de caño: el alambrado de la playa de Retiro). Se dobla y vuela entero: no larga pedacitos.
// General: cada mapa dice dónde van en datos/puertas.ts. No frenan, no chocan y no agregan luces. Todo está armado de antemano: al romper sólo cambian números.
// Un dibujo por medida de hoja (marco y vidrio juntos) y uno para todos los cubitos, que se mueven en la placa de video.
import * as THREE from 'three';
import type { Pista } from '../nucleo/pista';
import type { EstadoAuto } from '../nucleo/tipos';
import type { DefPuerta } from '../datos/puertas';
import { reboque } from '../mundo/ruina';
import { TEJIDO } from '../mundo/alambrado';

/** lo que necesita del motor de efectos: sirve `Fx` tal cual */
export interface FxPuerta { rafaga(x: number, y: number, z: number, n: number, vel: number, vida: number, r?: number, g?: number, b?: number, tam?: number, arriba?: number): void; sonar(n: string, x: number, y: number, z: number, f?: number): void; sacudir(x: number, y: number, z: number, fuerza: number): void }
export interface AutoPuerta { e: EstadoAuto; jugador: boolean; vivo: boolean }
export interface GolpePuerta { fuerte: boolean; /** por cuánto se multiplica la velocidad del jugador */ factor: number }

/** puesta: entera · vuela: arrancada (y después tirada) · floja: le estalló el vidrio al lado y quedó entreabierta */
type Modo = 'puesta' | 'vuela' | 'floja';
interface Vano { def: DefPuerta; /** la pista vista desde la ruta donde está */ via: Pista; /** 0 vidrio · 1 madera · 2 ladrillo · 3 alambre */ tipo: number; x: number; y: number; z: number; tx: number; tz: number; /** metros de la vuelta donde está el plano */ s: number; ru: number; piezas: Pieza[]; W: number; cerca: boolean; /** lugares ya ocupados en el piso, por sentido y lado */ usados: number[] }
interface Pieza { v: Vano; n: number; malla: number; i: number; /** centro a la derecha del que pasa, altura del centro, ancho y alto */ c: number; h: number; w: number; a: number; /** de qué lado tiene la bisagra; 0 = paño fijo */ bis: number; modo: Modo; t: number; dir: number; D: number; L: number; dur: number; H: number; sube: number; vueltas: number; yaw: number; y1: number; fin: boolean }
const TROMPA = 2.25, MEDIO = 0.98, FUERTE = 12, CUBOS = 58, suave = (v: number) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }, az = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** marco de bronce, travesaño, zócalo y manijones; el vidrio va primero para que el bronce quede siempre encima. aC = color y cuánto es vidrio; aP = lugar dentro del paño (0..1) */
function hoja(w: number, h: number, fija: boolean) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], pl: number[] = [], idx: number[] = [], BR = [0.6, 0.4, 0.15], OS = [0.2, 0.125, 0.06];
  const cara = (P: number[][], n: number[], k: number[], g: number) => { const b = pos.length / 3; for (const p of P) { pos.push(...p); nor.push(...n); col.push(...k, g); pl.push(p[0] / w + 0.5, p[1] / h + 0.5); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const caja = (x0: number, x1: number, y0: number, y1: number, e: number, k: number[], z = 0) => { const a = z - e, b = z + e; cara([[x0, y0, b], [x1, y0, b], [x1, y1, b], [x0, y1, b]], [0, 0, 1], k, 0); cara([[x1, y0, a], [x0, y0, a], [x0, y1, a], [x1, y1, a]], [0, 0, -1], k, 0); cara([[x1, y0, b], [x1, y0, a], [x1, y1, a], [x1, y1, b]], [1, 0, 0], k, 0); cara([[x0, y0, a], [x0, y0, b], [x0, y1, b], [x0, y1, a]], [-1, 0, 0], k, 0); cara([[x0, y1, b], [x1, y1, b], [x1, y1, a], [x0, y1, a]], [0, 1, 0], k, 0); cara([[x0, y0, a], [x1, y0, a], [x1, y0, b], [x0, y0, b]], [0, -1, 0], k, 0); };
  const X = w / 2 - 0.012, Y = h / 2, m = 0.075; cara([[-X + m, -Y, 0], [X - m, -Y, 0], [X - m, Y, 0], [-X + m, Y, 0]], [0, 0, 1], [0.55, 0.72, 0.72], 1);
  for (const s of [-1, 1]) caja(s > 0 ? X - m : -X, s > 0 ? X : -X + m, -Y, Y, 0.035, OS); caja(-X, X, Y - 0.1, Y, 0.035, OS); caja(-X, X, -Y, -Y + (fija ? 0.09 : 0.26), 0.036, fija ? OS : BR);
  if (fija) caja(-0.035, 0.035, -Y, Y, 0.03, OS); else { caja(-X, X, -Y + 1.5, -Y + 1.56, 0.03, OS); for (const z of [-0.11, 0.11]) { caja(X - 0.23, X - 0.17, -Y + 0.55, Y - 0.5, 0.028, BR, z); for (const y of [-Y + 0.7, Y - 0.7]) caja(X - 0.22, X - 0.18, y - 0.03, y + 0.03, 0.05, BR, z * 0.55); } }
  const g = new THREE.BufferGeometry(), F = (n: string, a: number[], k: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); F('position', pos, 3); F('normal', nor, 3); F('aC', col, 4); F('aP', pl, 2); g.setIndex(idx); return g;
}

/** paño de tablones clavados sobre dos travesaños, con la cara de adelante pintada de escenografía gastada */
function tablones(w: number, h: number) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], pl: number[] = [], idx: number[] = []; const cara = (P: number[][], n: number[], k: number[]) => { const b = pos.length / 3; for (const p of P) { pos.push(...p); nor.push(...n); col.push(...k, 0); pl.push(p[0] / w + 0.5, p[1] / h + 0.5); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const caja = (x0: number, x1: number, y0: number, y1: number, a: number, b: number, k: number[]) => { cara([[x0, y0, b], [x1, y0, b], [x1, y1, b], [x0, y1, b]], [0, 0, 1], k); cara([[x1, y0, a], [x0, y0, a], [x0, y1, a], [x1, y1, a]], [0, 0, -1], k); cara([[x1, y0, b], [x1, y0, a], [x1, y1, a], [x1, y1, b]], [1, 0, 0], k); cara([[x0, y0, a], [x0, y0, b], [x0, y1, b], [x0, y1, a]], [-1, 0, 0], k); cara([[x0, y1, b], [x1, y1, b], [x1, y1, a], [x0, y1, a]], [0, 1, 0], k); cara([[x0, y0, a], [x1, y0, a], [x1, y0, b], [x0, y0, b]], [0, -1, 0], k); };
  const n = Math.round(w / 0.3), X = w / 2, Y = h / 2; for (let i = 0; i < n; i++) { const t = 0.72 + 0.5 * az(i + n), d = (az(i * 3 + 1) - 0.5) * 0.03, a = -X + (i * w) / n, b = a + w / n - 0.012; caja(a, b, -Y, Y, -0.03 + d, 0.03 + d, [0.46 * t, 0.27 * t, 0.13 * t]); } for (const y of [-Y * 0.62, Y * 0.62]) for (const s of [-1, 1]) caja(-X + 0.05, X - 0.05, y - 0.09, y + 0.09, s > 0 ? 0.045 : -0.1, s > 0 ? 0.1 : -0.045, [0.3, 0.17, 0.08]);
  const g = new THREE.BufferGeometry(), F = (m: string, a: number[], k: number) => g.setAttribute(m, new THREE.Float32BufferAttribute(a, k)); F('position', pos, 3); F('normal', nor, 3); F('aC', col, 4); F('aP', pl, 2); g.setIndex(idx); return g;
}

/** valla de tablas cruzadas a rayas rojas y blancas, torcida y remendada, con su baliza ámbar arriba. En aC.a, 0.42 quiere decir «titila» */
function barricada(w: number, h: number, va: number) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], pl: number[] = [], idx: number[] = [], X = w / 2, Y = h / 2 - 0.16; const cara = (P: number[][], n: number[], k: number[], g: number) => { const b = pos.length / 3; for (const p of P) { pos.push(...p); nor.push(...n); col.push(...k, g); pl.push(p[0] / w + 0.5, p[1] / h + 0.5); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  /** tabla de punta a punta entre dos alturas, con el canto y las rayas en diagonal */
  const tabla = (x0: number, y0: number, x1: number, y1: number, a: number, z: number, raya: boolean, t: number) => { const n = raya ? 7 : 1, e = 0.035, M = [0.42 * t, 0.26 * t, 0.13 * t], en = (u: number, v: number) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + v * a]; for (let i = 0; i < n; i++) { const q = raya ? 0.06 : 0, u0 = i / n, u1 = (i + 1) / n, A = en(Math.max(0, u0 - q), -0.5), B = en(Math.min(1, u1 - (i === n - 1 ? 0 : q)), -0.5), C = en(Math.min(1, u1 + q), 0.5), D = en(i ? u0 + q : 0, 0.5), k = raya ? (i % 2 ? [0.82 * t, 0.8 * t, 0.74 * t] : [0.72 * t, 0.045, 0.025]) : M; for (const s of [1, -1]) { const P = (s > 0 ? [A, B, C, D] : [B, A, D, C]).map(([x, y]) => [x, y, z + s * e]); cara(P, [0, 0, s], k, 0); } } const A = en(0, 0.5), B = en(1, 0.5), C = en(0, -0.5), D = en(1, -0.5); cara([[A[0], A[1], z + e], [B[0], B[1], z + e], [B[0], B[1], z - e], [A[0], A[1], z - e]], [0, 1, 0], M, 0); cara([[C[0], C[1], z - e], [D[0], D[1], z - e], [D[0], D[1], z + e], [C[0], C[1], z + e]], [0, -1, 0], M, 0); };
  const caja = (x: number, y: number, z: number, a: number, b: number, c: number, k: number[], g = 0) => { const p = (i: number, j: number, l: number) => [x + (i * a) / 2, y + j * b, z + (l * c) / 2]; cara([p(-1, 0, 1), p(1, 0, 1), p(1, 1, 1), p(-1, 1, 1)], [0, 0, 1], k, g); cara([p(1, 0, -1), p(-1, 0, -1), p(-1, 1, -1), p(1, 1, -1)], [0, 0, -1], k, g); cara([p(1, 0, 1), p(1, 0, -1), p(1, 1, -1), p(1, 1, 1)], [1, 0, 0], k, g); cara([p(-1, 0, -1), p(-1, 0, 1), p(-1, 1, 1), p(-1, 1, -1)], [-1, 0, 0], k, g); cara([p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)], [0, 1, 0], k, g); };
  const g = va === 1 ? 1 : -1; for (const s of [-1, 1]) caja(s * (X - 0.14), -Y - 0.16, 0, 0.13, h - 0.2, 0.13, [0.24, 0.15, 0.08]); tabla(-X, -Y + 0.32 + g * 0.05, X, -Y + 0.32 - g * 0.06, 0.24, 0.1, true, 0.95); tabla(-X, -Y + 0.8, X, -Y + 0.8 + g * 0.08, 0.26, 0.1, true, 1.05); tabla(-X, -Y + 1.34 + g * 0.07, X, -Y + 1.34 - g * 0.03, 0.26, 0.1, true, 1); tabla(-X + 0.08, g > 0 ? -Y : Y - 0.2, X - 0.08, g > 0 ? Y - 0.2 : -Y, 0.2, -0.1, false, 1.1);
  const lx = g * (X - 0.14); caja(lx, Y - 0.2, 0, 0.26, 0.09, 0.2, [0.06, 0.06, 0.06]); caja(lx, Y - 0.11, 0, 0.24, 0.26, 0.16, [1, 0.5, 0.04], 0.42);
  const G = new THREE.BufferGeometry(), F = (m: string, a: number[], k: number) => G.setAttribute(m, new THREE.Float32BufferAttribute(a, k)); F('position', pos, 3); F('normal', nor, 3); F('aC', col, 4); F('aP', pl, 2); G.setIndex(idx); return G;
}

/** pedazo de pared: hiladas trabadas con los bordes mordidos y, del lado de adentro, restos de revoque y zócalo */
function ladrillos(w: number, h: number, bajo: boolean, va: number) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], pl: number[] = [], idx: number[] = []; const cara = (P: number[][], n: number[], k: number[]) => { const b = pos.length / 3; for (const p of P) { pos.push(...p); nor.push(...n); col.push(...k, 0); pl.push(p[0] / w + 0.5, p[1] / h + 0.5); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const caja = (x0: number, x1: number, y0: number, y1: number, a: number, b: number, k: number[]) => { cara([[x0, y0, b], [x1, y0, b], [x1, y1, b], [x0, y1, b]], [0, 0, 1], k); cara([[x1, y0, a], [x0, y0, a], [x0, y1, a], [x1, y1, a]], [0, 0, -1], k); cara([[x1, y0, b], [x1, y0, a], [x1, y1, a], [x1, y1, b]], [1, 0, 0], k); cara([[x0, y0, a], [x0, y0, b], [x0, y1, b], [x0, y1, a]], [-1, 0, 0], k); cara([[x0, y1, b], [x1, y1, b], [x1, y1, a], [x0, y1, a]], [0, 1, 0], k); cara([[x0, y0, a], [x1, y0, a], [x1, y0, b], [x0, y0, b]], [0, -1, 0], k); };
  const X = w / 2, Y = h / 2, F = 5, N = 4, al = h / F, an = w / N; caja(-X + 0.2, X - 0.2, -Y, Y - 0.12, -0.1, 0.1, [0.3, 0.27, 0.23]); // mezcla
  for (let f = 0; f < F; f++) for (let i = 0; i <= N; i++) { const q = f * 7 + i + va * 41, a = -X + (i - (f % 2) * 0.5) * an, x0 = Math.max(-X - 0.1, a + 0.02), x1 = Math.min(X + 0.1, a + an - 0.02), y0 = -Y + f * al; if (x1 - x0 < 0.12 || (f === F - 1 && az(q + 3) < 0.45) || ((!i || i >= N - 1) && az(q) < 0.28)) continue; const t = 0.7 + 0.55 * az(q + 9), d = (az(q + 5) - 0.5) * 0.05; caja(x0, x1, y0 + 0.02, y0 + al - 0.02, -0.17 + d, 0.17 + d, [0.42 * t, 0.17 * t, 0.11 * t]); }
  // de los dos lados, el reboque que quedó agarrado: grueso gris y la capa pintada, marfil adentro y rosa afuera
  for (const s of [-1, 1]) reboque(w, h, bajo ? 0.56 : 0.34, s * 3 + 11 + va * 17, 0.52 + va * 0.07, (P, capa, canto) => { const c = capa ? (s > 0 ? [0.62, 0.3, 0.225] : [0.72, 0.57, 0.35]) : [0.36, 0.33, 0.29], t = (canto ? 0.72 : 1) * (0.9 + 0.2 * az(P[0][0] * 7 + P[0][1] * 3)); const Q = P.map(([x, y, q]) => [s * (x - X), y - Y, s * (0.175 + q)]); cara(Q, canto ? [0, s > 0 ? 0.5 : 0.5, 0.5 * s] : [0, 0, s], [c[0] * t, c[1] * t, c[2] * t]); });
  const g = new THREE.BufferGeometry(), G = (m: string, a: number[], k: number) => g.setAttribute(m, new THREE.Float32BufferAttribute(a, k)); G('position', pos, 3); G('normal', nor, 3); G('aC', col, 4); G('aP', pl, 2); g.setIndex(idx); return g;
}

/** paño de alambrado: bastidor de caño, un travesaño y el tejido. En aC.a, 0.25 quiere decir «tejido» y aP va en metros */
function alambre(w: number, h: number) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], pl: number[] = [], idx: number[] = [], X = w / 2 - 0.03, Y = h / 2 - 0.03, C = [0.5, 0.52, 0.52], N = 5; const base = () => pos.length / 3;
  { const b = base(); for (const [x, y] of [[-X, -Y], [X, -Y], [X, Y], [-X, Y]]) { pos.push(x, y, 0); nor.push(0, 0, 1); col.push(0.44, 0.46, 0.46, 0.25); pl.push(x + w, y + h); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const cano = (a: number[], b: number[]) => { const h2 = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]), k = base(); for (let i = 0; i <= N; i++) { const t = (i / N) * 6.2832, c = Math.cos(t), s = Math.sin(t), n = h2 ? [c, 0, s] : [0, c, s]; for (const p of [a, b]) { pos.push(p[0] + n[0] * 0.028, p[1] + n[1] * 0.028, n[2] * 0.028); nor.push(...n); col.push(...C, 0); pl.push(0, 0); } } for (let i = 0; i < N; i++) { const q = k + i * 2; idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } };
  cano([-X, -Y], [X, -Y]); cano([-X, Y], [X, Y]); cano([-X, -Y], [-X, Y]); cano([X, -Y], [X, Y]); cano([-X, 0], [X, 0]);
  const g = new THREE.BufferGeometry(), F = (m: string, a: number[], k: number) => g.setAttribute(m, new THREE.Float32BufferAttribute(a, k)); F('position', pos, 3); F('normal', nor, 3); F('aC', col, 4); F('aP', pl, 2); g.setIndex(idx); return g;
}

/** molinete de control: gabinete de acero con su lector y los tres brazos */
function molinete(w: number, h: number) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], pl: number[] = [], idx: number[] = [], Y = h / 2, X = w / 2;
  const cara = (P: number[][], n: number[], k: number[]) => { const b = pos.length / 3; for (const p of P) { pos.push(...p); nor.push(...n); col.push(...k, 0); pl.push(0, 0); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const caja = (x0: number, x1: number, y0: number, y1: number, a: number, b: number, k: number[]) => { cara([[x0, y0, b], [x1, y0, b], [x1, y1, b], [x0, y1, b]], [0, 0, 1], k); cara([[x1, y0, a], [x0, y0, a], [x0, y1, a], [x1, y1, a]], [0, 0, -1], k); cara([[x1, y0, b], [x1, y0, a], [x1, y1, a], [x1, y1, b]], [1, 0, 0], k); cara([[x0, y0, a], [x0, y0, b], [x0, y1, b], [x0, y1, a]], [-1, 0, 0], k); cara([[x0, y1, b], [x1, y1, b], [x1, y1, a], [x0, y1, a]], [0, 1, 0], k); };
  const AC = [0.42, 0.44, 0.46], OS = [0.06, 0.065, 0.07], g0 = -X + 0.02, g1 = -X + 0.34; caja(g0, g1, -Y, Y - 0.08, -0.62, 0.62, AC); caja(g0 - 0.02, g1 + 0.02, Y - 0.08, Y, -0.66, 0.66, OS); caja(g0 + 0.06, g1 - 0.06, Y, Y + 0.04, -0.5, -0.25, [0.05, 0.55, 0.12]); caja(g0 + 0.06, g1 - 0.06, Y, Y + 0.04, 0.25, 0.5, [0.7, 0.05, 0.03]); caja(g0 - 0.01, g1 + 0.01, -0.1, 0.12, -0.4, 0.4, [0.05, 0.16, 0.4]);
  const L = X * 2 - 0.44, y = Y - 0.24; caja(g1, g1 + 0.14, y - 0.09, y + 0.09, -0.09, 0.09, OS); caja(g1 + 0.1, g1 + 0.1 + L, y - 0.025, y + 0.025, -0.025, 0.025, AC); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5, d = L * 0.62 * t; caja(g1 + 0.1 + d * 0.62, g1 + 0.1 + d * 0.62 + 0.09, y - d * 0.72 - 0.03, y - d * 0.72 + 0.06, s * d * 0.5 - 0.03, s * d * 0.5 + 0.03, AC); }
  const g = new THREE.BufferGeometry(), F = (m: string, a: number[], k: number) => g.setAttribute(m, new THREE.Float32BufferAttribute(a, k)); F('position', pos, 3); F('normal', nor, 3); F('aC', col, 4); F('aP', pl, 2); g.setIndex(idx); return g;
}

/** hoja de portón de rejas: marco pesado, barrotes con punta de lanza, dos travesaños y chapa abajo. Vuela igual que el alambrado: entera, sin pedacitos */
function rejas(w: number, h: number) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], pl: number[] = [], idx: number[] = [], X = w / 2 - 0.05, Y = h / 2, N: number[] = [0.035, 0.05, 0.045], O = [0.42, 0.3, 0.07];
  const caja = (x0: number, x1: number, y0: number, y1: number, e: number, k: number[]) => { for (const [P, n] of [[[[x0, y0, e], [x1, y0, e], [x1, y1, e], [x0, y1, e]], [0, 0, 1]], [[[x1, y0, -e], [x0, y0, -e], [x0, y1, -e], [x1, y1, -e]], [0, 0, -1]], [[[x1, y0, e], [x1, y0, -e], [x1, y1, -e], [x1, y1, e]], [1, 0, 0]], [[[x0, y0, -e], [x0, y0, e], [x0, y1, e], [x0, y1, -e]], [-1, 0, 0]], [[[x0, y1, e], [x1, y1, e], [x1, y1, -e], [x0, y1, -e]], [0, 1, 0]]] as [number[][], number[]][]) { const b = pos.length / 3; for (const p of P) { pos.push(...p); nor.push(...n); col.push(...k, 0); pl.push(0, 0); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); } };
  for (const s of [-1, 1]) caja(s > 0 ? X - 0.1 : -X, s > 0 ? X : -X + 0.1, -Y, Y - 0.22, 0.05, N); for (const y of [-Y + 0.04, -Y + 0.62, Y - 0.5]) caja(-X, X, y, y + 0.09, 0.045, N); caja(-X, X, -Y + 0.12, -Y + 0.62, 0.012, N);
  const n = Math.max(4, Math.round(w / 0.2)); for (let i = 1; i < n; i++) { const x = -X + (2 * X * i) / n; caja(x - 0.016, x + 0.016, -Y + 0.7, Y - 0.16, 0.016, N); caja(x - 0.03, x + 0.03, Y - 0.16, Y - 0.08, 0.02, O); caja(x - 0.012, x + 0.012, Y - 0.08, Y, 0.012, O); }
  const g = new THREE.BufferGeometry(), F = (m: string, a: number[], k: number) => g.setAttribute(m, new THREE.Float32BufferAttribute(a, k)); F('position', pos, 3); F('normal', nor, 3); F('aC', col, 4); F('aP', pl, 2); g.setIndex(idx); return g;
}

export class Puertas {
  grupo = new THREE.Group(); vanos: Vano[] = []; private piezas: Pieza[] = []; private mallas: THREE.InstancedMesh[] = []; private rotos: THREE.InstancedBufferAttribute[] = []; private sucias = new Set<number>();
  private cubos: THREE.InstancedMesh; private uRoto: THREE.Vector4[]; /** lo mismo, como textura: la cantidad de paños no depende de cuántos uniformes aguanta la placa del celular */ private tRoto: THREE.DataTexture; private uT = { value: 0 }; private hayRotas = false;
  private antes = new Map<EstadoAuto, { x: number; z: number; f: Float32Array }>(); private golpe: GolpePuerta = { fuerte: false, factor: 1 };
  private m = new THREE.Matrix4(); private p = new THREE.Vector3(); private q = new THREE.Quaternion(); private q2 = new THREE.Quaternion(); private uno = new THREE.Vector3(1, 1, 1); private X = new THREE.Vector3(1, 0, 0); private Y = new THREE.Vector3(0, 1, 0); private Z = new THREE.Vector3(0, 0, 1);

  constructor(private padre: THREE.Object3D, private pista: Pista, defs: DefPuerta[], private fx: FxPuerta | null = null, noche = false, bajo = false) {
    const clases = new Map<string, { w: number; h: number; fija: boolean; tipo: number; /** variante del dibujo: que la pared no se repita */ va: number; L: Pieza[] }>();
    for (const def of defs) {
      const via = this.pista.carril(def.ruta), pista = via, tipo = def.de === 'madera' || def.de === 'barricada' ? 1 : def.de === 'ladrillo' ? 2 : def.de === 'alambre' || def.de === 'reja' || def.de === 'molinete' ? 3 : 0, s0 = pista.sDe(def.x, def.z), a = pista.muestra(s0), s = pista.envolver(s0 + def.corre), [mx, mz] = def.mira ?? [a.tx, a.tz], v: Vano = { def, via, tipo, x: a.x + a.tx * def.corre, y: pista.muestra(s).y, z: a.z + a.tz * def.corre, tx: mx, tz: mz, s, ru: Math.atan2(mx, mz), piezas: [], W: (def.hojas * def.ancho) / 2, cerca: false, usados: [0, 0, 0, 0] };
      const pone = (c: number, h: number, w: number, al: number, bis: number, i = 0, f = 0) => { const va = def.de === 'barricada' ? 1 + (i % 2) : tipo === 2 ? (i * 5 + f * 2) % 3 : def.de === 'reja' ? 1 : def.de === 'molinete' ? 2 : 0, k = [w, al, bis ? 0 : 1, tipo, va].join(); let C = clases.get(k); if (!C) clases.set(k, (C = { w, h: al, fija: !bis, tipo, va, L: [] })); const P: Pieza = { v, n: this.piezas.length, malla: [...clases.keys()].indexOf(k), i: C.L.length, c, h, w, a: al, bis, modo: 'puesta', t: 0, dir: 1, D: 0, L: 0, dur: 1, H: 0, sube: 0, vueltas: 1, yaw: 0, y1: 0, fin: false }; C.L.push(P); v.piezas.push(P); this.piezas.push(P); };
      for (let f = 0; f < (def.filas ?? 1); f++) for (let i = 0; i < def.hojas; i++) if (!def.faltan?.some((q) => q[0] === f && q[1] === i)) pone(-v.W + (i + 0.5) * def.ancho, def.alto * (f + 0.5) + 0.02, def.ancho, def.alto, tipo === 2 || i % 2 ? 1 : -1 /* la pared tiene un lado de adentro y uno de afuera: no se da vuelta */, i, f); if (def.arriba) for (let i = 0; i < def.hojas; i += 2) pone(-v.W + (i + 1) * def.ancho, def.alto + 0.03 + def.arriba / 2, def.ancho * 2, def.arriba, 0);
      this.vanos.push(v);
    }
    const mat = this.material(noche); for (const C of clases.values()) { const g = C.tipo === 3 ? (C.va === 2 ? molinete(C.w, C.h) : C.va ? rejas(C.w, C.h) : alambre(C.w, C.h)) : C.tipo === 2 ? ladrillos(C.w, C.h, bajo, C.va) : C.tipo ? (C.va ? barricada(C.w, C.h, C.va) : tablones(C.w, C.h)) : hoja(C.w, C.h, C.fija), r = new THREE.InstancedBufferAttribute(new Float32Array(C.L.length), 1); g.setAttribute('aRoto', r); const m = new THREE.InstancedMesh(g, mat, C.L.length); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.name = 'puertas'; m.renderOrder = 62; this.mallas.push(m); this.rotos.push(r); this.grupo.add(m); }
    // ---- los cubitos: cada uno sabe de qué paño salió y de qué punto; el vuelo lo hace la placa
    const n = Math.round(CUBOS * (bajo ? 0.25 : 1)), N = n * this.piezas.length, A = new Float32Array(N * 4), B = new Float32Array(N * 4); this.uRoto = this.piezas.map(() => new THREE.Vector4(-1, 0, 0, 0)); this.tRoto = new THREE.DataTexture(new Float32Array(this.uRoto.length * 4), this.uRoto.length, 1, THREE.RGBAFormat, THREE.FloatType);
    for (const P of this.piezas) for (let i = 0; i < n; i++) { const k = (P.n * n + i) * 4, r = P.n * 997 + i * 3.1, u = P.c + (az(r) - 0.5) * P.w * 0.94, v = P.v; A[k] = v.x - v.tz * u; A[k + 1] = v.y + P.h + (az(r + 1.3) - 0.5) * P.a * 0.96; A[k + 2] = v.z + v.tx * u; A[k + 3] = P.n; B[k] = az(r + 2.7); B[k + 1] = az(r + 4.1); B[k + 2] = az(r + 5.9); B[k + 3] = v.tipo * 64 + 16 + v.y + 0.035 /* qué es y a qué altura está el piso, en un solo número */; }
    const g = new THREE.BoxGeometry(1, 1, 1); g.deleteAttribute('uv'); g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4)); this.cubos = new THREE.InstancedMesh(g, this.materialCubos(noche), N); { const I = this.m.identity(); for (let i = 0; i < N; i++) this.cubos.setMatrixAt(i, I); } this.cubos.name = 'puertas_cubitos'; this.grupo.add(this.cubos);
    this.grupo.name = 'puertas'; for (const m of [...this.mallas, this.cubos]) { m.frustumCulled = false; m.matrixAutoUpdate = false; m.userData.siempre = true; } padre.add(this.grupo); this.reiniciar();
  }
  private material(noche: boolean) {
    const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.uT = this.uT;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC; attribute vec2 aP; attribute float aRoto; varying vec4 vC; varying vec3 vMu,vNo; varying vec2 vP; varying float vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aC; vP=aP; vR=aRoto; vMu=(instanceMatrix*vec4(position,1.)).xyz; vNo=mat3(instanceMatrix)*normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec4 vC; varying vec3 vMu,vNo; varying vec2 vP; varying float vR;\nfloat pA(float n){ return fract(sin(n*12.98)*43758.5); }\n' + TEJIDO).replace('#include <color_fragment>', `
vec3 V=normalize(vMu-cameraPosition),N=normalize(vNo); if(dot(N,V)>0.) N=-N; vec3 R=reflect(V,N); vec3 cie=${noche ? 'vec3(.12,.13,.2)' : 'vec3(.62,.78,.95)'}; vec3 re=mix(vec3(.3,.25,.19),cie,smoothstep(-.12,.3,R.y));
if(vC.a>.15&&vC.a<.35) diffuseColor=vec4(vC.rgb*${noche ? '.4' : '.95'},tejido(vP)*.95);
else if(vC.a>.35&&vC.a<.5){ float ti=step(.45,fract(uT*1.3+floor(vMu.x*.31+vMu.z*.17)*.5)); diffuseColor=vec4(vC.rgb*mix(.35,2.6,ti),1.); }
else if(vC.a>.5){ /* vidrio: lo que espeja, dos rayas de luz que corren y, si estalló, sólo los dientes contra el marco */
 float fr=pow(1.-abs(dot(V,N)),3.),b=min(min(vP.x,1.-vP.x),min(vP.y,1.-vP.y)),l=(vP.x+vP.y)*17.; if(vR>.5&&b>.035+.075*abs(fract(l)-.5)*2.*pA(floor(l)+vR*7.)) discard;
 float f=abs(fract((vP.x*.8+vP.y*1.3+(R.x-R.z)*.9)*.8)-.5),ra=smoothstep(.34,.36,f)*.2+smoothstep(.26,.27,f)*(1.-smoothstep(.3,.31,f))*.13; diffuseColor=vec4(re*(.75+ra)+vec3(.0,.03,.03),min(.9,.27+ra*1.2+fr*.55+step(.5,vR)*.35));
} else { float es=pow(max(R.y*.6+.4,0.),3.); diffuseColor=vec4(vC.rgb*(${noche ? '.45' : '.7'}+.35*N.y+.15*N.x)+vC.rgb*re*es*1.3,1.); }`); }; m.customProgramCacheKey = () => 'puertas' + noche; return m;
  }
  /** cubito de vidrio templado: tiro con un pique, resbalón corto y a dormir en el piso; brilla distinto según cómo quedó y desde dónde se lo mira */
  private materialCubos(noche: boolean) {
    const m = new THREE.MeshBasicMaterial(); m.onBeforeCompile = (s) => { s.uniforms.uT = this.uT; s.uniforms.uRoto = { value: this.tRoto };
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aA,aB; uniform float uT; uniform highp sampler2D uRoto; varying float vB;`).replace('#include <begin_vertex>', `vec4 ro=texelFetch(uRoto,ivec2(int(aA.w+.5),0),0); vec3 transformed=vec3(0.); vB=0.;
if(ro.x>=0.){ vec3 rn=aB.xyz; float ti=floor(aB.w/64.),ma=step(.5,ti),la=step(1.5,ti),sue=aB.w-64.*ti-16.; float t=max(uT-ro.x,0.); vec3 v0=vec3(ro.y,0.,ro.z)*(.12+.88*rn.x*rn.y)+vec3(rn.y-.5,0.,rn.z-.5)*7.; v0.y=.5+4.5*rn.z*rn.x; float h=max(aA.y-sue,0.),tc=(v0.y+sqrt(v0.y*v0.y+22.*h))/11.,ta=min(t,tc),tb=max(t-tc,0.),vb=(11.*tc-v0.y)*.24; float y=tb>0.?max(vb*tb-5.5*tb*tb,0.):h+v0.y*ta-5.5*ta*ta; float ro2=ta+(1.-exp(-4.*tb))*.16;
 vec3 ej=normalize(rn-.5+vec3(.01)); float an=(6.+18.*rn.y)*(ta+(1.-exp(-4.*tb))*.2),co=cos(an),si=sin(an); float cer=length(vec3(aA.x+v0.x*ro2,sue+y,aA.z+v0.z*ro2)-cameraPosition); vec3 p=position*(la>.5?vec3(.1+.14*rn.x,.07+.07*rn.y,.12+.2*rn.z*rn.z):ma>.5?vec3(.05,.035,.35+.9*rn.z):vec3(.035+.05*rn.z*rn.z)) /* cascotes, astillas largas o cubitos */*clamp(cer*.16,.25,1.25) /* al lado de la cámara no parecen ladrillos; de lejos no desaparecen */; p=p*co+cross(ej,p)*si+ej*dot(ej,p)*(1.-co); vec3 n=normal*co+cross(ej,normal)*si+ej*dot(ej,normal)*(1.-co);
 transformed=vec3(aA.x+v0.x*ro2,sue+y,aA.z+v0.z*ro2)+p; vec3 R=reflect(normalize(transformed-cameraPosition),n); vB=la>.5?-2.-(.45+.35*n.y+.4*rn.y):ma>.5?-(.45+.35*n.y+.4*rn.y):pow(max(dot(R,normalize(vec3(.35,.75,.55))),0.),5.)*4.5+.3+.3*n.y; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vB;').replace('#include <color_fragment>', `diffuseColor.rgb=(vB<-2.?vec3(.5,.21,.14)*(-vB-2.):vB<0.?vec3(.62,.38,.19)*-vB:vec3(.68,.88,.9)*vB)*${noche ? '.55' : '.85'};`); }; m.customProgramCacheKey = () => 'puertas_cubitos' + noche; return m;
  }

  /** todas enteras y cerradas, como al largar */
  reiniciar() { this.antes.clear(); this.hayRotas = false; for (const v of this.vanos) v.usados.fill(0); for (let i = 0; i < this.uRoto.length; i++) this.anotar(i, -1, 0, 0); for (const P of this.piezas) { P.modo = 'puesta'; P.t = 0; P.fin = false; this.poner(P); this.marcar(P, 0); } this.subir(); }
  private anotar(i: number, t: number, vx: number, vz: number) { this.uRoto[i].set(t, vx, vz, 0); this.uRoto[i].toArray(this.tRoto.image.data as Float32Array, i * 4); this.tRoto.needsUpdate = true; }
  private marcar(P: Pieza, v: number) { const a = this.rotos[P.malla]; a.setX(P.i, v); a.needsUpdate = true; }
  private subir() { for (const i of this.sucias) this.mallas[i].instanceMatrix.needsUpdate = true; this.sucias.clear(); }
  private av(v: Vano, x: number, z: number) { return (x - v.x) * v.tx + (z - v.z) * v.tz; }
  private la(v: Vano, x: number, z: number) { return (x - v.x) * -v.tz + (z - v.z) * v.tx; }

  /** arma la matriz de una pieza según en qué anda */
  private poner(P: Pieza) {
    const v = P.v, gb = P.bis < 0 ? Math.PI : 0; // el eje x de la hoja va de la bisagra a la manija
    if (P.modo === 'vuela') {
      const f = Math.min(1, P.t / P.dur), k = 1 - (1 - f) ** 2, d = P.D * k, f0 = Math.min(0.5, 1 - Math.sqrt(Math.max(0, 1 - 3.8 / P.D))), l = P.c + (P.L - P.c) * suave((f - f0) / (1 - f0)) /* recién se abre cuando ya salió del grueso de la pared */, r = v.via.punto(v.via.envolver(v.s + P.dir * d), l);
      // el plano de la puerta es recto y la calle dobla: la diferencia se va borrando
      const m0 = v.via.punto(v.s, P.c), g = 1 - f, x = r.x + (v.x - v.tz * P.c - m0.x) * g, z = r.z + (v.z + v.tx * P.c - m0.z) * g; let y = v.y + P.h * (1 - f) + (P.y1 + r.y - v.y) * f + 4 * P.H * f * (1 - f) + P.sube * (1 - Math.exp(-P.t / 0.07)) * (1 - f), lad = 0;
      { let u = P.t - P.dur, al = 0.5, D = 0.32; for (let i = 0; i < 2 && u > 0; i++) { if (u < D) { const w = u / D; y += 4 * al * w * (1 - w); lad = al * 0.3 * Math.sin(w * Math.PI) * (i ? -1 : 1); } u -= D; al *= 0.3; D *= 0.6; } }
      this.q.setFromAxisAngle(this.Y, v.ru + gb + P.yaw * k).multiply(this.q2.setFromAxisAngle(this.X, -P.dir * (gb ? -1 : 1) * (Math.PI / 2 + P.vueltas * Math.PI) * (0.35 * f + 0.65 * suave(f)))).multiply(this.q2.setFromAxisAngle(this.Z, Math.sin(f * Math.PI) * 0.5 * (P.n % 2 ? 1 : -1) + lad)); this.p.set(x, y, z);
    } else { // en su bisagra: cerrada, o entreabierta y bamboleando
      const a = P.modo === 'floja' ? -P.dir * P.bis * (0.55 + 0.35 * az(P.n)) * (1 - Math.exp(-P.t * 7) * Math.cos(P.t * 11)) : 0, b = P.bis ? (P.bis * P.w) / 2 : 0, co = Math.cos(a), si = Math.sin(a), u = P.c + b - b * co, w = -b * si; this.p.set(v.x - v.tz * u + v.tx * w, v.y + P.h, v.z + v.tx * u + v.tz * w); this.q.setFromAxisAngle(this.Y, v.ru + gb + a);
    }
    this.mallas[P.malla].setMatrixAt(P.i, this.m.compose(this.p, this.q, this.uno)); this.sucias.add(P.malla);
  }
  private estallar(P: Pieza, vx: number, vz: number) { this.hayRotas = true; if (P.v.tipo === 3 || this.uRoto[P.n].x >= 0) return; this.anotar(P.n, this.uT.value, vx, vz); this.marcar(P, 1 + (P.n % 5)); this.hayRotas = true; }
  private arrancar(P: Pieza, l: number, vel: number, dir: number) {
    const v = P.v, lado = P.c >= l ? 1 : 0, cola = v.usados[(dir > 0 ? 2 : 0) + lado]++, fz = Math.max(0.4, Math.min(1, vel / 38)); P.modo = 'vuela'; P.t = 0; P.fin = false; P.dir = dir;
    // las que se llevó de frente van más lejos y más alto (le pasan por arriba al auto); las del costado caen antes. Cada una tiene su lugar: no se apilan
    P.D = Math.max(9, 33 - cola * 3.1) * (0.45 + 0.55 * fz); const m = v.via.muestra(v.via.envolver(v.s + dir * P.D)), dir0 = v.tx * m.tx + v.tz * m.tz, giro = Math.atan2(v.tz * m.tx - v.tx * m.tz, dir0); P.L = (lado ? 1 : -1) * (m.ancho / 2 + v.def.afuera[dir > 0 ? 1 : 0] + (P.bis ? 0 : 0.5)); P.yaw = giro + (az(P.n + 3) - 0.5) * 0.5 + (P.bis ? 0 : Math.PI / 2);
    P.dur = 0.95 + 0.012 * P.D; P.H = P.bis ? 1.6 + 2.6 * fz * (1 - cola * 0.08) : 1.1; P.sube = P.bis ? 2.4 * fz : 0.8; P.vueltas = P.bis ? 2 : 1 + (P.n % 2); P.y1 = 0.05 + cola * 0.035;
  }
  /** Una vez por cuadro, después de mover los autos. Devuelve el golpe del jugador en el cuadro en que ocurre (el objeto se reusa) */
  actualizar(dt: number, autos: AutoPuerta[], cam: THREE.Vector3): GolpePuerta | null {
    let g: GolpePuerta | null = null, ve = false; this.uT.value += dt; for (const v of this.vanos) { v.cerca = Math.hypot(cam.x - v.x, cam.z - v.z) < 170 && (!v.def.ruta || this.pista.ruta(v.def.ruta).abierta); if (v.cerca) ve = true; } if (ve) { for (const m of this.mallas) m.visible = false; for (const P of this.piezas) if (P.v.cerca) this.mallas[P.malla].visible = true; } this.grupo.visible = ve; this.cubos.visible = this.hayRotas;
    for (const { e, jugador, vivo } of autos) {
      const s = Math.sin(e.rumbo), c = Math.cos(e.rumbo); let p = this.antes.get(e); if (!p) { p = { x: e.x, z: e.z, f: new Float32Array(this.vanos.length * 2).fill(NaN) }; this.antes.set(e, p); }
      const salto = Math.hypot(e.x - p.x, e.z - p.z); p.x = e.x; p.z = e.z;
      for (let i = 0; i < this.vanos.length; i++) {
        const v = this.vanos[i], f = this.av(v, e.x + s * TROMPA, e.z + c * TROMPA), r = this.av(v, e.x - s * TROMPA, e.z - c * TROMPA), a0 = Math.max(p.f[i * 2], p.f[i * 2 + 1]), b0 = Math.min(p.f[i * 2], p.f[i * 2 + 1]), a1 = Math.max(f, r), b1 = Math.min(f, r); p.f[i * 2] = f; p.f[i * 2 + 1] = r;
        if (!vivo || !v.cerca && v.def.ruta && !this.pista.ruta(v.def.ruta).abierta || salto > 14 || Math.abs(e.y - v.y) > 4 || Number.isNaN(a0)) continue; const dir = a0 < 0 && a1 >= 0 ? 1 : b0 > 0 && b1 <= 0 ? -1 : 0; if (!dir) continue; const l = this.la(v, e.x, e.z); if (Math.abs(l) > v.W + 1) continue;
        // ---- cruzó: se lleva las que toca (y el jugador, rápido, también las de al lado); a las vecinas les estalla el vidrio
        const vel = Math.hypot(e.vx, e.vz), fuerte = vel >= FUERTE, tira = MEDIO + (jugador && fuerte ? 1.5 : 0.1), k = Math.min(1, 30 / (vel || 1)), vx = e.vx * k, vz = e.vz * k; let n = 0;
        for (const P of [...v.piezas].sort((a, b) => Math.abs(a.c - l) - Math.abs(b.c - l))) { if (P.modo === 'vuela' || (!P.bis && !jugador)) continue; /* los paños de arriba esperan al jugador: por más atrás que venga, siempre le queda algo para romper */ const d = Math.abs(P.c - l) - P.w / 2; if (d < tira) { this.arrancar(P, l, vel, dir); this.estallar(P, vx, vz); n++; } else if (d < tira + 1.4 && P.modo === 'puesta') { P.modo = P.bis ? 'floja' : 'puesta'; P.t = 0; P.dir = dir; this.estallar(P, vx * 0.35, vz * 0.35); n++; } }
        if (!n) continue; const x = v.x - v.tz * l, z = v.z + v.tx * l, F = this.fx; if (jugador) { g = this.golpe; g.fuerte = fuerte; g.factor = fuerte ? 1 : 0.88; }
        if (F && Math.hypot(cam.x - x, cam.z - z) < 170) { if (v.tipo === 3) F.sonar('golpe', x, v.y + 1, z, jugador ? 0.8 : 0.5); else if (v.tipo) { F.sonar('golpe', x, v.y + 2, z, jugador ? 1.6 : 1); F.sonar('derrumbe', x, v.y + 2, z, jugador ? 0.8 : 0.5); } else F.sonar('vidrio', x, v.y + 2, z, jugador ? 2.4 : 1.6); if (v.tipo !== 2) F.sonar('metal', x, v.y + 1, z, v.tipo === 3 ? (jugador ? 2 : 1.2) : jugador ? 0.9 : 0.6); if (jugador) { F.sonar('golpe', x, v.y + 1, z, 0.7); F.sacudir(x, v.y + 1, z, fuerte ? 0.3 : 0.12); } if (v.tipo === 3) F.rafaga(x, v.y + 1.4, z, jugador ? 34 : 14, 7 + vel * 0.12, 0.5, 5, 3.6, 1.6, 0.02, 0.4); else if (v.tipo === 2) F.rafaga(x, v.y + 2, z, jugador ? 70 : 28, 6 + vel * 0.12, 0.9, 1.1, 0.75, 0.6, 0.12, 0.5); else if (v.tipo) F.rafaga(x, v.y + 2, z, jugador ? 60 : 24, 7 + vel * 0.14, 0.7, 2.4, 1.5, 0.8, 0.05, 0.5); else F.rafaga(x, v.y + 1.8, z, jugador ? 70 : 30, 9 + vel * 0.16, 0.8, 5, 6.6, 7.2, 0.03, 0.5); }
      }
    }
    if (!this.hayRotas) return g;
    for (const P of this.piezas) { if (P.modo === 'puesta' || P.fin) continue; P.t += dt; const cae = P.modo === 'vuela' && P.t >= P.dur && P.t - dt < P.dur; this.poner(P); if (cae && P.v.cerca && P.bis) this.fx?.sonar('metal', this.p.x, this.p.y, this.p.z, 0.45); if (P.t > (P.modo === 'vuela' ? P.dur + 0.8 : 1.6)) P.fin = true; }
    this.subir(); return g;
  }
  liberar() { this.padre.remove(this.grupo); this.tRoto.dispose(); for (const m of [...this.mallas, this.cubos]) { m.geometry.dispose(); m.dispose(); } (this.mallas[0]?.material as THREE.Material | undefined)?.dispose(); (this.cubos.material as THREE.Material).dispose(); }
}

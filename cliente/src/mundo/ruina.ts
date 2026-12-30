// Ruina general: piso partido en losas y bloques rotos. Sirve para cualquier SÚPER que abra camino por adentro de algo (reglas 108 y 111):
// lo que se pisa son pedazos de lo que se cayó, cada uno por su lado, y nunca una cinta de asfalto.
import * as THREE from 'three';
import type { Ruta } from '../nucleo/pista';
import type { Malla, Mat, RGB, V3 } from './geo';

const H: Mat = [0.92, 0, 0, 0.45], P: Mat = [0.85, 0, 0, 0.8], L: Mat = [0.8, 0, 0], PINT: RGB = [0.72, 0.71, 0.66];
const _e = new THREE.Euler(), _v = new THREE.Vector3();

/** caja girada en los tres ejes; `rota` desparrama las esquinas para que parezca partida */
export function bloque(S: Malla, c: V3, s: V3, r: V3, col: RGB, m: Mat, rota = 0, rnd: () => number = () => 0.5) {
  _e.set(r[0], r[1], r[2], 'YXZ'); const p = [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((d): V3 => { const k = () => 1 - rota * rnd(); _v.set((a * s[0] * k()) / 2, (b * s[1]) / 2, (d * s[2] * k()) / 2).applyEuler(_e); return [c[0] + _v.x, c[1] + _v.y, c[2] + _v.z]; })));
  for (const [a, b, d, f] of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) S.quad(p[a], p[b], p[d], p[f], b === 3 || d === 7 ? col : col, m);
}

/** de qué está hecho el piso roto: `calle` son las losas comunes y `edificio` los paños de lo que se derrumbó */
export interface Escombro { S: (x: number, z: number) => Malla; rnd: () => number; bajo: boolean; calle: RGB[]; edificio: RGB[]; hormigon: RGB[]; tierra: RGB; /** si quedan restos de rayas blancas en las losas de calle */ rayas?: boolean }
/** Parte el piso de la ruta entre dos muestras, siempre al ras de por donde se pasa. `cuanto`: qué parte son paños del edificio caído */
export function losas(e: Escombro, r: Ruta, i0: number, i1: number, cuanto: (i: number) => number) {
  const { S, rnd, bajo, calle: ASF, edificio: PIE, hormigon: HOR, tierra: TIERRA, rayas = true } = e, R = (a: number, b: number) => a + rnd() * (b - a), de = <T,>(l: T[]) => l[Math.floor(rnd() * l.length)], teatro = cuanto;
  const lado = (i: number, l: number, y: number): V3 => [r.x[i] - r.tz[i] * l, y, r.z[i] + r.tx[i] * l];
  for (let i = i0; i < i1; i++) { const a = r.ancho[i] / 2 + 0.55, b = r.ancho[i + 1] / 2 + 0.55; S(r.x[i], r.z[i]).quad(lado(i, -a, r.y[i] - 0.03), lado(i, a, r.y[i] - 0.03), lado(i + 1, b, r.y[i + 1] - 0.03), lado(i + 1, -b, r.y[i + 1] - 0.03), TIERRA, H); }
  // el ancho se parte en paños desparejos, cada uno corrido y torcido, con las grietas a la vista
  for (let i = i0; i < i1; ) { const n = Math.min(i1 - i, 2 + Math.floor(rnd() * 2)), j = i + n, corte = [-1]; while (corte[corte.length - 1] < 0.62) corte.push(corte[corte.length - 1] + R(0.3, 0.62)); corte.push(1); const w = (k: number) => r.ancho[k] / 2 + 0.35, Mm = S(r.x[i], r.z[i]), sesgo = corte.map((_, k) => (k && k < corte.length - 1 ? R(-0.16, 0.16) : 0));
    for (let c = 0; c < corte.length - 1; c++) { const esT = rnd() < teatro(i), col = esT ? de(PIE) : de(ASF), k = 0.72 + rnd() * 0.42, C: RGB = [col[0] * k, col[1] * k, col[2] * k], g = R(0.06, 0.2), alza = R(0.015, 0.05), f = (q: number, b: number, d: number): V3 => { const fin = q === j ? 1 : 0, u = corte[c + b] + sesgo[c + b] * (fin ? 1 : -1), e = Math.max(-1, Math.min(1, u)) * w(q) + (b ? -g : g), p = lado(q, e, r.y[q] + alza + rnd() * 0.02), h = d * R(0.05, 0.42); return [p[0] + r.tx[q] * h, p[1] + ((r.y[Math.min(r.n - 1, q + 1)] - r.y[Math.max(0, q - 1)]) / 4) * h, p[2] + r.tz[q] * h]; };
      const A = f(i, 0, 1), B = f(i, 1, 1), D = f(j, 1, -1), E = f(j, 0, -1), mm = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + 0.005, p[2] + (q[2] - p[2]) * t]; Mm.quad(A, B, D, E, C, esT ? P : H); for (const [p, q] of [[A, B], [B, D], [D, E], [E, A]]) Mm.quad([p[0], p[1] - 0.1, p[2]], [q[0], q[1] - 0.1, q[2]], q, p, HOR[1], H);
      // una losa de cada dos se partió otra vez: grieta en zigzag
      if (rnd() < 0.55) { const a = mm(A, B, R(0.2, 0.8)), b = mm(E, D, R(0.2, 0.8)), m = mm(a, b, R(0.35, 0.65)); m[0] += R(-0.5, 0.5); m[2] += R(-0.5, 0.5); for (const [p, q] of [[a, m], [m, b]]) { const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, x = (-(q[2] - p[2]) / l) * R(0.03, 0.08), z = ((q[0] - p[0]) / l) * R(0.03, 0.08); Mm.quad([p[0] - x, p[1], p[2] - z], [p[0] + x, p[1], p[2] + z], [q[0] + x, q[1], q[2] + z], [q[0] - x, q[1], q[2] - z], [0.05, 0.045, 0.04], H); } }
      if (!esT && rnd() < 0.4 && rayas) { const t = R(0.15, 0.8); Mm.quad(mm(A, B, t), mm(A, B, t + 0.06), mm(E, D, t + 0.09), mm(E, D, t + 0.03), PINT, L); } /* la raya que tenía la calle */ else if (esT) for (const t of [0.1, 0.86]) Mm.quad(mm(A, B, t), mm(A, B, t + 0.05), mm(E, D, t + 0.05), mm(E, D, t), PIE[1], P); }
    // cascote molido, chato: no molesta a las ruedas
    if (!bajo) for (let q = 0; q < 5; q++) { const p = lado(i, R(-1, 1) * w(i), r.y[i] + 0.05), t = R(0.12, 0.34); bloque(Mm, p, [t * 1.5, 0.07, t], [0, rnd() * 6, 0], de(rnd() < 0.5 ? PIE : HOR), H, 0.4, rnd); } i = j; }
}

/** Reboque que quedó agarrado a una pared de ladrillo: grueso gris abajo y, encima, la capa fina pintada; las dos con el borde comido y su canto.
 * `emite` recibe cuatro puntos [a lo ancho, a lo alto, cuánto sobresale], la capa (0 grueso, 1 pintada) y si es canto. La pared va de 0 a w y de 0 a h. */
export function reboque(w: number, h: number, paso: number, semilla: number, cuanto: number, emite: (p: [number, number, number][], capa: number, canto: boolean) => void) {
  const az = (i: number, j: number, k: number) => { const s = Math.sin(i * 127.1 + j * 311.7 + (k + semilla) * 74.7) * 43758.5453; return s - Math.floor(s); }, lev = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (az(i, j, 1) * (1 - s) + az(i + 1, j, 1) * s) * (1 - t) + (az(i, j + 1, 1) * (1 - s) + az(i + 1, j + 1, 1) * s) * t; };
  const nx = Math.max(1, Math.round(w / paso)), ny = Math.max(1, Math.round(h / paso)), dx = w / nx, dy = h / ny;
  for (const capa of [0, 1]) { const q = capa ? 0.075 : 0.04, hay = (i: number, j: number) => i >= 0 && j >= 0 && i < nx && j < ny && lev((i + 0.5) * dx * 0.62, (j + 0.5) * dy * 0.62) * 0.75 + az(i, j, 5) * 0.25 < cuanto - (capa ? 0.1 : 0), P = (i: number, j: number): [number, number] => [Math.max(0, Math.min(w, i * dx + (i && i < nx ? (az(i, j, 7 + capa) - 0.5) * dx * 0.85 : 0))), Math.max(0, Math.min(h, j * dy + (j && j < ny ? (az(i, j, 9 + capa) - 0.5) * dy * 0.85 : 0)))];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { if (!hay(i, j)) continue; const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); emite([[...a, q], [...b, q], [...c, q], [...d, q]], capa, false); for (const [u, v, ii, jj] of [[a, b, i, j - 1], [b, c, i + 1, j], [c, d, i, j + 1], [d, a, i - 1, j]] as [[number, number], [number, number], number, number][]) if (!hay(ii, jj)) emite([[...u, 0], [...v, 0], [...v, q], [...u, q]], capa, true); } }
}

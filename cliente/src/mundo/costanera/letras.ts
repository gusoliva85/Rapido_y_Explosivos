// Letras corpóreas sueltas, de bulto, para nombres grandes parados en el piso (AEROPARQUE).
import type { Malla, Mat, RGB, V3 } from '../geo';
import type { Pared } from '../nueve/piezas';

type T2 = [number, number][];
const O8: T2 = [[0.18, 0], [0.52, 0], [0.7, 0.2], [0.7, 0.8], [0.52, 1], [0.18, 1], [0, 0.8], [0, 0.2], [0.18, 0]], PA: T2 = [[0, 0], [0, 1], [0.46, 1], [0.64, 0.87], [0.64, 0.6], [0.46, 0.46], [0, 0.46]];
const FORMA: Record<string, T2[]> = { A: [[[0, 0], [0.36, 1], [0.72, 0]], [[0.15, 0.32], [0.57, 0.32]]], E: [[[0.6, 0], [0, 0], [0, 1], [0.6, 1]], [[0, 0.52], [0.5, 0.52]]], R: [PA, [[0.32, 0.46], [0.66, 0]]], O: [O8], P: [PA], Q: [O8, [[0.42, 0.26], [0.76, -0.06]]], U: [[[0, 1], [0, 0.2], [0.18, 0], [0.5, 0], [0.68, 0.2], [0.68, 1]]] };
/** alto en metros; devuelve el largo total. `Q` es el marco de la cara que mira al que viene */
export function letras(M: Malla, Q: Pared, texto: string, t0: number, y0: number, alto: number, c: RGB, m: Mat, fondo = 0.7) {
  const g = alto * 0.17; let t = t0; for (const l of texto) { const F = FORMA[l]; if (!F) { t += alto * 0.5; continue; } let w = 0; for (const tr of F) for (let i = 1; i < tr.length; i++) { const [a, b] = tr[i - 1], [d, e] = tr[i], ax = t + g / 2 + a * alto, ay = y0 + g / 2 + b * (alto - g), bx = t + g / 2 + d * alto, by = y0 + g / 2 + e * (alto - g), L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, h = g / 2, k = g * 0.4, P = (s: number, o: number, q: number): V3 => Q(ax + ux * s - uy * o, ay + uy * s + ux * o, q), z = i * 0.004; w = Math.max(w, a, d);
        M.quad(P(-k, -h, fondo + z), P(L + k, -h, fondo + z), P(L + k, h, fondo + z), P(-k, h, fondo + z), c, m); M.quad(P(L + k, -h, -z), P(-k, -h, -z), P(-k, h, -z), P(L + k, h, -z), c, m); const s: RGB = [c[0] * 0.6, c[1] * 0.6, c[2] * 0.6]; M.quad(P(-k, h, fondo), P(L + k, h, fondo), P(L + k, h, 0), P(-k, h, 0), s, m); M.quad(P(L + k, -h, fondo), P(-k, -h, fondo), P(-k, -h, 0), P(L + k, -h, 0), s, m); M.quad(P(-k, -h, fondo), P(-k, h, fondo), P(-k, h, 0), P(-k, -h, 0), s, m); M.quad(P(L + k, h, fondo), P(L + k, -h, fondo), P(L + k, -h, 0), P(L + k, h, 0), s, m); } t += w * alto + g + alto * 0.14; }
  return t - t0;
}

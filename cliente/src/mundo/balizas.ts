// Señales para el camino que abre una SÚPER (regla 127): no hay calle marcada, pero de lejos se tiene que ver por dónde se sigue. Generales: sirven para cualquier pista.
import type { Malla, Mat, RGB, V3 } from './geo';
import { bloque } from './ruina';

const NEGRO: RGB = [0.012, 0.012, 0.014], NARANJA: RGB = [1, 0.42, 0.03], CHAPA: RGB = [0.3, 0.31, 0.32], M: Mat = [0.45, 0.3, 0], HO: Mat = [0.92, 0, 0, 0.45], OX: RGB = [0.13, 0.06, 0.035];
/** Tablero de flechas luminosas de obra, de frente al que viene por (tx, tz). `giro`: +1 dobla a la derecha, -1 a la izquierda, 0 sigue derecho */
export function flechaLuz(S: Malla, p: V3, tx: number, tz: number, giro: number, w = 3.8, h = 1.9, alto = 1.5, bajo = false) {
  const LZ: Mat = [0.4, 0, bajo ? 0.12 : 0.75]; /* sin posproceso, con más luz se lava y queda blanca */
  const ru = Math.atan2(tx, tz), P = (u: number, v: number, f = 0): V3 => [p[0] - tz * u - tx * f, p[1] + v, p[2] + tx * u - tz * f], cy = alto + h / 2;
  for (const s of [-1, 1]) { S.caja(...P(s * w * 0.34, 0, -0.1), 0.14, alto + h * 0.8, 0.14, ru, CHAPA, M); S.caja(...P(s * w * 0.34, 0, -0.1), 0.7, 0.28, 1.1, ru, [0.5, 0.5, 0.47], HO); }
  S.caja(...P(0, alto - 0.07, -0.03), w + 0.14, h + 0.14, 0.1, ru, NARANJA, [0.5, 0, 0.12], true); S.caja(...P(0, alto, 0.03), w, h, 0.1, ru, NEGRO, M, true);
  const n = giro ? 3 : 2, L = giro ? w : h * 1.0, A = giro ? h * 0.4 : w * 0.3, g = (L / n) * 0.42; for (let i = 0; i < n; i++) { const c = -L / 2 + ((i + 0.5) * L) / n - g * 0.35, q = (x: number, y: number): V3 => (giro ? P((c + x) * giro, cy + y, 0.1) : P(y, cy + c + x, 0.1)); for (const s of [-1, 1]) { const a = q(-g * 0.5, A * s), b = q(g * 0.45, A * s), d = q(g * 1.45, 0), e = q(g * 0.5, 0); if (s * (giro || -1) > 0) S.quad(e, d, b, a, NARANJA, LZ); else S.quad(a, b, d, e, NARANJA, LZ); } }
}
/** Pilar que quedó en pie: hormigón o ladrillo partido arriba, con los hierros pelados y la mano de pintura naranja de los que lo revisaron */
export function pilarRoto(S: Malla, p: V3, ru: number, alto: number, lado: number, col: RGB[], rnd: () => number, bajo = false) {
  const R = (a: number, b: number) => a + (b - a) * rnd(), n = Math.max(2, Math.round(alto / 0.9)), k = alto / n, inc: V3 = [R(-0.09, 0.09), 0, R(-0.09, 0.09)], en = (y: number): V3 => [p[0] + inc[0] * y, p[1] + y, p[2] + inc[2] * y];
  S.caja(p[0], p[1] - 0.2, p[2], lado * 1.5, 0.55, lado * 1.5, ru, col[0], HO);
  for (let i = 0; i < n; i++) { const c = en((i + 0.5) * k), t = 0.8 + rnd() * 0.35, q = col[(rnd() * col.length) | 0], u = i === n - 1; bloque(S, c, [lado * (u ? 0.85 : R(0.95, 1.05)), k * 1.03, lado * (u ? 0.8 : R(0.95, 1.05))], [inc[2] + (u ? R(-0.2, 0.2) : 0), ru, -inc[0] + (u ? R(-0.2, 0.2) : 0)], [q[0] * t, q[1] * t, q[2] * t], HO, u ? 0.4 : 0.06, rnd); }
  { const c = en(Math.min(1.55, alto * 0.6)); bloque(S, c, [lado * 1.1, 0.42, lado * 1.1], [inc[2], ru, -inc[0]], NARANJA, [0.55, 0, 0.07]); }
  if (!bajo) for (let i = 0; i < 5; i++) { const a = en(alto - 0.3), x = R(-0.35, 0.35) * lado, z = R(-0.35, 0.35) * lado; S.tubo([a[0] + x, a[1], a[2] + z], [a[0] + x * 1.9 + R(-0.3, 0.3), a[1] + R(0.7, 1.6), a[2] + z * 1.9 + R(-0.3, 0.3)], 0.03, 0.022, 3, OX, M); }
}
/** Borde de un camino que no está marcado: estacas naranjas con luz arriba, de a pares, y si `cinta`, la cinta de peligro entre una y otra. `en(s, lado)` da el pie de la estaca; null = ahí no va */
export function estacas(S: Malla, en: (s: number, lado: number) => V3 | null, s0: number, s1: number, cada: number, cinta: boolean, bajo = false) {
  const n = Math.max(1, Math.round((s1 - s0) / cada)), LUZ: Mat = [0.4, 0, bajo ? 0.2 : 0.9], ROJO: RGB = [0.75, 0.03, 0.02], BLANCO: RGB = [0.75, 0.74, 0.7], T: Mat = [0.6, 0, 0.06];
  for (const l of [-1, 1]) { let ant: V3 | null = null; for (let i = 0; i <= n; i++) { const p = en(s0 + ((s1 - s0) * i) / n, l); if (p) { const c = (i * 7 + l) % 5 * 0.035 - 0.07, q: V3 = [p[0] + c, p[1] + 1.15, p[2] - c]; S.tubo([p[0], p[1] - 0.3, p[2]], q, 0.075, 0.065, bajo ? 4 : 6, NARANJA, [0.5, 0, 0.1]); S.caja(q[0], q[1], q[2], 0.2, 0.22, 0.2, c * 9, [1, 0.5, 0.05], LUZ, true); if (!bajo) S.caja(p[0], p[1] - 0.05, p[2], 0.5, 0.16, 0.5, c * 9, NEGRO, HO);
    if (cinta && ant) { const k = bajo ? 4 : 10, P = (u: number, h: number): V3 => [ant![0] + (q[0] - ant![0]) * u, ant![1] + (q[1] - ant![1]) * u - 0.22 - h - 0.9 * u * (1 - u), ant![2] + (q[2] - ant![2]) * u]; for (let j = 0; j < k; j++) { const a = P(j / k, 0), b = P((j + 1) / k, 0), d = P((j + 1) / k, 0.14), e = P(j / k, 0.14), C = j % 2 ? BLANCO : ROJO; S.quad(a, b, d, e, C, T); S.quad(b, a, e, d, C, T); } } ant = q; } else ant = null; } }
}

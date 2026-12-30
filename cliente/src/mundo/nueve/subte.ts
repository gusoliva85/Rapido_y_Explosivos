// El subte debajo de la 9 de Julio: estación 9 de Julio reventada por el Obelisco y túnel de la línea D, que pasa por debajo de Plaza Lavalle y termina en el cráter de Libertad, frente al Teatro Colón (la subida, en crater.ts).
// Todo esto aparece recién cuando la SÚPER parte la avenida; hasta entonces no se dibuja.
import type { Pista, Ruta } from '../../nucleo/pista';
import { az, type Malla, type Mat, type RGB, type Sectores, type V3 } from '../geo';
import { letrero, type Pared } from '../monumentos';

const lado = (r: Ruta, i: number, l: number, y: number): V3 => [r.x[i] - r.tz[i] * l, y, r.z[i] + r.tx[i] * l];
const mezY = (r: Ruta, n: number) => { const m = Math.floor(n), k = n - m; return r.y[m] + ((r.y[m + 1] ?? r.y[m]) - r.y[m]) * k; };
const BOCA = 0.55, /** el cráter es más ancho que la calzada: los costados son taludes de escombro */ ANCHO_CRATER = 3.3, MURO = 3.7, Z_POZO = 30, techoDe = (y: number) => Math.min(-0.8, y + 7.75);
const tramos = (r: Ruta) => { const l0 = r.labio.indexOf(1); let a = l0; while (r.y[a] > -0.3) a++; let and = a; while (r.y[and] > -5.4) and++; let pozo = and; while (r.z[pozo] > Z_POZO) pozo++; const fin = r.propio.indexOf(1, r.propio.indexOf(0, r.propio.indexOf(1))); let sale = fin; while (r.y[sale] < -0.12) sale++; return { a, and, pozo, /** donde el túnel se abre en el cráter */ fin, /** donde la rampa del cráter llega a la calle */ sale }; };
/** muestras de la rampa del cráter de Libertad: dónde se abre el túnel y dónde se llega a la calle */
export const crater = (r: Ruta): [number, number] => { const t = tramos(r); return [t.fin, t.sale]; };
/** muestras de la bajada del Obelisco: dónde se corta la avenida y dónde empieza el andén */
export const bajada = (r: Ruta): [number, number] => [r.labio.indexOf(1), tramos(r).and];
const hay = (p: Pista) => p.rutas.some((r) => r.id === 'subte');
/** agujeros en el suelo, en planta: el pozo de la estación (antes de la SÚPER lo tapa el asfalto de la avenida) y el cráter de Libertad (lo tapa un pedazo de suelo suelto, ver `terreno.ts`) */
export function huecosSubte(pista: Pista): number[][] {
  if (!hay(pista)) return []; const r = pista.ruta('subte'), t = tramos(r); return [[t.a, t.pozo], [t.fin, t.sale]].map(([a, b]) => { const p: number[] = [], w = (i: number) => r.ancho[i] / 2 + (a === t.fin ? ANCHO_CRATER : BOCA); for (let i = a; i <= b; i++) { const q = lado(r, i, w(i), 0); p.push(q[0], q[2]); } for (let i = b; i >= a; i--) { const q = lado(r, i, -w(i), 0); p.push(q[0], q[2]); } return p; });
}
/** el cráter de Libertad, solo */
export const huecoCrater = (pista: Pista) => huecosSubte(pista)[1] ?? null;
export function construirSubte(pista: Pista, sol: Sectores, bajo: boolean) {
  if (!hay(pista)) return; const r = pista.ruta('subte'), t = tramos(r), H: Mat = [0.9, 0, 0, 0.4], AZ: Mat = [0.3, 0.05, 0], LISO: Mat = [0.8, 0, 0], AC: Mat = [0.35, 0.8, 0], LUZ: Mat = [0.3, 0, 0.62];
  const /** en calidad baja la luz pareja del cielo blanqueaba el piso del túnel: va más oscuro de entrada */ pb = bajo ? 0.5 : 1, BAL: RGB = [0.13 * pb, 0.125 * pb, 0.115 * pb], LOSA: RGB = [0.24 * pb, 0.235 * pb, 0.22 * pb], LOSA2: RGB = [0.2 * pb, 0.195 * pb, 0.185 * pb], G1: RGB = [0.27, 0.26, 0.245], G2: RGB = [0.2, 0.195, 0.185], TE: RGB = [0.15, 0.148, 0.14], RIEL: RGB = [0.55 * pb, 0.54 * pb, 0.52 * pb], DUR: RGB = [0.33 * pb, 0.31 * pb, 0.275 * pb], CR: RGB = [0.62, 0.58, 0.48], VER: RGB = [0.04, 0.3, 0.17], VO: RGB = [0.02, 0.12, 0.075], AM: RGB = [0.8, 0.58, 0.06], NEG: RGB = [0.02, 0.02, 0.022], TI: RGB = [0.8, 0.86, 0.9], BL: RGB = [0.75, 0.74, 0.7];
  /** 1 = estación 9 de Julio, con sus dos andenes */
  const est = (i: number) => (i >= t.and && r.z[i] > 6 ? 1 : 0), paso = 2, ini = t.a, fin = t.sale;
  const S = (i: number): Malla => sol.en(r.x[i], r.z[i]), q4 = (M: Malla, a: V3, b: V3, c: V3, d: V3, col: RGB, m: Mat, s: number) => (s > 0 ? M.quad(a, b, c, d, col, m) : M.quad(b, a, d, c, col, m));
  for (let i = ini, k = 0; i < fin; k++) {
    const j = i < t.fin ? Math.min(t.fin, i + paso) : Math.min(fin, i + paso), M = S(i), a = r.ancho[i] / 2, b = r.ancho[j] / 2, ya = r.y[i], yb = r.y[j], sube = i >= t.fin, rampa = i < t.and || sube, pozo = i < t.pozo, e = est(i), hondo = !rampa, P = (n: number, l: number, y: number) => lado(r, n, l, y), ex = hondo ? MURO : sube ? ANCHO_CRATER : BOCA, A = a + ex, B = b + ex, ta = hondo ? techoDe(ya) : 0.02, tb = hondo ? techoDe(yb) : 0.02;
    // plataforma de vía: losa con los cuatro rieles embutidos, durmientes que asoman y canaleta al medio
    if (!rampa) {
      M.quad(P(i, -A, ya), P(i, A, ya), P(j, B, yb), P(j, -B, yb), k % 5 ? LOSA : LOSA2, H);
      for (const l of [-4.85, 4.85]) { M.quad(P(i, l - 1.5, ya + 0.012), P(i, l + 1.5, ya + 0.012), P(j, l + 1.5, yb + 0.012), P(j, l - 1.5, yb + 0.012), BAL, H); for (let n = i; n < j; n += 0.5) { const m = Math.floor(n), e = n - m, sep = r.largo / (r.n - 1), y = mezY(r, n) + 0.024, D = (u: number, f: number): V3 => { const c = P(m, u, y), g = f + e * sep; return [c[0] + r.tx[m] * g, c[1], c[2] + r.tz[m] * g]; }; M.quad(D(l - 1.2, 0), D(l + 1.2, 0), D(l + 1.2, 0.34), D(l - 1.2, 0.34), (n * 14) % 11 ? DUR : LOSA2, LISO); } }
      for (const l of [-5.6, -4.1, 4.1, 5.6]) M.quad(P(i, l - 0.07, ya + 0.036), P(i, l + 0.07, ya + 0.036), P(j, l + 0.07, yb + 0.036), P(j, l - 0.07, yb + 0.036), RIEL, AC);
      if (k % 4 === 0) M.quad(P(i, -0.1, ya + 0.02), P(i, 0.1, ya + 0.02), P(j, 0.1, yb + 0.02), P(j, -0.1, yb + 0.02), AM, LISO); }
    for (const s of [-1, 1]) {
      const banda = (l0: number, h0: number, l1: number, h1: number | null, c: RGB, m: Mat) => q4(M, P(i, s * (A - l0), ya + h0), P(j, s * (B - l0), yb + h0), P(j, s * (B - l1), h1 === null ? tb : yb + h1), P(i, s * (A - l1), h1 === null ? ta : ya + h1), c, m, -s);
      if (rampa) { banda(0, -0.4, 0, null, k % 3 ? G2 : G1, H); continue; }
      const anden = e === 1;
      if (anden) { // andén: borde amarillo, piso, pared de cerámica con guarda y mural
        const W = MURO - 0.12, y = 0.95; banda(W, -0.05, W, y, G2, H); banda(W, y, W - 0.45, y, AM, LISO); banda(W - 0.45, y, 0, y, k % 2 ? [0.34, 0.31, 0.27] : [0.29, 0.265, 0.235], AZ); banda(0, y, 0, 2.1, VO, AZ); banda(0, 2.1, 0, 2.35, AM, AZ); const mu = Math.floor(k / 3); banda(0, 2.35, 0, 4.6, (k % 3 === 2 ? CR : ([[0.5, 0.2, 0.08], [0.1, 0.28, 0.4], [0.62, 0.46, 0.14], [0.14, 0.34, 0.2]] as RGB[])[mu % 4]), AZ); if (!bajo && k % 3 !== 2) { const n = az(mu, s + 4), C: RGB[] = [CR, AM, [0.6, 0.12, 0.06], TI]; for (let u = 0; u < 3; u++) { const c0 = P(i, s * (A - 0.05), ya + 2.6 + 1.5 * az(k * 3 + u, 9)), f = 0.3 + 1.2 * az(k * 5 + u, 3), w = 0.25 + 0.5 * n; const u0: V3 = [c0[0] + r.tx[i] * f, c0[1], c0[2] + r.tz[i] * f], u1: V3 = [u0[0] + r.tx[i] * w, u0[1] + 0.2 * (u - 1), u0[2] + r.tz[i] * w]; M.viga(u0, u1, 0.26, 0.26, C[(k + u) % 4], AZ); } }
        banda(0, 4.6, 0, null, CR, AZ); if (k % 6 === 3) { const c = P(i, s * (A - 1.7), ya + 0.95); M.tubo([c[0], c[1], c[2]], [c[0], ta, c[2]], 0.3, 0.3, bajo ? 6 : 10, VER, AZ); M.caja(c[0], c[1], c[2], 0.85, 0.3, 0.85, 0, CR, AZ); M.caja(c[0], ta - 0.35, c[2], 0.95, 0.35, 0.95, 0, CR, AZ, true); } if (k % 9 === 5) { const c = P(i, s * (A - 0.7), ya + 0.95), ru = Math.atan2(r.tx[i], r.tz[i]); M.caja(c[0], c[1] + 0.35, c[2], 0.5, 0.1, 2.2, ru, [0.35, 0.18, 0.07], LISO, true); M.caja(c[0], c[1], c[2], 0.3, 0.35, 1.6, ru, NEG, LISO); }
      } else { banda(0, -0.05, 0, 1.1, k % 2 ? G1 : G2, H); banda(0, 1.1, 0, null, k % 4 === 0 ? G1 : G2, H); if (!bajo) for (const h of [2.2, 2.5, 2.8]) M.viga(P(i, s * (A - 0.14), ya + h), P(j, s * (B - 0.14), yb + h), 0.08, 0.08, h === 2.5 ? [0.3, 0.05, 0.03] : NEG, LISO); if (k % 4 === 0) { M.viga(P(i, s * (A - 0.2), ya), P(i, s * (A - 0.2), ta), 0.5, 0.5, G1, H); } if (!e) { M.viga(P(i, s * (a + 0.5), ya + 0.18), P(j, s * (b + 0.5), yb + 0.18), 0.5, 0.36, G1, H); if (k % 4 === 0) M.viga(P(i, s * (a + 0.24), ya + 0.26), P(i + 1, s * (a + 0.24), ya + 0.26), 0.05, 0.12, AM, LUZ); } }
      // tubos de luz fría a los dos lados, siempre encendidos
      if (k % 2 === 0) { const l = anden ? A - 2.9 : A - 0.35, y = anden ? techoDe(ya) - 0.5 : ya + 4.6, u = P(i, s * l, y), v = P(j, s * l * (B / A), y + (yb - ya)); M.viga(u, [u[0] + (v[0] - u[0]) * 0.8, u[1] + (v[1] - u[1]) * 0.8, u[2] + (v[2] - u[2]) * 0.8], 0.16, 0.12, TI, LUZ); }
      // borde de la losa de la calle sobre el andén abierto
      if (pozo) { const o0 = a + BOCA, o1 = b + BOCA; M.quad(...((s > 0 ? [P(i, s * o0, ta), P(i, s * A, ta), P(j, s * B, tb), P(j, s * o1, tb)] : [P(i, s * A, ta), P(i, s * o0, ta), P(j, s * o1, tb), P(j, s * B, tb)]).reverse() as [V3, V3, V3, V3]), TE, H); q4(M, P(i, s * o0, ta), P(j, s * o1, tb), P(j, s * o1, -0.02), P(i, s * o0, -0.02), k % 2 ? [0.36, 0.34, 0.31] : [0.28, 0.265, 0.245], H, -s); }
    }
    if (hondo && !pozo) { // bóveda rebajada de hormigón con costillas: perfil de túnel, no de galpón
      const F: [number, number][] = [[1, -2.6], [0.93, -1.45], [0.76, -0.55], [0.5, -0.12], [0, 0], [-0.5, -0.12], [-0.76, -0.55], [-0.93, -1.45], [-1, -2.6]], cos = k % 4 === 0;
      for (let q = 0; q < 8; q++) { const [u0, h0] = F[q], [u1, h1] = F[q + 1]; M.quad(P(i, u0 * A, ta + h0), P(i, u1 * A, ta + h1), P(j, u1 * B, tb + h1), P(j, u0 * B, tb + h0), k % 4 === 2 ? G2 : TE, H); if (cos) M.viga(P(i, u0 * (A - 0.1), ta + h0 - 0.14), P(i, u1 * (A - 0.1), ta + h1 - 0.14), 0.55, 0.42, G1, H); } if (k % 2 === 0) for (const l of [-3, 3]) { const u = P(i, l, ta - 0.6), v = P(j, l, tb - 0.6); M.viga(u, [u[0] + (v[0] - u[0]) * 0.6, u[1] + (v[1] - u[1]) * 0.6, u[2] + (v[2] - u[2]) * 0.6], 0.2, 0.12, TI, LUZ); } }
    i = j;
  }
  // frente de la boca y pared del fondo, donde la rampa se ensancha a la estación
  for (const i of [t.pozo, t.fin]) { const M = S(i), a = r.ancho[i] / 2 + MURO, y = techoDe(r.y[i]); M.viga([...lado(r, i, -a, y + 0.4)] as V3, lado(r, i, a, y + 0.4), 1, 1.2, [0.4, 0.38, 0.35], H); for (let l = -a; l < a; l += 1.6) { const u = lado(r, i, l, y - 0.12), v = lado(r, i, l + 0.8, y - 0.12); M.viga(u, v, 0.24, 0.24, AM, LISO); } }
  for (const [i, sg] of [[t.and, 1], [t.fin, 1]] as [number, number][]) for (const s of [-1, 1]) { const M = S(i), w0 = r.ancho[i] / 2 + (i === t.fin ? ANCHO_CRATER : BOCA), w1 = r.ancho[i] / 2 + MURO, y0 = r.y[i] - 0.3, y1 = 0; q4(M, lado(r, i, s * w0, y0), lado(r, i, s * w1, y0), lado(r, i, s * w1, y1), lado(r, i, s * w0, y1), G1, H, s * sg); q4(M, lado(r, i, s * w0, y0), lado(r, i, s * w1, y0), lado(r, i, s * w1, y1), lado(r, i, s * w0, y1), G1, H, -s * sg); }
  // nombres de las estaciones, en verde línea D, y salidas
  const cartel = (i: number, s: number, txt: string, e = 1) => { const M = S(i), A = r.ancho[i] / 2 + MURO - 0.08, y = r.y[i] + (e > 1 ? 2.7 : 3.4), w = 5.2 * e, Q: Pared = (u, h, q) => { const p = lado(r, i, s * (A - (e > 1 ? 0.75 : 0.1) - q), h), d = s > 0 ? -1 : 1; return [p[0] + r.tx[i] * u * d, p[1], p[2] + r.tz[i] * u * d]; }; M.quad(Q(-w / 2, y - 0.55 * e, 0), Q(w / 2, y - 0.55 * e, 0), Q(w / 2, y + 0.55 * e, 0), Q(-w / 2, y + 0.55 * e, 0), e > 1 ? [0.5, 0.02, 0.02] : VER, [0.4, 0, 0.1]); letrero(M, Q, txt, y - 0.24 * e, 0.5 * e, 0.085 * e, 0.01, 0.05, BL, [0.4, 0, 0.45]); };
  for (let i = t.and + 8; i < t.pozo - 4; i += 20) for (const s of [-1, 1]) cartel(i, s, '9 DE JULIO'); for (const i of [t.fin - 74, t.fin - 44, t.fin - 16]) for (const s of [-1, 1]) cartel(i, s, 'SALIDA', 1.7); for (const s of [-1, 1]) for (const i of [t.pozo + 60, t.pozo + 120]) cartel(i, s, 'TRIBUNALES', 1.2);
  // coche de la línea D parado en la vía muerta, saliendo de la estación: da escala y se reconoce de un vistazo
  for (let c = 0; c < 2; c++) { const q = t.pozo + 9 + c * 8, M = S(q), ru = Math.atan2(r.tx[q], r.tz[q]), p = lado(r, q, -(r.ancho[q] / 2 + 2.05), r.y[q]); M.caja(p[0], p[1] + 0.75, p[2], 2.45, 2.75, 14.6, ru, [0.72, 0.7, 0.64], [0.35, 0.25, 0], true); M.caja(p[0], p[1] + 1.05, p[2], 2.5, 0.45, 14.62, ru, VER, AZ); M.caja(p[0], p[1] + 2.0, p[2], 2.51, 0.85, 12.8, ru, [0.95, 0.85, 0.6], [0.2, 0, 0.28]); M.caja(p[0], p[1] + 0.3, p[2], 2, 0.5, 12, ru, NEG, LISO); M.caja(p[0], p[1] + 3.5, p[2], 1.9, 0.25, 13.4, ru, G1, H); for (let z = -5.6; z < 6; z += 2.8) M.caja(p[0] + Math.sin(ru) * z, p[1] + 1, p[2] + Math.cos(ru) * z, 2.54, 2.1, 0.5, ru, [0.6, 0.6, 0.58], AZ); }
}

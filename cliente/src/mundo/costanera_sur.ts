// La Costanera Sur de verdad: la avenida con su cordón, el paseo viejo de baldosas con balaustrada, la escalera del monumento a Luis Viale y la plaza del Acceso Brasil.
// Acá la pista SALE de la calle (regla 141): cordón, vereda, escalera y reja. Nada de esto es carretera. Trazas reales de OpenStreetMap.
import type { Pista } from '../nucleo/pista';
import { az, type Malla, type Mat, type RGB, type Sectores, type V3 } from './geo';
import { marco } from './hitos';
import { PUENTECITO } from './reserva_paseo';
import type { Mapa } from './terreno';

/** Giralt y Achával Rodríguez, la avenida de los carritos */
export const AVENIDA: [number, number][] = [[361, 124], [365, 143], [366, 152], [363, 168], [361, 183], [362, 200], [368, 218], [379, 235], [388, 250], [397, 270], [434, 397], [488, 583], [509, 652], [533, 738], [542, 773], [540, 794], [531, 819], [532, 846]];
const MEDIA = 7.4;
/** muro viejo de la costanera, hoy el borde de la laguna */
const MURO: [number, number][][] = [[[384, 104], [399, 162], [403, 179], [404, 194]], [[415, 220], [563, 743]]];
/** dónde sube y baja cada cosa sobre la pista: cordón de entrada, pie de la escalera, cordón de salida */
const SUBE: [number, number] = [383.4, 212.9], PIE: [number, number] = [390.7, 208.9], BALCON: [number, number] = [410.8, 200], FIN: [number, number] = [703.8, 763], BAJA: [number, number] = [546.6, 827];
const PIEDRA: RGB = [0.5, 0.47, 0.41], CLARA: RGB = [0.6, 0.57, 0.5], MP: Mat = [0.85, 0, 0, 0.4], CORDON: RGB = [0.52, 0.5, 0.46], BLANCA: RGB = [0.62, 0.6, 0.55], AMAR: RGB = [0.66, 0.42, 0.055], RAYA: Mat = [0.7, 0, 0], FUNDI: RGB = [0.03, 0.06, 0.045], BRONCE: RGB = [0.13, 0.115, 0.06], MB: Mat = [0.4, 0.75, 0], T: RGB = [0.25, 0.155, 0.085], T2: RGB = [0.33, 0.22, 0.12], W: Mat = [0.85, 0, 0, 0.8];

interface Lugar { solido: Sectores; pista: Pista; mapa: Mapa; bajo: boolean; luces: number[]; oc: { ocupar(x: number, z: number, r: number): void } }

/** puntos cada `paso` metros sobre una línea quebrada, con su rumbo */
export function andar(L: [number, number][], paso: number) { const o: { x: number; z: number; tx: number; tz: number }[] = []; let resto = 0; for (let i = 0; i < L.length - 1; i++) { const [a, b] = L[i], [c, d] = L[i + 1], l = Math.hypot(c - a, d - b), tx = (c - a) / l, tz = (d - b) / l; let u = resto; for (; u < l; u += paso) o.push({ x: a + tx * u, z: b + tz * u, tx, tz }); resto = u - l; } return o; }

export function costaneraSur(o: Lugar) {
  const { pista } = o, sSube = pista.sDe(...SUBE), sPie = pista.sDe(...PIE), sBal = pista.sDe(...BALCON), sFin = pista.sDe(...FIN), sBaja = pista.sDe(...BAJA);
  /** lejos de la calzada de cualquier ruta */
  const afuera = (x: number, z: number, g: number) => pista.rutas.every((r) => { for (let i = 0; i < r.n; i++) if ((r.x[i] - x) ** 2 + (r.z[i] - z) ** 2 < (r.ancho[i] / 2 + g) ** 2) return false; return true; });
  const en = (s: number, l: number, h = 0): V3 => { const p = pista.punto(s, l); return [p.x, p.y + h, p.z]; };

  // ---- la avenida: cordones, rayas y doble amarilla, cortadas donde pasa la pista ----
  const av = andar(AVENIDA, 2); for (let i = 0; i + 1 < av.length; i++) {
    const A = av[i], B = av[i + 1], ru = Math.atan2(A.tx, A.tz), at = (p: typeof A, l: number): [number, number] => [p.x - p.tz * l, p.z + p.tx * l], S = o.solido.en(A.x, A.z);
    for (const l of [-1, 1]) { const [x, z] = at(A, l * MEDIA), [u, w] = at(B, l * MEDIA); if (afuera(x, z, 0.8) && afuera(u, w, 0.8)) S.caja((x + u) / 2, -0.06, (z + w) / 2, 0.42, 0.22, 2.06, Math.atan2(u - x, w - z), CORDON, MP); }
    const raya = (l: number, w: number, c: RGB) => { const [a, b] = at(A, l - w), [d, e] = at(A, l + w), [f, g] = at(B, l + w), [h, k] = at(B, l - w); S.quad([h, 0.03, k], [f, 0.03, g], [d, 0.03, e], [a, 0.03, b], c, RAYA); };
    for (const l of [-0.17, 0.17]) raya(l, 0.07, AMAR); if (i % 4 < 2) for (const l of [-1, 1]) raya(l * 3.7, 0.075, BLANCA); void ru;
  }
  // ---- balaustrada del paseo viejo, sobre la laguna ----
  /** la misma baranda sigue por la Costanera norte, contra la Reserva */ const norte: [number, number][] = []; for (let s = pista.sDe(25, -1050), b = pista.sDe(100, -560); s < b; s += 14) { const q = pista.punto(s, -(pista.muestra(s).ancho / 2 + 14)); norte.push([q.x, q.z]); }
  for (const L of [...MURO, norte]) { const p = andar(L, 2); for (let i = 0; i + 1 < p.length; i++) { const A = p[i], B = p[i + 1], x = (A.x + B.x) / 2, z = (A.z + B.z) / 2; if (!afuera(x, z, 4.6)) continue; const S = o.solido.en(A.x, A.z), ru = Math.atan2(B.x - A.x, B.z - A.z), l = Math.hypot(B.x - A.x, B.z - A.z) + 0.02; S.caja(x, -0.3, z, 0.5, 0.62, l, ru, PIEDRA, MP); S.caja(x, 0.9, z, 0.52, 0.16, l, ru, CLARA, MP, true); if (i % 5 === 0) S.caja(A.x, -0.3, A.z, 0.72, 1.52, 0.72, ru, CLARA, MP); if (!o.bajo) for (const u of [0.2, 0.5, 0.8]) S.caja(A.x + (B.x - A.x) * u, 0.32, A.z + (B.z - A.z) * u, 0.2, 0.58, 0.2, ru, PIEDRA, MP); } }
  // arboleda del paseo: tipas en fila entre la avenida y la baranda
  for (const p of andar([[424, 283], [560, 765]], 15)) if (afuera(p.x, p.z, 7)) o.mapa.arboles.push(Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10);

  // el paseo viejo que se usa de salida: árboles a los dos lados, bancos de cemento y faroles de fundición
  for (let s = sFin + 16, n = 0; s < sBaja - 22; s += 11, n++) for (const l of [-1, 1]) { const w = pista.muestra(s).ancho / 2, t = pista.punto(s, l * (w + 6.5)); if (afuera(t.x, t.z, 5)) o.mapa.arboles.push(Math.round(t.x * 10) / 10, Math.round(t.z * 10) / 10); const q = pista.punto(s + 5.5, l * (w + 2.4)), S = o.solido.en(q.x, q.z), P = marco(q.x, q.y, q.z, q.rumbo); if (!afuera(q.x, q.z, 1.6)) continue; if (n % 2) { S.tubo(P(0, -0.1, 0), P(0, 0.7, 0), 0.22, 0.14, 8, FUNDI, MB); S.tubo(P(0, 0.7, 0), P(0, 3.6, 0), 0.08, 0.06, 7, FUNDI, MB); S.tubo(P(0, 3.6, 0), P(0, 4.15, 0), 0.14, 0.24, 6, [1, 0.86, 0.6], [0.3, 0, 0.9]); S.tubo(P(0, 4.15, 0), P(0, 4.45, 0), 0.3, 0.03, 6, FUNDI, MB); o.luces.push(q.x, q.z, 11); } else { S.caja(...P(0, 0, 0), 0.55, 0.42, 2.2, q.rumbo, CLARA, MP); S.caja(...P(0, 0.42, l * 0.28), 0.12, 0.5, 2.2, q.rumbo, CLARA, MP, true); } }

  // ---- lo que las ruedas pisan: cordón, faldones de la vereda y la escalera ----
  const faldon = (a: number, b: number) => { for (let s = a; s < b; s += 2) for (const l of [-1, 1]) { const e = Math.min(b, s + 2), w0 = pista.muestra(s).ancho / 2 + 3.3, w1 = pista.muestra(e).ancho / 2 + 3.3, A = en(s, l * w0), B = en(e, l * w1); if (A[1] < 0.03 && B[1] < 0.03) continue; const S = o.solido.en(A[0], A[2]), a0: V3 = [A[0], -0.4, A[2]], b0: V3 = [B[0], -0.4, B[2]]; if (l > 0) S.quad(b0, a0, A, B, PIEDRA, MP); else S.quad(a0, b0, B, A, PIEDRA, MP); } };
  faldon(sSube - 3, sBal + 1); faldon(sFin - 1, sBaja + 4);
  for (const s of [sSube - 0.4, sBaja + 0.4]) { const p = pista.punto(s, 0), S = o.solido.en(p.x, p.z), w = p.m.ancho + 6.6; for (let l = -w / 2 + 0.6; l < w / 2; l += 1.2) S.caja(...en(s, l, -p.y - 0.2), 1.17, 0.365, 0.42, p.rumbo, az(Math.round(l * 3), 2) < 0.5 ? CORDON : CLARA, MP); }
  { const N = 6, L = 7.6; for (let k = 0; k < N; k++) { const s = sPie + ((k + 0.5) * L) / N, p = pista.punto(s, 0), S = o.solido.en(p.x, p.z), y = pista.muestra(sPie + ((k + 1) * L) / N).y, w = p.m.ancho + 6.4; S.caja(p.x, -0.3, p.z, w, y + 0.32, L / N + 0.03, p.rumbo, k % 2 ? CLARA : PIEDRA, MP); S.caja(...en(sPie + (k * L) / N + 0.03, 0, -pista.muestra(sPie + (k * L) / N).y + y - 0.04), w, 0.065, 0.09, p.rumbo, [0.3, 0.28, 0.24], MP); }
    // pedestales con copón y farol a los lados de la escalera
    for (const l of [-1, 1]) for (const d of [-0.6, L + 0.6]) { const s = sPie + d, w = pista.muestra(s).ancho / 2 + 2.3, q = pista.punto(s, l * w), S = o.solido.en(q.x, q.z), P = marco(q.x, 0, q.z, q.rumbo); S.caja(q.x, -0.2, q.z, 1.3, q.y + 1.5, 1.3, q.rumbo, PIEDRA, MP); S.caja(q.x, q.y + 1.3, q.z, 1.55, 0.18, 1.55, q.rumbo, CLARA, MP, true); const y = q.y + 1.48; if (d > 0) { S.tubo(P(0, y, 0), P(0, y + 0.35, 0), 0.34, 0.16, 10, CLARA, MP); S.tubo(P(0, y + 0.35, 0), P(0, y + 0.95, 0), 0.18, 0.62, 10, CLARA, MP); S.tubo(P(0, y + 0.95, 0), P(0, y + 1.02, 0), 0.68, 0.68, 10, CLARA, MP, true); } else { S.tubo(P(0, y, 0), P(0, y + 3.1, 0), 0.11, 0.07, 7, [0.03, 0.06, 0.045], MB); for (const u of [-0.42, 0.42]) S.tubo(P(u, y + 2.9, 0), P(u, y + 3.35, 0), 0.2, 0.2, 8, [1, 0.86, 0.6], [0.3, 0, 0.9], true); S.tubo(P(-0.42, y + 2.85, 0), P(0.42, y + 2.85, 0), 0.04, 0.04, 5, [0.03, 0.06, 0.045], MB); o.luces.push(q.x, q.z, 12); } } }

  // ---- monumento a Luis Viale: de pie sobre las rocas, con el salvavidas en la mano ----
  { const q = pista.punto(sPie + 7, -(pista.muestra(sPie + 7).ancho / 2 + 6.6)), S = o.solido.en(q.x, q.z), ru = q.rumbo + 0.5, P = marco(q.x, 0, q.z, ru); o.oc.ocupar(q.x, q.z, 4); S.caja(q.x, -0.2, q.z, 4.6, 0.6, 4.6, ru, PIEDRA, MP); S.caja(q.x, 0.4, q.z, 3.4, 0.5, 3.4, ru, CLARA, MP); S.caja(q.x, 0.9, q.z, 2.1, 2.5, 2.1, ru, PIEDRA, MP); S.caja(q.x, 3.4, q.z, 2.5, 0.25, 2.5, ru, CLARA, MP, true); figura(S, P, 3.65, 1.55); const c = P(1.0, 6.3, 1.25), n = o.bajo ? 8 : 14; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, f = (t: number): V3 => { const r = P(1.0 + 0, 6.3 + Math.sin(t) * 0.55, 1.25 + Math.cos(t) * 0.55); return r; }; S.tubo(f(a), f(b), 0.14, 0.14, 6, BRONCE, MB); } void c; }
  // ---- monumento al Plus Ultra: columna con el hidroavionista alado, de frente al salir del puentecito ----
  { const [x, z] = [712.5, 790], S = o.solido.en(x, z), ru = Math.PI, P = marco(x, 0, z, ru); o.oc.ocupar(x, z, 5); for (let k = 0; k < 3; k++) S.caja(x, -0.2 + k * 0.35, z, 7 - k * 1.3, 0.55, 7 - k * 1.3, ru, k % 2 ? CLARA : PIEDRA, MP); S.caja(x, 0.9, z, 2.4, 2.2, 2.4, ru, PIEDRA, MP); S.caja(x, 3.1, z, 2.8, 0.3, 2.8, ru, CLARA, MP, true); S.caja(x, 3.4, z, 1.5, 7.6, 1.5, ru, CLARA, MP); S.caja(x, 11, z, 1.9, 0.35, 1.9, ru, PIEDRA, MP, true); figura(S, P, 11.35, 1.5); for (const l of [-1, 1]) for (let k = 0; k < 4; k++) { const a = P(-0.15, 13.6 - k * 0.22, l * 0.25), b = P(-0.5, 15.2 - k * 0.75, l * (2.5 - k * 0.25)), d = P(-0.5, 14.7 - k * 0.75, l * (2.4 - k * 0.3)), e = P(-0.15, 13.3 - k * 0.22, l * 0.25); S.quad(a, b, d, e, BRONCE, MB); S.quad(b, a, e, d, BRONCE, MB); } o.luces.push(x, z, 14); }

  // ---- el puentecito de madera del Acceso Brasil: cerchas a los costados y zanjón abajo ----
  { const a = pista.sDe(...PUENTECITO[0]) + 2, b = pista.sDe(...PUENTECITO[1]) - 2, N = 7; for (const l of [-1, 1]) for (let k = 0; k < N; k++) { const s0 = a + ((b - a) * k) / N, s1 = a + ((b - a) * (k + 1)) / N, f = (s: number, h: number): V3 => en(s, l * (pista.muestra(s).ancho / 2 + 1.1), h), S = o.solido.en(...(([x, , z]) => [x, z] as [number, number])(f(s0, 0))); const alto = (k2: number) => 1.5 + 1.5 * Math.sin((Math.PI * k2) / N); S.viga(f(s0, alto(k)), f(s1, alto(k + 1)), 0.26, 0.24, T2, W); S.viga(f(s0, 0.05), f(s1, 0.05), 0.28, 0.28, T, W); S.viga(f(s0, -0.2), f(s0, alto(k)), 0.24, 0.24, T, W); if (k === N - 1) S.viga(f(s1, -0.2), f(s1, alto(k + 1)), 0.24, 0.24, T, W); S.viga(k < N / 2 ? f(s0, 0.1) : f(s0, alto(k)), k < N / 2 ? f(s1, alto(k + 1)) : f(s1, 0.1), 0.16, 0.16, T2, W); } }
}
/** figura humana de bronce, de pie: `y` es donde pisa y `k` el tamaño */
function figura(S: Malla, P: (u: number, h: number, l: number) => V3, y: number, k: number) {
  const Q = (u: number, h: number, l: number) => P(u * k, y + h * k, l * k), t = (a: V3, b: V3, r0: number, r1: number) => S.tubo(a, b, r0 * k, r1 * k, 8, BRONCE, MB, true); for (const l of [-1, 1]) { t(Q(l * 0.12, 0, l * 0.13), Q(0, 0.86, l * 0.1), 0.08, 0.12); t(Q(0.02, 1.4, l * 0.2), Q(l > 0 ? 0.42 : -0.05, l > 0 ? 1.55 : 0.95, l * (l > 0 ? 0.55 : 0.36)), 0.07, 0.05); } t(Q(0, 0.82, 0), Q(0, 1.42, 0), 0.17, 0.22); t(Q(0, 1.42, 0), Q(0, 1.54, 0), 0.2, 0.07); t(Q(0, 1.54, 0), Q(0.02, 1.8, 0), 0.1, 0.1); t(Q(-0.1, 0.55, 0), Q(-0.06, 1.35, 0), 0.26, 0.2);
}

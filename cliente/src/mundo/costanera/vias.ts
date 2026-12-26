// Vías reales del mapa y trenes viejos arriba: sirve para la playa abandonada de Retiro y para la del puerto.
import { az, type RGB, type V3 } from '../geo';
import { type Chapa, coche, corr, diesel, L_VAGON, laminas, trocha, vagon } from '../nueve/ferro';
import type { Obra } from '../nueve/nueve';
import { bl, muro, type Pared } from '../nueve/piezas';
import { type Barrio, grafiti, tin } from './lamina';

/** tramos rectos [ax, az, bx, bz, largo] de las vías que caen en la zona pedida */
export function tramosDe(o: Obra, en: (x: number, z: number) => boolean) { const R: { a: [number, number]; b: [number, number]; L: number; via: number }[] = []; (o.mapa.vias ?? []).forEach((v, k) => { for (let i = 0; i + 3 < v.length; i += 2) { const L = Math.hypot(v[i + 2] - v[i], v[i + 3] - v[i + 1]); if (L < 3 || !(en(v[i], v[i + 1]) || en(v[i + 2], v[i + 3]))) continue; R.push({ a: [v[i], v[i + 1]], b: [v[i + 2], v[i + 3]], L, via: k }); } }); return R; }
/** tiende las vías a la vista de la pista; muertas = rieles oxidados, con tramos que faltan */
export function tender(o: Obra, T: ReturnType<typeof tramosDe>, muertas: boolean, lejos = 95) {
  const J = laminas(o), RI: RGB = muertas ? [0.16, 0.07, 0.035] : [0.34, 0.3, 0.27]; let n = 0;
  for (const t of T) { const m = Math.ceil(t.L / 16); for (let i = 0; i < m; i++) { const p = (k: number): V3 => [t.a[0] + ((t.b[0] - t.a[0]) * k) / m, 0, t.a[1] + ((t.b[1] - t.a[1]) * k) / m], u = p(i), v = p(i + 1), c = corr(o, (u[0] + v[0]) / 2, (u[2] + v[2]) / 2); if (c > lejos || corr(o, u[0], u[2]) < 3.6 || corr(o, v[0], v[2]) < 3.6 || c < 3.6 || (o.oc.en((u[0] + v[0]) / 2, (u[2] + v[2]) / 2) & 1 && !muertas)) continue; if (muertas && az(t.via * 7 + i, 4) < 0.12) continue; n++; trocha(J.playa.en(u[0], u[2]), u, v, 0.05); if (c < 45 || !o.bajo) { const w = muro(u[0], u[2], v[0], v[2]), S = o.solido.en(u[0], u[2]); for (const e of [-0.78, 0.78]) bl(S, w.Q, 0, w.L, 0.05, 0.24, e - 0.06, e + 0.06, RI, muertas ? [0.85, 0.2, 0] : [0.3, 0.8, 0]); } } } return n;
}
/** marco de un vehículo entre dos puntos: t cruzado a la vía, q hacia adelante; ocupa de q = 0 hacia atrás */
export const marcoVia = (a: V3, b: V3): Pared => { const d = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, tx = (b[0] - a[0]) / d, tz = (b[2] - a[2]) / d; return (t, y, q) => [a[0] - tz * t - tx * q, a[1] + y, a[2] + tx * t - tz * q]; };
const oxidar = (C: Chapa, desde: number, c: RGB) => { for (let i = desde; i < C.tin.length; i += 4) for (let k = 0; k < 3; k++) C.tin[i + k] = Math.min(1, C.tin[i + k] * c[k]); };
const OXIDO: RGB[] = [[0.62, 0.32, 0.2], [0.5, 0.36, 0.28], [0.66, 0.42, 0.3], [0.45, 0.4, 0.36]], CARGA: RGB[] = [[0.3, 0.075, 0.04], [0.23, 0.17, 0.1], [0.4, 0.38, 0.33], [0.09, 0.19, 0.12]];
/** un vehículo: 0 cubierto, 1 tolva, 2 tanque, 3 chata con contenedores, v coche de madera, e eléctrico, d diésel. `viejo` lo oxida y lo llena de pintadas */
export function vehiculo(o: Obra, H: Barrio, k: string, a: V3, b: V3, n: number, viejo: boolean) {
  const J = laminas(o), G = marcoVia(a, b), C = J.playa.en(a[0], a[2]), t0 = C.tin.length, L = largoDe(k); if (k === 'v') coche(C, G, 0, n, 1); else if (k === 'e') coche(C, G, n % 3 === 0 ? 1 : 0, n); else if (k === 'd') diesel(C, G); else vagon(C, G, +k, CARGA[n % 4], n);
  if (!viejo) return; oxidar(C, t0, OXIDO[n % 4]); const F = H.fino.en(a[0], a[2]), W = k === 'v' || k === 'e' ? 1.47 : k === 'd' ? 1.52 : 1.47; if (k === '2' || k === '3') return;
  for (const s of [-1, 1]) for (let j = 0; j < (L > 15 ? 3 : 2); j++) { const r = az(n * 13 + j, s + 5); if (r < 0.3) continue; const g = (r * 97 * 12) % 12 | 0, w = g < 4 ? 5.6 : 3.2, h = g < 4 ? 2.1 : 1.6, q0 = -0.8 - (j * (L - 1.6)) / (L > 15 ? 3 : 2) - r * 0.6, y0 = k === 'd' ? 1.7 : 1.25, z = grafiti(g), A = G(s * W, y0, q0), D = G(s * W, y0, q0 - w), U = (p: V3): V3 => [p[0], p[1] + h, p[2]]; if (-q0 + w > L - 0.7) continue; if (s > 0) F.quad(A, D, U(D), U(A), z, { c: tin(0.95) }); else F.quad(D, A, U(A), U(D), z, { c: tin(0.95) }); }
}
export const largoDe = (k: string) => (k === 'v' || k === 'e' ? 22.7 : k === 'd' ? 16 : L_VAGON);
/** formaciones paradas sobre las vías, donde no molestan: `que` da el tipo según un número al azar */
export function formar(o: Obra, H: Barrio, T: ReturnType<typeof tramosDe>, viejo: boolean, dens: number, que: (r: number) => string, cerca = 2.6, lejos = 62) {
  const puestos: [number, number][] = []; let n = 0; const D = o.def.detonadores, despues = new Map<number, number>();
  for (const [q, t] of T.entries()) { let s = despues.get(t.via) ?? az(q, 3) * 8; const p = (u: number): V3 => [t.a[0] + ((t.b[0] - t.a[0]) * u) / t.L, 0.24 - 0.24, t.a[1] + ((t.b[1] - t.a[1]) * u) / t.L]; let tipo = que(az(t.via, 11)), hay = az(t.via * 3 + q, 12) < dens;
    while (s < t.L) { const k = tipo, l = largoDe(k); if (s + l > t.L) break; const a = p(s), b = p(s + l), m = p(s + l / 2); n++; if (az(n, 17) < 0.2) { hay = az(n, 18) < dens; tipo = que(az(n, 19)); }
      const c = Math.min(corr(o, a[0], a[2]), corr(o, b[0], b[2]), corr(o, m[0], m[2])); if (hay && c > cerca + 0.9 && c < lejos && !puestos.some(([x, z]) => Math.hypot(x - m[0], z - m[2]) < 9 && Math.abs((x - m[0]) * (b[2] - a[2]) - (z - m[2]) * (b[0] - a[0])) / l < 3.4) && !D.some((d) => Math.hypot(d.x - m[0], d.z - m[2]) < 15 + l / 2) && !(o.oc.en(a[0], a[2]) & 1 || o.oc.en(m[0], m[2]) & 1 || o.oc.en(b[0], b[2]) & 1)) { vehiculo(o, H, k, a, b, n, viejo); puestos.push([m[0], m[2]]); for (let u = 0; u <= l; u += 2) { const v = p(s + u); o.oc.ocupar(v[0], v[2], 2); } } s += l; } despues.set(t.via, 0); }
  return puestos.length;
}

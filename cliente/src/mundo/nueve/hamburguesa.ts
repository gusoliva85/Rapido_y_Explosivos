// La hamburguesería de Corrientes y Carlos Pellegrini, en la ochava donde se dobla hacia el Obelisco: dos plantas vidriadas en la base del viejo edificio de la joyería (1907, esquina redonda, cúpula con reloj).
// Marca inventada: WALICHO, con un doble arco propio en forma de W. Medido sobre fotos de la esquina real.
import type { Obra } from './nueve';
import { type Mat, type RGB, type V3 } from '../geo';
import { Locales, SITIO } from './locales';
import { bl, bola, C_VIDRIO, domo, letrero, MATE, METAL, muro, type Pared, piedra, PINTADO, pl, REVOQUE, revolucion, techo, vano, VIDRIO } from './piezas';

/** huellas del mapa que reemplaza este edificio */
export const propios: string[] = ['hamburguesa'];

const ROJO: RGB = [0.62, 0.018, 0.012], AMA: RGB = [0.95, 0.5, 0.015], CRE: RGB = [0.58, 0.54, 0.45], ACE: RGB = [0.5, 0.5, 0.49], LUZ: Mat = [0.35, 0, 0.2], P0 = piedra(0, 0.12), PF = piedra(0, 0.2);
/** norte, oeste, sur y este del lote; radio y centro de la esquina redonda */
const N = 30.4, O = 60, S0 = 52.8, E = 88.3, R = 7, CX = O + R, CZ = S0 - R;

export function hamburguesa(o: Obra) {
  let hay = false; for (const e of o.mapa.edificios) { const n = e.p.length / 2; let x = 0, z = 0; for (let i = 0; i < e.p.length; i += 2) { x += e.p[i] / n; z += e.p[i + 1] / n; } if (x > 66 && x < 84 && z > 30 && z < 53) { e.k = 'hamburguesa'; hay = true; } } if (!hay) return;
  const { bajo } = o, S = o.solido.en(72, 45), M = o.solido.medio(72, 45), LO = new Locales(o, 'hamburguesa'), oeste = muro(O, N, O, CZ), sur = muro(CX, S0, E, S0), n = bajo ? 5 : 8;
  /** punto del arco de la esquina: a de 0 (oeste) a 1 (sur) */
  const arco = (a: number, r: number, y: number): V3 => { const t = (a * Math.PI) / 2; return [CX - Math.cos(t) * r, y, CZ + Math.sin(t) * r]; }, curva = (y0: number, y1: number, r: number, c: RGB, m: Mat, s = S) => revolucion(s, CX, CZ, [[r, y0], [r, y1]], n, c, m, -Math.PI / 2, Math.PI / 2), tang = (a: number, r: number): Pared => { const p = arco(a, r, 0), t = (a * Math.PI) / 2, tx = Math.sin(t), tz = Math.cos(t); return (u, y, q) => [p[0] + tx * u - tz * q, y, p[2] + tz * u + tx * q]; };
  /** banda corrida por los tres frentes, sobresaliendo q */
  const banda = (y0: number, y1: number, q: number, c: RGB, m: Mat) => { bl(S, oeste.Q, 0, oeste.L, y0, y1, 0, q, c, m); bl(S, sur.Q, 0, sur.L, y0, y1, 0, q, c, m); revolucion(S, CX, CZ, [[R - 0.1, y0], [R + q, y0], [R + q, y1], [R - 0.1, y1]], n, c, m, -Math.PI / 2, Math.PI / 2); };
  const planta: number[] = [O, N, O, CZ]; for (let i = 1; i < n; i++) { const p = arco(i / n, R, 0); planta.push(p[0], p[2]); } planta.push(CX, S0, E, S0, E, N);

  // ---------- las dos plantas del local: piso, cielorraso, mostrador con menús y salón ----------
  const Y1 = 3.75, Y2 = 6.05, Y3 = 9.7, FX = CX + 0.4, FZ = CZ + 0.2, norte = muro(FX, FZ, E, FZ), este = muro(FX, N, FX, FZ);
  for (const [y0, y1, a, b] of [[0.14, Y1, 'burger', 'salon'], [Y2, Y3, 'salon', 'salon']] as const) {
    techo(S, planta, y0, y0 < 1 ? [0.42, 0.34, 0.24] : [0.36, 0.2, 0.12], [0.35, 0.1, 0]); LO.fondo(norte.Q, 0, norte.L, y0, y1, 0, a, 0.8); LO.fondo(este.Q, 0, este.L, y0, y1, 0, b, 0.75);
    for (const [c0, c1, d0, d1] of [[O, CX, N, CZ], [CX, E, CZ, S0]]) for (let i = 0; i < 3; i++) { const u = (k: number) => (c1 === E ? c0 + ((c1 - c0) * k) / 3 : c0), v = (k: number) => (c1 === E ? d0 : d0 + ((d1 - d0) * k) / 3), x0 = u(i), x1 = c1 === E ? u(i + 1) : c1, z0 = v(i), z1 = c1 === E ? d1 : v(i + 1); LO.cara([x0, y1 - 0.02, z0], [x1, y1 - 0.02, z0], [x1, y1 - 0.02, z1], [x0, y1 - 0.02, z1], SITIO.techo, 0.95); }
    for (let i = 0; i < n; i++) { const p = arco(i / n, R, y1 - 0.02), q = arco((i + 1) / n, R, y1 - 0.02), c: V3 = [CX, y1 - 0.02, CZ]; S.quad(c, q, p, p, [0.75, 0.62, 0.4], [0.5, 0, 0.12]); }
    pl(S, muro(E, FZ, E, S0).Q, 0, S0 - FZ, y0, y1, 0.02, [0.62, 0.3, 0.03], [0.5, 0, 0.1]); pl(S, muro(O, N, FX, N).Q, 0, FX - O, y0, y1, 0.02, [0.62, 0.3, 0.03], [0.5, 0, 0.1]);
    // mesas amarillas con butacas rojas, contra el vidrio
    const mesas: [number, number, number][] = []; for (let x = 70; x < 86.5; x += bajo ? 5.4 : 2.9) if (y0 > 1 || Math.abs(x - 78) > 1.8) mesas.push([x, S0 - 2, 0]); for (let z = N + 2.4; z < CZ; z += bajo ? 5.4 : 2.9) mesas.push([O + 2, z, Math.PI / 2]); for (const a of [0.25, 0.75]) { const p = arco(a, R - 2.2, 0); mesas.push([p[0], p[2], a * 1.57 + 1.57]); }
    for (const [x, z, ru] of mesas) { const s = Math.sin(ru), c = Math.cos(ru); M.caja(x, y0 + 0.72, z, 0.85, 0.06, 0.85, ru, AMA, [0.35, 0, 0.06], true); M.caja(x, y0, z, 0.1, 0.72, 0.1, ru, [0.1, 0.1, 0.1], METAL); for (const g of [-1, 1]) { const u = g * 0.92, w = g * 1.18; M.caja(x + c * u, y0, z - s * u, 0.5, 0.45, 0.95, ru, ROJO, [0.45, 0, 0.03]); M.caja(x + c * w, y0 + 0.45, z - s * w, 0.12, 0.62, 0.95, ru, ROJO, [0.45, 0, 0.03]); } if (!bajo) { M.caja(x, y0 + 0.78, z, 0.42, 0.02, 0.3, ru, ROJO, MATE); M.caja(x - 0.08, y0 + 0.8, z, 0.12, 0.2, 0.12, ru, [0.7, 0.68, 0.62], MATE); } }
    // carpintería y vidrio
    for (const w of [oeste, sur]) { const k = Math.round(w.L / 2.5); for (let i = 0; i <= k; i++) { const t = Math.max(0.09, Math.min(w.L - 0.09, (w.L * i) / k)), g = i % 3 ? 0.05 : 0.09; bl(M, w.Q, t - g, t + g, y0, y1, -0.12, 0.03, i % 3 ? ACE : ROJO, METAL); } LO.vidrio(w.Q, 0, w.L, y0, y1, 0); bl(M, w.Q, 0, w.L, y0, y0 + 0.24, -0.12, 0.03, ROJO, PINTADO); } for (let i = 1; i < n; i++) { const p = arco(i / n, R, y0); M.tubo(p, [p[0], y1, p[2]], 0.05, 0.05, 4, ACE, METAL); } LO.vidrio(tang(0.5, R - 0.6), -4, 4, y0, y1, 0);
  }
  pl(S, sur.Q, 0, 0.35, 0, Y3 + 0.7, 0.02, CRE, P0); pl(S, sur.Q, sur.L - 0.8, sur.L, 0, Y3 + 0.7, 0.05, CRE, P0); pl(S, oeste.Q, 0, 0.8, 0, Y3 + 0.7, 0.05, CRE, P0);
  // puertas de dos hojas en el medio de Corrientes, con su nombre arriba
  { const t = 78 - CX; for (const g of [-1.5, 0, 1.5]) bl(M, sur.Q, t + g - 0.07, t + g + 0.07, 0.1, 2.7, -0.05, 0.12, ROJO, PINTADO); bl(M, sur.Q, t - 1.57, t + 1.57, 2.65, 2.85, -0.05, 0.12, ROJO, PINTADO); for (const g of [-0.25, 0.25]) bl(M, sur.Q, t + g - 0.03, t + g + 0.03, 0.9, 1.7, 0.02, 0.14, ACE, METAL); LO.pano(sur.Q, t - 0.75, t + 0.75, 2.86, 3.7, 0.08, SITIO.abierto, 0.9); }

  // ---------- la franja roja que da toda la vuelta, con luz por debajo ----------
  banda(Y1, Y2 - 0.1, 1.35, ROJO, [0.4, 0.1, 0.02]); for (const y of [Y1 - 0.06, Y2 - 0.14]) banda(y, y + 0.14, 1.45, AMA, LUZ);
  for (const w of [oeste, sur]) S.quad(w.Q(0.2, Y1 - 0.08, 0.1), w.Q(0.2, Y1 - 0.08, 1.3), w.Q(w.L - 0.2, Y1 - 0.08, 1.3), w.Q(w.L - 0.2, Y1 - 0.08, 0.1), [0.9, 0.7, 0.42], [0.5, 0, 0.2]);
  const yb = Y1 + 0.12, hb = 1.94, bw = hb * 5.06; LO.pano(sur.Q, 0.6, 0.6 + bw, yb, yb + hb, 1.38, SITIO.banda, 1.1); LO.pano(sur.Q, 0.9 + bw, 0.9 + bw + hb * 4.05, yb, yb + hb, 1.38, SITIO.combo, 1); LO.pano(oeste.Q, oeste.L - bw - 0.6, oeste.L - 0.6, yb, yb + hb, 1.38, SITIO.banda, 1.1); LO.pano(oeste.Q, 1.2, 1.2 + hb, yb, yb + hb, 1.38, SITIO.w, 1.1);

  // ---------- la W: dos arcos en U, de caño gordo iluminado ----------
  /** centro abajo en Q(0, y0, 0); mide a de ancho por a de alto */
  const uve = (Q: Pared, y0: number, a: number, g: number) => { const B: [number, number][][] = [[[0, 0], [0.02, 0.98], [0.44, 0.98], [0.5, 0.2]], [[0.5, 0.2], [0.56, 0.98], [0.98, 0.98], [1, 0]]], k = bajo ? 8 : 14, seg = bajo ? 6 : 10, H = 0.76, L: [number, number][] = []; for (const c of B) for (let i = L.length ? 1 : 0; i <= k; i++) { const t = i / k, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; L.push([(w.reduce((s, v, j) => s + v * c[j][0], 0) - 0.5) * a, y0 + g + (1 - w.reduce((s, v, j) => s + v * c[j][1], 0) / H) * (a * 0.98 - 2 * g)]); }
    // el caño es una sola piel: un anillo por punto, en el plano de la curva
    const O0 = Q(0, 0, 0), T1 = Q(1, 0, 0), N1 = Q(0, 0, 1), dt: V3 = [T1[0] - O0[0], 0, T1[2] - O0[2]], dn: V3 = [N1[0] - O0[0], 0, N1[2] - O0[2]], n0 = S.n; L.forEach(([x, y], i) => { const p = L[Math.max(0, i - 1)], q = L[Math.min(L.length - 1, i + 1)]; let nx = -(q[1] - p[1]), ny = q[0] - p[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const ap = i === k ? 1.12 : 1; for (let j = 0; j <= seg; j++) { const e = (j / seg) * 6.2832, c = Math.cos(e), s = Math.sin(e), P = Q(x + nx * c * g * ap, y + ny * c * g, s * g); S.v(P[0], P[1], P[2], dt[0] * nx * c + dn[0] * s, ny * c, dt[2] * nx * c + dn[2] * s, AMA, LUZ); } });
    for (let i = 0; i + 1 < L.length; i++) for (let j = 0; j < seg; j++) { const u = n0 + i * (seg + 1) + j, v = u + seg + 1; S.idx.push(u, v, u + 1, u + 1, v, v + 1); } for (const p of [L[0], L[L.length - 1]]) bola(S, Q(p[0], p[1], 0), g, AMA, LUZ, seg); };
  // parada sobre la franja y girada hacia el que viene por Corrientes: así se lee entera desde el teatro hasta la curva
  { const c = 0.8, s = 0.6, Q: Pared = (u, y, q) => [CX + 2.6 + c * u + s * q, y, S0 + 2.45 - s * u + c * q]; uve(Q, 7.3, 7, 0.55); for (const u of [-1.9, 1.9]) S.tubo([Q(u, 0, 0)[0], Y2 - 0.2, S0 + 1.15 - 0.25 * u], Q(u, 7.95, 0), 0.14, 0.14, 6, ROJO, PINTADO); }

  // ---------- cartel vertical sobre Corrientes: se lee desde dos cuadras antes ----------
  { const t = sur.L - 4.2, y0 = 10.6, y1 = 25.4, q0 = 0.5, q1 = 3.1, m = (q0 + q1) / 2, Q = sur.Q; bl(S, Q, t - 0.42, t + 0.42, y0, y1, q0, q1, ROJO, [0.4, 0.1, 0.03]); for (const y of [y0 + 1.2, y1 - 1.4]) bl(S, Q, t - 0.12, t + 0.12, y, y + 0.3, 0, q0, ACE, METAL); for (const [a, b, c, d] of [[y0 - 0.12, y0, q0 - 0.1, q1 + 0.1], [y1, y1 + 0.12, q0 - 0.1, q1 + 0.1], [y0, y1, q0 - 0.1, q0], [y0, y1, q1, q1 + 0.1]]) bl(S, Q, t - 0.46, t + 0.46, a, b, c, d, AMA, LUZ);
    for (const g of [1, -1] as const) { const C: Pared = (u, y, q) => Q(t + g * q, y, m - g * u); [...'WALICHO'].forEach((k, i) => letrero(M, C, k, y1 - 2 - i * 2.05, 1.6, 0.34, 0.42, 0.54, [0.9, 0.85, 0.74], [0.4, 0, 0.16])); } uve((u, y, q) => Q(t + q, y, m - u), y1 + 0.1, 3.7, 0.3); }

  // ---------- el edificio: piedra crema, balcones, piso de arcos y la cúpula del reloj ----------
  const H = 31.4, base = Y3; for (const w of [oeste, sur]) pl(S, w.Q, 0, w.L, base, H, 0, CRE, P0); curva(base, H, R, CRE, P0); const med = muro(E, S0, E, N), nor = muro(E, N, O, N); for (const w of [med, nor]) pl(S, w.Q, 0, w.L, 0, H, 0, [0.42, 0.4, 0.35], REVOQUE); techo(S, planta, H, [0.24, 0.23, 0.21], MATE); bl(S, muro(66, 40, 86, 40).Q, 0, 20, H, H + 3.4, -8, 0, [0.5, 0.47, 0.4], REVOQUE);
  const cor = (y: number, h: number, q: number) => { banda(y, y + h * 0.5, q * 0.6, CRE, PF); banda(y + h * 0.5, y + h, q, CRE, PF); }; cor(base, 0.7, 0.7); cor(20.3, 0.6, 0.8); cor(24.8, 0.5, 0.45); cor(H - 0.6, 1.1, 1.2); banda(H + 0.5, H + 1.5, -0.2 + 0.25, CRE, PF);
  const bahias: [Pared, number, number][] = []; for (const [w, k] of [[oeste, 4], [sur, 6]] as const) for (let i = 0; i < k; i++) bahias.push([w.Q, (w.L * (i + 0.5)) / k, w.L / k]); for (const a of [1 / 6, 0.5, 5 / 6]) bahias.push([tang(a, R), 0, 3.6]);
  let sem = 5; const az = () => (sem = (sem * 137 + 29) % 997) / 997, vid = (Q: Pared, a: number, b: number, y: number, h: number) => { const l = az() < 0.28; pl(S, Q, a, b, y, y + h, 0.06, l ? [0.14, 0.09, 0.04] : C_VIDRIO, l ? [0.4, 0, 1] : VIDRIO); };
  for (const [Q, t, w] of bahias) { for (const [y, h, a] of [[11, 2.3, 1.5], [14.1, 2.2, 1.4], [17.2, 2.2, 1.4]]) { vid(Q, t - a / 2, t + a / 2, y, h); bl(M, Q, t - a / 2 - 0.25, t + a / 2 + 0.25, y - 0.22, y, 0, 0.35, CRE, PF); if (!bajo) { bl(M, Q, t - a / 2 - 0.2, t + a / 2 + 0.2, y + h, y + h + 0.3, 0, 0.28, CRE, PF); for (const g of [-1, 1]) bl(M, Q, t + g * (a / 2 + 0.1) - 0.1, t + g * (a / 2 + 0.1) + 0.1, y, y + h, 0, 0.18, CRE, PF); pl(M, Q, t - 0.05, t + 0.05, y, y + h, 0.1, [0.5, 0.48, 0.42], PINTADO); } }
    vano(M, Q, t, 21.2, Math.min(2.2, w * 0.6), 3.2, 0.32, CRE, PF, C_VIDRIO, VIDRIO, bajo ? 5 : 8); for (const g of [-0.6, 0.6]) { vid(Q, t + g - 0.42, t + g + 0.42, 26.2, 2.9); bl(M, Q, t + g - 0.55, t + g + 0.55, 25.9, 26.2, 0, 0.4, CRE, PF); } for (const g of [-0.5, 0.5]) { const x = t + g * w; if (g < 0 || w > 3.61) bl(S, Q, Math.max(0, x - 0.22), x + 0.22, 25.3, H - 0.6, 0, 0.32, CRE, PF); } }
  { const A = arco(0.5, R - 4.4, 0), x = A[0], z = A[2], g = bajo ? 10 : 18, y = H + 0.4; revolucion(S, x, z, [[4.1, y], [4.1, y + 0.7], [3.6, y + 0.8], [3.6, y + 4.4], [4.2, y + 4.7], [4.2, y + 5.1]], g, CRE, PF); revolucion(S, x, z, domo(3.7, y + 5.1, 3.4, 5, 1.4), g, (k) => (k % 3 ? CRE : [0.46, 0.43, 0.36]), PF); for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39, s = Math.sin(a), c = Math.cos(a); vano(M, muro(x + s * 3.6, z + c * 3.6, x + s * 3.6 + c, z + c * 3.6 - s).Q, 0, y + 1.1, 1.3, 2.8, 0.16, CRE, PF, i % 2 ? [0.3, 0.2, 0.08] : C_VIDRIO, i % 2 ? [0.4, 0, 1] : VIDRIO, 5); }
    revolucion(S, x, z, [[1.6, y + 8.4], [1.6, y + 11], [1.9, y + 11.2], [0.9, y + 12.6], [0.3, y + 13.6], [0.05, y + 14]], 8, CRE, PF); for (let i = 0; i < 4; i++) { const a = i * 1.5708 - 0.785, s = Math.sin(a), c = Math.cos(a), Q: Pared = (u, h, q) => [x + s * q + c * u, h, z + c * q - s * u]; S.tubo(Q(0, y + 9.7, 1.4), Q(0, y + 9.7, 1.75), 1.1, 1.1, 14, [0.72, 0.68, 0.56], [0.4, 0, 0.25], true); M.viga(Q(0, y + 9.7, 1.8), Q(0, y + 10.5, 1.8), 0.09, 0.05, [0.02, 0.02, 0.02], MATE); M.viga(Q(0, y + 9.7, 1.8), Q(0.5, y + 9.5, 1.8), 0.11, 0.05, [0.02, 0.02, 0.02], MATE); } S.tubo([x, y + 13.8, z], [x, y + 19, z], 0.08, 0.03, 5, [0.1, 0.1, 0.1], METAL); }
  for (let x = O; x <= E; x += 3) for (let z = N; z <= S0 + 1; z += 3) o.oc.ocupar(x, z, 2); for (let a = 48; a < 92; a += 3) for (const b of [55, 60]) o.oc.ocupar(a, b, 3); o.luces.push(62, 57, 10, 74, 57, 9, 85, 57, 9); LO.construir();
}

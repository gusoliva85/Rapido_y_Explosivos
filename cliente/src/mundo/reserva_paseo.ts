// La Reserva por dentro: lagunas, el puentecito de madera, la arboleda que hace techo sobre el camino y lo que se encuentra al paso
// (miradores sobre el agua, refugios de paja, bancos, bicis y troncos caídos). El portón de entrada está en reserva.ts.
import type { Pista } from '../nucleo/pista';
import { az, dentro, distPol, type Malla, type Mat, type RGB, type Sectores, type V3 } from './geo';
import { marco } from './hitos';
import type { Dique } from './terreno';

/** contorno de una laguna: óvalo deformado, siempre el mismo */
const orilla = (cx: number, cz: number, rx: number, rz: number, giro: number, sem: number) => { const p: number[] = [], n = 40; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, k = 1 + 0.1 * Math.sin(t * 3 + sem) + 0.06 * Math.sin(t * 5 - sem * 2), a = Math.cos(t) * rx * k, b = Math.sin(t) * rz * k; p.push(cx + a * Math.cos(giro) - b * Math.sin(giro), cz + a * Math.sin(giro) + b * Math.cos(giro)); } return p; };
/** brazo de agua a lo largo de un eje, con el ancho (de cada lado) en cada punto */
const canal = (E: [number, number][], w: number[]) => { const A: number[] = [], B: number[] = []; E.forEach(([x, z], i) => { const a = E[Math.max(0, i - 1)], b = E[Math.min(E.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; A.push(x + nx * w[i], z + nz * w[i]); B.unshift(x - nx * w[i], z - nz * w[i]); }); const f = E[E.length - 1], c = E[0], n = E.length; return [...A, f[0] + 16, f[1] - 5, ...B, c[0] - 9, c[1] + 6].slice(0, n * 4 + 4); };
/** las lagunas de adentro. Se suman a las aguas del mapa: el terreno, los juncos y la ocupación las toman solos */
export const LAGUNAS: Dique[] = [
  { n: 'Laguna de los Patos', v: 1, p: orilla(692, 56, 108, 100, 0.1, 1.3) },
  // angosta: el camino la cruza por el puentecito
  { n: 'Laguna de los Macaes', v: 1, p: canal([[934, 292], [962, 276], [986, 263], [1016, 246], [1050, 236], [1090, 222], [1130, 214]], [13, 21, 20, 21, 27, 30, 20]) },
  { n: 'Laguna de las Gaviotas', v: 1, p: orilla(800, 590, 74, 92, 0.25, 2.2) },
];
/** calzada de tablones del puentecito, en puntos de la principal */
export const PUENTECITO: [[number, number], [number, number]] = [[975, 241], [1000, 285]];

const T: RGB = [0.24, 0.15, 0.08], T2: RGB = [0.33, 0.22, 0.12], PAJA: RGB = [0.34, 0.27, 0.14], W: Mat = [0.85, 0, 0, 0.8], HIERRO: RGB = [0.03, 0.03, 0.035], MH: Mat = [0.45, 0.6, 0];
const REC: [number, number] = [6250, 7790];
const LAG = (x: number, z: number) => { let d = 1e9; for (const l of LAGUNAS) d = Math.min(d, dentro(l.p, x, z) ? 0 : distPol(l.p, x, z)); return d; };

export interface Alameda { pista: Pista; bajo: boolean; r: () => number; libre(x: number, z: number, g: number): boolean; ocupado(x: number, z: number, r: number, veda: number): boolean; ocupar(x: number, z: number, r: number): void; alto(x: number, z: number): number; plantar(x: number, z: number, k: number, e: number, y: number, c: RGB): void; matorral(x: number, z: number, e: number): void }
/** Camino arbolado: una hilera pegada al borde cuya copa se mete sobre la calzada, otra atrás y monte tupido después. Donde hay laguna se abre una ventana para verla. */
export function alameda(o: Alameda) {
  const { pista, r } = o, VERDE: RGB[] = [[0.86, 0.96, 0.62], [0.78, 0.9, 0.6], [0.92, 0.98, 0.66]], tinte = (k: number, s: number): RGB => (k === 5 ? [1, 0.36, 0.2] : k === 4 ? [1.05, 1.12, 0.72] : VERDE[Math.floor(az(Math.floor(s), k) * 3)]);
  const poner = (s: number, l: number, fuera: number, k: number, e: number, hueco: number) => { const m = pista.muestra(pista.envolver(s)), q = pista.punto(pista.envolver(s), l * (m.ancho / 2 + fuera)); if (!o.libre(q.x, q.z, hueco) || o.ocupado(q.x, q.z, 1, 1)) return; o.plantar(q.x, q.z, k, e, o.alto(q.x, q.z) - 0.45 * e, tinte(k, s)); o.ocupar(q.x, q.z, 2); };
  for (const l of [-1, 1]) for (let s = REC[0] + (l > 0 ? 6 : 0), n = 0; s < REC[1]; n++) {
    const m = pista.muestra(s), a = pista.punto(s, l * (m.ancho / 2 + 26)), agua = LAG(a.x, a.z) < 14, zona = Math.floor(s / 170), galeria = az(zona, 61) < 0.62 || Math.abs(s - 6330) < 90, z = az(n, l * 9 + 70);
    // hilera del borde: en las galerías son árboles viejos y altos, que se juntan arriba
    if (!agua || n % 3 === 0) poner(s + (z - 0.5) * 3, l, !galeria && z < 0.4 ? 8 + z : 3.1 + z * 1.1 /* el sauce va más atrás: sus ramas cuelgan hasta el piso y no pueden caer sobre la calzada */, galeria ? (z < 0.62 ? 0 : 2) : z < 0.4 ? 4 : z < 0.6 ? 5 : z < 0.82 ? 0 : 2, galeria ? 1.45 + az(n, 5) * 0.4 : 0.95 + az(n, 6) * 0.35, 2.6);
    if (!agua) { poner(s + 4.5 + r() * 2, l, 9.5 + r() * 3.5, r() < 0.4 ? 4 : r() < 0.35 ? 5 : r() < 0.6 ? 0 : 2, 0.95 + r() * 0.45, 5); if (!o.bajo || n % 2) poner(s + r() * 8, l, 16 + r() * 6, r() < 0.3 ? 4 : r() < 0.6 ? 0 : 2, 1.05 + r() * 0.5, 9); if (!o.bajo) poner(s + r() * 8, l, 26 + r() * 9, r() < 0.5 ? 0 : 2, 1.1 + r() * 0.5, 14); }
    for (let k = 0; k < (o.bajo ? 1 : agua ? 2 : 4); k++) { const w = pista.punto(pista.envolver(s + r() * 9), l * (m.ancho / 2 + 3 + r() * 12)); if (o.libre(w.x, w.z, 2.4) && !o.ocupado(w.x, w.z, 0, 1)) o.matorral(w.x, w.z, 0.6 + r() * 0.8); }
    s += galeria ? 10.5 : 9;
  }
}

/** Lo que está al costado del camino. Todo queda afuera del borde físico */
export function paseo(o: { solido: Sectores; pista: Pista; relieve: { en(x: number, z: number): number }; oc: { ocupar(x: number, z: number, r: number): void }; bajo: boolean; luces: number[] }) {
  const { pista } = o, piso = (x: number, z: number) => Math.max(-0.05, o.relieve.en(x, z));
  /** lugar a `fuera` metros del borde, mirando al camino. u = hacia adelante, l = hacia afuera */
  const lugar = (s: number, l: number, fuera: number) => { const m = pista.muestra(s), q = pista.punto(s, l * (m.ancho / 2 + fuera)), y = piso(q.x, q.z), G = marco(q.x, y, q.z, q.rumbo); return { S: o.solido.en(q.x, q.z), ru: q.rumbo, x: q.x, y, z: q.z, P: (u: number, h: number, a: number): V3 => G(u, h, a * l) }; };
  const caja = (S: Malla, p: V3, w: number, h: number, f: number, ru: number, c: RGB, m: Mat) => S.caja(p[0], p[1], p[2], w, h, f, ru, c, m, true);
  /** techo de paja a cuatro aguas sobre postes, con mesa y bancos */
  const refugio = (s: number, l: number) => { const { S, P, ru, x, z } = lugar(s, l, 8.5); for (const a of [-2.1, 2.1]) for (const u of [-2.6, 2.6]) S.tubo(P(u, -0.5, a), P(u, 2.7, a), 0.13, 0.11, 6, T, W, true); const C = [P(-3.6, 2.45, -3), P(3.6, 2.45, -3), P(3.6, 2.45, 3), P(-3.6, 2.45, 3)], R = [P(-1.3, 4.3, 0), P(1.3, 4.3, 0)]; const cara = (a: V3, b: V3, c: V3, d: V3) => { S.quad(a, b, c, d, PAJA, W); S.quad(b, a, d, c, T2, W); }; cara(C[0], C[1], R[1], R[0]); cara(C[1], C[2], R[1], R[1]); cara(C[2], C[3], R[0], R[1]); cara(C[3], C[0], R[0], R[0]);
    caja(S, P(0, 0.72, 0), 0.9, 0.08, 2.4, ru, T2, W); for (const u of [-0.8, 0.8]) caja(S, P(u, 0, 0), 0.7, 0.72, 0.1, ru, T, W); for (const a of [-0.95, 0.95]) { caja(S, P(0, 0.42, a), 0.36, 0.07, 2.4, ru, T2, W); for (const u of [-0.8, 0.8]) caja(S, P(u, 0, a), 0.3, 0.42, 0.1, ru, T, W); } o.oc.ocupar(x, z, 5); };
  const banco = (s: number, l: number) => { const { S, P, ru, x, z } = lugar(s, l, 3); caja(S, P(0, 0.42, 0), 0.5, 0.09, 2, ru, T2, W); caja(S, P(0, 0.7, 0.26), 0.07, 0.34, 2, ru, T2, W); for (const u of [-0.75, 0.75]) { caja(S, P(u, -0.2, 0), 0.42, 0.62, 0.12, ru, T, W); caja(S, P(u, 0.4, 0.28), 0.09, 0.62, 0.09, ru, T, W); } o.oc.ocupar(x, z, 1); };
  /** bicicletero de caño con bicis apoyadas */
  const bicis = (s: number, l: number) => { const { S, P, x, z } = lugar(s, l, 3.4); for (const u of [-1.8, 1.8]) S.tubo(P(u, -0.2, 0), P(u, 0.85, 0), 0.04, 0.04, 5, HIERRO, MH); S.tubo(P(-1.8, 0.85, 0), P(1.8, 0.85, 0), 0.04, 0.04, 5, HIERRO, MH);
    for (let k = 0; k < 4; k++) { const u = -1.35 + k * 0.9, c: RGB = ([[0.55, 0.05, 0.03], [0.04, 0.2, 0.45], [0.75, 0.55, 0.05], [0.05, 0.3, 0.14]] as RGB[])[k], rueda = (a: number) => { const n = o.bajo ? 6 : 12; for (let i = 0; i < n; i++) { const t = (i / n) * 6.2832, v = ((i + 1) / n) * 6.2832; S.tubo(P(u, 0.34 + Math.sin(t) * 0.33, a + Math.cos(t) * 0.33), P(u, 0.34 + Math.sin(v) * 0.33, a + Math.cos(v) * 0.33), 0.025, 0.025, 4, HIERRO, W); } }; rueda(-0.52); rueda(0.52); const c1 = P(u, 0.34, 0.52), c2 = P(u, 0.36, 0.02), c3 = P(u, 0.8, 0.16), c4 = P(u, 0.82, -0.36), c5 = P(u, 0.34, -0.52); for (const [a, b] of [[c1, c2], [c1, c3], [c2, c3], [c2, c4], [c3, c4], [c4, c5]]) S.tubo(a, b, 0.022, 0.022, 4, c, MH); S.tubo(P(u - 0.25, 0.98, -0.36), P(u + 0.25, 0.98, -0.36), 0.018, 0.018, 4, HIERRO, MH); S.tubo(c4, P(u, 0.98, -0.36), 0.02, 0.02, 4, HIERRO, MH); caja(S, P(u, 0.9, 0.18), 0.14, 0.05, 0.24, 0, HIERRO, W); } o.oc.ocupar(x, z, 2); };
  const tronco = (s: number, l: number) => { const { S, P, x, z } = lugar(s, l, 4.2); S.tubo(P(-3.4, 0.3, 0.3), P(3, 0.42, -0.4), 0.42, 0.3, 8, T, W, true); S.tubo(P(1.2, 0.45, -0.2), P(2.6, 1.7, 0.7), 0.14, 0.05, 5, T, W); S.tubo(P(-0.6, 0.45, 0), P(-0.2, 1.5, 1.1), 0.11, 0.04, 5, T, W); o.oc.ocupar(x, z, 3); };
  /** muelle-mirador: pasarela de tablas que se mete en la laguna, con baranda y techito en la punta */
  const muelle = (s: number, l: number, desde: number, hasta: number) => { const { S, P, ru } = lugar(s, l, 0), L = hasta - desde, y0 = 0.55 - lugar(s, l, 0).y; for (let a = desde; a < hasta; a += 0.62) { const p = P(0, y0, a + 0.31); S.caja(p[0], p[1], p[2], 0.56, 0.1, 2.6, ru, az(Math.round(a * 9), 3) < 0.5 ? T2 : T, W, true); }
    for (const u of [-1.3, 1.3]) { S.tubo(P(u, y0 + 1.05, desde), P(u, y0 + 1.05, hasta), 0.06, 0.06, 5, T, W); S.tubo(P(u, y0 + 0.55, desde), P(u, y0 + 0.55, hasta), 0.045, 0.045, 5, T, W); for (let a = desde; a <= hasta + 0.1; a += L / Math.round(L / 2.4)) S.tubo(P(u, -4, a), P(u, y0 + 1.1, a), 0.1, 0.09, 5, T, W, true); }
    const E = hasta; S.caja(...P(0, y0, E + 1.6), 3.4, 0.12, 5.2, ru, T2, W, true); for (const u of [-2.4, 2.4]) for (const a of [0.2, 3]) S.tubo(P(u, -4, E + a), P(u, y0 + 2.6, E + a), 0.11, 0.1, 6, T, W, true); const c = [P(-3.1, y0 + 2.5, E - 0.6), P(3.1, y0 + 2.5, E - 0.6), P(3.1, y0 + 2.5, E + 3.9), P(-3.1, y0 + 2.5, E + 3.9)], q = P(0, y0 + 3.9, E + 1.6); for (let i = 0; i < 4; i++) { S.quad(c[i], c[(i + 1) % 4], q, q, PAJA, W); S.quad(c[(i + 1) % 4], c[i], q, q, T2, W); } S.tubo(P(-2.4, y0 + 1, E + 4.1), P(2.4, y0 + 1, E + 4.1), 0.06, 0.06, 5, T, W); };
  // --- arcos de rollizos en las dos puntas del puentecito: se ve de lejos que ahí se cruza el agua
  const sP = [pista.sDe(...PUENTECITO[0]), pista.sDe(...PUENTECITO[1])]; for (const s of sP) { const m = pista.muestra(s), G = marco(m.x, m.y, m.z, Math.atan2(m.tx, m.tz)), S = o.solido.en(m.x, m.z), w = m.ancho / 2 + 1; for (const l of [-w, w]) { for (const u of [-0.3, 0.3]) S.tubo(G(u, -1.5, l), G(u, 6.6, l), 0.24, 0.2, 7, T, W, true); S.tubo(G(0, 4.9, l), G(0, 6.5, l * 0.83), 0.14, 0.12, 6, T, W); } for (const h of [6.1, 6.7]) S.tubo(G(0, h, -w - 1), G(0, h, w + 1), 0.21, 0.2, 7, T2, W, true); }
  /** nada adentro del sendero que corre al lado */ const cabe = ([s, l]: number[], fuera: number, r: number) => { const m = pista.muestra(s), q = pista.punto(s, l * (m.ancho / 2 + fuera)); return pista.rutas.every((o) => { if (o === pista.principal) return true; for (let i = 0; i < o.n; i++) if (Math.hypot(o.x[i] - q.x, o.z[i] - q.z) < o.ancho[i] / 2 + r) return false; return true; }); };
  for (const [s, l] of [[6395, 1], [7215, -1], [7575, 1]].filter((q) => cabe(q, 8.5, 5))) refugio(s, l);
  for (const [s, l] of [[6300, -1], [6455, 1], [6605, 1], [6735, -1], [6880, 1], [7010, -1], [7260, 1], [7480, -1], [7640, 1], [7735, -1]].filter((q) => cabe(q, 3, 2.5))) banco(s, l);
  for (const [s, l] of [[6285, 1], [7228, -1], [7560, 1]].filter((q) => cabe(q, 3.4, 3.5))) bicis(s, l);
  for (const [s, l] of [[6540, -1], [6830, -1], [7330, 1], [7510, -1]].filter((q) => cabe(q, 4.2, 5))) tronco(s, l);
  for (const [s, l] of [[6590, 1], [7500, 1]]) { const m = pista.muestra(s); let a = 6; for (; a < 60; a++) { const q = pista.punto(s, l * (m.ancho / 2 + a)); if (LAG(q.x, q.z) === 0) break; } if (a < 50) muelle(s, l, Math.max(4, a - 7), a + 9); }
}

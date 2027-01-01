// Terminal del puerto (la de los ferries a Colonia) y la grúa pórtico que tiene al lado, antes de que la SÚPER las rompa.
// La versión rota está en `terminal_rota.ts` y la caída en `efectos/detonadores/grua_puerto.ts`: las tres comparten estas medidas.
import type { Pista } from '../nucleo/pista';
import { Malla, type Mat, type RGB, type Sectores, type V3 } from './geo';
import { type Carteles, CH } from './calzada';
import { arcosPuente } from './hitos';
import type { Rompibles } from './rompibles';

export const NAR: RGB = [0.68, 0.15, 0.03], BLA: RGB = [0.8, 0.8, 0.78], GRI: RGB = [0.42, 0.41, 0.39], NEG: RGB = [0.03, 0.032, 0.035], AZU: RGB = [0.04, 0.16, 0.5], CIEL: RGB = [0.1, 0.17, 0.2];
export const P1: Mat = [0.45, 0.35, 0], HO: Mat = [0.9, 0, 0, 0.4], CHA: Mat = [0.6, 0.25, 0, 0.2], VID: Mat = [0.08, 0.6, 0], LUZ: Mat = [0.3, 0, 0.8], PI: Mat = [0.5, 0.1, 0];
const FOCO: RGB = [1, 0.82, 0.52];

// ---- planta: u corre por el frente hacia el este, w se mete hacia el agua ----
const DX = 106, DZ = -8, LF = Math.hypot(DX, DZ), UX = DX / LF, UZ = DZ / LF;
export const TER = { u0: -26, u1: 106, fondo: 39, piso: 4.9, techo: 19.6, ux: UX, uz: UZ, ru: Math.atan2(UX, UZ), /** boca por donde se entra */ entra: [0, 27] as [number, number], /** esquina arrancada por donde se sale */ sale: 80 };
export const PT = (u: number, h: number, w: number): V3 => [-464 + UX * u + UZ * w, h, -1280 + UZ * u - UX * w];
/** coordenadas de planta de un punto del mundo */
export const UW = (x: number, z: number): [number, number] => { const a = x + 464, b = z + 1280; return [a * UX + b * UZ, a * UZ - b * UX]; };
export const cajaT = (S: Malla, u: number, h: number, w: number, lu: number, lh: number, lw: number, c: RGB, m: Mat) => S.caja(...PT(u, h, w), lw, lh, lu, TER.ru, c, m, true);
/** ala vieja de la terminal, hacia el muelle: es lo único del plano original que sigue siendo un edificio común */
export const ALA = [-498.2, -1317.6, -529.7, -1423.6, -503.5, -1432.3, -496.8, -1408.6, -502, -1407.3, -475.6, -1319.2];

/** marquesina de la vereda, por tramos */
export function marquesina(S: Malla, a: number, b: number) { cajaT(S, (a + b) / 2, 5, -4.4, b - a, 0.5, 8.5, BLA, PI); for (let u = a + 1; u <= b - 1; u += 12) S.tubo(PT(u, 0, -7.4), PT(u, 5, -6.6), 0.22, 0.22, 8, BLA, PI); for (let u = a + 6; u < b; u += 12) cajaT(S, u, 4.85, -4.4, 6, 0.14, 0.5, FOCO, [0.3, 0, 1]); }

/** el techo está seis metros más arriba de lo que dicen los números de abajo: se estira todo lo que llega al cielorraso (desde `n`) y lo de arriba sube entero */
export const SUBE = 6; export const levantar = (S: Malla, n = 0) => { for (let i = n + 1; i < S.pos.length; i += 3) if (S.pos[i] > 12.4) S.pos[i] += SUBE; };

export function terminalSana(sol: Sectores, avisos: Carteles, luces: number[], pista: Pista) {
  const S = sol.en(-420, -1290), base = S.pos.length, { u0, u1, fondo: F } = TER, L = u1 - u0, m = (u0 + u1) / 2;
  cajaT(S, m, 13.6, F / 2, L + 1.2, 0.5, F + 1.2, BLA, HO); cajaT(S, m, 4.35, F / 2, L, 0.5, F - 0.4, GRI, HO); cajaT(S, m, 14.1, 0, L, 1.2, 0.8, AZU, PI); for (const u of [12, 46, 74]) cajaT(S, u, 14.1, 22, 7, 2.2, 5, [0.5, 0.5, 0.48], CHA);
  for (const w of [0, F]) for (let u = u0; u < u1; u += 3) { cajaT(S, u + 1.5, 0.1, w, 2.8, 4.1, 0.12, [0.08, 0.14, 0.17], VID); cajaT(S, u + 1.5, 5.8, w, 2.8, 7.7, 0.1, w ? [0.2, 0.3, 0.35] : CIEL, VID); cajaT(S, u, 0, w, 0.18, 13.8, 0.3, BLA, PI); }
  for (const u of [u0, u1]) for (let w = 0; w < F; w += 3) { cajaT(S, u, 0, w + 1.5, 0.12, 13.6, 2.8, CIEL, VID); cajaT(S, u, 0, w, 0.3, 13.8, 0.18, BLA, PI); }
  cajaT(S, m, 4.3, 0, L, 1.5, 0.5, BLA, PI); marquesina(S, -4, 104); for (let u = 0; u <= 104; u += 13) { const p = PT(u, 0, -5); luces.push(p[0], p[2], 9); }
  // los carteles de afuera quedan donde están aunque se caiga medio frente; los de adentro no se ven hasta que se rompe el vidrio
  avisos.poner(PT(32, 12.6, -0.7), PT(74, 12.6, -0.7), 5.4, CH.buque, 0.9); avisos.poner(PT(52, 5.7, -8.8), PT(66, 5.7, -8.8), 2.3, CH.embarque, 0.5);
  const cuelga = (u: number, w: number, an: number, al: number, n: number, h = 8.8) => avisos.poner(PT(u - an / 2, h, w), PT(u + an / 2, h, w), al, n, 0.9); cuelga(69, 28.6, 14, 3, CH.embarque); cuelga(38, 28.6, 13, 3, CH.partidas); cuelga(92, 38.6, 12, 2.6, CH.colonia, 8); cuelga(66, 38.6, 12, 2.6, CH.escala, 8.4); cuelga(16, 38.6, 13, 2.8, CH.frichop, 8); cuelga(41, 38.6, 13, 2.8, CH.migra, 8);
  for (const w of [0, F]) for (const h of [9.4, 11.9]) cajaT(S, m, h, w, L, h > 10 ? 0.5 : 0.22, 0.36, BLA, PI); levantar(S, base);
  arcosPuente(sol, pista, 2);
}

/** lo que se lleva puesto el que cruza la sala: aparece recién con la SÚPER */
export function amueblar(rompe: Rompibles, pista: Pista) {
  const R = pista.ruta('terminal'), Y = TER.piso, poner = (t: Parameters<Rompibles['poner']>[0], x: number, z: number, l: number, gi: number, k: number) => { let b = 0, d = 1e9; for (let i = 0; i < R.n; i++) { const e = (R.x[i] - x) ** 2 + (R.z[i] - z) ** 2; if (e < d) { d = e; b = i; } } rompe.poner(t, R.x[b] - R.tz[b] * l, Y, R.z[b] + R.tx[b] * l, Math.atan2(R.tx[b], R.tz[b]) + gi, k, 'terminal'); };
  // molinetes de migraciones, de lado a lado
  for (let i = 0; i < 9; i++) poner('molinete', -430, -1294, -6.6 + i * 1.65, 0, i);
  // valijas, asientos y mesas del bar que quedaron en el medio
  const V: [number, number, number][] = [[-441, -1288, -4], [-440, -1288, 1.5], [-437, -1290, 4.6], [-435, -1291, -1], [-426, -1296, 2.4], [-424, -1297, -5.6], [-422, -1297, 6], [-419, -1299, -2], [-415, -1300, 3.4], [-411, -1301, -6.4], [-408, -1301, 0.6], [-404, -1302, 5.6], [-401, -1302, -3.4], [-397, -1302, 2], [-393, -1301, -5.8], [-389, -1300, 4.4], [-385, -1299, -1.4], [-381, -1297, 3], [-379, -1296, -4.4]]; V.forEach(([x, z, l], i) => poner('valija', x, z, l, i * 1.7, i));
  for (const [x, z, l, g] of [[-433, -1292, 6, 0.3], [-420, -1298, 2.2, 1.2], [-413, -1301, -3.6, -0.4], [-399, -1302, 6.4, 0.2], [-391, -1301, 1.2, 1.9], [-386, -1299, -5, 0.6]] as const) poner('banco', x, z, l, g + Math.PI / 2, 0);
  for (const [x, z, l] of [[-409, -1301, -3], [-404, -1302, -6.2], [-397, -1302, -6.6], [-394, -1301, -2.2]] as const) poner('mesa', x, z, l, 0, l < -5 ? 0 : 1);
  for (const [x, z, l] of [[-438, -1290, -6.4], [-417, -1299, 7.4], [-388, -1300, 6.6]] as const) poner('cesto', x, z, l, 0, 0); poner('pizarra', -428, -1295, 0.4, 0.3, 1);
}

// ---- la grúa: torre (en coordenadas de mundo, parada) y los dos pedazos en que se parte la pluma (acostados sobre +z, desde la punta de la torre) ----
export const GRUA = { alto: 41, /** patas en el muelle */ pie: [[-347, 0, -1294], [-334, 0, -1284], [-352, 0, -1314], [-336, 0, -1310]] as V3[], /** arriba */ tope: [[-346.8, 41, -1291], [-334.8, 41, -1286], [-349.8, 41, -1313], [-337.8, 41, -1311]] as V3[], vertice: [-346, 62, -1300] as V3, /** de dónde cuelga el contenedor */ gancho: [-308.5, 45.2, -1317] as V3,
  /** plataforma ancha pegada a la torre: después es la rampa de salida */ A: { largo: 26, an: 6.9 }, /** el resto de la pluma: después atraviesa la avenida */ B: { largo: 123.7, an: 4.2 } };
const viga = (S: Malla, a: V3, b: V3, e: number, c: RGB = NAR) => S.viga(a, b, e, e, c, P1), med = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** dos vigas cajón con reticulado, travesaños y, si hace falta, el piso de chapa por donde se pasa */
export function mallaPluma(L: number, an: number, n: number, piso: boolean, S = new Malla(), l: (z: number, x: number, y?: number) => V3 = (z, x, y = 0) => [x, y, z]) {
  for (const s of [-1, 1]) { viga(S, l(0, s * an), l(L, s * an), 1.5); viga(S, l(0, s * an, 3.4), l(L, s * an, 3.4), 0.35); for (let i = 0; i <= n; i++) { const z = (L * i) / n; viga(S, l(z, s * an), l(z, s * an, 3.4), 0.28); if (i < n) viga(S, l(z, s * an, i % 2 ? 0 : 3.4), l((L * (i + 1)) / n, s * an, i % 2 ? 3.4 : 0), 0.22); } }
  for (let i = 0; i <= n; i++) viga(S, l((L * i) / n, -an, -0.5), l((L * i) / n, an, -0.5), 0.45);
  if (piso) for (let i = 0; i < n; i++) { const a = (L * (i + 0.03)) / n, b = (L * (i + 0.97)) / n, c: RGB = i % 2 ? [0.3, 0.3, 0.29] : [0.36, 0.34, 0.31], w = an - 0.6, q = [l(a, -w, -0.1), l(a, w, -0.1), l(b, w, -0.1), l(b, -w, -0.1)] as const; S.quad(q[0], q[1], q[2], q[3], c, [0.5, 0.5, 0, 0.2]); S.quad(q[3], q[2], q[1], q[0], c, [0.5, 0.5, 0, 0.2]); for (const x of [-w + 0.5, w - 0.5]) { const f = [l(a, x - 0.22, -0.06), l(a, x + 0.22, -0.06), l(b, x + 0.22, -0.06), l(b, x - 0.22, -0.06)] as const; S.quad(f[3], f[2], f[1], f[0], i % 2 ? [0.62, 0.42, 0.04] : NEG, PI); S.quad(f[0], f[1], f[2], f[3], i % 2 ? [0.62, 0.42, 0.04] : NEG, PI); } }
  return S;
}
export function mallaTorre(bajo: boolean) {
  const S = new Malla(), { pie: A, tope: B } = GRUA, v = (a: V3, b: V3, e: number, c?: RGB) => viga(S, a, b, e, c);
  A.forEach((a, i) => { v(a, B[i], 1.9); S.caja(a[0], 0, a[2], 3, 1.2, 4.5, 0.2, NEG, P1); if (!bajo) for (const z of [-1.4, 0, 1.4]) S.tubo([a[0] - 1.6, 0.45, a[2] + z], [a[0] + 1.6, 0.45, a[2] + z], 0.45, 0.45, 8, GRI, P1, true); S.caja(a[0], 3.2, a[2], 2.05, 1.1, 2.05, 0, i % 2 ? [0.62, 0.42, 0.04] : NEG, PI); });
  for (const [i, j] of [[0, 1], [2, 3], [0, 2], [1, 3]]) { v(B[i], B[j], 1.5); if (i || j !== 2) v(med(A[i], B[i], 0.42), med(A[j], B[j], 0.42), 1); v(med(A[i], B[i], 0.5), B[j], 0.5); if (!bajo) v(med(A[j], B[j], 0.5), B[i], 0.5); }
  if (!bajo) { const a = A[2], b = B[2]; for (const o of [-0.35, 0.35]) S.tubo([a[0] - 1.3, 1, a[2] + o], [b[0] - 1.3, 40, b[2] + o], 0.05, 0.05, 3, BLA, P1); for (let y = 2; y < 40; y += 1.2) { const t = y / 41, x = a[0] + (b[0] - a[0]) * t - 1.3, z = a[2] + (b[2] - a[2]) * t; S.tubo([x, y, z - 0.35], [x, y, z + 0.35], 0.035, 0.035, 3, BLA, P1); } }
  return S;
}
/** la cabeza de la torre (caballete, sala de máquinas, cabina, contrapeso y brazo de atrás), con el origen en `CABEZA`: es lo que se viene abajo entero */
export const CABEZA: V3 = [-328, 42, -1307];
export function mallaCabeza() {
  const S = new Malla(), { tope: B, vertice: V } = GRUA, v = (a: V3, b: V3, e: number) => viga(S, a, b, e);
  for (const b of B) v(b, V, 1); S.caja(V[0], V[1] - 0.6, V[2], 2.4, 1.6, 2.4, 0, NEG, P1, true); S.caja(V[0], V[1] + 1, V[2], 0.5, 0.6, 0.5, 0, [1, 0.04, 0.02], [0.4, 0, 0.6]);
  { const a: V3 = [-330, 41, -1301.3], b: V3 = [-306.5, 45.8, -1318.4], d = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = -(b[2] - a[2]) / d, nz = (b[0] - a[0]) / d; mallaPluma(1, 4, 5, false, S, (z, x, y = 0) => [a[0] + (b[0] - a[0]) * z + nx * x, a[1] + (b[1] - a[1]) * z + y, a[2] + (b[2] - a[2]) * z + nz * x]); }
  S.caja(-337.6, 41, -1301, 9, 5, 12, 0.5, BLA, PI, true); S.caja(-337.6, 43, -1301, 9.1, 1.4, 12.1, 0.5, [0.05, 0.08, 0.1], VID); S.caja(-344, 38, -1292, 3, 2.8, 3.4, 0.3, BLA, PI, true); S.caja(-344, 38.8, -1292, 3.1, 1.3, 3.5, 0.3, [0.05, 0.08, 0.1], VID); // sala de máquinas y cabina
  for (const o of [-2.4, 0, 2.4]) S.caja(-311 + o * 0.8, 41.6, -1315 + o * 0.55, 1.7, 4.4, 5.4, 0.94, [0.27, 0.27, 0.26], P1, true); // contrapesos
  for (let k = 0; k < S.pos.length; k++) S.pos[k] -= CABEZA[k % 3]; return S;
}
/** lo que lleva la grúa: carro, cables y percha, con el origen en el carro */
export function mallaPercha(cable: number) { const S = new Malla(); S.caja(0, 0, 0, 6.4, 1.1, 3.4, 0, NEG, P1, true); for (const x of [-2, 2]) for (const z of [-1, 1]) S.tubo([x * 0.8, 0, z], [x, -cable, z * 5], 0.07, 0.07, 4, [0.05, 0.05, 0.055], P1); S.caja(0, -cable - 0.3, 0, 5.4, 0.7, 11, 0, NAR, P1, true); for (const z of [-4.6, 4.6]) S.caja(0, -cable - 0.3, z, 5.5, 0.72, 0.7, 0, [0.62, 0.42, 0.04], PI, true); return S; }
/** un contenedor de los que lleva, con el origen en el medio */
export function mallaCarga(c: RGB) { const S = new Malla(); S.caja(0, -1.3, 0, 2.44, 2.6, 12, 0, c, CHA, true); for (const e of [-1, 1]) { S.caja(0, -1.36, e * 5.92, 2.56, 2.72, 0.2, 0, [c[0] * 0.5, c[1] * 0.5, c[2] * 0.5], PI, true); for (const x of [-1.18, 1.18]) S.caja(x, 1.22, e * 3, 0.14, 0.14, 6, 0, [c[0] * 0.5, c[1] * 0.5, c[2] * 0.5], PI, true); } return S; }
/** contenedor colgado, con el origen en el gancho */
export function mallaColgado(cable: number) { const S = new Malla(), c: RGB = [0.36, 0.17, 0.035]; for (const e of [-1, 1]) for (const o of [-0.8, 0.8]) S.tubo([o * 0.3, 0, e * 0.6], [o, -cable, e * 4], 0.06, 0.06, 4, [0.05, 0.05, 0.055], P1); S.caja(0, -cable - 0.4, 0, 2.2, 0.5, 9, 0, NAR, P1, true); S.caja(0, -cable - 3, 0, 2.44, 2.6, 12, 0, c, CHA, true); for (const e of [-1, 1]) S.caja(0, -cable - 3.06, e * 5.9, 2.56, 2.72, 0.2, 0, [c[0] * 0.5, c[1] * 0.5, c[2] * 0.5], PI, true); return S; }

// Los docks de ladrillo de los diques y la UCA: lo que hay al pie (restaurantes con mesas y sombrillas, árboles, faroles, carteles) y el verde que los rodea.
// Los edificios en sí salen del mapa real (`edificios.ts`, estilo 0). Los cuatro del Dique 2, del lado de la ciudad, son la Universidad Católica Argentina.
import type { Pista } from '../nucleo/pista';
import { az, dentro, distPol, type Mat, type RGB, type Sectores, type V3 } from './geo';
import { CH, type Carteles } from './calzada';
import type { Mapa } from './terreno';

const TELA: RGB[] = [[0.8, 0.77, 0.7], [0.42, 0.05, 0.04], [0.05, 0.16, 0.11], [0.8, 0.77, 0.7], [0.06, 0.09, 0.18]], PALO: RGB = [0.5, 0.48, 0.44], MAD: RGB = [0.32, 0.2, 0.1], FUNDI: RGB = [0.03, 0.04, 0.04], VERDE: RGB = [0.05, 0.13, 0.035];
const LO: Mat = [0.85, 0, 0, 0.6], MA: Mat = [0.8, 0, 0], MB: Mat = [0.4, 0.7, 0], MV: Mat = [0.95, 0, 0, 0.8];
interface Lugar { solido: Sectores; pista: Pista; avisos: Carteles; mapa: Mapa; bajo: boolean; luces: number[]; oc: { en(x: number, z: number): number; ocupar(x: number, z: number, r: number): void } }

const uca = (e: Mapa['edificios'][number]) => e.e === 0 && e.p[0] < -190 && e.p[1] > 310 && e.p[1] < 900;
/** Verde real que el mapa abierto no trae: el cantero largo entre Huergo y las vías, y la orilla de la Reserva sobre la Costanera norte */
export function verdesMadero(pista: Pista): Mapa['verdes'] {
  const P = pista.principal, faja = (a: number, b: number, l: number, d0: number, d1: number) => { const A: number[] = [], B: number[][] = []; for (let s = a; s <= b; s += 20) { const w = pista.muestra(pista.envolver(s)).ancho / 2, p = pista.punto(pista.envolver(s), l * (w + d0)), q = pista.punto(pista.envolver(s), l * (w + d1)); A.push(p.x, p.z); B.push([q.x, q.z]); } for (const q of B.reverse()) A.push(...q); return A; };
  const a = pista.sDe(25, -1050), b = pista.sDe(100, -560), N: number[] = []; for (let s = a; s <= b; s += 20) { const p = pista.punto(s, -(pista.muestra(s).ancho / 2 + 15)); N.push(p.x, p.z); }
  return [{ t: 'grass', p: faja(P.largo - 60, P.largo + 1240, 1, 4.5, 15) }, { t: 'reserva', p: [...N, 172, -548, 196, -470, 230, -300, 1300, -300, 1300, -1190, 60, -1190] }];
}
export function docks(o: Lugar) {
  const { pista, oc } = o, rutas = pista.rutas.filter((r) => r.id !== 'bajo'), afuera = (x: number, z: number, g: number) => rutas.every((r) => { for (let i = 0; i < r.n; i += 2) if ((r.x[i] - x) ** 2 + (r.z[i] - z) ** 2 < (r.ancho[i] / 2 + g) ** 2) return false; return true; });
  const seco = (x: number, z: number) => !o.mapa.diques.some((d) => dentro(d.p, x, z) || distPol(d.p, x, z) < 1.6), libre = (x: number, z: number, g: number) => afuera(x, z, g) && seco(x, z) && !o.mapa.edificios.some((e) => e.c && Math.abs(e.p[0] - x) < 160 && Math.abs(e.p[1] - z) < 160 && (dentro(e.p, x, z) || distPol(e.p, x, z) < 1));
  const LUGARES = [CH.negro, CH.escala, CH.turca, CH.dique]; let cuenta = 0;
  for (const e of o.mapa.edificios) { if (e.e !== 0 || !e.c || e.k || e.d > 260) continue; const esUca = uca(e), n = e.p.length / 2;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = e.p[i * 2], bz0 = e.p[i * 2 + 1], bx = e.p[j * 2], bz = e.p[j * 2 + 1], l = Math.hypot(bx - ax, bz - bz0); if (l < 24) continue; const tx = (bx - ax) / l, tz = (bz - bz0) / l, nx = tz, nz = -tx, ru = Math.atan2(nx, nz), Q = (u: number, d: number): [number, number] => [ax + tx * u + nx * d, bz0 + tz * u + nz * d];
      const alAgua = !seco(...Q(l / 2, 24)) || !seco(...Q(l / 2, 34));
      // mesas y sombrillas: enfrente de los arcos, dejando pasar por la vereda
      for (let u = 5, k = 0; u < l - 4; u += o.bajo ? 9 : 5.6, k++) { if (az(k + i * 31, cuenta + 3) < (esUca ? 0.72 : 0.22)) continue; const [x, z] = Q(u, 4.6); if (!libre(x, z, 3.4)) continue; const S = o.solido.medio(x, z), c = TELA[Math.floor((k + cuenta) / 5) % TELA.length], P = (a: number, h: number, b: number): V3 => [x + tx * a + nx * b, h, z + tz * a + nz * b]; S.tubo(P(0, 0, 0), P(0, 2.7, 0), 0.04, 0.04, 5, PALO, MA); S.tubo(P(0, 2.2, 0), P(0, 2.85, 0), 1.75, 0.05, 6, c, LO); S.tubo(P(0, 2.22, 0), P(0, 2.2, 0), 1.72, 1.72, 6, [c[0] * 0.4, c[1] * 0.4, c[2] * 0.4], LO, true); S.caja(...P(0, 0.7, 0), 1.5, 0.06, 0.85, ru, MAD, MA, true); for (const [a, b] of [[-0.5, -0.85], [0.5, -0.85], [-0.5, 0.85], [0.5, 0.85]]) S.caja(...P(a, 0, b), 0.42, 0.46, 0.42, ru, FUNDI, MB); if (k % 3 === 0) { const g = P(2.8, 0, 0.3); S.caja(...g, 0.5, 0.75, 1.9, ru, VERDE, MV); } }
      // cartel de cada restaurante, sobre los arcos
      if (!esUca && e.d < 150) for (let u = 12, k = 0; u < l - 8; u += 26, k++) { const a = Q(u + 2.6, 0.42), b = Q(u - 2.6, 0.42); o.avisos.poner([a[0], 4.35, a[1]], [b[0], 4.35, b[1]], 1.25, LUGARES[(k + cuenta) % LUGARES.length], 0.3); }
      if (esUca && l > 50) for (const u of [l * 0.5]) { const a = Q(u + 10, 0.5), b = Q(u - 10, 0.5); o.avisos.poner([a[0], e.h - 5.6, a[1]], [b[0], e.h - 5.6, b[1]], 4.6, CH.uca, 0.25); }
      // árboles del lado de la calle, faroles del lado del agua
      if (!alAgua) for (let u = 6; u < l - 4; u += 11) { /* el cartel de la universidad queda a la vista */ if (esUca && l > 50 && Math.abs(u - l / 2) < 21) continue; const [x, z] = Q(u, 9.5); if (libre(x, z, 3.5) && !(oc.en(x, z) & 1)) o.mapa.arboles.push(Math.round(x * 10) / 10, Math.round(z * 10) / 10); }
      else for (let u = 9; u < l; u += 18) { const [x, z] = Q(u, 9); if (!libre(x, z, 1.5)) continue; const S = o.solido.medio(x, z), q = (h: number): V3 => [x, h, z]; S.tubo(q(0), q(4.2), 0.09, 0.06, 6, FUNDI, MB); S.tubo(q(4.2), q(4.7), 0.14, 0.26, 6, [1, 0.88, 0.64], [0.3, 0, 0.9]); S.tubo(q(4.7), q(5), 0.33, 0.03, 6, FUNDI, MB); o.luces.push(x, z, 12); }
      cuenta++; } }
  // arboleda del cantero de Huergo y del borde de la Reserva
  const P = pista.principal, planta = (x: number, z: number, g: number) => { if (afuera(x, z, g) && !(oc.en(x, z) & 1)) o.mapa.arboles.push(Math.round(x * 10) / 10, Math.round(z * 10) / 10); };
  for (let s = 0, k = 0; s < 1240; s += 12, k++) { const q = pista.punto(s, pista.muestra(s).ancho / 2 + (k % 2 ? 7 : 12)); planta(q.x, q.z, 3.4); }
  const a = pista.sDe(25, -1050), b = pista.sDe(100, -560); for (let s = a, k = 0; s < b; s += o.bajo ? 16 : 8, k++) { const w = pista.muestra(s).ancho / 2; if (k % 2) { const q = pista.punto(s, -(w + 9)); planta(q.x, q.z, 4); } for (const [d, f] of [[24, 14], [44, 22], [74, 30]]) { const q = pista.punto(s + (az(k, d) - 0.5) * 8, -(w + d + az(k, d + 1) * f)); planta(q.x, q.z, 6); } } void P;
}

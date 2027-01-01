// La entrada a la playa de vías de Retiro: Libertador sigue derecho con su cantero y su calle lateral; los carteles mandan a subir el cordón, cruzar el pasto y romper el alambrado del ferrocarril.
import { az, distSeg, type V3 } from '../geo';
import { alambrado, Tejido } from '../alambrado';
import type { Animacion, Obra } from '../nueve/nueve';
import { type Cosas, despejar, libre, trampa } from './cosas';
import { desvio } from './desvio';
import { AMARILLO, BLANCO, PISO, Pisos } from './pisos';

type P2 = [number, number];
/** trazas reales: la avenida, la lateral y el cantero que las separa */
const AVENIDA: P2[] = [[1594, 2136], [1664, 2182], [1755, 2243], [1843, 2301], [1920, 2352]], LATERAL: P2[] = [[1582, 2081], [1600, 2095], [1625, 2117], [1652, 2143], [1680, 2161], [1732, 2195], [1842, 2270], [1920, 2322]], CANTERO = [1576, 2098, 1583, 2097, 1601, 2108, 1624, 2127, 1653, 2148, 1850, 2276, 1845, 2284, 1650, 2155, 1573, 2103];
/** donde la carrera cruza el alambrado, y hacia dónde va corrido */
const CRUCE: P2 = [1672.3, 2117.3], DX = 0.838, DZ = 0.545;
export function libertador(o: Obra, X: Cosas): Animacion {
  const P = o.pista, p = new Pisos(), sA = P.sDe(1594, 2136), sF = P.sDe(...CRUCE), of = (s: number, l: number): P2 => { const m = P.muestra(s); return [m.x - m.tz * l, m.z + m.tx * l]; }, F = (t: number, q = 0): P2 => [CRUCE[0] + DX * t - DZ * q, CRUCE[1] + DZ * t + DX * q];
  const lado = (L: P2[], e: number): P2[] => L.map((q, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - ((b[1] - a[1]) / l) * e, q[1] + ((b[0] - a[0]) / l) * e]; });
  despejar(o, (x, z) => x > 1570 && x < 1860 && z > 2070 && z < 2310 && (libre(o, x, z) < 7 || AVENIDA.some((q, i) => i > 0 && Math.abs((q[0] - AVENIDA[i - 1][0]) * (z - q[1]) - (q[1] - AVENIDA[i - 1][1]) * (x - q[0])) / Math.hypot(q[0] - AVENIDA[i - 1][0], q[1] - AVENIDA[i - 1][1]) < 11 && x > AVENIDA[i - 1][0] && x < q[0])));
  // calzadas con sus rayas, cordones, cantero y vereda del ferrocarril
  p.tira(0, PISO.asfalto, AVENIDA, 20.5); for (const e of [-0.2, 0.2]) p.raya(2, AVENIDA, 0.14, AMARILLO, 0, 0, e); for (const e of [-5, 5]) p.raya(2, AVENIDA, 0.14, BLANCO, 3, 5, e); for (const e of [-10.2, 10.2]) p.tira(3, PISO.hormigon, lado(AVENIDA.slice(0), e), 0.5, [1.35, 1.32, 1.25]); p.tira(1, PISO.baldosa, lado(AVENIDA, 12.4), 4, [1.05, 1.02, 0.95]);
  p.tira(0, PISO.asfalto, LATERAL, 10); p.raya(2, LATERAL, 0.14, BLANCO, 3, 5); p.pol(1, PISO.cesped, CANTERO, [0.95, 1.08, 0.8]); for (const e of [-5, 5]) p.tira(3, PISO.hormigon, lado(LATERAL, e), 0.45, [1.35, 1.32, 1.25]);
  p.tira(1, PISO.baldosa, lado(LATERAL, -7), 3.6, [1.05, 1.02, 0.95]); p.tira(0, PISO.cesped, [F(-90, 5), F(260, 5)], 12, [0.95, 1.02, 0.78]);
  // las huellas de los que ya se subieron: no hay ningún camino que entre (regla 176)
  const lejos = (L: P2[], q: P2) => { let m = 1e9; for (let i = 1; i < L.length; i++) m = Math.min(m, distSeg(q[0], q[1], L[i - 1][0], L[i - 1][1], L[i][0], L[i][1])); return m; };
  for (const l of [-4.2, -2.5, 0.8, 2.4, 4.9]) { let L: P2[] = []; const corta = () => { if (L.length > 1) p.tira(4, PISO.arena, L, 0.26, [0.36, 0.29, 0.2]); L = []; }; for (let s = sA + 8; s < sF + 3; s += 1) { const q = of(s, l + Math.sin(s * 0.19 + l * 2) * 0.6); if (lejos(AVENIDA, q) > 14.5 && lejos(LATERAL, q) > 5.4 && lejos(lado(LATERAL, -7), q) > 1.9) L.push(q); else corta(); } corta(); }
  // el alambrado va corrido a lo largo de la avenida; el tramo que tapa la carrera salta (datos/puertas.ts)
  { const T = new Tejido(); let n = 0; const M = (x: number, z: number) => (o.bajo ? o.solido.en(x, z) : o.solido.medio(x, z)), va = (x: number, z: number) => libre(o, x, z) > 0.8 && !trampa(o, x, z, 5); alambrado(M, T, [F(-12.2), F(-88)], 2.7, () => az(++n, 63), va); alambrado(M, T, [F(12.2), F(120), F(230)], 2.7, () => az(++n, 67), va); T.construir(o.grupo, o.U.uFarol.value as number); }
  { const a: V3 = [F(15.5, 0.2)[0], 0.5, F(15.5, 0.2)[1]], b: V3 = [F(24.5, 0.2)[0], 0.5, F(24.5, 0.2)[1]]; o.letreros.poner(a, b, 1.7, { t: 'PLAYA DE VÍAS RETIRO', fondo: '#0b3a66', letra: '#ffffff', b: 'prohibido el paso a toda persona ajena', px: 128, fuente: 'Arial, sans-serif' }, 0.6); }
  // árboles del cantero y la avenida cortada, con el tránsito parado atrás
  for (let i = 0; i < 24; i++) { const x = 1590 + i * 11, z = 2107 + i * 7.3, q: P2 = [x, z]; if (libre(o, q[0], q[1]) < 6 || trampa(o, q[0], q[1], 10)) continue; o.siembra.arboles.push([q[0], q[1], i % 3 ? 0 : 1, 0.85 + az(i, 5) * 0.3, 0]); }
  { let t = 0; while (t < 90 && libre(o, 1640 + 0.836 * t, 2166.2 + 0.549 * t) < 3.4) t += 1; desvio(o, X, 1640 + 0.836 * t, 2166.2 + 0.549 * t, 0.836, 0.549, 21, '◄  PLAYA DE VÍAS', { autos: 5 }); }
  { const m = P.muestra(sF - 8); o.luces.push(m.x, m.z, 18); }
  const ver = p.construir(o.U, o.grupo, 480); return (_, c) => ver(c.position.x, c.position.z);
}

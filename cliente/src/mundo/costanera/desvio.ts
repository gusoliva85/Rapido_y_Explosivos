// El desvío de la carrera: la calle real sigue derecho, cortada con vallas, balizas y conos, con el tránsito parado atrás; un cartel naranja grande dice por dónde va la carrera. Sirve para cualquier esquina.
import { az, type Mat, type RGB } from '../geo';
import type { Obra } from '../nueve/nueve';
import { bl, METAL, muro, PINTADO } from '../nueve/piezas';
import { type Cosas, enAgua, libre, trampa } from './cosas';

const NAR: RGB = [0.85, 0.28, 0.03], BLA: RGB = [0.76, 0.77, 0.76], GRIS: RGB = [0.3, 0.31, 0.32], LUZ: Mat = [0.3, 0, 1];
/** x,z: medio de la calle cortada · ux,uz: hacia dónde sigue la calle · ancho: de vereda a vereda · t: adónde va la carrera, corto y grande, para leerlo a fondo */
export function desvio(o: Obra, X: Cosas, x: number, z: number, ux: number, uz: number, ancho: number, t: string, op: { autos?: number; cartel?: boolean } = {}) {
  const l = Math.hypot(ux, uz); ux /= l; uz /= l; const ru = Math.atan2(ux, uz), en = (a: number, d: number): [number, number] => [x + ux * a - uz * d, z + uz * a + ux * d]; let k = 0;
  for (let d = -ancho / 2; d <= ancho / 2; d += 2.6, k++) { const q = en(0, d); if (libre(o, q[0], q[1]) < 2.2 || enAgua(o, q[0], q[1], 0.5)) continue; const T = o.solido.medio(q[0], q[1]), [vx, vz] = q; for (const y of [0.42, 0.86]) for (let j = 0; j < 4; j++) { const f = -0.82 + j * 0.55; T.caja(vx - uz * f, y, vz + ux * f, 0.55, 0.28, 0.06, ru, (j + k) % 2 ? NAR : BLA, PINTADO); } for (const f of [-1, 1]) T.caja(vx - uz * f, 0, vz + ux * f, 0.08, 1.2, 0.5, ru, NAR, PINTADO); T.caja(vx, 1.16, vz, 0.2, 0.24, 0.2, ru, [1, 0.45, 0.03], LUZ, true); const c = en(-2.6, d + 1.3); if (libre(o, c[0], c[1]) > 1.2) X.poner('cono', c[0], 0, c[1], 0); }
  // cartel: dos patas y chapa naranja mirando al que viene, un poco más atrás que las vallas
  if (op.cartel !== false) { const w = Math.min(15, Math.max(9, ancho * 0.75)), h = 3.4; for (const at of [3, 6, 10]) { const A = en(at, w / 2), B = en(at, -w / 2); if ([A, B].some((q) => libre(o, q[0], q[1]) < 1.6 || trampa(o, q[0], q[1], 6))) continue; const W = muro(A[0], A[1], B[0], B[1]); const T = o.solido.en(A[0], A[1]), sg = (W.Q(0, 0, 1)[0] - A[0]) * ux + (W.Q(0, 0, 1)[2] - A[1]) * uz; const V = sg < 0 ? W : muro(B[0], B[1], A[0], A[1]); for (const e of [0.6, V.L - 0.6]) bl(T, V.Q, e - 0.11, e + 0.11, 0, 3.1 + h, -0.12, 0.12, GRIS, METAL); bl(T, V.Q, 0, V.L, 3, 3 + h, -0.1, 0.1, GRIS, PINTADO); o.letreros.poner(V.Q(0.08, 3.08, 0.14), V.Q(V.L - 0.08, 3.08, 0.14), h - 0.16, { t, fondo: '#f27a05', letra: '#101010', px: 224, fuente: '"Arial Black", Arial, sans-serif' }, 0.9); break; } }
  for (let i = 0; i < (op.autos ?? 4); i++) for (let d = -ancho / 2 + 2.2; d < ancho / 2 - 1; d += 3.4) { const q = en(15 + i * 7 + az(i, d * 9 | 0) * 1.5, d); if (az(i, (d * 7) | 0) > 0.8 || libre(o, q[0], q[1]) < 7 || enAgua(o, q[0], q[1], 2)) continue; o.siembra.autos.push([q[0], q[1], ru + Math.PI]); }
}

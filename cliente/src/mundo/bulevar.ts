// Boulevard Macacha Güemes, al pie de la Torre YPF, con las trazas de OpenStreetMap: dos calzadas, las plazas del medio con su sendero,
// la rotonda de Juana Manso y el espejo de agua de la torre. La carrera va por la calzada sur; la norte y las plazas quedan a la derecha.
import type { Pista } from '../nucleo/pista';
import { az, type Mat, type RGB, type Sectores, type V3 } from './geo';
import { marco } from './hitos';
import { andar } from './costanera_sur';
import type { Mapa } from './terreno';

type P2 = [number, number];
/** eje de la calzada norte */ const NORTE: P2[] = [[-150, -512.5], [-120, -515.5], [-78, -519.5]], NORTE2: P2[] = [[-33, -525.9], [42, -533], [98, -537.8]];
/** calzada sur del lado del dique, que no es parte de la carrera */ const SUR: P2[] = [[-150, -468], [-120, -471], [-80, -475]];
/** plazas del medio: contorno (en el sentido de las agujas) y eje del sendero */
const PLAZAS: { p: P2[]; eje: [P2, P2] }[] = [
  { p: [[-35, -515.5], [-31, -517.5], [45, -524.2], [49, -522.5], [51.5, -500], [48, -500.6], [0, -496.5], [-30, -492], [-33, -494]], eje: [[-31, -504], [50, -511.5]] },
  { p: [[58, -522.5], [61, -525], [90, -527], [88, -513], [80, -505], [70, -502.5], [60, -501.5]], eje: [[59, -512.5], [86, -515]] },
  { p: [[-150, -506], [-82, -512.5], [-78, -510], [-78, -503], [-79, -494], [-76, -487], [-80, -484.5], [-150, -477.5]], eje: [[-148, -491.5], [-79, -498.5]] },
];
const ROTONDA: P2 = [-55, -501], ESPEJO: P2 = [1.7, -443.7];
const PIEDRA: RGB = [0.5, 0.48, 0.43], CLARA: RGB = [0.62, 0.6, 0.54], LOSA: RGB = [0.46, 0.42, 0.35], FUNDI: RGB = [0.03, 0.045, 0.04], VERDE: RGB = [0.05, 0.13, 0.03], RAYA: RGB = [0.62, 0.6, 0.55], MADERA: RGB = [0.3, 0.18, 0.09], ACE: RGB = [0.62, 0.65, 0.68];
const MP: Mat = [0.85, 0, 0, 0.4], MB: Mat = [0.4, 0.7, 0], MV: Mat = [0.95, 0, 0, 0.8], PI: Mat = [0.5, 0.1, 0];
interface Lugar { solido: Sectores; pista: Pista; mapa: Mapa; bajo: boolean; luces: number[]; oc: { ocupar(x: number, z: number, r: number): void } }

export function bulevar(o: Lugar) {
  const { pista } = o, R = pista.principal, afuera = (x: number, z: number, g: number) => { for (let i = 0; i < R.n; i++) if ((R.x[i] - x) ** 2 + (R.z[i] - z) ** 2 < (R.ancho[i] / 2 + g) ** 2) return false; return true; }, D = (x: number, z: number) => o.solido.medio(x, z);
  // ---- calzadas que acompañan: cordones y rayas ----
  for (const L of [NORTE, NORTE2, SUR]) for (const [i, p] of andar(L, 2).entries()) { const ru = Math.atan2(p.tx, p.tz), S = o.solido.en(p.x, p.z); for (const l of [-1, 1]) { const x = p.x - p.tz * l * 5.2, z = p.z + p.tx * l * 5.2; if (afuera(x, z, 2)) S.caja(x, -0.06, z, 0.36, 0.22, 2.04, ru, PIEDRA, MP); } if (i % 5 < 2 && afuera(p.x, p.z, 2)) { const n: P2 = [-p.tz * 0.08, p.tx * 0.08], u: P2 = [p.x + p.tx * 2, p.z + p.tz * 2]; S.quad([u[0] - n[0], 0.03, u[1] - n[1]], [u[0] + n[0], 0.03, u[1] + n[1]], [p.x + n[0], 0.03, p.z + n[1]], [p.x - n[0], 0.03, p.z - n[1]], RAYA, PI); } }
  const farol = (x: number, z: number) => { const S = D(x, z), q = (h: number): V3 => [x, h, z]; S.tubo(q(-0.1), q(0.7), 0.22, 0.13, 8, FUNDI, MB); S.tubo(q(0.7), q(3.9), 0.075, 0.055, 6, FUNDI, MB); S.tubo(q(3.9), q(4.4), 0.13, 0.25, 6, [1, 0.88, 0.64], [0.3, 0, 0.9]); S.tubo(q(4.4), q(4.72), 0.32, 0.03, 6, FUNDI, MB); o.luces.push(x, z, 12); };
  const banco = (x: number, z: number, ru: number) => { const S = D(x, z), P = marco(x, 0, z, ru); S.caja(...P(0, 0.4, 0), 0.5, 0.09, 2.1, ru, MADERA, MP, true); S.caja(...P(0.27, 0.55, 0), 0.07, 0.45, 2.1, ru, MADERA, MP, true); for (const l of [-0.8, 0.8]) S.caja(...P(0, 0, l), 0.42, 0.4, 0.12, ru, FUNDI, MB); };
  const arbol = (x: number, z: number) => { if (afuera(x, z, 3.6)) o.mapa.arboles.push(Math.round(x * 10) / 10, Math.round(z * 10) / 10); };
  // ---- las plazas ----
  for (const { p, eje } of PLAZAS) {
    for (let i = 0; i < p.length; i++) { const [a, b] = p[i], [c, d] = p[(i + 1) % p.length], l = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(l / 4)), ru = Math.atan2(c - a, d - b); for (let k = 0; k < n; k++) { const x = a + ((c - a) * (k + 0.5)) / n, z = b + ((d - b) * (k + 0.5)) / n; if (afuera(x, z, 2.2)) o.solido.en(x, z).caja(x, -0.05, z, 0.4, 0.26, l / n + 0.05, ru, CLARA, MP); } }
    const [[a, b], [c, d]] = eje, l = Math.hypot(c - a, d - b), tx = (c - a) / l, tz = (d - b) / l, ru = Math.atan2(tx, tz), Q = (u: number, v: number): P2 => [a + tx * u - tz * v, b + tz * u + tx * v];
    for (let u = 0; u < l - 0.1; u += 3) { const w = Math.min(l, u + 3), q = (g: number, v: number): V3 => { const [x, z] = Q(g, v); return [x, 0.05, z]; }; o.solido.en(a, b).quad(q(u, 1.7), q(w, 1.7), q(w, -1.7), q(u, -1.7), Math.round(u / 3) % 2 ? LOSA : [0.5, 0.46, 0.39], MP); }
    for (let u = 5, k = 0; u < l - 3; u += 9, k++) { for (const v of [-7.2, 7.2]) arbol(...Q(u + (v > 0 ? 3 : 0), v)); const s = k % 2 ? 1 : -1, F = Q(u + 2, s * 2.6), B = Q(u + 2, -s * 2.7); farol(...F); banco(B[0], B[1], ru + (s > 0 ? Math.PI : 0)); }
    // canteros recortados al borde del sendero
    for (let u = 1.5; u < l - 4; u += 9) for (const v of [-3.6, 3.6]) { const [x, z] = Q(u + 1.6, v); if (afuera(x, z, 3)) D(x, z).caja(x, 0, z, 0.8, 0.55, 3.6, ru, VERDE, MV); }
  }
  // ---- rotonda de Juana Manso: cantero redondo con flores y una palmera de luces al medio ----
  { const [x, z] = ROTONDA, S = o.solido.en(x, z), N = 28, C = (r: number, i: number, h: number): V3 => [x + Math.cos((i / N) * 6.2832) * r, h, z + Math.sin((i / N) * 6.2832) * r]; for (let i = 0; i < N; i++) { for (const [r, h, c] of [[13.6, 0.24, CLARA], [6.2, 0.5, PIEDRA]] as [number, number, RGB][]) { S.quad(C(r, i + 1, -0.05), C(r, i, -0.05), C(r, i, h), C(r, i + 1, h), c, MP); S.quad(C(r, i, h), C(r - 0.45, i, h), C(r - 0.45, i + 1, h), C(r, i + 1, h), c, MP); } S.quad(C(5.8, i, 0.42), C(0.01, i, 0.62), C(0.01, i + 1, 0.62), C(5.8, i + 1, 0.42), i % 4 < 2 ? [0.5, 0.06, 0.1] : [0.62, 0.42, 0.05], MV); } for (let i = 0; i < 7; i++) farol(x + Math.cos(i * 0.8976) * 9.6, z + Math.sin(i * 0.8976) * 9.6); S.tubo([x, 0.5, z], [x, 9, z], 0.3, 0.16, 10, ACE, MB); for (let i = 0; i < 8; i++) { const a = i * 0.7854; S.viga([x, 8.8, z], [x + Math.cos(a) * 1.8, 9.9, z + Math.sin(a) * 1.8], 0.07, 0.07, ACE, MB); S.caja(x + Math.cos(a) * 1.8, 9.85, z + Math.sin(a) * 1.8, 0.45, 0.16, 0.45, -a, [1, 0.92, 0.76], [0.3, 0, 0.9], true); } o.luces.push(x, z, 20); }
  // ---- espejo de agua al pie de la torre ----
  { const [x, z] = ESPEJO, S = o.solido.en(x, z), N = 36, C = (k: number, i: number, h: number): V3 => [x + Math.cos((i / N) * 6.2832) * (17 + k), h, z + Math.sin((i / N) * 6.2832) * (12.6 + k)]; for (let i = 0; i < N; i++) { S.quad(C(4.6, i, 0.05), C(0.6, i, 0.05), C(0.6, i + 1, 0.05), C(4.6, i + 1, 0.05), i % 2 ? LOSA : CLARA, MP); S.quad(C(0.6, i + 1, 0), C(0.6, i, 0), C(0.6, i, 0.48), C(0.6, i + 1, 0.48), CLARA, MP); S.quad(C(0.6, i, 0.48), C(0, i, 0.48), C(0, i + 1, 0.48), C(0.6, i + 1, 0.48), CLARA, MP); S.quad(C(0, i, 0.36), [x, 0.36, z], [x, 0.36, z], C(0, i + 1, 0.36), [0.045, 0.1, 0.12], [0.06, 0.55, 0]); } for (let i = 0; i < 6; i++) { const a = i * 1.047; S.tubo([x + Math.cos(a) * 8, 0.36, z + Math.sin(a) * 6], [x + Math.cos(a) * 7.8, 2.4 + az(i, 5) * 0.8, z + Math.sin(a) * 5.9], 0.12, 0.03, 6, [0.75, 0.82, 0.85], [0.2, 0, 0.15]); } for (let i = 0; i < 9; i++) { const q = C(7.5, i * 4, 0); if (afuera(q[0], q[2], 3)) arbol(q[0], q[2]); } o.oc.ocupar(x, z, 19); }
}

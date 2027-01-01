// Seto recortado con volumen: cuerpo despareja, tono que cambia de mata en mata; las hojas las dibuja el material (superficie .07). Lo usan los bordes de las plazas y los canteros de cualquier pista.
import { az, type Malla, type Mat, type RGB, type V3 } from './geo';

const HOJAS: Mat = [0.95, 0, 0, 0.07], PERFIL: [number, number][] = [[-0.46, -0.05], [-0.52, 0.34], [-0.46, 0.8], [-0.2, 1], [0.2, 1], [0.46, 0.8], [0.52, 0.34], [0.46, -0.05]];
/** `pts`: eje del seto en el piso. `simple`: sin puntos intermedios (calidad baja). `paso`: cada cuántos metros cambia el bulto */
export function seto(S: Malla, pts: V3[], alto: number, ancho: number, simple = false, paso = 0.8) {
  const L: V3[] = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[i + 1]; L.push(a); if (!b || simple) continue; const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(l / paso); for (let k = 1; k < n; k++) L.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, a[2] + ((b[2] - a[2]) * k) / n]); }
  if (L.length < 2) return; const nudo = (i: number) => { const p = L[i], a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / l, nz = (b[0] - a[0]) / l, k = Math.round(p[0] * 7 + p[2] * 13); return { k, nx, nz, tx: nz, tz: -nx, P: PERFIL.map(([o, h], j): V3 => { const u = o * ancho + (az(k, j) - 0.5) * 0.26 * ancho, y = h * alto + (h > 0.1 ? (az(k, j + 20) - 0.5) * 0.22 * alto : 0), t = (az(k, j + 40) - 0.5) * 0.3; return [p[0] + nx * u + nz * t, p[1] + y, p[2] + nz * u - nx * t]; }) }; };
  const color = (k: number, j: number, h: number): RGB => { const v = (0.75 + az(k, j + 60) * 0.55) * (0.55 + 0.6 * h), am = az(k, 90) * 0.35; return [(0.14 + am * 0.12) * v, 0.33 * v, 0.07 * v]; };
  let A = nudo(0); const tapa = (N: ReturnType<typeof nudo>, al: boolean) => { for (let j = 0; j < 3; j++) { const q = [N.P[j], N.P[j + 1], N.P[6 - j], N.P[7 - j]] as [V3, V3, V3, V3]; if (al) S.quad(q[3], q[2], q[1], q[0], color(N.k, j, 0.5), HOJAS); else S.quad(q[0], q[1], q[2], q[3], color(N.k, j, 0.5), HOJAS); } }; tapa(A, false);
  for (let i = 1; i < L.length; i++) { const B = nudo(i); for (let j = 0; j < 7; j++) S.quad(A.P[j], B.P[j], B.P[j + 1], A.P[j + 1], color(A.k, j, PERFIL[j + 1][1] * 0.6 + PERFIL[j][1] * 0.4), HOJAS);
    A = B; } tapa(A, true);
}
/** florcita abierta de cuatro pétalos, con el centro claro: para los macizos y canteros */
export function florcita(S: Malla, x: number, y: number, z: number, w: number, giro: number, c: RGB) { for (let j = 0; j < 4; j++) { const g = giro + j * 1.5708, k = 0.8 + ((j * 7) % 3) * 0.14, P = (a: number, r: number, h: number): V3 => [x + Math.sin(a) * r * w, y + h * w, z + Math.cos(a) * r * w]; S.quad(P(g, 0.05, 0.1), P(g - 0.62, 0.8, 0.5), P(g, 1.15, 0.62), P(g + 0.62, 0.8, 0.5), [c[0] * k, c[1] * k, c[2] * k], [0.85, 0, 0]); } }

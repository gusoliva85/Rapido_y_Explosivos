// Fuego de las trampas que barren y de las que se vuelven a volar: la cola que arrastra lo que cruza, el incendio que queda y el segundo estallido.
import type { Fx } from '../fx';
import { BRILLO, FUEGO, HUMO } from '../fx';

/** cuántas partículas tocan en este paso: con la densidad de la calidad elegida y la mitad si está lejos */
function tocan(F: Fx, x: number, z: number, porSeg: number, dt: number) { const d = Math.hypot(F.cam.x - x, F.cam.z - z); if (F.callado || d > 420) return 0; const k = porSeg * dt * (0.4 + 0.6 * F.dens) * (d > 200 ? 0.6 : 1); return Math.floor(k) + (F.az.n() < k % 1 ? 1 : 0); }

/** Cola de fuego de algo que cruza la calle: nace atrás, a lo largo de `largo` metros sobre `rumbo`, y se consume antes de volverse humo. Lo que la arrastra va siempre adelante, a la vista. */
export function cola(F: Fx, x: number, y: number, z: number, rumbo: number, largo: number, vx: number, vz: number, tam: number, porSeg: number, dt: number) {
  const a = F.az, s = Math.sin(rumbo), c = Math.cos(rumbo); let n = tocan(F, x, z, porSeg, dt); while (n-- > 0) { const u = a.s() * largo * 0.5, h = a.n(), T = tam * a.r(0.75, 1.2); F.vol.emitir(FUEGO, x + s * u - vx * dt * h, y * a.r(0.3, 1.2) + 0.5, z + c * u - vz * dt * h, vx * 0.22 + a.s() * 1.5, a.r(1.5, 4.5), vz * 0.22 + a.s() * 1.5, a.r(0.45, 0.8), T * 0.6, T, a.r(3, 9), a.r(19, 26), 0.09, 0.07, 0.05, 0.26, a.r(1.7, 2.5), 1.4, 2.4); }
  n = tocan(F, x, z, porSeg * 0.6, dt); while (n-- > 0) { const u = a.s() * largo * 0.5; F.chis.emitir(x + s * u, a.r(0.1, 1.4), z + c * u, vx * 0.3 + a.s() * 7, a.r(1, 9), vz * 0.3 + a.s() * 7, a.r(0.35, 0.9), 14, 6.5, 2, 0.04); }
}

/** Estallido corto pegado al piso, sin humo: lo que va reventando por donde ya pasó algo que cruza */
export function fogonazo(F: Fx, x: number, z: number, e: number) {
  if (F.callado) return; const a = F.az, n = Math.round(12 * (0.45 + 0.55 * F.dens)); F.vol.emitir(BRILLO, x, 1.6, z, 0, 0, 0, 0.16, 20 * e, 30 * e, 0, 0, 1, 0.7, 0.36, 0.8, 1.8, 0, 0); F.vol.emitir(BRILLO, x, 1.5, z, 0, 0, 0, 0.6, 16 * e, 12 * e, 0, 0, 1, 0.34, 0.07, 0.4, 0.7, 0, 0);
  for (let i = 0; i < n; i++) { const t = ((i + a.n()) / n) * 6.283, v = a.r(3, 12) * e; F.vol.emitir(FUEGO, x + Math.cos(t), a.r(0.6, 1.6), z + Math.sin(t), Math.cos(t) * v, a.r(3, 13) * e, Math.sin(t) * v, a.r(0.5, 0.85), 2.8 * e, Math.min(5.9, a.r(4.4, 6.4) * e), a.r(2, 6), a.r(18, 26), 0.09, 0.07, 0.05, 0.28, a.r(1.9, 2.7), 2.2, 2); }
  F.rafaga(x, 0.8, z, 60, 22, 0.9);
}

/** Incendio de lo que quedó tirado: llamas a todo el largo, resplandor que se ve de lejos y un hilo de humo que sale de ahí mismo, alto y para afuera de la calzada. */
export function incendio(F: Fx, x: number, y: number, z: number, rumbo: number, largo: number, ancho: number, e: number, dt: number) {
  const a = F.az, V = F.vol, s = Math.sin(rumbo), c = Math.cos(rumbo), sx = F.fugaX, sz = F.fugaZ, d = Math.hypot(F.cam.x - x, F.cam.z - z), g = 1 + 0.35 * Math.min(1, Math.max(0, (d - 60) / 160));
  let n = tocan(F, x, z, 16 + 2.4 * largo, dt); while (n-- > 0) { const u = a.s() * largo * 0.48, T = Math.min(5.9, a.r(2.8, 4.8) * e * g), q = a.n(), w = q < 0.5 ? a.s() * ancho * 0.4 : (q < 0.75 ? -1 : 1) * (ancho * 0.5 + 0.55); /* la mitad por arriba y la mitad lamiendo los costados: adentro de la chapa no se verían */ V.emitir(FUEGO, x + s * u + c * w, q < 0.5 ? y + T * 0.16 : y * a.r(0.1, 0.7) + T * 0.1, z + c * u - s * w, a.s() * 0.5 + sx * 0.6, T * a.r(0.5, 0.95), a.s() * 0.5 + sz * 0.6, a.r(0.7, 1.15), T * 0.7, T, a.r(4, 10), a.r(25, 34), 0.08, 0.065, 0.05, 0.42, a.r(1.6, 2.3), 0.5, 2); }
  const pac = V.paciencia; V.paciencia = 99; n = tocan(F, x, z, 4.6 * e, dt); while (n-- > 0) { const T = 3 * e * g, u = a.s() * largo * 0.2; V.emitir(HUMO, x + s * u + sx * 0.8, y + 2.6 * e, z + c * u + sz * 0.8, a.s() * 0.4 + sx * a.r(0.8, 1.8), a.r(5, 7), a.s() * 0.4 + sz * a.r(0.8, 1.8), a.r(3.6, 5.2), T, T * a.r(2.4, 3.2), a.r(4, 10), 52, 0.045, 0.042, 0.04, 0.55, 0, 0.12, 0.3); } V.paciencia = pac;
  if (a.n() < dt * 7) V.emitir(BRILLO, x, y + 1.2, z, 0, 0.2, 0, 0.4, (10 + d * 0.03) * e, (12 + d * 0.03) * e, 0, 0, 1, 0.36, 0.08, 0.6, 0.8, 0, 0);
  n = tocan(F, x, z, 7, dt); while (n-- > 0) F.chis.emitir(x + s * a.s() * largo * 0.4, y + 1.5, z + c * a.s() * largo * 0.4, a.s() * 1.4, a.r(3, 6), a.s() * 1.4, a.r(1.4, 3), 10, 3.4, 0.6, -0.04);
}

/** Segundo estallido de algo que ya ardía: un chorro que sube derecho y un anillo de fuego que corre al ras. Nada que ver con la bola de la primera. */
export function hongo(F: Fx, x: number, z: number, e: number) {
  if (F.callado) return; const a = F.az, V = F.vol, D = 0.45 + 0.55 * F.dens, sx = F.fugaX, sz = F.fugaZ;
  V.emitir(BRILLO, x, 3, z, 0, 0, 0, 0.16, 40 * e, 60 * e, 0, 0, 1, 0.76, 0.46, 0.9, 2.2, 0, 0); V.emitir(BRILLO, x, 12 * e, z, 0, 8, 0, 0.9, 34 * e, 28 * e, 0, 0, 1, 0.38, 0.09, 0.45, 0.9, 0, 0);
  const N = Math.round(30 * D); for (let i = 0; i < N; i++) { const t = ((i + a.n() * 0.6) / N) * 6.283, v = a.r(24, 31) * e; V.emitir(FUEGO, x + Math.cos(t) * 2, 0.9, z + Math.sin(t) * 2, Math.cos(t) * v, a.r(0.3, 1.6), Math.sin(t) * v, a.r(0.55, 0.78), 2.6 * e, a.r(4.6, 5.9), a.r(3, 7), a.r(22, 28), 0.09, 0.07, 0.05, 0.32, a.r(1.9, 2.6), 2, 0.8); }
  const M = Math.round(20 * D); for (let i = 0; i < M; i++) { const q = (i + a.n() * 0.7) / M, t = a.r(0, 6.283), w = (0.5 + 2.6 * q * q) * e, T = (4.5 + 7.5 * q * q) * e; V.emitir(FUEGO, x + Math.cos(t) * w * 0.4, 2.2 + 3 * q, z + Math.sin(t) * w * 0.4, Math.cos(t) * w * 2.2 + sx * 3 * q, (6 + 84 * q) * e, Math.sin(t) * w * 2.2 + sz * 3 * q, a.r(0.95, 1.35), T * 0.7, T * a.r(1.1, 1.4), a.r(2, 5), a.r(18, 28), 0.05, 0.045, 0.042, 0.85, a.r(1.6, 2.4), 3.6, 2.2, q * 0.1); }
}

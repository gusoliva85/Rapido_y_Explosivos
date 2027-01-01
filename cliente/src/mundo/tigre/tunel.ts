// Túnel Bicentenario: la calle baja, pasa por abajo del ferrocarril y vuelve a subir. Acá van los muros, la losa con las vías y las luces.
import { via, type Trenes } from './estacion';
import { AIRE, tramoTunel } from './huecos';
import { bl, HIERRO, LUZ, type Malla, type Mat, marcoEn, METAL, type Obra, REVOQUE, type RGB, type V3 } from './partes';

export function tunel(o: Obra, T: Trenes): void {
  const P = o.pista, bajo = o.bajo, [a, b] = tramoTunel(P), H: RGB = [0.5, 0.49, 0.46], n = Math.ceil((b - a) / 4), M = (s: number) => P.muestra(s), pt = (s: number, l: number, y: number): V3 => { const m = M(s); return [m.x - m.tz * l, m.y + y, m.z + m.tx * l]; }, abs = (s: number, l: number, y: number): V3 => { const m = M(s); return [m.x - m.tz * l, y, m.z + m.tx * l]; };
  let c0 = 0, c1 = 0; for (let s = a; s <= b; s++) if (M(s).y < -4.95) { c0 ||= s; c1 = s; }
  const cara = (S: Malla, p: V3, q: V3, r: V3, t: V3, c: RGB, m: Mat) => S.quad(p, q, r, t, c, m);
  for (let i = 0; i < n; i++) { const s = a + ((b - a) * i) / n, e = a + ((b - a) * (i + 1)) / n, w = M(s).ancho / 2 + AIRE, v = M(e).ancho / 2 + AIRE, S = o.solido.en(M(s).x, M(s).z), F = o.solido.medio(M(s).x, M(s).z), dentro = (s + e) / 2 > c0 && (s + e) / 2 < c1;
    for (const g of [-1, 1]) {
      // muro de hormigón con franja de azulejos celestes y blancos, y parapeto arriba
      const A = (y: (s: number) => number, z: (s: number) => number, c: RGB, m: Mat, d = 0) => { const p = abs(s, g * (w - d), y(s)), q = abs(e, g * (v - d), y(e)), r = abs(e, g * (v - d), z(e)), t = abs(s, g * (w - d), z(s)); if (g > 0) cara(S, p, t, r, q, c, m); else cara(S, q, r, t, p, c, m); }, Y = (k: number) => (x: number) => M(x).y + k; A(Y(0), () => (dentro ? -0.55 : 0.05), H, REVOQUE); if (M(s).y < -2.2) { A(Y(1), Y(1.55), [0.16, 0.42, 0.72], [0.25, 0, dentro ? 0.1 : 0], 0.03); A(Y(1.55), Y(1.85), [0.8, 0.8, 0.78], [0.25, 0, dentro ? 0.1 : 0], 0.03); } S.viga(pt(s, g * (w - 0.35), 0.35), pt(e, g * (v - 0.35), 0.35), 0.5, 0.7, [0.6, 0.58, 0.54], REVOQUE);
      if (!dentro) S.viga(abs(s, g * (w + 0.15), 0.4), abs(e, g * (v + 0.15), 0.4), 0.3, 1.1, [0.58, 0.56, 0.52], REVOQUE); if (!dentro && !bajo) F.viga(abs(s, g * (w + 0.15), 1.3), abs(e, g * (v + 0.15), 1.3), 0.08, 0.08, HIERRO, METAL); }
    if (dentro) { cara(S, abs(s, w, -0.55), abs(s, -w, -0.55), abs(e, -v, -0.55), abs(e, v, -0.55), [0.3, 0.29, 0.28], REVOQUE); cara(S, abs(s, -w - 0.5, -0.02), abs(s, w + 0.5, -0.02), abs(e, v + 0.5, -0.02), abs(e, -v - 0.5, -0.02), [0.3, 0.26, 0.22], [0.95, 0, 0, 0.9]); for (const l of [-3.6, 3.6]) if (i % 2 === 0) F.viga(abs(s + 0.4, l, -0.62), abs(e - 0.4, l, -0.62), 0.35, 0.1, [1, 0.92, 0.75], LUZ); if (i % 4 === 0) S.viga(abs(s, -w, -0.75), abs(s, w, -0.75), 0.5, 0.4, H, REVOQUE); } }
  // bocas: viga con el nombre y la altura máxima
  for (const [s, g] of [[c0, -1], [c1, 1]]) { const m = M(s), ru = Math.atan2(m.tx * g, m.tz * g), Q = marcoEn(m.x, m.z, ru), w = m.ancho / 2 + 2, S = o.solido.en(m.x, m.z); bl(S, Q, -w, w, -0.95, 1.5, -0.5, 0.15, [0.62, 0.6, 0.55], REVOQUE); o.letreros.poner(Q(-6.5, -0.3, 0.2), Q(6.5, -0.3, 0.2), 1.3, { t: 'TÚNEL BICENTENARIO', b: 'altura máxima 4,20 m', fondo: '#0f4a86', letra: '#ffffff', px: 128, fuente: 'Arial, sans-serif' }, 0.7); for (const u of [-w + 1, w - 1]) S.tubo(Q(u, 1.5, -0.2), Q(u, 2.3, -0.2), 0.1, 0.1, 6, HIERRO, METAL); o.luces.push(m.x, m.z, 12); }
  via(o, [150, 885], [263, 991], 0.0); via(o, [263, 991], [420, 1142], 0.0); via(o, [153.5, 881.5], [266.5, 987.5], 0.0); via(o, [266.5, 987.5], [423.5, 1138.5], 0.0); T.poner(368, 1092, Math.atan2(157, 151), 5);
}

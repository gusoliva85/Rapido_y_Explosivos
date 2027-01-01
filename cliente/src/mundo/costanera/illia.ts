// Autopista Illia: las dos calzadas elevadas de verdad, sobre pilares con cabezal, cortando el barrio. El tramo que se viene abajo con la SÚPER va en `cae.illia`.
import { az, type Malla, type Mat, type RGB, type V3 } from '../geo';
import { enCorredor } from '../calzada';
import type { Ruta } from '../../nucleo/pista';
import { corr } from '../nueve/ferro';
import type { Obra } from '../nueve/nueve';
import { FAROL, MATE, METAL, PINTADO } from '../nueve/piezas';
import { type Barrio, grafiti, rec, tin } from './lamina';

type P2 = [number, number];
/** alto de la calzada elevada */ export const ALTO = 8;
/** calzada hacia el norte (por acá sube la ruta nueva) y hacia el centro [x, z] */
export const NORTE: P2[] = [[1876.9, 2347], [1897, 2274.6], [1920, 2205], [1949.6, 2130], [1971, 2078], [2018.8, 1971], [2034.4, 1924.6], [2041, 1878.7], [2041, 1838], [2034, 1798.5], [2014.7, 1748], [1991, 1711], [1960, 1674.5], [1920.6, 1641], [1885, 1615], [1801.6, 1561.7], [1624.6, 1450], [1483, 1367.3], [1410, 1321.7], [1326, 1267.3], [1269, 1227], [1215.5, 1182], [1146.6, 1122], [1068, 1046], [975, 958]];
export const SUR: P2[] = [[1854, 2355], [1872, 2293], [1899, 2212], [1932, 2123.6], [1953, 2073.5], [2002, 1967], [2019, 1916], [2023.6, 1864], [2020, 1820.7], [2005.7, 1771.6], [1979.6, 1725], [1944, 1687.6], [1897, 1651], [1790, 1580.6], [1605, 1457.4], [1439, 1358], [1317, 1283], [1240, 1227], [1151, 1154], [1120.6, 1123.8], [1050, 1053], [971.6, 974.8]];
/** lo que se cae al piso: desde donde termina la subida hasta pasar Flor de Otoño */
export const Z0 = 1738, Z1 = 1962; export const CAIDA = (x: number, z: number) => x > 1975 && z > Z0 && z < Z1;
/** metro y costado de un punto sobre la ruta que va por arriba; sin `tramo`, null */
export function sobreRuta(r: Ruta, x: number, z: number) { let m = 1e9, k = 0; for (let i = 0; i < r.n; i++) { const d = (r.x[i] - x) ** 2 + (r.z[i] - z) ** 2; if (d < m) { m = d; k = i; } } const p = r.largo / (r.n - 1), dx = x - r.x[k], dz = z - r.z[k]; return { s: k * p + dx * r.tx[k] + dz * r.tz[k], l: dx * -r.tz[k] + dz * r.tx[k], lejos: Math.sqrt(m) }; }
/** hasta qué metro de la ruta el piso queda torcido, y dónde se baja de la calzada */
export const MOVIDO = (r: Ruta) => r.pozos[0].s0 - 22, SALIDA = 1556;
/** de acá para el centro la calzada vieja se viene abajo entera: la ruta se abre a la derecha por su propia bajada y no queda nada por donde seguir derecho */
export const CORTE = [1440, 1547]; export const TRAMO_FIN = (x: number) => x > CORTE[0] && x < CORTE[1];
const H: Mat = [0.88, 0, 0, 0.4], C: RGB = [0.42, 0.4, 0.36], OSC: RGB = [0.3, 0.285, 0.26], ASF: RGB = [0.052, 0.053, 0.056], RAYA: RGB = [0.55, 0.54, 0.5];
interface Paso { x: number; y: number; z: number; tx: number; tz: number }
/** curva pareja cada `d` metros por los puntos dados */
export function pareja(L: P2[], d: number, y: (x: number, z: number) => number): Paso[] {
  const q = (i: number) => L[Math.max(0, Math.min(L.length - 1, i))], f: P2[] = []; for (let i = 0; i < L.length - 1; i++) for (let k = 0; k < 24; k++) { const t = k / 24, [a, b, c, e] = [q(i - 1), q(i), q(i + 1), q(i + 2)], g = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t * t * t); f.push([g(0), g(1)]); } f.push(L[L.length - 1]);
  const R: P2[] = [f[0]]; let u = 0; for (let i = 1; i < f.length; i++) { let [ax, az2] = f[i - 1]; const [bx, bz] = f[i]; let l = Math.hypot(bx - ax, bz - az2); while (u + l >= d) { const k = (d - u) / l; ax += (bx - ax) * k; az2 += (bz - az2) * k; R.push([ax, az2]); l = Math.hypot(bx - ax, bz - az2); u = 0; } u += l; }
  return R.map(([x, z], i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x, z, y: y(x, z), tx: (b[0] - a[0]) / l, tz: (b[1] - a[1]) / l }; });
}
const alt = (x: number) => (x > 1215 ? ALTO : Math.max(0.05, ALTO * (x - 1060) / 155));

/** corre la segunda calzada lo que haga falta para que su baranda no quede metida en la primera */
const separada = (S: Paso[], N: Paso[], d: number) => S.map((p) => { let m = 1e9, q = N[0]; for (const n of N) { const e = Math.hypot(n.x - p.x, n.z - p.z); if (e < m) { m = e; q = n; } } const l = (p.x - q.x) * -q.tz + (p.z - q.z) * q.tx, f = Math.abs(l) < d && Math.abs(l) > 1 ? Math.sign(l) * (d - Math.abs(l)) : 0; return { ...p, x: p.x - q.tz * f, z: p.z + q.tx * f }; });

export function illia(o: Obra, B2: Barrio) {
  const ruta = o.pista.rutas.find((r) => r.id === 'illia'), P = o.pista, bajo = o.bajo;
  const cinta = (T: Paso[], w: number, y0: number, sinBorde: (x: number, z: number, y: number) => boolean, farolLado: number, dibujaPiso = true, norte = false) => {
    if (norte && ruta) for (const q of ruta.pozos) for (const s of [q.s0, q.s1]) { /* la calzada se corta justo donde empieza y termina cada agujero */ const m = P.muestra(s, ruta); let i = 0, d = 1e9; T.forEach((t, k) => { const e = Math.hypot(t.x - m.x, t.z - m.z); if (e < d) { d = e; i = k; } }); const t = T[i], av = (m.x - t.x) * t.tx + (m.z - t.z) * t.tz; if (Math.abs(av) > 0.4) T.splice(av > 0 ? i + 1 : i, 0, { ...t, x: t.x + t.tx * av, z: t.z + t.tz * av }); }
    const at = (p: Paso, l: number, y: number): V3 => [p.x - p.tz * l, p.y + y, p.z + p.tx * l];
    for (let i = 0; i < T.length - 1; i++) {
      const a = T[i], b = T[i + 1], cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2, sr = norte && ruta && cx > SALIDA ? sobreRuta(ruta, cx, cz) : null, cayo = CAIDA(cx, cz), mov = !!sr && !cayo && cz < Z0 + 1 && sr.s < MOVIDO(ruta!), pz = sr ? ruta!.pozos.find((p) => sr.s > p.s0 && sr.s < p.s1) : undefined, fin = norte && !!ruta && TRAMO_FIN(cx), cae = cayo || mov || fin, CAE = o.cae.illia.en(cx, cz), S: Malla = (cae ? CAE : o.solido.en(cx, cz)), q = (l0: number, h0: number, l1: number, h1: number, c: RGB, m: Mat) => S.quad(at(a, l0, h0), at(a, l1, h1), at(b, l1, h1), at(b, l0, h0), c, m), h = w / 2;
      const qp = (M: Malla, l0: number, h0: number, l1: number, h1: number, c: RGB, m: Mat) => M.quad(at(a, l0, h0), at(a, l1, h1), at(b, l1, h1), at(b, l0, h0), c, m);
      if (pz) { /* lo que se va a desprender va aparte, con su panza; el resto del piso queda */ const A = Math.max(-h, pz.izq), B = Math.min(h, pz.der), F = o.solido.en(cx, cz); for (const [u, v, M] of [[-h, A, F], [A, B, CAE], [B, h, F]] as [number, number, Malla][]) if (v - u > 0.05) { qp(M, u, y0, v, y0, ASF, [0.85, 0, 0, 0.4]); qp(M, v, -0.75, u, -0.75, OSC, H); } } else if (dibujaPiso) { q(-h, y0, h, y0, ASF, [0.85, 0, 0, 0.4]); for (const l of [-h + 0.9, h - 0.9]) q(l - 0.08, y0 + 0.015, l + 0.08, y0 + 0.015, RAYA, MATE); if (i % 2 === 0) for (const l of [-h / 3, h / 3]) q(l - 0.08, y0 + 0.015, l + 0.08, y0 + 0.015, RAYA, MATE); }
      // canto, voladizo y cajón de hormigón
      const y = a.y > 2.4 ? 1 : 0, MI = pz && pz.izq < -h + 1 ? CAE : S, MD = pz && pz.der > h - 1 ? CAE : S; qp(MI, -h - 0.05, -0.75, -h - 0.05, y0, C, H); qp(MD, h + 0.05, y0, h + 0.05, -0.75, C, H); if (pz) { /* sin cajón: por el agujero se ve la calle de abajo */ } else if (y) { q(-h * 0.48, -0.95, -h - 0.05, -0.75, OSC, H); q(h + 0.05, -0.75, h * 0.48, -0.95, OSC, H); q(-h * 0.4, -2.1, -h * 0.48, -0.95, OSC, H); q(h * 0.48, -0.95, h * 0.4, -2.1, OSC, H); q(h * 0.4, -2.1, -h * 0.4, -2.1, OSC, H); } else { q(-h - 0.05, -a.y - 0.3, -h - 0.05, -0.7, OSC, H); q(h + 0.05, -0.7, h + 0.05, -a.y - 0.3, OSC, H); }
      // parapetos con las marcas del encofrado y grafitis por afuera
      for (const l of [-1, 1]) { const m = at(a, l * (h - 0.35), 0), m2 = at(b, l * (h - 0.35), 0); if (sinBorde(m[0], m[2], a.y) || sinBorde(m2[0], m2[2], a.y)) continue; const g = l * h, SB = l < 0 ? MI : MD, f = l * (h - 0.28), e = l * (h - 0.55), k = (u: number, hu: number, v: number, hv: number) => (l > 0 ? qp(SB, u, hu, v, hv, C, H) : qp(SB, v, hv, u, hu, C, H)); k(e, y0, f, 0.9); k(f, 0.9, g, 0.9); k(g, 0.9, g, y0); if (!bajo) { const N = at(a, l * (h - 0.14), 1.25), M = at(b, l * (h - 0.14), 1.25), D = cae || SB === CAE ? SB : o.solido.medio(cx, cz); D.viga(N, M, 0.07, 0.07, [0.4, 0.41, 0.42], METAL); if (i % 2 === 0) D.viga(at(a, l * (h - 0.14), 0.9), N, 0.06, 0.06, [0.4, 0.41, 0.42], METAL); }
        if (!cae && !pz && !bajo && az(i, l * 7 + w) < 0.1 && i + 3 < T.length && a.y > 5) { const F = B2.fino.en(cx, cz), n = (az(i, 3) * 4) | 0, c = T[i + 1], u = l * (h + 0.09), A = at(a, u, -0.62), D = at(c, u, -0.62), U = (p: V3): V3 => [p[0], p[1] + 1.45, p[2]]; if (l < 0) F.quad(D, A, U(A), U(D), grafiti(n), { c: tin(0.95) }); else F.quad(A, D, U(D), U(A), grafiti(n), { c: tin(0.95) }); } }
      // junta de dilatación, farol y pilar
      if (i % 5 === 0 && a.y > 3 && !pz) { q(-h, y0 + 0.02, h, y0 + 0.02, ASF, MATE); pilar(a, w, S); }
      if (i % 7 === 3 && farolLado && !pz && !(norte && (cayo || mov || fin)) && !(ruta && enCorredor(ruta, at(a, farolLado * (h - 0.2), 0)[0], at(a, farolLado * (h - 0.2), 0)[2], 0.3, a.y))) { const p = at(a, farolLado * (h - 0.2), 0.8), r = at(a, farolLado * (h - 4), 10.6), D = cae ? S : sr ? CAE /* los de arriba se van viniendo abajo mientras se pasa */ : bajo ? S : o.solido.medio(cx, cz); D.tubo(p, [p[0], p[1] + 9.2, p[2]], 0.13, 0.08, 6, [0.45, 0.46, 0.47], METAL); D.viga([p[0], p[1] + 9.1, p[2]], r, 0.07, 0.07, [0.45, 0.46, 0.47], METAL); D.caja(r[0], r[1] - 0.08, r[2], 0.35, 0.13, 0.9, Math.atan2(a.tz, -a.tx), [1, 0.76, 0.46], FAROL, true); if (a.y < 3 || i % 14 === 3) o.luces.push(a.x, a.z, 12); }
    }
  };
  /** pilar de cabezal en T, como los de la Illia */
  function pilar(a: Paso, w: number, S: Malla) {
    let l = 0; for (const c of [0, -2.6, 2.6, -4.4, 4.4, -6.2, 6.2]) { const x = a.x - a.tz * c, z = a.z + a.tx * c; if (corr(o, x, z) > 2.2 && !P.rutas.some((r) => r !== P.principal && enCorredor(r, x, z, 2, 0))) { l = c; break; } if (c === 6.2) return; } const ru = Math.atan2(a.tx, a.tz), x = a.x - a.tz * l, z = a.z + a.tx * l, y1 = a.y - 2.05, R = 1.15;
    S.caja(x, 0, z, 3.4, 0.35, 3.4, ru, OSC, H); S.tubo([x, 0, z], [x, y1 - 1.3, z], R, R, bajo ? 8 : 14, C, H); const h = w * 0.36, s = Math.sin(ru), k = Math.cos(ru), p = (u: number, y: number, g: number): V3 => [a.x + k * u + s * g, y, a.z - s * u + k * g], e = 0.95, L = -l; for (const g of [-e, e]) { const A = p(L - 1.2, y1 - 1.35, g), D = p(L + 1.2, y1 - 1.35, g), E = p(h, y1, g), F = p(-h, y1, g); if (g > 0) S.quad(A, D, E, F, C, H); else S.quad(D, A, F, E, C, H); } S.quad(p(-h, y1, -e), p(L - 1.2, y1 - 1.35, -e), p(L - 1.2, y1 - 1.35, e), p(-h, y1, e), OSC, H); S.quad(p(L + 1.2, y1 - 1.35, -e), p(h, y1, -e), p(h, y1, e), p(L + 1.2, y1 - 1.35, e), OSC, H); S.quad(p(L - 1.2, y1 - 1.35, -e), p(L + 1.2, y1 - 1.35, -e), p(L + 1.2, y1 - 1.35, e), p(L - 1.2, y1 - 1.35, e), OSC, H);
    if (!bajo && !CAIDA(a.x, a.z) && az(Math.round(a.x), 5) < 0.6) { /* firmas alrededor de la columna */ const F = B2.fino.en(x, z), n = 4 + ((az(Math.round(a.z), 9) * 8) | 0), g0 = az(Math.round(a.x), 2) * 6.3, r2 = R + 0.03, z4 = grafiti(n); for (let i = 0; i < 5; i++) { const t = (j: number, y: number): V3 => [x + Math.sin(g0 + j * 0.42) * r2, y, z + Math.cos(g0 + j * 0.42) * r2]; F.quad(t(i, 0.9), t(i + 1, 0.9), t(i + 1, 2.2), t(i, 2.2), rec(z4, i / 5, (i + 1) / 5), { c: tin(1) }); } }
  }
  const dentroRuta = (x: number, z: number, y: number) => !!ruta && enCorredor(ruta, x, z, 0.4, y) && x < SALIDA;
  const N = pareja(NORTE, 6, alt), S = separada(pareja(SUR, 6, alt), N, 18.7); cinta(N, 20, -0.03, dentroRuta, 1, true, true); cinta(S, 16, -0.1, () => false, -1);
  // bajada por donde vuelve la ruta: se despega de la calzada norte
  if (ruta) { const T: Paso[] = []; for (let i = 0; i < ruta.n; i += 3) { const x = ruta.x[i], z = ruta.z[i], y = ruta.y[i]; if (x < CORTE[1] + 6 && y > 0.05) T.push({ x, y, z, tx: ruta.tx[i], tz: ruta.tz[i] }); } const enN = (x: number, z: number) => N.some((p) => Math.abs(p.x - x) < 12 && Math.hypot(p.x - x, p.z - z) < 9.6); if (T.length > 2) cinta(T, 18.4, -0.14, (x, z) => x > CORTE[1] && enN(x, z), 0); }
  // autos que quedaron parados arriba: la autopista está cortada por la carrera
  for (let i = 12; i < S.length - 40; i += 9) { const a = S[i]; if (a.y < 7 || CAIDA(a.x, a.z) || Math.abs(a.x - 2010) < 60 && a.z > 1840) continue; const l = az(i, 1) * 9 - 4.5, x = a.x - a.tz * l, z = a.z + a.tx * l, ru = Math.atan2(a.tx, a.tz) + (az(i, 2) - 0.5) * 0.3, G = bajo ? null : o.solido.medio(x, z); if (!G) break; auto(G, x, a.y - 0.1, z, ru, i); }
}
/** auto común de bajo costo: caja con cabina, vidrios y ruedas */
export function auto(S: Malla, x: number, y: number, z: number, ru: number, n: number, quemado = false) {
  const COL: RGB[] = [[0.5, 0.5, 0.5], [0.72, 0.71, 0.68], [0.05, 0.06, 0.07], [0.4, 0.03, 0.02], [0.04, 0.1, 0.28], [0.3, 0.29, 0.26]], c: RGB = quemado ? [0.1, 0.05, 0.03] : COL[n % 6], m: Mat = quemado ? [0.95, 0.2, 0] : [0.3, 0.35, 0], V: Mat = quemado ? MATE : [0.1, 0.5, 0], s = Math.sin(ru), k = Math.cos(ru), p = (u: number, h: number, g: number): V3 => [x + k * u + s * g, y + h, z - s * u + k * g], b = quemado ? 0.12 : 0.3;
  S.caja(...p(0, b, 0), 1.72, 0.52, 4.2, ru, c, m, true); const A: [number, number, number][] = [[0.8, b + 0.5, 1.05], [0.66, b + 1.06, 0.35], [0.66, b + 1.06, -1.05], [0.8, b + 0.5, -1.7]], N: RGB = quemado ? [0.02, 0.02, 0.02] : [0.03, 0.04, 0.05];
  for (let i = 0; i < 3; i++) { const [w0, h0, g0] = A[i], [w1, h1, g1] = A[i + 1]; S.quad(p(-w0, h0, g0), p(w0, h0, g0), p(w1, h1, g1), p(-w1, h1, g1), i === 1 ? c : N, i === 1 ? m : V); } for (const l of [-1, 1]) { const q = A.map(([w, h, g]) => p(w * l, h, g)); if (l > 0) S.quad(q[0], q[3], q[2], q[1], N, V); else S.quad(q[3], q[0], q[1], q[2], N, V); for (const g of [1.3, -1.3]) if (!quemado) S.tubo(p(0.7 * l, 0.31, g), p(0.88 * l, 0.31, g), 0.31, 0.31, 9, [0.02, 0.02, 0.02], MATE, true); if (!quemado) { S.caja(...p(0.62 * l, b + 0.22, 2.09), 0.34, 0.16, 0.05, ru, [0.8, 0.8, 0.75], PINTADO); S.caja(...p(0.62 * l, b + 0.22, -2.09), 0.34, 0.16, 0.05, ru, [0.45, 0.02, 0.015], PINTADO); } }
}

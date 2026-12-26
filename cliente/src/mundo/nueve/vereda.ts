// El atajo de la esquina de Florida y Corrientes: un pasaje cubierto, con locales de los dos lados, techo de hierro y mesas y puestos en el medio que se llevan por delante.
// `s` son metros sobre la ruta `vereda` y `l` metros a la derecha de su eje (la calle tiene 9 de ancho: el borde está en 4,5).
import type { Obra } from './nueve';
import { Locales, type Rubro } from './locales';
import { dentro, type RGB, type V3 } from '../geo';
import { PUESTOS_VEREDA } from '../rompibles-tipos';
import { AMA, BLA, CALIDO, CELE, CREMA, enCola, type Frente, ORO, P0, P1, PARIS, ROJO, taller, VERDE, VID } from './peatonal';
import { balaustrada, bl, bola, domo, letrero, MATE, METAL, muro, murosDe, piedra, PINTADO, pl, prisma, revolucion, REVOQUE, techo } from './piezas';

/** huellas del mapa que quedan debajo del pasaje o de sus lotes */
export const propios: string[] = ['vereda'];
type Vid = keyof typeof VID;
const HI: RGB = [0.035, 0.12, 0.095], TA: RGB[][] = [[[0.6, 0.03, 0.03], BLA], [[0.03, 0.3, 0.13], BLA], [[0.04, 0.24, 0.5], BLA], [[0.7, 0.34, 0.03], BLA]];

export function vereda(o: Obra) {
  if (!o.pista.rutas.some((r) => r.id === 'vereda')) return; const cola = enCola(o), LO = new Locales(o, 'vereda'), T = taller(cola.o, 16, 0.55), V = o.pista.carril('vereda'), { bajo } = o, P = (s: number, l: number): [number, number] => { const p = V.punto(s, l); return [p.x, p.z]; };
  // ---------- terreno: lo que el mapa tenía ahí se va ----------
  let cine: number[] | null = null; for (const e of o.mapa.edificios) if (!e.k && Math.hypot(e.p[0] - 515, e.p[1] + 20) < 380) { let toca = false; for (let s = 34; s <= 132 && !toca; s += 2) for (let l = -12; l <= (s > 56 && s < 124 ? 21 : 6); l += 1.5) if (dentro(e.p, ...P(s, l)) && T.borde(...P(s, l)) > 0) { toca = true; break; } if (toca) { e.k = 'vereda'; if (dentro(e.p, 530, 14)) cine = e.p; } }
  for (let s = 26; s <= 142; s += 1.5) for (let l = -20; l <= (s > 56 && s < 126 ? 22 : 8); l += 1.5) { const p = P(s, l); if (T.borde(...p) > 1) o.oc.ocupar(...p, 1); }
  const frente = (a: [number, number], b: [number, number], h: number, libre: number): Frente => { const w = muro(...a, ...b), m = w.Q(w.L / 2, 0, 0); return { ...w, h, S: o.solido.en(m[0], m[2]), M: o.solido.medio(m[0], m[2]), F: bajo ? null : o.solido.fino(m[0], m[2]), libre }; };
  /** cartel pintado sobre la banda: dos triángulos en vez de letras corpóreas */
  const css = (c: RGB, k = 1) => '#' + c.map((v) => Math.round(255 * Math.min(1, v * k) ** 0.4545).toString(16).padStart(2, '0')).join('');
  const local = (f: Frente, a: number, b: number, h: number, v: Vid, c: RGB, n: string, neon: RGB | null, t: number) => { LO.local(f.S, f.M, f.Q, a, b, h, v as Rubro, c, 2.4); T.foco(f.Q, (a + b) / 2, 2.4, 6); if (t >= 0) { const s = Math.max(0.5, Math.min(1.7, f.libre - 0.65)), g = 8, w = b - a, y1 = h - 1.03, y0 = y1 - s * 0.42, { Q, M } = f; for (let i = 0; i < g; i++) { const u = a + (w * i) / g, u1 = a + (w * (i + 1)) / g, q = TA[t % 4][i % 2]; M.quad(Q(u, y0, s), Q(u1, y0, s), Q(u1, y1, 0.12), Q(u, y1, 0.12), q, [0.85, 0, 0, 0.6]); M.quad(Q(u1, y0 - 0.02, s), Q(u, y0 - 0.02, s), Q(u, y1 - 0.02, 0.12), Q(u1, y1 - 0.02, 0.12), q, MATE); pl(M, Q, u, u1, y0 - 0.26, y0, s, q, MATE); } } const w = Math.min(b - a - 0.5, n.length * 0.62 + 0.6), m = (a + b) / 2; T.poner(f.Q, m - w / 2, m + w / 2, h - 0.95, 0.85, 0.14, { t: n, fondo: css(c), letra: neon ? css(neon, 1.5) : '#f3d58c', fuente: neon ? undefined : 'Georgia, "Times New Roman", serif', px: 32 }, neon ? 0.8 : 0.45); };

  // ---------- la mano derecha: cuatro casas de altos ----------
  type Loc = [Vid, RGB, string, RGB | null, number];
  const lotes: [number, number, number, RGB, Loc[], Parameters<typeof T.casa>[1]['v'], Parameters<typeof T.casa>[1]['bal'], Parameters<typeof T.casa>[1]['remate']][] = [
    [58.5, 74, 21, PARIS, [['libros', [0.05, 0.13, 0.09], 'LIBRERÍA EL ATAJO', null, 1], ['dulces', [0.24, 0.05, 0.05], 'ALFAJORES', AMA, 0]], 'front', 'corrido', 'mansarda'],
    [74, 90, 27, [0.4, 0.2, 0.13], [['bar', [0.09, 0.05, 0.03], 'CAFÉ LA VEREDA', CALIDO, 0], ['cuero', [0.16, 0.09, 0.04], 'TALABARTERÍA', null, 3]], 'lisa', 'uno', 'escalon'],
    [90, 106, 17, CREMA, [['comida', [0.5, 0.05, 0.04], 'EMPANADAS', AMA, 0], ['joyas', [0.03, 0.05, 0.13], 'RELOJERÍA', null, 2]], 'arco', 'piedra', 'baranda'],
    [106, 121, 24, [0.42, 0.44, 0.42], [['camisetas', [0.04, 0.2, 0.42], 'LA CAMISETA', BLA, 2], ['bar', [0.05, 0.14, 0.08], 'BAR 24 HORAS', VERDE, 1]], 'guarda', 'corrido', 'mansarda'],
  ];
  lotes.forEach(([s0, s1, h, c, L, v, bal, remate], i) => {
    const A = P(s1, 6.6), B = P(s0, 6.6), C = P(s0, 20), D = P(s1, 20), f = frente(A, B, h, 1.4), m = i === 1 ? REVOQUE : P0, cm: RGB = [0.24 + c[0] * 0.42, 0.23 + c[1] * 0.42, 0.2 + c[2] * 0.42];
    pl(f.S, f.Q, 0, f.L, 4.7, h, 0, c, m); for (const [a, b] of [[B, C], [C, D], [D, A]] as const) { const w = muro(...a, ...b); pl(f.S, w.Q, 0, w.L, 0, h, 0, cm, REVOQUE); if (a !== C) T.medianera(w.Q, w.L, h, 14); } techo(f.S, [...A, ...B, ...C, ...D], h, [0.2, 0.19, 0.18], MATE);
    L.forEach(([vi, co, n, ne, t], j) => local(f, (f.L * j) / 2 + 0.06, (f.L * (j + 1)) / 2 - 0.06, 4.7, vi, co, n, ne, t)); T.casa(f, { h, pb: 4.7, n: 4, c, m, y: 5.4, pisos: Math.round((h - 6) / 3.7), v, bal, remate, vw: 1.3, cs: 0.8 });
    if (i === 1) T.torre(f, f.L - 0.8, 13.5, 24, 0.3, 1.6, 'CAFE', [0.09, 0.03, 0.02], ORO, AMA); if (i === 3) T.bander(f.M, f.Q, f.L / 2, 9.5, 0.4);
  });

  // ---------- la isla: una hilera baja de locales entre el pasaje y la curva ----------
  const H = 9.4, IS = 7, a0 = 54, a1 = 112, si = (i: number) => a0 + ((a1 - a0) * i) / IS, c: RGB = [0.5, 0.45, 0.36], fondo = (s: number): [number, number] => { let a = 6.2, b = 24; for (let k = 0; k < 16; k++) { const m = (a + b) / 2; if (T.borde(...P(s, -m)) > 3.7) a = m; else b = m; } return P(s, -a); };
  { const X: number[] = [], Y: number[] = [], nom: Loc[] = [['dulces', [0.45, 0.05, 0.16], 'HELADOS', BLA, 0], ['zapatos', [0.13, 0.08, 0.05], 'LUSTRADOR', null, 3], ['ropa', [0.05, 0.05, 0.06], 'PONCHOS', AMA, -1], ['libros', [0.1, 0.05, 0.13], 'DISCOS', ROJO, 2], ['joyas', [0.03, 0.12, 0.1], 'ANTICUARIO', null, 1], ['camisetas', [0.03, 0.17, 0.38], 'RECUERDOS', BLA, 2], ['comida', [0.42, 0.18, 0.02], 'CHORIPÁN', AMA, 0]], fuera: Loc[] = [['bar', [0.09, 0.04, 0.03], 'LA ESQUINA', AMA, 0], ['electro', [0.03, 0.05, 0.14], 'RADIOS', CELE, -1], ['ropa', [0.3, 0.03, 0.05], 'SASTRERÍA', null, 0], ['cuero', [0.14, 0.08, 0.04], 'CUEROS', null, 3], ['libros', [0.04, 0.13, 0.09], 'REVISTAS', null, 1], ['dulces', [0.36, 0.05, 0.05], 'CARAMELOS', BLA, 0], ['cambio', [0.03, 0.14, 0.09], 'CAMBIO', AMA, -1]];
    for (let i = 0; i <= IS; i++) { X.push(...P(si(i), -6.2)); Y.unshift(...((q) => [q[0], q[1]])(fondo(si(i)))); } const S = o.solido.en(X[6], X[7]); techo(S, [...X, ...Y], H, [0.24, 0.2, 0.17], MATE);
    for (const [q, w] of [[fondo(a0), P(a0, -6.2)], [P(a1, -6.2), fondo(a1)]] as const) { const f = frente(q, w, H, 1); pl(f.S, f.Q, 0, f.L, 0, H, 0, c, P1); T.cornisa(f, H - 0.5, 0.7, 0.4, c, P0); if (f.L > 3) { T.posta(f, f.L / 2, 1, Math.min(2.4, f.L - 1.6), 2); letrero(f.M, T.sub(f.Q, f.L / 2), 'PASAJE', 6.6, 0.75, 0.12, 0.05, 0.2, ORO, METAL, AMA); } }
    for (let i = 0; i < IS; i++) for (const d of [0, 1]) { const f = d ? frente(fondo(si(i + 1)), fondo(si(i)), H, 1.5) : frente(P(si(i), -6.2), P(si(i + 1), -6.2), H, 1.1), [v, co, n, ne, t] = (d ? fuera : nom)[i];
      pl(f.S, f.Q, 0, f.L, 4.5, H, 0, c, P0); local(f, 0.3, f.L - 0.3, 4.5, v, co, n, ne, t); for (const u of [0.15, f.L - 0.15]) bl(f.S, f.Q, u - 0.15, u + 0.15, 0, H - 0.6, 0, 0.22, c, P1); T.cornisa(f, 4.5, 0.4, 0.3, c, P0); T.cornisa(f, H - 0.5, 0.7, 0.55, c, P0); for (const u of [0.28, 0.72]) T.vent(f, f.L * u, 5.7, 1.5, 2.5, c, P0, bajo ? 'lisa' : 'arco'); if (!bajo) balaustrada(f.M, f.Q(0.1, H + 0.2, -0.15), f.Q(f.L - 0.1, H + 0.2, -0.15), c, P0, 4); }
    // la sala del cine asoma por arriba, en la huella de siempre: de ahí cuelgan la marquesina y el cartel que pone la avenida
    if (cine) { const p = cine as number[]; prisma(o.solido.en(p[0], p[1]), p, 0, 21, [0.3, 0.13, 0.11], REVOQUE); for (const w of murosDe(p, 3)) T.cornisa({ Q: w.Q, L: w.L, h: 21, S: o.solido.en(p[0], p[1]), M: o.solido.medio(p[0], p[1]), F: null, libre: 0 }, 20.3, 0.7, 0.4, c, P0); }
    // la proa: un templete con cúpula de cobre que se ve al llegar por Florida
    const [x, z] = P(a0 + 3.4, -8.6), M = o.solido.medio(x, z), n = bajo ? 8 : 14; revolucion(S, x, z, [[2.1, H], [2.1, H + 0.6], [1.8, H + 0.7], [1.8, H + 3.6], [2.3, H + 3.8], [2.3, H + 4.2]], n, c, piedra(0, 0.2)); revolucion(S, x, z, domo(2.1, H + 4.2, 2.4, 6, 0.3), n, (k) => (k % 2 ? [0.2, 0.36, 0.3] : [0.15, 0.28, 0.23]), [0.6, 0.1, 0]); M.tubo([x, H + 6.5, z], [x, H + 9.4, z], 0.07, 0.03, 5, ORO, METAL); bola(M, [x, H + 7.2, z], 0.3, ORO, METAL, 6); for (let i = 0; i < 8; i++) { const a = i * 0.785; M.caja(x + Math.sin(a) * 1.8, H + 1, z + Math.cos(a) * 1.8, 0.7, 2.1, 0.1, a, [0.75, 0.5, 0.22], [0.4, 0, 0.3]); } }

  // ---------- el techo de hierro: costillas en arco, correas y globos, todo arriba de 7,6 m ----------
  { const Y0 = 7.7, FL = 3.3, n = bajo ? 6 : 10, arco = (s: number, k: number): V3 => { const l = -6.2 + 12.8 * k, q = P(s, l); return [q[0], Y0 + FL * Math.sin(k * Math.PI), q[1]]; }, cost: number[] = []; for (let s = 59; s <= 118; s += 7) cost.push(s);
    for (const s of cost) { const [x, z] = P(s, 0), S = o.solido.en(x, z), M = o.solido.medio(x, z); for (let i = 0; i < n; i++) S.tubo(arco(s, i / n), arco(s, (i + 1) / n), 0.13, 0.13, 4, HI, PINTADO); if (!bajo) for (let i = 1; i < n; i++) { const p = arco(s, i / n), q = arco(s, i / n); q[1] = Y0 + 0.1; if (i % 2 && p[1] - q[1] > 1) M.tubo(q, p, 0.03, 0.03, 3, HI, PINTADO); }
      S.tubo(arco(s, 0), arco(s, 1), 0.05, 0.05, 4, HI, PINTADO); for (const k of [0.27, 0.73]) { const p = arco(s, k); p[1] = 8.15; M.tubo([p[0], arco(s, k)[1], p[2]], p, 0.025, 0.025, 3, HI, PINTADO); bola(M, p, 0.3, [0.85, 0.72, 0.5], [0.3, 0, 0.9], bajo ? 6 : 8); } if (cost.indexOf(s) % 2) o.luces.push(x, z, 4.5); }
    for (let j = 0; j + 1 < cost.length; j++) { const [x, z] = P(cost[j], 0), S = o.solido.en(x, z); for (const k of bajo ? [0.25, 0.5, 0.75] : [0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.88]) S.tubo(arco(cost[j], k), arco(cost[j + 1], k), k === 0.5 ? 0.1 : 0.05, k === 0.5 ? 0.1 : 0.05, 4, HI, PINTADO); } }

  // ---------- los portales: se tiene que ver desde media cuadra que por ahí se pasa ----------
  const portal = (s: number, t: string, neon: RGB, chico: string | null) => { const A = P(s, -5.45), B = P(s, 5.45), [x, z] = P(s, 0), S = o.solido.en(x, z), M = o.solido.medio(x, z), ru = V.punto(s).rumbo;
    /* de frente al que llega: a su izquierda queda l negativo */ const { Q, L: W } = muro(...A, ...B); for (const [a, b] of [A, B]) { S.caja(a, 0, b, 0.8, 1.2, 0.8, ru, [0.4, 0.37, 0.31], P0); S.caja(a, 1.2, b, 0.42, 7.2, 0.42, ru, HI, PINTADO); S.caja(a, 8.4, b, 0.75, 0.35, 0.75, ru, ORO, METAL); bola(S, [a, 9.2, b], 0.45, [0.85, 0.7, 0.48], [0.3, 0, 0.9], bajo ? 6 : 10); o.luces.push(a, b, 6); }
    bl(S, Q, 0.2, W - 0.2, 7.35, 9.05, -0.18, 0.18, [0.03, 0.05, 0.05], PINTADO); bl(M, Q, 0.2, W - 0.2, 9.05, 9.17, -0.24, 0.24, ORO, METAL); bl(M, Q, 0.2, W - 0.2, 7.27, 7.36, -0.24, 0.24, ORO, METAL); T.poner(Q, 0.3, W - 0.3, 7.4, 1.6, 0.21, { t, fondo: '#0a1b18', letra: css(neon, 1.6), fuente: 'Georgia, "Times New Roman", serif', px: 100 }, 0.95);
    if (chico) { for (let i = 0; i < 12; i++) { const k = i / 12, k1 = (i + 1) / 12, y = (u: number) => 9.1 + 1.9 * Math.sin(u * Math.PI); S.tubo(Q(1.4 + (W - 2.8) * k, y(k), 0), Q(1.4 + (W - 2.8) * k1, y(k1), 0), 0.11, 0.11, 4, HI, PINTADO); if (i) bola(M, Q(1.4 + (W - 2.8) * k, y(k) + 0.16, 0), 0.13, CALIDO, [0.4, 0, 0.4], 6); } letrero(M, T.sub(Q, W / 2), chico, 9.35, 1.25, 0.24, 0.05, 0.25, AMA, [0.4, 0, 0.17]);
      // cabrios de neón en los dos postes: apuntan hacia adentro del pasaje
      for (const u of [0.05, W - 0.05]) for (let i = 0; i < 3; i++) for (const e of [-1, 1]) M.viga(Q(u - 0.18 * e, 3 + i * 1.1, 0.27), Q(u, 3.45 + i * 1.1, 0.27), 0.08, 0.08, AMA, [0.4, 0, 0.6]); } };
  portal(45, 'PASAJE', CALIDO, 'ATAJO'); portal(121.5, 'PASAJE', AMA, null); // sin nombres de lugar: esos van en pantalla (regla 66)

  // ---------- lo que se rompe ----------
  PUESTOS_VEREDA.forEach(([t, s, l, g = 0], i) => { const p = V.punto(s, l); o.rompe.poner(t, p.x, p.y + 0.02, p.z, p.rumbo + Math.PI + g, i); });
  LO.construir(); cola.pintar();
}

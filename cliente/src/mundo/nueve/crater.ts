// La subida del subte al Teatro Colón: el frente de Libertad se vino abajo, hundió la calle hasta el túnel y quedó de rampa. Losas de asfalto, paños de fachada, columnas partidas y la marquesina retorcida.
// Aparece recién con la SÚPER del Obelisco, igual que el túnel (`subte.ts`) y la sala (`colon_adentro.ts`). Del otro lado del teatro, los restos de la pared del fondo del escenario sobre Cerrito.
import * as THREE from 'three';
import type { Pista, Ruta } from '../../nucleo/pista';
import { azar, type Malla, type Mat, type RGB, type Sectores, type V3 } from '../geo';
import { bajada, crater } from './subte';
import { bloque, losas } from '../ruina';

const ASF: RGB[] = [[0.2, 0.2, 0.205], [0.235, 0.232, 0.23], [0.17, 0.17, 0.176], [0.26, 0.252, 0.245]], PIE: RGB[] = [[0.47, 0.41, 0.31], [0.4, 0.345, 0.255], [0.52, 0.465, 0.36]], HOR: RGB[] = [[0.34, 0.33, 0.31], [0.27, 0.26, 0.245]], TIERRA: RGB = [0.13, 0.1, 0.075], LAD: RGB = [0.32, 0.14, 0.08], PINT: RGB = [0.72, 0.71, 0.66], HIE: RGB = [0.3, 0.14, 0.075], VERDE: RGB = [0.028, 0.05, 0.042];
const H: Mat = [0.92, 0, 0, 0.45], P: Mat = [0.85, 0, 0, 0.8], M: Mat = [0.6, 0.45, 0], L: Mat = [0.8, 0, 0];
const _e = new THREE.Euler(), _v = new THREE.Vector3();

export function construirCrater(pista: Pista, nace: Sectores, bajo: boolean) {
  if (!pista.rutas.some((q) => q.id === 'subte')) return; const r: Ruta = pista.ruta('subte'), [a0, a1] = crater(r), rnd = azar(777), S = (x: number, z: number) => nace.en(x, z), R = (a: number, b: number) => a + rnd() * (b - a), de = <T,>(l: T[]) => l[Math.floor(rnd() * l.length)];
  const lado = (i: number, l: number, y: number): V3 => [r.x[i] - r.tz[i] * l, y, r.z[i] + r.tx[i] * l], rumbo = (i: number) => Math.atan2(r.tx[i], r.tz[i]);
  let puerta = a1; while (r.x[puerta] < -203.6) puerta++; let fondo = puerta; while (r.x[fondo] < -96.8) fondo++; /** el labio de la rampita: última muestra de arriba. `calle`: la primera de abajo. `vuelta`: donde empieza otra vez la avenida */ let labio = fondo; while (r.x[labio + 1] < -84.4) labio++; let calle = labio; while (r.y[calle] > 0.02) calle++; let vuelta = calle; while (r.propio[vuelta]) vuelta++;

  // ================= piso: la calle partida en losas. Abajo tierra; arriba, cada losa por su lado, siempre al ras de por donde se pasa =================
  /** `teatro`: cuánto del piso son paños de la fachada caída */
  const partida = (i0: number, i1: number, teatro: (i: number) => number) => losas({ S, rnd, bajo, calle: ASF, edificio: PIE, hormigon: HOR, tierra: TIERRA }, r, i0, i1, teatro);
  partida(a0, puerta, (i) => (r.x[i] < -250 ? 0.16 : r.x[i] < -226 ? 0.34 : 0.6)); partida(fondo, labio, () => 0.62);

  const [o0, o1] = bajada(r); partida(o0, o1 + 2, () => 0.12);

  // ================= escombro al costado: nunca adentro de la calzada =================
  const orilla = (i: number, s: number, m: number) => s * (r.ancho[i] / 2 + 0.45 + m);
  const cascote = (x: number, y: number, z: number, t: number, c: RGB = de(rnd() < 0.62 ? PIE : rnd() < 0.5 ? HOR : [LAD])) => bloque(S(x, z), [x, y, z], [t * R(1, 1.7), t * R(0.6, 1), t * R(0.9, 1.4)], [R(-0.5, 0.5), R(0, 6.3), R(-0.5, 0.5)], c, H, 0.45, rnd);
  const hierros = (x: number, y: number, z: number, n: number, l = 1.6) => { if (bajo) return; for (let k = 0; k < n; k++) { const u = x + R(-0.7, 0.7), w = z + R(-0.7, 0.7); S(x, z).viga([u, y, w], [u + R(-0.7, 0.7), y + R(0.5, l), w + R(-0.7, 0.7)], 0.07, 0.07, HIE, M); } };
  for (let i = a0 - 1; i < puerta - 1; i++) for (const s of [-1, 1]) { const hondo = r.y[i] < -1.2, n = bajo ? 1 : 3;
    if (hondo) { // borde del cráter arriba: la calle mordida, levantada para afuera, y tierra a la vista
      const p = lado(i, orilla(i, s, 3.6), 0.25), f = (k: number, m: number, y: number) => lado(k, orilla(k, s, m), y), Mm = S(p[0], p[2]), t0 = f(i, -0.15, r.y[i] - 0.04), t1 = f(i + 1, -0.15, r.y[i + 1] - 0.04), u0 = f(i, 2.9, -0.2 + R(-0.5, 0)), u1 = f(i + 1, 2.9, -0.2), c: RGB = rnd() < 0.5 ? TIERRA : [0.2, 0.16, 0.12]; if (s > 0) Mm.quad(t1, t0, u0, u1, c, H); else Mm.quad(t0, t1, u1, u0, c, H);
      for (let q = 0; q < (bajo ? 2 : 5); q++) { const t = R(0.45, 1.05), m = t * 0.8 + R(0, 2.1), e = f(i, m, r.y[i] * (1 - m / 3) + t * 0.18); cascote(e[0], e[1], e[2], t); } if (i % 3 === 0) { const e = f(i, 1.2, r.y[i] * 0.6); hierros(e[0], e[1], e[2], 2); }
      if (i % 2) bloque(S(p[0], p[2]), p, [R(2, 3.4), 0.45, R(2.2, 3.6)], [0, rumbo(i) + R(-0.2, 0.2), -s * R(0.12, 0.42)], de(ASF), H, 0.35, rnd); else hierros(p[0], -0.3, p[2], 1, 1.1); for (let q = 0; q < n; q++) { const t = R(0.5, 1.2), e = lado(i, orilla(i, s, R(4.4, 7.5)), t * 0.25); cascote(e[0], e[1], e[2], t); } continue; }
    for (let q = 0; q < n; q++) { const t = R(0.55, 1.15) * (q ? 1.25 : 1), e = lado(i, orilla(i, s, t * 0.85 + q * R(0.8, 2.1)), Math.max(0, r.y[i]) + t * 0.28); if (e[0] > -205.6) continue; cascote(e[0], e[1], e[2], t); if (rnd() < 0.2) hierros(e[0], e[1], e[2], 2); } }
  /** columna partida, acostada: tambores con su canto roto */
  const columna = (a: V3, b: V3, rad: number, cap = false) => { const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), Mm = S(a[0], a[2]), en = (t: number): V3 => [a[0] + (d[0] * t) / l, a[1] + (d[1] * t) / l, a[2] + (d[2] * t) / l]; Mm.tubo(a, b, rad, rad * 0.92, bajo ? 7 : 12, PIE[0], P, true); Mm.tubo(b, a, rad * 0.9, rad * 0.98, bajo ? 7 : 12, PIE[1], P, true); for (const t of [0.05, l - 0.25]) Mm.tubo(en(t), en(t + 0.2), rad * 1.08, rad * 1.08, bajo ? 7 : 12, PIE[2], P, true); if (cap) { Mm.tubo(en(l), en(l + 0.7), rad, rad * 1.5, bajo ? 7 : 12, PIE[2], P, true); Mm.tubo(en(l + 0.7), en(l + 0.95), rad * 1.7, rad * 1.7, 4, PIE[1], P, true); } };
  /** paño de fachada con cornisa y la ventana de medio punto, recostado */
  const pano = (c: V3, w: number, h: number, ry: number, rx: number, ventana = true) => { const Mm = S(c[0], c[2]), rot: V3 = [rx, ry, 0], at = (u: number, v: number, q: number): V3 => { _e.set(rx, ry, 0, 'YXZ'); _v.set(u, v, q).applyEuler(_e); return [c[0] + _v.x, c[1] + _v.y, c[2] + _v.z]; }; bloque(Mm, c, [w, h, 0.8], rot, PIE[0], P, 0.16, rnd); for (const [v, e, q] of [[h * 0.4, 0.5, 0.62], [h * 0.31, 0.22, 0.52], [-h * 0.34, 0.3, 0.52]]) bloque(Mm, at(0, v, q - 0.1), [w * 0.94, e, 0.5], rot, PIE[2], P); if (ventana) { bloque(Mm, at(0, -h * 0.03, 0.42), [w * 0.34, h * 0.5, 0.06], rot, [0.045, 0.05, 0.055], [0.2, 0.3, 0]); for (const u of [-1, 1]) bloque(Mm, at(u * w * 0.21, -h * 0.03, 0.46), [0.35, h * 0.54, 0.26], rot, PIE[2], P); bloque(Mm, at(0, h * 0.25, 0.46), [w * 0.46, 0.35, 0.3], rot, PIE[1], P); } };
  const cerca = (x: number) => { let b = a0; for (let i = a0; i < calle; i++) if (Math.abs(r.x[i] - x) < Math.abs(r.x[b] - x)) b = i; return b; };
  const al = (x: number, s: number, m: number, y: number) => lado(cerca(x), orilla(cerca(x), s, m), y);
  // lo que se reconoce: paños del frente a los dos lados de la subida, como paredes de un cañadón que apuntan al teatro
  { const E = Math.PI / 2; for (const [x, s, m, y, w, h, g, t] of [[-211.5, -1, 2.3, 2.6, 6.4, 6.2, 0.22, 0.3], [-212.5, 1, 2.5, 2.3, 5.6, 5.8, -0.18, 0.36], [-222, -1, 4.6, 1.5, 6, 4.6, -0.3, 0.75], [-226, 1, 4.4, 1.6, 6.6, 4.8, 0.34, 0.7], [-250, -1, 6.4, 1.2, 5.4, 4, 0.25, 0.85], [-256, 1, 6.4, 1.1, 5, 3.8, -0.2, 0.9]] as number[][]) { const p = al(x, s, m, y), ru = E + (s > 0 ? Math.PI : 0) + g; pano(p, w, h, ru - E + (s > 0 ? 0 : 0), -t); } }
  { const c = (x0: number, s0: number, m0: number, y0: number, x1: number, m1: number, y1: number, rad: number, cap = false) => columna(al(x0, s0, m0, y0), al(x1, s0, m1, y1), rad, cap); c(-236, -1, 1.1, 0.55, -229.5, 1.7, 0.62, 0.5, true); c(-219.5, 1, 1.2, 0.55, -216, 1.5, 2.3, 0.5); c(-243, 1, 3.8, 0.5, -236.5, 1.5, 0.9, 0.5, true); c(-217, -1, 1.2, 0.5, -213.6, 2.6, 3.4, 0.48); c(-262, -1, 4.6, 0.6, -256, 5.6, 0.7, 0.5); /* y una que rodó adentro del cráter */ c(-266, 1, 1.5, -3.2, -258.5, 2.1, -0.9, 0.5, true); }
  // losas de la calle paradas de punta en la boca: las que hundió el derrumbe
  for (const [x, s, t, h] of [[-268, -1, 0.5, 3.4], [-270, 1, 0.42, 3], [-261, 1, 0.62, 2.6], [-263, -1, 0.7, 2.4], [-246, 1, 0.75, 2.2], [-247, -1, 0.66, 2.4]]) { const p = al(x, s, 3.3 + h * 0.2, h * 0.3); bloque(S(p[0], p[2]), p, [0.5, h, R(3, 4.6)], [0, rumbo(cerca(x)), -s * t], de(ASF), H, 0.25, rnd); hierros(p[0], h * 0.7, p[2], 3); }
  // costillas de la marquesina de hierro y vidrio, y la bandera con el mástil doblado
  for (const [x, s] of [[-214.5, 1], [-219, -1], [-231, 1]] as [number, number][]) for (let k = 0; k < (bajo ? 2 : 5); k++) { const p = al(x + k * 0.8, s, 1.2 + k * 0.35, 0.1), q = al(x + k * 0.8 + R(-0.6, 0.6), s, 2.2 + k * 0.4, R(1.3, 2.9)), v = al(x + k * 0.8 + R(-1, 1), s, 4 + k * 0.3, R(0.6, 2)); S(p[0], p[2]).viga(p, q, 0.13, 0.13, VERDE, M); S(p[0], p[2]).viga(q, v, 0.11, 0.11, VERDE, M); }

  // ================= la bajada del Obelisco: la avenida hundida, con pedazos del monumento a los dos lados =================
  { const BLA: RGB[] = [[0.62, 0.6, 0.55], [0.55, 0.53, 0.485], [0.67, 0.655, 0.61]], pza = (i: number, s: number, m: number, y: number, t: V3, g: V3, c: RGB, rota = 0.3) => { const p = lado(i, orilla(i, s, m), y); bloque(S(p[0], p[2]), p, t, [g[0], rumbo(i) + g[1], g[2]], c, H, rota, rnd); return p; };
    for (let i = o0 - 3; i < o1 + 3; i++) for (const s of [-1, 1]) { const hondo = r.y[i] < -1; // cordón mordido y levantado: marca la boca desde lejos
      if ((i + (s > 0 ? 1 : 0)) % 2 === 0) { const h = R(1.3, 2.7); pza(i, s, 0.75 + h * 0.3, (hondo ? 0 : Math.max(0, r.y[i])) + h * 0.3, [0.42, h, R(2.6, 4.2)], [R(-0.12, 0.12), R(-0.14, 0.14), -s * R(0.35, 0.8)], de(ASF)); const q = lado(i, orilla(i, s, 0.9), 0.5); hierros(q[0], 0.4, q[2], 2); }
      for (let q = 0; q < (bajo ? 1 : 3); q++) { const t = R(0.5, 1.2), e = lado(i, orilla(i, s, 1.6 + t + q * R(0.5, 1.6)), t * 0.3); cascote(e[0], e[1], e[2], t, rnd() < 0.6 ? de(BLA) : de(HOR)); } }
    // tramos del fuste, con su canto de hormigón y los hierros, y uno con la ventanita de la punta
    for (const [d, s, m, w, l, g] of [[1, 1, 3.4, 3.2, 5.6, 0.35], [7, -1, 2.9, 2.6, 4.6, -0.5], [14, 1, 3, 2.8, 4.8, -0.25], [20, -1, 3.2, 3, 5, 0.4]]) { const i = Math.min(o1 + 4, o0 + d), p = pza(i, s, m, w * 0.42, [w, w, l], [R(-0.1, 0.1), g, R(-0.2, 0.2)], BLA[0], 0.12); hierros(p[0], w * 0.7, p[2], 6, 2.2); }
  }

  // ================= Cerrito: lo que voló de la pared del fondo hizo una rampita, y se termina en el aire. Abajo no hay pista: la vereda, la calle y el pasto como estaban =================
  { const w = r.ancho[labio] / 2 + 0.5, q = (l: number, d: number, y: number): V3 => { const p = lado(labio, l, y); return [p[0] + r.tx[labio] * d, y, p[2] + r.tz[labio] * d]; }, Y = r.y[labio], Mm = S(r.x[labio], r.z[labio]), n = bajo ? 6 : 12;
    // el canto roto: paños que asoman desparejos, tierra atrás, hierros, y la montaña que lo sostiene
    for (let k = 0; k < n; k++) { const a = -w + (k / n) * 2 * w, b = -w + ((k + 1) / n) * 2 * w; Mm.quad(q(a, 0.1, 0), q(b, 0.1, 0), q(b, 0.1, Y - 0.03), q(a, 0.1, Y - 0.03), TIERRA, H); const l = (a + b) / 2, c = q(l, R(0, 0.35), Y - 0.2); bloque(Mm, c, [(b - a) * R(0.85, 1), 0.34, R(1.2, 2)], [R(-0.02, 0.05), rumbo(labio) + R(-0.12, 0.12), R(-0.03, 0.03)], de(rnd() < 0.7 ? PIE : ASF), P, 0.2, rnd); const h = q(l, 0.9, Y - 0.3); hierros(h[0], Y - 0.35, h[2], 1, 0.35);
      for (let e = 0; e < (bajo ? 1 : 4); e++) { const t = R(0.5, 1.1), u = R(0.4, 1.7), g = q(l + R(-0.8, 0.8), u, Math.max(t * 0.25, (Y - 0.9) * (1 - u / 2.1))); cascote(g[0], g[1], g[2], t); } } }
  // los costados: el talud de la rampita y, donde se cae, una loma de cascote que marca hasta dónde se puede ir
  for (let i = fondo; i < labio; i++) for (const s of [-1, 1]) { const f = (k: number, m: number, y: number) => lado(k, orilla(k, s, m), y), A = f(i, -0.3, r.y[i] - 0.03), B = f(i + 1, -0.3, r.y[i + 1] - 0.03), D = f(i + 1, 1 + r.y[i + 1] * 1.1, -0.03), E = f(i, 1 + r.y[i] * 1.1, -0.03), Mm = S(A[0], A[2]); if (s > 0) Mm.quad(B, A, E, D, HOR[1], H); else Mm.quad(A, B, D, E, HOR[1], H); for (let q = 0; q < (bajo ? 1 : 4); q++) { const t = R(0.5, 1.1), m = t * 0.8 + 0.7 + R(0, 2.2), e = f(i, m, Math.max(t * 0.25, r.y[i] * (1 - m / 3.8))); cascote(e[0], e[1], e[2], t); }
    for (const c of bajo ? [0.5] : [0.25, 0.75]) { const t = R(0.62, 0.95), e = f(i, t * 0.95, r.y[i] * (1 - c) + r.y[i + 1] * c + t * 0.26); cascote(e[0] + r.tx[i] * c, e[1], e[2] + r.tz[i] * c, t); } /* el borde de la rampita, sobre el talud: lo que frena al auto se tiene que ver */ }
  for (let i = labio; i < vuelta; i++) for (const s of [-1, 1]) { const v = 1 - (i - labio) / (vuelta - labio + 5); for (let q = 0; q < (bajo ? 2 : 4); q++) { const t = R(0.55, 1.15) * (0.6 + v * 0.55), e = lado(i, orilla(i, s, t * 0.85 + (q ? R(0.3, 2.2) : 0)), t * 0.3 + (q ? 0 : 0.12)); cascote(e[0], e[1], e[2], t); } if (i % 5 === 2) { const e = lado(i, orilla(i, s, 1.6), 0.4); bloque(S(e[0], e[2]), e, [R(1.6, 2.6), 0.4, R(2, 3.2)], [0, rumbo(i) + R(-0.4, 0.4), -s * R(0.3, 0.7)], de(rnd() < 0.6 ? PIE : ASF), H, 0.3, rnd); hierros(e[0], 0.6, e[2], 2, 1.2); } }
  // y en el medio, sólo lo chato: polvo de reboque y pedacitos que no molestan a las ruedas
  for (let i = calle; i < vuelta; i++) for (let q = 0; q < (bajo ? 1 : 5); q++) { const v = 1 - (i - calle) / (vuelta - calle), t = R(0.15, 0.5) * (0.5 + v); if (rnd() > 0.25 + v) continue; const p = lado(i, R(-0.95, 0.95) * (r.ancho[i] / 2), 0.05); bloque(S(p[0], p[2]), p, [t * 1.6, 0.08, t], [0, rnd() * 6, 0], de(rnd() < 0.6 ? PIE : HOR), H, 0.4, rnd); }
}

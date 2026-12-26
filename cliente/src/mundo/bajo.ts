// Paseo del Bajo: la autopista en trinchera por donde pasan los camiones entre Huergo y Alicia Moreau de Justo (trazado de OpenStreetMap).
// Está desde la largada, con su tránsito; cuando la torre parte la avenida se cae ahí adentro y se sigue por el túnel que pasa debajo del dique 2.
import * as THREE from 'three';
import type { Pista, Ruta } from '../nucleo/pista';
import { az, Malla, type Mat, type RGB, type Sectores, type V3 } from './geo';

/** eje de la trinchera: x según z */
const EJE: [number, number][] = [[-160, -394], [-140, -393], [-60, -389], [30, -382], [150, -372], [236, -367], [300, -364], [320, -362]];
export const ejeBajo = (z: number) => { for (let i = 0; i < EJE.length - 1; i++) if (z <= EJE[i + 1][0] || i === EJE.length - 2) return EJE[i][1] + ((EJE[i + 1][1] - EJE[i][1]) * (z - EJE[i][0])) / (EJE[i + 1][0] - EJE[i][0]); return -362; };
const MEDIO = 17, PISO = -7, Z0 = -125, Z1 = 286, /** calles que la cruzan por arriba (las partes techadas de verdad) */ TAPAS: [number, number][] = [[149, 172]], /** boca del túnel del lado del río */ BOCA = 452, RAMPA_FIN = 316;
/** ¿la trinchera o su rampa ocupan este lugar en la superficie? */
export const enBajo = (x: number, z: number, m = 0) => (z > Z0 - 18 - m && z < Z1 + m && Math.abs(x - ejeBajo(z)) < MEDIO + 1.4 + m) || (z > RAMPA_FIN - m && z < BOCA + m && Math.abs(x - 1) < 11 + m);
/** agujeros en el suelo, en planta */
export function huecosBajo(pista: Pista): number[][] {
  if (!pista.rutas.some((r) => r.id === 'bajo')) return []; const cortes: [number, number][] = []; let a = Z0; for (const [b, c] of TAPAS) { cortes.push([a, b]); a = c; } cortes.push([a, Z1]);
  const H = cortes.map(([z0, z1]) => { const p: number[] = [], n = Math.ceil((z1 - z0) / 20); for (let i = 0; i <= n; i++) { const z = z0 + ((z1 - z0) * i) / n; p.push(ejeBajo(z) + MEDIO, z); } for (let i = n; i >= 0; i--) { const z = z0 + ((z1 - z0) * i) / n; p.push(ejeBajo(z) - MEDIO, z); } return p; });
  const r = pista.ruta('bajo'), I: number[] = []; for (let i = 0; i < r.n; i++) if (r.x[i] > -40 && r.z[i] < BOCA && r.z[i] > RAMPA_FIN) I.push(i); const L = (i: number, l: number) => [r.x[i] - r.tz[i] * l, r.z[i] + r.tx[i] * l], q: number[] = []; for (const i of I) q.push(...L(i, r.ancho[i] / 2 + 0.55)); for (const i of I.reverse()) q.push(...L(i, -r.ancho[i] / 2 - 0.55)); H.push(q); return H;
}
/** rectángulos [x0, z0, x1, z1] sin agua: la napa quedaría por encima de la calzada */
export const SECO: [number, number, number, number][] = [[-416, -150, -322, 520], [-16, 296, 18, 520]];

export interface Bajo { actualizar(dt: number): void; romper(si: boolean): void }
export function construirBajo(pista: Pista, solido: Sectores, grupo: THREE.Object3D, mat: THREE.Material, bajo: boolean): Bajo | null {
  if (!pista.rutas.some((r) => r.id === 'bajo')) return null; const r = pista.ruta('bajo'), H: Mat = [0.9, 0, 0, 0.4], LISO: Mat = [0.8, 0, 0], G1: RGB = [0.3, 0.29, 0.27], G2: RGB = [0.24, 0.232, 0.215], CAP: RGB = [0.45, 0.43, 0.4], ASF: RGB = [0.075, 0.075, 0.08], BL: RGB = [0.72, 0.71, 0.66], AM: RGB = [0.78, 0.55, 0.06], CAL: RGB = [1, 0.74, 0.4], FRIA: RGB = [0.86, 0.95, 1], NEG: RGB = [0.012, 0.012, 0.014];
  const techada = (z: number) => TAPAS.some(([a, b]) => z >= a && z < b), roto = new Malla(), paso = 6;
  // ---- trinchera: piso, muros de pilotes, viga de coronamiento y parapeto con reja ----
  for (let z = Z0; z < Z1 - 0.1; z += paso) {
    const w = Math.min(Z1, z + paso), a = ejeBajo(z), b = ejeBajo(w), S = solido.en(a, z), t = techada(z), n = Math.round((z - Z0) / paso), ru = Math.atan2(b - a, w - z);
    S.quad([a - MEDIO, PISO - 0.05, z], [b - MEDIO, PISO - 0.05, w], [b + MEDIO, PISO - 0.05, w], [a + MEDIO, PISO - 0.05, z], ASF, [0.92, 0, 0]);
    for (const l of [-15.4, -10.2, -5.1]) if (l !== -10.2 || n % 2) S.quad([a + l - 0.08, PISO - 0.03, z], [b + l - 0.08, PISO - 0.03, l === -10.2 ? z + 3.4 : w], [b + l + 0.08, PISO - 0.03, l === -10.2 ? z + 3.4 : w], [a + l + 0.08, PISO - 0.03, z], l === -5.1 ? AM : BL, LISO);
    // separador central bajo, que un camión puede llevarse por delante
    S.caja((a + b) / 2 - 4.25, PISO, (z + w) / 2, 0.62, 0.34, paso, ru, G1, H); S.caja((a + b) / 2 - 4.25, PISO + 0.34, (z + w) / 2, 0.3, 0.5, paso, ru, n % 4 < 2 ? G1 : AM, H); if (n % 5 === 2 && !t) { const x = a - 4.25; S.tubo([x, PISO + 0.8, z], [x, PISO + 9.6, z], 0.11, 0.07, 7, [0.4, 0.42, 0.44], [0.35, 0.8, 0]); for (const s of [-1, 1]) { S.viga([x, PISO + 9.5, z], [x + s * 2, PISO + 9.9, z], 0.09, 0.09, [0.4, 0.42, 0.44], [0.35, 0.8, 0]); S.caja(x + s * 2.3, PISO + 9.75, z, 0.95, 0.12, 0.4, 0, CAL, [0.3, 0, 1], true); } }
    for (const s of [-1, 1]) { const X = (o: number, e: number) => (e ? b : a) + s * o, top = t ? -0.8 : 0.02, y1 = PISO - 0.1, cara = (o0: number, o1: number, ya: number, yb: number, c: RGB, m: Mat) => { const p: V3[] = [[X(o0, 0), ya, z], [X(o0, 1), ya, w], [X(o1, 1), yb, w], [X(o1, 0), yb, z]]; if (s < 0) S.quad(p[1], p[0], p[3], p[2], c, m); else S.quad(p[0], p[1], p[2], p[3], c, m); };
      const sucio = 0.82 + 0.3 * az(n, s + 5); cara(MEDIO, MEDIO, y1, top, [G2[0] * sucio, G2[1] * sucio, G2[2] * sucio], H); for (let k = 0; k < (bajo ? 1 : 3); k++) S.caja(a + s * (MEDIO - 0.05), PISO, z + (k + 0.5) * (paso / (bajo ? 1 : 3)), 0.42, top - PISO - 0.5, 0.75, 0, k % 2 ? G1 : G2, H);
      S.caja((a + b) / 2 + s * (MEDIO - 0.28), PISO, (z + w) / 2, 0.36, 0.95, paso, ru, G1, H); S.caja((a + b) / 2 + s * (MEDIO - 0.28), PISO + 0.95, (z + w) / 2, 0.3, 0.12, paso, ru, n % 2 ? AM : NEG, LISO);
      if (t) continue; const Q = s > 0 && z > -100 && z < -34 ? roto : S, xm = (a + b) / 2 + s * (MEDIO + 0.32); Q.caja(xm, -0.42, (z + w) / 2, 0.95, 0.62, paso + 0.02, ru, CAP, H); Q.caja(xm + s * 0.1, 0.2, (z + w) / 2, 0.34, 0.85, paso + 0.02, ru, G1, H); Q.caja(xm + s * 0.1, 1.05, (z + w) / 2, 0.46, 0.1, paso + 0.02, ru, CAP, H); if (!bajo) for (let k = 0; k < 3; k++) Q.caja(a + s * (MEDIO + 0.42), 1.15, z + k * 2, 0.06, 1.1, 0.06, 0, [0.12, 0.2, 0.16], [0.4, 0.6, 0]); for (const y of [1.6, 2.2]) Q.caja(xm + s * 0.1, y, (z + w) / 2, 0.05, 0.06, paso, ru, [0.12, 0.2, 0.16], [0.4, 0.6, 0]); }
    if (t || (n % 9 === 4 && !(z > -110 && z < 45))) { // techo de la calle que cruza, o puntal suelto
      if (t) { S.quad([a - MEDIO, -0.8, z], [a + MEDIO, -0.8, z], [b + MEDIO, -0.8, w], [b - MEDIO, -0.8, w], G2, H); for (const l of [-10, 6]) { S.caja(a + l, -1.05, z + 3, 0.5, 0.16, 2.6, 0, FRIA, [0.3, 0, 0.55], true); } S.caja(a, -1.5, z, MEDIO * 2, 0.7, 0.7, 0, G1, H, true); } else S.caja(a, -0.85, z, MEDIO * 2, 0.75, 0.9, 0, CAP, H, true); }
  }
  // frentes de las losas que cruzan y las dos bocas de túnel
  const boca = (z: number, sg: number, x0: number, x1: number, y: number, cartel: boolean) => { const S = solido.en((x0 + x1) / 2, z), an = x1 - x0, xc = (x0 + x1) / 2; S.caja(xc, y + 5.9, z - sg * 0.3, an, 1.35, 0.7, 0, CAP, H, true); S.caja(xc, y + 7.25, z - sg * 0.3, an, 0.85, 0.35, 0, G1, H); S.caja(xc, y + 5.72, z - sg * 0.72, an, 0.3, 0.12, 0, AM, LISO); if (cartel) for (let k = 0; k < 4; k++) S.caja(x0 + an * (k + 0.5) / 4, y + 5.3, z - sg * 0.75, 0.9, 0.34, 0.12, 0, k % 2 ? [1, 0.12, 0.05] : [0.15, 1, 0.3], [0.3, 0, 0.6], true); };
  for (const [a, b] of TAPAS) { boca(a, 1, ejeBajo(a) - MEDIO, ejeBajo(a) + MEDIO, PISO, false); boca(b, -1, ejeBajo(b) - MEDIO, ejeBajo(b) + MEDIO, PISO, false); }
  { // boca norte: los dos carriles se pierden en lo oscuro
    const e = ejeBajo(Z0), S = solido.en(e, Z0), f = Z0 - 16; boca(Z0, -1, e - MEDIO, e + MEDIO, PISO, true); S.quad([e - MEDIO, PISO, f], [e + MEDIO, PISO, f], [e + MEDIO, -0.8, f], [e - MEDIO, -0.8, f], NEG, LISO); S.quad([e - MEDIO, -0.8, f], [e + MEDIO, -0.8, f], [e + MEDIO, -0.8, Z0], [e - MEDIO, -0.8, Z0], NEG, LISO); S.quad([e - MEDIO, PISO - 0.04, Z0], [e + MEDIO, PISO - 0.04, Z0], [e + MEDIO, PISO - 0.04, f], [e - MEDIO, PISO - 0.04, f], NEG, LISO); for (const s of [-1, 1]) { const x = e + s * MEDIO, p: V3[] = [[x, PISO, Z0], [x, PISO, f], [x, -0.8, f], [x, -0.8, Z0]]; if (s < 0) S.quad(p[0], p[1], p[2], p[3], NEG, LISO); else S.quad(p[1], p[0], p[3], p[2], NEG, LISO); } }
  { // boca sur de la otra mano
    const e = ejeBajo(Z1), S = solido.en(e, Z1), x0 = e - MEDIO, x1 = e - 4, f = Z1 + 16; boca(Z1, 1, x0, e + MEDIO, PISO, true); S.quad([x1, PISO, f], [x0, PISO, f], [x0, -0.8, f], [x1, -0.8, f], NEG, LISO); S.quad([x0, -0.8, Z1], [x1, -0.8, Z1], [x1, -0.8, f], [x0, -0.8, f], NEG, LISO); S.quad([x0, PISO - 0.04, f], [x1, PISO - 0.04, f], [x1, PISO - 0.04, Z1], [x0, PISO - 0.04, Z1], NEG, LISO); S.quad([x0, PISO, f], [x0, PISO, Z1], [x0, -0.8, Z1], [x0, -0.8, f], NEG, LISO); S.quad([x1, PISO, Z1], [x1, PISO, f], [x1, -0.8, f], [x1, -0.8, Z1], NEG, LISO); S.caja(x1 + 0.3, PISO, Z1 + 0.5, 1.6, 6.2, 1.2, 0, G1, H); }
  // ---- túnel por debajo del dique 2 y rampa de salida ----
  tunel(r, solido, bajo);
  const rm = new THREE.Mesh(roto.geometria(), mat); rm.name = 'solido_parapeto'; rm.castShadow = rm.receiveShadow = true; rm.matrixAutoUpdate = false; grupo.add(rm);
  // ---- camiones ----
  const T = camiones(), flota = T.map((g, k) => { const m = new THREE.InstancedMesh(g, mat, 7); m.castShadow = !bajo; m.receiveShadow = true; m.name = 'camiones_' + k; m.frustumCulled = false; grupo.add(m); return m; });
  // mano: +1 va al sur (la que después se corre), -1 al norte
  const F = Array.from({ length: 21 }, (_, i) => { const mano = i % 3 === 0 ? 1 : -1, c = Math.floor(i / 3), lento = i % 2; return { k: i % 3, j: Math.floor(i / 3), mano, l: mano > 0 ? (lento ? 11.4 : 5.6) : lento ? -13 : -7.6, v: 17 + 3 * lento + 0.4 * c, z: Z0 + ((i * 61.7) % (Z1 - Z0)) }; });
  // que no se encimen: en cada carril van a la misma velocidad y repartidos
  for (const l of [11.4, 5.6, -13, -7.6]) { const q = F.filter((f) => f.l === l); q.forEach((f, i) => { f.v = q[0].v; f.z = Z0 - 14 + ((Z1 - Z0 + 28) * (i + 0.5 * az(i, 3))) / q.length; }); }
  const o = new THREE.Object3D(); let abierto = false; const A = Z0 - 15, B = Z1 + 15;
  const poner = (dt: number) => { for (const f of F) { f.z += f.mano * f.v * dt; if (f.z > B) f.z = A + (f.z - B); if (f.z < A) f.z = B - (A - f.z); const fuera = abierto && (f.mano > 0 || f.z < 24); /* los que vienen de frente se cortan debajo de los restos de la torre */ o.scale.setScalar(fuera ? 0.0001 : 1); o.position.set(ejeBajo(f.z) + f.l, fuera ? -40 : PISO, f.z); o.rotation.set(0, Math.atan2((ejeBajo(f.z + 5) - ejeBajo(f.z - 5)) / 10 * f.mano, f.mano), 0); o.updateMatrix(); flota[f.k].setMatrixAt(f.j, o.matrix); } for (const m of flota) m.instanceMatrix.needsUpdate = true; };
  poner(0); return { actualizar: (dt) => poner(Math.min(0.1, dt)), romper(si) { abierto = si; rm.visible = !si; poner(0); } };
}

function tunel(r: Ruta, solido: Sectores, bajo: boolean) {
  const H: Mat = [0.85, 0, 0, 0.4], AZ: Mat = [0.35, 0.05, 0], MURO: RGB = [0.27, 0.27, 0.265], PANEL: RGB = [0.5, 0.52, 0.52], FRANJA: RGB = [0.05, 0.22, 0.42], TE: RGB = [0.13, 0.13, 0.13], ZOC: RGB = [0.3, 0.29, 0.27], AM: RGB = [0.78, 0.55, 0.06], NEG: RGB = [0.02, 0.02, 0.022], C: RGB = [1, 0.8, 0.52];
  const P = (i: number, l: number, y: number): V3 => [r.x[i] - r.tz[i] * l, y, r.z[i] + r.tx[i] * l]; let ini = 0; while (ini < r.n && (r.z[ini] < Z1 || r.y[ini] > -6)) ini++; let fin = ini; while (fin < r.n && !(r.x[fin] > -40 && r.z[fin] < BOCA)) fin++; let sale = fin; while (sale < r.n - 1 && r.z[sale] > RAMPA_FIN) sale++;
  const techo = (i: number) => Math.min(-0.8, r.y[i] + 7.7), E = 0.55, m2 = 3;
  for (let i = ini; i < sale; i += m2) {
    const j = Math.min(sale, i + m2), S = solido.en(r.x[i], r.z[i]), abierta = i >= fin, k = Math.round((i - ini) / m2), a = r.ancho[i] / 2 + E, b = r.ancho[j] / 2 + E, ya = r.y[i], yb = r.y[j], ru = Math.atan2(r.x[j] - r.x[i], r.z[j] - r.z[i]), largo = Math.hypot(r.x[j] - r.x[i], r.z[j] - r.z[i]) + 0.05, xm = (r.x[i] + r.x[j]) / 2, zm = (r.z[i] + r.z[j]) / 2; void ru; void largo; void xm; void zm;
    S.quad(P(i, -a, ya - 0.05), P(i, a, ya - 0.05), P(j, b, yb - 0.05), P(j, -b, yb - 0.05), [0.09, 0.09, 0.095], [0.9, 0, 0]);
    for (const s of [-1, 1]) { const banda = (o0: number, h0: number | null, o1: number, h1: number | null, c: RGB, m: Mat) => { const Y = (q: number, h: number | null) => (h === null ? (abierta ? 0.02 : techo(q)) : (q === i ? ya : yb) + h), p = [P(i, s * (a - o0), Y(i, h0)), P(j, s * (b - o0), Y(j, h0)), P(j, s * (b - o1), Y(j, h1)), P(i, s * (a - o1), Y(i, h1))]; if (s < 0) S.quad(p[0], p[1], p[2], p[3], c, m); else S.quad(p[1], p[0], p[3], p[2], c, m); };
      if (abierta) { if (ya < -0.1) banda(0, -0.1, 0, null, k % 4 ? MURO : ZOC, H); const y = 0.02, q = [P(i, s * a, y), P(j, s * b, y), P(j, s * (b + 0.7), y), P(i, s * (a + 0.7), y)]; void q; const x0 = P(i, s * (a + 0.35), 0.0), x1 = P(j, s * (b + 0.35), 0.0); S.viga([x0[0], 0.25, x0[2]], [x1[0], 0.25, x1[2]], 0.7, 0.7, ZOC, H); S.viga([x0[0], 0.95, x0[2]], [x1[0], 0.95, x1[2]], 0.09, 0.09, AM, [0.4, 0.4, 0]); if (k % 2) S.tubo([x0[0], 0.3, x0[2]], [x0[0], 0.95, x0[2]], 0.05, 0.05, 5, AM, [0.4, 0.4, 0]); continue; }
      banda(0, -0.1, 0, 1.05, k % 2 ? ZOC : AM, H); banda(0.0, 1.05, 0, 2.7, PANEL, AZ); banda(0, 2.7, 0, 3.05, FRANJA, AZ); banda(0, 3.05, 0, null, MURO, H);
      if (k % 2 === 0) { const p = P(i, s * (a - 0.18), ya + 4.9), q = P(j, s * (b - 0.18), yb + 4.9), u = 0.72; S.viga(p, [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u], 0.2, 0.2, C, [0.3, 0, 0.62]); }
      if (k % 9 === 4) { const p = P(i, s * (a - 0.1), ya + 1.5), t = Math.atan2(r.tx[i], r.tz[i]); S.caja(p[0], p[1], p[2], 0.16, 0.46, 1.2, t, [0.03, 0.5, 0.16], [0.4, 0, 0.3]); const fl = (d: number, e: number): V3 => [p[0] + r.tx[i] * d - r.tz[i] * -s * 0.09, p[1] + 0.23 + e, p[2] + r.tz[i] * d + r.tx[i] * -s * 0.09]; S.viga(fl(-0.4, 0), fl(0.4, 0), 0.07, 0.07, [1, 1, 0.95], [0.3, 0, 0.45]); for (const e of [-0.14, 0.14]) S.viga(fl(0.16, e), fl(0.4, 0), 0.06, 0.06, [1, 1, 0.95], [0.3, 0, 0.45]); } if (!bajo && k % 6 === 1) for (const h of [3.5, 3.75]) { const p = P(i, s * (a - 0.12), ya + h), q = P(j, s * (b - 0.12), yb + h); S.viga(p, q, 0.07, 0.07, NEG, H); } }
    if (abierta) continue; const ta = techo(i), tb = techo(j); S.quad(P(i, a, ta), P(i, -a, ta), P(j, -b, tb), P(j, b, tb), TE, H);
    if (k % 2 === 0) for (const s of [-1, 1]) { const p = P(i, s * a * 0.5, ta - 0.12), q = P(j, s * b * 0.5, tb - 0.12); S.viga(p, [p[0] + (q[0] - p[0]) * 0.55, p[1], p[2] + (q[2] - p[2]) * 0.55], 0.22, 0.12, C, [0.3, 0, 0.66]); }
    if (k % 3 === 0) { const y = ta - 0.55; const p = P(i, -a, y), q = P(i, a, y); S.viga(p, q, 0.55, 0.9, MURO, H); } // costillas: dan la velocidad
    if (!bajo && k % 14 === 7) { const p = P(i, 0, ta - 1.15), q = P(j, 0, tb - 1.15); S.tubo(p, q, 0.55, 0.55, 12, [0.42, 0.44, 0.45], [0.35, 0.7, 0], true); S.tubo(q, p, 0.42, 0.42, 12, NEG, H, true); for (const u of [0.2, 0.8]) for (const s of [-1, 1]) { const c = [p[0] + (q[0] - p[0]) * u, p[1], p[2] + (q[2] - p[2]) * u], x = -r.tz[i] * s * 0.6, w = r.tx[i] * s * 0.6; S.viga([c[0] + x, c[1], c[2] + w], [c[0] + x, ta + 0.1, c[2] + w], 0.09, 0.09, [0.5, 0.5, 0.48], H); } }
  }
  // portal del lado del río
  { const i = fin, S = solido.en(r.x[i], r.z[i]), a = r.ancho[i] / 2 + 1.6, y = -0.8; S.viga(P(i, -a, y + 0.6), P(i, a, y + 0.6), 1, 1.5, [0.45, 0.43, 0.4], H); S.viga([P(i, -a, 0)[0], y - 0.15, r.z[i] - 0.7], [P(i, a, 0)[0], y - 0.15, r.z[i] - 0.7], 0.25, 0.25, AM, AZ); }
}

/** tres camiones: semirremolque con contenedor, cisterna y volcador. Miran a +z, apoyados en y = 0 */
function camiones() {
  const NEG: RGB = [0.02, 0.02, 0.022], VID: RGB = [0.015, 0.02, 0.025], CR: RGB = [0.55, 0.57, 0.6], M: Mat = [0.35, 0.3, 0], G: Mat = [0.08, 0.6, 0], LISO_P: Mat = [0.7, 0, 0], CAB: RGB[] = [[0.5, 0.03, 0.02], [0.75, 0.75, 0.72], [0.03, 0.14, 0.36]];
  return [0, 1, 2].map((k) => { const m = new Malla(), L = 9.6, zt = -1.8; m.caja(0, 0.75, zt, 0.9, 0.35, L + 1.4, 0, NEG, [0.7, 0.2, 0], true); m.caja(0, 0.7, 5.2, 2.45, 0.5, 2.6, 0, NEG, [0.7, 0.2, 0], true);
    // cabina: perfil de costado (z, y) con parabrisas inclinado, techo curvo y deflector
    const cara = (p: V3[], c: RGB, mt: Mat, f: V3) => { const u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], w = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]], d = (u[1] * w[2] - u[2] * w[1]) * f[0] + (u[2] * w[0] - u[0] * w[2]) * f[1] + (u[0] * w[1] - u[1] * w[0]) * f[2]; if (d < 0) m.quad(p[3], p[2], p[1], p[0], c, mt); else m.quad(p[0], p[1], p[2], p[3], c, mt); };
    const PF: [number, number][] = [[6.5, 0.95], [6.58, 2.05], [6.3, 3.3], [6.02, 3.62], [5.2, 4.0], [4.45, 4.05]], AN = [1.22, 1.24, 1.16, 1.1, 1.06, 1.06], c = CAB[k], c2: RGB = [c[0] * 0.55, c[1] * 0.55, c[2] * 0.55];
    for (let i = 0; i < PF.length - 1; i++) { const [z0, y0] = PF[i], [z1, y1] = PF[i + 1], a = AN[i], b = AN[i + 1]; cara([[-a, y0, z0], [a, y0, z0], [b, y1, z1], [-b, y1, z1]], c, M, [0, i > 2 ? 1 : 0.1, i > 2 ? 0.1 : 1]); for (const s of [-1, 1]) cara([[s * a, y0, z0], [s * b, y1, z1], [s * (b + 0.02), y1, 4.45], [s * (a + 0.02), y0, 4.45]], c, M, [s, 0, 0]); }
    cara([[-1.24, 0.95, 4.45], [1.24, 0.95, 4.45], [1.06, 4.05, 4.45], [-1.06, 4.05, 4.45]], c2, M, [0, 0, -1]);
    const vf = (y: number, x: number, o: number): V3 => { const t = (y - 2.05) / 1.25; return [x, y, 6.58 - 0.28 * t + o]; }; cara([vf(2.2, -1.08, 0.02), vf(2.2, 1.08, 0.02), vf(3.2, 1.0, 0.02), vf(3.2, -1.0, 0.02)], VID, G, [0, 0, 1]); m.caja(0, 3.24, 6.38, 2.2, 0.1, 0.3, 0, NEG, M); for (const x of [-0.5, 0.35]) m.viga([x, 2.22, 6.62], [x + 0.55, 2.5, 6.56], 0.03, 0.03, NEG, M);
    m.caja(0, 1.25, 6.53, 1.5, 0.62, 0.08, 0, NEG, [0.6, 0.3, 0]); for (let i = 0; i < 4; i++) m.caja(0, 1.32 + i * 0.15, 6.57, 1.44, 0.05, 0.06, 0, CR, [0.25, 0.9, 0]); m.caja(0, 0.45, 6.5, 2.46, 0.42, 0.3, 0, k === 1 ? [0.5, 0.5, 0.48] : c2, M); m.caja(0, 0.5, 6.66, 0.52, 0.13, 0.02, 0, [0.85, 0.85, 0.82], LISO_P);
    for (const s of [-1, 1]) { cara([[s * 1.215, 2.2, 4.85], [s * 1.215, 2.2, 6.2], [s * 1.17, 3.12, 6.02], [s * 1.17, 3.12, 4.85]], VID, G, [s, 0, 0]); for (const z of [4.8, 6.25]) m.caja(s * 1.235, 1.05, z, 0.015, 1.1, 0.025, 0, NEG, M); m.caja(s * 1.25, 1.95, 5.0, 0.03, 0.05, 0.22, 0, CR, [0.25, 0.9, 0]); m.caja(s * 0.92, 0.95, 6.53, 0.42, 0.26, 0.08, 0, [1, 0.93, 0.78], [0.3, 0, 0.68]); m.caja(s * 1.2, 0.98, 6.5, 0.1, 0.2, 0.08, 0, [1, 0.4, 0.03], [0.3, 0, 0.3]); m.caja(s * 1.42, 2.2, 6.4, 0.14, 0.72, 0.2, 0, NEG, M); m.viga([s * 1.2, 3.0, 6.25], [s * 1.42, 2.95, 6.4], 0.04, 0.04, NEG, M); for (let i = 0; i < 3; i++) m.caja(s * 1.18, 0.45 + i * 0.28, 4.75, 0.2, 0.05, 0.42, 0, CR, [0.4, 0.8, 0]); }
    for (const x of [-0.8, 0, 0.8]) m.caja(x, 3.86, 5.62, 0.16, 0.08, 0.08, 0, [1, 0.62, 0.1], [0.3, 0, 0.5]);
    for (const s of [-1, 1]) { m.tubo([s * 1, 1.2, 4.3], [s * 1, 4.1, 4.3], 0.08, 0.08, 7, CR, [0.25, 0.9, 0], true); m.caja(s * 1.05, 0.95, zt - L / 2 - 0.35, 0.3, 0.16, 0.05, 0, [1, 0.03, 0.01], [0.3, 0, 0.6]); } m.caja(0, 0.85, 6.48, 2.4, 0.5, 0.06, 0, CR, [0.3, 0.8, 0]);
    for (const z of [5.6, 2.6, 1.4, zt - 2.4, zt - 3.6, zt - 4.8]) for (const s of [-1, 1]) m.tubo([s * 0.8, 0.5, z], [s * 1.24, 0.5, z], 0.5, 0.5, 12, NEG, [0.9, 0, 0], true);
    if (k === 0) { const c: RGB = [0.62, 0.17, 0.03]; m.caja(0, 1.15, zt, 2.44, 2.65, L, 0, c, [0.6, 0.2, 0, 0.2]); m.caja(0, 3.8, zt, 2.46, 0.06, L, 0, [0.4, 0.12, 0.03], M); for (const s of [-1, 1]) m.caja(s * 1.235, 1.8, zt, 0.02, 1, 5, 0, [0.8, 0.78, 0.72], [0.6, 0, 0]); }
    else if (k === 1) { m.tubo([0, 2.35, zt - L / 2], [0, 2.35, zt + L / 2], 1.2, 1.2, 18, [0.72, 0.74, 0.76], [0.22, 0.7, 0], true); m.tubo([0, 2.35, zt + L / 2], [0, 2.35, zt - L / 2], 1.2, 1.2, 18, [0.72, 0.74, 0.76], [0.22, 0.7, 0], true); m.tubo([0, 2.35, zt - 0.6], [0, 2.35, zt + 0.6], 1.22, 1.22, 18, [0.02, 0.14, 0.5], M); }
    else { const c: RGB = [0.62, 0.42, 0.03]; m.caja(0, 1.15, zt, 2.5, 1.5, L - 1, 0, c, M); m.caja(0, 2.6, zt, 2.1, 0.5, L - 2, 0, [0.2, 0.15, 0.09], [0.95, 0, 0, 0.8]); for (let z = zt - 4; z < zt + 4.2; z += 1.3) for (const s of [-1, 1]) m.caja(s * 1.29, 1.15, z, 0.12, 1.5, 0.16, 0, c, M); }
    return m.geometria(); });
}

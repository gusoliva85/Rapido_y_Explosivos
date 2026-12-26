// Convierte "Realistic Car Pack - Nov 2018" en los autos del juego: node herramientas/autos.mjs [id ...]
// Cada variante: malla subdividida con pliegues, deformaciones de carrocería, piezas propias, oclusión horneada y 3 niveles de detalle.
import { Document, NodeIO } from '@gltf-transform/core'; import { EXTMeshoptCompression } from '@gltf-transform/extensions'; import { MeshoptEncoder } from 'meshoptimizer';
import { mkdirSync, statSync } from 'node:fs'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { join } from 'node:path';
import { Pieza, Rayos, leerObj, pliegues, subdividir, normalCara, centro, ocluir, sum, res, esc, uni, pto, cruz, largo, lim, suave, soldar } from './autos/malla.mjs'; import { VARIANTES, parche } from './autos/variantes.mjs'; import { rueda } from './autos/ruedas.mjs'; import { MT } from './autos/materiales.mjs';
const RAIZ = fileURLToPath(new URL('..', import.meta.url)), ORIGEN = join(RAIZ, 'assets/Realistic Car Pack - Nov 2018/OBJ'), DEST = join(RAIZ, 'cliente/public/modelos/autos'); mkdirSync(DEST, { recursive: true });
const io = new NodeIO().registerExtensions([EXTMeshoptCompression]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }); await MeshoptEncoder.ready;

const caja3 = (V) => [0, 1, 2].map((k) => [Math.min(...V.map((p) => p[k])), Math.max(...V.map((p) => p[k]))]);
function base(v) {
  const G = leerObj(join(ORIGEN, v.modelo + '.obj')), gs = Object.keys(G), R = {}; for (const k of gs) { const n = k.includes('BackWheels') ? 'T' : k.includes('FrontLeft') ? 'D' : ''; if (n) R[n] = caja3(G[k].V); }
  const C = G[gs.find((k) => !k.includes('Wheel'))], c = caja3(C.V), S = v.largo / (c[2][1] - c[2][0]), e = [(S * v.ancho) / 1, S * (v.alto ?? 1), S], zc = (c[2][0] + c[2][1]) / 2;
  const zD = ((R.D[2][0] + R.D[2][1]) / 2 - zc) * S, zT = ((R.T[2][0] + R.T[2][1]) / 2 - zc) * S, yR = ((R.D[1][0] + R.D[1][1]) / 2) * e[1], rO = ((R.D[2][1] - R.D[2][0]) / 2) * S, dy = v.radio - yR - (v.bajada ?? 0), f = Math.max(1, ((v.radio + (v.luz ?? 0.05)) / (rO * 1.1)));
  // escala real + arcos agrandados alrededor de cada rueda + deformación propia
  let V = C.V.map(([x, y, z]) => [x * e[0], y * e[1] + dy, (z - zc) * S]);
  V = V.map((p) => { for (const z of [zD, zT]) { const a = p[2] - z, b = p[1] - v.radio, d = Math.hypot(a, b), R1 = rO * 1.15, R2 = v.radio * 2.1; if (d < R2 && d > 0.05) { const k = 1 + (f - 1) * (1 - suave(R1, R2, d)); p = [p[0], v.radio + b * k, z + a * k]; } } return p; });
  const xD = v.via ?? 0.79, info = { zD, zT, radio: v.radio, x: xD, media: Math.max(...V.map((p) => p[0])) }; V = V.map((p) => (v.deformar ? v.deformar(p, info, { suave, lim }) : p)); // la chapa exterior nunca pisa la rueda, aunque la deformación haya bajado el arco
  V = V.map((p) => { for (const z of [zD, zT]) { const a = p[2] - z, b = p[1] - v.radio, d = Math.hypot(a, b), m = v.radio + 0.055; if (Math.abs(p[0]) > xD - 0.12 && d < m && d > 0.12 && b > -v.radio * 0.6) return [p[0], v.radio + (b * m) / d, z + (a * m) / d]; } return p; });
  if (v.piso) V = V.map(([x, y, z]) => [x, Math.max(y, v.piso), z]);
  return { M: { V, F: C.F.map((q) => ({ ...q })) }, info };
}

function preparar(v) {
  const { M, info } = base(v);
  // clase de cada cara según material original y posición
  M.F.forEach((f, k) => { const c = centro(M.V, f.v), n = uni(normalCara(M.V, f.v)); f.id0 = k; let t = v.materiales[f.m] ?? 'pintura'; const nw = Math.abs(c[2] - info.zD) < Math.abs(c[2] - info.zT) ? info.zD : info.zT, d = Math.hypot(c[2] - nw, c[1] - info.radio), haciaEje = pto(n, uni([0, info.radio - c[1], nw - c[2]]));
    if (d < info.radio * 1.55 && haciaEje > 0.35 && Math.abs(n[0]) < 0.6) t = 'pasarueda'; else if (Math.abs(n[0]) < 0.7 && d < info.radio * 0.98 && Math.abs(c[0]) < info.media - 0.02 && c[1] < info.radio * 1.9) t = 'pasarueda'; else if (n[1] < -0.8 && c[1] < 0.45) t = 'bajo'; if (v.clase) t = v.clase(t, c, n, f) ?? t; f.t = t; });
  const borde = (a, b) => a.t !== b.t;
  pliegues(M, (g, a, b) => { if (a.t === 'pasarueda' && b.t === 'pasarueda') return 0; if (a.t === 'pasarueda' || b.t === 'pasarueda') return 2.4; if (borde(a, b)) return g > 10 ? 3 : 2.2; if (g > 55) return 3; if (g > 34) return 2.4; if (g > 20) return 1.7; if (g > 11) return 0.8; return 0; });
  const N = [M, subdividir(M)]; N.push(subdividir(N[1])); return { N, info };
}

/** separa una región (faro, óptica, parrilla) y arma cavidad con fondo hundido */
function region(M, tipo) { const F = M.F.filter((f) => f.t === tipo), par = new Map(), r = (a) => { while (par.get(a) !== a) a = par.get(a); return a; }; for (const f of F) for (const i of f.v) if (!par.has(i)) par.set(i, i); for (const f of F) for (const i of f.v) { const a = r(i), b = r(f.v[0]); if (a !== b) par.set(a, b); } const G = new Map(); for (const f of F) { const k = r(f.v[0]); if (!G.has(k)) G.set(k, []); G.get(k).push(f); }
  return [...G.values()].map((l) => { const e = new Map(); for (const f of l) for (let i = 0; i < f.v.length; i++) { const a = f.v[i], b = f.v[(i + 1) % f.v.length]; e.has(b + '_' + a) ? e.delete(b + '_' + a) : e.set(a + '_' + b, [a, b]); } const sig = new Map([...e.values()]); const lazos = []; while (sig.size) { const ini = sig.keys().next().value, z = [ini]; let x = sig.get(ini); sig.delete(ini); while (x !== undefined && x !== ini) { z.push(x); const y = sig.get(x); sig.delete(x); x = y; } if (z.length > 3) lazos.push(z); }
    const n = uni(l.reduce((s, f) => sum(s, normalCara(M.V, f.v)), [0, 0, 0])), pts = [...new Set(l.flatMap((f) => f.v))].map((i) => M.V[i]); return { caras: l, lazos, n, c: esc(pts.reduce(sum, [0, 0, 0]), 1 / pts.length), caja: caja3(pts), pts }; }); }
function hundir(P, M, r, prof, matFondo, matPared, dir = r.n, escala = 0.94) { const d = esc(dir, -prof), m = new Map(), V = [], baja = (i) => { let j = m.get(i); if (j === undefined) { m.set(i, (j = V.length)); V.push(sum(sum(r.c, esc(res(M.V[i], r.c), escala)), d)); } return j; }; const F = r.caras.map((f) => ({ v: f.v.map(baja) })); P.malla({ V, F }, () => matFondo, 60); for (const l of r.lazos) { const W = [], Q = []; l.forEach((i) => { W.push(M.V[i], V[m.get(i)]); }); const n = l.length; for (let i = 0; i < n; i++) { const a = i * 2, b = ((i + 1) % n) * 2; Q.push({ v: [a, b, b + 1, a + 1] }); } P.malla({ V: W, F: Q }, () => matPared, 50); } return V; }
/** moldura: tubito rectangular sobre el lazo de borde de una región */
function moldura(P, M, normales, lazo, ancho, alto, mat) { const n = lazo.length, V = [], F = []; for (let i = 0; i < n; i++) { const p = M.V[lazo[i]], t = uni(res(M.V[lazo[(i + 1) % n]], M.V[lazo[(i + n - 1) % n]])), N = normales[lazo[i]], u = uni(cruz(t, N)); V.push(sum(p, sum(esc(u, -ancho), esc(N, -alto))), sum(p, sum(esc(u, -ancho * 0.7), esc(N, alto))), sum(p, sum(esc(u, ancho * 0.7), esc(N, alto))), sum(p, sum(esc(u, ancho), esc(N, -alto)))); } for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k, b = ((i + 1) % n) * 4 + k; F.push({ v: [a, a + 1, b + 1, b] }); } P.malla({ V, F }, () => mat, 70); }
const normalesV = (M) => { const N = M.V.map(() => [0, 0, 0]); for (const f of M.F) { const n = normalCara(M.V, f.v); for (const i of f.v) N[i] = sum(N[i], n); } return N.map(uni); };

function interior(P, w, info, nivel) { // tablero, butacas, volante y piloto con casco: se ven a través del vidrio
  const { z0, z1, y0, y1, x } = w, t = MT.interior, yA = y0 - 0.42, ax = x * 0.45, zB = z1 - 1.18, yR = y0 + (y1 - y0) * 0.42; // yR: altura de los respaldos, siempre bajo el techo
  P.caja([0, yA - 0.05, (z0 + z1) / 2], [x * 1.75, 0.06, z1 - z0 + 0.1], MT.negro); P.caja([0, y0 - 0.1, z1 - 0.38], [x * 1.8, 0.24, 0.42], t, { b: 0.06 }); P.caja([0, y0 - 0.12, z0 + 0.22], [x * 1.7, 0.06, 0.5], t); if (nivel > 1) return;
  for (const s of [1, -1]) { P.caja([s * ax, yA + 0.17, zB + 0.2], [0.5, 0.2, 0.52], t, { b: 0.06 }); P.caja([s * ax, (yA + 0.16 + yR) / 2, zB - 0.12], [0.48, yR - yA - 0.16, 0.15], t, { b: 0.06, giro: [-0.2, 0, 0] }); P.caja([s * ax, yR + 0.06, zB - 0.21], [0.24, 0.13, 0.09], t, { b: 0.04 }); } P.caja([0, (yA + 0.1 + yR - 0.05) / 2, zB - 0.8], [x * 1.4, yR - 0.15 - yA, 0.14], t, { b: 0.06, giro: [-0.25, 0, 0] });
  const yC = y1 - 0.17 - Math.max(0, 0.36 - (y1 - y0)) * 0.3; P.esfera([ax, yC, zB + 0.02], 0.135, MT.casco, { seg: 14, escala: [0.92, 1.02, 1.08] }); P.esfera([ax, yC, zB + 0.03], 0.136, MT.visor, { seg: 14, escala: [0.93, 1.02, 1.09], desde: 0.4, hasta: 0.6 }); P.caja([ax, yC - 0.33, zB], [0.42, 0.36, 0.24], MT.buzo, { b: 0.09 }); for (const s of [1, -1]) P.caja([ax + s * 0.19, yC - 0.36, zB + 0.24], [0.09, 0.1, 0.42], MT.buzo, { b: 0.035, giro: [0.1, -s * 0.18, 0] });
  const M = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; M.push({ o: [ax + Math.cos(a) * 0.17, y0 - 0.02 + Math.sin(a) * 0.16, zB + 0.47 - Math.sin(a) * 0.06], u: [Math.cos(a), Math.sin(a), 0], v: [0, 0, 1] }); } P.barrido([[-0.014, -0.014], [0.014, -0.014], [0.014, 0.014], [-0.014, 0.014]], M, MT.goma, { cerrado: true, ang: 60 });
}

function construir(v) {
  const { N, info } = preparar(v), entero = N[2].F, todo = new Pieza().malla({ V: N[2].V, F: v.quitar ? entero.filter((f) => !v.quitar(centro(N[2].V, f.v), f)) : entero }, (f) => MT.negro), rs = new Rayos([todo]);
  const cuerpos = [], vidrios = []; let datos = null;
  for (let nv = 0; nv < 3; nv++) { // nv 0 = máximo detalle
    const M = N[2 - nv], P = new Pieza(), G = new Pieza(), NV = normalesV(M), hueco = new Set(['vidrio', 'faro', 'optica', 'parrilla']), fuera = new Set(v.quitar ? M.F.filter((f) => v.quitar(centro(M.V, f.v), f)) : []); M.F = M.F.filter((f) => !fuera.has(f));
    P.malla(M, (f, n) => (hueco.has(f.t) ? null : MT[f.t] ?? MT.pintura), nv === 2 ? 55 : 38);
    // escalones angostos de zócalos y paragolpes: se iluminan como el flanco, si no de lejos quedan en una hilera de puntos claros
    for (let i = 0; i < P.nv; i++) { const k = P.m[i * 4], [x, y, z] = [P.p[i * 3], P.p[i * 3 + 1], P.p[i * 3 + 2]]; if ((k === 1 || k === 2) && y < 0.5 && P.n[i * 3 + 1] > 0.45) { const q = uni([Math.sign(x) * (Math.abs(x) / info.media) ** 6, 0.12, Math.sign(z) * (Math.abs(z) / (v.largo / 2)) ** 6]); for (let j = 0; j < 3; j++) P.n[i * 3 + j] = q[j]; } }
    const W = region(M, 'vidrio'), wp = W.flatMap((r) => r.pts), wb = caja3(wp), w = { x: wb[0][1], y0: wb[1][0], y1: wb[1][1], z0: wb[2][0], z1: wb[2][1] };
    G.malla({ V: M.V, F: M.F.filter((f) => f.t === 'vidrio') }, () => v.vidrio ?? MT.cristal, 40); interior(P, w, info, nv);
    if (nv < 2) for (const r of W) for (const l of r.lazos) moldura(P, M, NV, l, 0.014, 0.006, MT.burlete);
    const fr = region(M, 'faro'), op = region(M, 'optica'), pa = region(M, 'parrilla'), luces = { faros: [], opticas: [] };
    for (const r of fr) { const lado = Math.sign(r.c[0]), adelante = uni([r.n[0] * 0.25, 0, 1]), an = r.caja[0][1] - r.caja[0][0], al = r.caja[1][1] - r.caja[1][0]; if (Math.abs(r.c[0]) > 0.2) luces.faros.push(r.c.map((x) => +x.toFixed(3))); hundir(P, M, r, 0.085, MT.cromoOscuro, MT.plastico, adelante, 0.9); G.malla({ V: M.V, F: r.caras }, () => MT.lenteClara, 50);
      const q = (dx, dy, dz) => { const p = [r.c[0] + dx * an, r.c[1] + dy * al, 0]; const z = rs.tirar([p[0] + 0.0013, p[1] + 0.0011, 4], [0, 0, -1]); p[2] = (z < 9 ? 4 - z : r.c[2]) + dz; return p; };
      if (nv < 2) { for (const [dx, k] of [[-0.2, 1], [0.17, 0.86]]) { const o = q(dx * lado, 0.04, -0.055), ra = Math.min(al * 0.33, an * 0.2) * k; P.torno(o, [[ra * 1.25, -0.03], [ra * 1.25, 0.012], [ra * 1.02, 0.012], [ra * 0.98, -0.004]], MT.cromo, { seg: 16, giro: [0, -Math.PI / 2, 0] }); P.esfera(o, ra, MT.led, { seg: 12, escala: [1, 1, 0.45] }); } }
      // luz diurna: filete encendido que acompaña el borde de abajo
      const lazo = r.lazos[0]; if (lazo && nv < 2) { const ab = lazo.map((i) => M.V[i]).filter((p) => p[1] < r.c[1] - al * 0.1).sort((a, b) => a[0] - b[0]); if (ab.length > 2) P.barrido([[-0.011, -0.007], [0.011, -0.007], [0.011, 0.007], [-0.011, 0.007]], ab.map((p) => ({ o: sum(sum(r.c, esc(res(p, r.c), 0.84)), esc(adelante, -0.022)), u: [0, 1, 0], v: adelante })), MT.diurna, { ang: 60 }); moldura(P, M, NV, lazo, 0.009, 0.004, MT.burlete); } }
    for (const r of op) { if (r.c[1] > w.y1) { G.malla({ V: M.V, F: r.caras }, () => MT.lenteRoja, 50); continue; } luces.opticas.push(r.c.map((x) => +x.toFixed(3))); hundir(P, M, r, 0.035, MT.fondoOptica, MT.plastico, uni([r.n[0] * 0.3, 0.05, -1]), 0.93); G.malla({ V: M.V, F: r.caras }, () => MT.lenteRoja, 50);
      for (const l of r.lazos) if (nv < 2) { const nn = uni([r.n[0], r.n[1], r.n[2]]); const M2 = l.map((i) => ({ o: sum(sum(r.c, esc(res(M.V[i], r.c), 0.78)), esc(nn, -0.016)), u: uni(res(M.V[i], r.c)), v: nn })); P.barrido([[-0.011, -0.006], [0.011, -0.006], [0.011, 0.006], [-0.011, 0.006]], M2, MT.ledRojo, { cerrado: true, ang: 60 }); moldura(P, M, NV, l, 0.008, 0.004, MT.burlete); } }
    for (const r of pa) { const s = r.c[2] > 0 ? 1 : -1; hundir(P, M, r, s > 0 ? 0.06 : 0.02, MT.malla, MT.plastico, [0, 0, s], 0.96); if (nv < 2) for (const l of r.lazos) moldura(P, M, NV, l, 0.012, 0.007, v.marcoParrilla ?? MT.negroBrillo); }
    // piezas propias de la variante
    const ray = (o, d) => { const t = rs.tirar([o[0] + 0.0017, o[1] + 0.0013, o[2] + 0.0011], d); // corrido para no caer justo en una arista
      return t < 90 ? t : null; }, A = { ray, P, G, nv, info, w, MT, luces, suave, lim, fr, op, pa,
      arriba: (x, z) => { const t = ray([x, 5, z], [0, -1, 0]); return t === null ? 0.5 : 5 - t; }, lado: (y, z) => { const t = ray([5, y, z], [-1, 0, 0]); return t === null ? info.media : 5 - t; }, frente: (x, y) => { const t = ray([x, y, 6], [0, 0, -1]); return t === null ? 0 : 6 - t; }, cola: (x, y) => { const t = ray([x, y, -6], [0, 0, 1]); return t === null ? 0 : -6 + t; } };
    comunes(A, v); v.piezas?.(A); if (nv < 2) definir(A, v);
    for (const s of [1, -1]) for (const z of [info.zD, info.zT]) if (nv < 2) P.caja([s * (info.x - 0.03), info.radio + 0.02, z + (z > 0 ? -1 : 1) * info.radio * 0.47], [0.07, 0.2, 0.1], v.caliper ?? MT.caliper, { b: 0.02 });
    cuerpos.push(P); vidrios.push(G); const lat = W.filter((r) => r.c[0] > 0.3 && Math.abs(r.n[0]) > 0.5).sort((a, b) => b.c[2] - a.c[2]).map((r) => { const y = r.caja[1][0] + 0.12, q = r.pts.filter((p) => p[1] < y); return [Math.max(...q.map((p) => p[2])), Math.min(...q.map((p) => p[2]))]; });
    if (!nv) datos = { frente: +(lat[0]?.[0] ?? w.z1 - 0.3).toFixed(3), pilares: lat.slice(1).map((r, i) => +((r[0] + lat[i][1]) / 2).toFixed(3)), luces, w: Object.fromEntries(Object.entries(w).map(([k, x]) => [k, +x.toFixed(3)])), escapes: A.escapes ?? [], patentes: A.patentes, techo: +A.arriba(0, (w.z0 + w.z1) / 2).toFixed(3) };
  }
  const R0 = rueda(v.llanta, v.radio, v.anchoRueda ?? 0.24, 0), R1 = rueda(v.llanta, v.radio, v.anchoRueda ?? 0.24, 1), ruedas = new Pieza(); for (const s of [1, -1]) for (const z of [info.zD, info.zT]) ruedas.sumar(R1, (p) => [s * p[0] + s * info.x, p[1] + v.radio, p[2] + z], (n) => [s * n[0], n[1], n[2]], s < 0);
  cuerpos.forEach((P, k) => ocluir(P, new Rayos([cuerpos[Math.max(k, k === 2 ? 2 : 1)], ruedas]), k ? 32 : 48, 0.9, true, k ? (k === 1 ? 3 : 1) : 7)); ocluir(R0, new Rayos([R0]), 32, 0.25, false); ocluir(R1, new Rayos([R1]), 24, 0.25, false);
  const cj = caja3(cuerpos[0].p.reduce((a, _, i) => (i % 3 ? a : (a.push(cuerpos[0].p.slice(i, i + 3)), a)), []));
  return { mallas: { cuerpo0: cuerpos[0], cuerpo1: cuerpos[1], cuerpo2: cuerpos[2], vidrio0: vidrios[0], vidrio1: vidrios[1], vidrio2: vidrios[2], rueda0: R0, rueda1: R1 }, datos: { ...datos, caja: cj.map((l) => l.map((x) => +x.toFixed(3))), radio: v.radio, x: +info.x.toFixed(3), xT: +(info.x + (v.viaTrasera ?? 0)).toFixed(3), zD: +info.zD.toFixed(3), zT: +info.zT.toFixed(3), modelo: v.modelo } };
}

/** detalles que llevan todos: patentes, manijas, limpiaparabrisas, espejo, tapa de escape, piso */
function comunes(A, v) {
  const { P, info, w, nv } = A, yF = v.patente?.[0] ?? 0.42, yT = v.patente?.[1] ?? 0.62, zf = Math.max(A.frente(0, yF - 0.05), A.frente(0, yF + 0.05)), zt = Math.min(A.cola(0, yT - 0.05), A.cola(0, yT + 0.05)); A.patentes = [+yF.toFixed(3), +yT.toFixed(3)];
  P.caja([0, yF, zf + 0.008], [0.41, 0.135, 0.022], MT.plastico, { b: 0.005 }); P.caja([0, yF, zf + 0.018], [0.4, 0.13, 0.012], MT.patente, { b: 0.002 }); P.caja([0, yT, zt - 0.008], [0.41, 0.135, 0.022], MT.plastico, { b: 0.005 }); P.caja([0, yT, zt - 0.018], [0.4, 0.13, 0.012], MT.patente, { b: 0.002 }); if (nv === 0) P.caja([0, yT + 0.082, zt - 0.02], [0.3, 0.02, 0.04], MT.negroBrillo);
  P.caja([0, 0.17 + (v.piso ?? 0) * 0.3, 0], [info.x * 1.55, 0.05, info.zD - info.zT - info.radio * 2], MT.negro); P.caja([0, info.radio, info.zD], [info.x * 1.6, 0.06, 0.06], MT.negro); P.caja([0, info.radio, info.zT], [info.x * 1.6, 0.08, 0.08], MT.negro);
  if (nv > 0) return; for (const s of [1, -1]) { for (const z of v.manijas ?? []) { const y = v.yManija ?? w.y0 - 0.075, x = A.lado(y, z); P.caja([s * (x + 0.012), y, z], [0.028, 0.026, 0.17], v.manijaPintada === false ? MT.negroBrillo : MT.pintura, { b: 0.009 }); }
    const pts = []; for (let k = 0; k <= 6; k++) { const x = (s > 0 ? 0.62 : 0.02) - k * 0.09, z = w.z1 - 0.075 - k * 0.012 - Math.abs(x) * 0.16; pts.push({ o: [x, A.arriba(x, z) + 0.01, z], u: [0, 0, 1], v: [0, 1, 0] }); } P.barrido([[-0.008, -0.01], [0.008, -0.01], [0.006, 0.01], [-0.006, 0.01]], pts, MT.fino, { ang: 60 }); }
}

/** lo que dibuja la silueta: juntas de capó, baúl y paragolpes, reborde de los arcos, zócalo y parrilla. Todo apoyado sobre la chapa por rayos. */
function definir(A, v) {
  const { P, info, w, nv, fr, op } = A, n = nv ? 13 : 33, R = (a, b, k = n) => Array.from({ length: k }, (_, i) => a + ((b - a) * i) / (k - 1));
  const junta = (pts, normal, e = 0.0055, mat = MT.junta, alto = 0.006) => { pts = pts.filter(Boolean); if (pts.length < 3) return; let a = -1; pts.forEach((o, i) => { const t = uni(res(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])), u = uni(cruz(t, normal(o))), p = sum(o, esc(uni(cruz(u, t)), alto)), placa = Math.abs(o[0]) < 0.2 && Math.abs(o[1] - A.patentes[o[2] > 0 ? 0 : 1]) < 0.085 && Math.abs(o[2]) > 1.5; if (placa) { a = -1; return; } const b = P.vert(sum(p, esc(u, -e)), esc(u, -1), mat); P.vert(sum(p, esc(u, e)), u, mat); if (a >= 0) P.cuad(a, a + 1, b + 1, b); a = b; }); }; // la normal guarda el costado: el sombreador ensancha la cinta por ahí
  // contorno horizontal: rayos hacia un eje vertical (0, z0)
  const contorno = (y, z0, s, a1, k) => R(-a1, a1, k).map((a) => { const d = [Math.sin(a), 0, s * Math.cos(a)], t = A.ray([d[0] * 5, y, z0 + d[2] * 5], [-d[0], 0, -d[2]]); return t === null ? null : [d[0] * (5 - t), y, z0 + d[2] * (5 - t)]; });
  const cajas = (l) => ({ y0: Math.min(...l.map((r) => r.caja[1][0])), y1: Math.max(...l.map((r) => r.caja[1][1])), xi: Math.min(...l.map((r) => Math.min(Math.abs(r.caja[0][0]), Math.abs(r.caja[0][1])))) });
  const F = fr.filter((r) => Math.abs(r.c[0]) > 0.2), O = op.filter((r) => r.c[1] < w.y0 && Math.abs(r.c[0]) > 0.2), radial = (z0) => (p) => uni([p[0], 0, p[2] - z0]);
  if (F.length) { const c = cajas(F), yb = c.y0 - 0.028, yh = c.y1 + 0.012, xh = c.xi + 0.05, z0 = info.zD - 0.25, xw = info.x * 0.93;
    const libre = Math.acos(lim((info.radio * 1.2 + 0.25) / 1.1, 0, 1)); junta(contorno(yb, z0, 1, libre, nv ? 17 : 41), radial(z0));
    const frente = R(-xh, xh).map((x) => [x, yh, A.frente(x, yh)]), zh = Math.min(frente[0][2], frente[frente.length - 1][2]) - 0.015; junta(frente, () => [0, 0.5, 0.85]);
    for (const s of [1, -1]) junta(R(0, 1).map((t) => { const z = zh + (w.z1 - 0.1 - zh) * t, x = s * (xh + (xw - xh) * Math.min(1, t * 1.6) ** 0.7); return [x, A.arriba(x, z), z]; }), () => [s * 0.2, 0.98, 0]);
    if (v.cara) { const [ancho, alto, barras, mat] = v.cara, y = (c.y0 + c.y1) / 2 + (v.cara[4] ?? 0); parche(A, { y, ancho: Math.min(ancho, c.xi * 2 - 0.05), alto, mat: MT.malla, marco: mat, punta: 0.18, r: 0.009 }); const a = Math.min(ancho, c.xi * 2 - 0.05) / 2 - 0.02; for (let k = 1; k <= barras; k++) { const q = y - alto / 2 + (alto * k) / (barras + 1); P.barrido([[-0.005, 0], [0.005, 0], [0.004, 0.014], [-0.004, 0.014]], R(-a, a, nv ? 5 : 9).map((x) => ({ o: [x, q, A.frente(x, q)], u: [0, 1, 0], v: [0, 0, 1] })), mat, { ang: 40 }); } } }
  if (O.length) { const c = cajas(O), z0 = info.zT + 0.25, libre = Math.acos(lim((info.radio * 1.2 + 0.25) / 1.1, 0, 1)); junta(contorno(c.y0 - 0.03, z0, -1, libre, nv ? 17 : 41), radial(z0)); }
  if (!A.conArcos) for (const s of [1, -1]) for (const zc of [info.zD, info.zT]) { const B = R(0.14, Math.PI - 0.14, nv ? 13 : 25), tope = info.x + 0.02; let rr = B.map((a) => { for (let q = info.radio; q < info.radio * 1.45; q += 0.004) { const y = info.radio + Math.sin(a) * q; if (y < 0.2) continue; const x = A.lado(y, zc + Math.cos(a) * q); if (x > tope && x < info.media + 0.2) return q; } return null; }); const buenos = rr.filter((q) => q !== null).sort((a, b) => a - b), med = buenos[buenos.length >> 1]; if (!med) continue; const vale = (q) => q !== null && Math.abs(q - med) <= 0.06; let i0 = rr.findIndex(vale), i1 = rr.findLastIndex(vale) + 1; rr = rr.slice(i0, i1); const BB = B.slice(i0, i1); rr = rr.map((q) => (q === null || Math.abs(q - med) > 0.06 ? med : q)); for (let k = 0; k < 2; k++) rr = rr.map((q, i) => (q + (rr[i - 1] ?? q) + (rr[i + 1] ?? q)) / 3);
    P.barrido([[-0.09, -0.008], [0.004, -0.008], [0.011, 0], [0.011, 0.016], [0.001, 0.026], [-0.03, 0.026]], BB.map((a, i) => { const q = rr[i], q2 = q + 0.03, x = Math.max(tope, A.lado(Math.max(0.24, info.radio + Math.sin(a) * q2), zc + Math.cos(a) * q2)); return { o: [s * x, info.radio + Math.sin(a) * q, zc + Math.cos(a) * q], u: [s, 0, 0], v: [0, Math.sin(a), Math.cos(a)] }; }), v.arcos ?? MT.negroBrillo, { ang: 40 }); }
  if (!A.conFaldon) { const y = Math.max(0.235, info.radio * 0.74); for (const s of [1, -1]) P.barrido([[-0.05, -0.05], [0.004, -0.05], [0.02, -0.01], [0.004, 0.035], [-0.03, 0.035]], R(info.zT + info.radio * 1.17, info.zD - info.radio * 1.17, 9).map((z) => ({ o: [s * A.lado(y + 0.04, z), y, z], u: [s, 0, 0], v: [0, 1, 0] })), MT.plastico, { ang: 40 }); }
}

async function guardar(id, { mallas, datos }) {
  const d = new Document(), b = d.createBuffer(), sc = d.createScene('auto'); d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const E = 3; sc.setExtras({ ...datos, escala: E }); let tri = {}; for (const [k, m] of Object.entries(mallas)) { tri[k] = m.i.length / 3; if (!m.i.length) continue; const at = (t, a, n) => d.createAccessor().setType(t).setArray(a).setNormalized(n).setBuffer(b), u8 = (l) => Uint8Array.from(l, (x) => Math.round(lim(x, 0, 1) * 255));
    const P = Int16Array.from({ length: m.nv * 4 }, (_, i) => (i % 4 === 3 ? 0 : Math.round(lim(m.p[(i >> 2) * 3 + (i % 4)] / E, -1, 1) * 32767))), N = Int8Array.from({ length: m.nv * 4 }, (_, i) => (i % 4 === 3 ? 0 : Math.round(lim(m.n[(i >> 2) * 3 + (i % 4)], -1, 1) * 127)));
    const idx = Uint32Array.from(m.i), [mapa, nu] = MeshoptEncoder.reorderMesh(idx, true, true); // reescribe el índice en sitio
    const R = (a, c) => { const o = new a.constructor(nu * c); for (let i = 0; i < m.nv; i++) if (mapa[i] !== 0xffffffff) for (let q = 0; q < c; q++) o[mapa[i] * c + q] = a[i * c + q]; return o; };
    const pr = d.createPrimitive().setIndices(at('SCALAR', nu < 65536 ? Uint16Array.from(idx) : idx, false)).setAttribute('_POS', at('VEC4', R(P, 4), true)).setAttribute('_NOR', at('VEC4', R(N, 4), true)).setAttribute('COLOR_0', at('VEC4', R(u8(m.c), 4), true)).setAttribute('_MAT', at('VEC4', R(u8(m.m.map((x, i) => (i % 4 === 0 || i % 4 === 3 ? x / 15 : x))), 4), true)); sc.addChild(d.createNode(k).setMesh(d.createMesh(k).addPrimitive(pr))); }
  const f = join(DEST, id + '.glb'); await io.write(f, d); console.log(id.padEnd(12), JSON.stringify(datos.caja), 'tri', Object.values(tri).join('/'), (statSync(f).size / 1024) | 0, 'KB');
}
const pedir = process.argv.slice(2), ids = Object.keys(VARIANTES).filter((k) => !pedir.length || pedir.includes(k)); if (!ids.length) console.error('No existe esa variante. Hay:', Object.keys(VARIANTES).join(' '));
if (ids.length === 1) await guardar(ids[0], construir(VARIANTES[ids[0]])); else { const cola = [...ids], yo = fileURLToPath(import.meta.url); await Promise.all(Array.from({ length: 4 }, async () => { for (let k; (k = cola.shift()); ) await new Promise((f) => spawn(process.execPath, [yo, k], { stdio: 'inherit' }).on('exit', f)); })); }

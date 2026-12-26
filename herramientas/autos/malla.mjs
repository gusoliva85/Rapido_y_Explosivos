// Utilidades de malla para el conversor de autos: OBJ, Catmull-Clark con pliegues, piezas, rayos y oclusión.
import { readFileSync } from 'node:fs';
export const sum = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], res = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], esc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], pto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const largo = (a) => Math.hypot(a[0], a[1], a[2]), uni = (a) => { const l = largo(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lim = (v, a, b) => Math.max(a, Math.min(b, v)), suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function leerObj(ruta) { // -> { grupo: { V, F:[{m,v}] } } con vértices soldados
  const V = [], G = {}; let g = '', m = '';
  for (const l of readFileSync(ruta, 'utf8').split('\n')) { const p = l.trim().split(/\s+/); if (p[0] === 'v') V.push(p.slice(1, 4).map(Number)); else if (p[0] === 'o') g = p[1]; else if (p[0] === 'usemtl') m = p[1]; else if (p[0] === 'f') (G[g] ??= []).push({ m, v: p.slice(1).map((x) => parseInt(x) - 1) }); }
  const sal = {}; for (const k in G) sal[k] = soldar({ V, F: G[k] }); return sal;
}
export function soldar(M, eps = 1e-4) { const ids = new Map(), V = [], r = (i) => { const p = M.V[i], k = p.map((c) => Math.round(c / eps)).join(); let j = ids.get(k); if (j === undefined) { ids.set(k, (j = V.length)); V.push(p.slice()); } return j; }; return { V, F: M.F.map((f) => ({ ...f, v: f.v.map(r).filter((x, i, a) => x !== a[(i + 1) % a.length]) })).filter((f) => f.v.length > 2) }; }
export const normalCara = (V, f) => { let n = [0, 0, 0]; for (let i = 0; i < f.length; i++) { const a = V[f[i]], b = V[f[(i + 1) % f.length]]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); } return n; };
export const centro = (V, f) => esc(f.reduce((s, i) => sum(s, V[i]), [0, 0, 0]), 1 / f.length);
const ke = (a, b) => (a < b ? a * 1e6 + b : b * 1e6 + a);

/** marca pliegues semiduros según ángulo entre caras */
export function pliegues(M, dureza) { const E = new Map(); M.F.forEach((f, k) => { for (let i = 0; i < f.v.length; i++) { const e = ke(f.v[i], f.v[(i + 1) % f.v.length]); if (!E.has(e)) E.set(e, []); E.get(e).push(k); } }); const N = M.F.map((f) => uni(normalCara(M.V, f.v))), S = new Map(); for (const [e, c] of E) { if (c.length !== 2) { S.set(e, 9); continue; } const g = (Math.acos(lim(pto(N[c[0]], N[c[1]]), -1, 1)) * 180) / Math.PI, d = dureza(g, M.F[c[0]], M.F[c[1]], M.V[Math.floor(e / 1e6)], M.V[e % 1e6]); if (d > 0) S.set(e, d); } M.S = S; return M; }

/** Catmull-Clark con pliegues semiduros (DeRose) */
export function subdividir(M) {
  const { V, F } = M, S = M.S ?? new Map(), nV = V.length, P = V.map((p) => p.slice()), E = new Map(), cv = V.map(() => []), ev = V.map(() => []);
  const fp = F.map((f, k) => { const c = centro(V, f.v); P.push(c); for (const i of f.v) cv[i].push(k); return P.length - 1; });
  F.forEach((f, k) => { for (let i = 0; i < f.v.length; i++) { const a = f.v[i], b = f.v[(i + 1) % f.v.length], e = ke(a, b); let q = E.get(e); if (!q) { E.set(e, (q = { a, b, c: [], s: S.get(e) ?? 0 })); ev[a].push(q); ev[b].push(q); } q.c.push(k); } });
  for (const q of E.values()) { const m = esc(sum(V[q.a], V[q.b]), 0.5); let p = m; if (q.c.length === 2 && q.s < 1) { const s = esc(sum(sum(V[q.a], V[q.b]), sum(P[fp[q.c[0]]], P[fp[q.c[1]]])), 0.25); p = sum(esc(s, 1 - q.s), esc(m, q.s)); } P.push(p); q.p = P.length - 1; }
  for (let i = 0; i < nV; i++) { const d = ev[i], n = d.length; if (!n) continue; const du = d.filter((q) => q.s > 0 || q.c.length !== 2); let Q = [0, 0, 0], R = [0, 0, 0]; for (const k of cv[i]) Q = sum(Q, P[fp[k]]); Q = esc(Q, 1 / cv[i].length); for (const q of d) R = sum(R, esc(sum(V[q.a], V[q.b]), 0.5)); R = esc(R, 1 / n);
    const lisa = esc(sum(sum(Q, esc(R, 2)), esc(V[i], n - 3)), 1 / n); if (du.length < 2) { P[i] = lisa; continue; } const w = Math.min(1, du.reduce((s, q) => s + q.s, 0) / du.length); let dura = V[i]; if (du.length === 2) { const o = du.map((q) => V[q.a === i ? q.b : q.a]); dura = sum(esc(V[i], 0.75), esc(sum(o[0], o[1]), 0.125)); } P[i] = sum(esc(lisa, 1 - w), esc(dura, w)); }
  const nF = [], nS = new Map(); F.forEach((f, k) => { const n = f.v.length; for (let i = 0; i < n; i++) { const a = f.v[i], e1 = E.get(ke(a, f.v[(i + 1) % n])), e0 = E.get(ke(f.v[(i + n - 1) % n], a)); nF.push({ ...f, v: [a, e1.p, fp[k], e0.p] }); } });
  for (const q of E.values()) if (q.s > 1) { nS.set(ke(q.a, q.p), q.s - 1); nS.set(ke(q.b, q.p), q.s - 1); }
  return { V: P, F: nF, S: nS };
}

/** Acumulador de triángulos. Cada vértice: posición, normal, color, clase/rugosidad/metal/emisión. */
export class Pieza {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.i = []; }
  get nv() { return this.p.length / 3; }
  vert(p, n, mat) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(mat.c[0], mat.c[1], mat.c[2], mat.a ?? 1); this.m.push(mat.k ?? 0, mat.r ?? 0.5, mat.t ?? 0, mat.e ?? 0); return this.nv - 1; }
  tri(a, b, c) { this.i.push(a, b, c); } cuad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  /** malla poligonal con normales suavizadas por ángulo; mat(f) -> material */
  malla(M, mat, angulo = 42) {
    const cosA = Math.cos((angulo * Math.PI) / 180), N = M.F.map((f) => normalCara(M.V, f.v)), U = N.map(uni), cv = new Map(); M.F.forEach((f, k) => f.v.forEach((i) => { if (!cv.has(i)) cv.set(i, []); cv.get(i).push(k); })); const memo = new Map();
    M.F.forEach((f, k) => { const mt = mat(f, U[k]); if (!mt) return; const ids = f.v.map((i) => { let n = [0, 0, 0]; for (const q of cv.get(i)) if (pto(U[q], U[k]) > cosA) n = sum(n, N[q]); n = uni(n); const cl = i + '|' + n.map((x) => Math.round(x * 60)).join() + '|' + mt.id; let j = memo.get(cl); if (j === undefined) memo.set(cl, (j = this.vert(M.V[i], n, mt))); return j; }); for (let i = 2; i < ids.length; i++) { if (ids.length === 4 && i === 2) { const [a, b, c, d] = f.v.map((x) => M.V[x]); if (largo(res(b, d)) < largo(res(a, c))) { this.tri(ids[0], ids[1], ids[3]); this.tri(ids[1], ids[2], ids[3]); return; } } this.tri(ids[0], ids[i - 1], ids[i]); } }); return this;
  }
  /** agrega otra pieza transformada: f(p)->p, g(n)->n */
  sumar(o, f = (p) => p, g = (n) => n, espejo = false) { const b = this.nv; for (let i = 0; i < o.nv; i++) { this.p.push(...f([o.p[i * 3], o.p[i * 3 + 1], o.p[i * 3 + 2]])); this.n.push(...g([o.n[i * 3], o.n[i * 3 + 1], o.n[i * 3 + 2]])); for (let q = 0; q < 4; q++) { this.c.push(o.c[i * 4 + q]); this.m.push(o.m[i * 4 + q]); } } for (let i = 0; i < o.i.length; i += 3) espejo ? this.i.push(o.i[i] + b, o.i[i + 2] + b, o.i[i + 1] + b) : this.i.push(o.i[i] + b, o.i[i + 1] + b, o.i[i + 2] + b); return this; }
  /** caja biselada; giro [rx,ry,rz]; estrecha: factor de ancho/alto en la punta +z */
  caja(c, t, mat, { b = Math.min(...t) * 0.22, giro = [0, 0, 0], punta = [1, 1] } = {}) {
    const h = t.map((x) => x / 2), R = rotador(giro), v = {}; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) for (let ej = 0; ej < 3; ej++) { const s = [sx, sy, sz], p = s.map((q, a) => q * (a === ej ? h[a] : h[a] - b)), n = [0, 0, 0]; n[ej] = s[ej]; if (sz > 0) { p[0] *= punta[0]; p[1] *= punta[1]; } v[[sx, sy, sz, ej]] = this.vert(sum(R(p), c), R(n), mat); }
    const q = (l) => { const [A, B, C] = l.map((i) => [this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]]), n = cruz(res(B, A), res(C, A)), md = l.reduce((s, i) => sum(s, [this.n[i * 3], this.n[i * 3 + 1], this.n[i * 3 + 2]]), [0, 0, 0]); if (pto(n, md) < 0) l.reverse(); l.length === 4 ? this.cuad(...l) : this.tri(...l); };
    for (let e = 0; e < 3; e++) { const u = (e + 1) % 3, w = (e + 2) % 3, k = (se, su, sw, ej) => { const s = []; s[e] = se; s[u] = su; s[w] = sw; return v[[...s, ej]]; }; for (const s of [-1, 1]) q([k(s, -1, -1, e), k(s, 1, -1, e), k(s, 1, 1, e), k(s, -1, 1, e)]); for (const su of [-1, 1]) for (const sw of [-1, 1]) q([k(-1, su, sw, u), k(1, su, sw, u), k(1, su, sw, w), k(-1, su, sw, w)]); }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) q([v[[x, y, z, 0]], v[[x, y, z, 1]], v[[x, y, z, 2]]]); return this;
  }
  /** revolución de un perfil [[radio, x], ...] alrededor del eje X local (ruedas, faros, escapes) */
  torno(c, perfil, mat, { seg = 24, giro = [0, 0, 0], ang = 40 } = {}) {
    const R = rotador(giro), M = { V: [], F: [] }, n = perfil.length; for (let j = 0; j < seg; j++) { const a = (j / seg) * Math.PI * 2; for (const [r, x] of perfil) M.V.push(sum(R([x, Math.cos(a) * r, Math.sin(a) * r]), c)); } for (let j = 0; j < seg; j++) for (let k = 0; k < n - 1; k++) { const a = j * n + k, b = ((j + 1) % seg) * n + k, v = [a, b, b + 1, a + 1].filter((x, i, l) => l.findIndex((y) => largo(res(M.V[x], M.V[y])) < 1e-6) === i); if (v.length > 2) M.F.push({ v, k }); }
    const fm = typeof mat === 'function' ? (f) => mat(f.k) : () => mat; return this.malla(M, fm, ang);
  }
  /** barrido de un contorno cerrado [[u,v]] a lo largo de una lista de marcos {o, u, v} */
  barrido(contorno, marcos, mat, { tapas = true, ang = 35, cerrado = false } = {}) { const M = { V: [], F: [] }, n = contorno.length, k = marcos.length; for (const f of marcos) for (const [a, b] of contorno) M.V.push(sum(f.o, sum(esc(f.u, a * (f.s ?? 1)), esc(f.v, b * (f.s ?? 1))))); for (let i = 0; i < (cerrado ? k : k - 1); i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + ((j + 1) % n), c = ((i + 1) % k) * n; M.F.push({ v: [a, b, c + ((j + 1) % n), c + j] }); } if (tapas && !cerrado) { M.F.push({ v: contorno.map((_, j) => n - 1 - j) }); M.F.push({ v: contorno.map((_, j) => (k - 1) * n + j) }); } orientar(M); return this.malla(M, () => mat, ang); }
  esfera(c, r, mat, { seg = 12, escala = [1, 1, 1], desde = 0, hasta = 1 } = {}) { const M = { V: [], F: [] }, al = Math.round(seg / 2); for (let i = 0; i <= al; i++) { const f = Math.PI * (desde + ((hasta - desde) * i) / al); for (let j = 0; j < seg; j++) { const a = (j / seg) * Math.PI * 2; M.V.push([c[0] + r * escala[0] * Math.sin(f) * Math.cos(a), c[1] + r * escala[1] * Math.cos(f), c[2] + r * escala[2] * Math.sin(f) * Math.sin(a)]); } } for (let i = 0; i < al; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + ((j + 1) % seg); M.F.push({ v: [a, b, b + seg, a + seg] }); } const S = soldar(M, 1e-5); return this.malla(S, () => mat, 80); }
}
/** si el volumen da negativo, da vuelta las caras */
function orientar(M) { let v = 0; for (const f of M.F) for (let i = 2; i < f.v.length; i++) v += pto(M.V[f.v[0]], cruz(M.V[f.v[i - 1]], M.V[f.v[i]])); if (v < 0) for (const f of M.F) f.v.reverse(); }
export function rotador([x, y, z]) { const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z); return (p) => { let [a, b, c] = p; [a, b] = [a * cz - b * sz, a * sz + b * cz]; [b, c] = [b * cx - c * sx, b * sx + c * cx]; [a, c] = [a * cy + c * sy, -a * sy + c * cy]; return [a, b, c]; }; }

/** Árbol de cajas para rayos */
export class Rayos {
  constructor(piezas) { const T = []; for (const q of piezas) for (let i = 0; i < q.i.length; i += 3) for (let k = 0; k < 3; k++) { const a = q.i[i + k] * 3; T.push(q.p[a], q.p[a + 1], q.p[a + 2]); } this.T = Float64Array.from(T); const n = T.length / 9; this.o = Uint32Array.from({ length: n }, (_, i) => i); this.N = []; if (n) this.armar(0, n); }
  armar(a, b) { const c = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], T = this.T, o = this.o; for (let i = a; i < b; i++) for (let k = 0; k < 9; k++) { const v = T[o[i] * 9 + k], e = k % 3; if (v < c[e]) c[e] = v; if (v > c[e + 3]) c[e + 3] = v; } const id = this.N.length; const nodo = { c, a, b, h: 0 }; this.N.push(nodo); if (b - a > 6) { const d = [c[3] - c[0], c[4] - c[1], c[5] - c[2]], e = d.indexOf(Math.max(...d)), s = Array.from(o.subarray(a, b)).sort((x, y) => T[x * 9 + e] + T[x * 9 + 3 + e] + T[x * 9 + 6 + e] - T[y * 9 + e] - T[y * 9 + 3 + e] - T[y * 9 + 6 + e]); o.set(s, a); const m = (a + b) >> 1; this.armar(a, m); nodo.h = this.N.length; this.armar(m, b); } nodo.sig = this.N.length; return id; }
  tirar(p, d, max = 1e9) { // -> distancia (o Infinity)
    const N = this.N, T = this.T, o = this.o, ix = 1 / (d[0] || 1e-12), iy = 1 / (d[1] || 1e-12), iz = 1 / (d[2] || 1e-12); let t = max, id = 0; this.golpe = -1;
    while (id < N.length) { const q = N[id], c = q.c; let a = (c[0] - p[0]) * ix, b = (c[3] - p[0]) * ix, lo = Math.min(a, b), hi = Math.max(a, b); a = (c[1] - p[1]) * iy; b = (c[4] - p[1]) * iy; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); a = (c[2] - p[2]) * iz; b = (c[5] - p[2]) * iz; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); if (hi < Math.max(0, lo) || lo > t) { id = q.sig; continue; }
      if (!q.h) for (let i = q.a; i < q.b; i++) { const k = o[i] * 9, ax = T[k], ay = T[k + 1], az = T[k + 2], e1x = T[k + 3] - ax, e1y = T[k + 4] - ay, e1z = T[k + 5] - az, e2x = T[k + 6] - ax, e2y = T[k + 7] - ay, e2z = T[k + 8] - az, hx = d[1] * e2z - d[2] * e2y, hy = d[2] * e2x - d[0] * e2z, hz = d[0] * e2y - d[1] * e2x, det = e1x * hx + e1y * hy + e1z * hz; if (Math.abs(det) < 1e-14) continue; const f = 1 / det, sx = p[0] - ax, sy = p[1] - ay, sz = p[2] - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (d[0] * qx + d[1] * qy + d[2] * qz); if (v < 0 || u + v > 1) continue; const w = f * (e2x * qx + e2y * qy + e2z * qz); if (w > 1e-4 && w < t) { t = w; this.golpe = o[i]; } }
      id++; }
    return this.golpe < 0 ? Infinity : t;
  }
}
/** oclusión ambiental por vértice -> canal alfa del color (piezas opacas) */
export function ocluir(pieza, rayos, n = 48, alcance = 0.9, piso = true, suaviza = 6) {
  const D = []; for (let i = 0; i < n; i++) { const r = Math.sqrt((i + 0.5) / n), a = i * 2.399963; D.push([r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]); } const memo = new Map();
  for (let i = 0; i < pieza.nv; i++) { const P = pieza.p.slice(i * 3, i * 3 + 3), N = pieza.n.slice(i * 3, i * 3 + 3), k = P.map((x) => Math.round(x * 500)).join() + N.map((x) => Math.round(x * 12)).join(); let v = memo.get(k); if (v === undefined) { const u = uni(Math.abs(N[1]) < 0.9 ? cruz(N, [0, 1, 0]) : cruz(N, [1, 0, 0])), w = cruz(N, u), o = sum(P, esc(N, 0.006)); let s = 0; for (const d of D) { const q = [u[0] * d[0] + w[0] * d[1] + N[0] * d[2], u[1] * d[0] + w[1] * d[1] + N[1] * d[2], u[2] * d[0] + w[2] * d[1] + N[2] * d[2]], t = rayos.tirar(o, q, alcance); let oc = t < alcance ? 1 - (t / alcance) ** 1.5 * 0.7 : 0; if (piso && q[1] < -0.02) { const tp = -o[1] / q[1]; if (tp < 1.4) oc = Math.max(oc, 0.55 * (1 - tp / 1.6)); } s += oc; } v = 1 - s / n; memo.set(k, v); } pieza.c[i * 4 + 3] = v; }
  // suaviza manchas sobre la chapa (clases 1 y 2): promedio entre vecinos soldados
  const id = new Map(), g = new Int32Array(pieza.nv), val = [], pint = []; for (let i = 0; i < pieza.nv; i++) { const k = [0, 1, 2].map((q) => Math.round(pieza.p[i * 3 + q] * 1000)).join(); let j = id.get(k); if (j === undefined) { id.set(k, (j = val.length)); val.push(1); pint.push(false); } g[i] = j; const m = pieza.m[i * 4]; if (m === 1 || m === 2) { pint[j] = true; val[j] = Math.min(val[j], pieza.c[i * 4 + 3]); } }
  const vec = val.map(() => new Set()); for (let i = 0; i < pieza.i.length; i += 3) for (let q = 0; q < 3; q++) { const a = g[pieza.i[i + q]], b = g[pieza.i[i + ((q + 1) % 3)]]; if (pint[a] && pint[b]) { vec[a].add(b); vec[b].add(a); } }
  let W = val.slice(); for (let it = 0; it < suaviza; it++) W = W.map((x, i) => { if (!vec[i].size) return x; let t = 0; for (const j of vec[i]) t += W[j]; return x * 0.35 + (t / vec[i].size) * 0.65; });
  for (let i = 0; i < pieza.nv; i++) { const m = pieza.m[i * 4]; if (m === 1 || m === 2) pieza.c[i * 4 + 3] = 1 - (1 - W[g[i]]) * 0.8; }
}

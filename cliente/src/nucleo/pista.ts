import type { DefCircuito, Obstaculo, PuntoRuta } from './tipos.ts';

export const PASO = 2; // metros entre muestras

export interface Ruta {
  id: string; n: number; largo: number; cerrada: boolean; abierta: boolean;
  x: Float32Array; y: Float32Array; z: Float32Array; tx: Float32Array; tz: Float32Array;
  ancho: Float32Array; /** cuánto sube el piso por metro hacia la derecha: 0 salvo en losas torcidas */ incl: Float32Array; /** agujeros que se esquivan, en metros de la ruta y de costado */ pozos: Pozo[]; curva: Float32Array; // curvatura con signo (1/m), + = dobla a la derecha
  vacio: Uint8Array;
  /** calle partida que se salta, con derrumbe o chapas abajo: sólo aspecto */
  labio: Uint8Array;
  /** punto más bajo de la ruta: el Bajo corre siete metros por debajo de la calle y su túnel más todavía */
  fondo: number;
  /** tramo equivalente sobre la principal */
  desde: number; hasta: number;
  /** ramal: ruta madre y entre qué `s` de ella corre */
  madre?: Ruta; ma: number; mb: number;
  /** ruta alterna: metros sobre la principal, desde `desde`, que equivalen a cada muestra */
  sp?: Float32Array;
  /** atajo: metro en que ya se despegó del todo a la ida, y las dos trompas de la isla que lo separa de la calle (centro, y hacia dónde mira la que viene de frente) */
  boca?: number; trompas?: { x: number; z: number; tx: number; tz: number; ancho: number }[];
  /** muestras que dibuja el módulo de efectos y no el mundo */
  propio: Uint8Array;
}
/** `resto`: la misma forma, como la mira la IA para rodearla */
export interface Pozo { s0: number; s1: number; izq: number; der: number; resto: Obstaculo }
/** lo que hace falta saber de un auto para medirle distancias */
export interface EnRuta { ruta: string; s: number; sPrincipal: number }
/** distancia de algo a lo que este auto no puede llegar por donde va */
export const LEJOS = 1e6;
export interface Muestra { x: number; y: number; z: number; tx: number; tz: number; ancho: number; curva: number; pendiente: number; vacio: boolean; incl: number; /** cómo cambia la inclinación por metro */ tuerce: number }
export interface Proyeccion { ruta: Ruta; s: number; sPrincipal: number; lateral: number; /** >0 = fuera del corredor */ exceso: number; m: Muestra }

function trazar(pts: PuntoRuta[], cerrada: boolean): Omit<Ruta, 'id' | 'abierta' | 'desde' | 'hasta' | 'ma' | 'mb'> {
  const P: number[][] = []; let a = 16;
  for (const p of pts) { a = p[2] ?? a; P.push([p[0], p[1], a, p[3] ?? 0, p[4] ?? 0]); }
  const N = P.length, q = (i: number) => (cerrada ? P[((i % N) + N) % N] : P[Math.max(0, Math.min(N - 1, i))]);
  const fino: number[][] = [];
  for (let i = 0; i < (cerrada ? N : N - 1); i++) { // Catmull-Rom centrípeto: sin rulos en puntos desparejos
    const p0 = q(i - 1), p1 = q(i), p2 = q(i + 1), p3 = q(i + 2);
    const d = (u: number[], v: number[]) => Math.max(1e-3, Math.sqrt(Math.hypot(u[0] - v[0], u[1] - v[1])));
    const d1 = d(p0, p1), d2 = d(p1, p2), d3 = d(p2, p3), pasos = Math.max(4, Math.ceil(d2 * d2));
    for (let k = 0; k < pasos; k++) {
      const t = k / pasos, r: number[] = [];
      for (let c = 0; c < 2; c++) {
        let m1 = (p1[c] - p0[c]) / d1 - (p2[c] - p0[c]) / (d1 + d2) + (p2[c] - p1[c]) / d2;
        let m2 = (p2[c] - p1[c]) / d2 - (p3[c] - p1[c]) / (d2 + d3) + (p3[c] - p2[c]) / d3;
        m1 *= d2; m2 *= d2; const t2 = t * t, t3 = t2 * t;
        r.push((2 * t3 - 3 * t2 + 1) * p1[c] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[c] + (t3 - t2) * m2);
      }
      r.push(p1[2] + (p2[2] - p1[2]) * t, p1[3] + (p2[3] - p1[3]) * t, p1[4] + (p2[4] - p1[4]) * t); fino.push(r);
    }
  }
  fino.push(cerrada ? fino[0].slice() : P[N - 1].slice());
  const ac = [0]; for (let i = 1; i < fino.length; i++) ac.push(ac[i - 1] + Math.hypot(fino[i][0] - fino[i - 1][0], fino[i][1] - fino[i - 1][1]));
  const largo = ac[ac.length - 1], n = cerrada ? Math.round(largo / PASO) : Math.round(largo / PASO) + 1, paso = largo / (cerrada ? n : n - 1);
  const F = () => new Float32Array(n), x = F(), y = F(), z = F(), tx = F(), tz = F(), ancho = F(), incl = F(), curva = F();
  for (let i = 0, j = 0; i < n; i++) {
    const s = Math.min(largo, i * paso); while (j < ac.length - 2 && ac[j + 1] < s) j++;
    const t = (s - ac[j]) / Math.max(1e-6, ac[j + 1] - ac[j]), A = fino[j], B = fino[j + 1];
    x[i] = A[0] + (B[0] - A[0]) * t; z[i] = A[1] + (B[1] - A[1]) * t; ancho[i] = A[2] + (B[2] - A[2]) * t; y[i] = A[3] + (B[3] - A[3]) * t; incl[i] = A[4] + (B[4] - A[4]) * t;
  }
  const v = (i: number) => (cerrada ? (i + n) % n : Math.max(0, Math.min(n - 1, i)));
  for (let i = 0; i < n; i++) { const dx = x[v(i + 1)] - x[v(i - 1)], dz = z[v(i + 1)] - z[v(i - 1)], l = Math.hypot(dx, dz) || 1; tx[i] = dx / l; tz[i] = dz / l; }
  // derecha = (-tz, tx): mirando al sur (0,1), la derecha es el oeste (-1,0)
  for (let i = 0; i < n; i++) { const a = v(i - 3), b = v(i + 3); curva[i] = (tx[a] * tz[b] - tz[a] * tx[b]) / (6 * paso); }
  return { n, largo, cerrada, fondo: Math.min(0, ...y), x, y, z, tx, tz, ancho, incl, pozos: [], curva, vacio: new Uint8Array(n), labio: new Uint8Array(n), propio: new Uint8Array(n) };
}

const CELDA = 24;
export class Pista {
  principal: Ruta; rutas: Ruta[] = []; private porId = new Map<string, Ruta>();
  /** cortes activos sobre la principal: nadie puede cruzar `desde` hacia adelante */
  cortes: { desde: number; hasta: number; /** todo lo que deja de ser calle: desde donde sale la ruta nueva hasta donde vuelve */ ini: number; fin: number }[] = [];
  /** restos sólidos en la calzada ahora mismo: la física los choca y la IA los esquiva */
  obstaculos: Obstaculo[] = [];
  sLargada: number;
  private pI: number[] = []; private pD: number[] = [];
  private grilla = new Map<number, number[]>();
  def: DefCircuito;
  constructor(def: DefCircuito) {
    this.def = def;
    this.principal = { id: 'principal', abierta: true, desde: 0, hasta: 0, ma: 0, mb: 0, ...trazar(def.principal, def.cerrado) };
    this.principal.hasta = this.principal.largo; this.rutas.push(this.principal);
    this.indexar(0);
    for (const a of def.alternas) {
      const r: Ruta = { id: a.id, abierta: a.abierta, desde: 0, hasta: 0, ma: 0, mb: 0, ...trazar(a.puntos, false) };
      const p0 = a.puntos[0], p1 = a.puntos[a.puntos.length - 1];
      const M = a.sobre ? this.rutas.find((q) => q.id === a.sobre) : undefined;
      if (M) { r.madre = M; r.ma = this.cercana(M, p0[0], p0[1]) * this.paso(M); r.mb = this.cercana(M, p1[0], p1[1]) * this.paso(M); const k = (M.hasta - M.desde) / M.largo; r.desde = M.desde + r.ma * k; r.hasta = M.desde + r.mb * k; }
      else { r.desde = this.sDe(p0[0], p0[1]); r.hasta = this.sDe(p1[0], p1[1]); if (def.cerrado && r.hasta < r.desde) r.hasta += this.principal.largo; }
      for (const [lista, marca] of [[a.vacios, r.vacio], [a.labio, r.labio]] as const) for (const [u, w] of lista ?? []) { const i = this.cercana(r, u[0], u[1]), j = this.cercana(r, w[0], w[1]); for (let k = Math.min(i, j); k <= Math.max(i, j); k++) marca[k] = 1; }
      for (const q of a.pozos ?? []) { const p = this.paso(r), i = this.cercana(r, ...q.de), j = this.cercana(r, ...q.a), c = (i + j) >> 1, o = (q.izq + q.der) / 2; r.pozos.push({ s0: i * p, s1: j * p, izq: q.izq, der: q.der, resto: { x: r.x[c] - r.tz[c] * o, z: r.z[c] + r.tx[c] * o, rumbo: Math.atan2(r.tx[c], r.tz[c]), largo: (j - i) * p, ancho: q.der - q.izq, alto: 1, desde: 0 } }); }
      for (const [u, w] of a.propios ?? []) { const i = this.cercana(r, u[0], u[1]), j = this.cercana(r, w[0], w[1]); r.propio.fill(1, Math.min(i, j), Math.max(i, j) + 1); }
      if (a.abierta && !M) this.redondear(r); r.sp = this.equivalencia(r); this.rutas.push(r); this.indexar(this.rutas.length - 1);
    }
    for (const r of this.rutas) this.porId.set(r.id, r);
    this.sLargada = this.sDe(def.largada[0], def.largada[1]);
  }
  /** Un atajo se despega de la calle de a poco y dejaba una cuña filosa en el medio. Se ensancha contra la calle hasta que la isla tiene `TROMPA` metros, y ahí arranca redondeada: se ve de lejos y se pasa por cualquiera de los dos lados. */
  private redondear(r: Ruta) {
    const TROMPA = 4.2, P = this.principal, R = TROMPA, paso = this.paso(r), aire: number[] = [], lado: number[] = []; for (let i = 0; i < r.n; i++) { let m = Infinity, l = 0; for (let j = 0; j < P.n; j++) { const dx = P.x[j] - r.x[i], dz = P.z[j] - r.z[i]; if (Math.abs(dx) > 40 || Math.abs(dz) > 40) continue; const d = Math.hypot(dx, dz) - (P.ancho[j] + r.ancho[i]) / 2; if (d < m) { m = d; l = dx * -r.tz[i] + dz * r.tx[i] > 0 ? 1 : -1; } } aire.push(m); lado.push(l); }
    const suma = new Float32Array(r.n); r.trompas = [];
    for (const d of [1, -1]) { let i = d > 0 ? 0 : r.n - 1; const va = () => i >= 0 && i < r.n; while (va() && aire[i] <= 0) i += d; while (va() && aire[i] < TROMPA) { suma[i] = aire[i]; i += d; } if (!va()) return; const i0 = i, l = lado[i0], o = l * (r.ancho[i0] / 2 + aire[i0] / 2); r.trompas.push({ x: r.x[i0] - r.tz[i0] * o, z: r.z[i0] + r.tx[i0] * o, tx: r.tx[i0] * d, tz: r.tz[i0] * d, ancho: aire[i0] }); for (let q = 0; q < R && va(); q += paso, i += d) suma[i] = Math.max(0, aire[i] - Math.sqrt(R * R - (R - q) ** 2)); if (d > 0) r.boca = i * paso; }
    for (let i = 0; i < r.n; i++) if (suma[i] > 0) { const o = (lado[i] * suma[i]) / 2; r.x[i] += -r.tz[i] * o; r.z[i] += r.tx[i] * o; r.ancho[i] += suma[i]; }
  }
  get largo() { return this.principal.largo; }
  ruta(id: string) { return this.porId.get(id) ?? this.principal; }
  private clave(x: number, z: number) { return (Math.floor(x / CELDA) + 5000) * 10000 + Math.floor(z / CELDA) + 5000; }
  private indexar(k: number) { const r = this.rutas[k]; for (let i = 0; i < r.n; i++) { const c = this.clave(r.x[i], r.z[i]); let l = this.grilla.get(c); if (!l) this.grilla.set(c, (l = [])); l.push(k * 100000 + i); } }
  /** Índice del punto más cercano. Se llama cientos de miles de veces al armar un mapa: de un punto al que sigue hay como mucho `salto` metros, así que si está a D y ya hay uno a m, los (D - m) / salto siguientes no pueden ganar y se saltean. Da lo mismo que mirar todos. */
  private cercana(r: Ruta, x: number, z: number) {
    let h = this.saltos.get(r); if (h === undefined) { h = 0; for (let i = 1; i < r.n; i++) h = Math.max(h, Math.hypot(r.x[i] - r.x[i - 1], r.z[i] - r.z[i - 1])); this.saltos.set(r, (h = Math.max(1e-3, h * 1.001))); }
    let b = 0, m = Infinity, e = Infinity; for (let i = 0; i < r.n; ) { const d = (r.x[i] - x) ** 2 + (r.z[i] - z) ** 2; if (d < m) { m = d; e = Math.sqrt(d); b = i; i++; } else i += Math.max(1, Math.floor((Math.sqrt(d) - e) / h - 0.01)); } return b;
  }
  private saltos = new Map<Ruta, number>();
  /** s sobre la principal del punto más cercano */
  sDe(x: number, z: number, r = this.principal) { return this.cercana(r, x, z) * this.paso(r); }
  private paso(r: Ruta) { return r.largo / (r.cerrada ? r.n : r.n - 1); }
  envolver(s: number) { const L = this.largo; return this.def.cerrado ? ((s % L) + L) % L : Math.max(0, Math.min(L, s)); }
  /** distancia con signo a→b por el camino más corto */
  delta(a: number, b: number) { let d = b - a; if (this.def.cerrado) { const L = this.largo; d = ((d % L) + L * 1.5) % L - L / 2; } return d; }
  muestra(s: number, id: string | Ruta = this.principal): Muestra {
    const r = typeof id === 'string' ? this.ruta(id) : id, p = this.paso(r);
    let u = s / p; if (r.cerrada) u = ((u % r.n) + r.n) % r.n; else u = Math.max(0, Math.min(r.n - 1.0001, u));
    const i = Math.floor(u), j = r.cerrada ? (i + 1) % r.n : Math.min(r.n - 1, i + 1), t = u - i, k = (a: Float32Array) => a[i] + (a[j] - a[i]) * t;
    const tx = k(r.tx), tz = k(r.tz), l = Math.hypot(tx, tz) || 1;
    return { x: k(r.x), y: k(r.y), z: k(r.z), tx: tx / l, tz: tz / l, ancho: k(r.ancho), curva: k(r.curva), pendiente: (r.y[j] - r.y[i]) / p, vacio: r.vacio[i] === 1, incl: k(r.incl), tuerce: (r.incl[j] - r.incl[i]) / p };
  }
  /** el agujero que hay en ese lugar de la ruta. `m` lo agranda a lo largo (para mirar adelante) y `c` a los costados */
  pozo(r: Ruta, s: number, lateral: number, m = 0, c = 0): Pozo | null { for (const q of r.pozos) if (s > q.s0 - m && s < q.s1 + m && lateral > q.izq - c && lateral < q.der + c) return q; return null; }
  sPrincipalDe(r: Ruta, s: number) { return r === this.principal ? s : this.envolver(r.desde + this.enTabla(r, s)); }
  private enTabla(r: Ruta, s: number) { const u = Math.max(0, Math.min(r.n - 1.0001, s / this.paso(r))), i = Math.floor(u), t = r.sp!; return t[i] + (t[i + 1] - t[i]) * (u - i); }
  /** Donde la alterna todavía va encima de la calle de la que sale (o ya volvió), el avance es el mismo en las dos: si no, al pasar de una a otra saltaba hasta 57 m y con él los puestos. En el medio se reparte parejo. */
  private equivalencia(r: Ruta) {
    const M = r.madre ?? this.principal, p = this.paso(M), t = new Float32Array(r.n), sobre = (i: number) => {
      const j = this.cercana(M, r.x[i], r.z[i]), av = (r.x[i] - M.x[j]) * M.tx[j] + (r.z[i] - M.z[j]) * M.tz[j], s = j * p + av; if (Math.abs(r.y[i] - M.y[j]) > 3 || r.tx[i] * M.tx[j] + r.tz[i] * M.tz[j] < 0.7 || (r.x[i] - M.x[j]) ** 2 + (r.z[i] - M.z[j]) ** 2 > (M.ancho[j] / 2) ** 2 + 1) return NaN;
      return r.madre ? this.delta(r.desde, M.desde + this.enTabla(M, Math.max(0, Math.min(M.largo, s)))) : this.delta(r.desde, s); };
    const fin = r.hasta - r.desde; let a = 0, b = r.n - 1; t[b] = fin;
    for (let i = 1; i < r.n; i++) { const s = sobre(i); if (!(s >= t[i - 1]) || s > fin) break; t[(a = i)] = s; } for (let i = r.n - 2; i > a; i--) { const s = sobre(i); if (!(s <= t[i + 1]) || s < t[a]) break; t[(b = i)] = s; }
    for (let i = a + 1; i < b; i++) t[i] = t[a] + ((t[b] - t[a]) * (i - a)) / (b - a); return t;
  }
  /** punto en mundo a partir de s y desvío lateral (+ = derecha) */
  punto(s: number, lateral = 0, id: string | Ruta = this.principal) { const m = this.muestra(s, id); return { x: m.x - m.tz * lateral, y: m.y, z: m.z + m.tx * lateral, rumbo: Math.atan2(m.tx, m.tz), m }; }
  /** Mejor corredor abierto para (x,z). El corredor transitable es la UNIÓN de rutas abiertas. */
  proyectar(x: number, z: number, y = 0, preferida?: string): Proyeccion {
    // un atajo que sale y vuelve adentro de la calle vieja: el que quedó ahí tiene que poder volver a ella para salir
    const adentro = (r?: Ruta) => !!r && r !== this.principal && r.abierta && !r.madre && this.enCorte(r.desde) && !this.cortes.some((c) => this.desvio(c) === r);
    if (this.cortes.length && preferida && preferida !== 'principal' && adentro(this.rutas.find((q) => q.id === preferida))) return this.proyecta(x, z, y, preferida, false);
    // después de una SÚPER la calle vieja no existe más. Sólo cuenta para el que quedó adentro, lejos de la nueva, y tiene que poder salir
    const p = this.proyecta(x, z, y, preferida, this.cortes.length > 0); if (!this.cortes.length || preferida !== 'principal') return p; if (adentro(p.ruta)) return this.proyecta(x, z, y, preferida, false);
    // la nueva pasa por abajo (subte): el que quedó en la calle no cae ahí, ni aunque salga despedido
    if (p.ruta !== this.principal && Math.abs(p.m.y - y) > 3.5) return this.proyecta(x, z, y, preferida, false, true);
    if (p.exceso > 3) return this.proyecta(x, z, y, preferida, false);
    // las dos calles se cruzan (Retiro, Casa Rosada), pero en otra parte de la vuelta: el que quedó en la vieja sigue por la suya. Sin esto el avance saltaba 115 m
    if (p.ruta !== this.principal) { const q = this.proyecta(x, z, y, preferida, false, true); if (q.exceso <= 3 && this.enCorte(q.s) && Math.abs(this.delta(p.sPrincipal, q.sPrincipal)) > 28) return q; }
    return p;
  }
  private proyecta(x: number, z: number, y: number, preferida: string | undefined, sinCorte: boolean, soloPrincipal = false): Proyeccion {
    const pp = this.paso(this.principal);
    const mejorI = this.pI, mejorD = this.pD; for (let k = 0; k < this.rutas.length; k++) { mejorI[k] = -1; mejorD[k] = Infinity; }
    const mirar = (r: Ruta, k: number, i: number) => { if (k === 0 && sinCorte && this.enCorte(i * pp)) return; const dy = r.y[i] - y, d = (r.x[i] - x) ** 2 + (r.z[i] - z) ** 2 + (Math.abs(dy) > 5 ? dy * dy * 9 : 0); if (d < mejorD[k]) { mejorD[k] = d; mejorI[k] = i; } };
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const c of this.grilla.get(this.clave(x + a * CELDA, z + b * CELDA)) ?? []) { const k = Math.floor(c / 100000), r = this.rutas[k]; if (r.abierta && (!soloPrincipal || k === 0)) mirar(r, k, c % 100000); }
    if (mejorI.every((i) => i < 0)) for (let i = 0; i < this.principal.n; i += 2) mirar(this.principal, 0, i);
    let res: Proyeccion | null = null, mejor = Infinity;
    for (let k = 0; k < this.rutas.length; k++) {
      if (mejorI[k] < 0) continue; const r = this.rutas[k], i = mejorI[k], p = this.paso(r);
      const av0 = (x - r.x[i]) * r.tx[i] + (z - r.z[i]) * r.tz[i], punta = k === 0 && sinCorte && Math.abs(av0) > p, av = punta ? Math.sign(av0) * p : av0; /* la calle vieja termina donde empieza el corte: no se estira para adentro */ const s = r.cerrada ? (i * p + av + r.largo) % r.largo : Math.max(0, Math.min(r.largo, i * p + av)), m = this.muestra(s, r);
      const lateral = (x - m.x) * -m.tz + (z - m.z) * m.tx; let exceso = Math.abs(lateral) - m.ancho / 2; if (punta) exceso = Math.max(exceso, Math.abs(av0) - p);
      if (!r.cerrada) { const fuera = Math.abs((x - m.x) * m.tx + (z - m.z) * m.tz); if (fuera > 1) exceso = Math.max(exceso, fuera); }
      const puntaje = Math.max(0, exceso) * 10 + Math.abs(lateral) / m.ancho + (Math.abs(m.y - y) > 3.5 ? 40 : 0) - (r.id === preferida ? 0.6 : 0);
      if (puntaje < mejor) { mejor = puntaje; res = { ruta: r, s, sPrincipal: this.sPrincipalDe(r, s), lateral, exceso, m }; }
    }
    return res!;
  }
  /** Aplica el cambio de recorrido de una superdetonación (o abre un atajo). */
  aplicarCambio(abre?: string, corta?: [[number, number], [number, number]]) { if (abre) for (const r of this.rutas) if (r.id === abre || r.madre?.id === abre) r.abierta = true; if (corta) { const desde = this.sDe(...corta[0]), hasta = this.sDe(...corta[1]), r = abre ? this.ruta(abre) : null; this.cortes.push({ desde, hasta, ini: r ? r.desde : desde, fin: r ? this.envolver(r.hasta) : hasta }); } }
  /** ¿cae adentro de un tramo cortado de la principal? */
  enCorte(s: number) { for (const c of this.cortes) { const L = this.largo, d = (((s - c.ini) % L) + L) % L; if (d > 1 && d < (((c.fin - c.ini) % L) + L) % L - 1) return true; } return false; }
  /** ruta abierta que hay que tomar para esquivar un corte */
  desvio(c: { desde: number; hasta: number }) { return this.rutas.find((r) => r !== this.principal && !r.madre && r.abierta && this.delta(r.desde, c.desde) >= 0 && this.delta(c.hasta, this.envolver(r.hasta)) >= 0) ?? null; }
  /** s sobre la principal de algo ubicado en cualquier ruta */
  sDeRuta(ruta: string | undefined, s: number) { return ruta && ruta !== 'principal' ? this.sPrincipalDe(this.ruta(ruta), s) : s; }
  /** Metros de camino que le faltan a un auto para llegar a (ruta, s); negativo si ya lo pasó y `LEJOS` si por donde va no lo cruza.
   *  `seguro`: en una bifurcación que todavía no tomó, no cuenta lo que está en un solo ramal. */
  falta(e: EnRuta, ruta: string | undefined, s: number, seguro = false): number {
    const P = this.principal, A = this.ruta(e.ruta), B = ruta ? this.ruta(ruta) : P, atras = (sp: number) => { const d = this.delta(e.sPrincipal, sp); return d < 0 ? d : LEJOS; };
    if (A === B && A !== P) return s - e.s;
    if (A === P && B === P) { const D = this.delta(e.sPrincipal, s); if (D > 0) for (const c of this.cortes) { const d = this.delta(e.sPrincipal, c.desde); if (d < -2 || d > D) continue; const v = this.desvio(c); if (this.delta(s, c.hasta) > 0) return LEJOS; if (v) return this.delta(e.sPrincipal, v.desde) + v.largo + this.delta(this.envolver(v.hasta), s); } return D; }
    if (B === P) { const T = A.madre ?? A, r = A.madre ? A.largo - e.s + T.largo - A.mb : T.largo - e.s, D = this.delta(this.envolver(T.hasta), s); return D >= 0 ? r + D : atras(s); }
    if (A === P) { const T = B.madre ?? B; if (!T.abierta || (seguro && B.madre) || !this.cortes.some((c) => this.desvio(c) === T)) return LEJOS; const d = this.delta(e.sPrincipal, T.desde); if (d < -8) return atras(this.sPrincipalDe(B, s)); if (seguro && this.rutas.some((h) => h.madre === T && s > h.ma && s < h.mb)) return LEJOS; return d + (B.madre ? B.ma : 0) + s; }
    if (A.madre === B) return s >= A.mb ? A.largo - e.s + s - A.mb : s <= A.ma ? s - A.ma - e.s : LEJOS;
    if (B.madre === A) return e.s <= B.ma ? (seguro ? LEJOS : B.ma - e.s + s) : e.s >= B.mb ? B.mb - e.s - (B.largo - s) : LEJOS;
    return LEJOS;
  }
  private carriles = new Map<string, Pista>();
  /** la misma pista vista desde una de sus rutas: `s`, puntos y distancias corren sobre ella. Para lo que se arma en un tramo alterno. */
  carril(id?: string): Pista {
    if (!id || id === 'principal') return this; let c = this.carriles.get(id); if (c) return c; const r = this.ruta(id), yo = this;
    c = Object.create(this, { principal: { value: r } }) as Pista; Object.defineProperties(c, { largo: { value: r.largo } });
    c.envolver = (s) => Math.max(0, Math.min(r.largo, s)); c.delta = (a, b) => b - a; c.sDe = (x, z) => yo.cercana(r, x, z) * yo.paso(r); c.muestra = (s, q = r) => yo.muestra(s, q); c.punto = (s, l = 0, q = r) => yo.punto(s, l, q); this.carriles.set(id, c); return c;
  }
  /** ¿avanzar de sA a sB sobre la principal choca un corte? */
  chocaCorte(sA: number, sB: number) { return this.cortes.some((c) => this.delta(sA, c.desde) >= 0 && this.delta(c.desde, sB) > 0 && Math.abs(this.delta(sA, sB)) < 60); }
  reiniciar() { this.cortes.length = 0; for (const a of this.def.alternas) this.ruta(a.id).abierta = a.abierta; }
}

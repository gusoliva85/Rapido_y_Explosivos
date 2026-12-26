// Ladrillos de síntesis. JavaScript puro: corre en un Worker, y en Node para analizar los sonidos sin escucharlos.
export const FS = 44100;
export type Azar = () => number;
export const azar = (s: number): Azar => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const vacio = (seg: number) => new Float32Array(Math.round(seg * FS));
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export const TAU = Math.PI * 2;

export function ruido(seg: number, r: Azar) { const x = vacio(seg); for (let i = 0; i < x.length; i++) x[i] = r() * 2 - 1; return x; }
/** Ruido marrón: grave, para retumbos. */
export function marron(seg: number, r: Azar) { const x = vacio(seg); let b = 0; for (let i = 0; i < x.length; i++) { b = b * 0.997 + (r() * 2 - 1) * 0.06; x[i] = b; } return x; }
/** Aplica una curva f(t en segundos). */
export function curva(x: Float32Array, f: (t: number) => number) { for (let i = 0; i < x.length; i++) x[i] *= f(i / FS); return x; }
/** Ataque lineal de `a` s y caída exponencial con constante `d`. */
export const golpe = (a: number, d: number) => (t: number) => (t < a ? t / a : Math.exp(-(t - a) / d));
export function sumar(d: Float32Array, x: Float32Array, g = 1, desde = 0) { const o = Math.round(desde * FS), n = Math.min(x.length, d.length - o); for (let i = Math.max(0, -o); i < n; i++) d[o + i] += x[i] * g; return d; }
export function saturar(x: Float32Array, k: number) { const c = 1 / Math.tanh(k); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) * c; return x; }
export function pico(x: Float32Array) { let m = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > m) m = a; } return m; }
export function rms(x: Float32Array) { let m = 0; for (let i = 0; i < x.length; i++) m += x[i] * x[i]; return Math.sqrt(m / Math.max(1, x.length)); }
export function escalar(x: Float32Array, g: number) { for (let i = 0; i < x.length; i++) x[i] *= g; return x; }

/** Filtro de estado variable (estable con el corte en movimiento). `fc` puede ser función del tiempo. */
export function filtrar(x: Float32Array, tipo: 'lp' | 'hp' | 'bp', fc: number | ((t: number) => number), q = 0.707, vueltas = 1) {
  let a = 0, b = 0; const f = typeof fc === 'function' ? fc : null, k = 1 / q; let g = 0, a1 = 0, a2 = 0, a3 = 0;
  const poner = (h: number) => { g = Math.tan((Math.PI * Math.min(FS * 0.47, Math.max(8, h))) / FS); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }; if (!f) poner(fc as number);
  for (let v = 0; v < vueltas; v++) for (let i = 0; i < x.length; i++) { // vueltas>1: régimen permanente para bucles
    if (f && (i & 15) === 0) poner(f(i / FS));
    const e = x[i], v3 = e - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b;
    if (v === vueltas - 1) x[i] = tipo === 'lp' ? v2 : tipo === 'bp' ? v1 * k : e - k * v1 - v2;
  }
  return x;
}
/** Seno con frecuencia variable. */
export function tono(seg: number, f: number | ((t: number) => number), onda: (fase: number) => number = (p) => Math.sin(TAU * p)) { const x = vacio(seg); let p = 0; for (let i = 0; i < x.length; i++) { x[i] = onda(p - Math.floor(p)); p += (typeof f === 'function' ? f(i / FS) : f) / FS; } return x; }
/** Diente de sierra sin alias (polyBLEP). */
export function sierra(seg: number, f: number | ((t: number) => number), fase = 0) {
  const x = vacio(seg); let p = fase; for (let i = 0; i < x.length; i++) { const d = (typeof f === 'function' ? f(i / FS) : f) / FS; let v = 2 * p - 1; if (p < d) { const u = p / d; v -= u + u - u * u - 1; } else if (p > 1 - d) { const u = (p - 1) / d; v -= u * u + u + u + 1; } x[i] = v; p += d; if (p >= 1) p -= 1; } return x;
}
/** Golpe resonante: suma de parciales que se apagan. [frecuencia, amplitud, segundos hasta -60 dB] */
export function modos(seg: number, lista: readonly (readonly [number, number, number])[], r: Azar) {
  const x = vacio(seg); for (const [f, a, t60] of lista) { if (f > FS * 0.45) continue; const w = (TAU * f) / FS, d = 10 ** (-3 / (t60 * FS)), c = 2 * d * Math.cos(w), d2 = d * d, fi = r() * TAU; let y1 = a * Math.sin(fi - w) / d, y2 = a * Math.sin(fi - 2 * w) / d2; for (let i = 0; i < x.length; i++) { const y = c * y1 - d2 * y2; x[i] += y; y2 = y1; y1 = y; } } return x;
}
/** Lluvia de fragmentos: impulsos resonantes sueltos con densidad y tamaño que dependen del tiempo. */
export function granos(seg: number, r: Azar, densidad: (t: number) => number, nota: (t: number) => [f: number, dura: number, amp: number], q = 4) {
  const x = vacio(seg); let t = 0; while (t < seg) { const d = Math.max(0.5, densidad(t)); t += -Math.log(1 - r() * 0.999) / d; if (t >= seg) break; const [f, dura, amp] = nota(t), n = Math.round(dura * 5 * FS), o = Math.round(t * FS); let a = 0, b = 0; const g = Math.tan((Math.PI * Math.min(f, FS * 0.4)) / FS), k = 1 / q, a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2;
    for (let i = 0; i < n && o + i < x.length; i++) { const e = (r() * 2 - 1) * Math.exp(-i / (dura * FS)) * Math.min(1, i / 20), v3 = e - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b; x[o + i] += v1 * amp; } } return x;
}
const LINEAS = [1423, 1777, 2137, 2543, 2903, 3331, 3701, 4177];
/** Reverberación por red de retardos: devuelve estéreo SOLO húmedo. `t60` segundos, `brillo` = corte del aire (Hz). */
export function reverb(ent: Float32Array[], seg: number, t60: number, brillo: number, previo = 0.012): [Float32Array, Float32Array] {
  const n = Math.round(seg * FS), L = new Float32Array(n), R = new Float32Array(n), pre = Math.round(previo * FS), A = ent[0], B = ent[1] ?? ent[0];
  const buf = LINEAS.map((l) => new Float32Array(l)), pos = new Int32Array(8), lp = new Float32Array(8), g = LINEAS.map((l) => 10 ** ((-3 * l) / (t60 * FS))), c = Math.exp((-TAU * brillo) / FS), y = new Float32Array(8);
  for (let i = 0; i < n; i++) {
    let s = 0; for (let k = 0; k < 8; k++) { const v = buf[k][pos[k]]; lp[k] = v * (1 - c) + lp[k] * c; y[k] = lp[k] * g[k]; s += y[k]; } s *= 0.25;
    const j = i - pre, a = j >= 0 && j < A.length ? A[j] : 0, b = j >= 0 && j < B.length ? B[j] : 0;
    for (let k = 0; k < 8; k++) { buf[k][pos[k]] = y[k] - s + (k & 1 ? b : a) * 0.5; if (++pos[k] === LINEAS[k]) pos[k] = 0; }
    L[i] = y[0] + y[2] - y[4] + y[6] + 0.3 * y[1]; R[i] = y[1] + y[3] - y[5] + y[7] + 0.3 * y[0];
  }
  return [L, R];
}
/** Une el final con el principio (n + cola → n) para que el bucle no haga clic. */
export function cerrarBucle(x: Float32Array, solape: number) { const m = Math.round(solape * FS), n = x.length - m, y = x.slice(0, n); for (let i = 0; i < m; i++) { const u = i / m; y[i] = x[i] * Math.sin((u * Math.PI) / 2) + x[n + i] * Math.cos((u * Math.PI) / 2); } return y; }
/** Quita continua, normaliza al pico pedido y cierra con fundidos para que no haya clics. */
export function terminar(ch: Float32Array[], nivel: number, sube = 0.0005, baja = 0.04) {
  for (const x of ch) filtrar(x, 'hp', 18, 0.6); const m = Math.max(1e-6, ...ch.map(pico)), a = Math.max(1, Math.round(sube * FS)), b = Math.round(baja * FS);
  for (const x of ch) { escalar(x, nivel / m); for (let i = 0; i < a && i < x.length; i++) x[i] *= i / a; for (let i = 0; i < b && i < x.length; i++) x[x.length - 1 - i] *= i / b; } return ch;
}

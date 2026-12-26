/** Generador determinista (mulberry32): misma semilla, misma destrucción en todos los clientes. */
export class Azar {
  private a: number;
  constructor(semilla: number | string) { if (typeof semilla === 'string') { let h = 2166136261; for (let i = 0; i < semilla.length; i++) h = Math.imul(h ^ semilla.charCodeAt(i), 16777619); semilla = h >>> 0; } this.a = semilla; }
  n() { let t = (this.a = (this.a + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  r(a: number, b: number) { return a + (b - a) * this.n(); }
  s() { return this.n() * 2 - 1; }
  i(n: number) { return Math.floor(this.n() * n); }
  de<T>(l: T[]) { return l[this.i(l.length)]; }
}
export const lim = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mez = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0..1 suave entre a y b */
export const tramo = (t: number, a: number, b: number) => { const k = lim((t - a) / (b - a)); return k * k * (3 - 2 * k); };
export const lin = (t: number, a: number, b: number) => lim((t - a) / (b - a));

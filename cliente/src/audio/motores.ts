// Motores: tren de explosiones por cilindro -> caño de escape -> resonancias -> saturación, en bucles por banda de vueltas.
// Son bucles y no AudioWorklet a propósito: AudioWorklet no existe en http://192.168.x.x (sin HTTPS), que es como se juega desde el celular.
import { FS, azar, escalar, filtrar, rms, saturar, sumar } from './dsp.ts';

export type PerfilMotor = 'l4' | 'gasolero' | 'l4_turbo' | 'l6' | 'v6' | 'v6_turbo' | 'v8' | 'v8_carrera' | 'v12';
interface Def {
  /** momento de encendido de cada cilindro (fracción del ciclo de 720°) y a qué caño va */ fuego: [number, 0 | 1][];
  ralenti: number; corte: number; /** retardo de cada caño (ms) */ cano: [number, number]; rebote: number;
  /** resonancias [Hz, ganancia, Q] */ formantes: [number, number, number][];
  /** ancho del pulso (fracción de ciclo), aire, mecánica, saturación */ pulso: number; aire: number; mecanica: number; grano: number; brillo: number;
  /** desparejo entre cilindros */ rengo: number; turbo: number; petardos: number;
}
const parejo = (n: number, dos = false): [number, 0 | 1][] => Array.from({ length: n }, (_, i) => [i / n, (dos ? i % 2 : 0) as 0 | 1]);
// V8 de cigüeñal cruzado: encendido parejo, pero cada caño recibe pulsos desparejos (ese es el gorgoteo)
const CRUZADO: [number, 0 | 1][] = [0, 1, 0, 0, 1, 1, 0, 1].map((b, i) => [i / 8, b as 0 | 1]);
export const PERFILES: Record<PerfilMotor, Def> = {
  l4: { fuego: parejo(4), ralenti: 900, corte: 6600, cano: [5.1, 5.1], rebote: 0.42, formantes: [[130, 1.1, 1.6], [340, 1.3, 2], [900, 0.8, 2.2], [2100, 0.35, 1.6]], pulso: 0.055, aire: 0.3, mecanica: 0.09, grano: 1.5, brillo: 5200, rengo: 0.12, turbo: 0, petardos: 0.2 },
  gasolero: { fuego: parejo(4), ralenti: 780, corte: 4800, cano: [6.3, 6.3], rebote: 0.35, formantes: [[95, 1.3, 1.6], [240, 1.2, 2], [1150, 0.9, 2.6], [2700, 0.6, 2]], pulso: 0.03, aire: 0.35, mecanica: 0.3, grano: 1.9, brillo: 5600, rengo: 0.2, turbo: 0.35, petardos: 0 },
  l4_turbo: { fuego: parejo(4), ralenti: 1050, corte: 7800, cano: [4.2, 4.2], rebote: 0.5, formantes: [[120, 1.2, 1.4], [420, 1.4, 2.2], [1150, 1, 2.4], [2600, 0.5, 1.8]], pulso: 0.05, aire: 0.4, mecanica: 0.06, grano: 2.2, brillo: 6500, rengo: 0.1, turbo: 1, petardos: 1 },
  l6: { fuego: parejo(6), ralenti: 850, corte: 7400, cano: [5.6, 5.6], rebote: 0.5, formantes: [[110, 1.2, 1.5], [300, 1.3, 2], [780, 1.1, 2.4], [1900, 0.55, 1.8]], pulso: 0.05, aire: 0.3, mecanica: 0.07, grano: 2.1, brillo: 6200, rengo: 0.1, turbo: 0, petardos: 0.7 },
  v6: { fuego: parejo(6, true), ralenti: 760, corte: 6200, cano: [5.8, 6.6], rebote: 0.42, formantes: [[90, 1.3, 1.5], [260, 1.3, 2], [700, 0.8, 2], [1700, 0.35, 1.6]], pulso: 0.06, aire: 0.28, mecanica: 0.06, grano: 1.6, brillo: 4800, rengo: 0.12, turbo: 0, petardos: 0.2 },
  v6_turbo: { fuego: parejo(6, true), ralenti: 950, corte: 7600, cano: [4.4, 4.9], rebote: 0.5, formantes: [[105, 1.2, 1.5], [360, 1.4, 2.2], [980, 1.1, 2.6], [2300, 0.5, 1.8]], pulso: 0.05, aire: 0.35, mecanica: 0.05, grano: 2, brillo: 6500, rengo: 0.08, turbo: 0.8, petardos: 0.8 },
  v8: { fuego: CRUZADO, ralenti: 720, corte: 6000, cano: [6.2, 7.4], rebote: 0.5, formantes: [[80, 1.6, 1.5], [190, 1.4, 1.8], [520, 1, 2], [1500, 0.45, 1.6]], pulso: 0.05, aire: 0.3, mecanica: 0.05, grano: 2, brillo: 5000, rengo: 0.18, turbo: 0, petardos: 0.7 },
  v8_carrera: { fuego: CRUZADO, ralenti: 1050, corte: 7800, cano: [4.8, 5.7], rebote: 0.55, formantes: [[95, 1.4, 1.5], [250, 1.5, 1.8], [680, 1.2, 2.2], [1900, 0.6, 1.8]], pulso: 0.042, aire: 0.32, mecanica: 0.05, grano: 2.6, brillo: 6800, rengo: 0.14, turbo: 0, petardos: 1 },
  v12: { fuego: parejo(12, true), ralenti: 1000, corte: 8800, cano: [3.6, 4.1], rebote: 0.55, formantes: [[120, 1.1, 1.4], [420, 1.3, 1.8], [1100, 1.3, 2.2], [2900, 0.8, 2]], pulso: 0.03, aire: 0.25, mecanica: 0.05, grano: 2.3, brillo: 8500, rengo: 0.07, turbo: 0, petardos: 0.7 },
};
const POR_AUTO: Record<string, PerfilMotor> = { gurrumin: 'l4', don_carlos: 'l4', remis: 'l4', tachero: 'gasolero', nordelta: 'v6', turbina: 'l4_turbo', baqueana: 'v8', patrullero: 'v8', naranju: 'l4_turbo', cupe_tc: 'l6', flecha: 'v6_turbo', pampero: 'v8_carrera', yaguarete: 'v12' };
export const motorDe = (auto: { id: string; rango?: string }): PerfilMotor => POR_AUTO[auto.id] ?? ({ bueno: 'l4', muy_bueno: 'v6', excelente: 'v8', super: 'v8_carrera' } as Record<string, PerfilMotor>)[auto.rango ?? ''] ?? 'l4';

export const BANDAS = 5;
export const rpmDeBanda = (p: PerfilMotor, k: number) => { const d = PERFILES[p]; return d.ralenti * (d.corte / d.ralenti) ** (k / (BANDAS - 1)); };

/** Un bucle: `rpm` constante, cantidad entera de ciclos (sin costura). */
export function bucleMotor(p: PerfilMotor, rpm: number, conCarga: boolean) {
  const d = PERFILES[p], fc = rpm / 120, N = Math.max(5, Math.round(fc * 0.85)), n = Math.round((N / fc) * FS), r = azar(Math.round(rpm) * 7 + (conCarga ? 1 : 0) + p.length * 977);
  const cano = [new Float32Array(n), new Float32Array(n)], C = d.fuego.length, w = d.pulso * (conCarga ? 1 : 1.35) * n / N;
  const desparejo = d.fuego.map(() => 1 + (r() * 2 - 1) * d.rengo * 2.2), alcance = Math.min(n, Math.round(w * 6));
  for (let c = 0; c < N; c++) for (let k = 0; k < C; k++) { // cada explosión: frente brusco, caída y turbulencia
    const amp = desparejo[k] * (1 + (r() * 2 - 1) * (conCarga ? 0.05 : 0.13)), o = ((c + d.fuego[k][0] + (r() - 0.5) * 0.0015) / N) * n, b = cano[d.fuego[k][1]], i0 = Math.ceil(o), aire = d.aire * (conCarga ? 1 : 0.7);
    for (let i = 0; i < alcance; i++) { const x = (i + i0 - o) / w, e = (1 - Math.exp(-x * (conCarga ? 12 : 5))) * Math.exp(-x * 1.7); b[(((i0 + i) % n) + n) % n] += amp * e * (1 + (r() * 2 - 1) * aire); }
  }
  const suma = new Float32Array(n);
  for (let q = 0; q < 2; q++) { // caño: retardo realimentado invertido con pérdida de agudos
    const x = cano[q]; let med = 0; for (let i = 0; i < n; i++) med += x[i] / n; for (let i = 0; i < n; i++) x[i] -= med;
    const L = Math.max(2, Math.round((d.cano[q] / 1000) * FS)), y = new Float32Array(L); let lp = 0, j = 0; const a = Math.exp((-2 * Math.PI * 2600) / FS);
    for (let v = 0; v < 2; v++) for (let i = 0; i < n; i++) { const vuelta = y[j]; lp = vuelta * (1 - a) + lp * a; const s = x[i] - lp * d.rebote; y[j] = s; if (++j === L) j = 0; if (v) suma[i] += s * (q ? 0.72 : 1); }
  }
  const sal = new Float32Array(n), seco = filtrar(suma.slice(), 'lp', conCarga ? 900 : 420, 0.7, 2); sumar(sal, seco, 0.55);
  for (const [f, g, q] of d.formantes) sumar(sal, filtrar(suma.slice(), 'bp', f, q, 2), g * (conCarga ? 1 : f > 600 ? 0.4 : 0.85));
  const filo = filtrar(suma.slice(), 'hp', 1000, 0.7, 2); sumar(sal, filo, ((conCarga ? 0.45 : 0.15) * rms(sal)) / Math.max(1e-6, rms(filo))); // frente de cada explosión
  escalar(sal, 0.42 / rms(sal)); saturar(sal, conCarga ? d.grano * 1.35 : d.grano * 0.5);
  if (conCarga) { const ad = filtrar(suma.slice(), 'bp', 620, 1.1, 2); escalar(ad, 0.12 / rms(ad)); sumar(sal, ad); } // admisión
  const mec = new Float32Array(n); for (let i = 0; i < n; i++) { const f = ((i / n) * N * C) % 1; mec[i] = (r() * 2 - 1) * (0.25 + Math.exp(-f * 9)); } // botadores y correa
  filtrar(mec, 'bp', 3400, 0.9, 2); escalar(mec, (d.mecanica * (0.5 + (0.5 * rpm) / d.corte)) / Math.max(1e-6, rms(mec)) * 0.5); sumar(sal, mec);
  { // brillo parejo entre bandas: lo que pasa de 1,2 kHz queda a una distancia fija del total (si no, arriba suena a flauta)
    const u = rpm / d.corte, alto = filtrar(sal.slice(), 'hp', 1200, 0.7, 2), quiero = (conCarga ? 0.17 + 0.17 * u : 0.07 + 0.06 * u) * (d.brillo / 6000), g = (quiero * rms(sal)) / Math.max(1e-6, rms(alto)); if (g > 1) sumar(sal, alto, Math.min(7, g - 1)); }
  filtrar(sal, 'lp', conCarga ? d.brillo * (0.7 + (0.5 * rpm) / d.corte) : 2800, 0.6, 2); filtrar(sal, 'hp', 32, 0.7, 2);
  escalar(sal, (conCarga ? 0.2 : 0.11) / rms(sal)); return sal;
}
/** Jugador: BANDAS × (con carga, sin carga). Rival: sólo dos bandas con carga. */
export function buclesMotor(p: PerfilMotor, jugador: boolean) { const s: Float32Array[] = []; for (const k of jugador ? [...Array(BANDAS).keys()] : [1, 3]) { s.push(bucleMotor(p, rpmDeBanda(p, k), true)); if (jugador) s.push(bucleMotor(p, rpmDeBanda(p, k), false)); } return s; }

/** Caja automática de juguete: de la velocidad saca vueltas, carga y cambios. Una por auto. */
export class CajaCambios {
  marcha = 1; rpm01 = 0; carga = 0; private corte = 0;
  private static TOPES = [0.21, 0.35, 0.5, 0.66, 0.83, 1.04];
  /** `patina` 0..1: derrape o ruedas en el aire (sube de vueltas). Devuelve true en el cuadro en que cambia de marcha. */
  actualizar(velocidad: number, velMax: number, acelerador: number, dt: number, patina = 0): boolean {
    const T = CajaCambios.TOPES, v = Math.abs(velocidad) / Math.max(1, velMax); let cambio = false; this.corte = Math.max(0, this.corte - dt);
    if (this.corte <= 0) { if (this.marcha < T.length && v > T[this.marcha - 1] * 0.96) { this.marcha++; cambio = true; } else if (this.marcha > 1 && v < T[this.marcha - 2] * (acelerador > 0.5 ? 0.78 : 0.66)) { this.marcha--; cambio = true; } if (cambio) this.corte = 0.13; }
    let q = v / T[this.marcha - 1]; if (this.marcha === 1) q = Math.max(q, acelerador * 0.42); q = Math.min(1, q + patina * 0.16);
    this.rpm01 += (q - this.rpm01) * (1 - Math.exp(-dt * (this.corte > 0 ? 26 : 14))); this.carga += ((this.corte > 0.05 ? 0 : acelerador) - this.carga) * (1 - Math.exp(-dt * 30)); return cambio;
  }
  reiniciar() { this.marcha = 1; this.rpm01 = this.carga = this.corte = 0; }
}

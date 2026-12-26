import { azar, curva, filtrar, FS, golpe, ruido, saturar, sumar, tono, vacio } from './dsp.ts';
// Música: temas grabados de uso libre. El navegador repite el tramo `vuelta` sin corte.
export type Tema = 'menu' | 'carrera';
export interface Sonido { nota: number; buf: AudioBuffer; bucle: boolean }
/** Temas grabados que se pueden elegir para la carrera (orígenes y licencias en docs/CREDITOS.md). `vuelta`: segundos entre los que se repite sin que se note */
export const TEMAS = {
  adrenalina: { nombre: 'Adrenalina', vuelta: [17.68, 63.3943], ritmo: { bpm: 126, fase: -0.02 } },
  suspenso: { nombre: 'Suspenso', vuelta: [13, 143.6263], ritmo: { bpm: 120, fase: 0.05 } },
  pulso: { nombre: 'Pulso', vuelta: [4.5, 52.5], ritmo: { bpm: 160, fase: 0.01 } },
  epica: { nombre: 'Épica', vuelta: [0.5, 123.9286], ritmo: null },
} as const satisfies Record<string, { nombre: string; vuelta: readonly [number, number]; /** pulso medido sobre la grabación; `fase`: en tiempos, desde el comienzo de la vuelta */ ritmo: { bpm: number; fase: number } | null }>;
export type Pista = keyof typeof TEMAS | 'ninguna';

/** Cuatro compases de percusión (bombo, tambores graves, palmas y platillo cerrado) que se suman al tema cuando la carrera se pone brava. Sin altura definida: no pelea con la armonía. */
export function percutir(bpm: number): [Float32Array, Float32Array] {
  const b = 60 / bpm, seg = 16 * b, n = Math.round(seg * FS), L = new Float32Array(n), R = new Float32Array(n), r = azar(909);
  const pon = (x: Float32Array, t: number, g: number, pan = 0) => { const o = Math.round(t * FS); for (const [ch, k] of [[L, 1 - Math.max(0, pan)], [R, 1 + Math.min(0, pan)]] as const) for (let i = 0; i < x.length; i++) ch[(o + i) % n] += x[i] * g * k; }; // lo que se pasa del final entra por el principio
  const bombo = saturar(curva(tono(0.3, (t) => 46 + 130 * Math.exp(-t * 38)), golpe(0.001, 0.085)), 2.2); sumar(bombo, curva(filtrar(ruido(0.02, r), 'hp', 2500), golpe(0.0005, 0.004)), 0.35);
  const tambor = (f: number) => { const x = saturar(curva(tono(0.5, (t) => f * (1 + 0.5 * Math.exp(-t * 30))), golpe(0.002, 0.13)), 1.8); sumar(x, curva(filtrar(ruido(0.12, r), 'lp', 1800), golpe(0.001, 0.03)), 0.7); return x; }, T = [tambor(98), tambor(78), tambor(62)];
  const palma = vacio(0.3); for (const d of [0, 0.011, 0.021]) sumar(palma, curva(filtrar(ruido(0.25, r), 'bp', 1500, 0.9), golpe(0.0008, d > 0.02 ? 0.07 : 0.006)), 1.5, d);
  const plato = curva(filtrar(ruido(0.06, r), 'hp', 7500), golpe(0.0008, 0.014));
  for (let q = 0; q < 16; q++) { pon(bombo, q * b, 0.8); if (q % 2) pon(palma, q * b, 0.5, 0.1); for (let k = 0; k < 4; k++) pon(plato, (q + k / 4) * b, [0.12, 0.09, 0.2, 0.1][k], k % 2 ? 0.35 : -0.25); }
  for (let c = 0; c < 4; c++) for (const [t, i, g] of c < 3 ? [[0.75, 1, 0.4], [1.5, 0, 0.45], [2.75, 1, 0.4], [3.5, 2, 0.5]] : [[0.75, 1, 0.4], [1.5, 0, 0.45], [2, 0, 0.45], [2.25, 0, 0.5], [2.5, 1, 0.5], [2.75, 1, 0.55], [3, 1, 0.6], [3.25, 2, 0.6], [3.5, 2, 0.7], [3.75, 2, 0.8]]) pon(T[i], (c * 4 + t) * b, g, [-0.4, 0.1, 0.4][i]); // el último compás redobla y empuja al siguiente
  return [saturar(L, 1.1), saturar(R, 1.1)];
}

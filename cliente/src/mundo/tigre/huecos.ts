// El agujero del Túnel Bicentenario en el suelo. Va aparte porque lo piden el terreno y la utilería, antes de que existan los lugares.
import type { Pista } from '../../nucleo/pista';

/** de dónde a dónde se está por debajo del suelo */
export function tramoTunel(P: Pista): [number, number] { const s = P.sDe(262, 985); let a = s, b = s; while (P.muestra(a).y < -0.04 && s - a < 300) a -= 1; while (P.muestra(b).y < -0.04 && b - s < 300) b += 1; return [a, b]; }
/** vereda angosta entre la calzada y el muro */
export const AIRE = 1.1;
/** agujero en el suelo, en planta */
export function huecosTunel(P: Pista): number[][] { const [a, b] = tramoTunel(P); if (b - a < 60 || b - a > 500) return []; const I: number[] = [], D: number[] = []; for (let s = a; s <= b; s += 4) { const m = P.muestra(s), w = m.ancho / 2 + AIRE + 0.3; I.push(m.x + m.tz * w, m.z - m.tx * w); D.unshift(m.x - m.tz * w, m.z + m.tx * w); } return [[...I, ...D]]; }

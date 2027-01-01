// El lugar suena: eco de galpón, túnel y sala. La respuesta de cada uno se fabrica acá (no se baja nada) y el efecto sólo existe mientras el auto está adentro: en la calle no gasta.
import { azar } from './dsp.ts';
export type Techo = 'galpon' | 'tunel' | 'sala';
/** seg: cuánto tarda en apagarse · golpes: primeros rebotes [segundo, fuerza] · aire: Hz donde empieza a comerse el agudo · efectos y motor: cuánto de cada uno entra al eco */
const TIPOS: Record<Techo, { seg: number; golpes: [number, number][]; aire: number; efectos: number; motor: number }> = {
  galpon: { seg: 1.9, golpes: [[0.031, 0.8], [0.052, 0.6], [0.083, 0.5], [0.121, 0.35]], aire: 3600, efectos: 1, motor: 0.5 },
  tunel: { seg: 1.5, golpes: [[0.013, 1], [0.027, 0.85], [0.041, 0.7], [0.055, 0.55], [0.07, 0.45], [0.085, 0.35]], aire: 2600, efectos: 1.2, motor: 0.85 },
  sala: { seg: 1.1, golpes: [[0.019, 0.7], [0.034, 0.5], [0.057, 0.35]], aire: 4800, efectos: 0.85, motor: 0.42 },
};
/** ruido que se apaga y pierde agudos, con los primeros rebotes encima */
function respuesta(c: BaseAudioContext, q: Techo, corta: boolean) {
  const T = TIPOS[q], seg = corta ? Math.min(0.9, T.seg) : T.seg, k = c.sampleRate, n = Math.round(seg * k), b = c.createBuffer(corta ? 1 : 2, n, k);
  for (let ch = 0; ch < b.numberOfChannels; ch++) { const d = b.getChannelData(ch), r = azar(901 + ch * 17 + q.length); let lp = 0; for (let i = 0; i < n; i++) { const t = i / k, a = Math.exp((-2 * Math.PI * (300 + T.aire * Math.exp(-t * 2.6))) / k); lp = (r() * 2 - 1) * (1 - a) + lp * a; d[i] = lp * Math.exp((-6.2 * t) / seg) * Math.min(1, t / 0.012) * Math.min(1, (n - i) / 400); }
    let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); for (const [t, g] of T.golpes) { const o = Math.round((t + ch * 0.0017) * k); for (let i = 0; i < 90; i++) d[o + i] += m * 2.2 * g * Math.exp(-i / 16) * (i < 2 ? 0.5 : 1); } }
  return b;
}
export class Eco {
  private c: BaseAudioContext; private de: [AudioNode, 'efectos' | 'motor'][]; private a: AudioNode; private corta: boolean; private vivos = new Map<Techo, { v: ConvolverNode; e: GainNode[]; hasta: number }>(); techo: Techo | null = null;
  constructor(c: BaseAudioContext, efectos: AudioNode, motor: AudioNode, salida: AudioNode, corta: boolean) { this.c = c; this.de = [[efectos, 'efectos'], [motor, 'motor']]; this.a = salida; this.corta = corta; }
  /** Dónde está el auto. Se puede llamar todos los cuadros. */
  poner(q: Techo | null) {
    const t = this.c.currentTime; for (const [k, x] of this.vivos) if (k !== this.techo && t > x.hasta) { for (const [i, g] of x.e.entries()) { this.de[i][0].disconnect(g); g.disconnect(); } x.v.disconnect(); this.vivos.delete(k); }
    if (q === this.techo) return; const sale = this.techo && this.vivos.get(this.techo); if (sale) { for (const g of sale.e) g.gain.setTargetAtTime(0, t, 0.12); sale.hasta = t + 0.8 + TIPOS[this.techo!].seg; } this.techo = q; if (!q) return;
    let x = this.vivos.get(q); if (!x) { const v = this.c.createConvolver(); v.buffer = respuesta(this.c, q, this.corta); v.connect(this.a); x = { v, hasta: Infinity, e: this.de.map(([n]) => { const g = this.c.createGain(); g.gain.value = 0; n.connect(g); g.connect(v); return g; }) }; this.vivos.set(q, x); }
    x.hasta = Infinity; x.e.forEach((g, i) => g.gain.setTargetAtTime(TIPOS[q][this.de[i][1]], t, 0.07));
  }
}

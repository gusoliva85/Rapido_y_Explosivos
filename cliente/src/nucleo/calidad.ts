import type { Calidad, NivelCalidad } from './tipos';
const TABLA: Record<NivelCalidad, Omit<Calidad, 'nivel'>> = {
  bajo: { escala: 0.7, sombras: 0, densidad: 0.35, distancia: 700, post: false },
  medio: { escala: 0.85, sombras: 1024, densidad: 0.6, distancia: 1100, post: true },
  alto: { escala: 1, sombras: 2048, densidad: 0.85, distancia: 1700, post: true },
  ultra: { escala: 1.25, sombras: 4096, densidad: 1, distancia: 2600, post: true },
};
export function detectar(gl: WebGLRenderingContext | WebGL2RenderingContext): NivelCalidad {
  const ext = gl.getExtension('WEBGL_debug_renderer_info'), g = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
  if (matchMedia('(pointer: coarse)').matches) return /Adreno.*(7[3-9]|8)\d|Immortalis|Mali-G7[1-9]\d|Apple/.test(g) ? 'medio' : 'bajo';
  if (/SwiftShader|llvmpipe/i.test(g)) return 'bajo';
  if (/RTX|RX [6-9]\d{3}|Apple M\d/i.test(g)) return 'ultra';
  // gráficas integradas: 'medio' a buena resolución se ve más nítido que 'alto' achicado por la resolución dinámica
  return /Intel|Radeon(\(TM\))? (Graphics|Vega|R[57] Graphics)|renoir|lucienne|cezanne/i.test(g) && !/Arc/.test(g) ? 'medio' : 'alto';
}
export function calidadDe(nivel: NivelCalidad): Calidad {
  const t = TABLA[nivel], movil = matchMedia('(pointer: coarse)').matches; const dpr = Math.min(devicePixelRatio || 1, movil ? 2 : 1.5);
  return { nivel, ...t, escala: Math.min(movil ? 1.5 : 1.6, dpr * t.escala) };
}
/** Resolución dinámica: baja rápido si el cuadro no entra en tiempo y sube de a poco. */
export class ResolucionDinamica {
  factor = 1; private media = 16.7; private espera = 0; private min: number; private aplicar: (f: number) => void;
  constructor(aplicar: (f: number) => void, min = 0.6) { this.aplicar = aplicar; this.min = min; }
  cuadro(ms: number, dt: number) {
    if (ms > 200) return; this.media += (ms - this.media) * 0.05; if ((this.espera -= dt) > 0) return;
    if (this.media > 20.5 && this.factor > this.min) { this.factor = Math.max(this.min, this.factor - 0.1); this.espera = 1.2; this.aplicar(this.factor); }
    else if (this.media < 17.4 && this.factor < 1) { this.factor = Math.min(1, this.factor + 0.05); this.espera = 5; this.aplicar(this.factor); }
  }
}

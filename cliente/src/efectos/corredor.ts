// Mapa de baja resolución de la calzada: distancia al borde y altura. Lo usa el humo para no quedarse encima de la pista.
import type { Pista } from '../nucleo/pista';

const CEL = 4, MAR = 60, TOPE = 40;
export class Corredor {
  private x0 = Infinity; private z0 = Infinity; private w: number; private h: number; private d: Float32Array; private y: Float32Array;
  constructor(private pista: Pista) {
    let x1 = -Infinity, z1 = -Infinity; for (const r of pista.rutas) for (let i = 0; i < r.n; i++) { this.x0 = Math.min(this.x0, r.x[i]); this.z0 = Math.min(this.z0, r.z[i]); x1 = Math.max(x1, r.x[i]); z1 = Math.max(z1, r.z[i]); }
    this.x0 -= MAR; this.z0 -= MAR; this.w = Math.ceil((x1 + MAR - this.x0) / CEL) + 1; this.h = Math.ceil((z1 + MAR - this.z0) / CEL) + 1; this.d = new Float32Array(this.w * this.h).fill(TOPE); this.y = new Float32Array(this.w * this.h);
    for (const r of pista.rutas) for (let i = 0; i < r.n; i += 2) {
      const R = r.ancho[i] / 2, k = Math.ceil((R + 24) / CEL), cx = Math.round((r.x[i] - this.x0) / CEL), cz = Math.round((r.z[i] - this.z0) / CEL);
      for (let a = Math.max(0, cz - k); a <= Math.min(this.h - 1, cz + k); a++) for (let b = Math.max(0, cx - k); b <= Math.min(this.w - 1, cx + k); b++) { const v = Math.hypot(this.x0 + b * CEL - r.x[i], this.z0 + a * CEL - r.z[i]) - R, o = a * this.w + b; if (v < this.d[o]) { this.d[o] = v; this.y[o] = r.y[i]; } }
    }
  }
  private i(x: number, z: number) { const a = Math.round((x - this.x0) / CEL), b = Math.round((z - this.z0) / CEL); return a < 0 || b < 0 || a >= this.w || b >= this.h ? -1 : b * this.w + a; }
  /** altura real de la calzada y metros por fuera del borde (≤ 0 = adentro) */
  suelo(x: number, z: number, y: number) { const p = this.pista.proyectar(x, z, y); return { y: p.m.y, fuera: p.exceso }; }
  /** metros hasta el borde de la calzada más cercana; negativo = adentro */
  borde(x: number, z: number) { const i = this.i(x, z); return i < 0 ? TOPE : this.d[i]; }
  altura(x: number, z: number) { const i = this.i(x, z); return i < 0 ? 0 : this.y[i]; }
}

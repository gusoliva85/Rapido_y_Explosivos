// Marcas en el piso: quemaduras de explosión y huellas de derrape.
import * as THREE from 'three';
import { Azar } from './azar';
import type { Corredor } from './corredor';

/** celdas por lado de cada quemadura: la malla sigue el relieve en vez de cortarse contra él */
const Q = 8, QV = (Q + 1) * (Q + 1);

function texturaQuemado() {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d')!, a = new Azar(31); g.translate(n / 2, n / 2);
  const r = g.createRadialGradient(0, 0, 4, 0, 0, n * 0.4); r.addColorStop(0, 'rgba(8,7,6,.8)'); r.addColorStop(0.3, 'rgba(12,10,9,.62)'); r.addColorStop(0.65, 'rgba(20,17,15,.24)'); r.addColorStop(1, 'rgba(20,17,15,0)'); g.fillStyle = r; g.fillRect(-n / 2, -n / 2, n, n);
  for (let i = 0; i < 150; i++) { const t = a.r(0, 6.283), l = a.r(0.24, 0.49) * n, w = a.r(0.01, 0.05), k = g.createLinearGradient(0, 0, Math.cos(t) * l, Math.sin(t) * l); k.addColorStop(0, 'rgba(9,8,7,.22)'); k.addColorStop(1, 'rgba(14,12,10,0)'); g.fillStyle = k; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(t - w) * l, Math.sin(t - w) * l); g.lineTo(Math.cos(t + w) * l, Math.sin(t + w) * l); g.fill(); }
  for (let i = 0; i < 260; i++) { const t = a.r(0, 6.283), l = Math.sqrt(a.n()) * n * 0.46; g.fillStyle = a.n() < 0.7 ? 'rgba(6,5,5,.35)' : 'rgba(120,110,100,.16)'; g.beginPath(); g.arc(Math.cos(t) * l, Math.sin(t) * l, a.r(0.5, 3), 0, 7); g.fill(); }
  { g.globalCompositeOperation = 'destination-in'; const f = g.createRadialGradient(0, 0, n * 0.26, 0, 0, n * 0.47); f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(-n / 2, -n / 2, n, n); } const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x;
}
export class Marcas {
  grupo = new THREE.Group(); private q: THREE.Mesh; private iq = 0; private qp: THREE.BufferAttribute; private qc: THREE.BufferAttribute; corredor: Corredor | null = null; private az = new Azar(3); static MAX = 48;
  private pos: Float32Array; private col: Float32Array; private g: THREE.BufferGeometry; private is = 0; private seg: number; private ult = new Map<number, Float32Array>(); private malla: THREE.Mesh; private usados = 0; private sucio = -1;
  /** agujeros abiertos por una SÚPER: sobre el vacío no hay piso donde quede una mancha */ private hoyo: ((x: number, z: number) => number) | null = null;
  texturas: THREE.Texture[] = []; private limpiar = 0;
  constructor(densidad: number) {
    const t = texturaQuemado(); this.texturas.push(t); const M = Marcas.MAX, pg = new THREE.BufferGeometry(), uv = new Float32Array(M * QV * 2), nor = new Float32Array(M * QV * 3), qi = new Uint16Array(M * Q * Q * 6); let o = 0;
    for (let k = 0; k < M; k++) { for (let v = 0; v < QV; v++) { uv.set([(v % (Q + 1)) / Q, Math.floor(v / (Q + 1)) / Q], (k * QV + v) * 2); nor[(k * QV + v) * 3 + 1] = 1; } for (let a = 0; a < Q; a++) for (let b = 0; b < Q; b++) { const i = k * QV + a * (Q + 1) + b; qi.set([i, i + Q + 1, i + 1, i + 1, i + Q + 1, i + Q + 2], o); o += 6; } }
    pg.setAttribute('position', (this.qp = new THREE.BufferAttribute(new Float32Array(M * QV * 3), 3).setUsage(THREE.DynamicDrawUsage))); pg.setAttribute('color', (this.qc = new THREE.BufferAttribute(new Float32Array(M * QV * 4), 4).setUsage(THREE.DynamicDrawUsage))); pg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); pg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); pg.setIndex(new THREE.BufferAttribute(qi, 1)); pg.setDrawRange(0, 0);
    this.q = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); this.q.frustumCulled = false; this.q.renderOrder = 3; this.q.name = 'fx_quemado'; this.grupo.add(this.q);
    const S = (this.seg = Math.round(300 + 1100 * densidad)); this.pos = new Float32Array(S * 12); this.col = new Float32Array(S * 16); this.g = new THREE.BufferGeometry(); const ix = new Uint16Array(S * 6); for (let i = 0; i < S; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    this.g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); this.g.setAttribute('color', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage)); this.g.setIndex(new THREE.BufferAttribute(ix, 1));
    this.malla = new THREE.Mesh(this.g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, forceSinglePass: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); this.malla.frustumCulled = false; this.malla.renderOrder = 2; this.malla.name = 'fx_huellas'; this.g.setDrawRange(0, 0); this.grupo.add(this.malla);
  }
  private hueco(x: number, z: number) { const f = this.hoyo, d = 1.4; return !!f && (f(x, z) < -0.2 || f(x + d, z) < -0.2 || f(x - d, z) < -0.2 || f(x, z + d) < -0.2 || f(x, z - d) < -0.2); }
  /** se abrió un pozo (o se cerró, con null): lo que ya estaba quemado ahí se borra. Si no, la mancha quedaba en el aire y parecía un piso transparente */
  agujerear(f: ((x: number, z: number) => number) | null) { if (f === this.hoyo) return; this.hoyo = f; if (!f) return; const n = Math.min(this.iq, Marcas.MAX) * QV; for (let i = 0; i < n; i++) if (this.qp.getY(i) > -0.3 && this.hueco(this.qp.getX(i), this.qp.getZ(i))) this.qc.setW(i, 0); this.qc.clearUpdateRanges(); this.qc.needsUpdate = true; this.limpiar = 3; }
  /** quemadura de `d` metros: se acuesta sobre la calzada y se apaga antes del borde, sin cortes rectos */
  quemar(x: number, y: number, z: number, d: number) {
    const a = this.az.r(0, 6.28), c = Math.cos(a) * d, s = Math.sin(a) * d, k = this.iq++ % Marcas.MAX, i0 = k * QV;
    for (let v = 0; v < QV; v++) { const u = (v % (Q + 1)) / Q - 0.5, w = Math.floor(v / (Q + 1)) / Q - 0.5, X = x + u * c + w * s, Z = z - u * s + w * c; let Y = y, al = 1; if (this.corredor) { const p = this.corredor.suelo(X, Z, y); if (p.fuera < 3) Y = p.y; al = 1 - Math.min(1, Math.max(0, (p.fuera + 0.6) / 1.6)); } al *= 0.78; if (Y > -0.3 && this.hoyo && this.hueco(X, Z)) al = 0; this.qp.setXYZ(i0 + v, X, Y + 0.035, Z); this.qc.setXYZW(i0 + v, 1, 1, 1, al); }
    for (const [b, n] of [[this.qp, 3], [this.qc, 4]] as const) { b.addUpdateRange(i0 * n, QV * n); b.needsUpdate = true; } this.limpiar = 3; this.q.geometry.setDrawRange(0, Math.min(this.iq, Marcas.MAX) * Q * Q * 6);
  }
  /** llamar por cuadro y por rueda mientras derrapa; `fuerza`=0 corta la huella */
  huella(id: number, x: number, y: number, z: number, dx: number, dz: number, ancho: number, fuerza: number) {
    let u = this.ult.get(id); if (!u) this.ult.set(id, (u = new Float32Array(9))); // izq3 der3 fuerza activo
    if (fuerza <= 0.02) { u[7] = 0; return; }
    const l = Math.hypot(dx, dz) || 1, nx = (-dz / l) * ancho * 0.5, nz = (dx / l) * ancho * 0.5, Y = y + 0.025, a = Math.min(0.4, fuerza * 0.42) /* goma gastada, no pintura negra */;
    if (u[7]) {
      const cx = (u[0] + u[3]) / 2, cz = (u[2] + u[5]) / 2, d2 = (cx - x) ** 2 + (cz - z) ** 2; if (d2 < 0.09) return;
      if (d2 < 30) { const i = this.is, p = i * 12, c = i * 16; this.pos.set(u.subarray(0, 6), p); this.pos[p + 6] = x + nx; this.pos[p + 7] = Y; this.pos[p + 8] = z + nz; this.pos[p + 9] = x - nx; this.pos[p + 10] = Y; this.pos[p + 11] = z - nz; for (let k = 0; k < 4; k++) { this.col[c + k * 4] = 0.012; this.col[c + k * 4 + 1] = 0.011; this.col[c + k * 4 + 2] = 0.011; this.col[c + k * 4 + 3] = k < 2 ? u[6] : a; } this.is = (i + 1) % this.seg; this.usados = Math.min(this.seg, this.usados + 1); if (this.sucio < 0) this.sucio = i; }
    }
    u[0] = x + nx; u[1] = Y; u[2] = z + nz; u[3] = x - nx; u[4] = Y; u[5] = z - nz; u[6] = u[7] ? a : 0; u[7] = 1;
  }
  actualizar() { this.limpiar--; if (this.limpiar === 0) for (const b of [this.qp, this.qc]) b.clearUpdateRanges(); if (this.sucio < 0) return; const n = (this.is - this.sucio + this.seg) % this.seg || this.seg; for (const [k, t] of [['position', 12], ['color', 16]] as const) { const a = this.g.getAttribute(k) as THREE.BufferAttribute; a.clearUpdateRanges(); const f = Math.min(n, this.seg - this.sucio); a.addUpdateRange(this.sucio * t, f * t); if (f < n) a.addUpdateRange(0, (n - f) * t); a.needsUpdate = true; } this.g.setDrawRange(0, this.usados * 6); this.sucio = -1; }
  vaciar() { this.iq = 0; this.q.geometry.setDrawRange(0, 0); this.usados = 0; this.is = 0; this.g.setDrawRange(0, 0); this.ult.clear(); }
}

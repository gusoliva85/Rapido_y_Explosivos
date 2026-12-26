// Mapa de la carrera: lo que viene, girado para donde mirás. Uno solo (regla 61): la vuelta entera se ve en los menús. Sale de la misma geometría que se corre.
import type { EstadoAuto, Modo } from '../nucleo/tipos';
import type { Pista, Ruta } from '../nucleo/pista';

/** lo que hace falta saber de cada auto (un `Corredor` de la lógica sirve tal cual) */
export interface EnMapa { e: EstadoAuto; color: number; puesto: number; eliminado: boolean; jugador: boolean }
const TINTA = '#0c1218', HUESO = '#fbf1dc', ORO = '#ffc23a', ROJO = '#d8231a', TRAMO = 6 /* puntos por pedazo */, ALCANCE = 650 /* metros de calle que entran de abajo a arriba */, DETRAS = 0.2 /* parte del alto que queda detrás del auto */, SALTEA = 5 /* muestras de la pista entre punto y punto: 10 m */;
/** pedazo de calle de unos 50 m, ya convertido en trazo */
interface Pedazo { r: Ruta; s: number; x: number; z: number; ancho: number; p: Path2D; estado: 'calle' | 'nueva' | 'cerrada' | 'rota' }
type Vista = (x: number, z: number) => [number, number];

export class Minimapa {
  private g: CanvasRenderingContext2D; private pista: Pista | null = null; private pedazos: Pedazo[] = []; private firma = -1; private espera = 0; private W = 0; private H = 0; private px = 1;
  private meta: { x: number; z: number; tx: number; tz: number } | null = null; private fuera: [number, number] | null = null; private giro = NaN; private t = 0; private colores = new Map<number, string>(); private modo: Modo = 'carrera';
  constructor(private lienzo: HTMLCanvasElement) { this.g = lienzo.getContext('2d')!; }

  /** al cambiar el tamaño de la pantalla */
  medir(em: number, chico: boolean) {
    this.px = Math.min(2, devicePixelRatio || 1); this.W = Math.round(chico ? Math.min(132, em * 10) : em * 14.5); this.H = Math.round(chico ? Math.min(126, em * 9.6) : em * 14.5); this.em = em; this.chico = chico;
    const L = this.lienzo; L.width = this.W * this.px; L.height = this.H * this.px; L.style.width = `${this.W}px`; L.style.height = `${this.H}px`;
  }
  private em = 16; private chico = false;
  private preparar(pista: Pista, modo: Modo, meta: number) {
    this.pista = pista; this.modo = modo; this.giro = NaN; this.pedazos = []; this.firma = -1;
    for (const r of pista.rutas) for (let i = 0; i < r.n; i += SALTEA * TRAMO) {
      const p = new Path2D(), fin = Math.min(r.cerrada ? r.n : r.n - 1, i + SALTEA * TRAMO), en = (j: number) => (j >= r.n ? j - r.n : j); for (let j = i; ; j = Math.min(fin, j + SALTEA)) { const q = en(j); if (j === i) p.moveTo(r.x[q], r.z[q]); else p.lineTo(r.x[q], r.z[q]); if (j >= fin) break; }
      const m = en(Math.min(fin, i + ((SALTEA * TRAMO) >> 1))); this.pedazos.push({ r, s: (m * r.largo) / (r.cerrada ? r.n : r.n - 1), x: r.x[m], z: r.z[m], ancho: r.ancho[m], p, estado: 'calle' });
    }
    const donde = modo === 'eliminacion' ? null : modo === 'tramo' ? pista.envolver(pista.sLargada + meta) : pista.sLargada; this.meta = donde === null ? null : pista.muestra(donde); this.fuera = modo === 'tramo' && pista.def.cerrado ? [donde!, pista.sLargada] : null;
  }
  private clasificar(P: Pista) {
    for (const q of this.pedazos) { const alterna = q.r !== P.principal; q.estado = alterna ? (!q.r.abierta ? 'cerrada' : (P.def.alternas.find((a) => a.id === q.r.id)?.abierta ? 'calle' : 'nueva')) : P.enCorte(q.s) ? 'rota' : 'calle';
      if (this.fuera && !alterna && q.estado === 'calle') { const L = P.largo, [a, b] = this.fuera, d = (((q.s - a) % L) + L) % L; if (d < (((b - a) % L) + L) % L) q.estado = 'cerrada'; } }
  }
  /** las calles, de abajo hacia arriba: lo que no existe apenas se insinúa y lo que abrió una SÚPER manda */
  private calles(g: CanvasRenderingContext2D, ancho: (q: Pedazo) => number, u: number, lista: Pedazo[]) {
    g.lineJoin = 'round'; const capa = (e: Pedazo['estado'], color: string, f: number, mas: number, raya?: number[]) => { g.strokeStyle = color; g.setLineDash(raya ?? []); g.lineCap = raya ? 'butt' : 'round'; for (const q of lista) if (q.estado === e) { g.lineWidth = ancho(q) * f + mas; g.stroke(q.p); } g.setLineDash([]); };
    capa('cerrada', 'rgba(251,241,220,.38)', 0.42, 0, [3 * u, 3 * u]); capa('rota', 'rgba(216,35,26,.85)', 0.42, 0, [2 * u, 3.4 * u]); capa('calle', TINTA, 1, 2.6 * u); capa('calle', HUESO, 1, 0); capa('nueva', TINTA, 1.15, 2.8 * u); capa('nueva', ORO, 1.15, 0);
  }
  private color(c: number) { let t = this.colores.get(c); if (!t) { const v = [c >> 16, (c >> 8) & 255, c & 255], l = (v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11) / 255, m = l < 0.4 ? 0.42 : 0; /* un auto negro no se vería */ this.colores.set(c, (t = `rgb(${v.map((x) => Math.round(x + (255 - x) * m)).join()})`)); } return t; }
  /** línea a cuadros cruzada en la calle */
  private bandera(g: CanvasRenderingContext2D, x: number, y: number, a: number, largo: number, c: number) { g.save(); g.translate(x, y); g.rotate(a); const n = Math.max(2, Math.round(largo / c / 2)); g.fillStyle = TINTA; g.fillRect(-c - 1, -n * c - 1, 2 * c + 2, 2 * n * c + 2); for (let i = 0; i < 2; i++) for (let j = 0; j < 2 * n; j++) { g.fillStyle = (i + j) % 2 ? TINTA : '#fff'; g.fillRect((i - 1) * c, (j - n) * c, c, c); } g.restore(); }
  private auto(g: CanvasRenderingContext2D, x: number, y: number, r: number, c: EnMapa, ultimo: boolean) {
    const lider = c.puesto === 1; if (lider) r *= 1.25; g.beginPath(); g.arc(x, y, r + (lider ? 2.4 : 1.2), 0, 7); g.fillStyle = TINTA; g.fill(); if (lider || (ultimo && Math.sin(this.t * 9) > -0.2)) { g.beginPath(); g.arc(x, y, r + 1.500, 0, 7); g.fillStyle = lider ? ORO : ROJO; g.fill(); } g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = this.color(c.color); g.fill();
    if (lider) { const h = y - r - 1.5; g.beginPath(); g.moveTo(x - 5, h); g.lineTo(x - 5.500, h - 5.500); g.lineTo(x - 2.300, h - 3); g.lineTo(x, h - 7); g.lineTo(x + 2.300, h - 3); g.lineTo(x + 5.500, h - 5.500); g.lineTo(x + 5, h); g.closePath(); g.lineWidth = 2; g.strokeStyle = TINTA; g.stroke(); g.fillStyle = ORO; g.fill(); }
  }
  private flecha(g: CanvasRenderingContext2D, x: number, y: number, a: number, r: number, lider: boolean) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(r * 1.25, 0); g.lineTo(-r * 0.85, r * 0.9); g.lineTo(-r * 0.4, 0); g.lineTo(-r * 0.85, -r * 0.9); g.closePath(); g.lineJoin = 'round'; g.lineWidth = r * 0.95; g.strokeStyle = TINTA; g.stroke(); g.lineWidth = r * 0.5; g.strokeStyle = lider ? ORO : '#fff'; g.stroke(); g.fillStyle = ROJO; g.fill(); g.restore(); }

  /** En cada cuadro. Se redibuja 30 veces por segundo; el trazado, sólo cuando una SÚPER cambia las calles. */
  actualizar(pista: Pista, autos: readonly EnMapa[], yo: EnMapa, modo: Modo, meta: number, dt: number) {
    if (this.pista !== pista || this.modo !== modo) this.preparar(pista, modo, meta); if (!this.W) return; this.t += dt; const e = yo.e, v = Math.hypot(e.vx, e.vz), quiere = v > 6 ? Math.atan2(e.vx, e.vz) : e.rumbo;
    if (Number.isNaN(this.giro)) this.giro = quiere; else { const d = Math.atan2(Math.sin(quiere - this.giro), Math.cos(quiere - this.giro)); this.giro += d * Math.min(1, dt * 5); }
    this.espera -= dt; if (this.espera > 0) return; this.espera = Math.max(-0.02, this.espera) + 1 / 30;
    let f = pista.cortes.length * 100; for (const r of pista.rutas) if (r.abierta) f++; if (f !== this.firma) { this.clasificar(pista); this.firma = f; }
    const g = this.g, px = this.px; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.lienzo.width, this.lienzo.height); g.setTransform(px, 0, 0, px, 0, 0);
    let ultimo = 0; if (modo === 'eliminacion') for (const c of autos) if (!c.eliminado) ultimo = Math.max(ultimo, c.puesto);
    const orden = (dibuja: (c: EnMapa) => void) => { for (const c of autos) if (c !== yo && !c.eliminado && c.puesto !== 1) dibuja(c); for (const c of autos) if (c !== yo && !c.eliminado && c.puesto === 1) dibuja(c); };
    this.deCerca(g, pista, yo, orden, ultimo);
  }
  /** unos 520 m para adelante, siempre con el auto subiendo */
  private deCerca(g: CanvasRenderingContext2D, pista: Pista, yo: EnMapa, orden: (f: (c: EnMapa) => void) => void, ultimo: number) {
    const e = yo.e, H = this.H, W = this.W, px = this.px, k = H / ALCANCE, cx = W / 2, cy = H * (1 - DETRAS), s = Math.sin(this.giro), c = Math.cos(this.giro), R = Math.hypot(ALCANCE * (1 - DETRAS), cx / k) + 40; g.save(); g.fillStyle = 'rgba(12,18,24,.6)'; g.fillRect(0, 0, W, H);
    const v: Vista = (x, z) => { const dx = x - e.x, dz = z - e.z; return [cx + (dz * s - dx * c) * k, cy - (dx * s + dz * c) * k]; }, K = k * px;
    g.setTransform(-c * K, -s * K, s * K, -c * K, cx * px + (e.x * c - e.z * s) * K, cy * px + (e.x * s + e.z * c) * K);
    this.calles(g, (q) => Math.max(q.ancho, this.chico ? 26 : 17), 1 / k, this.pedazos.filter((q) => (q.x - e.x) ** 2 + (q.z - e.z) ** 2 < R * R)); g.setTransform(px, 0, 0, px, 0, 0);
    if (this.meta) { const [x, y] = v(this.meta.x, this.meta.z); if (x > -20 && x < W + 20 && y > -20) this.bandera(g, x, y, Math.atan2(-(this.meta.tx * s + this.meta.tz * c), this.meta.tz * s - this.meta.tx * c), 13, 2.5); }
    orden((o) => { const [x, y] = v(o.e.x, o.e.z); if (x > -9 && x < W + 9 && y > -9 && y < H + 9) this.auto(g, x, y, this.chico ? 3 : 3.8, o, o.puesto === ultimo); }); const d = Math.atan2(Math.sin(e.rumbo - this.giro), Math.cos(e.rumbo - this.giro)); this.flecha(g, cx, cy, -Math.PI / 2 - d, this.chico ? 6 : 8, yo.puesto === 1); g.restore();
  }
}

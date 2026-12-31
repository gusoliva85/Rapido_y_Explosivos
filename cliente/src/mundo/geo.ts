import * as THREE from 'three';
export type RGB = [number, number, number];
/** rugosidad, metal, emisión (0..0.7 = siempre encendido; >0.75 = sigue a los faroles), superficie (0 lisa, .03 granito, .06 hojas de seto, .09 madera, .2 chapa acanalada, .4 hormigón, .6 lona o media sombra, .8 revoque) */
export type Mat = [number, number, number, number?];
export type V3 = [number, number, number];
export const SECTOR = 220;
export const az = (a: number, b = 0) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** generador con semilla: el mundo tiene que salir igual en todos los clientes */
export const azar = (s: number) => () => az(s++, 91);
export const lim = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const distSeg = (x: number, z: number, a: number, b: number, c: number, e: number) => { const dx = c - a, dz = e - b, t = lim(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)); return Math.hypot(x - a - dx * t, z - b - dz * t); };
export const dentro = (p: number[], x: number, z: number) => { let r = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) r = !r; return r; };
export const distPol = (p: number[], x: number, z: number) => { let m = 1e9; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; m = Math.min(m, distSeg(x, z, p[i], p[i + 1], p[j], p[j + 1])); } return m; };
export const areaP = (p: number[]) => { let a = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return a / 2; };
export const mover = (x: number, z: number, rumbo: number, der: number, ade: number): [number, number] => [x - Math.cos(rumbo) * der + Math.sin(rumbo) * ade, z + Math.sin(rumbo) * der + Math.cos(rumbo) * ade];

export interface Modelo { nombre: string; pos: Float32Array; nor: Int8Array; col: Uint8Array; mat: Uint8Array; idx: Uint16Array }
export interface Punto { x: number; y: number; z: number; tx: number; tz: number }

/** Geometría dura con color y material por vértice: todo se dibuja con un solo material, fusionado por sector. */
export class Malla {
  pos: number[] = []; nor: number[] = []; col: number[] = []; mat: number[] = []; idx: number[] = [];
  get n() { return this.pos.length / 3; }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: RGB, m: Mat) { const P = this.pos, N = this.nor, C = this.col, M = this.mat, i = P.length, j = M.length; P[i] = x; P[i + 1] = y; P[i + 2] = z; N[i] = nx; N[i + 1] = ny; N[i + 2] = nz; C[i] = c[0]; C[i + 1] = c[1]; C[i + 2] = c[2]; M[j] = m[0]; M[j + 1] = m[1]; M[j + 2] = m[2]; M[j + 3] = m[3] ?? 0; /* se llama millones de veces: asignar es más rápido que push */ }
  /** a,b,c,d antihorario visto desde afuera */
  quad(a: V3, b: V3, c: V3, d: V3, col: RGB, mat: Mat) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const n = this.n; for (const p of [a, b, c, d]) this.v(p[0], p[1], p[2], nx, ny, nz, col, mat); this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  /** caja apoyada en y; sx = ancho (derecha), sz = largo (hacia el rumbo) */
  caja(x: number, y: number, z: number, sx: number, sy: number, sz: number, rumbo: number, c: RGB, m: Mat, base = false) {
    const s = Math.sin(rumbo), k = Math.cos(rumbo), p = (u: number, v: number, w: number): V3 => [x + k * u + s * w, y + v, z - s * u + k * w], a = sx / 2, b = sz / 2;
    this.quad(p(-a, 0, b), p(a, 0, b), p(a, sy, b), p(-a, sy, b), c, m); this.quad(p(a, 0, -b), p(-a, 0, -b), p(-a, sy, -b), p(a, sy, -b), c, m);
    this.quad(p(a, 0, b), p(a, 0, -b), p(a, sy, -b), p(a, sy, b), c, m); this.quad(p(-a, 0, -b), p(-a, 0, b), p(-a, sy, b), p(-a, sy, -b), c, m);
    this.quad(p(-a, sy, b), p(a, sy, b), p(a, sy, -b), p(-a, sy, -b), c, m); if (base) this.quad(p(-a, 0, -b), p(a, 0, -b), p(a, 0, b), p(-a, 0, b), c, m);
  }
  tubo(a: V3, b: V3, r0: number, r1: number, seg: number, c: RGB, m: Mat, tapa = false) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), v = new THREE.Vector3().crossVectors(d, u).normalize(); u.crossVectors(v, d);
    const n = this.n; for (let i = 0; i <= seg; i++) { const t = (i / seg) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t), nx = v.x * cs + u.x * sn, ny = v.y * cs + u.y * sn, nz = v.z * cs + u.z * sn; this.v(a[0] + nx * r0, a[1] + ny * r0, a[2] + nz * r0, nx, ny, nz, c, m); this.v(b[0] + nx * r1, b[1] + ny * r1, b[2] + nz * r1, nx, ny, nz, c, m); }
    for (let i = 0; i < seg; i++) { const q = n + i * 2; this.idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
    if (tapa) { const k = this.n; this.v(b[0], b[1], b[2], d.x, d.y, d.z, c, m); for (let i = 0; i <= seg; i++) { const q = (n + i * 2 + 1) * 3; this.v(this.pos[q], this.pos[q + 1], this.pos[q + 2], d.x, d.y, d.z, c, m); } for (let i = 0; i < seg; i++) this.idx.push(k, k + 2 + i, k + 1 + i); }
  }
  /** viga rectangular entre dos puntos */
  viga(a: V3, b: V3, w: number, h: number, c: RGB, m: Mat) { this.tubo(a, b, Math.SQRT1_2 * Math.max(w, h), Math.SQRT1_2 * Math.max(w, h), 4, c, m); }
  /** Extruye un perfil [lateral, alto] por una lista de puntos. color(i segmento de perfil, k tramo) */
  extruir(perfil: [number, number][], pts: Punto[], lado: number, color: (i: number, k: number) => RGB, mat: Mat) {
    for (let i = 0; i < perfil.length - 1; i++) {
      const [l0, h0] = perfil[i], [l1, h1] = perfil[i + 1]; let pl = -(h1 - h0), ph = l1 - l0; const q = Math.hypot(pl, ph) || 1; pl /= q; ph /= q; // normal del perfil hacia la pista
      for (let k = 0; k < pts.length - 1; k++) {
        const A = pts[k], B = pts[k + 1], c = color(i, k), n = this.n;
        for (const [P, l, h] of [[A, l0, h0], [B, l0, h0], [B, l1, h1], [A, l1, h1]] as [Punto, number, number][]) this.v(P.x - P.tz * l * lado, P.y + h, P.z + P.tx * l * lado, -P.tz * pl * lado, ph, P.tx * pl * lado, c, mat);
        if (lado > 0) this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3); else this.idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
      }
    }
  }
  modelo(m: Modelo, x: number, y: number, z: number, rumbo: number, esc = 1, tinte: RGB = [1, 1, 1]) {
    const s = Math.sin(rumbo) * esc, k = Math.cos(rumbo) * esc, n = this.n, q = m.pos.length / 3;
    for (let i = 0; i < q; i++) { const a = m.pos[i * 3], b = m.pos[i * 3 + 1], c = m.pos[i * 3 + 2], p = m.nor[i * 4] / 127, r = m.nor[i * 4 + 1] / 127, t = m.nor[i * 4 + 2] / 127; this.pos.push(x + k * a + s * c, y + b * esc, z - s * a + k * c); this.nor.push((k * p + s * t) / esc, r, (-s * p + k * t) / esc); for (let j = 0; j < 3; j++) { this.col.push((m.col[i * 4 + j] / 255) * tinte[j]); this.mat.push(m.mat[i * 4 + j] / 255); } this.mat.push(0); }
    for (const i of m.idx) this.idx.push(i + n);
  }
  geometria() {
    const g = new THREE.BufferGeometry(), n = this.n, N = new Int8Array(n * 4), C = new Uint8Array(n * 4), M = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(lim(this.nor[i * 3 + k], -1) * 127); C[i * 4 + k] = Math.round(Math.sqrt(lim(this.col[i * 3 + k])) * 255); } for (let i = 0; i < n * 4; i++) M[i] = Math.round(lim(this.mat[i]) * 255);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(M, 4, true));
    g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.idx), 1) : new THREE.BufferAttribute(new Uint16Array(this.idx), 1)); g.computeBoundingSphere(); return g;
  }
}
export class Sectores {
  mapa = new Map<string, Malla>(); mallas: THREE.Mesh[] = [];
  /** detalle fino (rejas, balcones, barandas): sectores más chicos que se apagan a la distancia */
  detalle?: Sectores;
  /** hasta dónde se ve la utilería de vereda (m): menos en calidad baja */ static medioAlcance = 205;
  constructor(public lado = SECTOR, public alcance = 0) {}
  fino(x: number, z: number) { return (this.detalle ??= new Sectores(80, 105)).en(x, z); }
  /** utilería de vereda y carritos: alcance intermedio */
  mitad?: Sectores;
  medio(x: number, z: number) { return (this.mitad ??= new Sectores(110, Sectores.medioAlcance)).en(x, z); }
  /** celulares: los sectores fusionados también se apagan lejos (0 = nunca) */
  tope = 0;
  private sombra = false;
  elegir(x: number, z: number) { if (this.tope) for (const m of this.mallas) { const b = m.geometry.boundingSphere!; m.visible = Math.hypot(b.center.x - x, b.center.z - z) < this.tope + b.radius; } for (const m of this.mitad?.mallas ?? []) { const b = m.geometry.boundingSphere!, d = Math.hypot(b.center.x - x, b.center.z - z); m.visible = d < this.mitad!.alcance + b.radius * 0.6; /* la sombra de un cesto a más de una cuadra no se nota y costaba dibujarlo dos veces */ if (this.mitad!.sombra) m.castShadow = d < b.radius + 55; } for (const m of this.detalle?.mallas ?? []) { const b = m.geometry.boundingSphere!; m.visible = Math.hypot(b.center.x - x, b.center.z - z) < this.detalle!.alcance + b.radius * 0.6; } }
  en(x: number, z: number) { const k = Math.floor(x / this.lado) + ',' + Math.floor(z / this.lado); let m = this.mapa.get(k); if (!m) this.mapa.set(k, (m = new Malla())); return m; }
  construir(mat: THREE.Material, grupo: THREE.Object3D, nombre: string, sombra = true) { this.sombra = sombra; for (const [k, m] of this.mapa) { if (!m.n) continue; const o = new THREE.Mesh(m.geometria(), mat); o.name = nombre + k; o.castShadow = sombra; o.receiveShadow = true; o.matrixAutoUpdate = false; grupo.add(o); this.mallas.push(o); } this.mapa.clear(); this.detalle?.construir(mat, grupo, 'detalle_', false); this.mitad?.construir(mat, grupo, 'medio_'); }
}
export async function cargarModelos(): Promise<Map<string, Modelo>> {
  const [L, b] = await Promise.all([fetch('/modelos/utileria.json').then((r) => r.json()) as Promise<{ nombre: string; o: number; v: number; i: number }[]>, fetch('/modelos/utileria.bin').then((r) => r.arrayBuffer())]), M = new Map<string, Modelo>();
  for (const m of L) { let o = m.o; const pos = new Float32Array(b, o, m.v * 3); o += m.v * 12; const nor = new Int8Array(b, o, m.v * 4); o += m.v * 4; const col = new Uint8Array(b, o, m.v * 4); o += m.v * 4; const mat = new Uint8Array(b, o, m.v * 4); o += m.v * 4; M.set(m.nombre, { nombre: m.nombre, pos, nor, col, mat, idx: new Uint16Array(b, o, m.i) }); }
  return M;
}
export function geometriaModelo(m: Modelo) {
  const g = new THREE.BufferGeometry(), C = new Uint8Array(m.col.length); for (let i = 0; i < C.length; i++) C[i] = Math.round(Math.sqrt(m.col[i] / 255) * 255);
  g.setAttribute('position', new THREE.BufferAttribute(m.pos.slice(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nor.slice(), 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(m.mat.slice(), 4, true)); g.setIndex(new THREE.BufferAttribute(m.idx.slice(), 1)); return g;
}

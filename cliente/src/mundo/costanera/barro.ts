// Barro y tierra suelta con el borde deshecho: cada punto dice cuánto hay (0 a 1) y el grano de la lámina decide por dónde se corta. Así no quedan picos ni rectas.
import * as THREE from 'three';
import type { Malla, Mat, RGB, V3 } from '../geo';

export class Barro {
  pos: number[] = []; col: number[] = []; idx: number[] = [];
  get n() { return this.pos.length / 3; }
  v(p: V3, c: RGB, a: number) { this.pos.push(p[0], p[1], p[2]); this.col.push(c[0], c[1], c[2], a); }
  /** tira de `f` filas con `c` puntos cada una, ya cargadas desde `b` */
  tejer(b: number, f: number, c: number) { for (let i = 0; i + 1 < f; i++) for (let j = 0; j + 1 < c; j++) { const q = b + i * c + j; this.idx.push(q, q + 1, q + c + 1, q, q + c + 1, q + c); } }
  /** mancha redondeada que se pierde hacia afuera; `y` da la altura en cada punto */
  mancha(x: number, z: number, r: number, y: (x: number, z: number) => number, c: RGB, a: number, giro = 0, largo = 1) { const b = this.n, N = 9, s = Math.sin(giro), k = Math.cos(giro); this.v([x, y(x, z), z], c, a); for (const [f, g] of [[0.5, 0.8], [1, 0]]) for (let i = 0; i < N; i++) { const t = (i / N) * 6.2832, u = Math.cos(t) * r * f, w = Math.sin(t) * r * f * largo, X = x + u * k + w * s, Z = z - u * s + w * k; this.v([X, y(X, Z), Z], c, a * g); } for (let i = 0; i < N; i++) { const j = (i + 1) % N; this.idx.push(b, b + 1 + j, b + 1 + i, b + 1 + i, b + 1 + j, b + 1 + N + j, b + 1 + i, b + 1 + N + j, b + 1 + N + i); } }
  geometria() { const g = new THREE.BufferGeometry(), uv = new Float32Array(this.n * 2); for (let i = 0; i < this.n; i++) { uv[i * 2] = this.pos[i * 3] / 3.4; uv[i * 2 + 1] = this.pos[i * 3 + 2] / 3.4; } g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 4)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); { const P = this.pos, I = this.idx; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; if ((P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2]) < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } } } /* la que mira para abajo se da vuelta */ g.setIndex(this.idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
}

let grano: THREE.DataTexture | null = null, mat: THREE.MeshStandardMaterial | null = null;
/** r = terrones con luz y sombra · g = manchones · b = migas */
function pintar() {
  const n = 256, d = new Uint8Array(n * n * 4), red = (c: number, s: number) => { const q = new Float32Array(c * c); let k = s; for (let i = 0; i < q.length; i++) { k = (k * 16807) % 2147483647; q[i] = k / 2147483647; } return (x: number, y: number) => { const X = (x / n) * c, Y = (y / n) * c, a = Math.floor(X), b = Math.floor(Y); let u = X - a, v = Y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const g = (i: number, j: number) => q[(((j % c) + c) % c) * c + (((i % c) + c) % c)]; return (g(a, b) * (1 - u) + g(a + 1, b) * u) * (1 - v) + (g(a, b + 1) * (1 - u) + g(a + 1, b + 1) * u) * v; }; };
  const A = red(9, 11), B = red(23, 29), C = red(61, 71), D = red(128, 97), E = red(6, 53), al = (x: number, y: number) => A(x, y) * 0.25 + B(x, y) * 0.3 + C(x, y) * 0.3 + D(x, y) * 0.15;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, h = al(x, y), luz = (h - al(x + 2, y + 2)) * 2.6; d[i] = 255 * Math.max(0, Math.min(1, 0.22 + h * 0.56 + luz)); d[i + 1] = 255 * Math.max(0, Math.min(1, (E(x, y) * 0.6 + A(x + 40, y) * 0.4 - 0.5) * 1.5 + 0.5)); d[i + 2] = 255 * Math.max(0, Math.min(1, (B(x, y) * 0.35 + C(x + 9, y) * 0.4 + D(x, y) * 0.25 - 0.5) * 1.7 + 0.5)); d[i + 3] = 255; }
  grano = new THREE.DataTexture(d, n, n); grano.wrapS = grano.wrapT = THREE.RepeatWrapping; grano.magFilter = THREE.LinearFilter; grano.minFilter = THREE.LinearMipmapLinearFilter; grano.generateMipmaps = true; grano.anisotropy = 8; grano.needsUpdate = true; return grano;
}
export function materialBarro() {
  if (mat) return mat; const m = new THREE.MeshStandardMaterial({ map: grano ?? pintar(), vertexColors: true, transparent: true, alphaTest: 0.03, roughness: 0.96, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 gr=texture2D(map,vMapUv); vec4 gm=texture2D(map,vMapUv*.21+.37); vec4 gs=texture2D(map,mat2(.79,-.61,.61,.79)*vMapUv*.43+.19); float gn=gr.b*.62+gm.g*.38; diffuseColor.rgb*=(.42+.27*gr.r+.3*gs.r)*(.6+.8*mix(gm.g,gs.g,.4))*vec3(.86,.8,.74); diffuseColor.a=smoothstep(gn-.1,gn+.1,vColor.a*1.2-.1);').replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.rgb;'); }; m.customProgramCacheKey = () => 'barro_lagos'; return (mat = m);
}
/** terrón: bola despareja, aplastada, con la sombra abajo */
export function terron(M: Malla, x: number, y: number, z: number, t: number, c: RGB, m: Mat, sem: number) {
  const N = 6, b = M.n, az = (k: number) => { const q = Math.sin(k * 127.1 + sem * 311.7) * 43758.5453; return q - Math.floor(q); }, an = az(1) * 6, lx = 0.8 + az(2) * 0.7, lz = 0.7 + az(3) * 0.5, al = 0.5 + az(4) * 0.35; M.v(x, y - t * 0.3, z, 0, -1, 0, [c[0] * 0.5, c[1] * 0.5, c[2] * 0.5], m);
  for (const [h, r, k] of [[0.02, 1, 0.75], [0.62, 0.78, 1]]) for (let i = 0; i < N; i++) { const g = (i / N) * 6.2832 + an + h, e = r * (0.72 + az(i + h * 20 + 5) * 0.5), u = Math.cos(g) * e * lx * t, w = Math.sin(g) * e * lz * t, f = k * (0.85 + az(i + 30 + h * 9) * 0.3); M.v(x + u * Math.cos(an) + w * Math.sin(an), y + h * al * t * (0.8 + az(i + 50) * 0.4), z - u * Math.sin(an) + w * Math.cos(an), Math.cos(g - an) * 0.8, h < 0.3 ? 0.25 : 0.7, Math.sin(g - an) * 0.8, [c[0] * f, c[1] * f, c[2] * f], m); } M.v(x, y + al * t * 0.95, z, 0, 1, 0, [c[0] * 1.1, c[1] * 1.1, c[2] * 1.1], m);
  for (let i = 0; i < N; i++) { const j = (i + 1) % N, p = b + 1 + i, q = b + 1 + j; M.idx.push(b, p, q, p, p + N, q + N, p, q + N, q, p + N, b + 1 + 2 * N, q + N); }
}

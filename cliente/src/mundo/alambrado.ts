// Alambrado olímpico: el límite de una terminal, un puerto o un baldío (regla 124). Sirve para cualquier mapa.
// Lo que queda fuera de la pista se planta acá y no se mueve; lo que tapa la pista va en datos/puertas.ts con `de: 'alambre'` y sale volando.
import * as THREE from 'three';
import type { Malla, Mat, RGB, V3 } from './geo';

const CANO: RGB = [0.3, 0.31, 0.31], MT: Mat = [0.42, 0.6, 0], HOR: RGB = [0.33, 0.32, 0.3], HM: Mat = [0.9, 0, 0, 0.4];
/** cuánto tapa el tejido en el punto `p` (en metros sobre el paño): rombos de 7 cm que a lo lejos se vuelven un velo parejo */
export const TEJIDO = `float tejido(vec2 p){ vec2 q=vec2(p.x+p.y,p.x-p.y)*10.; vec2 w=fwidth(q),d=abs(fract(q)-.5); vec2 l=smoothstep(.06+w,vec2(.06),.5-d); return mix(max(l.x,l.y),.3,smoothstep(.25,.7,max(w.x,w.y))); }`;

export class Tejido {
  private pos: number[] = []; private uv: number[] = []; private idx: number[] = [];
  pano(a: V3, b: V3, c: V3, d: V3, w: number, h: number, u0 = 0) { const n = this.pos.length / 3; this.pos.push(...a, ...b, ...c, ...d); this.uv.push(u0, 0, u0 + w, 0, u0 + w, h, u0, h); this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  construir(grupo: THREE.Object3D, noche: number): THREE.Mesh | null {
    if (!this.idx.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setIndex(this.idx); g.computeBoundingSphere();
    const k = 0.5 - 0.36 * noche, m = new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * 1.02, k * 1.03), transparent: true, depthWrite: false, forceSinglePass: true, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vTj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTj=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vTj;\n${TEJIDO}`).replace('#include <color_fragment>', 'diffuseColor.a*=tejido(vTj)*.95;'); }; m.customProgramCacheKey = () => 'tejido';
    const M = new THREE.Mesh(g, m); M.name = 'alambrado'; M.matrixAutoUpdate = false; M.renderOrder = 61; grupo.add(M); return M;
  }
}
/** Planta un alambrado por una lista de puntos: postes de hormigón con el codo para adentro, tres alambres de púa y el tejido. `va` dice si un poste entra en ese lugar */
export function alambrado(en: (x: number, z: number) => Malla, T: Tejido, pts: [number, number][], alto: number, rnd: () => number, va: (x: number, z: number) => boolean = () => true, y = 0) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 3)), tx = (bx - ax) / L, tz = (bz - az) / L; let antes: V3 | null = null;
    for (let k = 0; k <= n; k++) { const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n; if (!va(x, z)) { antes = null; continue; }
      const S = en(x, z), inc = (rnd() - 0.5) * 0.09, P: V3 = [x + tx * inc * alto, y + alto, z + tz * inc * alto], C: V3 = [P[0] - tz * 0.42, y + alto + 0.42, P[2] + tx * 0.42]; S.viga([x, y - 0.1, z], P, 0.13, 0.13, HOR, HM); S.viga(P, C, 0.1, 0.1, HOR, HM);
      if (antes) { const w = L / n, A = antes, B: V3 = [x, y, z], a0: V3 = [x - tx * w, y + 0.04, z - tz * w], cae = rnd() < 0.12 ? 0.35 : 0; T.pano(a0, [B[0], y + 0.04, B[2]], [P[0], P[1] - cae, P[2]], [A[0], A[1], A[2]], w, alto, k * w);
        for (const h of [0.98, 0.5]) S.tubo([A[0], y + alto * h, A[2]], [P[0], y + alto * h - (h > 0.9 ? cae : 0), P[2]], 0.02, 0.02, 3, CANO, MT); for (const u of [0.3, 0.65, 1]) S.tubo([A[0] - tz * 0.42 * u, A[1] + 0.42 * u, A[2] + tx * 0.42 * u], [P[0] - tz * 0.42 * u, P[1] + 0.42 * u, P[2] + tx * 0.42 * u], 0.012, 0.012, 3, CANO, MT); }
      antes = P; }
  }
}

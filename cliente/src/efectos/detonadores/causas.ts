// Lo que provoca una SÚPER: algo que se ve venir y que explica la explosión (regla 216). Modelos en coordenadas propias, mirando a +z y apoyados en y = 0.
import * as THREE from 'three';
import { Obra } from '../modelado';
import type { Taller } from './base';

/** camión cisterna sin frenos */
export function camionCisterna(T: Taller) {
  const o = new Obra(), cr = { rug: 0.22, met: 0.85 }, neg = 0x15171a; o.caja(0.9, 0.28, 10.6, 0, 0.95, 0, neg, { rug: 0.7 });
  const tq = new THREE.CylinderGeometry(1.22, 1.22, 7.3, 22, 1, true); tq.rotateX(Math.PI / 2); o.geo(tq, 0, 2.36, -1.35, 0xdfe2e4, { rug: 0.24, met: 0.4 }); for (const s of [-1, 1]) { const c = new THREE.SphereGeometry(1.22, 22, 6, 0, 6.2832, 0, Math.PI / 2); c.scale(1, 0.32, 1); c.rotateX((s * Math.PI) / 2); o.geo(c, 0, 2.36, s > 0 ? 2.3 : -5, 0xdfe2e4, { rug: 0.22, met: 0.5 }); }
  for (const z of [-4.2, -2.6, -1, 0.6]) o.cil(1.26, 1.26, 0.09, 0, 2.36, z, 0xb9bdc0, { rx: Math.PI / 2, seg: 22, ...cr, abierto: true }); for (const x of [-1.25, 1.25]) { o.caja(0.05, 0.34, 7, x, 2.36, -1.35, 0xd3181e, { rug: 0.4 }); o.caja(0.05, 0.6, 3.2, x * 0.92, 0.85, -1.3, 0xc9ccd0, cr); } for (const z of [-3.6, -1.4, 0.8]) o.cil(0.3, 0.3, 0.2, 0, 3.64, z, 0x9a9da0, cr);
  o.caja(2.5, 2.5, 2.1, 0, 2.05, 4.2, 0xd3181e, { rug: 0.28, met: 0.3, caras: { pz: 'cabina', px: 'cabLado', nx: 'cabLado' } }); o.geo(new THREE.CylinderGeometry(0.9, 1.25, 0.7, 4, 1), 0, 3.62, 3.9, 0xd3181e, { ry: Math.PI / 4, rug: 0.3, met: 0.3 }); o.caja(2.5, 0.5, 2.5, 0, 0.75, 4.2, 0x24272a, { rug: 0.6 });
  for (const x of [-1.42, 1.42]) { o.caja(0.18, 0.6, 0.12, x, 2.5, 5.15, neg); o.cil(0.09, 0.09, 2.6, x * 0.75, 2.6, 2.75, 0xc9ccd0, cr); } for (const x of [-0.7, -0.35, 0, 0.35, 0.7]) o.caja(0.16, 0.08, 0.08, x, 3.4, 5.2, 0xffa030, { em: 2.2 }); for (const x of [-0.92, 0.92]) { o.caja(0.44, 0.22, 0.06, x, 0.82, 5.46, 0xfff2d0, { em: 3.4 }); o.caja(0.32, 0.16, 0.06, x, 1, -5.42, 0xff1a10, { em: 1.8 }); }
  for (const z of [4.2, 1.5, 0.35, -3, -4.15]) for (const x of [-1.05, 1.05]) o.rueda(x, 0.52, z, 0.52, 0.36); const m = o.malla(T.mats.base, T.sombras); m.name = 'camion_cisterna'; return m;
}

/** el ferry rápido que cruza el río: dos cascos, 100 m de largo, 27 de manga y 21 de alto. Diseño y nombre propios */
export const FERRY = { largo: 100, manga: 27 };
export function ferry(T: Taller) {
  const o = new Obra(), bajo = !T.sombras, B = { rug: 0.35, met: 0.15 }, BL = 0xdde3e6, AZ = 0x123c70, AM = 0xe0a21c, VID = { rug: 0.08, met: 0.6 }, L2 = FERRY.largo / 2, W = FERRY.manga / 2;
  /** sólido de caras planas entre dos perfiles [x, y] en z0 y z1 */ const loma = (P: [number, number][], Q: [number, number][], z0: number, z1: number, c: number, op: object = B) => { const v: number[] = [], n = P.length, q = (a: number[], b: number[], d: number[], e: number[]) => v.push(...a, ...b, ...d, ...a, ...d, ...e); for (let i = 0; i < n; i++) { const j = (i + 1) % n; q([P[i][0], P[i][1], z0], [P[j][0], P[j][1], z0], [Q[j][0], Q[j][1], z1], [Q[i][0], Q[i][1], z1]); } for (let i = 1; i < n - 1; i++) { v.push(Q[0][0], Q[0][1], z1, Q[i][0], Q[i][1], z1, Q[i + 1][0], Q[i + 1][1], z1, P[0][0], P[0][1], z0, P[i + 1][0], P[i + 1][1], z0, P[i][0], P[i][1], z0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); o.geo(g, 0, 0, 0, c, op); };
  const caja = (x0: number, x1: number, y0: number, y1: number): [number, number][] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  for (const s of [-1, 1]) { const a = s > 0 ? W - 7 : -W, b = s > 0 ? W : -W + 7, c = (a + b) / 2; loma(caja(a, b, -1.5, 5.6), caja(a, b, -1.5, 5.6), -L2, L2 - 26, AZ); loma(caja(a, b, -1.5, 5.6), caja(c - 0.5, c + 0.5, 1.2, 6), L2 - 26, L2, AZ); loma(caja(a - 0.08, b + 0.08, 1.6, 2.3), caja(a - 0.08, b + 0.08, 1.6, 2.3), -L2, L2 - 26, AM); loma(caja(a - 0.08, b + 0.08, 1.6, 2.3), caja(c - 0.5, c + 0.5, 3, 3.5), L2 - 26, L2 - 1, AM); }
  // cubierta de autos, con la visera de proa caída hacia adelante
  loma(caja(-W, W, 5.4, 10.6), caja(-W, W, 5.4, 10.6), -L2, L2 - 24, BL); loma(caja(-W, W, 5.4, 10.6), caja(-5, 5, 6, 8.4), L2 - 24, L2 - 4, BL); loma(caja(-W + 1, W - 1, 10.6, 14.6), caja(-W + 1, W - 1, 10.6, 14.6), -L2 + 8, L2 - 30, BL); loma(caja(-W + 1, W - 1, 10.6, 14.6), caja(-8, 8, 10.2, 10.8), L2 - 30, L2 - 16, BL);
  loma(caja(-9, 9, 14.6, 17.4), caja(-9, 9, 14.6, 17.4), -6, 14, BL); loma(caja(-9, 9, 14.6, 17.4), caja(-6.5, 6.5, 14.6, 14.9), 14, 21, 0x223038, VID); loma(caja(-9.3, 9.3, 17.3, 17.8), caja(-8.4, 8.4, 17.3, 17.8), -7, 17, AZ); // puente de mando
  for (const s of [-1, 1]) { o.caja(0.12, 1.5, L2 * 2 - 36, s * (W - 0.96), 12.7, -10, 0x1d2c34, VID); for (let z = -L2 + 12; z < L2 - 32; z += bajo ? 8 : 4) o.caja(0.16, 1.7, 0.35, s * (W - 0.94), 12.7, z, BL, B); o.caja(0.12, 1, L2 * 2 - 30, s * (W + 0.02), 8.6, -12, 0x1d2c34, VID); o.caja(0.14, 0.5, L2 * 2 - 24, s * (W + 0.02), 6.5, -12, AZ, B); for (let z = -L2 + 9; z < L2 - 27; z += bajo ? 12 : 6) o.caja(0.18, 1.1, 0.5, s * (W + 0.02), 8.6, z, BL, B);
    loma(caja(s * 7 - 1.6, s * 7 + 1.6, 14.6, 20), caja(s * 7 - 1.4, s * 7 + 1.4, 14.6, 15.2), -24, -14, AZ); o.caja(3.3, 0.7, 2, s * 7, 19.2, -23.2, AM, B); for (const z of [-32, -38, 2]) o.geo(new THREE.CapsuleGeometry(0.8, 3.2, 3, 8), s * (W - 2.6), 15.5, z, 0xd8541c, { rx: Math.PI / 2, rug: 0.5 }); }
  o.caja(0.3, 4.5, 0.3, 0, 20, 4, 0xc9ccd0, B); o.caja(3.6, 0.25, 0.4, 0, 21.4, 4, 0xe8e8e8, B); o.geo(new THREE.SphereGeometry(0.9, 10, 8), 0, 19.2, 0, 0xe8e8e8, B); for (const x of [-3.6, 3.6]) o.caja(0.8, 0.5, 0.3, x, 8.8, L2 - 7.6, 0xfff2d0, { em: 4 }); o.caja(0.5, 0.5, 0.3, -9, 16.9, 14.2, 0xff2a18, { em: 3 }); o.caja(0.5, 0.5, 0.3, 9, 16.9, 14.2, 0x2aff60, { em: 3 });
  const m = o.malla(T.mats.base, T.sombras); m.name = 'ferry'; return m;
}

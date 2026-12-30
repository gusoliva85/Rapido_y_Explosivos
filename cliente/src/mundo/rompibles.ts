// Mesas, puestos y cajones que el auto se lleva puestos. Sirve para cualquier mapa: el lugar los planta con `poner` y listo.
// No tienen colisión dura: se atraviesan, saltan en pedazos, sacan un poquito de velocidad y vuelven a estar enteros en la vuelta siguiente.
// Cada zona es una sola malla (un dibujo) y los pedazos vuelan en la placa de video: no hay nada que calcular por cuadro. Es sólo de este lado: por la red no viaja nada.
import * as THREE from 'three';
import { Malla, az, type Mat, type RGB, type V3 } from './geo';
import { materialSolido, type Uniformes } from './materiales';
import { ROMPIBLES, toca, type TipoRompible } from './rompibles-tipos';

const TOPE = 40 /* puestos por zona: cada uno es un vec4 de uniforme */, ZONA = 170, HIERRO: RGB = [0.05, 0.052, 0.056], MADERA: RGB = [0.27, 0.14, 0.06], BLA: RGB = [0.62, 0.61, 0.57], MT: Mat = [0.45, 0.5, 0], PI: Mat = [0.5, 0, 0], LONA: Mat = [0.85, 0, 0, 0.6], MA: Mat = [0.8, 0, 0];
/** colores de toldos y sombrillas, siempre con blanco */
const TOLDOS: RGB[] = [[0.6, 0.03, 0.03], [0.03, 0.26, 0.55], [0.03, 0.32, 0.13], [0.72, 0.36, 0.02]];
interface Item { t: TipoRompible; x: number; y: number; z: number; ru: number; zona: Zona; i: number; roto: number }
interface Zona { x: number; z: number; r: number; S: Malla; piv: number[]; n: number; u: THREE.Vector4[]; m: THREE.Mesh | null; /** ruta de una SÚPER: hasta que no se abre, no están */ ruta: string }
export interface GolpeRompible { t: TipoRompible; x: number; y: number; z: number; /** por cuánto se multiplica la velocidad */ factor: number; ruido: [string, number] }

/** tiro libre con un pique y algo de roce, resuelto con cuentas: mismo resultado a cualquier cantidad de cuadros por segundo */
const VUELO = `
{ vec4 roto=uRoto[int(floor(aPiv.w))]; if(roto.x>=0.){ float se=fract(aPiv.w); vec3 rn=fract(sin(vec3(se*127.1+roto.w,se*311.7+roto.w*2.,se*74.7+roto.w*3.))*43758.5453); float tq=max(uTiempo-roto.x,0.);
 vec3 v0=vec3(roto.y,0.,roto.z)*(.3+.75*rn.x)+vec3(rn.y-.5,0.,rn.z-.5)*9.; v0.y=2.5+7.5*rn.z; float h0=max(aPiv.y-uPiso-.1,0.),tc=(v0.y+sqrt(v0.y*v0.y+44.*h0))/22.,ta=min(tq,tc),tb=max(tq-tc,0.);
 float vb=(22.*tc-v0.y)*.32,y=tb>0.?max(vb*tb-11.*tb*tb,0.)-h0:v0.y*ta-11.*ta*ta; float roce=ta+(1.-exp(-2.6*tb))*.3; vec3 ej=normalize(rn-.5+vec3(.01)); float an=(4.+13.*rn.y)*(ta+(1.-exp(-3.*tb))*.25),co=cos(an),se2=sin(an);
 vec3 q=position-aPiv.xyz; q=q*co+cross(ej,q)*se2+ej*dot(ej,q)*(1.-co); transformed=aPiv.xyz+q+vec3(v0.x*roce,y,v0.z*roce);
 #ifdef GIRA
 objectNormal=objectNormal*co+cross(ej,objectNormal)*se2+ej*dot(ej,objectNormal)*(1.-co);
 #endif
} }`;
const PARS = `attribute vec4 aPiv; uniform vec4 uRoto[${TOPE}]; uniform float uPiso;\n`;

export class Rompibles {
  items: Item[] = []; private zonas: Zona[] = []; private U: Uniformes | null = null;
  /** planta un puesto apoyado en (x,y,z) mirando a `ru`. `k`: variante de color. `ruta`: si recién aparecen cuando una SÚPER abre ese camino */
  poner(t: TipoRompible, x: number, y: number, z: number, ru: number, k = 0, ruta = '') {
    let Z = this.zonas.find((q) => q.n < TOPE && q.ruta === ruta && Math.hypot(q.x - x, q.z - z) < ZONA && Math.abs(q.u[0].y - y) < 1.5); if (!Z) this.zonas.push((Z = { x, z, r: 0, S: new Malla(), piv: [], n: 0, u: Array.from({ length: TOPE }, () => new THREE.Vector4(-1, y, 0, 0)), m: null, ruta }));
    const i = Z.n++; this.armar(Z, t, x, y, z, ru, k, i); this.items.push({ t, x, y, z, ru, zona: Z, i, roto: -1 });
  }
  private armar(Z: Zona, t: TipoRompible, x: number, y: number, z: number, ru: number, k: number, i: number) {
    const S = Z.S, s = Math.sin(ru), c = Math.cos(ru), P = (u: number, h: number, w: number): V3 => [x + c * u + s * w, y + h, z - s * u + c * w]; let n = 0;
    /** todo lo que dibuja `f` vuela junto, girando alrededor de su centro */
    const pieza = (f: () => void) => { const a = S.n; f(); const b = S.n; let X = 0, Y = 0, W = 0; for (let v = a; v < b; v++) { X += S.pos[v * 3]; Y += S.pos[v * 3 + 1]; W += S.pos[v * 3 + 2]; } const m = b - a || 1, g = i + 0.02 + 0.96 * az(i * 31 + n++, Math.round(x * 3)); for (let v = a; v < b; v++) Z.piv.push(X / m, Y / m, W / m, g); };
    const caja = (u: number, h: number, w: number, a: number, al: number, l: number, col: RGB, m: Mat = PI, r = 0) => S.caja(...P(u, h, w), a, al, l, ru + r, col, m, true), dos = (a: V3, b: V3, d: V3, e: V3, col: RGB, m: Mat) => { S.quad(a, b, d, e, col, m); S.quad(b, a, e, d, col, m); }, T = TOLDOS[k % TOLDOS.length];
    const silla = (u: number, w: number, r: number) => { const q = Math.sin(r), o = Math.cos(r), A = (a: number, b: number): [number, number] => [u + o * a + q * b, w - q * a + o * b]; pieza(() => { const [a, b] = A(0, 0); caja(a, 0.42, b, 0.44, 0.06, 0.44, MADERA, PI, r); for (const [e, f] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) { const [g, h] = A(e, f); caja(g, 0, h, 0.045, 0.42, 0.045, HIERRO, MT, r); } }); pieza(() => { const [a, b] = A(0, -0.21); caja(a, 0.48, b, 0.44, 0.45, 0.05, T, PI, r); }); };
    if (t === 'mesa') {
      pieza(() => { S.tubo(P(0, 0.72, 0), P(0, 0.77, 0), 0.5, 0.5, 10, BLA, PI, true); S.tubo(P(0, 0.77, 0), P(0, 0.72, 0), 0.5, 0.5, 10, BLA, PI, true); }); pieza(() => { S.tubo(P(0, 0.05, 0), P(0, 0.72, 0), 0.045, 0.045, 5, HIERRO, MT); S.tubo(P(0, 0, 0), P(0, 0.06, 0), 0.3, 0.26, 8, HIERRO, MT, true); }); pieza(() => S.tubo(P(0, 0.77, 0), P(0, 2.75, 0), 0.03, 0.03, 5, BLA, MT));
      for (let g = 0; g < 4; g++) pieza(() => { for (let j = 0; j < 2; j++) { const a = ((g * 2 + j) / 8) * 6.2832, b = a + 6.2832 / 8, p = (e: number, R: number, h: number) => P(Math.sin(e) * R, h, Math.cos(e) * R), col = j ? T : BLA; dos(p(a, 1.45, 2.05), p(b, 1.45, 2.05), p(b, 0.02, 2.72), p(a, 0.02, 2.72), col, LONA); dos(p(a, 1.45, 1.85), p(b, 1.45, 1.85), p(b, 1.45, 2.05), p(a, 1.45, 2.05), col, LONA); } });
      for (let g = 0; g < 3; g++) { const a = g * 2.094 + 0.5; silla(Math.sin(a) * 0.86, Math.cos(a) * 0.86, a + Math.PI); } for (let g = 0; g < 3; g++) pieza(() => { const a = g * 2.1; S.tubo(P(Math.sin(a) * 0.27, 0.77, Math.cos(a) * 0.27), P(Math.sin(a) * 0.27, 0.9 + (g === 1 ? 0.16 : 0), Math.cos(a) * 0.27), 0.05, 0.035, 5, g === 1 ? [0.03, 0.2, 0.06] : BLA, [0.2, 0, 0], true); });
    } else if (t === 'flores') {
      for (let e = 0; e < 3; e++) pieza(() => caja(0, 0, 0.5 - e * 0.5, 2.9, 0.28 + e * 0.32, 0.46, [0.04, 0.16, 0.09])); const F: RGB[] = [[0.85, 0.04, 0.1], [0.95, 0.55, 0.02], [0.85, 0.2, 0.55], [0.9, 0.88, 0.8], [0.4, 0.1, 0.65], [0.9, 0.78, 0.05]];
      for (let e = 0; e < 3; e++) for (let g = 0; g < 7; g++) { const u = -1.25 + g * 0.42, h = 0.28 + e * 0.32, w = 0.5 - e * 0.5, col = F[(g * 2 + e * 3 + k) % 6]; pieza(() => { S.tubo(P(u, h, w), P(u, h + 0.24, w), 0.1, 0.14, 5, [0.3, 0.32, 0.33], MT); const p = (a: number, R: number, y1: number) => P(u + Math.sin(a) * R, y1, w + Math.cos(a) * R); for (let j = 0; j < 5; j++) { const a = j * 1.2566, b = a + 1.2566; S.quad(p(a, 0.24, h + 0.42), p(b, 0.24, h + 0.42), P(u, h + 0.62, w), P(u, h + 0.62, w), col, MA); S.quad(p(b, 0.12, h + 0.24), p(a, 0.12, h + 0.24), p(a, 0.24, h + 0.42), p(b, 0.24, h + 0.42), [0.04, 0.22, 0.05], MA); } }); if (g % 2 === e % 2) pieza(() => { const p = P(u + 0.1, h + 0.66, w + 0.08); S.caja(p[0], p[1], p[2], 0.13, 0.13, 0.13, g, col, MA, true); }); }
      for (const u of [-1.45, 1.45]) pieza(() => { for (const w of [-0.72, 0.8]) S.tubo(P(u, 0, w), P(u, w > 0 ? 2.1 : 2.6, w), 0.035, 0.035, 5, BLA, MT); }); for (let g = 0; g < 4; g++) pieza(() => { for (let j = 0; j < 2; j++) { const a = -1.6 + (g * 2 + j) * 0.4, b = a + 0.4, col = j ? T : BLA; dos(P(a, 2.08, 1.05), P(b, 2.08, 1.05), P(b, 2.62, -0.85), P(a, 2.62, -0.85), col, LONA); dos(P(a, 1.86, 1.05), P(b, 1.86, 1.05), P(b, 2.08, 1.05), P(a, 2.08, 1.05), col, LONA); } });
    } else if (t === 'diarios') {
      const V: RGB = [0.03, 0.2, 0.1]; pieza(() => caja(0, 0, 0.15, 2.6, 0.85, 0.8, V)); pieza(() => caja(0, 0, -0.62, 2.8, 2.5, 0.1, V)); for (const u of [-1.38, 1.38]) pieza(() => caja(u, 0, -0.1, 0.09, 2.5, 1.1, V)); pieza(() => { caja(0, 2.5, 0, 3.1, 0.12, 1.7, [0.7, 0.45, 0.03]); caja(0, 2.62, 0, 2.2, 0.3, 0.9, V); });
      const R: RGB[] = [[0.7, 0.05, 0.05], [0.05, 0.2, 0.6], [0.85, 0.6, 0.04], [0.1, 0.45, 0.2], [0.75, 0.73, 0.68], [0.5, 0.08, 0.45]]; for (let e = 0; e < 2; e++) for (let g = 0; g < 7; g++) pieza(() => { const u = -1.14 + g * 0.38, q = R[(g + e * 2 + k) % 6]; dos(P(u - 0.16, 1.15 + e * 0.62, -0.54), P(u + 0.16, 1.15 + e * 0.62, -0.54), P(u + 0.16, 1.68 + e * 0.62, -0.56), P(u - 0.16, 1.68 + e * 0.62, -0.56), q, MA); }); // revistas colgadas
      for (let g = 0; g < 5; g++) for (let j = 0; j < 3; j++) pieza(() => caja(-1 + g * 0.5, 0.85 + j * 0.05, 0.2, 0.36, 0.045, 0.5, j === 2 ? R[(g * 3 + 1 + k) % 6] : BLA, MA, (j - 1) * 0.12)); // pilas de diarios
    } else if (t === 'cajones') {
      const W: RGB = [0.42, 0.27, 0.12], F: RGB[] = [[0.9, 0.36, 0.02], [0.75, 0.04, 0.03], [0.16, 0.5, 0.05], [0.92, 0.75, 0.06]]; for (const [u, h, w, q] of [[-0.48, 0, 0, 0], [0.48, 0, 0.02, 1], [-0.42, 0.34, -0.02, 2], [0.5, 0.34, 0, 3]] as const) { const col = F[(q + k) % 4]; pieza(() => { caja(u, h, w, 0.86, 0.05, 0.6, W, MA); for (const e of [-0.28, 0.28]) for (const g of [0.06, 0.19]) caja(u, h + g, w + e, 0.86, 0.1, 0.03, W, MA); for (const e of [-0.41, 0.41]) caja(u + e, h, w, 0.04, 0.32, 0.6, W, MA); });
        if (h) for (let g = 0; g < 8; g++) pieza(() => { const p = P(u - 0.3 + (g % 4) * 0.2, h + 0.32, w + (g > 3 ? 0.13 : -0.13)), r = 0.11, o = 5; for (let j = 0; j < o; j++) { const a = (j / o) * 6.2832, b = ((j + 1) / o) * 6.2832, e = (an: number): V3 => [p[0] + Math.sin(an) * r, p[1], p[2] + Math.cos(an) * r]; S.quad(e(a), e(b), [p[0], p[1] + r, p[2]], [p[0], p[1] + r, p[2]], col, MA); S.quad(e(b), e(a), [p[0], p[1] - r, p[2]], [p[0], p[1] - r, p[2]], col, MA); } }); }
    } else if (t === 'sillon') { // silla de gala: patas y marco dorados, tapizado; lleva la luz de la sala encima
      const O: RGB = [0.55, 0.31, 0.08], F: RGB = ([[0.5, 0.42, 0.28], [0.36, 0.02, 0.04], [0.05, 0.1, 0.24]] as RGB[])[k % 3], mo: Mat = [0.4, 0.3, 0.1], mt: Mat = [0.9, 0, 0.12]; pieza(() => { caja(0, 0.4, 0, 0.56, 0.12, 0.54, F, mt); caja(0, 0.35, 0, 0.6, 0.06, 0.58, O, mo); for (const e of [-0.25, 0.25]) for (const f of [-0.24, 0.24]) caja(e, 0, f, 0.055, 0.36, 0.055, O, mo); });
      pieza(() => { caja(0, 0.5, -0.27, 0.46, 0.55, 0.07, F, mt); for (const e of [-0.27, 0.27]) caja(e, 0.36, -0.28, 0.06, 0.76, 0.07, O, mo); caja(0, 1.04, -0.28, 0.6, 0.09, 0.08, O, mo); }); if (k % 2) for (const e of [-0.29, 0.29]) pieza(() => { caja(e, 0.68, 0, 0.06, 0.05, 0.5, O, mo); caja(e, 0.46, 0.2, 0.05, 0.24, 0.05, O, mo); });
    } else if (t === 'mesita') { // mesa de arrimo con velador y papeles
      const O: RGB = [0.5, 0.28, 0.07], C: RGB = [0.13, 0.045, 0.016], mo: Mat = [0.4, 0.3, 0.1]; pieza(() => { S.tubo(P(0, 0.66, 0), P(0, 0.72, 0), 0.46, 0.46, 12, C, [0.3, 0.05, 0.08], true); S.tubo(P(0, 0.72, 0), P(0, 0.66, 0), 0.46, 0.46, 12, O, mo, true); }); pieza(() => { S.tubo(P(0, 0.05, 0), P(0, 0.66, 0), 0.05, 0.06, 6, O, mo); for (let g = 0; g < 3; g++) { const a = g * 2.094; S.tubo(P(0, 0.2, 0), P(Math.sin(a) * 0.32, 0.02, Math.cos(a) * 0.32), 0.035, 0.03, 4, O, mo); } });
      pieza(() => { S.tubo(P(0.1, 0.72, 0), P(0.1, 1, 0), 0.09, 0.03, 7, O, mo); S.tubo(P(0.1, 0.98, 0), P(0.1, 1.24, 0), 0.2, 0.12, 9, [1, 0.8, 0.52], [0.9, 0, 0.3], true); }); for (let g = 0; g < 4; g++) pieza(() => caja(-0.18 + g * 0.03, 0.73 + g * 0.008, 0.12 - g * 0.05, 0.21, 0.006, 0.3, BLA, [0.9, 0, 0.1], g * 0.3));
    } else if (t === 'libros') { const R: RGB[] = [[0.2, 0.012, 0.025], [0.03, 0.06, 0.2], [0.035, 0.13, 0.06], [0.45, 0.26, 0.06]]; for (let g = 0; g < 7; g++) pieza(() => { const e = g < 4 ? 0 : 0.42, h = g < 4 ? g : g - 4; caja(e - 0.2 + az(i + g, 5) * 0.06, h * 0.075, az(i + g, 9) * 0.08, 0.26, 0.07, 0.36, R[(g + k) % 4], [0.6, 0, 0.07], az(i * 3 + g, 7) * 0.9); }); for (let g = 0; g < 3; g++) pieza(() => caja(az(i + g, 11) - 0.5, 0.31, az(i + g, 13) * 0.3, 0.21, 0.006, 0.3, BLA, [0.9, 0, 0.1], g));
    } else if (t === 'banco') { // de andén: listones de madera sobre dos pies de fundición
      for (const u of [-0.8, 0.8]) pieza(() => { caja(u, 0, 0, 0.07, 0.42, 0.5, HIERRO, MT); caja(u, 0.42, -0.24, 0.07, 0.48, 0.07, HIERRO, MT); }); for (let g = 0; g < 4; g++) pieza(() => caja(0, 0.43, -0.16 + g * 0.13, 2.05, 0.04, 0.1, MADERA)); for (let g = 0; g < 3; g++) pieza(() => caja(0, 0.54 + g * 0.13, -0.27, 2.05, 0.1, 0.035, MADERA));
    } else if (t === 'valija') { const C: RGB = ([[0.3, 0.05, 0.04], [0.04, 0.1, 0.24], [0.26, 0.13, 0.05], [0.05, 0.055, 0.06], [0.08, 0.26, 0.2]] as RGB[])[k % 5], ac = k % 2 ? 0.36 : 0; // parada o volcada; al pegarle se abre en dos y salta la ropa
      if (ac) { pieza(() => caja(0, 0, 0, 0.72, 0.15, 0.48, C)); pieza(() => caja(0, 0.15, 0, 0.72, 0.13, 0.48, C)); } else { pieza(() => caja(0, 0.05, -0.07, 0.5, 0.7, 0.14, C)); pieza(() => caja(0, 0.05, 0.07, 0.5, 0.7, 0.14, C)); pieza(() => { for (const u of [-0.14, 0.14]) caja(u, 0.75, 0, 0.025, 0.28, 0.025, HIERRO, MT); caja(0, 1.01, 0, 0.3, 0.03, 0.03, HIERRO, MT); }); } for (let g = 0; g < 3; g++) pieza(() => caja((g - 1) * 0.12, 0.1 + g * 0.03, 0, 0.3, 0.03, 0.1, [BLA, TOLDOS[g], [0.6, 0.5, 0.2] as RGB][g], LONA, g));
    } else if (t === 'cesto') { pieza(() => { S.tubo(P(0, 0, 0), P(0, 0.85, 0), 0.24, 0.29, 10, [0.05, 0.13, 0.09], MT); S.tubo(P(0, 0.72, 0), P(0, 0.71, 0), 0.27, 0.02, 10, [0.02, 0.02, 0.02], MA, true); }); pieza(() => S.tubo(P(0, 0.85, 0), P(0, 0.93, 0), 0.31, 0.24, 10, HIERRO, MT, true)); for (let g = 0; g < 4; g++) pieza(() => caja((g - 1.5) * 0.07, 0.74, 0.03 * g, 0.16, 0.12, 0.14, g % 2 ? BLA : TOLDOS[g % 4], MA, g));
    } else if (t === 'molinete') { const A: RGB = [0.5, 0.52, 0.54]; pieza(() => caja(0, 0, 0.42, 0.32, 0.96, 0.74, A, MT)); pieza(() => caja(0, 0, -0.42, 0.32, 0.96, 0.74, A, MT)); pieza(() => caja(0, 0.96, 0, 0.35, 0.07, 1.62, [0.08, 0.22, 0.5], MT)); for (const a of [0.4, 2.5, 4.6]) pieza(() => S.tubo(P(0.16, 0.72, 0), P(0.66, 0.72 + Math.sin(a) * 0.3, Math.cos(a) * 0.3), 0.025, 0.025, 4, [0.6, 0.6, 0.6], MT)); pieza(() => caja(0, 0.74, 0.81, 0.2, 0.16, 0.03, k % 3 ? [0.1, 1, 0.35] : [1, 0.08, 0.04], [0.4, 0, 0.5]));
    } else { for (const g of [-1, 1]) pieza(() => { const N: RGB = [0.03, 0.035, 0.03], a = P(-0.34, 0, g * 0.3), b = P(0.34, 0, g * 0.3), d = P(0.34, 1.15, g * 0.03), e = P(-0.34, 1.15, g * 0.03); dos(a, b, d, e, MADERA, MA); const I = (u: number, h: number): V3 => P(u, h, g * (0.312 - 0.235 * h)); const cara = (u0: number, u1: number, h0: number, h1: number, col: RGB, m: Mat) => (g > 0 ? S.quad(I(u0, h0), I(u1, h0), I(u1, h1), I(u0, h1), col, m) : S.quad(I(u1, h0), I(u0, h0), I(u0, h1), I(u1, h1), col, m)); cara(-0.29, 0.29, 0.2, 1.08, N, MA); for (let j = 0; j < 4; j++) { const u = 0.13 + az(i * 9 + j, 3) * 0.1; const q = (v: number): V3 => { const p = I(v, 0.34 + j * 0.17), f = g * 0.012; return [p[0] + s * f, p[1], p[2] + c * f]; }, o = (v: number): V3 => { const p = q(v); return [p[0], p[1] + 0.07, p[2]]; }, col: RGB = j === 3 ? [0.9, 0.6, 0.05] : BLA; if (g > 0) S.quad(q(-u), q(u), o(u), o(-u), col, MA); else S.quad(q(u), q(-u), o(-u), o(u), col, MA); } }); }
  }
  /** arma las mallas: se llama una vez, cuando todos los lugares ya plantaron lo suyo */
  construir(U: Uniformes, grupo: THREE.Object3D, bajo: boolean) {
    this.U = U; for (const Z of this.zonas) {
      const g = Z.S.geometria(); g.setAttribute('aPiv', new THREE.Float32BufferAttribute(Z.piv, 4)); const b = g.boundingSphere!; Z.x = b.center.x; Z.z = b.center.z; Z.r = b.radius; b.radius += 25; // los pedazos vuelan más allá
      const un = { uRoto: { value: Z.u }, uPiso: { value: Z.u[0].y }, uTiempo: U.uTiempo }, meter = (m: THREE.Material, clave: string, gira: boolean) => { const antes = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { antes.call(m, s, r); Object.assign(s.uniforms, un); s.vertexShader = (gira ? '#define GIRA\n' : 'uniform float uTiempo;\n') + PARS + (gira ? s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 romT=position;\n' + VUELO.replaceAll('transformed', 'romT')).replace('#include <begin_vertex>', 'vec3 transformed=romT;') : s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VUELO)); }; m.customProgramCacheKey = () => clave; return m; };
      for (const v of Z.u) v.set(-1, 0, 0, 0); const mat = meter(materialSolido(U, bajo), 'rompible' + bajo, true), m = (Z.m = new THREE.Mesh(g, mat)); if (!bajo) m.customDepthMaterial = meter(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), 'rompible_sombra', false); m.castShadow = !bajo; m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'rompibles'; grupo.add(m); Z.S = new Malla(); Z.piv = [];
    }
  }
  private g: GolpeRompible = { t: 'mesa', x: 0, y: 0, z: 0, factor: 1, ruido: ['golpe', 0.4] };
  /** Se fija si un auto se llevó algo puesto y lo hace saltar. Devuelve el golpe (el mismo objeto siempre: leerlo en el momento) o nada. */
  tocar(e: { x: number; y: number; z: number; vx: number; vz: number; rumbo: number }): GolpeRompible | null {
    if (!this.U) return null; let g: GolpeRompible | null = null; for (const Z of this.zonas) { if (Z.ruta && !this.abiertas.has(Z.ruta)) continue; if (Math.hypot(e.x - Z.x, e.z - Z.z) > Z.r + 6 || Math.hypot(e.vx, e.vz) < 2) continue;
      for (const q of this.items) { if (q.zona !== Z || q.roto >= 0 || Math.abs(e.y - q.y) > 2.5 || !toca(q.t, q.x, q.z, q.ru, e.x, e.z, e.rumbo)) continue; q.roto = this.U.uTiempo.value; Z.u[q.i].set(q.roto, e.vx, e.vz, (q.i * 1.37) % 6); const R = ROMPIBLES[q.t]; if (!g) { g = this.g; g.factor = 1; } g.factor *= 1 - R.frena; g.t = q.t; g.x = q.x; g.y = q.y + 0.8; g.z = q.z; g.ruido = R.ruido; } }
    return g;
  }
  /** vuelven a estar enteros cuando nadie mira: lejos de la cámara y después de un rato */
  actualizar(x: number, z: number) {
    if (!this.U) return; const t = this.U.uTiempo.value; for (const Z of this.zonas) { const d = Math.hypot(x - Z.x, z - Z.z) - Z.r; Z.m!.visible = d < 230 && (!Z.ruta || this.abiertas.has(Z.ruta)); if (d < 260) continue; for (const q of this.items) if (q.zona === Z && q.roto >= 0 && t - q.roto > 12) this.sanar(q); }
  }
  /** los que dependen de una SÚPER aparecen con ella */ private abiertas = new Set<string>();
  abrir(ruta: string, si: boolean) { if (si) this.abiertas.add(ruta); else this.abiertas.delete(ruta); }
  private sanar(q: Item) { q.roto = -1; q.zona.u[q.i].set(-1, 0, 0, 0); }
  reiniciar() { this.abiertas.clear(); for (const q of this.items) this.sanar(q); }
}

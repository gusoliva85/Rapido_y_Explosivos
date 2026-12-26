// Dibujante de láminas: toma un OBJ del Realistic Car Pack y lo entinta en tonos planos, como una serigrafía.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
export const COLOR = { rojo: '#e2261b', rojoHondo: '#a81410', granate: '#5e0d10', tinta: '#0c1218', hueso: '#fbf1dc', celeste: '#7cc8ea', oro: '#ffc23a', naranja: '#ff7a1c' };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** tonos de sombra a luz por material */
const TONOS = {
  carroceria: ['#0e3850', '#2279a8', '#7cc8ea', '#d9f3fb'], negro: ['#06090d', '#0c1218', '#1b2731', '#33434f'], gris: ['#1a232b', '#4c5a64', '#93a1a8', '#d5dcdc'],
  vidrio: ['#070c11', '#0f1a22', '#27404f', '#5d8ea3'], faro: ['#ffc23a', '#ffe9a6', '#fffbe9', '#fffbe9'], trasera: ['#a81410', '#e2261b', '#ff5a3c', '#ff5a3c'],
};
const CLAVE = { Black: 'negro', Grey: 'gris', Windows: 'vidrio', Headlights: 'faro', TailLights: 'trasera' };
const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const uni = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, pto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Devuelve un PNG con transparencia. ojo/mira en metros del modelo (frente = +z); inclinar en radianes. */
export async function entintarAuto({ modelo = 'SportsCar2', ancho = 1200, alto = 800, ojo = [2.4, 0.55, 5.2], mira = [0, 0.55, 0], fov = 34, inclinar = 0, luz = [-0.55, 0.75, 0.35], giroRuedas = 0 } = {}) {
  const ruta = fileURLToPath(new URL(`../assets/Realistic Car Pack - Nov 2018/OBJ/${modelo}.obj`, import.meta.url));
  const V = [], T = []; let mat = '', obj = '';
  for (const l of readFileSync(ruta, 'utf8').split('\n')) {
    const p = l.trim().split(/\s+/);
    if (p[0] === 'v') V.push(p.slice(1, 4).map(Number)); else if (p[0] === 'usemtl') mat = p[1]; else if (p[0] === 'o') obj = p[1];
    else if (p[0] === 'f') { const i = p.slice(1).map((s) => parseInt(s) - 1); for (let k = 1; k + 1 < i.length; k++) T.push([i[0], i[k], i[k + 1], mat, obj]); }
  }
  if (giroRuedas) for (const lado of ['FrontLeft', 'FrontRight']) {
    const ids = [...new Set(T.filter((t) => t[4].includes(lado)).flatMap((t) => t.slice(0, 3)))]; const m = [0, 2].map((e) => (Math.min(...ids.map((i) => V[i][e])) + Math.max(...ids.map((i) => V[i][e]))) / 2);
    const c = Math.cos(giroRuedas), s = Math.sin(giroRuedas); for (const i of ids) { const x = V[i][0] - m[0], z = V[i][2] - m[1]; V[i] = [m[0] + x * c + z * s, V[i][1], m[1] - x * s + z * c]; }
  }
  const E = 3, W = ancho * E, H = alto * E, f = H / 2 / Math.tan((fov * Math.PI) / 360);
  const z = uni(resta(ojo, mira)), x0 = uni(cruz([0, 1, 0], z)), y0 = cruz(z, x0), ci = Math.cos(inclinar), si = Math.sin(inclinar);
  const x = x0.map((v, i) => v * ci + y0[i] * si), y = y0.map((v, i) => v * ci - x0[i] * si), L = uni(luz);
  const P = V.map((v) => { const d = resta(v, ojo), q = -pto(d, z); return [W / 2 + (pto(d, x) * f) / q, H / 2 - (pto(d, y) * f) / q, 1 / q]; });
  const prof = new Float32Array(W * H), img = Buffer.alloc(W * H * 4);
  for (const [a, b, c, m] of T) {
    const A = P[a], B = P[b], C = P[c]; let n = uni(cruz(resta(V[b], V[a]), resta(V[c], V[a]))); const medio = [0, 1, 2].map((i) => (V[a][i] + V[b][i] + V[c][i]) / 3), vis = uni(resta(ojo, medio));
    if (pto(n, vis) < 0) n = n.map((v) => -v);
    const dif = pto(n, L), refl = uni(L.map((v, i) => v + vis[i])), brillo = Math.max(0, pto(n, refl)) ** 24, t = TONOS[CLAVE[m] ?? 'carroceria'];
    const nivel = dif * 0.62 + n[1] * 0.2 + brillo * 0.5, col = rgb(t[nivel > 0.74 ? 3 : nivel > 0.34 ? 2 : nivel > -0.02 ? 1 : 0]);
    const area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(area) < 1e-6) continue;
    const xi = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), xf = Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], C[0]))), yi = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), yf = Math.min(H - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
    for (let j = yi; j <= yf; j++) for (let i = xi; i <= xf; i++) {
      const u = ((B[0] - i) * (C[1] - j) - (B[1] - j) * (C[0] - i)) / area, v = ((C[0] - i) * (A[1] - j) - (C[1] - j) * (A[0] - i)) / area, w = 1 - u - v; if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
      const q = u * A[2] + v * B[2] + w * C[2], k = j * W + i; if (q <= prof[k]) continue; prof[k] = q; img[k * 4] = col[0]; img[k * 4 + 1] = col[1]; img[k * 4 + 2] = col[2]; img[k * 4 + 3] = 255;
    }
  }
  return sharp(img, { raw: { width: W, height: H, channels: 4 } }).resize(ancho, alto, { kernel: 'lanczos3' }).png().toBuffer();
}

/** azar fijo: la lámina sale siempre igual */
export const azar = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
/** estrella de explosión irregular */
export function estallido(cx, cy, r, puntas, semilla, hueco = 0.62) {
  const a = azar(semilla); let d = '';
  for (let i = 0; i < puntas * 2; i++) { const t = (i / (puntas * 2)) * Math.PI * 2, R = i % 2 ? r * hueco * (0.85 + a() * 0.3) : r * (0.78 + a() * 0.44); d += `${i ? 'L' : 'M'}${(cx + Math.cos(t) * R).toFixed(1)} ${(cy + Math.sin(t) * R).toFixed(1)}`; }
  return d + 'Z';
}
/** nube de humo: círculos encimados */
export function nube(cx, cy, r, n, semilla) { const a = azar(semilla); let s = ''; for (let i = 0; i < n; i++) { const t = a() * 6.28, d = r * (0.35 + a() * 0.6); s += `<circle cx="${(cx + Math.cos(t) * d).toFixed(0)}" cy="${(cy + Math.sin(t) * d * 0.8).toFixed(0)}" r="${(r * (0.3 + a() * 0.32)).toFixed(0)}"/>`; } return s; }
/** Obelisco con base en (0,0) y alto h; cara de luz a la izquierda */
export function obelisco(h, luz = COLOR.hueso, sombra = '#c9a98a', detalle = '#5e0d10') {
  const b = h * 0.066, t = h * 0.045, p = h * 0.94; return `<path fill="${luz}" d="M${-b} 0L${-t} ${-p}L0 ${-h}L${t} ${-p}L${b} 0Z"/><path fill="${sombra}" d="M${b * 0.28} 0L${t * 0.28} ${-p}L0 ${-h}L${t} ${-p}L${b} 0Z"/><path fill="${detalle}" d="M${-t * 0.5} ${-p + h * 0.018}h${t * 0.42}v${h * 0.02}h${-t * 0.42}zM${t * 0.45} ${-p + h * 0.018}h${t * 0.3}v${h * 0.02}h${-t * 0.3}z"/>`;
}

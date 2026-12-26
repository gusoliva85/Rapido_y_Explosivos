// Garage: taller porteño de noche. El auto elegido, tres tubos largos reflejados en la chapa, piso mojado y cámara baja a 3/4.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Contexto } from '../nucleo/tipos';
import { autoPorId } from '../autos/catalogo';
import { ambienteAutos, crearAutoVisual, type AutoVisualExtra } from '../autos/visual';
import { estadoInicial } from '../autos/fisica';
import { Pista } from '../nucleo/pista';
import { decodificar } from '../pilotos/aspectos';
import { cargarPilotos, PilotoVisual, type Gesto } from '../pilotos/piloto';
import { crearButaca } from '../pilotos/utiles';
import { CIRCUITOS } from '../datos/circuitos';

type G2 = CanvasRenderingContext2D;
const azar = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
function lienzo(w: number, h: number, f: (g: G2) => void) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// ---------- fileteado: roleos, flores y cinta
function roleo(g: G2, x: number, y: number, r: number, giro: number, s: number, col: [string, string, string]) {
  g.save(); g.translate(x, y); g.rotate(giro); g.scale(1, s); g.lineCap = 'round';
  for (const [c, e, d] of [['rgba(0,0,0,.55)', 1.25, 0.05], [col[0], 1, 0], [col[1], 0.55, -0.02], [col[2], 0.16, -0.05]] as [string, number, number][]) for (let i = 0; i < 44; i++) { const t = i / 44, a = t * 7.6, q = r * (1 - t * 0.86), a2 = a + 0.21, q2 = r * (1 - (t + 0.024) * 0.86); g.strokeStyle = c; g.lineWidth = r * 0.24 * e * Math.sin(Math.min(1, t * 1.25 + 0.12) * 2.9); g.beginPath(); g.moveTo(Math.cos(a) * q - r + d * r, Math.sin(a) * q + d * r); g.lineTo(Math.cos(a2) * q2 - r + d * r, Math.sin(a2) * q2 + d * r); g.stroke(); }
  for (let i = 0; i < 5; i++) { const a = -0.25 - i * 0.34; g.save(); g.translate(Math.cos(a) * r * 1.06 - r, Math.sin(a) * r * 1.06); g.rotate(a - 0.5); g.fillStyle = col[i % 2]; g.beginPath(); g.ellipse(r * 0.17, 0, r * 0.21, r * 0.075, 0, 0, 7); g.fill(); g.strokeStyle = col[2]; g.lineWidth = r * 0.018; g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 0.32, 0); g.stroke(); g.restore(); }
  g.restore();
}
function flor(g: G2, x: number, y: number, r: number, a: string, b: string) { for (const [k, c, n] of [[1, 'rgba(0,0,0,.45)', 6], [0.95, a, 6], [0.62, b, 6], [0.4, '#fff3d6', 5]] as [number, string, number][]) { g.fillStyle = c; for (let i = 0; i < n; i++) { const t = (i / n) * 6.283 + k; g.beginPath(); g.arc(x + Math.cos(t) * r * 0.5 * k, y + Math.sin(t) * r * 0.5 * k, r * 0.42 * k, 0, 7); g.fill(); } } g.fillStyle = '#e8a91d'; g.beginPath(); g.arc(x, y, r * 0.17, 0, 7); g.fill(); }
function cartelFileteado(g: G2, W: number, H: number) {
  const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#13245c'); f.addColorStop(1, '#0a1233'); g.fillStyle = f; g.fillRect(0, 0, W, H);
  for (const [m, c, e] of [[14, '#d9a02c', 10], [30, '#c5232b', 5], [40, '#f3e3b4', 2]] as [number, string, number][]) { g.strokeStyle = c; g.lineWidth = e; g.beginPath(); g.roundRect(m, m, W - 2 * m, H - 2 * m, 34); g.stroke(); }
  const oro: [string, string, string] = ['#a86712', '#f0b93a', '#fff0b8'], verde: [string, string, string] = ['#0f6e4e', '#35b27d', '#c9ffe2'], rojo: [string, string, string] = ['#8a1420', '#dc3a3f', '#ffd0c4'];
  for (const s of [1, -1]) { const X = (x: number) => W / 2 + s * x, gi = (a: number) => (s > 0 ? a : Math.PI - a); roleo(g, X(W * 0.44), H * 0.3, H * 0.13, gi(0.5), s, oro); roleo(g, X(W * 0.44), H * 0.74, H * 0.14, gi(-0.6), -s, verde); roleo(g, X(W * 0.33), H * 0.2, H * 0.08, gi(0.1), -s, rojo); roleo(g, X(W * 0.32), H * 0.84, H * 0.085, gi(-0.1), s, oro); flor(g, X(W * 0.4), H * 0.52, H * 0.12, '#c92a3a', '#f08a94'); flor(g, X(W * 0.17), H * 0.86, H * 0.065, '#e6e0d0', '#8cc7ef'); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; const T = (t: string, y: number, a: number, c: string, b: string) => { g.font = `italic 900 ${a}px Georgia,"DejaVu Serif",serif`; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = a * 0.2; g.strokeText(t, W / 2 + a * 0.05, y + a * 0.06); g.strokeStyle = b; g.lineWidth = a * 0.12; g.strokeText(t, W / 2, y); g.fillStyle = c; g.fillText(t, W / 2, y); };
  T('El Rayo', H * 0.44, H * 0.31, '#f7c948', '#a3131f'); T('chapa, pintura y coraje', H * 0.7, H * 0.095, '#fff1cf', '#0a1233');
}
/** pared del fondo: revoque y ladrillo, tablero de herramientas, afiches y manchas (22 x 5,5 m) */
function pared(W: number, H: number) {
  return lienzo(W, H, (g) => {
    const a = azar(77), m = W / 22, X = (x: number) => (x + 11) * m, Y = (y: number) => H - y * m; g.fillStyle = '#2b1712'; g.fillRect(0, 0, W, H);
    for (let f = 0; f * 0.085 < 5.6; f++) for (let c = -1; c * 0.27 < 22.4; c++) { const t = a(), x = (c + (f % 2) * 0.5) * 0.27 * m; g.fillStyle = `rgb(${88 + t * 46},${42 + t * 22},${32 + t * 15})`; g.fillRect(x, H - (f + 1) * 0.085 * m, 0.255 * m, 0.072 * m); }
    // zócalo verde inglés gastado
    g.fillStyle = 'rgba(16,52,44,.94)'; g.fillRect(0, Y(1.25), W, 1.25 * m); g.fillStyle = 'rgba(214,190,140,.7)'; g.fillRect(0, Y(1.29), W, 0.035 * m);
    for (let i = 0; i < 260; i++) { const x = a() * W, y = Y(a() * 1.3), r = a() * 0.12 * m; g.fillStyle = a() < 0.6 ? 'rgba(6,14,12,.35)' : 'rgba(120,96,70,.35)'; g.beginPath(); g.ellipse(x, y, r, r * (0.3 + a()), a() * 3, 0, 7); g.fill(); }
    // tablero de herramientas
    const tab = (x0: number, y0: number, w: number, h: number) => { g.fillStyle = '#0008'; g.fillRect(X(x0) + 5, Y(y0 + h) + 7, w * m, h * m); g.fillStyle = '#6b5236'; g.fillRect(X(x0), Y(y0 + h), w * m, h * m); g.fillStyle = 'rgba(0,0,0,.35)'; for (let x = x0 + 0.05; x < x0 + w; x += 0.07) for (let y = y0 + 0.05; y < y0 + h; y += 0.07) g.fillRect(X(x), Y(y), 0.012 * m, 0.012 * m); g.strokeStyle = '#33220f'; g.lineWidth = 0.04 * m; g.strokeRect(X(x0), Y(y0 + h), w * m, h * m); };
    const metal = (x: number) => { const q = g.createLinearGradient(x - 0.04 * m, 0, x + 0.04 * m, 0); q.addColorStop(0, '#6d747b'); q.addColorStop(0.45, '#e3e9ee'); q.addColorStop(1, '#4d5358'); return q; };
    const llave = (x: number, y: number, l: number) => { const px = X(x), py = Y(y), L = l * m, r = L * 0.13; g.fillStyle = metal(px); g.fillRect(px - r * 0.42, py, r * 0.84, L); for (const q of [0, L]) { g.beginPath(); g.arc(px, py + q, r, 0, 7); g.fill(); } g.fillStyle = '#6b5236'; g.beginPath(); g.arc(px, py + L, r * 0.5, 0, 7); g.fill(); g.fillRect(px - r * 0.4, py - r * 1.2, r * 0.8, r * 1.2); };
    const destor = (x: number, y: number, c: string) => { g.fillStyle = c; g.beginPath(); g.roundRect(X(x) - 0.024 * m, Y(y), 0.048 * m, 0.14 * m, 0.02 * m); g.fill(); g.fillStyle = metal(X(x)); g.fillRect(X(x) - 0.007 * m, Y(y) + 0.14 * m, 0.014 * m, 0.2 * m); };
    const martillo = (x: number, y: number) => { g.fillStyle = '#a4703a'; g.fillRect(X(x) - 0.018 * m, Y(y), 0.036 * m, 0.42 * m); g.fillStyle = metal(X(x)); g.beginPath(); g.roundRect(X(x) - 0.12 * m, Y(y) - 0.05 * m, 0.24 * m, 0.09 * m, 0.02 * m); g.fill(); };
    const sierra = (x: number, y: number) => { g.strokeStyle = '#b3242c'; g.lineWidth = 0.03 * m; g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x), Y(y) - 0.12 * m); g.lineTo(X(x + 0.5), Y(y) - 0.12 * m); g.lineTo(X(x + 0.5), Y(y)); g.stroke(); g.strokeStyle = '#ccc'; g.lineWidth = 0.01 * m; g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x + 0.5), Y(y)); g.stroke(); };
    tab(3.0, 1.4, 2.9, 1.45); for (let i = 0; i < 9; i++) llave(3.18 + i * 0.13, 2.78, 0.5 - i * 0.034); for (let i = 0; i < 7; i++) destor(4.52 + i * 0.1, 2.8, ['#d2282f', '#e6b11e', '#2a6fc4'][i % 3]); martillo(5.42, 2.72); martillo(5.7, 2.72); sierra(3.2, 1.75); sierra(3.9, 1.75); for (let i = 0; i < 8; i++) { g.fillStyle = metal(X(4.65 + i * 0.14)); g.beginPath(); g.arc(X(4.65 + i * 0.14), Y(1.85), (0.062 - i * 0.004) * m, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(X(4.65 + i * 0.14), Y(1.85), (0.036 - i * 0.003) * m, 0, 7); g.fill(); }
    // almanaque y afiches
    const afiche = (x: number, y: number, w: number, h: number, c1: string, c2: string, t: string, t2: string) => { g.save(); g.translate(X(x), Y(y)); g.rotate((a() - 0.5) * 0.05); g.fillStyle = '#0007'; g.fillRect(6, 8, w * m, h * m); const q = g.createLinearGradient(0, 0, 0, h * m); q.addColorStop(0, c1); q.addColorStop(1, c2); g.fillStyle = q; g.fillRect(0, 0, w * m, h * m); g.fillStyle = '#f5e8cc'; g.textAlign = 'center'; g.font = `900 ${h * m * 0.15}px "Arial Black",Arial,sans-serif`; g.fillText(t, (w * m) / 2, h * m * 0.27, w * m * 0.9); g.font = `700 ${h * m * 0.075}px Arial,sans-serif`; g.fillText(t2, (w * m) / 2, h * m * 0.92, w * m * 0.9); g.fillStyle = 'rgba(0,0,0,.75)'; g.beginPath(); g.moveTo(w * m * 0.1, h * m * 0.72); g.quadraticCurveTo(w * m * 0.2, h * m * 0.56, w * m * 0.36, h * m * 0.54); g.quadraticCurveTo(w * m * 0.5, h * m * 0.4, w * m * 0.68, h * m * 0.54); g.lineTo(w * m * 0.9, h * m * 0.6); g.lineTo(w * m * 0.9, h * m * 0.72); g.fill(); g.restore(); };
    afiche(6.4, 2.95, 0.75, 1.05, '#d63a26', '#5a1020', '9 DE JULIO', 'GRAN PREMIO NOCTURNO'); afiche(7.35, 2.8, 0.65, 0.9, '#1f7fc0', '#0c2446', 'LA BOCA', 'PICADAS DEL RIACHUELO'); afiche(-5.9, 2.9, 0.75, 1.05, '#e0a21f', '#7b2a12', 'PAMPERA', 'NAFTA CON AGUANTE');
    // hollín
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, 'rgba(4,5,8,.85)'); q.addColorStop(0.45, 'rgba(4,5,8,.12)'); q.addColorStop(0.85, 'rgba(4,5,8,.05)'); q.addColorStop(1, 'rgba(4,5,8,.6)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  });
}
/** letrero de neón: trazo doble con resplandor (se suma a la escena) */
const neon = (t: string, col: string, W: number, H: number) => lienzo(W, H, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = g.lineCap = 'round'; g.font = `italic 700 ${H * 0.52}px "Brush Script MT","Segoe Script","URW Chancery L",Georgia,serif`; for (const [b, e, c] of [[H * 0.3, H * 0.05, col], [H * 0.12, H * 0.04, col], [H * 0.04, H * 0.03, col], [0, H * 0.014, '#fff']] as [number, number, string][]) { g.shadowColor = col; g.shadowBlur = b; g.strokeStyle = c; g.lineWidth = e; g.strokeText(t, W / 2, H / 2, W * 0.8); } });
/** vereda y calle vistas por debajo de la persiana */
const calle = () => lienzo(1024, 384, (g) => { const a = azar(5), q = g.createLinearGradient(0, 0, 0, 384); q.addColorStop(0, '#0b1a3a'); q.addColorStop(0.55, '#24508a'); q.addColorStop(0.62, '#16263c'); q.addColorStop(1, '#0a1018'); g.fillStyle = q; g.fillRect(0, 0, 1024, 384); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 70; i++) { const x = a() * 1024, y = 90 + a() * 130, r = 6 + a() * 26, c = ['255,170,80', '255,90,60', '120,190,255', '255,220,160'][Math.floor(a() * 4)]; g.fillStyle = `rgba(${c},${0.12 + a() * 0.35})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); const s = g.createLinearGradient(0, 236, 0, 384); s.addColorStop(0, `rgba(${c},.3)`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.fillRect(x - r * 0.4, 236, r * 0.8, 148); } });

// ---------- utilería: todo en una sola malla con color por vértice
class Utileria {
  p: THREE.BufferGeometry[] = [];
  poner(g: THREE.BufferGeometry, c: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) { const h = g.index ? g.toNonIndexed() : g, n = h.getAttribute('position').count, C = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(C, i * 3); h.setAttribute('color', new THREE.BufferAttribute(C, 3)); h.deleteAttribute('uv'); h.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); this.p.push(h); }
  caja(w: number, h: number, d: number, c: number, x: number, y: number, z: number, ry = 0) { this.poner(new THREE.BoxGeometry(w, h, d), c, x, y, z, 0, ry); }
  cil(r: number, h: number, c: number, x: number, y: number, z: number, rx = 0, rz = 0, n = 20) { this.poner(new THREE.CylinderGeometry(r, r, h, n), c, x, y, z, rx, 0, rz); }
  goma(x: number, y: number, z: number, r = 0.33, acostada = true, ry = 0) { const e = acostada ? Math.PI / 2 : 0; this.poner(new THREE.TorusGeometry(r * 0.74, r * 0.27, 10, 28), 0x0b0b0c, x, y, z, e, ry); this.poner(new THREE.TorusGeometry(r * 0.5, r * 0.05, 6, 24), 0x8d9297, x, y, z, e, ry); }
  malla() { const g = mergeGeometries(this.p); for (const q of this.p) q.dispose(); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15 })); }
}
const TUBOS: [number, number][] = [[-1.55, 0xb8e0ff], [0, 0xfff5e6], [1.55, 0xffd6a8]];
function armarUtileria() {
  const u = new Utileria(), F = -5.4;
  // persiana metálica a medio abrir y su marco
  for (let i = 0; i < 20; i++) u.poner(new THREE.CylinderGeometry(0.062, 0.062, 3.6, 8), i % 9 === 4 ? 0x3d444b : 0x4a525a, 0.6, 1.98 + i * 0.088, F + 0.12, 0, 0, Math.PI / 2); u.caja(3.75, 0.1, 0.12, 0x2c3136, 0.6, 1.89, F + 0.12); for (const s of [1, -1]) u.caja(0.14, 3.9, 0.2, 0x20252a, 0.6 + s * 1.9, 1.95, F + 0.12); u.caja(4.1, 0.42, 0.4, 0x2a3036, 0.6, 3.85, F + 0.2);
  // elevador de dos columnas
  for (const x of [-4.25, 4.0]) { u.caja(0.3, 3.5, 0.26, 0x7d2018, x, 1.75, -2.9); u.caja(0.5, 0.06, 0.7, 0x202428, x, 0.03, -2.9); for (let i = 0; i < 4; i++) u.caja(0.31, 0.08, 0.27, i % 2 ? 0x111111 : 0xe8b21a, x, 0.3 + i * 0.08, -2.9); u.caja(0.16, 0.12, 1.1, 0x2a2f34, x - Math.sign(x) * 0.25, 0.3, -2.5, Math.sign(x) * 0.5); } u.caja(8.5, 0.2, 0.22, 0x5c1a14, -0.12, 3.5, -2.9);
  // carro de herramientas
  const cx = 5.0, cz = -3.7; u.caja(1.15, 0.86, 0.55, 0xb51d22, cx, 0.62, cz); u.caja(1.2, 0.05, 0.6, 0x17191b, cx, 1.07, cz); for (let i = 0; i < 5; i++) { u.caja(1.07, 0.14, 0.02, 0xcf2a2c, cx, 0.3 + i * 0.16, cz + 0.285); u.caja(0.85, 0.018, 0.03, 0xc9ced3, cx, 0.345 + i * 0.16, cz + 0.3); } for (const x of [-0.45, 0.45]) u.cil(0.07, 0.05, 0x0c0c0c, cx + x, 0.08, cz + 0.2, 0, Math.PI / 2); u.cil(0.05, 0.22, 0x2a6fc4, cx - 0.35, 1.2, cz); u.cil(0.06, 0.18, 0xd9a02c, cx - 0.15, 1.18, cz + 0.05); u.caja(0.3, 0.12, 0.16, 0x3a7a3f, cx + 0.3, 1.15, cz);
  // gomas apiladas
  for (let i = 0; i < 5; i++) u.goma(6.75 + (i % 2) * 0.03, 0.11 + i * 0.19, -3.6); for (let i = 0; i < 3; i++) u.goma(7.35, 0.11 + i * 0.19, -2.7); u.goma(6.4, 0.34, -2.85, 0.33, false, -0.5); for (let i = 0; i < 4; i++) u.goma(-4.55 + (i % 2) * 0.04, 0.11 + i * 0.19, -3.4);
  // tambores, banco con morsa y estante con latas
  u.cil(0.29, 0.88, 0x1b5fa8, -5.6, 0.44, -4.2); u.cil(0.29, 0.88, 0xc9a01f, -6.2, 0.44, -3.7); for (const [x, z] of [[-5.6, -4.2], [-6.2, -3.7]]) for (const y of [0.3, 0.6]) u.poner(new THREE.TorusGeometry(0.292, 0.012, 6, 24), 0x22262a, x, y, z, Math.PI / 2);
  u.caja(3.3, 0.08, 0.7, 0x5d432a, 4.6, 0.95, F + 0.45); for (const x of [3.1, 6.1]) u.caja(0.08, 0.92, 0.6, 0x2b3035, x, 0.46, F + 0.45); u.caja(3.4, 0.05, 0.3, 0x4a3521, 4.5, 3.25, F + 0.2); const a = azar(9); for (let i = 0; i < 14; i++) u.cil(0.06 + a() * 0.03, 0.16 + a() * 0.12, [0xb51d22, 0xd9a02c, 0x2a6fc4, 0xd9dde0, 0x2e7a4a][i % 5], 3.0 + i * 0.23, 3.38, F + 0.2, 0, 0, 12);
  // motor colgado del aparejo
  u.cil(0.012, 1.5, 0x9aa1a8, -3.95, 2.9, -4.3, 0, 0, 6); u.caja(0.5, 0.4, 0.62, 0x50575e, -3.95, 1.85, -4.3, 0.4); u.caja(0.3, 0.16, 0.6, 0xb51d22, -3.95, 2.12, -4.3, 0.4); for (let i = 0; i < 4; i++) u.cil(0.03, 0.3, 0xa9b0b6, -3.68 + i * 0.03, 1.85, -4.5 + i * 0.13, 0, 1.2, 8); u.cil(0.13, 0.05, 0x15181b, -3.8, 1.8, -3.95, Math.PI / 2);
  // cerchas y armaduras de los tubos
  for (const z of [-4.6, -1.6, 1.4]) { u.caja(18, 0.16, 0.14, 0x15181c, 0, 4.7, z); u.caja(18, 0.06, 0.1, 0x15181c, 0, 4.1, z); for (let i = -11; i < 11; i++) u.poner(new THREE.BoxGeometry(0.05, 0.86, 0.05), 0x15181c, i * 0.82 + 0.4, 4.4, z, 0, 0, i % 2 ? 0.92 : -0.92); }
  for (const [x] of TUBOS) { u.caja(0.34, 0.07, 6.5, 0x22272c, x, 3.4, 0); for (const z of [-2.4, 2.4]) u.cil(0.008, 1.3, 0x777777, x, 4.05, z, 0, 0, 5); }
  return u.malla();
}

const V_PISO = /* glsl */ `uniform mat4 uEspejo; varying vec4 vE; varying vec3 vM; void main(){ vec4 m=modelMatrix*vec4(position,1.); vM=m.xyz; vE=uEspejo*m; gl_Position=projectionMatrix*viewMatrix*m; }`;
const F_PISO = /* glsl */ `uniform sampler2D tEspejo; uniform float uHay; uniform vec3 uTubo[3]; uniform float uLuz; uniform vec2 uAuto; uniform float uRumbo; uniform vec3 uPil; varying vec4 vE; varying vec3 vM;
float az(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ru(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(az(i),az(i+vec2(1,0)),f.x),mix(az(i+vec2(0,1)),az(i+1.),f.x),f.y); }
float fb(vec2 p){ return ru(p)*.55+ru(p*2.1)*.28+ru(p*4.7)*.17; }
void main(){ vec2 p=vM.xz; vec3 V=normalize(cameraPosition-vM); float n=fb(p*.55+3.), g=fb(p*9.), charco=smoothstep(.43,.6,n);
  vec2 bl=abs(fract(p/2.4+.5)-.5)*2.4; float junta=1.-smoothstep(.006,.016,min(bl.x,bl.y)); // paños de hormigón
  vec3 alb=mix(vec3(.075,.077,.082),vec3(.13,.128,.122),g)*(.65+.6*fb(p*1.7))*.5; alb*=1.-.55*smoothstep(.62,.78,fb(p*1.1+20.)); alb=mix(alb,vec3(.012),junta*.8);
  float cinta=(1.-smoothstep(.04,.05,abs(abs(p.x)-2.75)))*(1.-smoothstep(3.1,3.12,abs(p.y))); float raya=step(.5,fract((p.x+p.y)*2.2)); alb=mix(alb,mix(vec3(.02),vec3(.75,.46,.03),raya),cinta*smoothstep(.3,.5,fb(p*5.))*.85); alb*=mix(1.,.5,charco);
  vec3 L=vec3(0.); for(int i=0;i<3;i++){ float x=p.x-(float(i)-1.)*1.55, z=max(0.,abs(p.y)-3.2); L+=uTubo[i]*(7./(x*x*1.3+z*z+4.5)); } L*=uLuz; L+=vec3(.12,.3,.75)*1.5*exp(-length((p-vec2(.6,-4.9))*vec2(.45,.7)))+vec3(1.,.12,.3)*.7*exp(-length(p-vec2(-1.6,-4.6))*.7);
  float c=cos(uRumbo), s=sin(uRumbo); vec2 q=vec2(p.x*c-p.y*s,p.x*s+p.y*c); vec2 d=max(abs(q)-uAuto*.86,0.); L*=mix(.03,1.,smoothstep(-.02,.8,length(d))); // sombra ancha del auto
  L*=1.-uPil.z*.72*exp(-dot(p-uPil.xy,p-uPil.xy)*7.);
  vec3 col=alb*L; float F=.03+.97*pow(1.-max(V.y,0.),5.); float mojado=mix(.5,1.,charco);
  vec2 e=vE.xy/vE.w; e+=(vec2(fb(p*3.),fb(p*3.+9.))-.5)*.012*mix(2.4,.5,charco); vec3 R=vec3(0.); float w=mix(.011,.0022,charco); if(uHay>.5){ for(int i=0;i<9;i++){ vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)+(az(p*311.+float(i))-.5)*.9; R+=min(texture2D(tEspejo,e+o*vec2(w*.6,w*1.6)).rgb,vec3(14.)); } R/=9.; }
  col+=R*mix(F*1.6+.2,F*1.5+.62,charco)*mojado*(1.-junta*.6); col*=1.-smoothstep(7.,13.,length(p))*.85;
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** lugar del piloto en el taller */
const PX = 0.15, PZ = 2.7;
export class Vitrina {
  visible = false; private ctx: Contexto; private g = new THREE.Group(); private base = new THREE.Group(); private env: THREE.Texture; private auto: AutoVisualExtra | null = null; private pedido = 0; private t = 0; private tCambio = 9; private largo = 4.5;
  private e = estadoInicial(new Pista(CIRCUITOS.puerto_madero_diques), 0, 0); private piso: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private rt: THREE.WebGLRenderTarget | null = null; private cam2 = new THREE.PerspectiveCamera(); private tubos: THREE.MeshBasicMaterial[] = []; private halos: THREE.MeshBasicMaterial[] = []; private luces: { l: THREE.Light; i: number }[] = []; private neones: { m: THREE.MeshBasicMaterial; l: THREE.PointLight; i: number }[] = []; private noche = 0; private exp = 1; private tono: THREE.ToneMapping = THREE.NoToneMapping;
  private p = new THREE.Vector3(); private m4 = new THREE.Matrix4(); private plano = new THREE.Plane(); private v4 = new THREE.Vector4(); private q4 = new THREE.Vector4();

  constructor(ctx: Contexto) {
    this.ctx = ctx; Object.assign(this.e, { x: 0, y: 0, z: 0, rumbo: 0 }); const nivel = ctx.calidad.nivel, bajo = nivel === 'bajo', g = this.g; g.name = 'garage';
    const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o), plano = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
    const tp = pared(bajo ? 2048 : 4096, bajo ? 512 : 1024); plano(22, 5.5, std({ map: tp, roughness: 0.75 }), 0, 2.75, -5.4); plano(14, 5.5, std({ map: tp, roughness: 0.8, color: 0x8a8a8a }), 8.4, 2.75, 1.5, -Math.PI / 2); plano(14, 5.5, std({ map: tp, roughness: 0.8, color: 0x8a8a8a }), -8.4, 2.75, 1.5, Math.PI / 2);
    plano(3.7, 1.98, new THREE.MeshBasicMaterial({ map: calle(), color: new THREE.Color(1.5, 1.5, 1.6) }), 0.6, 0.97, -5.36);
    const fil = std({ map: lienzo(1024, 456, (c) => cartelFileteado(c, 1024, 456)), roughness: 0.35, emissive: 0xffffff }); plano(2.5, 1.11, fil, -2.75, 2.98, -5.3);
    fil.emissiveMap = fil.map; fil.emissiveIntensity = 0.55; const ut = armarUtileria(); ut.castShadow = ut.receiveShadow = !bajo && ctx.calidad.sombras > 0; g.add(ut);
    // tubos, sus conos de luz y neones
    const cono = lienzo(8, 128, (c) => { const q = c.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#fff'); q.addColorStop(0.25, '#777'); q.addColorStop(1, '#000'); c.fillStyle = q; c.fillRect(0, 0, 8, 128); }), suma = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, ...o });
    for (const [x, c] of TUBOS) { const m = new THREE.MeshBasicMaterial({ color: c }); m.userData.c = new THREE.Color(c).multiplyScalar(9); this.tubos.push(m); const o = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 6.2), m); o.position.set(x, 3.34, 0); g.add(o); const h = suma({ map: cono, side: THREE.DoubleSide }); h.userData.c = new THREE.Color(c).multiplyScalar(0.035); this.halos.push(h); for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 2.6), h); p.position.set(x + s * 0.42, 2.05, 0); p.rotation.set(0, Math.PI / 2, 0); p.rotateX(s * 0.3); g.add(p); } }
    for (const [t, c, x, y, z, w, i] of [['Taller 24 hs', '#ff2a55', -2.75, 2.02, -5.22, 2.9, 5], ['Asado & Nitro', '#28c8ff', 5.2, 3.1, -5.2, 2.6, 6]] as [string, string, number, number, number, number, number][]) { const m = suma({ map: neon(t, c, 1024, 320) }); m.color.setScalar(2.2); plano(w, w * 0.3125, m, x, y, z); const l = new THREE.PointLight(c, i, 9, 1.8); l.position.set(x, y, z + 0.7); g.add(l); this.neones.push({ m, l, i }); }
    const foco = (c: number, i: number, x: number, y: number, z: number, a: number, sombra = false) => { const l = new THREE.SpotLight(c, i, 26, a, 0.8, 1.6); l.position.set(x, y, z); l.target.position.set(0, 0.3, 0); if (sombra) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.03; l.shadow.radius = 4; } g.add(l, l.target); this.luces.push({ l, i }); return l; };
    this.principal = foco(0xfff0dc, 95, 1.2, 4.6, 2.6, 0.75, !bajo && ctx.calidad.sombras > 0); foco(0x5fa8ff, 130, -5.5, 3.4, -3.4, 0.6); foco(0xff9a55, 70, 6, 2.6, 1.5, 0.6); const amb = new THREE.HemisphereLight(0x5a6c86, 0x14100d, 0.9); g.add(amb); this.luces.push({ l: amb, i: 0.9 });
    // entorno: el propio taller, para que chapa, vidrios y llantas reflejen el lugar
    this.brillo(1); const pm = new THREE.PMREMGenerator(ctx.render), E = new THREE.Scene(), tm = ctx.render.toneMapping, suelo = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x15161a })); E.background = new THREE.Color(0x05070a); E.add(g, suelo); ctx.render.toneMapping = THREE.NoToneMapping; this.env = pm.fromScene(E, 0.012, 0.1, 60, { position: new THREE.Vector3(0, 1, 0) }).texture; ctx.render.toneMapping = tm; E.remove(g); suelo.geometry.dispose(); suelo.material.dispose(); pm.dispose();
    this.piso = new THREE.Mesh(new THREE.PlaneGeometry(26, 20).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ vertexShader: V_PISO, fragmentShader: F_PISO, uniforms: { tEspejo: { value: null }, uHay: { value: bajo ? 0 : 1 }, uEspejo: { value: this.m4 }, uTubo: { value: TUBOS.map(([, c]) => new THREE.Color(c)) }, uLuz: { value: 1 }, uAuto: { value: new THREE.Vector2(0.95, 2.2) }, uRumbo: { value: 0 }, uPil: { value: new THREE.Vector3(PX, PZ, 0) } } })); g.add(this.piso, this.base);
    if (!bajo) { this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: nivel === 'medio' ? 0 : 2 }); this.piso.material.uniforms.tEspejo.value = this.rt.texture; }
  }
  private brillo(k: number) { for (const m of [...this.tubos, ...this.halos]) m.color.copy(m.userData.c).multiplyScalar(k); for (const { l, i } of this.luces) l.intensity = i * (0.12 + 0.88 * k); }
  async mostrar(id: string, color: number) {
    const n = ++this.pedido, antes = this.auto, v = await crearAutoVisual(this.ctx, autoPorId(id), color, { jugador: true }); if (n !== this.pedido) { v.liberar(); return; }
    if (this.auto) { this.base.remove(this.auto.grupo); this.auto.liberar(); } this.auto = v; v.detalle = 0; v.polvo = 0; const c = v.datos.caja; this.largo = c[2][1] - c[2][0]; (this.piso.material.uniforms.uAuto.value as THREE.Vector2).set(c[0][1], this.largo / 2);
    if (antes?.grupo.name !== v.grupo.name) this.tCambio = 0; v.actualizar(this.e, 0); v.grupo.removeFromParent(); this.base.add(v.grupo);
  }
  // ---------- piloto: parado delante del auto, o sentado en la butaca del simulador
  private principal!: THREE.SpotLight; private pil: PilotoVisual | null = null; private codigo = ''; private pedidoP = 0; private enPiloto = false; private vista: 'cuerpo' | 'cara' | 'butaca' = 'cuerpo'; private tGesto = 0; private butaca: (THREE.Group & { userData: { volante: THREE.Object3D } }) | null = null; private giroP = 0; private giroA = 0; private zoom = 0; private asiento = 0; private bajasP: (() => void)[] = [];
  modoPiloto(b: boolean) {
    if (b === this.enPiloto) return; this.enPiloto = b; this.t = 0; this.principal.position.set(b ? PX - 1.7 : 1.2, b ? 3.5 : 4.6, b ? PZ + 3.4 : 2.6); this.principal.target.position.set(b ? PX : 0, b ? 0.95 : 0.3, b ? PZ : 0); this.luces[0].i = b ? 54 : 95; (this.piso.material.uniforms.uPil.value as THREE.Vector3).z = b ? 1 : 0; if (this.pil) this.pil.grupo.visible = b; if (this.butaca) this.butaca.visible = b && this.vista === 'butaca'; for (const f of this.bajasP) f(); this.bajasP.length = 0; if (!b) return;
    let x = -1; const baja = (e: PointerEvent) => { if ((e.target as HTMLElement).id === 'vitrina') x = e.clientX; }, mueve = (e: PointerEvent) => { if (x < 0) return; this.giroA += (e.clientX - x) * 0.011; x = e.clientX; }, sube = () => { x = -1; }; addEventListener('pointerdown', baja); addEventListener('pointermove', mueve); addEventListener('pointerup', sube); addEventListener('pointercancel', sube); this.bajasP.push(() => { removeEventListener('pointerdown', baja); removeEventListener('pointermove', mueve); removeEventListener('pointerup', sube); removeEventListener('pointercancel', sube); });
  }
  async mostrarPiloto(codigo: string, apodo: string, vista: 'cuerpo' | 'cara' | 'butaca', nuevo: boolean) {
    const n = ++this.pedidoP, antes = this.vista; this.vista = vista; await cargarPilotos(); if (n !== this.pedidoP) return; const clave = codigo + apodo;
    if (clave !== this.codigo || !this.pil) { const v = new PilotoVisual(decodificar(codigo), { apodo }); v.grupo.position.set(PX, 0, PZ); this.g.add(v.grupo); this.pil?.liberar(); this.pil = v; this.codigo = clave; if (nuevo) { this.giroA = this.giroP = 0; } v.grupo.visible = this.enPiloto; }
    if (vista === 'butaca' && !this.butaca) { this.butaca = crearButaca() as unknown as typeof this.butaca; this.butaca!.position.set(PX, 0, PZ); this.g.add(this.butaca!); } if (this.butaca) this.butaca.visible = vista === 'butaca' && this.enPiloto;
    const p = this.pil; if (vista === 'butaca') { p.poner('volante', 0); p.conCasco(true); this.giroA = 0.85; } else { p.conCasco(false); if (antes === 'butaca') this.giroA = 0; if (nuevo || antes === 'butaca') { p.poner('saludo', 0); this.tGesto = 2.4; } else { p.poner(vista === 'cara' ? 'quieto' : 'casco', 0); this.tGesto = vista === 'cara' ? 6 : 7; } }
  }
  private cuadroPiloto(dt: number, c: THREE.PerspectiveCamera, as: number, w: number, h: number) {
    const p = this.pil, cara = this.vista === 'cara', but = this.vista === 'butaca'; this.zoom += ((cara ? 1 : 0) - this.zoom) * Math.min(1, dt * 5); this.asiento += ((but ? 1 : 0) - this.asiento) * Math.min(1, dt * 5); this.giroP += (this.giroA - this.giroP) * Math.min(1, dt * 9);
    if (p) { if ((this.tGesto -= dt) < 0 && !but) { const l: Gesto[] = cara ? ['quieto'] : ['casco', 'cruzado', 'quieto', 'casco', 'puno']; const s = l[Math.floor(Math.random() * l.length)]; p.poner(s, 0.5); this.tGesto = s === 'puno' ? 3 : 7; } p.grupo.rotation.y = this.giroP; if (this.butaca) this.butaca.rotation.y = this.giroP; p.actualizar(dt); if (but && this.butaca) { const v = this.butaca.userData.volante, a = p.huesos.hand_l.getWorldPosition(this.p), ya = a.y, b = p.huesos.hand_r.getWorldPosition(this.p); v.rotation.z = Math.max(-0.9, Math.min(0.9, (ya - b.y) * 2.6)); } }
    const k = this.zoom, s = this.asiento, y = 0.9 + 0.68 * k - 0.16 * s, D = (4.75 - 3.05 * k - 0.95 * s) * Math.max(1, 1.5 / as); c.position.set(PX + Math.sin(this.t * 0.2) * 0.16, y + 0.16 - 0.12 * k + s * 0.25, PZ + D); c.lookAt(PX, y, PZ); void w; void h;
  }
  activar(b: boolean) {
    if (b === this.visible) return; this.visible = b; const s = this.ctx.escena, r = this.ctx.render;
    if (b) { s.add(this.g); s.environment = this.env; s.environmentIntensity = 1; s.background = new THREE.Color(0x030406); s.fog = new THREE.Fog(0x05070b, 9, 24); this.noche = ambienteAutos.noche.value; this.tono = r.toneMapping; this.exp = r.toneMappingExposure; ambienteAutos.noche.value = 0.16; ambienteAutos.taller.value = 1; ambienteAutos.reflejo.value = 0; this.tCambio = 0; }
    else { s.remove(this.g); s.environment = null; s.background = null; s.fog = null; r.toneMapping = this.tono; r.toneMappingExposure = this.exp; ambienteAutos.noche.value = this.noche; ambienteAutos.taller.value = 0; ambienteAutos.reflejo.value = 1; }
  }
  cuadro(dt: number) {
    const c = this.ctx.camara, r = this.ctx.render, w = innerWidth, h = innerHeight, T = (this.t += dt), k = (this.tCambio += dt), as = w / h;
    // los tubos arrancan parpadeando cuando entra otro auto
    this.brillo(k < 0.75 ? (k < 0.08 ? 0.15 : k < 0.16 ? 0.8 : k < 0.3 ? 0.1 : k < 0.4 ? 0.9 : k < 0.48 ? 0.45 : 1) : 1); this.piso.material.uniforms.uLuz.value = this.tubos[1].color.g / this.tubos[1].userData.c.g; for (let i = 0; i < 2; i++) { const n = this.neones[i], f = i === 0 && Math.sin(T * 1.7) > 0.985 ? 0.35 : 0.96 + 0.04 * Math.sin(T * 50); n.m.color.setScalar(2.2 * f); n.l.intensity = n.i * f; }
    if (this.auto) this.auto.actualizar(this.e, dt);
    // 3/4 bajo con vaivén lento: trompa, flanco y, cada tanto, la cola
    const giro = this.enPiloto ? 0.95 : 0.62 + 0.42 * Math.sin(T * 0.21) + (T % 44 > 30 ? 2.05 * Math.sin((((T % 44) - 30) / 14) * Math.PI) : 0); this.base.rotation.y = giro; this.piso.material.uniforms.uRumbo.value = giro; this.base.updateMatrixWorld(true);
    const entra = Math.exp(-k * 3.2), dist = (this.largo * 0.5 + 6) * Math.max(1, 1.62 / as) + entra * 0.9; c.up.set(0, 1, 0); c.fov = 31; c.near = 0.1; c.far = 60; c.aspect = as; c.position.set(Math.sin(T * 0.13) * 0.35, 0.78 + 0.07 * Math.sin(T * 0.17) + entra * 0.25, dist); c.lookAt(0, 0.74, 0);
    if (this.enPiloto) { this.cuadroPiloto(dt, c, as, w, h); c.setViewOffset(w, h, w * 0.022, h * (0.115 - 0.01 * this.zoom), w, h); } else c.setViewOffset(w, h, -w * 0.125, h * 0.115, w, h); c.updateProjectionMatrix(); c.updateMatrixWorld(); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    if (this.rt) this.espejar(c, r); r.setRenderTarget(null); r.render(this.ctx.escena, c); c.clearViewOffset();
  }
  /** segunda vista desde abajo del piso, con el plano cercano recortado al nivel del piso */
  private espejar(c: THREE.PerspectiveCamera, r: THREE.WebGLRenderer) {
    const rt = this.rt!, W = Math.max(2, r.domElement.width >> 1), H = Math.max(2, r.domElement.height >> 1), d = this.cam2; if (rt.width !== W || rt.height !== H) rt.setSize(W, H);
    d.position.set(c.position.x, -c.position.y, c.position.z); d.up.set(0, 1, 0); c.getWorldDirection(this.p); d.lookAt(c.position.x + this.p.x, -c.position.y - this.p.y, c.position.z + this.p.z); d.projectionMatrix.copy(c.projectionMatrix); d.updateMatrixWorld(); d.matrixWorldInverse.copy(d.matrixWorld).invert();
    // el espejo se muestrea con las mismas coordenadas de pantalla, invertidas en vertical por la cámara reflejada
    this.m4.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(d.projectionMatrix).multiply(d.matrixWorldInverse);
    this.plano.setFromNormalAndCoplanarPoint(this.p.set(0, 1, 0), this.p.clone().set(0, 0.005, 0)).applyMatrix4(d.matrixWorldInverse); const C = this.v4.set(this.plano.normal.x, this.plano.normal.y, this.plano.normal.z, this.plano.constant), e = d.projectionMatrix.elements, q = this.q4; q.x = (Math.sign(C.x) + e[8]) / e[0]; q.y = (Math.sign(C.y) + e[9]) / e[5]; q.z = -1; q.w = (1 + e[10]) / e[14]; C.multiplyScalar(2 / C.dot(q)); e[2] = C.x; e[6] = C.y; e[10] = C.z + 1; e[14] = C.w;
    d.projectionMatrixInverse.copy(d.projectionMatrix).invert(); this.piso.visible = false; const sm = r.shadowMap.autoUpdate; r.setRenderTarget(rt); r.clear(); r.render(this.ctx.escena, d); r.shadowMap.autoUpdate = sm; this.piso.visible = true;
  }
}

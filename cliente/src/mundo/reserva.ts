// Entrada de la Reserva Ecológica: portón de dos hojas de reja, pérgola con el cartel, cerco, casilla y murete.
// `construirEntrada` pone lo fijo (se fusiona con el resto del mundo); `Rejas` maneja las dos hojas, que son mallas propias.
import * as THREE from 'three';
import type { Pista } from '../nucleo/pista';
import type { EstadoAuto } from '../nucleo/tipos';
import { az, Malla, type Mat, type RGB, type Sectores, type V3 } from './geo';
import { marco } from './hitos';
import type { Mapa } from './terreno';

/** punto de la calzada donde está el portón: arriba de la escalera, antes de la pasarela. El segundo es el de la salida, al pie del puentecito */
export const PORTON: [number, number] = [404, 202.9], SALIDA: [number, number] = [702.9, 767];
/** alto de las hojas, distancia del borde de la calzada al eje de la bisagra, y a cuánto detrás está la pérgola */
const ALTO = 3.1, BIS = 0.3, PERGOLA = 13.6;
const HIERRO: RGB = [0.022, 0.022, 0.026], MH: Mat = [0.42, 0.55, 0], OSC: RGB = [0.045, 0.036, 0.03], MO: Mat = [0.6, 0.2, 0], PIEDRA: RGB = [0.43, 0.41, 0.37], MP: Mat = [0.85, 0, 0, 0.4], TABLA: RGB = [0.17, 0.085, 0.045], MT: Mat = [0.8, 0, 0, 0.2], CAL: RGB = [0.62, 0.4, 0.06];

/** altura del terreno, para que las hojas queden apoyadas donde caen. La completa construirEntrada */
let terreno: ((x: number, z: number) => number) | null = null;

/** paño de reja entre 0 y L: marco, travesaños y barrotes con punta. `arco` levanta el medio, como en el portón real */
function reja(S: Malla, P: (x: number, y: number) => V3, L: number, H: number, paso: number, arco: number, grueso = 0.026) {
  const alto = (x: number) => H + arco * Math.sin((Math.PI * x) / L); for (const y of [0.16, 0.62]) S.viga(P(0, y), P(L, y), 0.05, 0.05, HIERRO, MH);
  const n = arco ? 10 : 1; for (const b of [0, -0.34]) for (let i = 0; i < n; i++) { const a = (i / n) * L, c = ((i + 1) / n) * L; S.viga(P(a, alto(a) - 0.14 + b), P(c, alto(c) - 0.14 + b), 0.055, 0.055, HIERRO, MH); }
  const m = Math.round(L / paso); for (let i = 0; i <= m; i++) { const x = (i / m) * L; S.tubo(P(x, 0.08), P(x, alto(x) - 0.02), grueso, grueso, 4, HIERRO, MH); S.tubo(P(x, alto(x) - 0.02), P(x, alto(x) + 0.13), grueso * 1.5, 0.003, 4, HIERRO, MH); }
}

/** lo que no se mueve: postes, cerco a los costados, pérgola, casilla, murete y la arboleda de la entrada */
export function construirEntrada(o: { solido: Sectores; pista: Pista; mapa: Mapa; relieve: { en(x: number, z: number): number }; oc: { ocupar(x: number, z: number, r: number): void; libre(x: number, z: number, r: number, v?: number): boolean }; luces: number[]; bajo: boolean }, s: number, /** con cartel, casilla y murete. Sin eso es una reja sola */ entera = true) {
  const { pista, relieve } = o; terreno = (x, z) => relieve.en(x, z); const m = pista.muestra(s), ru = Math.atan2(m.tx, m.tz), S = o.solido.en(m.x, m.z), hw = m.ancho / 2, G = marco(m.x, 0, m.z, ru), piso = (a: number, l: number) => { const p = G(a, 0, l); return Math.max(-0.3, relieve.en(p[0], p[2])); };
  // postes de las bisagras
  for (const l of [-1, 1]) { const p = G(0, m.y, l * (hw + BIS + 0.16)); S.caja(p[0], p[1] - 0.8, p[2], 0.24, ALTO + 1.35, 0.24, ru, HIERRO, MH); S.caja(p[0], p[1] + ALTO + 0.55, p[2], 0.34, 0.08, 0.34, ru, HIERRO, MH); }
  // cerco: a la izquierda llega al agua, a la derecha se mete entre los árboles
  for (const [l, hasta] of (entera ? [[-1, 11], [1, 12]] : [[-1, 9], [1, 9]]) as [number, number][]) { const paso = 3.2; for (let u = 0.35; u < hasta; u += paso) { const a = l * (hw + u), b = l * (hw + u + paso), ya = Math.max(piso(0, a), u < 3.3 ? m.y - 0.05 : -9), yb = Math.max(piso(0, b), u + paso < 3.6 ? m.y - 0.05 : -9), A = G(0, 0, a), B = G(0, 0, b), H = 2.75; reja(S, (x, y) => [A[0] + ((B[0] - A[0]) * x) / paso, ya + ((yb - ya) * x) / paso + y - 0.05, A[2] + ((B[2] - A[2]) * x) / paso], paso, H, o.bajo ? 0.4 : 0.2, 0); S.caja(B[0], yb - 1.9, B[2], 0.13, H + 2.15, 0.13, ru, HIERRO, MH); } }
  if (!entera) return;
  // murete de piedra con balaustres, como el de la Costanera, del lado del agua y antes del portón
  { const N = 5, en = (a: number) => { const q = pista.punto(pista.envolver(s + a), 0), w = pista.punto(pista.envolver(s + a), -(q.m.ancho / 2 + 1.75)); return { x: w.x, y: q.y - 0.05, z: w.z, r: w.rumbo }; }; for (let k = 0; k < N; k++) { const p = en(-1.1 - k * 2.5), q = en(-2.35 - k * 2.5); S.caja(p.x, p.y - 2, p.z, 0.66, 3.15, 0.66, p.r, PIEDRA, MP); S.caja(p.x, p.y + 1.15, p.z, 0.8, 0.14, 0.8, p.r, PIEDRA, MP, true); if (k === N - 1) break; S.caja(q.x, q.y - 2, q.z, 0.44, 2.3, 1.95, q.r, PIEDRA, MP); S.caja(q.x, q.y + 0.84, q.z, 0.54, 0.2, 1.95, q.r, PIEDRA, MP, true); for (const b of [-0.6, -0.2, 0.2, 0.6]) { const x = q.x + Math.sin(q.r) * b, z = q.z + Math.cos(q.r) * b; S.tubo([x, q.y + 0.28, z], [x, q.y + 0.86, z], 0.11, 0.075, 6, PIEDRA, MP); } } }
  // pérgola: marco chato y oscuro sobre patas finas, con vigas por debajo
  { const q = pista.muestra(pista.envolver(s + PERGOLA)), r2 = Math.atan2(q.tx, q.tz), P = marco(q.x, q.y, q.z, r2), W = q.ancho / 2 + 1.75, Y = 6.35, F = 4.4; for (const l of [-W + 0.25, W - 0.25]) for (const a of [0.2, F - 0.2]) { const p = P(a, 0, l); S.caja(p[0], p[1] - 1, p[2], 0.3, Y + 1.1, 0.3, r2, OSC, MO); }
    for (const a of [0, F]) S.caja(...P(a, Y, 0), W * 2 + 0.6, 1.62, 0.16, r2, OSC, MO, true); for (const l of [-W - 0.2, W + 0.2]) S.caja(...P(F / 2, Y, l), 0.16, 1.62, F, r2, OSC, MO, true); S.caja(...P(F / 2, Y + 1.05, 0), W * 2, 0.1, F, r2, OSC, MO, true); for (let l = -W + 1.4; l < W; l += 1.5) S.caja(...P(F / 2, Y + 0.12, l), 0.12, 0.28, F, r2, OSC, MO, true);
    for (const l of [-0.55, 0.55]) S.caja(...P(-0.55, Y + 1.72, l * W), 0.7, 0.12, 0.5, r2, [1, 0.8, 0.45], [0.3, 0, 0.9], true); /* apliques que bañan el cartel */ const n = P(-3, 0, 0); o.luces.push(n[0], n[2], 12); }
  // casilla del guardaparque, de tablas y con techo a dos aguas
  { const l = hw + 9.5, a = -9, p = G(a, 0, l), y = piso(a, l), P = marco(p[0], y, p[2], ru); S.caja(p[0], y - 0.6, p[2], 4.2, 3.3, 3.4, ru, TABLA, MT); for (const b of [-1, 1]) { S.quad(P(-2.3, 2.55, b * 2.75), P(2.3, 2.55, b * 2.75), P(2.3, 3.75, 0), P(-2.3, 3.75, 0), [0.07, 0.045, 0.035], MT); S.quad(P(2.3, 2.55, b * 2.75), P(-2.3, 2.55, b * 2.75), P(-2.3, 3.75, 0), P(2.3, 3.75, 0), [0.07, 0.045, 0.035], MT); } for (const u of [-1.71, 1.71]) { const A = P(u, 2.6, -2.1), B = P(u, 2.6, 2.1), C = P(u, 3.68, 0); if (u < 0) S.quad(B, A, C, C, TABLA, MT); else S.quad(A, B, C, C, TABLA, MT); }
    S.caja(...P(-1.72, 1.05, -0.9), 1.3, 1, 0.08, ru, [1, 0.78, 0.45], [0.2, 0, 0.8], true); S.caja(...P(-1.74, 0.95, -0.9), 1.55, 0.09, 0.16, ru, CAL, MT, true); S.caja(...P(-1.72, 0, 1), 0.95, 2.05, 0.08, ru, [0.05, 0.035, 0.03], MT); o.oc.ocupar(p[0], p[2], 4); }
  // arboleda a los dos lados: se anota como árboles del mapa y utileria.ts los planta con el resto
  for (const [a, l] of [[3.5, -5], [3.5, 5], [2, 15], [-16, 17], [-3, 21]]) { const q = pista.punto(pista.envolver(s + a), l + Math.sign(l) * hw), x = Math.round(q.x * 10) / 10, z = Math.round(q.z * 10) / 10; if (az(Math.floor(x / 60), Math.floor(z / 60)) >= 0.1) o.mapa.arboles.push(x, z); /* utileria.ts pone jacarandás en las otras manzanas: acá van verdes */ }
}

/** textura con el cartel de la pérgola, la lona y los papeles pegados en la reja */
function texturaEntrada() {
  if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const g = c.getContext('2d')!; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#231b16'; g.fillRect(0, 0, 2048, 150); g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < 150; y += 25) g.fillRect(0, y, 2048, 2); const oro = g.createLinearGradient(0, 0, 0, 150); oro.addColorStop(0, '#ffd873'); oro.addColorStop(1, '#d79a26'); g.fillStyle = oro; g.font = '600 52px Montserrat, Arial, sans-serif'; g.fillText('BIENVENIDOS', 1024, 42); g.font = '600 60px Montserrat, Arial, sans-serif'; g.fillText('RESERVA ECOLÓGICA COSTANERA SUR', 1024, 105, 1240);
  for (const x of [250, 1798]) { g.fillStyle = oro; g.beginPath(); g.arc(x, 75, 54, 0, 7); g.fill(); g.fillStyle = '#231b16'; g.beginPath(); g.arc(x, 75, 47, 0, 7); g.fill(); g.fillStyle = oro; g.beginPath(); g.ellipse(x + 4, 84, 25, 14, -0.35, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = oro; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 14, 82); g.quadraticCurveTo(x - 30, 62, x - 12, 48); g.stroke(); g.beginPath(); g.arc(x - 10, 47, 8, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 4, 43); g.lineTo(x + 22, 48); g.lineTo(x - 5, 52); g.fill(); g.lineWidth = 3; for (const p of [0, 8]) { g.beginPath(); g.moveTo(x + p, 96); g.lineTo(x + p + 2, 114); g.stroke(); } }
  g.fillStyle = '#eceae2'; g.fillRect(0, 160, 720, 352); g.fillStyle = 'rgba(90,90,80,.10)'; for (let i = 0; i < 14; i++) g.fillRect(i * 53, 160, 14 + (i % 3) * 9, 352); g.fillStyle = '#3a4a3c'; g.textAlign = 'left'; g.font = '600 36px Montserrat, Arial, sans-serif'; g.fillText('Reserva Ecológica', 48, 212); g.fillStyle = '#1b1b1b'; g.font = '700 50px Montserrat, Arial, sans-serif'; ['Durante el día de hoy', 'la Reserva permanecerá', 'cerrada por mal tiempo.'].forEach((t, i) => g.fillText(t, 48, 300 + i * 68, 640));
  g.fillStyle = '#f4f2ea'; g.fillRect(740, 160, 250, 352); g.fillStyle = '#444'; for (let i = 0; i < 13; i++) g.fillRect(770, 196 + i * 23, i % 4 === 3 ? 110 : 190, i ? 6 : 14); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** plano con un recorte de la textura (en píxeles de 2048×512) */
function lamina(w: number, h: number, u: [number, number, number, number]) { const g = new THREE.PlaneGeometry(w, h), a = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < 4; i++) a.setXY(i, (u[0] + a.getX(i) * u[2]) / 2048, 1 - (u[1] + (1 - a.getY(i)) * u[3]) / 512); return g; }

export interface GolpeReja { /** true = a fondo: las hojas salen volando y no se pierde nada */ fuerte: boolean; /** por cuánto multiplicar la velocidad del jugador */ factor: number; x: number; y: number; z: number; /** velocidad del golpe, m/s */ v: number }
export interface AutoReja { e: EstadoAuto; jugador: boolean; vivo: boolean }
/** lo que las hojas usan de los efectos; `Fx` de efectos/fx.ts cumple tal cual */
export interface FxReja { rafaga(x: number, y: number, z: number, n: number, vel: number, vida: number): void; sonar(n: string, x: number, y: number, z: number, f?: number): void; sacudir(x: number, y: number, z: number, fuerza: number): void }

/** puesta: cerrada o de vaivén · vuela · cede: la empuja un auto lento y se cae al costado · abierta: golpeada de rebote */
type Modo = 'puesta' | 'vuela' | 'cede' | 'abierta';
interface Hoja { m: THREE.Object3D; /** +1 derecha */ l: number; modo: Modo; /** ángulo de apertura (con signo: hacia adelante o hacia atrás) y su velocidad */ a: number; va: number; t: number; dir: number; caida: number; d: number; dur: number; h: number; a0: number; a1: number; x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; sx: number; sz: number; pisada: boolean }
/** a partir de esta velocidad las hojas vuelan y el auto sigue como si nada */
export const FUERTE = 20;
const MEDIO = 0.98, TROMPA = 2.25, MUESTRAS: [number, number][] = [-1, 1].flatMap((l) => Array.from({ length: 10 }, (_, i) => [TROMPA - (i / 9) * TROMPA * 2, l * MEDIO] as [number, number])).concat([[TROMPA, 0]]);
/** el paragolpes levanta la hoja desde abajo: se acuesta y pasa por arriba del auto, sin quedarse delante de la cámara */
const LEVANTE = 2.6;
const lim = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), suave = (v: number) => { v = lim(v, 0, 1); return v * v * (3 - 2 * v); };

export class Rejas {
  grupo = new THREE.Group(); hojas: Hoja[] = []; /** ya las chocó el jugador en esta carrera */ rotas = false;
  /** largo de cada hoja */ readonly L: number; readonly alto = ALTO;
  private x: number; private y: number; private z: number; private tx: number; private tz: number; private W: number; private s: number;
  private antes = new Map<EstadoAuto, { x: number; z: number; f: number; r: number; pasa: number }>(); private luz: THREE.MeshStandardMaterial | null = null; private tex: THREE.Texture | null;
  private qa = new THREE.Quaternion(); private qb = new THREE.Quaternion(); private eje = new THREE.Vector3(1, 0, 0); private arriba = new THREE.Vector3(0, 1, 0); private v = new THREE.Vector3();
  private golpe: GolpeReja = { fuerte: false, factor: 1, x: 0, y: 0, z: 0, v: 0 };
  /** `mundo` = Mundo.grupo ya armado: de ahí sale el material del mundo, y ahí se cuelgan las hojas */
  constructor(private mundo: THREE.Object3D, private pista: Pista, private fx: FxReja | null = null, private suelo: (x: number, z: number) => number = terreno ?? ((x, z) => pista.muestra(pista.sDe(x, z)).y - 0.1), donde = PORTON, /** con cartel; adelante hay agua y las hojas se hunden */ private entera = true) {
    const m = pista.muestra((this.s = pista.sDe(donde[0], donde[1]))); this.x = m.x; this.y = m.y; this.z = m.z; this.tx = m.tx; this.tz = m.tz; this.W = m.ancho / 2 + BIS; this.L = this.W - 0.07; let mat: THREE.Material | null = null;
    mundo.traverse((o) => { const q = o as THREE.Mesh; if (!mat && q.isMesh && /^solido_/.test(q.name)) mat = q.material as THREE.Material; }); const base = mat ?? new THREE.MeshStandardMaterial({ color: 0x17171a, metalness: 0.5, roughness: 0.45 });
    const t = (this.tex = texturaEntrada()); this.luz = new THREE.MeshStandardMaterial({ map: t, roughness: 0.62, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12 });
    for (const l of [-1, 1]) {
      const S = new Malla(), n = new THREE.Group(); reja(S, (x, y) => [x, y, 0], this.L, ALTO, 0.25, 0.32); for (const x of [0.03, this.L - 0.03]) S.caja(x, 0.06, 0, 0.1, ALTO + 0.06, 0.1, 0, HIERRO, MH, true); S.viga([0.1, 0.2, 0], [this.L - 0.1, ALTO - 0.55, 0], 0.045, 0.045, HIERRO, MH); if (l < 0) S.caja(this.L - 0.14, 1.25, -0.02, 0.3, 0.22, 0.16, 0, HIERRO, MH, true);
      const r = new THREE.Mesh(S.geometria(), base); r.castShadow = true; r.receiveShadow = true; n.add(r); const papel = (w: number, h: number, u: [number, number, number, number], x: number, y: number) => { const p = new THREE.Mesh(lamina(w, h, u), this.luz!); p.position.set(x, y, l < 0 ? 0.06 : -0.06); if (l > 0) p.rotation.y = Math.PI; p.castShadow = true; n.add(p); };
      if (!entera) { /* la de la salida no lleva carteles */ } else if (l > 0) papel(3.9, 1.9, [0, 160, 720, 352], this.L * 0.52, 1.62); else { papel(0.62, 0.86, [740, 160, 250, 352], this.L - 1.5, 1.75); papel(0.56, 0.78, [740, 160, 250, 352], this.L - 2.6, 1.95); papel(0.56, 0.78, [740, 160, 250, 352], this.L - 2.5, 1.05); }
      n.name = 'reja_' + (l < 0 ? 'izq' : 'der'); this.grupo.add(n); this.hojas.push({ m: n, l, modo: 'puesta', a: 0, va: 0, t: 0, dir: 1, caida: 0, d: 0, dur: 1, h: 0, a0: 0, a1: 0, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0, sx: 0, sz: 0, pisada: false });
    }
    if (entera) { const q = pista.muestra(pista.envolver(this.s + PERGOLA)), c = new THREE.Mesh(lamina((q.ancho / 2 + 1.75) * 2 + 0.6, 1.62, [0, 0, 2048, 150]), this.luz); c.position.set(q.x - q.tx * 0.1, q.y + 6.35 + 0.81, q.z - q.tz * 0.1); c.rotation.y = Math.atan2(-q.tx, -q.tz); c.name = 'cartel_reserva'; this.grupo.add(c); }
    this.grupo.name = 'rejas'; mundo.add(this.grupo); this.reiniciar();
  }
  /** las dos hojas cerradas, como al empezar la carrera */
  reiniciar() { this.rotas = false; this.antes.clear(); for (const h of this.hojas) { h.modo = 'puesta'; h.a = h.va = h.t = h.caida = 0; h.dir = 1; h.pisada = false; this.colgar(h); } }
  /** avance y lateral respecto del portón */
  private av(x: number, z: number) { return (x - this.x) * this.tx + (z - this.z) * this.tz; }
  private la(x: number, z: number) { return (x - this.x) * -this.tz + (z - this.z) * this.tx; }
  /** rumbo de la hoja (su eje x va de la bisagra a la punta) abierta `a` radianes */
  private giro(l: number, a: number) { const c = Math.cos(a), s = Math.sin(a), dx = l * this.tz, dz = -l * this.tx; return Math.atan2(-(dz * c + this.tz * s), dx * c + this.tx * s); }
  /** hoja que sigue apoyada cerca de la bisagra: vaivén, abierta o cayéndose al costado */
  private colgar(h: Hoja) {
    const sg = h.a < 0 ? -1 : 1, g = h.caida, ab = h.modo === 'abierta' ? suave(Math.abs(h.a) / 1.5) : 0, l = h.l * (this.W + ab * 1.25 + g * 1.0); h.m.position.set(this.x - this.tz * l, this.y + g * 0.86, this.z + this.tx * l);
    this.qa.setFromAxisAngle(this.arriba, this.giro(h.l, h.a)); h.m.quaternion.copy(this.qa).multiply(this.qb.setFromAxisAngle(this.eje, h.l * sg * (g * 1.8 + ab * 0.2)));
  }
  /** apertura mínima para que la hoja no atraviese el auto que la está empujando; null si ya la soltó */
  private empuje(h: Hoja, e: EstadoAuto, dir: number): number | null {
    const s = Math.sin(e.rumbo), c = Math.cos(e.rumbo); let m: number | null = null; for (const [u, w] of MUESTRAS) { const x = e.x + s * u - c * w, z = e.z + c * u + s * w, a = this.av(x, z) * dir, b = this.W - h.l * this.la(x, z); if (a <= 0 || b <= 0.02 || a * a + b * b > this.L * this.L) continue; const g = Math.atan2(a, b); if (m === null || g > m) m = g; }
    return m === null ? null : Math.min(1.64, m + 0.05);
  }
  private lanzar(h: Hoja, v: number, dir: number) {
    const c = Math.cos(h.a), s = Math.sin(h.a), dx = h.l * this.tz, dz = -h.l * this.tx, ex = dx * c + this.tx * s, ez = dz * c + this.tz * s, bx = this.x - this.tz * h.l * this.W, bz = this.z + this.tx * h.l * this.W; h.modo = 'vuela'; h.t = 0; h.dir = dir; h.pisada = false;
    h.x0 = bx + (ex * this.L) / 2; h.y0 = this.y + ALTO / 2; h.z0 = bz + (ez * this.L) / 2; h.a0 = h.a; h.dur = 1.3 + 0.2 * Math.min(1, v / 60); h.h = 4.4 + Math.min(2, v * 0.03);
    // el lugar donde queda se elige de antemano: tirada al costado y paralela a la calzada, siempre afuera
    const D = lim(v * 0.76, 28, 36) * (h.l > 0 ? 1 : 0.86), st = this.pista.envolver(this.s + dir * D), q = this.pista.muestra(st), p = this.pista.punto(st, h.l * (q.ancho / 2 + 4)); h.x1 = p.x; h.z1 = p.z; h.y1 = this.entera && dir > 0 ? -2.8 : Math.max(-0.15, this.suelo(p.x, p.z)) + 0.1; h.sx = q.tx * dir * 1.6; h.sz = q.tz * dir * 1.6;
    const an = Math.atan2(q.tx * this.tx + q.tz * this.tz, q.tx * dx + q.tz * dz); h.a1 = dir > 0 ? an + Math.PI + 0.12 : an - 0.12; if (dir < 0) { while (h.a1 > h.a0 - 3) h.a1 -= Math.PI; while (h.a1 < h.a0 - 6.2) h.a1 += Math.PI; }
  }
  private volar(h: Hoja) {
    const f = Math.min(1, h.t / h.dur), k = 1 - (1 - f) ** 2, k3 = 1 - (1 - f) ** 3.4 /* se abre y se corre al costado más rápido de lo que avanza: despeja la vista */, al2 = f ** 2.3 /* sube recién después de pasar por debajo de la pérgola */, T = h.t - h.dur, res = T > 0 ? 1 - Math.exp(-T * 5) : 0; let y = h.y0 + (h.y1 - h.y0) * f + 4 * h.h * al2 * (1 - al2) + LEVANTE * (1 - Math.exp(-h.t / 0.05)) * (1 - f), lad = 0; // rebota dos veces, cada vez menos, mientras resbala un poco
    if (T > 0) { y = h.y1; let u = T, al = 0.85, d = 0.42; for (let i = 0; i < 2; i++) { if (u < d) { const q = u / d; y += 4 * al * q * (1 - q); lad = al * 0.32 * Math.sin(q * Math.PI) * (i ? -1 : 1); break; } u -= d; al *= 0.3; d *= 0.6; } }
    const acuesta = suave(h.t / 0.1), ex = h.x1 - h.x0, ez = h.z1 - h.z0, ad = ex * this.tx + ez * this.tz, X = h.x0 + ex * k3 + this.tx * ad * (k - k3), Z = h.z0 + ez * k3 + this.tz * ad * (k - k3), a = h.a0 + (h.a1 - h.a0) * k3, vu = -h.dir * h.l * (acuesta * (Math.PI / 2) + al2 * al2 * (h.l > 0 ? 2 : 1) * Math.PI * 2), cab = Math.sin(al2 * al2 * Math.PI) * 0.35 * h.l;
    this.qa.setFromAxisAngle(this.arriba, this.giro(h.l, a)); h.m.quaternion.copy(this.qa).multiply(this.qb.setFromAxisAngle(this.v.set(0, 0, 1), cab + lad)).multiply(this.qb.setFromAxisAngle(this.eje, vu));
    this.v.set(this.L / 2, ALTO / 2, 0).applyQuaternion(h.m.quaternion); h.m.position.set(X + h.sx * res, y, Z + h.sz * res).sub(this.v);
  }
  private quieta(h: Hoja) { return h.modo === 'vuela' && h.t > h.dur + 1.6; }
  /** Llamar una vez por cuadro después de mover los autos. Devuelve el golpe del jugador en el cuadro en que ocurre (el objeto se reusa) */
  actualizar(dt: number, autos: AutoReja[]): GolpeReja | null {
    let g: GolpeReja | null = null; const H = this.hojas;
    for (const { e, jugador, vivo } of autos) {
      const s = Math.sin(e.rumbo), c = Math.cos(e.rumbo), f = this.av(e.x + s * TROMPA, e.z + c * TROMPA), r = this.av(e.x - s * TROMPA, e.z - c * TROMPA); let p = this.antes.get(e); if (!p) { this.antes.set(e, { x: e.x, z: e.z, f, r, pasa: 0 }); continue; }
      const salto = Math.hypot(e.x - p.x, e.z - p.z), pf = p.f, pr = p.r, px = p.x, pz = p.z; p.x = e.x; p.z = e.z; p.f = f; p.r = r; if (!vivo || salto > 14 || Math.abs(e.y - this.y) > 5) { p.pasa = 0; continue; } // reapareció en otro lado, o va por otra altura
      if (p.pasa && ((f * p.pasa > this.L + 1 && r * p.pasa > this.L + 1) || (f * p.pasa < 0 && r * p.pasa < 0))) p.pasa = 0;
      // la punta que va adelante cruza el plano del portón entre un cuadro y el otro
      const ade0 = Math.max(pf, pr), ade1 = Math.max(f, r), atr0 = Math.min(pf, pr), atr1 = Math.min(f, r), dir = ade0 < 0 && ade1 >= 0 ? 1 : atr0 > 0 && atr1 <= 0 ? -1 : 0; if (!dir) continue;
      const u = dir > 0 ? ade0 / (ade0 - ade1) : atr0 / (atr0 - atr1), punta = (f > r ? dir : -dir) * TROMPA, x = px + (e.x - px) * u + s * punta, z = pz + (e.z - pz) * u + c * punta, l = this.la(x, z); if (Math.abs(l) > this.W + 0.6) continue;
      p.pasa = dir; if (!jugador || this.rotas) continue;
      // ---- el golpe del jugador ----
      const v = Math.hypot(e.vx, e.vz), fuerte = v >= FUERTE, hw = MEDIO * 0.94; this.rotas = true; g = this.golpe; g.fuerte = fuerte; g.factor = fuerte ? 1 : 0.8 + (0.05 * v) / FUERTE; g.v = v; g.x = this.x - this.tz * l; g.y = this.y + 0.9; g.z = this.z + this.tx * l;
      for (const h of H) { const toca = h.l > 0 ? l + hw > 0 : l - hw < 0; if (!toca) { h.modo = 'abierta'; h.t = 0; h.dir = dir; h.va = dir * lim(v * 0.22, 3.5, 9); } else if (fuerte) this.lanzar(h, v, dir); else { h.modo = 'cede'; h.t = 0; h.dir = dir; h.caida = 0; if (h.a * dir < 0) h.a = 0; } }
      const F = this.fx; if (F) { F.rafaga(g.x, g.y, g.z, fuerte ? 90 : 22, fuerte ? 15 + v * 0.2 : 6, fuerte ? 0.9 : 0.5); F.sonar('metal', g.x, g.y, g.z, fuerte ? 1.5 : 0.8); if (fuerte) { F.sonar('golpe', g.x, g.y, g.z, 0.9); for (const h of H) if (h.modo === 'vuela') { const w = h.l * this.W; F.rafaga(this.x - this.tz * w, this.y + 1.6, this.z + this.tx * w, 34, 12, 0.7); } } F.sacudir(g.x, g.y, g.z, fuerte ? 0.45 : 0.15); }
    }
    for (const h of H) {
      if (h.modo === 'vuela') { if (this.quieta(h)) continue; h.t += dt; this.volar(h); if (!h.pisada && h.t >= h.dur) { h.pisada = true; if (this.fx) { this.fx.rafaga(h.x1, h.y1 + 0.2, h.z1, 40, 9, 0.7); this.fx.sonar('metal', h.x1, h.y1, h.z1, 1); } } continue; }
      let m: number | null = null, dm = 1; for (const { e, vivo } of autos) { const p = this.antes.get(e); if (!p?.pasa || !vivo) continue; const q = this.empuje(h, e, p.pasa); if (q !== null && (m === null || q > m)) { m = q; dm = p.pasa; } }
      if (h.modo === 'puesta') { if (m === null && Math.abs(h.a) < 1e-4 && !h.va) continue; const w = 4.5; h.va += (-w * w * h.a - 2 * w * h.va) * dt; h.a += h.va * dt; if (m !== null && h.a * dm < m) { h.a = m * dm; h.va = 0; if (Math.abs(h.a) < 0.2 && this.fx) this.fx.sonar('metal', this.x, this.y + 1, this.z, 0.25); } if (m === null && Math.abs(h.a) < 0.004 && Math.abs(h.va) < 0.03) h.a = h.va = 0; this.colgar(h); }
      else if (h.modo === 'abierta') { if (h.t > 3) continue; h.t += dt; h.va += ((1.53 * h.dir - h.a) * 60 - h.va * 7) * dt; h.a += h.va * dt; this.colgar(h); }
      else { if (h.caida >= 1 && h.t > 1.4) continue; const k = Math.abs(h.a); if (!h.caida) { const n = Math.min(1.64, Math.max(k + dt * 1.25, m ?? 0)); h.a = n * h.dir; if (n >= 1.5) { h.caida = 1e-4; h.t = 0; } } else { h.t += dt; h.a += (1.64 * h.dir - h.a) * Math.min(1, dt * 6); const u = h.t / 0.75; if (u < 1) h.caida = u * u; else { if (!h.pisada) { h.pisada = true; if (this.fx) { const p = h.m.position; this.fx.sonar('metal', p.x, p.y, p.z, 0.8); this.fx.rafaga(p.x, p.y, p.z, 14, 5, 0.4); } } const T = h.t - 0.75; h.caida = T < 0.5 ? 1 - 0.09 * Math.sin((T / 0.5) * Math.PI) : 1; } } this.colgar(h); }
    }
    return g;
  }
  liberar() { this.mundo.remove(this.grupo); this.grupo.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); this.tex?.dispose(); this.luz?.dispose(); }
}

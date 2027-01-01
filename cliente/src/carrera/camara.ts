import * as THREE from 'three';
import type { EstadoAuto, Sacudida } from '../nucleo/tipos';

export interface PlanoSuper { desde: number; hasta: number; fov: number; /** ángulo al empezar, si el plano arranca cerrado */ fovDe?: number; de: number[]; a: number[]; miraDe: number[]; miraA: number[]; /** segunda toma, con corte directo: primero se ve venir la causa y después lo que se cae */ luego?: PlanoSuper }
const env = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), hacia = (dt: number, r: number) => 1 - Math.exp(-dt * r);
/** Cámara de persecución con peso: el auto se adelanta al acelerar, se viene encima al frenar y se corre de costado antes de que la cámara lo siga.
 *  El encuadre deja el techo por debajo del horizonte para leer la pista a más de 150 m. */
export class CamaraCarrera {
  private pos = new THREE.Vector3(); private mira = new THREE.Vector3(); private rumbo = 0; private giro = 0; private rolar = 0; private trauma = 0; private sismo = 0; private t = 0; private lista = false; private vert = 0; private largo = 0; private lado = 0; private vSuave = 0; private curva = 0; private pend = 0; private tmp = new THREE.Vector3();
  camara: THREE.PerspectiveCamera;
  constructor(camara: THREE.PerspectiveCamera) { this.camara = camara; }
  sacudir(s: Sacudida) { const d = Math.hypot(s.x - this.camara.position.x, s.z - this.camara.position.z); this.trauma = Math.min(1, this.trauma + s.fuerza / (1 + (d / 45) ** 2)); }
  /** impacto de una SÚPER: el piso entero se mueve, lento y ancho, esté donde esté el auto */
  terremoto(f: number) { this.sismo = Math.max(this.sismo, f); }
  /** la tierra que sigue temblando después de una SÚPER: un piso, no se acumula */
  temblar(f: number) { this.sismo = Math.max(this.sismo, f); }
  golpe(f: number) { this.trauma = Math.min(1, this.trauma + f); }
  reiniciar() { this.lista = false; this.trauma = 0; }
  actualizar(e: EstadoAuto, dt: number, atras: boolean) {
    this.t += dt; const v = Math.hypot(e.vx, e.vz), k = Math.min(1, v / 74), roto = e.destruido > 0;
    const desliz = v > 6 && !roto ? env(Math.atan2(e.vx, e.vz) - e.rumbo) : 0, obj = e.rumbo + desliz * 0.62; // entre la trompa y la trayectoria: el derrape se ve de costado
    if (!this.lista) { this.lista = true; this.rumbo = obj; this.giro = this.largo = this.lado = this.curva = this.pend = 0; this.vert = e.y; this.vSuave = v; this.camara.fov = 58 + k * k * 32; this.camara.updateProjectionMatrix(); }
    // resorte con masa (amortiguamiento crítico) sobre el rumbo: entra y sale suave, sin latigazo
    if (dt > 0) { const w = roto ? 1.6 : 9.6, n = Math.max(1, Math.ceil(dt * 90)), h = dt / n; for (let i = 0; i < n; i++) { this.giro += (env(obj - this.rumbo) * w * w - this.giro * 2 * w) * h; this.rumbo += this.giro * h; } }
    // peso: la cámara tarda en enterarse de los cambios de velocidad
    this.vSuave += (v - this.vSuave) * hacia(dt, 3.4); this.largo += (Math.max(-0.8, Math.min(0.75, (v - this.vSuave) * 0.16)) - this.largo) * hacia(dt, 10); this.lado += (Math.max(-0.55, Math.min(0.55, -e.velRumbo * (0.18 + k * 0.55))) - this.lado) * hacia(dt, 5.5);
    this.curva += (Math.max(-0.2, Math.min(0.2, e.velRumbo * 0.24)) - this.curva) * hacia(dt, 5); this.vert += (e.y - this.vert) * hacia(dt, 10); this.pend += (-Math.max(-0.2, Math.min(0.2, e.cabeceo)) * 0.35 - this.pend) * hacia(dt, 3);
    const r = this.rumbo + (atras ? Math.PI : 0), sr = Math.sin(r), cr = Math.cos(r), dist = 6.25 - k * 0.55 + this.largo + (roto ? 3 : 0), alto = 2.36 - k * 0.2 + (roto ? 1.3 : 0), l = atras ? 0 : this.lado;
    this.pos.set(e.x - sr * dist + cr * l, this.vert + alto, e.z - cr * dist - sr * l);
    const m = r + (atras ? 0 : this.curva); this.mira.set(this.pos.x + Math.sin(m) * 20, this.pos.y - 1.75 + this.pend * 20, this.pos.z + Math.cos(m) * 20); // mira hacia donde dobla
    const c = this.camara; c.position.copy(this.pos);
    this.trauma = Math.max(0, this.trauma - dt * 0.9); const f = this.trauma * this.trauma + k * k * k * 0.026, n = (s: number, w: number) => Math.sin(this.t * w + s * 17.3) * 0.6 + Math.sin(this.t * w * 2.13 + s * 5.1) * 0.4;
    this.tmp.set(n(1, 31), n(2, 37), n(3, 29)).multiplyScalar(f * 0.55); c.position.add(this.tmp); this.mira.addScaledVector(this.tmp, -0.6);
    if (this.sismo > 0.01) { this.sismo *= Math.exp(-dt * 1.75); const a = this.sismo, w = this.t; this.tmp.set((Math.sin(w * 47) * 0.6 + Math.sin(w * 29) * 0.4) * 0.2, (Math.sin(w * 53 + 1) * 0.55 + Math.sin(w * 34) * 0.45) * 0.34, 0).multiplyScalar(a); c.position.x += this.tmp.x * cr; c.position.z -= this.tmp.x * sr; c.position.y += this.tmp.y; this.mira.y -= this.tmp.y * 1.6; this.mira.x -= this.tmp.x * cr * 1.4; this.mira.z += this.tmp.x * sr * 1.4; } else this.sismo = 0;
    this.rolar += (Math.max(-0.05, Math.min(0.05, e.velRumbo * (0.02 + k * 0.05))) - this.rolar) * hacia(dt, 5);
    c.up.set(0, 1, 0); c.lookAt(this.mira); c.rotateZ(n(4, 23) * f * 0.05 - this.rolar + Math.sin(this.t * 25) * this.sismo * 0.022);
    const fov = 58 + k * k * 32 + e.rebufo * 3 + Math.max(0, Math.min(3, (v - this.vSuave) * 0.65)); /* al acelerar se abre un poco: empuje */ if (Math.abs(c.fov - fov) > 0.02) { c.fov += (fov - c.fov) * hacia(dt, 5); c.updateProjectionMatrix(); }
  }
  /** plano de una SÚPER: k 0..1 recorre el travelling entre dos posiciones mirando al derrumbe */
  cine(p: PlanoSuper, k: number, dt: number) {
    const c = this.camara, u = k * k * (3 - 2 * k), l = (a: number[], b: number[], i: number) => a[i] + (b[i] - a[i]) * u; this.t += dt; this.trauma = Math.max(0, this.trauma - dt * 0.9); const f = this.trauma * this.trauma;
    c.position.set(l(p.de, p.a, 0) + Math.sin(this.t * 31) * f * 0.6, l(p.de, p.a, 1) + Math.sin(this.t * 37) * f * 0.6, l(p.de, p.a, 2)); this.mira.set(l(p.miraDe, p.miraA, 0), l(p.miraDe, p.miraA, 1), l(p.miraDe, p.miraA, 2)); c.up.set(0, 1, 0); c.lookAt(this.mira); const fov = p.fovDe ? p.fovDe + (p.fov - p.fovDe) * u : p.fov; if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); }
  }
  /** plano de llegada: por delante del auto y mirando hacia atrás, siempre adentro de la calzada */
  orbitar(e: EstadoAuto, dt: number, t: number) {
    const c = this.camara, d = 5.4 + Math.min(1.6, t * 0.35), l = 2.1 * Math.sin(0.6 + t * 0.35), sr = Math.sin(e.rumbo), cr = Math.cos(e.rumbo);
    c.position.set(e.x + sr * d - cr * l, e.y + 0.95 + t * 0.06, e.z + cr * d + sr * l); c.up.set(0, 1, 0); c.lookAt(e.x - cr * 0.8, e.y + 0.75, e.z + sr * 0.8); if (c.fov !== 50) { c.fov = 50; c.updateProjectionMatrix(); }
  }
}

// Lo que se sigue rompiendo mientras uno avanza por el camino que abrió una SÚPER (regla 213): pedazos que se sueltan justo adelante, rebotan y quedan a los costados.
// Cada pedazo se suelta según a qué distancia y velocidad viene la cámara: siempre se lo ve caer, a cualquier ritmo. Es sólo de este lado: no viaja por la red ni cambia la carrera de los demás.
import * as THREE from 'three';
import type { Ruta } from '../../nucleo/pista';
import { Azar } from '../azar';
import { Obra } from '../modelado';
import { geoTrozo } from '../escombros';
import { CASCOTE, CHAPA, LADRILLO, LISTON, VIDRIO, type Fx } from '../fx';
import type { Taller } from './base';

export type V3 = [number, number, number];
/** de qué está hecho: manda el sonido y lo que salta al pegar */
export type Hecho = 'piedra' | 'chapa' | 'vidrio' | 'ladrillo' | 'madera';
const G = 16, TIPO: Record<Hecho, [number, string]> = { piedra: [CASCOTE, 'golpe'], chapa: [CHAPA, 'metal'], vidrio: [VIDRIO, 'vidrio'], ladrillo: [LADRILLO, 'golpe'], madera: [LISTON, 'golpe'] };
export interface Caida {
  /** metro de la ruta donde pega por primera vez */ s: number;
  /** de dónde sale: [metros antes (−) o después de `s`, metros a la derecha del eje, altura sobre la calzada]. Con `vivo` se pregunta en el momento */ de: V3; vivo?: () => THREE.Vector3 | null;
  /** dónde va pegando: [metros desde `s`, a la derecha del eje, altura, cuánto sube en ese salto] */ a: [number, number, number, number?][];
  hecho: Hecho; color: number; /** tamaño: polvo, ruido y temblor */ e?: number;
  /** segundos que faltan para llegar cuando pega. Más chico = más encima */ margen?: number; vueltas?: number; /** giro con que termina */ fin?: V3;
  /** se ve en su lugar desde antes */ antes?: boolean; /** quedó en la pista: radio con que se lo puede llevar por delante, y qué parte de la velocidad saca */ pega?: number; frena?: number;
  /** en calidad baja no está */ fino?: boolean; alSoltar?: () => void; alPegar?: (k: number, p: THREE.Vector3) => void;
}
interface Pieza extends Caida { m: THREE.Object3D; t: number; k: number; p: THREE.Vector3[]; T: number[]; v0: number[]; tot: number; q0: THREE.Quaternion; qF: THREE.Quaternion; eje: THREE.Vector3; ida: { v: THREE.Vector3; p: THREE.Vector3; t: number } | null }
interface Pendulo { m: THREE.Object3D; s: number; eje: THREE.Vector3; q0: THREE.Quaternion; ang: number; w: number; t: number; margen: number; f?: () => void }
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3();

export class Sigue {
  grupo = new THREE.Group(); private piezas: Pieza[] = []; private cuelgan: Pendulo[] = []; private hechos: { s: number; margen: number; f: () => void; ya: boolean }[] = []; /** por dónde va el que maneja, en metros de la ruta; NaN si no anda por acá */ sCam = NaN; v = 0; private az = new Azar(4711); private fx: Fx; private bajo: boolean; private paso: number;
  constructor(private T: Taller, private R: Ruta, private /** pedazos propios de la trampa: para que el polvo caiga en el lugar */ nombre = 'sigue') { this.fx = T.fx; this.bajo = !T.sombras; this.paso = R.largo / (R.n - 1); this.grupo.name = nombre; this.grupo.visible = false; T.fx.ctx.escena.add(this.grupo); }
  private i(s: number) { return Math.max(0, Math.min(this.R.n - 1, s / this.paso)); }
  /** punto a `s` metros, `l` a la derecha y a `y` de la calzada */
  P(s: number, l: number, y = 0, o = new THREE.Vector3()) { const r = this.R, f = this.i(s), a = Math.floor(f), b = Math.min(r.n - 1, a + 1), k = f - a, m = (A: Float32Array) => A[a] + (A[b] - A[a]) * k; return o.set(m(r.x) - m(r.tz) * l, m(r.y) + y, m(r.z) + m(r.tx) * l); }
  rumbo(s: number) { const i = Math.round(this.i(s)); return Math.atan2(this.R.tx[i], this.R.tz[i]); }
  /** medio ancho de la calzada */
  w(s: number) { return this.R.ancho[Math.round(this.i(s))] / 2; }
  /** pedazo que cae. La malla viene en coordenadas propias, mirando a +z */
  cae(m: THREE.Object3D, c: Caida) {
    if (c.fino && this.bajo) return; const a = this.az, p: THREE.Vector3[] = [this.P(c.s + c.de[0], c.de[1], c.de[2])], T: number[] = [], v0: number[] = []; for (const [ds, l, y] of c.a) p.push(this.P(c.s + ds, l, y));
    const ru = this.rumbo(c.s), q0 = m.quaternion.clone().premultiply(_q.setFromEuler(_e.set(0, ru, 0))), f = c.fin ?? [a.s() * 0.3, a.s() * 2, a.s() * 0.3], qF = new THREE.Quaternion().setFromEuler(_e.set(f[0], ru + f[1], f[2], 'YXZ'));
    m.userData.vuela = true; /* mientras rebota, o si sale volando al tocarlo: `prueba-paredes` cuenta sólo lo que quedó quieto */ this.grupo.add(m); m.traverse((o) => { o.castShadow = this.T.sombras; o.receiveShadow = true; }); const q: Pieza = { ...c, m, t: -1, k: 0, p, T, v0, tot: 0, q0, qF, eje: new THREE.Vector3(a.s(), a.s() * 0.3, a.s()).normalize(), ida: null }; this.tiempos(q); this.piezas.push(q); this.poner(q, 0);
  }
  /** cuánto dura cada salto: caída libre si no sube, parábola si sube */
  private tiempos(q: Pieza) { q.T.length = q.v0.length = 0; q.tot = 0; q.a.forEach((a, i) => { const y0 = q.p[i].y, y1 = q.p[i + 1].y, al = Math.max(y0, y1) + (a[3] ?? 0), u = Math.sqrt((2 * (al - y0)) / G), d = Math.max(0.12, u + Math.sqrt((2 * (al - y1)) / G)); q.v0.push(u * G); q.T.push(d); q.tot += d; }); }
  /** algo agarrado de una punta: se suelta y queda hamacándose. El origen de la malla es la bisagra; `eje` en coordenadas de la ruta (1,0,0 = cruza la calle) */
  cuelga(m: THREE.Object3D, s: number, l: number, y: number, ang: number, margen = 0.9, eje: V3 = [1, 0, 0], f?: () => void) { if (this.bajo && this.cuelgan.length > 5) return; const r = _q.setFromEuler(_e.set(0, this.rumbo(s), 0)), e = new THREE.Vector3(...eje).applyQuaternion(r); m.position.copy(this.P(s, l, y)); const q0 = m.quaternion.clone().premultiply(r); m.quaternion.copy(q0); m.traverse((o) => { o.castShadow = false; o.receiveShadow = true; }); this.grupo.add(m); this.cuelgan.push({ m, s, eje: e, q0, ang, w: 2.6 + this.az.n(), t: -1, margen, f }); }
  /** algo que pasa (chorro, explosión, chispas) cuando faltan `margen` segundos para llegar a `s` */
  pasa(s: number, margen: number, f: () => void) { this.hechos.push({ s, margen, f, ya: false }); }
  reiniciar() { for (const q of this.piezas) { q.t = -1; q.k = 0; q.ida = null; this.poner(q, 0); } for (const c of this.cuelgan) { c.t = -1; c.m.quaternion.copy(c.q0); } for (const h of this.hechos) h.ya = false; this.grupo.visible = false; this.sCam = NaN; }
  /** ya no cae nada (se entró tarde a la sala): todo en su lugar final */
  terminar() { for (const q of this.piezas) { q.t = q.tot + 1; q.k = q.T.length; this.poner(q, q.tot); q.m.userData.vuela = !!q.pega; } for (const c of this.cuelgan) { c.t = 20; c.m.quaternion.copy(c.q0).premultiply(_q.setFromAxisAngle(c.eje, c.ang)); } for (const h of this.hechos) h.ya = true; }
  private poner(q: Pieza, t: number) {
    let i = 0, u = Math.min(t, q.tot); while (i < q.T.length - 1 && u > q.T[i]) u -= q.T[i++]; const A = q.p[i], B = q.p[i + 1], k = Math.min(1, u / q.T[i]); q.m.position.set(A.x + (B.x - A.x) * k, k >= 1 ? B.y : A.y + q.v0[i] * u - 0.5 * G * u * u, A.z + (B.z - A.z) * k);
    const f = Math.min(1, t / q.tot); q.m.quaternion.copy(q.q0).slerp(q.qF, f); if (f < 1 && f > 0) q.m.quaternion.premultiply(_q.setFromAxisAngle(q.eje, (q.vueltas ?? 1) * 6.283 * (1 - (1 - f) ** 1.4)));
  }
  /** metros de ruta del que maneja; también antes de entrar */
  private ubicar() {
    const r = this.R, c = this.fx.cam; let b = -1, d = 1e9; for (let i = 0; i < r.n; i += 4) { const e = (r.x[i] - c.x) ** 2 + (r.z[i] - c.z) ** 2 + (Math.abs(r.y[i] + 3 - c.y) > 5.5 ? 4000 : 0); if (e < d) { d = e; b = i; } }
    const l = (c.x - r.x[b]) * r.tx[b] + (c.z - r.z[b]) * r.tz[b]; if (b && d > 900) { this.sCam = NaN; return; } this.sCam = b * this.paso + l + 7;
  }
  actualizar(dt: number, activa: boolean) {
    this.grupo.visible = activa; if (!activa || dt <= 0) return; this.ubicar(); const s = this.sCam, c = this.fx.vcam, v = (this.v = Math.max(18, Math.hypot(c.x, c.z))), F = this.fx, a = this.az; if (!(s > -220)) { for (const q of this.piezas) q.m.visible = false; return; }
    for (const h of this.hechos) if (!h.ya && s > -40 && h.s - s < h.margen * v && h.s - s > -6) { h.ya = true; h.f(); }
    for (const q of this.cuelgan) { const d = q.s - s; q.m.visible = d < 190 && d > -30; if (q.t < 0) { if (d > q.margen * v || d < -6) continue; q.t = 0; q.f?.(); } q.t += dt; if (!q.m.visible) continue; const k = 1 - Math.exp(-q.t * 1.5) * Math.cos(q.t * q.w * 1.5); q.m.quaternion.copy(q.q0).premultiply(_q.setFromAxisAngle(q.eje, q.ang * k + (q.t > 2 ? 0.03 * Math.sin(q.t * 1.3) : 0))); }
    for (const q of this.piezas) {
      const d = q.s - s, final = q.s + q.a[q.a.length - 1][0] - s; if (q.t < 0) { q.m.visible = !!q.antes && d < 190 && d > -20; if (s < -40 || d > v * (q.T[0] + (q.margen ?? 0.8)) || d < -4) continue; if (q.vivo) { const p = q.vivo(); if (!p) continue; q.p[0].copy(p); this.tiempos(q); } q.t = 0; q.alSoltar?.(); const e = q.e ?? 1, p = q.p[0]; F.polvareda(p.x, p.y, p.z, 0.8 * e, 2.5, 3, 1.6 * e, 0.45, 1.6); F.escombrar(TIPO[q.hecho][0], a, 5, p.x, p.y, p.z, e, 0.3, e, 0, 1, 0, 3, 0.3 * e, q.color, 5, 0, q.p[1].y); F.sonar(q.hecho === 'chapa' ? 'metal' : 'restos_piedra', p.x, p.y, p.z, 0.6 * e); }
      q.m.visible = (d < 190 && d > -40) || (final < 190 && final > -40); if (q.ida) { const I = q.ida; I.t += dt; q.m.position.copy(I.p).addScaledVector(I.v, I.t); q.m.position.y -= 0.5 * G * I.t * I.t; q.m.quaternion.premultiply(_q.setFromAxisAngle(q.eje, dt * 9)); if (q.m.position.y < q.p[q.p.length - 1].y - 0.5) q.m.position.y = -900; continue; }
      if (q.t >= q.tot) continue; q.t += dt; this.poner(q, q.t); if (q.t >= q.tot) q.m.userData.vuela = !!q.pega; let ac = 0; for (let i = 0; i <= q.k && i < q.T.length; i++) ac += q.T[i]; if (q.k < q.T.length && q.t >= ac) { this.golpe(q, q.p[q.k + 1]); q.k++; q.alPegar?.(q.k, q.m.position); }
    }
  }
  private golpe(q: Pieza, p: THREE.Vector3) { const F = this.fx, a = this.az, e = q.e ?? 1, [tipo, son] = TIPO[q.hecho]; F.derrumbe(p.x, p.y - 0.4, p.z, 1.6 * e, 3, 2.6 * e, 1.5, 3); F.escombrar(tipo, a, Math.round(9 * e), p.x, p.y, p.z, e, 0.3, e, 0, 4, 0, 5, 0.35 * e, q.color, 6, 0, p.y - 0.4); if (q.hecho === 'chapa') F.rafaga(p.x, p.y, p.z, 40, 12, 0.7); F.sonar(son, p.x, p.y, p.z, Math.min(1.6, 0.8 * e)); F.sacudir(p.x, p.y, p.z, 0.35 * e); }
  /** ¿se llevó algo por delante? El pedazo sale volando y el auto pierde un poco de velocidad: molesta, no destruye */
  tocar(e: { x: number; y: number; z: number; vx: number; vz: number }): number {
    if (!this.grupo.visible) return 1; for (const q of this.piezas) { if (!q.pega || q.t < 0 || q.ida) continue; const p = q.m.position, r = q.pega + 1.1; if (Math.abs(p.y - e.y) > 1.6 || (p.x - e.x) ** 2 + (p.z - e.z) ** 2 > r * r) continue;
      const a = this.az, v = Math.hypot(e.vx, e.vz), lado = (p.x - e.x) * -e.vz + (p.z - e.z) * e.vx > 0 ? 1 : -1; if (v < 4) continue; _v.set(-e.vz, 0, e.vx).multiplyScalar((lado * a.r(5, 9)) / v); q.ida = { v: new THREE.Vector3(e.vx * 0.9 + _v.x, a.r(6, 9), e.vz * 0.9 + _v.z), p: p.clone(), t: 0 }; q.t = q.tot; q.k = q.T.length; const F = this.fx; F.rafaga(p.x, p.y + 0.4, p.z, 70, 15, 0.7); F.escombrar(TIPO[q.hecho][0], a, 10, p.x, p.y + 0.5, p.z, 0.6, 0.3, 0.6, e.vx * 0.5, 5, e.vz * 0.5, 5, 0.3, q.color, 6, 0, p.y - 0.3); F.sonar(TIPO[q.hecho][1], p.x, p.y, p.z, 1.3); return 1 - (q.frena ?? 0.07); } return 1;
  }
  liberar() { this.grupo.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); this.grupo.removeFromParent(); void this.nombre; }
}

/** piezas comunes, en coordenadas propias y con el origen en el medio */
export class Piezas {
  private a = new Azar(909); constructor(private T: Taller, /** en un túnel, sin sombras, lo claro brilla: se oscurece */ private tono = 1) {}
  private c(col: number) { return new THREE.Color(col).multiplyScalar(this.tono).getHex(); }
  private fin(o: Obra) { return o.malla(this.T.mats.base, this.T.sombras); }
  /** cascote grande con hierros */
  piedra(w: number, h: number, d: number, col: number, hierros = 4) { const o = new Obra(), a = this.a, H = { reg: 'hormigon', rug: 0.9, met: 0 }; o.geo(geoTrozo(w, h, d, 2300 + a.i(80), 2, 0.34), 0, 0, 0, this.c(col), H); o.geo(geoTrozo(w * 0.55, h * 0.7, d * 0.6, 2300 + a.i(80), 2, 0.4), w * 0.3, h * 0.2, -d * 0.25, this.c(col), { ...H, ry: a.n() * 3 }); for (let i = 0; i < hierros; i++) { const x = a.s() * w * 0.4, z = (a.n() < 0.5 ? -1 : 1) * d * 0.4; o.barra([x, a.s() * h * 0.3, z], [x + a.s() * 0.5, a.s() * h * 0.6, z * (1.5 + a.n() * 0.6)], 0.05, 0x6a3a22, { met: 0.5 }); } return this.fin(o); }
  /** placa de cielorraso con su perfil y cables */
  panel(w: number, l: number, col = 0xd8d4ca, luz = false) { const o = new Obra(), a = this.a; o.caja(w, 0.12, l, 0, 0, 0, this.c(col), { rug: 0.8 }); for (const x of [-1, 1]) o.caja(0.08, 0.16, l, x * w * 0.5, 0.06, 0, 0x8f9498, { met: 0.6, rug: 0.4 }); for (const z of [-1, 0, 1]) o.caja(w, 0.1, 0.08, 0, 0.1, z * l * 0.48, 0x8f9498, { met: 0.6, rug: 0.4 }); if (luz) o.caja(w * 0.3, 0.06, l * 0.7, 0, -0.08, 0, 0xfff0cc, { em: 2.4 }); for (let i = 0; i < 4; i++) { const x = a.s() * w * 0.4, z = a.s() * l * 0.4; o.barra([x, 0.1, z], [x + a.s() * 0.4, 0.6 + a.n() * 0.7, z + a.s() * 0.4], 0.035, 0x1a1a1c); } return this.fin(o); }
  /** perfil doble T de acero, a lo largo de z */
  viga(l: number, h: number, col: number) { const o = new Obra(), m = { rug: 0.55, met: 0.4 }; o.caja(h * 0.16, h, l, 0, 0, 0, this.c(col), m); for (const y of [-1, 1]) o.caja(h * 0.7, h * 0.12, l, 0, y * h * 0.5, 0, this.c(col), m); for (let z = -l / 2 + 0.8; z < l / 2; z += 1.6) o.caja(h * 0.66, h * 0.9, 0.06, 0, 0, z, this.c(col), m); return this.fin(o); }
  /** chapa arrancada, doblada */
  chapa(w: number, h: number, col: number, guarda?: number) { const o = new Obra(), m = { rug: 0.4, met: 0.35 }; o.caja(w, 0.07, h * 0.5, 0, 0, -h * 0.24, this.c(col), { ...m, rx: 0.14 }); o.caja(w, 0.07, h * 0.5, 0, 0, h * 0.24, this.c(col), { ...m, rx: -0.2 }); if (guarda !== undefined) o.caja(w * 1.01, 0.09, h * 0.16, 0, 0.02, h * 0.3, this.c(guarda), { ...m, rx: -0.2 }); return this.fin(o); }
  /** ventana con marco: el vidrio todavía adentro */
  ventana(w: number, h: number, marco = 0xd6d9dc) { const o = new Obra(), m = { rug: 0.4, met: 0.4 }; for (const x of [-1, 0, 1]) o.caja(0.12, 0.12, h, x * w * 0.5, 0, 0, marco, m); for (const z of [-1, 1]) o.caja(w, 0.12, 0.12, 0, 0, z * h * 0.5, marco, m); o.caja(w * 0.48, 0.03, h * 0.94, -w * 0.25, 0, 0, 0x6f97a6, { rug: 0.05, met: 0.6 }); o.caja(w * 0.44, 0.03, h * 0.5, w * 0.24, 0, -h * 0.2, 0x6f97a6, { rug: 0.05, met: 0.6 }); return this.fin(o); }
  /** tubo de luz con la bisagra en una punta, sobre +z */
  tubo(l: number, col = 0xdfe9ee) { const o = new Obra(); o.caja(0.32, 0.12, l, 0, 0, l / 2, 0x6b6f72, { met: 0.4 }); o.caja(0.18, 0.08, l * 0.92, 0, -0.09, l / 2, col, { em: 2.6 }); o.barra([0, 0, 0.1], [0, 0.5, 0], 0.03, 0x1a1a1c); return this.fin(o); }
}

// El subte que sí anda: una formación de la línea D que sale de la estación 9 de Julio justo cuando cae la punta del Obelisco. Corre por la vía de la izquierda al lado del que maneja, va perdiendo puertas, ventanas y ruedas, y termina descarrilada contra la pared.
// Nunca pisa la calzada. Lo que suelta sí: se puede esquivar, y si se lo lleva puesto frena un poco.
import * as THREE from 'three';
import { lim } from '../azar';
import { Obra } from '../modelado';
import type { Taller } from './base';
import type { Caida, Hecho, Sigue } from './sigue';

const COCHES = 3, LARGO = 17.4, PASO = 18.5, /** dónde espera la trompa, dónde descarrila y dónde queda (metros de la ruta) */ INICIO = 300, DESCARRILA = 585, FINAL = 628, CREMA = 0xb9b098, VERDE = 0x1d6b45, GRIS = 0x4c5052;
/** metros a la izquierda del eje por donde va */
const via = (S: Sigue, s: number) => -(S.w(s) + 2);

export class SubteTren {
  private g = new THREE.Group(); private coche: THREE.Mesh[] = []; private u = INICIO; private v = 0; private golpeado = false; private tQuieto = 0; private junta = 0;
  constructor(private T: Taller, private S: Sigue) {
    const o = new Obra(), bajo = !T.sombras, M = { rug: 0.42, met: 0.25 }, oscuro = { rug: 0.9, met: 0.1 };
    o.caja(2.44, 0.95, LARGO, 0, 1.35, 0, VERDE, M); o.caja(2.44, 1.05, LARGO, 0, 2.34, 0, CREMA, M); o.caja(2.46, 0.09, LARGO, 0, 1.86, 0, 0xc9a13a, M); o.caja(2.44, 0.3, LARGO, 0, 3.0, 0, CREMA, M); o.caja(2.1, 0.24, LARGO - 0.4, 0, 3.26, 0, GRIS, M); o.caja(1.95, 0.5, LARGO - 2, 0, 0.72, 0, 0x17181a, oscuro);
    for (const s of [-1, 1]) { for (let z = -7.4; z < 8; z += 2.1) { const puerta = Math.abs(z + 5.3) < 0.1 || Math.abs(z - 1) < 0.1 || Math.abs(z - 7.3) < 0.1; if (puerta) { o.caja(0.06, 1.95, 1.5, s * 1.24, 1.93, z, 0x8e9294, M); for (const k of [-0.37, 0.37]) o.caja(0.05, 0.85, 0.52, s * 1.28, 2.35, z + k, 0xffe2a4, { rug: 0.2, em: 1.1 }); } else { o.caja(0.05, 0.84, 1.62, s * 1.235, 2.38, z, 0xffe2a4, { rug: 0.2, em: 1.1 }); if (!bajo) o.caja(0.06, 0.06, 1.62, s * 1.25, 2.55, z, 0x35393a, M); } }
      for (const z of [-6, -4.2, 4.2, 6]) o.rueda(s * 0.78, 0.46, z, 0.46, 0.16); }
    for (const z of [-5.1, 5.1]) o.caja(1.9, 0.34, 3, 0, 0.5, z, 0x101112, oscuro); if (!bajo) for (const z of [-5.5, -1.8, 1.8, 5.5]) o.caja(1.1, 0.3, 1.8, 0, 3.5, z, 0x6b6f70, M);
    for (const s of [-1, 1]) { o.caja(2.3, 0.8, 0.06, 0, 2.38, s * (LARGO / 2 + 0.01), 0x1a2226, { rug: 0.1, met: 0.5 }); o.caja(0.07, 1.9, 0.08, 0.4, 1.95, s * (LARGO / 2 + 0.03), CREMA, M); for (const x of [-0.85, 0.85]) o.caja(0.3, 0.2, 0.08, x, 1.25, s * (LARGO / 2 + 0.03), s > 0 ? 0xfff2d0 : 0xff2010, { em: s > 0 ? 3 : 2 }); o.caja(1.1, 0.24, 0.07, 0, 2.95, s * (LARGO / 2 + 0.03), 0xffb040, { em: 1.6 }); }
    const geo = o.geometria(); for (let i = 0; i < COCHES; i++) { const m = new THREE.Mesh(geo, T.mats.base); m.castShadow = false; m.receiveShadow = true; m.name = 'subte_coche'; this.coche.push(m); this.g.add(m); } S.grupo.add(this.g); this.poner(0); this.piezas();
  }
  /** la cola del tren y la trompa, en metros */
  get cola() { return this.u - (COCHES - 1) * PASO - LARGO; }
  /** lo que va perdiendo: sale del tren, esté donde esté en ese momento, y pega adelante del que viene */
  private piezas() {
    const S = this.S, mats = this.T.mats, sale = (s: number, y: number) => () => { const q = lim(s - 10, this.cola + 2, this.u - 2); return this.golpeado && Math.abs(q - s) < 48 ? S.P(q, via(S, q) + 1.3, y) : null; }, M = { rug: 0.45, met: 0.35 }, malla = (f: (o: Obra) => void) => { const o = new Obra(); f(o); return o.malla(mats.base, false); };
    const puerta = () => malla((o) => { o.caja(1.5, 0.08, 1.95, 0, 0, 0, 0x8e9294, M); o.caja(1.1, 0.1, 0.8, 0, 0.01, 0.35, 0x31444a, { rug: 0.1, met: 0.5 }); o.caja(1.5, 0.1, 0.12, 0, 0, -0.9, 0xc9a13a, M); }), panel = () => malla((o) => { o.caja(1.6, 0.07, 1.5, 0, 0.05, -0.7, VERDE, { ...M, rx: 0.16 }); o.caja(1.6, 0.07, 1.3, 0, 0.05, 0.6, CREMA, { ...M, rx: -0.2 }); }), eje = () => malla((o) => { o.cil(0.07, 0.07, 1.7, 0, 0, 0, 0x6b6f72, { rz: Math.PI / 2, met: 0.8, rug: 0.4 }); for (const x of [-0.75, 0.75]) o.rueda(x, 0, 0, 0.46, 0.16); }), asiento = () => malla((o) => { o.caja(1.9, 0.14, 0.5, 0, 0, 0, 0x244f8c, { rug: 0.8 }); o.caja(1.9, 0.6, 0.12, 0, 0.3, -0.26, 0x244f8c, { rug: 0.8, rx: -0.2 }); for (const x of [-0.8, 0.8]) o.caja(0.08, 0.4, 0.4, x, -0.24, 0, 0x8e9294, M); }), rejilla = () => malla((o) => { o.caja(1.1, 0.3, 1.8, 0, 0, 0, 0x6b6f70, M); for (let z = -0.7; z < 0.8; z += 0.28) o.caja(1.12, 0.05, 0.1, 0, 0.16, z, 0x2c2f30, M); });
    const caen: [number, () => THREE.Mesh, number, Hecho, number, [number, number, number, number?][], boolean?][] = [
      [318, puerta, 0.9, 'chapa', 2.2, [[0, -6.5, 0.2], [9, -3.4, 0.15, 0.8], [15, -2.2, 0.1, 0.3]]], [352, panel, 0.9, 'chapa', 1.8, [[0, -7.6, 0.2], [8, -8.6, 0.2, 0.6]], true], [378, eje, 1, 'chapa', 0.8, [[0, -6, 0.46], [13, -1, 0.46, 1.1], [24, 3.6, 0.46, 0.5], [31, 6, 0.46, 0.1]]],
      [412, asiento, 1, 'madera', 2.2, [[0, -7, 0.4], [7, -5, 0.35, 0.5]], true], [438, puerta, 0.9, 'chapa', 2.2, [[0, -3, 0.15], [11, 1.6, 0.12, 1], [17, 3, 0.1, 0.2]]], [474, rejilla, 0.9, 'chapa', 3.6, [[0, -5.6, 0.25], [10, -7.4, 0.2, 0.9]]], [505, eje, 1, 'chapa', 0.8, [[0, -7, 0.46], [12, -3.6, 0.46, 1], [22, -0.6, 0.46, 0.4]]],
      [528, panel, 0.9, 'chapa', 2, [[0, -4, 0.2], [9, 0.5, 0.15, 0.9]], true], [556, puerta, 0.9, 'chapa', 2.2, [[0, -7, 0.15], [10, -5.4, 0.1, 0.8]]] ];
    for (const [s, f, pega, hecho, y, a, fino] of caen) { const c: Caida = { s, de: [-10, via(S, s) + 1.3, y], vivo: sale(s, y), a, hecho, color: 0x8e9294, e: 0.55, margen: 0.85, vueltas: 2, fin: [0, 2, 0], pega, frena: 0.06, fino, alSoltar: () => this.chispazo(s - 8, 50) }; S.cae(f(), c); }
  }
  private chispazo(s: number, n: number, y = 1.4) { const F = this.T.fx, p = this.S.P(s, via(this.S, s) + 1.2, y); F.rafaga(p.x, p.y, p.z, n, 15, 0.8, 14, 9, 4); F.rafaga(p.x, p.y + 0.6, p.z, n >> 1, 9, 0.5, 6, 9, 16); F.sonar('metal', p.x, p.y, p.z, 1.1); }
  /** le cayó la punta del Obelisco en el techo */
  golpe(p: THREE.Vector3) { this.golpeado = true; const F = this.T.fx; F.rafaga(p.x, p.y, p.z, 160, 22, 1, 14, 9, 4); F.rafaga(p.x, p.y + 0.5, p.z, 90, 14, 0.7, 6, 9, 16); F.sonar('metal', p.x, p.y, p.z, 2); F.sonar('vidrio', p.x, p.y, p.z, 1.4); F.sacudir(p.x, p.y, p.z, 0.9); }
  reiniciar() { this.u = INICIO; this.v = 0; this.golpeado = false; this.tQuieto = 0; this.poner(0); }
  private poner(t: number) {
    const S = this.S, fuera = lim((this.u - DESCARRILA) / (FINAL - DESCARRILA)); for (let i = 0; i < COCHES; i++) {
      const c = this.coche[i], s = this.u - LARGO / 2 - i * PASO, a = S.P(s - 6, via(S, s - 6)), b = S.P(s + 6, via(S, s + 6)), m = this.golpeado ? Math.min(1, this.v / 20) : 0.15, k = fuera * [1, 0.6, 0.35][i]; c.position.copy(a).add(b).multiplyScalar(0.5); c.position.y += 0.03 + 0.03 * m * Math.sin(t * 31 + i * 2);
      c.rotation.set(Math.atan2(a.y - b.y, 12) + 0.004 * m * Math.sin(t * 17 + i), Math.atan2(b.x - a.x, b.z - a.z) + k * [0.035, -0.03, 0.02][i], 0.016 * m * Math.sin(t * 13 + i * 1.7) - k * 0.1, 'YXZ'); }
  }
  private reloj = 0;
  actualizar(dt: number) {
    const S = this.S, s = S.sCam, F = this.T.fx; this.g.visible = s > 90 && s < 700 && s > this.cola - 210 && s < this.u + 60; if (!(s > 130)) return; this.reloj += dt; const antes = this.u;
    if (this.u < FINAL) { const meta = this.u > DESCARRILA ? Math.max(5, 46 * Math.sqrt(1 - (this.u - DESCARRILA) / (FINAL - DESCARRILA))) : !this.golpeado ? 5 : Math.min(52, Math.max(16, (s + 78 - this.u) * 1.6 + S.v)); this.v += lim(meta - this.v, -60 * dt, (this.golpeado ? 30 : 3) * dt); this.u = Math.min(FINAL, this.u + this.v * dt); if (this.u >= FINAL) { this.v = 0; const p = S.P(FINAL, via(S, FINAL), 1); F.derrumbe(p.x, p.y - 1, p.z, 4, 7, 5, 2.4, 4); F.sonar('golpe', p.x, p.y, p.z, 1.8); F.sonar('metal', p.x, p.y, p.z, 1.8); F.sacudir(p.x, p.y, p.z, 1); } }
    this.poner(this.reloj); if (!this.g.visible) return; const a = F.az, c = this.cola;
    if (this.v > 8 && this.golpeado) { const n = this.u > DESCARRILA ? 60 : 26; if (a.n() < dt * n) { const q = a.r(c, this.u), p = S.P(q, via(S, q) + (a.n() < 0.5 ? 1 : -1), 0.2); F.rafaga(p.x, p.y, p.z, 14, 9, 0.6, 14, 9, 4, 0.04); } this.junta += this.u - antes; if (this.junta > 9) { this.junta = 0; const p = S.P(this.u - 20, via(S, this.u - 20), 1); F.sonar('golpe', p.x, p.y, p.z, 0.55); } if (antes < DESCARRILA && this.u >= DESCARRILA) this.chispazo(this.u, 160, 0.4); }
    if (this.golpeado) { const p = S.P(c + 7, via(S, c + 7), 3.6); F.humareda(p.x, p.y, p.z, 1, 2.2, 5, dt, 0.16, 1.6, 2, 0.5); if (this.u >= FINAL) { this.tQuieto += dt; if (a.n() < dt * 2.4) this.chispazo(a.r(c, this.u), 16, 2.6); } }
  }
  liberar() { this.coche[0].geometry.dispose(); }
}

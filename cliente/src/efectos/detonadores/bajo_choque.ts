// Paseo del Bajo después de que cae la Torre Renoir: los camiones que venían de frente frenan, se cruzan y vuelcan del otro lado del separador, y parte de la carga cae en la pista. Más para ver que para castigar.
import * as THREE from 'three';
import { Obra } from '../modelado';
import { ejeBajo } from '../../mundo/bajo';
import type { Taller } from './base';
import { Piezas, Sigue } from './sigue';

/** tipo de camión (0 contenedor, 1 cisterna, 2 volcador), z donde termina, metros a la derecha del eje del Bajo, giro y vuelco finales, y si choca o está parado en la cola */
const LISTA: [number, number, number, number, number, boolean][] = [[0, 44, -9.4, 0.42, 0.1, true], [1, 104, -9.6, 0.3, 1.5, true], [2, 176, -9.8, -0.5, 0.06, true], [0, 214, -13, 0.03, 0, false], [1, 205, -7.7, -0.05, 0, false]];
interface Cam { m: THREE.Mesh; s: number; z: number; l: number; giro: number; vuelco: number; choca: boolean; t: number }

export class ChoqueBajo {
  private cam: Cam[] = [];
  constructor(private T: Taller, private S: Sigue) {
    const F = T.fx, r = T.pista.ruta('bajo'), paso = r.largo / (r.n - 1), sDe = (z: number) => { let b = 0, d = 1e9; for (let i = 0; i * paso < 560; i++) { const e = Math.abs(r.z[i] - z); if (e < d) { d = e; b = i; } } return b * paso; }, mat: THREE.InstancedMesh[] = []; F.ctx.escena.traverse?.((o) => { if (/^camiones_/.test(o.name)) mat[+o.name.slice(9)] = o as THREE.InstancedMesh; });
    if (mat.length === 3) for (const [k, z, l, giro, vuelco, choca] of LISTA) { const m = new THREE.Mesh(mat[k].geometry, mat[k].material); m.castShadow = T.sombras; m.receiveShadow = true; m.name = 'camion_chocado'; m.rotation.order = 'YXZ'; S.grupo.add(m); this.cam.push({ m, s: sDe(z), z, l, giro, vuelco, choca, t: -1 }); }
    const P = new Piezas(T, 0.85), caja = (c: number, e: number) => { const o = new Obra(); o.caja(1.1 * e, 0.9 * e, 1.1 * e, 0, 0, 0, c, { rug: 0.9 }); for (const s of [-1, 1]) { o.caja(1.16 * e, 0.1, 0.12, 0, s * 0.3 * e, 0.54 * e, 0x6d4a2a, { rug: 0.9 }); o.caja(0.12, 0.96 * e, 1.14 * e, s * 0.5 * e, 0, 0, 0x6d4a2a, { rug: 0.9 }); } return o.malla(T.mats.base, false); }, rueda = () => { const o = new Obra(); o.rueda(0, 0, 0, 0.52, 0.36); return o.malla(T.mats.base, false); };
    const [a, b, c] = LISTA.map((q) => sDe(q[1])), C = 0xb9b2a6;
    // lo que todavía se descuelga de la torre, al pasarle por abajo
    S.cae(P.piedra(1.7, 1, 1.5, C), { s: 205, de: [0, -7, 8], a: [[0, -8.8, 0.5], [3, -11.2, 0.7, 0.6]], hecho: 'piedra', color: C, e: 1.1, margen: 0.7 }); S.cae(P.ventana(2.6, 2), { s: 222, de: [0, 6, 8.5], a: [[0, 5, 0.2], [5, 7.6, 0.15, 0.4]], hecho: 'vidrio', color: 0xbfd8e2, e: 0.9, margen: 0.8, fin: [0.1, 0.5, 0.1] }); S.cae(P.viga(5, 0.6, 0x8a8f92), { s: 238, de: [0, 9, 8], a: [[0, 10.4, 0.7]], hecho: 'chapa', color: 0x8a8f92, e: 1, margen: 0.8, fin: [0.2, 0.3, 0.3], fino: true });
    // la carga que salta por encima del separador
    S.cae(caja(0xa87c48, 1.1), { s: a + 2, de: [8, 11.5, 2.6], a: [[0, 6.5, 0.5, 0.8], [-6, 3.6, 0.5, 0.7], [-9, 2.6, 0.5, 0.1]], hecho: 'madera', color: 0xa87c48, e: 0.7, margen: 0.85, vueltas: 1, pega: 0.8, frena: 0.05 }); S.cae(caja(0x9a6f40, 0.9), { s: a + 16, de: [-4, 11.5, 2.8], a: [[0, 8, 0.4, 1], [4, 6.8, 0.4, 0.3]], hecho: 'madera', color: 0x9a6f40, e: 0.6, margen: 0.8, vueltas: 2, pega: 0.7, frena: 0.04, fino: true });
    S.cae(rueda(), { s: b - 6, de: [10, 11, 1.4], a: [[0, 5, 0.5, 1.4], [-10, -1.5, 0.5, 1], [-18, -6, 0.3, 0.5]], hecho: 'chapa', color: 0x222222, e: 0.5, margen: 1, vueltas: 3, fin: [0, 0, 1.5], pega: 0.7, frena: 0.05 });
    for (const [d, l, e] of [[-4, 7, 1], [5, 4.4, 0.75], [12, 7.8, 1.1]]) S.cae(P.piedra(1.1 * e, 0.8 * e, e, 0x6a5a48, 0), { s: c + d, de: [3, 11.5, 2.6], a: [[0, l + 1.6, 0.4, 0.9], [-4, l, 0.35, 0.5]], hecho: 'piedra', color: 0x6a5a48, e: 0.7 * e, margen: 0.85, pega: 0.8 * e, frena: 0.05 * e });
    // el techo de la calle que cruza y el del túnel, que aguantaron el sacudón a medias
    for (const [s, l, e, y] of [[sDe(158), -6, 1.1, 6], [690, 7, 1, 7], [770, -7, 0.9, 7], [860, 6.5, 1.1, 7]]) S.cae(P.piedra(1.5 * e, 0.8 * e, 1.3 * e, 0x8f897e), { s, de: [0, l, y], a: [[0, l * 1.2, 0.4], [3, Math.sign(l) * (S.w(s) + 0.2), 0.5, 0.5]], hecho: 'piedra', color: 0x8f897e, e: 0.9 * e, margen: 0.75 });
    for (const [s, l, g] of [[660, -4, 1], [735, 4, 0.8], [820, -4, 1.2]]) S.cuelga(P.tubo(3), s, l, 7.1, g, 1, [1, 0, 0], () => { const p = S.P(s, l, 6.6); F.rafaga(p.x, p.y, p.z, 50, 9, 0.8, 7, 10, 17, 0.035); F.sonar('metal', p.x, p.y, p.z, 0.7); });
  }
  reiniciar() { for (const c of this.cam) c.t = -1; }
  actualizar(dt: number) {
    const S = this.S, F = this.T.fx, a = F.az; for (const c of this.cam) {
      const D = c.s - S.sCam; c.m.visible = D < 250 && D > -25; if (!c.m.visible) continue; if (c.t < 0 && c.choca && D < 1.9 * S.v) { c.t = 0; F.sonar('bocina_barco', ejeBajo(c.z) + c.l, -5, c.z, 0.5); F.sonar('derrape', ejeBajo(c.z) + c.l, -6, c.z, 1.3); }
      const T = 1.5, antes = c.t; if (c.t >= 0) c.t += dt; const k = c.choca ? Math.max(0, Math.min(1, c.t / T)) : 1, u = 1 - (1 - k) ** 2, lejos = c.t < 0 && c.choca ? 34 + Math.max(0, D - 1.9 * S.v) * 0.35 : 34 * (1 - u), z = c.z + lejos, v = Math.min(1, Math.max(0, (k - 0.35) / 0.65)), w = v * v * (3 - 2 * v), x = ejeBajo(z) + c.l - (1 - w) * (c.choca ? 0.6 : 0), y = -7 + (c.vuelco > 1 ? 1.15 * Math.sin(w * 1.57) : 0);
      c.m.position.set(x, y, z); c.m.rotation.set(0, Math.PI + c.giro * w, c.vuelco * w * (c.vuelco > 1 ? 1 : Math.sin(k * 5)));
      if (c.t >= 0 && k < 1) { if (a.n() < dt * 40) F.rafaga(x + a.s() * 1.6, -6.6, z + a.s() * 5, 14, 9, 0.6); if (a.n() < dt * 16) F.polvareda(x, -7, z, 1, 3, 3, 2, 0.45, 1.5); }
      if (antes >= 0 && antes < T * 0.62 && c.t >= T * 0.62) { F.explosion(x, -5.5, z - 5, c.vuelco > 1 ? 1.1 : 0.7, { semilla: 900 + c.z, escombros: 14, humo: 0.3, onda: false }); F.rafaga(x + 1, -5.5, z, 160, 20, 1); F.sonar('metal', x, -5, z, 1.8); F.sonar('golpe', x, -5, z, 1.5); F.sacudir(x, -7, z, 0.9); }
      if (c.t > T && D < 140 && c.choca && c.vuelco > 1) F.fuego(x - 1, -5.4, z - 3, 1.2, 2.4, dt, 0.7);
    }
  }
}

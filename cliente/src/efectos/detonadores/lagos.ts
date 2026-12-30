// SÚPER de los lagos de Palermo: vuela el viaducto con el tren encima. Los arcos se hunden, los coches pegan un salto corto, caen con lo que los sostenía y se desparraman al costado (la cuenta está en descarrilo.ts), y la calle salta en pedazos que quedan de rampas sobre el agua.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { DefDetonador } from '../../nucleo/tipos';
import { Azar, lin, mez } from '../azar';
import { Obra } from '../modelado';
import type { Taller } from './base';
import { CASCOTE, CHAPA, LADRILLO, VIDRIO } from '../fx';
import { geoTrozo } from '../escombros';
import type { Trozo } from './icono';
import { CONC, HO, Rampa, type V3 } from './rampa';
import { Malla } from '../../mundo/geo';
import { cocheLocal, CORTE, LINEAS, YV } from '../../mundo/costanera/viaducto';
import { bote } from '../../mundo/costanera/cosas';
import { descarrilar, type Marcha } from './descarrilo';

const L0 = LINEAS[0], LAD = 0x8f3f26, AC: number[] = [0]; for (let i = 1; i < L0.length; i++) AC.push(AC[i - 1] + Math.hypot(L0[i][0] - L0[i - 1][0], L0[i][1] - L0[i - 1][1]));
/** punto de la vía a `s` metros del principio */
const via = (s: number) => { let i = 1; while (i < L0.length - 1 && AC[i] < s) i++; const [a, b] = L0[i - 1], [c, d] = L0[i], l = AC[i] - AC[i - 1], k = (s - AC[i - 1]) / l, tx = (c - a) / l, tz = (d - b) / l; return { x: a + (c - a) * k, z: b + (d - b) * k, tx, tz }; };
const sDe = (x: number, z: number) => { let m = 1e9, s = 0; for (let q = 0; q < 700; q += 1) { const p = via(q), d = Math.hypot(p.x - x, p.z - z); if (d < m) { m = d; s = q; } } return s; };
const YT = YV + 0.18, /** la explosión que lo saca de la vía */ T0 = 1.05, POSE = [0, 0, 0, 0, 0, 0], E = new THREE.Euler(0, 0, 0, 'YXZ');

export class LagosRompe extends Rampa {
  protected TC = 3.6; readonly trasCurva = true; private coches: Trozo[] = []; private marcha!: Marcha; private sA = sDe(...CORTE.a); private sB = sDe(...CORTE.b); private fuegos: V3[] = [];
  constructor(def: DefDetonador, T: Taller) {
    super(def, T); this.duracion = 8.4; const a = new Azar(4747), r = this.R, dx = CORTE.b[0] - CORTE.a[0], dz = CORTE.b[1] - CORTE.a[1], l = Math.hypot(dx, dz), n: V3 = [dx / l, 0, dz / l], d0 = CORTE.a[0] * n[0] + CORTE.a[1] * n[2], K = 13, tr = l / K, F = this.fx, az = this.az, TC = this.TC;
    this.tomar('viaducto', [...Array.from({ length: K - 1 }, (_, i) => ({ n, d: d0 + (i + 1) * tr })), { n: [0, 1, 0], d: 5.1 }], (c) => { const k = Math.max(0, Math.min(K - 1, Math.floor((c[0] * n[0] + c[2] * n[2] - d0) / tr))); return (c[1] > 5.1 ? 'T' : 'A') + k; });
    const cae = (k: number) => 0.75 + k * 0.17;
    for (const q of this.tr) { const k = +q.k.slice(1); q.t0 = cae(k); if (q.k[0] === 'A') { q.t0 += 0.1; q.dur = 0.8; q.B = { p: new THREE.Vector3(q.c.x + a.s(), q.c.y - 3.4, q.c.z + a.s()), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(a.s() * 0.16, a.s() * 0.1, a.s() * 0.16)) }; } else { q.dur = 0.85; const pend = (k % 2 ? 1 : -1) * a.r(0.1, 0.3), pu = k === 0 || k === K - 1; q.B = { p: new THREE.Vector3(q.c.x + a.s() * 1.5, pu ? 4.3 : a.r(1.7, 2.8), q.c.z + a.s() * 1.5), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(-n[2], 0, n[0]), pu ? (k ? 1 : -1) * -0.42 : pend).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...n), a.s() * 0.2)) }; } }
    // el tren: seis coches; cuatro se caen con el viaducto y los dos últimos frenan arriba
    const M = new Malla(); cocheLocal(true)(M); const g = M.geometria(); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(g, this.matMundo); m.castShadow = T.sombras; m.receiveShadow = true; m.visible = false; m.name = 'trozo_coche' + i; this.W.add(m); const q: Trozo = { k: 'coche' + i, m, c: new THREE.Vector3(), t0: 0, dur: 1, alto: 0, giro: new THREE.Vector3(1, 0, 0), vueltas: 0 }; this.tr.push(q); this.coches.push(q); }
    // el piso que tiene abajo: el tablero mientras baja, después el montón de escombro, y a los costados el pasto
    const piso = (x: number, z: number, t: number) => { const av = (x - CORTE.a[0]) * n[0] + (z - CORTE.a[1]) * n[2], la = Math.abs((x - CORTE.a[0]) * -n[2] + (z - CORTE.a[1]) * n[0]); if (av < 0 || av > l || la > 9) return 0; const k = Math.min(K - 1, Math.floor(av / tr)), f = lin(t, cae(k), cae(k) + 0.85) ** 2, monton = 2.5 * (1 - lin(la, 4.5, 9)); return la < 4.9 ? mez(YT, monton, f) : monton * f; };
    this.marcha = descarrilar({ via, piso, riel: YT, coches: 6, largo: 23.4, s0: this.sA + 12, vel: 27, t0: T0, borde: this.sA + 6, frenan: 4, dura: this.duracion, golpe: [[4.4, 7.5, 2, 1.45], [3.6, -4, 6, 0.5], [2.6, 6.5, -4, -1.35], [0, 1.5, 0, 0.25]] });
    // la calle nueva: dos lagos, cada uno con sus rampas
    const tramos: [number, number][] = []; for (let i = 0, e = -1; i <= r.n; i++) { const p = i < r.n && r.propio[i]; if (p && e < 0) e = i; if (!p && e >= 0) { tramos.push([e, i - 1]); e = -1; } }
    const o = new Obra(), agua = (x: number, z: number) => (x > -1612 && x < -1476) || (x > -1308 && x < -1186 && z < 428); tramos.forEach(([u, v]) => { this.calleRota(u, v, a, { paso: 6, esp: 1.5, bajo: -5, alto: 7, est: (k) => (k % 4 === 0 ? 'asfalto' : 'via') }); let i = u; while (i < v) { const w = agua(r.x[i], r.z[i]); let j = i; while (j < v && agua(r.x[j], r.z[j]) === w) j++; this.apoyos(o, i, j, a, w ? [...CONC, 0x55555a, 0x8f897e] : CONC, w ? -1.4 : 0); i = j; } this.cordon(o, Math.max(0, u - 6), u + 3, [...CONC, LAD], a, 0.9, 2); });
    // pedazos que asoman del agua, durmientes y rieles retorcidos
    for (let i = 0; i < 46; i++) { const [u, v] = tramos[i % 2], k = u + a.i(Math.max(1, v - u)), [x, z] = this.afuera(r.x[k] + a.s() * 24, r.z[k] + a.s() * 24, 2.4); if (!agua(x, z)) continue; const t = a.r(0.8, 2.4); o.geo(geoTrozo(t * 1.6, t, t * 1.3, 1500 + a.i(40), 2, 0.4), x, -1.15 + a.r(-0.2, 0.4), z, [...CONC, 0x3b3b3d][a.i(5)], { ...HO, ry: a.n() * 3, rz: a.s() * 0.5 }); }
    for (let i = 0; i < 26; i++) { const p = via(mez(this.sA, this.sB, a.n())), [x, z] = this.afuera(p.x + a.s() * 14, p.z + a.s() * 14, 2), y = a.r(0.2, 2.6), e = a.n() * 6.28, la = a.r(1.2, 2); if (i % 3) o.barra([x - Math.cos(e) * la, y, z - Math.sin(e) * la], [x + Math.cos(e) * la, y + a.s() * 0.8, z + Math.sin(e) * la], 0.24, 0x4a3524, { rug: 0.95 }); else { let q: V3 = [x, 0.2, z]; for (let j = 0; j < 5; j++) { const w: V3 = [q[0] + Math.cos(e + j * 0.25) * 2.2, q[1] + a.r(0, 1.2), q[2] + Math.sin(e + j * 0.25) * 2.2]; o.barra(q, w, 0.13, 0x8b8078, { met: 0.8, rug: 0.4 }); q = w; } } }
    this.ruina.add(o.malla(this.mats.base, T.sombras));
    { const B = new Malla(); bote(B); const bg = B.geometria(), L: THREE.BufferGeometry[] = [], m = new THREE.Object3D(); for (const [x, z, ry, rz] of [[-1580, 240, 0.4, 2.7], [-1553, 284, 2, 0.5], [-1525, 236, 1.2, 3], [-1284, 310, 0.3, 2.6], [-1246, 372, 1, 0.4], [-1222, 318, 2.2, 3]]) { const [u, v] = this.afuera(x, z, 3), g2 = bg.clone(); m.position.set(u, -1.05, v); m.rotation.set(0.1, ry, rz); m.updateMatrix(); L.push(g2.applyMatrix4(m.matrix)); } this.ruina.add(new THREE.Mesh(mergeGeometries(L), this.matMundo)); }
    for (const c of [0, 2]) { const [x, y, z] = this.marcha.en(c, this.duracion, POSE); this.fuegos.push([x, y + 2.4, z]); } this.fuegos.push([-1690, 2, 250]); this.lluvia(-1740, 262, 44, LAD, 60);
    // explosiones: corren por los arcos adelante del tren
    for (let k = 0; k < K; k++) { const p = via(mez(this.sA, this.sB, (k + 0.5) / K)); this.en(Math.max(0, cae(k) - 0.6), () => { F.explosion(p.x, 3, p.z, 1.25, { semilla: 710 + k, humo: 0.4, escombros: 22, mudo: k % 2 === 1 }); F.escombrar(LADRILLO, az, 34, p.x, 3.5, p.z, 4, 2, 4, 0, 6, 0, 10, 0.8, LAD, 9); F.sacudir(p.x, 0, p.z, 0.7); }); this.en(cae(k) + 0.8, () => { F.derrumbe(p.x, 0, p.z, 9, 11, 11, 4, 7); if (k % 3 === 0) { F.sonar('derrumbe', p.x, 2, p.z, 1.2); F.sacudir(p.x, 0, p.z, 0.8); } }); }
    this.en(0, () => { const p = via(this.sA - 30); F.sonar('tren', p.x, YV, p.z, 1.6); }); for (let i = 0; i < 7; i++) this.en(0.4 + i * 0.3, () => { const p = via(this.sA - 6 + i * 9); F.rafaga(p.x, YV + 0.4, p.z, 70, 18, 0.6, 5, 9, 14); if (i % 2) F.sonar('metal', p.x, YV, p.z, 1.1); });
    // la explosión abajo del tren y, después, el golpe de cada coche contra el piso
    this.en(T0, () => { for (const c of [0, 1]) { const [x, , z] = this.marcha.en(c, T0, POSE); F.explosion(x, YV - 1, z, 1.9 - c * 0.4, { semilla: 726 + c, humo: 0.5, escombros: 40 }); F.escombrar(CHAPA, az, 20, x, YV, z, 6, 1, 6, 0, 6, 0, 8, 0.9, 0x9aa2a8, 8); F.sonar('metal', x, YV, z, 1.8); F.sacudir(x, 0, z, 1.3); } });
    this.marcha.toca.forEach((p, i) => { if (p) this.en(p.t, () => { F.explosion(p.x, 1.5, p.z, i < 2 ? 1.3 : 1, { semilla: 730 + i, humo: 0.45, escombros: 26 }); F.escombrar(CHAPA, az, 26, p.x, 2, p.z, 6, 1, 6, 0, 5, 0, 8, 1, 0x9aa2a8, 9); F.escombrar(VIDRIO, az, 50, p.x, 2, p.z, 8, 2, 8, 0, 4, 0, 7, 0.4, 0xbfd8e2, 8); F.derrumbe(p.x, 0, p.z, 9, 12, 9, 3.4, 8); F.sonar('golpe', p.x, 2, p.z, 1.8); F.sonar('metal', p.x, 2, p.z, 1.8); F.sacudir(p.x, 0, p.z, 1.4); }); });
    this.golpazo(-1712, 262, 0.7, [[-1752, 296], [-1735, 278], [-1700, 236], [-1676, 214], [-1660, 292], [-1690, 310]]); for (const [u, v] of tramos) this.parte(u, v, 6);
    this.en(TC - 1.1, () => { for (const [u, v] of tramos) for (let q = 0; q < 6; q++) { const i = Math.round(mez(u, v, (q + 0.5) / 6)); if (!agua(r.x[i], r.z[i])) continue; F.agua(r.x[i], -1.1, r.z[i], 7, 12, 27, 5); } F.sonar('agua', -1560, 0, 262, 1.6); }); this.en(TC + 0.18, () => { for (const [u, v] of tramos) for (let q = 0; q < 6; q++) { const i = Math.round(mez(u, v, (q + 0.5) / 6)); if (!agua(r.x[i], r.z[i])) continue; F.agua(r.x[i], -1.1, r.z[i], 9, 8, 16, 5); F.ondaAgua(r.x[i], -1.1, r.z[i], 22, 2.4); } F.sonar('agua', -1560, 0, 262, 1.6); });
    for (let k = 0; k < 4; k++) { const p = via(mez(this.sA, this.sB, (k + 0.5) / 4)); this.peligros.push({ x: p.x, z: p.z, radio: 20, desde: 0.95 + k * 0.5, hasta: TC, tipo: 'letal', fuerza: 1 }); }
    this.sellar();
  }
  /** cada coche donde lo dejó la cuenta; volcado se apoya en el costado, no se entierra */
  private poner(i: number, t: number) { const m = this.coches[i].m, [x, y, z, ru, ca, vu] = this.marcha.en(i, t, POSE); m.visible = true; m.position.set(x, y + 1.48 * Math.abs(Math.sin(vu)), z); m.quaternion.setFromEuler(E.set(-ca, ru, vu)); }
  protected override caer(t: number) { super.caer(t); for (let i = 0; i < this.coches.length; i++) this.poner(i, t); }
  protected override continuo(t: number, dt: number) { for (let i = 0; i < 4; i++) { const g = this.marcha.toca[i]; if (g && t > g.t && t < g.t + 1.6) { const p = this.coches[i].m.position; this.fx.humareda(p.x, 1, p.z, 5, 7, 10, dt, 0.25, 2, 3, 0.6); this.fx.rafaga(p.x, 0.5, p.z, 6, 12, 0.7); } } if (t > this.TC + 0.6) this.animarRestos(dt); }
  protected override animarRestos(dt: number) { for (const f of this.fuegos) this.fx.fuego(f[0], f[1], f[2], 1.8, 3, dt, 0.9); this.fx.humareda(-1712, 12, 238, 8, 18, 4, dt, 0.06, 11, 9, 0.65); }
}

// El tren que arranca al lado tuyo en Retiro: espera en la boca de la nave, prende las luces cuando venís saliendo de la curva y corre por la vía de la izquierda hasta el paragolpes. Con la torre caída sale por la vía de afuera, pegada a la nave, justo cuando volvés de la playa por el ramal. Es sólo para ver: no choca, no es trampa y nunca sale de su vía.
import * as THREE from 'three';
import { Malla } from '../geo';
import type { Animacion, Obra } from './nueve';
import { bl, ENCENDIDO, type Pared } from './piezas';
import { Chapa, coche, laminas, local, Q0 } from './ferro';

/** vía por la que corre, en metros del marco de la estación */
export const VIA_VIVA = 88.2;
/** punta del tren: de dónde sale y dónde frena; cuántos coches lleva */
const SALE = -294, FRENA = -88.5, COCHES = 5;
/** con la torre caída: vía entre la nave y el ramal, de dónde sale, dónde frena y con cuántos coches */
const VIA2 = 103.2, SALE2 = -238, FRENA2 = -63, COCHES2 = 3;
/** marcha: demora con las luces titilando, aceleración, velocidad y frenada (m, s) */
const ESPERA = 0.45, ACEL = 9.5, VEL = 41, FRENO = 10;
const DA = (VEL * VEL) / (2 * ACEL), DF = (VEL * VEL) / (2 * FRENO), TA = VEL / ACEL, TF = VEL / FRENO;
/** metros andados a los `t` segundos: siempre la misma cuenta, así cada vuelta es igual */
export function avanceTren(t: number, D = FRENA - SALE): number { const TC = (D - DA - DF) / VEL; t -= ESPERA; if (t <= 0) return 0; if (t < TA) return (ACEL * t * t) / 2; t -= TA; if (t < TC) return DA + VEL * t; t -= TC; if (t < TF) return DA + VEL * TC + VEL * t - (FRENO * t * t) / 2; return D; }
/** para el sonido: `t` segundos desde que arrancó (negativo = parado) y dónde está la punta */
export const estadoTren = { t: -1, x: 0, y: 2, z: 0, v: 0 };

export function trenVivo(o: Obra): Animacion {
  const S = new Chapa(), C = new Malla(), [ox, , oz] = Q0(VIA_VIVA, 0, 0), G: Pared = (u, y, q) => { const p = Q0(VIA_VIVA + u, y, q); return [p[0] - ox, p[1], p[2] - oz]; };
  let corto = 0; for (let k = 0; k < COCHES; k++) { coche(S, (u, y, q) => G(u, y, q - k * 22.7), k === 0 ? 1 : k === COCHES - 1 ? -1 : 0, k); if (k === COCHES2 - 1) corto = S.idx.length; }
  // lo que se prende al arrancar: faros y cartel de destino (las ventanillas ya vienen con luz en la lámina)
  for (const s of [-1, 1]) C.tubo(G(s * 0.99, 1.5, 0.2), G(s * 0.99, 1.5, 0.3), 0.17, 0.17, 10, [1, 0.95, 0.8], [0.3, 0, 0.7], true); bl(C, G, -0.62, 0.62, 3.3, 3.52, -0.06, 0.02, [1, 0.62, 0.12], ENCENDIDO);
  const luces = new THREE.Mesh(C.geometria(), o.mat), cuerpo = S.malla(laminas(o).mat, 'tren_vivo', !o.bajo); luces.name = 'tren_vivo_luces'; luces.matrixAutoUpdate = false; o.grupo.add(cuerpo, luces);
  // haces de los faros: dos conos aditivos que se abren hacia adelante
  const hg = new THREE.BufferGeometry(), hp: number[] = [], hc: number[] = [], hi: number[] = []; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI, c = Math.cos(a), e = Math.sin(a), k = hp.length / 3; hp.push(...G(s * 1.02 - c * 0.25, 1.5 - e * 0.25, 0.25), ...G(s * 1.02 + c * 0.25, 1.5 + e * 0.25, 0.25), ...G(s * 1.2 + c * 1.9, 1.35 + e * 1.1, 17), ...G(s * 1.2 - c * 1.9, 1.35 - e * 1.1, 17)); hc.push(0.11, 0.1, 0.075, 0.11, 0.1, 0.075, 0, 0, 0, 0, 0, 0); hi.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3)); hg.setIndex(hi); hg.computeBoundingSphere(); const haz = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); haz.name = 'tren_vivo_haz'; haz.renderOrder = 7; haz.matrixAutoUpdate = false; o.grupo.add(haz);
  const T = [cuerpo, luces, haz], ubicar = (q: number, via = VIA_VIVA) => { const p = Q0(via, 0, q); for (const m of T) { m.position.set(p[0], 0.2, p[2]); m.updateMatrix(); m.updateMatrixWorld(true); } const n = estadoTren; n.x = p[0]; n.z = p[2]; }; ubicar(SALE);
  let t = -1, antes = false; return (dt, cam) => {
    const [ct, cq] = local(cam.position.x, cam.position.z), caido = !!o.cae.torre.mallas[0]?.userData.caido, bajo = cam.position.y < 9; if (caido !== antes) { antes = caido; t = -1; cuerpo.geometry.setDrawRange(0, caido ? corto : Infinity); }
    const dentro = caido ? ct > 96 && ct < 150 && cq > -352 && cq < -170 && bajo : ct > 34 && ct < 86 && cq > -436 && cq < -20 && bajo, lejos = caido ? ct > 230 || cq > 60 || ct < 60 : ct < -14 || cq > 60 || cq < -520;
    // arranca cuando el que corre sale de la curva; si aparece más adelante (reaparición, repetición) el reloj se pone donde estaría
    if (t < 0 && dentro) t = Math.max(0, (cq + (caido ? 352 : 430)) / 47); else if (t >= 0) t += dt; if (t > 14 && lejos) t = -1;
    const D = caido ? FRENA2 - SALE2 : FRENA - SALE; ubicar((caido ? SALE2 : SALE) + (t < 0 ? 0 : avanceTren(t, D)), caido ? VIA2 : VIA_VIVA); const n = estadoTren; n.v = t < 0 ? 0 : (avanceTren(t + 0.05, D) - avanceTren(t, D)) / 0.05; n.t = t;
    const cerca = caido ? cq < 60 : ct > -60 && cq < 45, luz = t >= 0 && (t > ESPERA + 0.1 || Math.sin(t * 46) > 0); cuerpo.visible = cerca; luces.visible = cerca && luz; haz.visible = cerca && luz && t < 11;
  };
}

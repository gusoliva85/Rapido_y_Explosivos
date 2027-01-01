// Lugares emblemáticos de la 9 de Julio. Cada módulo arma los suyos; acá se juntan.
import type * as THREE from 'three';
import type { Pista } from '../../nucleo/pista';
import type { DefCircuito } from '../../nucleo/tipos';
import type { Sectores } from '../geo';
import type { Carteles } from '../calzada';
import type { Ocupacion } from '../utileria';
import type { Mapa } from '../terreno';
import type { Uniformes } from '../materiales';
import { Letreros } from './piezas';
import { avenida, propios as A1 } from './avenida';
import { colon, propios as A2 } from './colon';
import { sanMartin, propios as A3 } from './sanmartin';
import { peatonal, propios as A4 } from './peatonal';
import { mayo, propios as A5 } from './mayo';
import { retiro, propios as A6 } from './retiro';
import { florida, propios as A7 } from './florida';
import { congreso, propios as A8 } from './congreso';
import { vereda, propios as A9 } from './vereda';
import { propios as A10 } from './hamburguesa';
import type { Rompibles } from '../rompibles';
import { propios as CO } from '../costanera/propios';

/** lo que cada lugar deja encargado y se pone después, con los modelos comunes */
export interface Siembra { /** x, z, especie (0 tipa, 1 jacarandá, 2 plátano, 3 palmera, 4 sauce, 5 ceibo), escala, y, tinte */ arboles: [number, number, number, number, number, [number, number, number]?][]; /** modelo, x, y, z, rumbo, ropa */ gente: [string, number, number, number, number, [number, number, number]?][]; /** matorral: x, y, z, escala, color */ matas: [number, number, number, number, [number, number, number]][]; /** estacionados: x, z, rumbo */ autos: [number, number, number][]; /** acá no se planta ningún árbol, lo pida quien lo pida */ veto?: (x: number, z: number) => boolean }
export interface Obra {
  siembra: Siembra;
  def: DefCircuito; solido: Sectores; pista: Pista; avisos: Carteles; oc: Ocupacion; mapa: Mapa; bajo: boolean;
  /** faroles y focos: x, z, radio */ luces: number[];
  grupo: THREE.Object3D; U: Uniformes; mat: THREE.Material;
  /** lo que una SÚPER derrumba va en su propia malla, no en `solido`: al caer desaparece de ahí y la animación pone la suya */ cae: Record<'obelisco' | 'torre' | 'rosada' | 'colon' | 'illia' | 'planetario' | 'viaducto' | 'tigre', Sectores>;
  /** carteles con texto propio de la zona */ letreros: Letreros;
  /** mesas y puestos que se llevan por delante */ rompe: Rompibles;
  /** lo que la carrera le cuenta al lugar y al revés */ enlace: Enlace;
}
/** `ultima`: arrancó la última vuelta (o el último cuarto, si es de una sola) · `sonar`: pide un ruido en un punto del mapa */
export interface Enlace { ultima: boolean; /** rutas que ya abrió una SÚPER */ caido?: Set<string>; /** la SÚPER que está en el aire y todavía no golpeó */ cayendo?: string | null; sonar(nombre: string, x: number, y: number, z: number, fuerza: number): void }
export type Animacion = (dt: number, cam: THREE.Camera) => void;
/** huellas del mapa (campo k) que ya tienen modelo propio: el resto sigue saliendo como edificio común */
export const HECHOS = new Set<string>([...A1, ...A2, ...A3, ...A4, ...A5, ...A6, ...A7, ...A8, ...A9, ...A10, ...CO]);
export function construirNueve(base: Omit<Obra, 'letreros'>): Animacion | null {
  const o: Obra = { ...base, letreros: new Letreros(base.bajo) }, o2: Obra = { ...base, letreros: new Letreros(base.bajo) } /* segunda lámina de carteles: la primera ya está llena */, o3: Obra = { ...base, letreros: new Letreros(base.bajo) } /* y tercera, para el Congreso */, A: (Animacion | null | void)[] = [avenida(o), colon(o), sanMartin(o), peatonal(o), mayo(o), retiro(o2), florida(o2), vereda(o2), congreso(o3)]; o.letreros.construir(o.U, o.grupo); o2.letreros.construir(o.U, o.grupo); o3.letreros.construir(o.U, o.grupo);
  // Teatro Colón: la platea sigue de lado a lado del camino. Las mismas filas curvas de colon_adentro.ts, mirando al escenario, con el pasillo del medio libre (regla 175)
  if (o.pista.rutas.some((r) => r.id === 'subte')) { const V = o.pista.ruta('subte'), CX = -98, ZC = -213.2; for (let ro = 44.4, f = 0; ro < 83; ro += 2.84, f++) { const xm = CX - ro; let e = 0, d = 1e9; for (let i = 0; i < V.n; i++) { const q = Math.abs(V.x[i] - xm) + (Math.abs(V.z[i] - ZC) > 12 ? 1e3 : 0); if (q < d) { d = q; e = i; } } for (const l of [-1, 1]) for (let k = 0; k < 3; k++) { const w = l * (2.55 + k * 1.95); if (Math.abs(w) + 1 > V.ancho[e] / 2) continue; const a = Math.asin((V.z[e] + w - ZC) / ro), x = CX - Math.cos(a) * ro, z = ZC + Math.sin(a) * ro; if (x > -141 || x < -182) continue; o.rompe.poner('butacas', x, 0.15, z, Math.atan2(CX - x, ZC - z), 0, 'subte'); } } }
  const v = A.filter((a): a is Animacion => !!a); return v.length ? (dt, cam) => { for (const f of v) f(dt, cam); } : null;
}

// Lo que comparten el espectáculo y el posproceso: las capas de partículas se dibujan aparte
// (humo a media resolución) cuando hay post, y dentro de la escena cuando no lo hay.
import * as THREE from 'three';
import type { Contexto } from '../nucleo/tipos';

export interface Onda { x: number; y: number; z: number; edad: number; vida: number; radio: number; fuerza: number }
export interface Capas {
  /** humo y fuego: se dibuja a resolución reducida y se compone encima */
  volumen: THREE.Scene;
  /** chispas: resolución completa, después del humo */
  chispas: THREE.Scene;
  hayVolumen: boolean; hayChispas: boolean;
  ondas: Onda[];
  profundidad: { value: THREE.Texture | null };
  camaraNF: { value: THREE.Vector2 };
  resolucion: { value: THREE.Vector2 };
}
const registro = new WeakMap<THREE.Scene, Capas>();
export function capasDe(ctx: Contexto): Capas {
  let c = registro.get(ctx.escena);
  if (!c) {
    const volumen = new THREE.Scene(), chispas = new THREE.Scene(); volumen.name = 'fx_volumen'; chispas.name = 'fx_chispas';
    volumen.matrixAutoUpdate = chispas.matrixAutoUpdate = false;
    c = { volumen, chispas, hayVolumen: false, hayChispas: false, ondas: [], profundidad: { value: null }, camaraNF: { value: new THREE.Vector2(0.1, 1000) }, resolucion: { value: new THREE.Vector2(1, 1) } };
    registro.set(ctx.escena, c);
  }
  return c;
}

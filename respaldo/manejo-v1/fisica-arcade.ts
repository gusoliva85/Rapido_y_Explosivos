import { aplicarOnda, colisionarAutos, destruirAuto, estadoInicial, simularAuto } from '../autos/fisica.ts';
import type { Corredor, Fisica } from './logica.ts';
const lista: { e: Corredor['e']; def: Corredor['def']; eventos: any[]; fijo: boolean }[] = [];
export const fisicaArcade: Fisica = {
  estadoInicial, simularAuto: simularAuto as Fisica['simularAuto'],
  colisionar(cs, dt) { lista.length = cs.length; for (let i = 0; i < cs.length; i++) { const o = (lista[i] ??= {} as any), c = cs[i]; o.e = c.e; o.def = c.def; o.eventos = c.eventos; o.fijo = c.remoto; } colisionarAutos(lista, dt); },
  onda(e, def, x, z, radio, fuerza, ev) { aplicarOnda(e, def, x, z, radio, fuerza, ev as any); },
  destruir(e, x, z, fuerza, ev) { const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz) || 1, f = Math.min(18, fuerza * 0.5); return destruirAuto(e, ev as any, 1, (dx / d) * f, 8 + Math.min(6, fuerza * 0.2), (dz / d) * f); },
};

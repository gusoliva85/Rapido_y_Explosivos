// Regla 175: cosas en el piso para llevárselas puestas, sólo en los lugares que pidió Gustavo. Esto las siembra a lo largo de un tramo de cualquier ruta, en un zigzag suelto: el que va derecho rompe, el que esquiva pasa limpio.
import type { Obra } from './nueve/nueve';
import { az } from './geo';
import type { TipoRompible } from './rompibles-tipos';

/** `s0`..`s1`: tramo de la ruta · `paso`: metros entre uno y otro · `tipos`: se repiten en orden · `borde`: aire hasta la orilla del camino · `si`: para saltear donde no van · `clave`: camino que abre una SÚPER, si recién existe con ella */
export function sueltos(o: Obra, s0: number, s1: number, paso: number, tipos: TipoRompible[], op: { ruta?: string; borde?: number; sem?: number; giro?: number; /** sólo contra los costados, nunca en el medio */ orilla?: boolean; si?: (s: number, x: number, y: number, z: number) => boolean } = {}) {
  const { ruta, borde = 1.6, sem = 1, giro = 0.35, orilla = false } = op, via = ruta ? o.pista.ruta(ruta) : o.pista.principal; let n = 0;
  for (let s = s0, i = 0; s < s1; s += paso * (0.8 + 0.4 * az(i, sem)), i++) {
    const m = o.pista.muestra(s, via), w = m.ancho / 2 - borde, l = (orilla ? [-0.95, 0.9, -0.85, 0.95, -0.9] : [-0.85, 0.15, 0.8, -0.3, 0.45])[i % 5] * w + (az(i, sem + 1) - 0.5) * 1.6, x = m.x - m.tz * l, z = m.z + m.tx * l; if (op.si && !op.si(s, x, m.y, z)) continue;
    o.rompe.poner(tipos[i % tipos.length], x, m.y + 0.01, z, Math.atan2(m.tx, m.tz) + (i % 3 === 1 ? Math.PI : 0) + (az(i, sem + 2) - 0.5) * 2 * giro, (az(i, sem + 3) * 97) | 0, ruta ?? ''); n++;
  }
  return n;
}

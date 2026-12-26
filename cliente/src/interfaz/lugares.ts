// Lugares emblemáticos de cada circuito, con posiciones de OpenStreetMap, y ayudas que salen de la geometría real de la pista.
import type { Detonable, DefCircuito } from '../nucleo/tipos';
import { Pista } from '../nucleo/pista';

export interface Lugar {
  id: string; nombre: string; detalle: string;
  /** dónde está el lugar, en planta (para el plano) */ x: number; z: number;
  /** punto de la ruta principal donde sale el cartel */ entrada: [number, number];
  /** lado de la etiqueta en el plano ya acostado */ etiqueta: 'arriba' | 'abajo' | 'izq' | 'der'; /** separación extra de la etiqueta */ aire?: number;
}
export const LUGARES: Record<string, Lugar[]> = {
  puerto_madero_diques: [ // en orden de paso
    { id: 'palacio', nombre: 'Palacio Libertad', detalle: 'El viejo Correo Central', x: -621, z: -671, entrada: [-500, -555], etiqueta: 'abajo', aire: 34 },
    { id: 'buquebus', nombre: 'Buquebús', detalle: 'La terminal del río', x: -473, z: -1290, entrada: [-590, -1222], etiqueta: 'izq' },
    { id: 'ypf', nombre: 'Torre YPF', detalle: '160 metros de vidrio', x: 46, z: -449, entrada: [104, -535], etiqueta: 'arriba' },
    { id: 'puente', nombre: 'Puente de la Mujer', detalle: 'Hoy se cruza en auto', x: -215, z: -164, entrada: [-85, -160], etiqueta: 'izq' },
    { id: 'carritos', nombre: 'Carritos de la Costanera', detalle: 'Olor a choripán', x: 322, z: 0, entrada: [250, -155], etiqueta: 'der' },
    { id: 'reserva', nombre: 'Reserva Ecológica', detalle: 'Se termina el asfalto', x: 780, z: 320, entrada: [500, 142], etiqueta: 'abajo' },
  ],
  nueve_julio_obelisco: [ // en orden de paso
    { id: 'obelisco', nombre: 'Obelisco', detalle: 'El dueño de la 9 de Julio', x: 0, z: 84, entrada: [-15, 250], etiqueta: 'izq' },
    { id: 'colon', nombre: 'Teatro Colón', detalle: 'La mejor acústica del mundo', x: -155, z: -213, entrada: [-60, -140], etiqueta: 'abajo' },
    { id: 'retiro', nombre: 'Estación Retiro', detalle: 'Rieles, andén y boletería', x: 560, z: -1400, entrada: [462, -1230], etiqueta: 'arriba' },
    { id: 'torre', nombre: 'Torre de los Ingleses', detalle: 'La vuelta al reloj', x: 640, z: -1190, entrada: [675, -1290], etiqueta: 'der' },
    { id: 'plaza', nombre: 'Plaza San Martín', detalle: 'Arriba por la barranca', x: 480, z: -930, entrada: [645, -1037], etiqueta: 'izq' },
    { id: 'florida', nombre: 'Florida', detalle: 'Cambio, cambio…', x: 556, z: -650, entrada: [552, -737], etiqueta: 'izq' },
    { id: 'pacifico', nombre: 'Galerías Pacífico', detalle: 'Una vuelta por el shopping', x: 640, z: -415, entrada: [563, -500], etiqueta: 'der' },
    { id: 'corrientes', nombre: 'Avenida Corrientes', detalle: 'La calle que nunca duerme', x: 330, z: 55, entrada: [500, 40], etiqueta: 'arriba' },
    { id: 'mayo', nombre: 'Plaza de Mayo', detalle: 'La Casa Rosada, de frente', x: 880, z: 600, entrada: [705, 535], etiqueta: 'der' },
    { id: 'quijote', nombre: 'El Quijote', detalle: 'Cruzando la 9 de Julio', x: 5, z: 682, entrada: [120, 663], etiqueta: 'abajo' },
    { id: 'congreso', nombre: 'Congreso de la Nación', detalle: 'Por la plaza y la explanada', x: -950, z: 740, entrada: [-560, 725], etiqueta: 'arriba' },
  ],
  costanera_lagos: [ // en orden de paso; se suman a medida que se construyen
    { id: 'playa', nombre: 'Playa vieja de Retiro', detalle: 'Trenes que ya no salen', x: 1735, z: 2090, entrada: [1595, 2072], etiqueta: 'abajo' },
    { id: 'talleres', nombre: 'Talleres Retiro', detalle: 'Por adentro del galpón', x: 2160, z: 2220, entrada: [1980, 2062], etiqueta: 'abajo', aire: 24 },
    { id: 'villa', nombre: 'Barrio 31', detalle: 'Ladrillo, cables y cumbia', x: 2180, z: 1900, entrada: [2240, 2053], etiqueta: 'izq', aire: 30 },
    { id: 'puerto', nombre: 'Puerto Nuevo', detalle: 'Cajas hasta el cielo', x: 2400, z: 1000, entrada: [2340, 1563], etiqueta: 'izq' },
    { id: 'central', nombre: 'Central Térmica', detalle: 'Las chimeneas del río', x: 1700, z: 430, entrada: [1829, 735], etiqueta: 'arriba' },
    { id: 'costanera', nombre: 'Costanera Norte', detalle: 'El río de un lado, el choripán del otro', x: 250, z: 85, entrada: [560, 360], etiqueta: 'arriba' },
  ],
};
/** Contorno simplificado del agua, solo para el plano. */
export const AGUA: Record<string, [number, number][][]> = {
  puerto_madero_diques: [
    [[-308, -1256], [-297, -1151], [-230, -1154], [-172, -530], [-236, -521], [-238, -486], [-258, -484], [-263, -516], [-331, -514], [-388, -1138], [-324, -1147], [-332, -1253]],
    [[-238, -486], [-232, -448], [-165, -451], [-100, 233], [-167, 242], [-165, 284], [-186, 285], [-193, 245], [-259, 248], [-274, 92], [-324, -435], [-259, -444], [-258, -484]],
    [[-165, 284], [-160, 320], [-93, 318], [-40, 880], [-104, 888], [-105, 928], [-126, 930], [-132, 891], [-199, 895], [-251, 332], [-185, 322], [-186, 285]],
  ],
};
const pistas = new Map<string, Pista>();
/** Pista solo para medir y dibujar en los menús (no es la de la carrera). */
export function pistaDe(c: DefCircuito) { let p = pistas.get(c.id); if (!p) pistas.set(c.id, (p = new Pista(c))); return p; }
export function ficha(c: DefCircuito) {
  const p = pistaDe(c), w = c.principal.map((q) => q[2]).filter((v): v is number => v !== undefined), medio = (v: number) => String(Math.round(v * 2) / 2).replace('.', ',');
  return { km: (p.largo / 1000).toFixed(2).replace('.', ','), ancho: `${Math.min(...w)} a ${Math.max(...w)} m`, minutos: `${medio(p.largo / 49 / 60)} a ${medio(p.largo / 40 / 60)} min` }; // a 49 y 40 m/s de promedio: vueltas medidas en prueba-fisica
}

export type Lado = 'izquierda' | 'derecha' | 'ambos';
/** Por qué lado conviene pasar una trampa: el que deja más calzada fuera de las zonas letales. null = no hay lugar, hay que frenar. */
export function ladoLibre(pista: Pista, d: Pick<Detonable, 's' | 'peligros' | 'barre' | 'vez'>, minimo = 5): Lado | null {
  if (d.barre && (d.vez ?? 1) < 2) return d.barre > 0 ? 'derecha' : 'izquierda'; // cruza la calle entera: queda libre el lado de donde salió
  let izq = Infinity, der = Infinity;
  for (const p of d.peligros) {
    if (p.tipo !== 'letal') continue;
    const sp = pista.sDe(p.x, p.z); for (let s = -p.radio; s <= p.radio + 0.01; s += p.radio / 4) { // cortes de la calzada alrededor del impacto
      const m = pista.muestra(pista.envolver(sp + s)), dx = p.x - m.x, dz = p.z - m.z, largo = dx * m.tx + dz * m.tz, r2 = p.radio * p.radio - largo * largo; if (r2 <= 0) continue;
      const lat = dx * -m.tz + dz * m.tx, r = Math.sqrt(r2), M = m.ancho / 2; if (lat + r <= -M || lat - r >= M) continue; // cae afuera
      izq = Math.min(izq, Math.max(0, lat - r + M)); der = Math.min(der, Math.max(0, M - lat - r));
    }
  }
  if (izq === Infinity) return 'ambos'; if (Math.max(izq, der) < minimo) return null; return Math.abs(izq - der) < 1.5 ? 'ambos' : izq > der ? 'izquierda' : 'derecha';
}

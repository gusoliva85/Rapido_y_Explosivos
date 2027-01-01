// Dónde suena distinto: qué tramos van bajo techo (eco) y qué se pisa donde el piso lo pinta el lugar. Para sumar una zona alcanza con agregar renglones acá.
import type { Contra, Suelo, Techo } from '../audio/audio';
import { bordeEn, leer, piso } from '../mundo/recorrido';
import type { Pista, Ruta } from '../nucleo/pista';
type P2 = [number, number];
/** de un punto al otro; `ruta` si no es la principal. En los túneles sólo cuenta donde de verdad va por abajo (`hondo`: metros bajo la calle) */
interface Techado { de: P2; a: P2; t: Techo; ruta?: string; hondo?: number }
export const TECHOS: Record<string, Techado[]> = {
  puerto_madero_diques: [
    { ruta: 'bajo', de: [-380, -16], a: [2, 375], t: 'tunel', hondo: 5.5 }, { ruta: 'terminal', de: [-542, -1241], a: [-346, -1273], t: 'galpon' }, { ruta: 'bodega', de: [-46, 657], a: [-180, 837], t: 'galpon' },
  ],
  nueve_julio_obelisco: [
    /* Retiro y Galerías Pacífico */ { de: [487.5, -1433.7], a: [625.3, -1293.2], t: 'galpon' }, { de: [577, -454], a: [577.6, -376], t: 'sala' },
    { ruta: 'subte', de: [-52, 58], a: [-304, -195], t: 'tunel', hondo: 4 }, /* el Teatro Colón */ { ruta: 'subte', de: [-285, -211], a: [-101, -214.6], t: 'sala' },
    { ruta: 'anden', de: [625.3, -1293.2], a: [478, -1395], t: 'galpon' }, /* la Casa Rosada por adentro */ { ruta: 'patio', de: [989.2, 559.9], a: [1100.6, 609.5], t: 'sala' },
  ],
  costanera_lagos: [
    /* taller de Retiro */ { de: [2044, 2086], a: [2221, 2170], t: 'galpon' }, /* hall de Aeroparque */ { de: [-900.3, -1168.8], a: [-1095.9, -1234.5], t: 'sala' }, /* la Comic Con */ { de: [512.8, 238.6], a: [384.4, 207.3], t: 'galpon' },
    /* Tribuna Oficial */ { de: [-2189.6, 75], a: [-2212, 112], t: 'sala' }, /* Biblioteca */ { de: [357, 1827], a: [375.5, 1808], t: 'sala' },
    /* los hangares de Aeroparque */ { ruta: 'avion', de: [-1105.4, -581.9], a: [-1061.1, -529.4], t: 'galpon' }, { ruta: 'avion', de: [-928.5, -439.6], a: [-828, -388], t: 'galpon' },
    /* por adentro de los vagones del lago: el entero y el inundado */ { ruta: 'lagos', de: [-1685.7, 238.4], a: [-1663.6, 226.6], t: 'sala' }, { ruta: 'lagos', de: [-1620.4, 201.4], a: [-1599.2, 188.1], t: 'sala' },
  ],
  tigre_delta: [
    /* hall de la estación */ { de: [-321.3, 434.2], a: [-281.4, 467.7], t: 'sala' }, /* la galería del museo */ { de: [-1124, -1174], a: [-1040, -1086], t: 'galpon' }, /* el casino */ { de: [295.9, -160.7], a: [336, -8], t: 'sala' }, /* Túnel Bicentenario */ { de: [330, 896], a: [208, 1090], t: 'galpon' },
  ],
};
/** qué se pisa donde el piso es propio del lugar (el 15 de `suelos` en mundo/zona.ts) o donde hay que corregirlo */
const PISOS: Record<string, { de: P2; a: P2; s: Suelo; ruta?: string }[]> = {
  nueve_julio_obelisco: [/* Plaza del Congreso: césped, caminos y explanada */ { de: [-574, 725.6], a: [-838, 768.6], s: 'adoquin' }, { ruta: 'patio', de: [989.2, 559.9], a: [1100.6, 609.5], s: 'madera' }],
  costanera_lagos: [
    { de: [1602.8, 2141.7], a: [1672.3, 2117.3], s: 'pasto' }, { de: [2036, 2081], a: [2229, 2174], s: 'liso' }, { de: [-868, -1190], a: [-1100, -1236], s: 'liso' }, /* del portón de Aeroparque al cordón de Sarmiento */ { de: [-431, -210.3], a: [-392, -158], s: 'pasto' },
    { de: [512.8, 238.6], a: [384.4, 207.3], s: 'liso' }, /* parque de Costa Salguero */ { de: [384.4, 207.3], a: [300, 100], s: 'pasto' },
    /* Hipódromo: la arena, y el empedrado de la entrada */ { de: [-1722, -116], a: [-1772, -69.5], s: 'pasto' }, { de: [-1772, -69.5], a: [-2184, 62], s: 'tierra' }, { de: [-2184, 62], a: [-2212, 112], s: 'liso' }, { de: [-2212, 112], a: [-2252, 178], s: 'adoquin' },
    { de: [-988, 428], a: [-866, 342], s: 'adoquin' }, /* la tierra que abrió el motor, y los hangares */ { ruta: 'avion', de: [-1049, -799], a: [-1112, -688], s: 'tierra' }, { ruta: 'avion', de: [-1105.4, -581.9], a: [-1061.1, -529.4], s: 'liso' }, { ruta: 'avion', de: [-928.5, -439.6], a: [-828, -388], s: 'liso' }, /* Jardín Japonés */ { de: [-556, 761.5], a: [-786, 966], s: 'tierra' }, { de: [357, 1827], a: [375.5, 1808], s: 'liso' },
    /* los vagones del lago: barro revuelto, piso de goma y chapa, barro, el puente griego y el polvo de ladrillo del Rosedal */ { ruta: 'lagos', de: [-1717.8, 258.7], a: [-1687, 239], s: 'tierra' }, { ruta: 'lagos', de: [-1685.7, 238.4], a: [-1577.4, 175.9], s: 'madera' }, { ruta: 'lagos', de: [-1575, 174.4], a: [-1467.5, 183], s: 'tierra' }, { ruta: 'lagos', de: [-1466.5, 184], a: [-1450, 213], s: 'liso' }, { ruta: 'lagos', de: [-1449, 215], a: [-1280, 542], s: 'tierra' },
    /* el lago vaciado por la cúpula del Planetario y la plaza de enfrente */ { ruta: 'planetario', de: [-842, 205], a: [-800, 250], s: 'tierra' }, { ruta: 'planetario', de: [-788, 264], a: [-729, 358], s: 'pasto' },
  ],
  tigre_delta: [
    { de: [-396, 452], a: [-345, 430], s: 'adoquin' }, { de: [-345, 430], a: [-262, 486], s: 'liso' }, { de: [-262, 486], a: [96, 834], s: 'liso' }, /* jardín del museo */ { de: [-1206, -1132], a: [-1122, -1172], s: 'tierra' }, { de: [-1122, -1172], a: [-1037, -1083], s: 'liso' },
    /* arriba de las lanchas */ { de: [-186, 129], a: [-112, 200], s: 'madera' }, { de: [712, -247], a: [770, -236], s: 'madera' }, /* parque y casino */ { de: [150, -152], a: [297, -165], s: 'adoquin' }, { de: [297, -140], a: [335, -6], s: 'liso' },
    { ruta: 'rueda', de: [291, -262], a: [245, -165], s: 'adoquin' }, { ruta: 'almacen', de: [706, -50], a: [609, 236], s: 'adoquin' },
  ],
};
const DE_PISO: Partial<Record<number, Suelo>> = { 4: 'tierra', 5: 'madera', 8: 'adoquin', 9: 'tierra', 10: 'adoquin', 11: 'liso', 12: 'adoquin', 13: 'liso', 14: 'liso', 16: 'adoquin' };
const DE_BORDE: Record<string, Contra> = { seto: 'hojas', bambu: 'hojas', plastico: 'plastico', cristal: 'vidrio', alambre: 'chapa', verja: 'chapa', anden: 'piedra', blanca: 'madera' };

/** Lo que oye el jugador según por dónde va. `s` es metros sobre la ruta; `y`, la altura del auto. */
export class Oidos {
  private techos: { r: Ruta; a: number; b: number; t: Techo; hondo?: number }[] = []; private pisos: { r: Ruta; a: number; b: number; s: Suelo }[] = []; private p: Pista;
  constructor(pista: Pista, circuito: string) {
    this.p = pista; const en = (q: { de: P2; a: P2; ruta?: string }) => { const r = q.ruta ? pista.ruta(q.ruta) : pista.principal, a = pista.sDe(...q.de, r), b = pista.sDe(...q.a, r); return { r, a: Math.min(a, b), b: Math.max(a, b) }; };
    for (const q of TECHOS[circuito] ?? []) this.techos.push({ ...en(q), t: q.t, hondo: q.hondo }); for (const q of PISOS[circuito] ?? []) this.pisos.push({ ...en(q), s: q.s });
  }
  techo(ruta: string, s: number, y: number): Techo | null { const r = this.p.ruta(ruta); for (const q of this.techos) if (q.r === r && s >= q.a && s <= q.b && (!q.hondo || y < -q.hondo)) return q.t; return null; }
  suelo(ruta: string, s: number): Suelo { const r = this.p.ruta(ruta); for (const q of this.pisos) if (q.r === r && s >= q.a && s <= q.b) return q.s; return DE_PISO[piso(this.p, r, Math.max(0, Math.floor((s / r.largo) * (r.cerrada ? r.n : r.n - 1))))] ?? 'asfalto'; }
  /** de qué es lo que bordea la calle ahí */
  borde(ruta: string, s: number): Contra { const r = this.p.ruta(ruta); leer(this.p); return r === this.p.principal ? DE_BORDE[bordeEn(s)] ?? 'piedra' : 'piedra'; }
}

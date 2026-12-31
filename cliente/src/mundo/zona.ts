// Lo que cambia de una zona a otra: ambientes de cada tramo, tamaño del terreno, agua, carteles. El resto del mundo es común.
import type { IdZona } from '../nucleo/tipos';

export type Tema = 'puerto' | 'obra' | 'paseo' | 'avenida' | 'parque' | 'torre' | 'fabrica' | 'largada' | 'centro' | 'carritos' | 'reserva' | 'puente' | 'dique'
  /* 9 de Julio */ | 'nueve' | 'colon' | 'plaza' | 'peatonal' | 'corrientes' | 'diagonal' | 'mayo' | 'avmayo' | /* bajo techo o al pie de un monumento: el lugar pone todo lo suyo, nada de vereda común */ 'estacion' | 'galeria' | 'congreso';
type P2 = [number, number];
export interface Zona {
  id: IdZona;
  /** cada tema empieza en el punto dado y dura hasta el siguiente */ inicios: [number, number, Tema][];
  /** x0 z0 x1 z1 del plano pintado (calles, pasto, luces) */ plano: [number, number, number, number];
  /** x0 z0 ancho largo del mapa de ocupación, a 1 m */ ocupa: [number, number, number, number];
  /** caja de la sombra lejana horneada */ sombra: [number, number, number, number];
  /** diques y río: sólo donde hay agua se dibuja y se refleja */ agua: boolean;
  /** centro del horizonte de edificios sueltos y desde qué x no se levanta nada (río) */ horizonte: [number, number, number];
  /** tramos de calle con baldosa de peatonal: de punto a punto */ baldosa: [P2, P2][];
  /** tramos con el lado derecho abierto hacia el agua: en vez de reja, un cordón bajo */ miradores?: [P2, P2][];
  /** piso y borde propios de un lugar, de punto a punto: 8 baldosa, 9 polvo de ladrillo, 10 andén con rieles, 11 damero de mármol, 12 granito, 13 plataforma de andén, 14 baldosa crema del hall de Retiro, 15 lo pinta el lugar (costanera/pisos.ts) · borde: seto, anden, marmol, balaustrada */ suelos: [P2, P2, 4 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15, string][];
  /** tramos (s) de vereda con jacarandás */ jacarandas: P2[];
  /** carteles grandes que cambian: índice del cartel y [texto, fondo, letra, bajada] */ publicidad: Record<number, [string, string, string, string]>;
  /** carteles chicos propios (desde el 16); si no hay, van los de la Costanera */ chicos?: [string, string, string, string][];
  /** medio lado del suelo (m) y centro */ suelo?: number;
  /** cuánto más grandes que lo común son las texturas del plano y de la sombra horneada (mapas grandes) */ detalle?: number;
  /** x0 z0 x1 z1 de la lámina de agua, y desde dónde se toman los cuatro reflejos */ mar?: [number, number, number, number]; cubos?: [number, number, number][];
}
/** los dos carteles verdes de los pórticos. Sin nombres de lugares (regla 66): eso va en pantalla */
const VIALES: Zona['publicidad'] = { 8: ['MANTENGA DISTANCIA', '#0b5a35', '#ffffff', 'si puede'], 9: ['VELOCIDAD MÁXIMA', '#0b5a35', '#ffffff', 'la que dé el auto'] };
const MADERO: Zona = {
  id: 'puerto_madero', plano: [-900, -1500, 1300, 1300], ocupa: [-900, -1520, 2060, 2820], sombra: [-780, -1330, 1080, 1040], agua: true, horizonte: [100, -150, 700], baldosa: [], publicidad: VIALES,
  // la Costanera Sur no tiene entrada para autos: se cruza la avenida y se sale de la calle. El 0 con borde es la avenida cruzada, sin vereda propia
  suelos: [[[350, 232], [382, 213.6], 0 as number as 8, 'plastico'], [[382, 213.6], [410.8, 200], 12, 'plastico'], [[703.5, 765.5], [544.5, 827.2], 12, 'plastico'], [[544.5, 827.2], [508, 834], 0 as number as 8, 'plastico']],
  inicios: [[-352, 840, 'dique'], [-376, 575, 'avenida'], [-402, 290, 'largada'], [-430, 0, 'dique'], [-450, -205, 'avenida'], [-480, -530, 'centro'], [-600, -1212, 'dique'], [-365, -1240, 'puente'], [-285, -1250, 'dique'], [-90, -1266, 'avenida'], [20, -1070, 'dique'], [70, -870, 'avenida'], [90, -508, 'paseo'], [-45, -430, 'paseo'], [-34, -195, 'paseo'], [-88, -157, 'puente'], [-338, -122, 'torre'], [-332, 130, 'paseo'], [-305, 255, 'puente'], [-25, 282, 'avenida'], [190, 266, 'carritos'], [350, 232, 'puente'], [530.7, 167.5, 'reserva'], [703, 735, 'puente'], [505, 835, 'avenida'], [225, 886, 'dique'], [20, 918, 'puente'], [-262, 946, 'dique']],
  jacarandas: [[300, 350], [1880, 1935], [3370, 3425], [5180, 5230], [6746, 6796]],
};
/** carteles chicos de la 9 de Julio, en orden desde el 16 */
const CH9: [string, string, string, string][] = [
  ['CINE TRIUNFO', '#8c0f14', '#ffe9a8', 'HOY: PERSECUCIÓN FATAL'], ['TEATRO EL MOLINETE', '#14143c', '#ffd34d', 'revista porteña · 21 hs'], ['PIZZERÍA LA GRANDE', '#0b5a35', '#ffffff', 'fugazzeta y fainá al paso'], ['LIBRERÍA EL ATENEO CHICO', '#1b1410', '#f6e7bd', 'usados · nuevos · raros'],
  ['HAMBURGUESAS DOÑA', '#e4561b', '#fff3d6', 'combo doble, abierto 24 hs'], ['CAMBIO, CAMBIO', '#f3efe2', '#a3161a', 'sin comisión (mentira)'], ['GALERÍA EL REFLEJO', '#12348a', '#ffffff', '60 locales'], ['CUERO LINDO', '#4a2d14', '#f6e7bd', 'leather factory outlet'],
  ['CAFÉ LOS AMIGOS', '#1b3a2a', '#f1d58a', 'desde 1912'], ['ALFAJORES DON PEPE', '#f2b705', '#4a1d08', 'docena surtida'], ['TANGO SHOW', '#0c0c10', '#e5243a', 'cena y milonga'], ['HOTEL ESMERALDA', '#23344a', '#ffffff', '★★★'],
  ['METROBÚS', '#ffd21f', '#101010', '9 DE JULIO'], ['SUBTE', '#0a5ea8', '#ffffff', 'LÍNEAS B · C · D'], ['MILONGA', '#d9cba8', '#3a2b16', ''], ['ARTESANOS', '#1c5c3a', '#ffffff', 'feria'],
  ['CANAL 14', '#7a0f8c', '#ffffff', 'EN VIVO'], ['FRENO', '#f4f4f0', '#101010', ''], ['VAMOS TITO', '#f6d21a', '#14306e', ''], ['¡AGUANTE LA CHATA!', '#ffffff', '#c01f1f', 'peña de Lanús Este'], ['PRENSA', '#111111', '#ffffff', ''], ['LARGADA', '#e5121f', '#ffffff', 'GRAN PREMIO EXPLOSIVO'],
  ['FLORES', '#1c5c3a', '#ffffff', 'ramos al paso'], ['REVISTAS', '#1c5c3a', '#ffffff', ''], ['LUSTRADOR', '#1c5c3a', '#ffffff', ''], ['PANCHOS', '#1c5c3a', '#ffffff', 'con todo'], ['KIOSCO', '#0b3fa8', '#ffe11a', 'puchos · sube · golosinas'], ['TEATRO GRAN REY', '#c9c2b0', '#7a1010', 'localidades agotadas'], ['TEATRO ÓPALO', '#e8e2d2', '#1a2f6b', 'el musical del año'], ['CINE ATLAS CHICO', '#5a0f2e', '#ffffff', 'cerrado por reformas'], ['REMATE', '#ffe11a', '#c01f1f', 'todo a mitad de precio'], ['PARRILLA AL PASO', '#c8201c', '#fff3d6', 'bife, vino y postre']];
const NUEVE: Zona = {
  id: 'nueve_julio', plano: [-1260, -1540, 1240, 1000], ocupa: [-1160, -1500, 2300, 2480], sombra: [-1110, -1480, 1140, 940], agua: false, horizonte: [20, -270, 1500],
  baldosa: [[[552, -726], [573, -20]]],
  suelos: [[[462, -1230], [487.5, -1433.7], 10, 'anden'], [[487.5, -1433.7], [609, -1351], 13, 'anden'], [[609, -1351], [656, -1311], 14, 'marmol'], [[677, -1042], [553, -1031], 0 as number as 8 /* asfalto, con el borde de la plaza */, 'seto'], [[553, -1031], [539.6, -968], 12, 'marmol'], [[539.6, -968], [504.5, -915.9], 8, 'balaustrada'], [[504.5, -915.9], [442.8, -890], 8, 'seto'], [[442.8, -890], [486, -806], 9, 'seto'], [[486, -806], [551, -764], 8, 'balaustrada'], [[575, -456], [575, -374], 14, 'marmol'], [[-640, 740], [-848, 776], 9, 'seto'], [[-920, 784], [-925, 699], 12, 'balaustrada']], jacarandas: [[1160, 1250], [1580, 1650], [2110, 2190]],
inicios: [[19, 520, 'largada'], [6, 310, 'nueve'], [-100, -166, 'colon'], [-82, -306, 'nueve'], [-68, -775, 'avenida'], [400, -941, 'plaza'], [492, -1186, 'estacion'], [658, -1300, 'plaza'], [553, -1031, 'galeria'], [552, -735, 'peatonal'], [566, -470, 'galeria'], [566, -358, 'peatonal'], [560, 15, 'corrientes'], [90, 78, 'diagonal'], [712, 539, 'mayo'], [716, 611, 'avmayo'], [48, 668, 'avmayo'], [-560, 723, 'congreso'], [-880, 691, 'mayo'], [-600, 662, 'centro'], [8, 570, 'largada']],
  publicidad: { ...VIALES, 13: ['ESTA NOCHE EXPLOTA', '#10103a', '#ff8a1c', 'final en vivo desde el Obelisco'] },
  chicos: CH9,
};
/** carteles chicos de la Costanera, en orden desde el 16 */
const CHC: [string, string, string, string][] = [
  ['CHORIPÁN', '#c8201c', '#fff3d6', 'con chimi y criolla'], ['BONDIOLA', '#f2b705', '#1a1208', 'al pan, a la parrilla'], ['KIOSCO LA ESQUINA', '#0b3fa8', '#ffe11a', 'puchos · sube · golosinas'], ['CARNICERÍA EL TORO', '#a3161a', '#ffffff', 'asado los viernes'],
  ['CARRITO DON OMAR', '#12348a', '#ffe11a', 'vacío · morcilla · provoleta'], ['PELUQUERÍA BRAYAN', '#14143c', '#5fe0ff', 'degradé · claritas'], ['CHORI $4.500', '#101010', '#ffffff', 'bondiola 6.000 · gaseosa 2.000'], ['ALMACÉN LA PAZ', '#0d5c3b', '#ffffff', 'pan casero · fiambres'],
  ['PELIGRO', '#ffd21f', '#101010', 'vías en desuso · no pasar'], ['ZONA FISCAL', '#f3efe2', '#a3161a', 'puerto · acceso restringido'], ['REMISES 24 HS', '#e4561b', '#ffffff', 'viajes al centro'], ['POLLERÍA DOÑA MARTA', '#f2b705', '#8c0f14', 'pollo entero · milanesas'],
  ['CASCO OBLIGATORIO', '#0a5ea8', '#ffffff', 'área de carga'], ['ELECTRÓNICA JR', '#7a0f8c', '#ffffff', 'reparo celulares'], ['SALTEÑAS', '#c8201c', '#ffe9a8', 'de carne y de pollo'], ['PAMPERA', '#0d2c6b', '#ffffff', ''],
  ['CANAL 14', '#7a0f8c', '#ffffff', 'EN VIVO'], ['FRENO', '#f4f4f0', '#101010', ''], ['VAMOS TITO', '#f6d21a', '#14306e', ''], ['¡AGUANTE LA CHATA!', '#ffffff', '#c01f1f', 'peña de Lanús Este'], ['PRENSA', '#111111', '#ffffff', ''], ['LARGADA', '#e5121f', '#ffffff', 'GRAN PREMIO EXPLOSIVO']];
/** De la 31 a los lagos: Recoleta, Retiro abandonado, Villa 31, puerto, Costanera, Aeroparque, Hipódromo y Palermo */
const COSTANERA: Zona = {
  id: 'costanera', plano: [-2560, -1640, 2760, 2420], ocupa: [-2420, -1560, 5020, 3860], sombra: [-2460, -1560, 2660, 2360], agua: true, horizonte: [0, 700, 5200], suelo: 4300, detalle: 1.6, mar: [-4300, -4300, 4300, 4300], cubos: [[-820, -2.4, 200], [1100, -2.4, 520], [200, -2.4, -560], [-2020, -2.4, -90]],
  baldosa: [], jacarandas: [[230, 420], [14950, 15100], [16250, 16400]],
  miradores: [[[1090, 648], [830, 487]], [[230, 72], [125, -3]], [[50, -260], [-130, -428]], [[-240, -522], [-430, -728]], [[-500, -808], [-580, -880]], [[-1640, 190], [-1545, 157]], [[-1500, 145], [-1425, 160]], [[-1290, 225], [-1190, 257]]],
  suelos: [[[1500, 2070], [2288, 2160], 4, ''], [[2283, 2088], [2293, 1632], 0 as number as 8 /* asfalto, con las medianeras del barrio */, 'murito'], /* Aeroparque: hall, plataforma y pista, hangares */ [[-820, -1058], [-1318, -1358], 15, 'cristal'], [[-1318, -1358], [-1345, -610], 15, 'plastico'], /* Hipódromo: arena y palos blancos */ [[-1965, -337], [-1932, 200], 15, 'blanca'], /* Rosedal: rejita verde de los lagos */ [[-1770, 325], [-618, 652], 0 as number as 8, 'verja'], /* Jardín Japonés: granza, tablas y baranda roja */ [[-618, 652], [-735, 889], 15, 'roja']],
  publicidad: { ...VIALES, 13: ['ESTA NOCHE EXPLOTA', '#10103a', '#ff8a1c', 'final en vivo desde los lagos'] },
  chicos: CHC,
  inicios: [[985, 1753, 'largada'], [1290, 1935, 'avenida'], [1465, 2058, 'estacion'], [2300, 1712, 'puerto'], [2405, 1465, 'puerto'], [1230, 745, 'avenida'], [560, 360, 'carritos'], [-60, -370, 'carritos'], [-590, -890, 'estacion'], [-1410, -555, 'avenida'], [-1760, -215, 'estacion'], [-1935, 360, 'parque'], [-1860, 397, 'estacion'], [-1040, 415, 'parque'], [-948, 320, 'estacion'], [-705, 100, 'parque'], [-650, 570, 'estacion'], [-710, 1022, 'avenida'], [-675, 1625, 'parque'], [-320, 1724, 'centro'], [255, 1905, 'parque'], [590, 1572, 'estacion']],
};
const ZONAS: Partial<Record<IdZona, Zona>> = { puerto_madero: MADERO, nueve_julio: NUEVE, costanera: COSTANERA };
/** zona que se está armando */
export let Z: Zona = MADERO;
export const madero = () => Z === MADERO;
export const nueve = () => Z === NUEVE;
export const costanera = () => Z === COSTANERA;
export function elegirZona(id: IdZona) { return (Z = ZONAS[id] ?? MADERO); }

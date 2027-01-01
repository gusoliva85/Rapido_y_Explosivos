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
  /** piso y borde propios de un lugar, de punto a punto: 8 baldosa, 9 polvo de ladrillo, 10 andén con rieles, 11 damero de mármol, 12 granito, 13 plataforma de andén, 14 baldosa crema del hall de Retiro, 15 lo pinta el lugar (costanera/pisos.ts), 16 lajas claras de Plaza San Martín · borde: seto, bambu, anden, marmol, balaustrada */ suelos: [P2, P2, 4 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16, string][];
  /** tramos con la vereda izquierda sin árboles, para que se vea lo que hay atrás */ despejada?: [P2, P2][];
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
  suelos: [[[462, -1230], [487.5, -1433.7], 10, 'anden'], [[487.5, -1433.7], [609, -1351], 13, 'anden'], [[609, -1351], [656, -1311], 14, 'marmol'], [[677, -1042], [553, -1031], 0 as number as 8 /* asfalto, con el borde de la plaza */, 'seto'], [[553, -1031], [539.6, -968], 12, 'marmol'], [[539.6, -968], [504.5, -915.9], 16, 'balaustrada'], [[504.5, -915.9], [486, -806], 16, 'seto'], [[486, -806], [551, -764], 16, 'balaustrada'], [[575, -456], [575, -374], 14, 'marmol'], [[-534, 717.5], [-574, 725.6], 0 as number as 8, 'plastico'], [[-574, 725.6], [-601, 731.5], 15, 'plastico'], [[-601, 731.5], [-694, 746.6], 15, 'seto'], [[-694, 746.6], [-712, 746.8], 15, ''], [[-712, 746.8], [-838, 768.6], 15, 'seto'], [[-838, 768.6], [-848, 776], 15, ''], [[-920, 784], [-925, 699], 12, 'balaustrada']], jacarandas: [[1160, 1250], [1580, 1650], [2110, 2190]],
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
/** De la 31 a los lagos: Recoleta, vías y taller de Retiro, Barrio 31, Castillo, Costanera, Aeroparque, Palermo y Libertador */
const COSTANERA: Zona = {
  id: 'costanera', plano: [-2560, -1640, 2760, 2420], ocupa: [-2420, -1560, 5020, 3860], sombra: [-2460, -1560, 2660, 2360], agua: true, horizonte: [0, 700, 5200], suelo: 4300, detalle: 1.6, mar: [-4300, -4300, 4300, 4300], cubos: [[-820, -2.4, 200], [1100, -2.4, 520], [200, -2.4, -560], [-2020, -2.4, -90]],
  baldosa: [], jacarandas: [[200, 400], [15658, 15838], [15998, 16138]],
  despejada: [[[-110, -424], [-560, -900]]],
  miradores: [[[1240, 745], [870, 497]], [[20, -310], [-190, -475]], [[-240, -510], [-440, -740]], [[-500, -818], [-560, -900]], [[-1758, 300], [-1545, 148]], [[-1500, 145], [-1425, 163]], [[-1290, 215], [-1190, 253]]],
  // lo que va fuera de la calle tiene el piso real del lugar; el 0 con borde es asfalto con el borde de ahí
  suelos: [/* Retiro: la avenida sigue derecho; se sube al cordón, se cruza el pasto y se rompe el alambrado */ [[1602.8, 2141.7], [1672.3, 2117.3], 15, 'plastico'], [[1672.3, 2117.3], [2036, 2081], 4, ''], /* el taller */ [[2036, 2081], [2229, 2174], 15, 'plastico'], [[2229, 2174], [2270, 2110], 4, ''], [[2270, 2110], [2400, 1492], 0 as number as 8 /* asfalto, con las medianeras del barrio */, 'murito'],
    /* Aeroparque: vereda, hall, plataforma, pista y pasto */ [[-845, -1183], [-868, -1190], 8, 'plastico'], [[-868, -1190], [-1131, -1204], 15, 'cristal'], [[-1131, -1204], [-392, -158], 15, 'plastico'],
    /* Costa Salguero: pabellones, parque, puente y Parque Carrasco */ [[712, 467], [66, -264], 15, 'plastico'],
    /* Hipódromo: arena y palos blancos */ [[-1722, -116], [-1772, -69.5], 15, 'plastico'], [[-1772, -69.5], [-2184, 62], 15, 'blanca'], /* por adentro de la Tribuna Oficial, el portón y el empedrado */ [[-2184, 62], [-2252, 178], 15, 'plastico'], /* Rosedal: rejita verde de los lagos */ [[-1770, 316], [-1000, 446], 0 as number as 8, 'verja'], /* la vuelta al Planetario, por las lajas del parque */ [[-988, 428], [-866, 342], 15, 'verja'], /* Jardín Japonés: piedritas y cañas bajas, para ver el lago */ [[-556, 761.5], [-598, 759], 15, 'plastico'], [[-598, 759], [-769, 900], 15, 'bambu'], [[-769, 900], [-786, 966], 15, 'seto'], /* explanada de la Biblioteca */ [[226, 1938], [357, 1827], 8, 'balaustrada'], /* la sala de lectura */ [[357, 1827], [375.5, 1808], 15, 'marmol'], [[375.5, 1808], [440, 1740], 8, 'balaustrada']],
  publicidad: { ...VIALES, 13: ['ESTA NOCHE EXPLOTA', '#10103a', '#ff8a1c', 'final en vivo desde los lagos'] },
  chicos: CHC,
  inicios: [[900, 1712, 'largada'], [1300, 1950, 'avenida'], [1640, 2143, 'estacion'], [2272, 2100, 'estacion'], [1328, 808, 'avenida'], [712, 467, 'estacion'], [58, -268, 'carritos'], [-60, -386, 'carritos'], [-784, -1154, 'estacion'], [-448, -147, 'avenida'], [-760, 65, 'parque'], [-1450, -168, 'avenida'], [-1716, -122, 'estacion'], [-2252, 178, 'avenida'], [-1855, 390, 'estacion'], [-988, 428, 'estacion'], [-866, 342, 'parque'], [-572, 765, 'estacion'], [-786, 966, 'avenida'], [172, 1604, 'centro'], [222, 1938, 'parque'], [530, 1566, 'estacion']],
};
/** carteles chicos de Tigre, en orden desde el 16 */
const CHT: [string, string, string, string][] = [
  ['MIMBRE Y JUNCO', '#4a2d14', '#f6e7bd', 'sillones · canastos · pantallas'], ['PARRILLA LA ISLEÑA', '#c8201c', '#fff3d6', 'asado, vino y río'], ['LANCHAS AL DELTA', '#0b3fa8', '#ffffff', 'salidas cada media hora'], ['PLANTAS Y MACETAS', '#0d5c3b', '#ffffff', 'todo para el jardín'],
  ['MIEL DE LA ISLA', '#f2b705', '#1a1208', 'nuez pecán · licores'], ['HELADERÍA EL MUELLE', '#e85a9a', '#ffffff', 'dulce de leche del bueno'], ['CARNADA VIVA', '#101010', '#ffe11a', 'lombriz · morena · mojarra'], ['MUEBLES DE ÁLAMO', '#8a5a24', '#fff3d6', 'directo del isleño'],
  ['ALQUILO KAYAK', '#e4561b', '#ffffff', 'por hora o por día'], ['ALMACÉN EL CAMALOTE', '#0a5ea8', '#ffe11a', 'pan · fiambre · hielo'], ['REMISES TIGRE', '#14143c', '#ffffff', 'las 24 horas'], ['CHURROS', '#f2b705', '#8c0f14', 'rellenos o solos'],
  ['FRUTA DE ESTACIÓN', '#0d5c3b', '#ffe11a', 'por cajón o por kilo'], ['CAFÉ DEL RÍO', '#1b3a2a', '#f1d58a', 'desayunos con vista'], ['ARTESANÍAS', '#7a0f8c', '#ffffff', 'hecho a mano'], ['GUARDERÍA NÁUTICA', '#0d2c6b', '#ffffff', 'lugar para tu lancha'],
  ['CANAL 14', '#7a0f8c', '#ffffff', 'EN VIVO'], ['FRENO', '#f4f4f0', '#101010', ''], ['VAMOS TITO', '#f6d21a', '#14306e', ''], ['¡AGUANTE LA CHATA!', '#ffffff', '#c01f1f', 'peña de Lanús Este'], ['PRENSA', '#111111', '#ffffff', ''], ['LARGADA', '#e5121f', '#ffffff', 'GRAN PREMIO EXPLOSIVO']];
/** Tigre: banderas, estación, puente, clubes de remo, Parque de la Costa, casino y Puerto de Frutos */
const TIGRE: Zona = {
  id: 'tigre', plano: [-1700, -1500, 1300, 1560], ocupa: [-1560, -1420, 2720, 2860], sombra: [-1500, -1360, 1060, 1380], agua: true, horizonte: [-250, 60, 5200], suelo: 2600, detalle: 1.35, mar: [-2600, -2600, 2600, 2400], cubos: [[-80, -2.6, -120], [-500, -2.6, -760], [680, -2.6, -120], [-350, -2.6, 500]],
  baldosa: [], jacarandas: [[2000, 2120], [2300, 2420], [3000, 3200], [4250, 4450], [8800, 8900]],
  despejada: [[[-440, 800], [-404, 480]]],
  miradores: [[[-986, -1033], [-560, -634]]],
  suelos: [/* cordón, pasto y vereda hasta la puerta de la estación; el hall y los andenes */ [[-396, 452], [-345, 430], 15, 'plastico'], [[-345, 430], [-262, 486], 15, 'marmol'], [[-262, 486], [96, 834], 15, 'plastico'],
    /* por el jardín del museo */ [[-1206, -1132], [-1037, -1083], 15, 'seto'], /* las lanchas y la Estación Fluvial */ [[-186, 129], [-66, 236], 15, 'plastico'],
    /* Parque de la Costa y casino */ [[150, -152], [297, -140], 15, 'plastico'], [[297, -140], [335, -6], 15, 'marmol'], [[335, -6], [366, 50], 0 as number as 8, 'plastico'],
    /* Puerto de Frutos */ [[486, 30], [610, -94], 8, 'plastico'], [[610, -94], [706, -248], 8, 'plastico'], [[706, -248], [772, -236], 15, 'plastico'], [[772, -236], [662, 30], 8, 'plastico'], [[662, 30], [636, 206], 8, 'plastico'],
    /* plaza San Martín */ [[258, 530], [284, 634], 8, 'seto']],
  publicidad: { ...VIALES, 13: ['ESTA NOCHE EXPLOTA', '#10103a', '#ff8a1c', 'final en vivo desde el Delta'] },
  chicos: CHT,
  inicios: [[-448, 826, 'parque'], [-400, 460, 'estacion'], [116, 850, 'centro'], [-205, 330, 'puente'], [-322, 258, 'avenida'], [-880, -125, 'avenida'], [-1206, -1120, 'estacion'], [-1037, -1083, 'paseo'], [-112, -420, 'paseo'], [-186, 129, 'estacion'], [-52, 246, 'avenida'], [150, -150, 'estacion'], [366, 50, 'avenida'], [486, 30, 'estacion'], [636, 206, 'avenida'], [258, 520, 'plaza'], [290, 640, 'avenida'], [340, 882, 'estacion'], [204, 1098, 'avenida'], [-432, 880, 'parque']],
};
const ZONAS: Partial<Record<IdZona, Zona>> = { puerto_madero: MADERO, nueve_julio: NUEVE, costanera: COSTANERA, tigre: TIGRE };
/** zona que se está armando */
export let Z: Zona = MADERO;
export const madero = () => Z === MADERO;
export const nueve = () => Z === NUEVE;
export const costanera = () => Z === COSTANERA;
export const tigre = () => Z === TIGRE;
export function elegirZona(id: IdZona) { return (Z = ZONAS[id] ?? MADERO); }

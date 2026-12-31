// Lugares emblemáticos de cada circuito, con posiciones de OpenStreetMap, y ayudas que salen de la geometría real de la pista.
import type { Detonable, DefCircuito } from '../nucleo/tipos';
import { Pista } from '../nucleo/pista';

export interface Lugar {
  id: string; nombre: string; detalle: string;
  /** dónde está el lugar, en planta (para el plano) */ x: number; z: number;
  /** punto de la ruta principal donde el cartel YA SE FUE y el lugar se ve de frente; el hud lo muestra antes, según la velocidad (regla 136) */ entrada: [number, number]; /** si una SÚPER abre un camino que llega por otro lado: dónde sale el cartel yendo por ahí */ porRuta?: Record<string, [number, number]>;
  /** lado de la etiqueta en el plano ya acostado */ etiqueta: 'arriba' | 'abajo' | 'izq' | 'der'; /** separación extra de la etiqueta */ aire?: number;
}
export const LUGARES: Record<string, Lugar[]> = {
  puerto_madero_diques: [ // en orden de paso
    { id: 'palacio', nombre: 'Palacio Libertad', detalle: 'El viejo Correo Central', x: -621, z: -671, entrada: [-484, -537], etiqueta: 'abajo', aire: 34 },
    { id: 'luna', nombre: 'Luna Park', detalle: 'El templo del box', x: -544, z: -797, entrada: [-636, -732], etiqueta: 'der', aire: 20 },
    { id: 'buquebus', nombre: 'Buquebús', detalle: 'Próxima parada: Uruguay', x: -473, z: -1290, entrada: [-582, -1230], etiqueta: 'izq' },
    { id: 'ypf', nombre: 'Torre YPF', detalle: 'El corazón de la energía argentina', x: 46, z: -449, entrada: [74, -832], etiqueta: 'arriba' },
    { id: 'puente', nombre: 'Puente de la Mujer', detalle: 'Una pareja bailando tango', x: -215, z: -164, entrada: [-81, -155], etiqueta: 'izq' },
    { id: 'carritos', nombre: 'Carritos de la Costanera', detalle: 'Olor a choripán', x: 230, z: 330, entrada: [178, 267], etiqueta: 'der' },
    { id: 'reserva', nombre: 'Reserva Ecológica', detalle: 'Se termina el asfalto', x: 780, z: 320, entrada: [396, 206.4], etiqueta: 'abajo' },
  ],
  nueve_julio_obelisco: [ // en orden de paso
    { id: 'obelisco', nombre: 'Obelisco', detalle: 'Acá se festeja todo', x: 0, z: 84, entrada: [-13, 233], etiqueta: 'izq' },
    { id: 'colon', nombre: 'Teatro Colón', detalle: 'Uno de los grandes teatros del mundo', x: -155, z: -213, entrada: [-48, -127], porRuta: { subte: [-280, -129.8] } /* por abajo: sale en la última curva del túnel y se va justo al entrar a la sala */, etiqueta: 'abajo' },
    { id: 'retiro', nombre: 'Estación Retiro', detalle: 'Sale el tren a Tigre', x: 560, z: -1400, entrada: [384, -1504], etiqueta: 'arriba' },
    { id: 'torre', nombre: 'Torre de los Ingleses', detalle: 'El Big Ben porteño', x: 640, z: -1190, entrada: [665, -1299], etiqueta: 'der' },
    { id: 'plaza', nombre: 'Plaza San Martín', detalle: 'La barranca del Libertador', x: 480, z: -930, entrada: [598, -1059], etiqueta: 'izq' },
    { id: 'florida', nombre: 'Florida', detalle: 'Cambio, cambio…', x: 556, z: -650, entrada: [556, -684], etiqueta: 'izq' },
    { id: 'pacifico', nombre: 'Galerías Pacífico', detalle: 'El shopping de los murales', x: 640, z: -415, entrada: [562, -494], etiqueta: 'der' },
    { id: 'corrientes', nombre: 'Avenida Corrientes', detalle: 'La calle que nunca duerme', x: 330, z: 55, entrada: [479, 44], etiqueta: 'arriba' },
    { id: 'mayo', nombre: 'Plaza de Mayo', detalle: 'Acá empezó todo, en 1810', x: 880, z: 600, entrada: [764, 555], etiqueta: 'der' },
    { id: 'quijote', nombre: 'El Quijote', detalle: 'En un lugar de la 9 de Julio…', x: 5, z: 682, entrada: [96, 678], etiqueta: 'abajo' },
    { id: 'congreso', nombre: 'Congreso de la Nación', detalle: 'Kilómetro cero del país', x: -950, z: 740, entrada: [-640, 740], etiqueta: 'arriba' },
  ],
  costanera_lagos: [ // en orden de paso
    { id: 'playa', nombre: 'Playa de vías de Retiro', detalle: 'Trenes que esperan turno', x: 1735, z: 2090, entrada: [1625, 2114], etiqueta: 'abajo' },
    { id: 'talleres', nombre: 'Taller de Retiro', detalle: 'Acá se arreglan los trenes', x: 2160, z: 2220, entrada: [2012, 2067], etiqueta: 'abajo', aire: 24 },
    { id: 'villa', nombre: 'Barrio 31', detalle: 'Ladrillo, cables y cumbia', x: 2180, z: 1900, entrada: [2262, 2090], etiqueta: 'izq', aire: 30 },
    { id: 'puerto', nombre: 'Puerto Nuevo', detalle: 'Camiones, grúas y bocinazos', x: 2200, z: 1130, entrada: [2400, 1369], etiqueta: 'arriba' },
    { id: 'central', nombre: 'Central Térmica', detalle: 'De acá sale la luz', x: 1700, z: 430, entrada: [1460, 903], etiqueta: 'arriba' },
    { id: 'costanera', nombre: 'Costa Salguero', detalle: 'El río de un lado, el choripán del otro', x: 600, z: 225, entrada: [712, 467], etiqueta: 'arriba' },
    { id: 'pescadores', nombre: 'Club de Pescadores', detalle: 'Un castillo arriba del río', x: -130, z: -500, entrada: [20, -310], etiqueta: 'der' },
    { id: 'aeroparque', nombre: 'Aeroparque', detalle: 'Último llamado para embarcar', x: -1000, z: -1192, entrada: [-700, -1062], etiqueta: 'arriba' },
    { id: 'pista', nombre: 'Pista de aterrizaje', detalle: 'Permiso para despegar', x: -900, z: -735, entrada: [-1040, -920], etiqueta: 'izq' },
    { id: 'hipodromo', nombre: 'Hipódromo de Palermo', detalle: 'Arena, tribuna y una fija', x: -1985, z: 60, entrada: [-1778, -68], etiqueta: 'izq' },
    { id: 'lagos', nombre: 'Lagos de Palermo', detalle: 'Rosas, botes y cisnes', x: -1500, z: 145, entrada: [-1700, 226], etiqueta: 'arriba' },
    { id: 'planetario', nombre: 'Planetario', detalle: 'La nave que aterrizó en el parque', x: -892, z: 184, entrada: [-990, 290], etiqueta: 'arriba' },
    { id: 'japones', nombre: 'Jardín Japonés', detalle: 'Puente rojo y carpas de colores', x: -650, z: 790, entrada: [-606, 758.5], etiqueta: 'der' },
    { id: 'biblioteca', nombre: 'Biblioteca Nacional', detalle: 'Un gigante de hormigón en cuatro patas', x: 370, z: 1820, entrada: [205, 1932], etiqueta: 'abajo' },
    { id: 'floralis', nombre: 'Floralis Genérica', detalle: 'La flor que abre con el sol', x: 729, z: 1531, entrada: [540, 1554], etiqueta: 'arriba' },
  ],
};
/** Contorno simplificado del agua, solo para el plano. */
export const AGUA: Record<string, [number, number][][]> = {
  puerto_madero_diques: [
    [[-308, -1256], [-297, -1151], [-230, -1154], [-172, -530], [-236, -521], [-238, -486], [-258, -484], [-263, -516], [-331, -514], [-388, -1138], [-324, -1147], [-332, -1253]],
    [[-238, -486], [-232, -448], [-165, -451], [-100, 233], [-167, 242], [-165, 284], [-186, 285], [-193, 245], [-259, 248], [-274, 92], [-324, -435], [-259, -444], [-258, -484]],
    [[-165, 284], [-160, 320], [-93, 318], [-40, 880], [-104, 888], [-105, 928], [-126, 930], [-132, 891], [-199, 895], [-251, 332], [-185, 322], [-186, 285]],
  ],
  costanera_lagos: [
    [[3000,-1800],[3000,1504],[2876,1406],[3000,1384],[3000,1142],[2538,1186],[2377,1067],[2379,1051],[2866,1005],[2865,954],[2429,654],[1848,709],[1688,599],[1686,574],[2177,526],[2174,478],[1914,302],[1910,280],[1954,276],[1927,61],[1724,41],[1653,93],[1055,156],[993,247],[989,287],[1407,580],[1279,752],[824,440],[679,137],[649,141],[620,105],[619,68],[508,-122],[424,-152],[245,63],[227,51],[309,-74],[462,-236],[462,-316],[254,-476],[211,-482],[119,-410],[82,-439],[104,-489],[87,-515],[-11,-460],[-94,-451],[-177,-490],[-221,-575],[-243,-562],[-226,-529],[-259,-591],[-665,-1062],[-686,-1258],[-750,-1252],[-1105,-1467],[-1116,-1455],[-1280,-1529],[-1290,-1516],[-1689,-1597],[-1866,-1649],[-1862,-1665],[-2065,-1713],[-2177,-1760],[-2168,-1779],[-2247,-1794]],
    [[-2800,-1158],[-2747,-1093],[-2699,-1062],[-2663,-1053],[-2630,-986],[-2609,-978],[-2583,-985],[-2560,-981],[-2490,-940],[-2455,-892],[-2452,-864],[-2461,-846],[-2476,-836],[-2620,-801],[-2677,-848],[-2715,-905],[-2742,-927],[-2800,-943]],
    [[-2532,-1196],[-2461,-1272],[-2410,-1223],[-2480,-1149]],
    [[-2490,-282],[-2484,-304],[-2453,-343],[-2437,-354],[-2417,-353],[-2330,-304],[-2290,-271],[-2287,-236],[-2313,-239],[-2320,-231],[-2294,-210],[-2277,-212],[-2283,-234],[-2277,-242],[-2264,-228],[-2257,-218],[-2264,-202],[-2289,-193],[-2257,-155],[-2244,-162],[-2261,-198],[-2252,-216],[-2233,-223],[-2221,-213],[-2205,-218],[-2182,-162],[-2181,-119],[-2208,-86],[-2223,-100],[-2235,-142],[-2278,-149],[-2299,-174],[-2305,-201],[-2362,-220],[-2370,-235],[-2388,-233],[-2384,-259],[-2391,-265],[-2421,-236],[-2456,-250]],
    [[-2476,-1143],[-2403,-1218],[-2352,-1169],[-2425,-1094]],
    [[-2419,-1089],[-2346,-1163],[-2297,-1115],[-2369,-1041]],
    [[-2174,-395],[-2170,-414],[-2141,-404],[-2032,-338],[-2038,-323],[-2041,-336],[-2077,-361],[-2128,-360]],
    [[-2158,-77],[-2150,-144],[-2118,-187],[-2095,-190],[-1928,-77],[-1903,-43],[-1897,3],[-1919,0],[-1937,-45],[-1995,-92],[-2009,-87],[-2020,-68],[-1959,-57],[-1942,-45],[-1926,-7],[-1946,-5],[-1965,-16],[-1993,-60],[-2015,-52],[-2029,-31],[-2055,-29],[-2082,-67],[-2113,-65],[-2106,-113],[-2114,-130],[-2131,-103],[-2144,-103]],
    [[-2036,-296],[-2014,-330],[-1920,-268],[-1846,-232],[-1826,-219],[-1804,-184],[-1800,-144],[-1818,-145],[-1873,-179],[-1883,-223],[-1907,-248],[-1928,-247],[-1961,-271],[-1982,-263]],
    [[-1604,283],[-1577,184],[-1508,167],[-1467,185],[-1426,187],[-1348,228],[-1322,259],[-1266,260],[-1195,290],[-1183,296],[-1171,336],[-1158,336],[-1141,313],[-1124,306],[-1102,341],[-1098,400],[-1136,457],[-1211,423],[-1244,431],[-1279,425],[-1280,381],[-1352,246],[-1358,249],[-1363,236],[-1414,224],[-1441,203],[-1459,216],[-1464,306],[-1485,329],[-1517,320],[-1519,343],[-1554,345],[-1596,315]],
    [[-1484,1299],[-1422,1189],[-1416,1154],[-1390,1150],[-1373,1180],[-1378,1241],[-1332,1247],[-1319,1297],[-1330,1295],[-1343,1249],[-1384,1245],[-1412,1257],[-1445,1256],[-1455,1266],[-1447,1373],[-1436,1402],[-1421,1394],[-1424,1413],[-1455,1387],[-1454,1358],[-1475,1338]],
    [[-1287,1037],[-1284,1027],[-1275,1049],[-1231,1074],[-1225,1047],[-1249,1028],[-1249,1011],[-1204,943],[-1180,937],[-1219,1033],[-1225,1079],[-1238,1088],[-1270,1080],[-1269,1059]],
    [[-986,684],[-972,651],[-861,525],[-856,532],[-881,562],[-886,581],[-861,620],[-860,643],[-888,613],[-908,610],[-941,647],[-910,669],[-919,689],[-962,704]],
    [[-895,278],[-883,253],[-846,250],[-830,238],[-816,203],[-821,160],[-804,117],[-766,104],[-722,112],[-718,119],[-752,165],[-836,269],[-864,289],[-887,290]],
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

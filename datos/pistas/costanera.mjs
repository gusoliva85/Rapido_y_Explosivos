// Borrador del recorrido de la tercera pista (todavía no está en el juego: pasa a cliente/src/datos/circuitos.ts cuando se apruebe). [x, z, ancho, altura]
const P=[
 // Recoleta
 [900,1708,26],[1040,1782,26],[1180,1848,25],[1290,1935,24],[1390,2008,22],
 // playa de maniobras y galpón
 [1465,2053,20],[1535,2079,20],[1595,2072,19],[1645,2028,18],[1700,1997,18],[1757,2008,18],[1803,2046,18],[1860,2066,18],[1920,2065,18],[1980,2062,18],[2040,2079,17],[2130,2124,17],[2200,2160,17],[2250,2175,17],[2288,2160,16],[2300,2125,16],
 // Villa 31
 [2283,2088,17],[2240,2053,17],[2180,2012,17],[2110,1966,17],[2065,1930,17],[2050,1895,17],[2068,1852,17],[2110,1818,17],[2150,1800,17],[2182,1822,17],[2215,1845,17],[2258,1850,17],[2290,1826,17],[2318,1786,17],[2326,1748,17],[2300,1712,17],[2280,1675,17],[2293,1632,16],[2340,1563,18],[2405,1465,20],
 // puerto
 [2450,1380,20],[2478,1290,20],[2450,1210,20],[2390,1150,20],[2325,1090,19],[2303,1035,18],[2332,985,18],[2325,935,18],[2280,908,18],[2232,928,18],[2200,970,18],[2148,985,18],[2108,948,18],[2085,902,18],[2030,890,18],[1965,900,19],[1912,862,20],[1868,789,20],[1829,735,20],[1790,682,20],[1690,618,20],[1590,552,20],[1510,545,20],[1455,605,20],[1385,705,20],[1310,770,20],[1230,745,20],[1100,655,22],[930,540,22],[810,475,22],[708,450,22],
 // Costanera
 [560,360,22],[420,215,22],[250,85,22],[113,-10,22],[90,-120,22],[60,-240,22],[-60,-370,22],[-200,-485,22],[-340,-620,22],[-480,-790,22],[-590,-890,22],[-680,-930,20],
 // terminal
 [-745,-990,18],[-830,-1068,18],[-895,-1142,18],[-945,-1165,18],[-1000,-1192,18],[-1048,-1238,18],[-1100,-1280,18],[-1165,-1300,18],[-1240,-1345,18],[-1310,-1360,18],[-1368,-1335,19],[-1380,-1280,20],[-1330,-1238,21],[-1275,-1250,21],
 // plataforma, pista
 [-1225,-1225,21],[-1200,-1170,21],[-1150,-1140,21],[-1095,-1150,21],[-1050,-1125,21],[-1035,-1070,21],[-1030,-1000,22],[-1045,-940,24],[-1052,-885,27],[-1015,-828,30],[-960,-775,32],[-850,-700,32],[-790,-640,28],[-800,-575,24],[-855,-530,22],
 // hangares
 [-920,-525,20],[-1000,-560,20],[-1090,-590,18],[-1190,-625,18],[-1270,-640,18],[-1345,-610,18],[-1410,-555,20],[-1500,-470,20],[-1600,-375,20],[-1645,-300,20],[-1690,-235,20],[-1760,-215,20],
 // Hipódromo
 [-1850,-272,24],[-1980,-345,24],[-2100,-410,24],[-2190,-430,24],[-2250,-390,22],[-2250,-310,22],[-2195,-230,20],[-2165,-150,19],[-2170,-60,20],[-2110,25,24],[-2020,95,24],[-1945,160,22],[-1925,230,20],[-1950,300,20],[-1935,360,20],[-1870,398,20],[-1810,385,20],
 // Bosques
 [-1770,325,18],[-1700,232,18],[-1620,180,18],[-1500,145,18],[-1400,168,18],[-1290,225,18],[-1180,260,18],[-1105,305,18],[-1070,370,18],[-1030,420,18],[-965,410,20],[-935,350,19],
 // Planetario
 [-945,280,18],[-958,215,18],[-945,150,18],[-900,112,18],[-840,88,18],[-770,78,18],[-710,105,18],[-690,165,18],[-705,260,18],[-725,360,18],[-705,470,18],[-650,570,18],[-615,640,17],
 // Jardín Japonés
 [-625,705,15],[-645,770,14],[-672,835,14],[-722,880,16],[-775,920,18],[-775,975,19],[-710,1022,20],[-610,1075,22],
 // Las Heras
 [-500,1130,20],[-468,1190,18],[-495,1275,18],[-560,1400,18],[-625,1525,18],[-675,1625,18],[-692,1700,18],[-665,1755,18],[-610,1762,17],[-568,1728,17],[-520,1712,17],[-480,1745,17],[-440,1772,18],[-395,1752,18],[-320,1724,20],[-180,1722,20],[-30,1722,20],[50,1760,20],[130,1845,20],
 // Biblioteca
 [195,1905,19],[255,1905,18],[320,1855,17],[400,1790,17],[465,1735,18],[505,1665,19],[560,1590,20],[630,1560,21],[720,1585,23],[800,1645,25]];

// desniveles [x, z, altura]: paso sobre las vías del puerto, lomo de la Costanera, puente Labruna, puente del Japonés, barranca de Las Heras y barranca de la Biblioteca
for(const [x,z,h] of [[2085,902,1.2],[2030,890,3.4],[1965,900,4],[1912,862,2],[90,-120,3],[-1270,-640,.5],[-1345,-610,3.4],[-1410,-555,4.6],[-1500,-470,1.6],[-645,770,1.8],[-500,1130,.6],[-468,1190,2.8],[-495,1275,2.2],[130,1845,.7],[195,1905,2.6],[255,1905,3.4],[320,1855,1.4]]) P.find(p=>p[0]===x&&p[1]===z)[3]=h;

// a = abierto siempre (atajo), los demás los abre una SÚPER
const A=[
 {id:'illia',nombre:'Por arriba de la Autopista Illia',propios:[[[2068,1930],[2041,1857]]],puntos:[[2180,2012,15],[2110,1966,15],[2069,1930,17,1.2],[2049,1893,18,5],[2041,1857,18,8],[2037,1818,18,8],[2028,1780,18,8],[2014,1748,18,8],[1991,1711,18,8],[1960,1675,18,8],[1920,1641,18,8],[1885,1615,18,8],[1801,1562,18,8],[1624,1450,18,8],[1483,1367,18,8],[1410,1322,18,8],[1326,1267,18,8],[1272,1222,17,8],[1233,1170,16,7.6],[1213,1120,16,5.2],[1226,1070,18,2.3],[1280,1035,19,.2],[1380,1045,19],[1480,1050,19],[1560,1010,19],[1660,965,19],[1760,935,19],[1835,880,19],[1862,820,19],[1840,740,20],[1790,682,20]]},
 {id:'avion',nombre:'Por adentro del avión',propios:[[[-1534,-1278],[-1586,-1246]]],puntos:[[-1240,-1345,18],[-1310,-1360,18],[-1400,-1352,19],[-1475,-1314,19],[-1520,-1286.8,14],[-1536,-1276.9,10.6],[-1560,-1262,10.4],[-1584,-1247.1,10.6],[-1606,-1233.5,15],[-1645,-1217,20],[-1695,-1235,26],[-1760,-1290,30],[-1880,-1370,24],[-1980,-1430,24],[-2060,-1440,22],[-2115,-1390,20],[-2140,-1300,20],[-2170,-1190,20],[-2205,-1080,20],[-2215,-960,20],[-2180,-850,20],[-2090,-745,20],[-1990,-655,20],[-1925,-545,20],[-1875,-450,20],[-1800,-375,20],[-1725,-325,20],[-1680,-262,20],[-1690,-235,20],[-1760,-215,20]]},
 {id:'lagos',nombre:'Saltando los lagos',propios:[[[-1700,316],[-1462,302]],[[-1335,345],[-1176,428]]],puntos:[[-1870,398,20],[-1810,385,20],[-1745,352,18],[-1700,318,17],[-1660,292,17,1.2],[-1628,273,17,3.6],[-1616,268,17,1.4],[-1575,258,17,1.1],[-1546,258,17,3.4],[-1533,261,17,1.2],[-1500,275,16,1],[-1478,289,16,2.6],[-1465,299,16,.6],[-1440,321,16],[-1400,350,16],[-1335,345,16],[-1308,340,16,3],[-1296,338,16,1.1],[-1262,335,17,1],[-1236,339,17,3.2],[-1224,344,17,1.1],[-1195,365,17,1],[-1175,430,17],[-1215,500,17],[-1265,570,18],[-1275,650,19],[-1262,730,20],[-1230,800,20],[-1175,812,20],[-1130,765,20],[-1105,690,20],[-1060,610,20],[-1025,535,20],[-1000,465,20],[-965,410,20]]},
 {id:'planetario',nombre:'Por adentro del Planetario',propios:[[[-925,290],[-735,166]]],puntos:[[-935,350,19],[-925,290,18],[-915,240,16,4],[-895,186,16,9],[-858,150,17,9],[-800,150,17,5],[-740,165,18,1],[-680,180,18],[-640,235,18],[-570,290,18],[-480,325,18],[-410,385,18],[-400,465,18],[-450,560,18],[-490,650,19],[-460,735,21],[-370,830,22],[-250,945,22],[-150,1045,22],[-120,1110,20],[-160,1185,20],[-220,1290,20],[-270,1400,20],[-320,1510,20],[-365,1620,20],[-385,1690,20],[-350,1727,20],[-280,1724,20],[-180,1722,20]]},
 {id:'pasillo',a:1,nombre:'El pasillo de la 31',puntos:[[2150,1800,9],[2175,1796,8],[2205,1775,8],[2238,1738,8],[2265,1700,8],[2280,1675,9]]},
 {id:'contenedores',a:1,nombre:'La calle de los contenedores',puntos:[[2325,1090,10],[2300,1050,9],[2262,1018,8],[2215,1000,8],[2180,988,9],[2148,985,10]]},
 {id:'potrero',a:1,nombre:'La canchita de Las Heras',puntos:[[-665,1755,9],[-620,1785,8],[-560,1795,8],[-500,1790,8],[-440,1772,9]]},
];
export default {id:'costanera',zona:'costanera',nombre:'Costanera · De la 31 a los lagos',cerrado:true,holgura:230,principal:P,alternas:A.map(a=>({id:a.id,nombre:a.nombre,abierta:!!a.a,...(a.propios?{propios:a.propios}:{}),puntos:a.puntos})),detonadores:[],despejar:[],largada:[1040,1782]};

export const SUPER=[['AUTOPISTA ILLIA',2012,1885],['AVIÓN',-1372,-1300],['LAGOS DE PALERMO',-1735,280],['PLANETARIO',-892,184]];
// trampas comunes: [metro de la vuelta, tipo, id, nombre, lado (1 = derecha), camino que abre una SÚPER]. Las posiciones salen con herramientas/armar-circuito.mjs
export const TRAMPAS=[
 [330,'colectivo_cruza','colectivo1','Colectivo 130',1],[610,'arbol','arbol1','Tipa de Recoleta',-1],
 [1098,'tanque','tanque1','Tanque del ferrocarril',-1],[1198,'camion_troncos','troncos1','Camión de durmientes',1],[1480,'losa','losa1','Techo del galpón',-1],
 [1730,'tanque','tanque2','Tanque de agua de la 31',1],[2070,'andamio','andamio1','Losa a medio hacer',1],[2570,'cisterna','garrafas1','Camión de garrafas',-1],[2700,'colectivo','reparto1','Camión de reparto',1],
 [2834,'contenedores','cont1','Contenedores de la Dársena D',1],[3102,'vagon','vagon2','Tren de carga',-1],[3886,'contenedores','cont2','Pila de contenedores',-1],[3985,'grua_carga','grua1','Grúa de contenedores',1],[4130,'silo','silo1','Silo de la Central',-1],[4470,'cisterna','cisterna1','Camión cisterna',1],[4830,'grua_carga','grua2','Grúa del dique',-1],
 [5200,'cisterna','cisterna2','Camión arenero',-1],[5620,'kiosco','chori1','Carrito de choripán',1],[6050,'arbol','arbol2','Eucalipto de la Costanera',-1],[6450,'helicoptero','heli1','Helicóptero de la tele',1],[6880,'pasarela','muelle1','Pasarela del río',1],[7200,'colectivo','micro1','Micro de turismo',-1],
 [7640,'pantalla','vuelos1','Pantalla de vuelos',1],[7902,'andamio','obra1','Obra de la terminal',-1],[8876,'contenedores','valijas1','Contenedores de valijas',-1],[9075,'cisterna','combus1','Camión de combustible',1],[9250,'tanque','tanque3','Tanque de incendios',-1],[9620,'fachada','hangar1','Frente del hangar',1],
 [10270,'colectivo_cruza','colectivo2','Colectivo 37',1],[10820,'pantalla','apuestas1','Pantalla de apuestas',1],[11338,'tanque','tanque4','Tanque del Hipódromo',-1],[11680,'andamio','prensa1','Torre de prensa',1],[12240,'pantalla','lago1','Pantalla del lago',-1],
 [12440,'palmera','palmera2','Palmera del lago',1],[12850,'kiosco','botes1','Puesto de botes',1],[13610,'palmera','palmera1','Palmera del Planetario',1],[13940,'tanque','tanque5','Tanque de riego',-1],
 [14240,'pantalla','cartel1','Pantalla de Figueroa Alcorta',1],[14850,'arbol','arbol6','Cerezo gigante',1],[14950,'cisterna','caudales1','Camión de caudales',1],[15400,'grua_carga','grua4','Grúa de obra',-1],[15582,'palmera','palmera3','Palmera de Las Heras',1],[16200,'colectivo','bondi1','Colectivo 60',-1],[16560,'fachada','fachada1','Balcones de Las Heras',1],[16940,'andamio','obra2','Obra de la Biblioteca',-1],[17420,'arbol','arbol8','Jacarandá de la Flor',1],
 [640,'pantalla','illia_pantalla','Cartel de la autopista',1,'illia'],[1180,'andamio','illia_obra','Obra de la autopista',-1,'illia'],[1880,'grua_carga','illia_grua','Grúa de la Central',1,'illia'],
 [860,'cisterna','avion_combus','Camión de bomberos',1,'avion'],[1400,'pantalla','avion_pantalla','Pantalla de Lugones',-1,'avion'],[1960,'colectivo','avion_micro','Micro de Dorrego',1,'avion'],
 [1060,'kiosco','lagos_choc','Carrito de garrapiñadas',1,'lagos'],[1440,'andamio','lagos_obra','Escenario del Rosedal',-1,'lagos'],
 [1200,'pantalla','plan_pantalla','Pantalla de Figueroa',1,'planetario'],[1480,'andamio','plan_obra','Obra de Palermo Chico',-1,'planetario']];
/** cuántos metros más allá del cordón va cada tipo, y si mira a la pista (si no, va a lo largo) */
export const PUESTO={colectivo_cruza:[0,0],arbol:[2.7,0],vagon:[3,0],tanque:[2.5,1],camion_troncos:[9,0],losa:[3,0],andamio:[2.5,0],cisterna:[8.6,0],colectivo:[7,0],contenedores:[11,0],grua_carga:[12,1],silo:[6,1],kiosco:[1.7,0],helicoptero:[-1,0],pasarela:[1,0],pantalla:[2.6,0],fachada:[12,1],palmera:[2,0],marquesina:[2,0]};
export const LUGARES=[['Floralis Genérica y Derecho',740,1470],['Playa vieja de Retiro',1735,1990],['Galpón abandonado',2130,2130],['Villa 31',2290,1850],['Playa de contenedores',2335,960],['Central Térmica Nuevo Puerto',1700,620],['Costa Salguero',430,220],['Club de Pescadores',-130,-430],['Hall y embarque de Aeroparque',-1000,-1192],['Plataforma y torre de control',-1050,-1100],['Pista de aterrizaje',-930,-760],['Hangares',-1090,-590],['Hipódromo de Palermo',-2100,-410],['Tribunas del Hipódromo',-2060,60],['Lagos de Palermo y Rosedal',-1500,145],['Planetario',-958,215],['Jardín Japonés',-650,790],['Parque Las Heras',-600,1762],['Biblioteca Nacional',370,1820]];
export const ID='costanera_lagos';
/** caminos que ya están construidos; los demás esperan a su parte */
export const LISTAS=['illia','avion','lagos','planetario','pasillo','contenedores','potrero'];
export const SUPERES=[{id:'autopista',tipo:'autopista_cae',nivel:2,nombre:'AUTOPISTA ILLIA',x:2041,z:1890,rumbo:0.6,objetivo:[2068,1930],vista:[25,150],abreRuta:'illia',corta:[[2060,1918],[1796,690]]},
 {id:'avion',tipo:'avion_cae',nivel:2,nombre:'AVIÓN DE AEROPARQUE',x:-1560,z:-1262,rumbo:-1.02,objetivo:[-1368,-1335],abreRuta:'avion',corta:[[-1345,-1350],[-1700,-228]]},
 {id:'lagos',tipo:'lagos_rompe',nivel:2,nombre:'TREN DE LOS LAGOS',x:-1712,z:262,rumbo:0.7,objetivo:[-1745,290],vista:[260,560],abreRuta:'lagos',corta:[[-1790,365],[-985,414]]},
 {id:'planetario',tipo:'planetario_abre',nivel:2,nombre:'PLANETARIO',x:-892,z:184,rumbo:0.4,objetivo:[-958,215],vista:[330,640],abreRuta:'planetario',corta:[[-944,300],[-230,1721]]}];

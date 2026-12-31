// Recorrido de «De la 31 a los lagos». Sigue las calles reales; lo que va fuera de la calle está dicho tramo por tramo. Cada esquina: [x, z, ancho, radio, altura]
import { redondear } from './redondear.mjs';
const E=[
 // Figueroa Alcorta y Libertador
 [800,1657,26,300],[1048,1794,26,300],[1180,1870,25,300],[1300,1950,24,300],[1430,2032,22,300],[1545,2104,20,60],
 // rompe el alambrado: playa de vías de Retiro, por la tierra
 [1604,2122,20,60],[1690,2085,19,150],[1800,2042,18,120],[1920,2045,18,120],[2000,2060,18,90],
 // por adentro del taller de coches
 [2040,2084,17,150],[2234,2176,17,24],[2284,2160,18,30],
 // Barrio 31: Rodolfo Walsh, Flor de Otoño, Alpaca, Perette
 [2270,2110,17,60],[2246,2048,17,34],[2183,2007,17,200],[2050,1914,17,34],[2036,1878,17,70],[2045,1812,17,30],[2114,1840,17,36],[2165,1800,17,90],[2263,1695,18,200],[2332,1591,18,200],[2448,1420,20,60],
 // Avenida Castillo
 [2440,1385,21,34],[2300,1348,22,160],[2052,1354,22,160],[1960,1330,22,150],[1800,1215,22,160],[1680,1160,22,200],[1528,1108,21,50],[1529,954,21,42],
 // Costanera Rafael Obligado
 [1328,808,23,300],[935,539,23,300],[860,490,23,200],[790,474,22,60],[699,466,19,34],[694,370,17,60],[686,306,17,50],[652,261,17,70],[556,195,17,60],[492,160,17,50],[452,98,16,80],[431,-60,16,60],[402,-133,16,90],[355,-169,16,60],[280,-213,17,60],[180,-244,18,60],[58,-268,20,50],
 [0,-335,22,200],[-90,-408,22,200],[-200,-470,22,200],[-300,-580,22,300],[-400,-695,22,300],[-480,-790,22,300],[-569,-914,22,300],[-677,-1038,22,300],
 // por la vereda, y adentro por Arribos
 [-790,-1160,20,55],[-862,-1192,18,38],[-934,-1152,18,40],[-1010,-1196,18,200],[-1100,-1252,18,38],
 // plataforma y pista 13-31
 [-1134,-1200,21,60],[-1128,-1130,28,70],[-1052,-1070,32,60],[-1030,-990,33,80],[-1042,-823,34,75],[-700,-592,38,300],[-506,-461,30,48],
 // aviación privada, portón, pasto y cordón
 [-600,-310,20,46],[-560,-246,20,50],[-470,-216,18,90],[-402,-206,18,40],[-366,-144,18,30],
 // Avenida Sarmiento
 [-448,-147,20,60],[-508,-126,21,60],[-560,-55,22,200],[-694,100,20,36],
 // Casares, Valentín Alsina, Belisario Roldán
 [-760,65,19,120],[-860,30,19,120],[-938,18,19,30],[-940,-66,19,40],[-976,-110,19,40],[-1060,-115,19,44],[-1095,-170,19,80],[-1130,-270,19,70],[-1190,-325,19,60],[-1290,-330,19,80],[-1390,-280,19,50],[-1450,-168,19,32],
 // Figueroa Alcorta y Dorrego
 [-1560,-240,21,200],[-1628,-294,21,36],[-1682,-178,20,300],
 // Hipódromo: el óvalo, la recta de las tribunas, por adentro de la Tribuna Oficial y la entrada principal; Libertador
 [-1743,-79,19,38],[-1797,-62,20,44],[-1840,8,26,120],[-1866,92,26,75],[-1960,139,26,75],[-2060,84,26,300],[-2158,20,24,42],[-2196,87,16,200],[-2236,152,17,60],[-2258,190,20,32],[-2130,266,20,300],[-1955,372,20,300],[-1786,404,20,34],[-1770,316,18,80],
 // lagos de Palermo
 [-1690,212,18,120],[-1560,150,18,120],[-1480,145,18,120],[-1380,180,18,300],[-1240,235,18,200],[-1130,275,18,70],[-1090,340,18,80],[-1082,435,18,34],[-1000,447,20,50],
 // Planetario: la vuelta entera, y Sarmiento y Casares
 [-974,372,18,60],[-990,290,17,60],[-972,190,17,60],[-915,124,17,50],[-846,128,16,40],[-843,186,16,40],[-862,224,16,50],[-909,250,16,32],[-914,308,16,32],[-874,350,18,32],[-716,155,20,38],[-655,168,18,38],[-640,240,18,90],[-600,290,18,60],[-480,335,18,90],[-395,400,18,60],[-372,480,18,80],[-440,600,18,200],[-504,705,18,200],[-538,763,17,30],
 // Jardín Japonés: entrada de Casares y Berro por el Shureimon; Pasaje del Sakura, casa de té, campanario y damero, con el lago siempre a la izquierda; salida a Libertador
 [-617,757,10.4,25],[-641,717,8.4,60],[-678,694,8.4,40],[-709,683.5,8.4,18],[-717,714,8.4,50],[-704,744,8.4,70],[-701,778,8.4,90],[-711,826,8.4,70],[-722,853,9.4,40],[-754,877,13,60],[-770,900,15,50],[-789,952,17,40],[-764,1001,18,34],
 // Avenida del Libertador
 [-610,1080,22,300],[-440,1190,22,300],[-240,1395,23,300],[-130,1485,23,200],[172,1604,22,30],
 // Pereyra Lucena, Las Heras y por debajo de la Biblioteca
 [72,1742,19,36,.7],[218,1938,19,34,1.2],[268,1930,16,34,1.4],[318,1868,15,200,3.6],[340,1845,15,200,5],[386,1797,15,200,5],[420,1762,16,100,2.4],[458,1722,18,70],[454,1660,20,60],[560,1530,24,40]];
const P=redondear(E,true);

// a = abierto siempre (atajo), los demás los abre una SÚPER
const A=[
 {id:'illia',nombre:'Por arriba de la Autopista Illia',propios:[[[2068,1930],[2041,1857]]],puntos:[[2180,2005,15],[2110,1957,15],[2069,1930,17,1.2],[2049,1893,18,5],[2041,1857,18,8],[2037,1818,18,8],[2028,1780,18,8],[2014,1748,18,8],[1991,1711,18,8],[1960,1675,18,8],[1920,1641,18,8],[1885,1615,18,8],[1801,1562,18,8],[1624,1450,18,8],[1483,1367,18,8],[1410,1322,18,8],[1326,1267,18,8],[1272,1222,17,8],[1233,1170,16,7.6],[1213,1120,16,5.2],[1212,1070,17,2.3],[1228,1020,18,.2],...redondear([[1250,960,19],[1302,846,20,45],[1262,763,22,60],[1190,713,23]])]},
 {id:'avion',nombre:'Por adentro del avión',propios:[[[-1128,-1080],[-1128,-1020]]],puntos:[[-1132.5,-1185,19],[-1129,-1150,19],[-1128,-1112,16],[-1128,-1093,14],[-1128,-1078,10.6],[-1128,-1050,10.4],[-1128,-1022,10.6],[-1128,-1002,14],[-1126,-985,17],...redondear([[-1121,-950,20],[-1096,-868,22,90],[-1184,-705,20,60],[-1080,-622,20,200],[-930,-524,20,200],[-690,-366,21,120],[-622,-292,25,70],[-572,-249,25,60],[-508,-229,20]])]},
 {id:'lagos',nombre:'Saltando los lagos',propios:[[[-1700,316],[-1462,302]],[[-1335,345],[-1176,428]]],puntos:[[-1900,364.3,20],[-1855,380,20],[-1810,379,19],[-1745,350,18],[-1700,318,17],[-1660,292,17,1.2],[-1628,273,17,3.6],[-1616,268,17,1.4],[-1575,258,17,1.1],[-1546,258,17,3.4],[-1533,261,17,1.2],[-1500,275,16,1],[-1478,289,16,2.6],[-1465,299,16,.6],[-1440,321,16],[-1400,350,16],[-1335,345,16],[-1308,340,16,3],[-1296,338,16,1.1],[-1262,335,17,1],[-1236,339,17,3.2],[-1224,344,17,1.1],[-1195,365,17,1],[-1175,430,17],[-1215,500,17],[-1265,570,18],[-1275,650,19],[-1262,730,20],[-1230,800,20],[-1175,812,20],[-1130,765,20],[-1105,690,20],[-1060,610,20],[-1032,535,20],[-1012,478,20],[-990,430,20],[-977,392,19]]},
 {id:'planetario',nombre:'Por adentro del Planetario',propios:[[[-925,290],[-735,166]]],puntos:[[-983,331,18],[-988,300,18],[-976,262,18],[-950,232,17,1.4],[-922,207,16,5.5],[-895,186,16,9],[-858,150,17,9],[-800,150,17,5],[-740,168,18,1],[-705,205,18],[-705,270,18],[-725,360,18],[-705,470,18],[-650,570,18],[-590,652,18],[-510,712,20],[-440,768,21],[-370,830,22],[-250,945,22],[-150,1045,22],[-122,1105,20],[-160,1185,20],...redondear([[-210,1275,20],[-262,1373,21,48],[-150,1469,23]])]},
 {id:'pasillo',a:1,nombre:'El pasillo de la 31',puntos:[[2150,1984.5,9],[2126,1962,8],[2112,1930,8],[2118,1890,8],[2138,1850,8],[2158,1812,8],[2182,1782,9]]},
 {id:'bosques',a:1,nombre:'El camino de tierra de los Bosques',puntos:[[-1040,-113.5,10],[-1085,-119,9],[-1153,-134,9],[-1279,-116,9],[-1330,-145,9],[-1410,-152,9],[-1470,-180,10],[-1520,-213,11]]},
 {id:'plaza',a:1,nombre:'Por la plaza de la Flor',puntos:[[457,1702,10],[458,1678,9],[475,1650,9],[512,1626,9],[600,1606,9],[690,1606,9],[760,1636,11]]},
];

export default {id:'costanera',zona:'costanera',nombre:'De la 31 a los lagos',cerrado:true,holgura:-110,apuro:.3,sinMeta:{holgura:230,apuro:0},principal:P,alternas:A.map(a=>({id:a.id,nombre:a.nombre,abierta:!!a.a,...(a.propios?{propios:a.propios}:{}),puntos:a.puntos})),detonadores:[],despejar:[],largada:[1040,1790]};

export const SUPER=[['AUTOPISTA ILLIA',2012,1885],['AVIÓN',-1128,-1050],['LAGOS DE PALERMO',-1735,280],['PLANETARIO',-892,184]];
// trampas comunes: [metro de la vuelta, tipo, id, nombre, lado (1 = derecha), camino que abre una SÚPER]. Las posiciones salen con herramientas/armar-circuito.mjs
export const TRAMPAS=[
 [440,'colectivo_cruza','colectivo1','Colectivo 130',1],
 [620,'arbol','arbol1','Tipa de Recoleta',-1],
 [720,'pantalla','retiro1','Cartel de Retiro',1],
 [1040,'tanque','tanque1','Tanque del ferrocarril',-1],
 [1200,'pantalla','troncos1','Cartel del ferrocarril',1],
 [1440,'losa','losa1','Techo del taller',-1],
 [1546,'vagon','vagon1','Coche en reparación',1],
 [1850,'tanque','tanque2','Tanque de agua de la 31',1],
 [1950,'andamio','andamio1','Losa a medio hacer',-1],
 [2270,'cisterna','garrafas1','Camión de garrafas',-1],
 [2386,'kiosco','feria1','Puesto de la feria',1],
 [2496,'andamio','andamio2','Obra de la 31',-1],
 [2606,'tanque','tanque6','Tanque de Perette',1],
 [2816,'pantalla','castillo1','Cartel de Castillo',-1],
 [2946,'camion_troncos','troncos2','Camión de troncos',-1],
 [3060,'grua_carga','grua1','Grúa del puerto',1],
 [3310,'cisterna','cisterna1','Camión cisterna',-1],
 [3480,'contenedores','cont1','Carga del puerto',1],
 [3610,'colectivo','micro2','Micro de Retiro',-1],
 [3950,'silo','silo1','Silo de la Central',1],
 [4120,'grua_carga','grua2','Grúa del dique',1],
 [4310,'tanque','tanque7','Tanque de la Central',-1],
 [4500,'cisterna','cisterna2','Camión arenero',1],
 [4680,'pantalla','costa1','Pantalla de la Costanera',-1],
 [4890,'kiosco','costa3','Puesto de la exposición',-1],
 [5076,'losa','expo1','Techo del pabellón',-1],
 [5170,'andamio','expo2','Escenario del parque',1],
 [5360,'arbol','arbol2','Eucalipto de Parque Salguero',-1],
 [5606,'kiosco','chori1','Carrito de choripán',1],
 [5720,'pasarela','muelle1','Pasarela del río',1],
 [5812,'colectivo','micro1','Micro de turismo',-1],
 [6000,'cisterna','combus2','Camión de combustible',-1],
 [6098,'helicoptero','heli1','Helicóptero de la tele',1],
 [6288,'pantalla','costa2','Cartel de Aeroparque',-1],
 [6468,'kiosco','chori2','Puesto de bondiola',1],
 [6658,'colectivo_cruza','colectivo3','Colectivo 33',-1],
 [6848,'arbol','arbol3','Tipa de la rambla',1],
 [7028,'palmera','palmera4','Palmera de Aeroparque',-1],
 [7384,'pantalla','vuelos1','Pantalla de vuelos',-1],
 [7750,'andamio','plat2','Andamio de la terminal',-1],
 [7855,'tanque','plat1','Grupo electrógeno',1],
 [8058,'cisterna','combus1','Camión cisterna de pista',1],
 [8194,'pantalla','pista1','Cartel luminoso de pista',-1],
 [8308,'colectivo','micro3','Micro de pasajeros',1],
 [8418,'tanque','tanque3','Tanque de incendios',-1],
 [8674,'helicoptero','hangar1','Helicóptero privado',1],
 [8885,'palmera','arbol9','Palmera de Sarmiento',1],
 [9234,'cisterna','colectivo2','Camión de garrafas',1],
 [9360,'marquesina','arbol4','Parada del 130',-1],
 [9568,'kiosco','cartel1','Puesto de helados de Sarmiento',1],
 [10020,'palmera','micro4','Palmera de Dorrego',-1],
 [10307,'andamio','obra5','Gradas en obra',1],
 [10577,'tanque','cartel4','Tanque de gas de Figueroa Alcorta',1],
 [10788,'kiosco','pancho1','Carrito de panchos',-1],
 [11010,'tanque','tanque4','Tanque del Hipódromo',1],
 [11320,'andamio','prensa1','Torre de prensa',1],
 [11530,'pantalla','tote1','Totalizador',1],
 [11740,'palmera','palmera5','Palmera de Libertador',1],
 [11870,'pantalla','bondi3','Pantalla del Hipódromo',-1],
 [12283,'kiosco','botes1','Puesto de botes',1],
 [12429,'palmera','palmera2','Palmera del lago',-1],
 [12653,'pantalla','lago1','Pantalla del lago',-1],
 [12763,'kiosco','garrapi1','Carrito de garrapiñadas',1],
 [12869,'tanque','tanque8','Tanque del Rosedal',-1],
 [13380,'kiosco','plan1','Carrito de pochoclo',-1],
 [13895,'pantalla','plan3','Pantalla del Planetario',1],
 [13987,'tanque','tanque5','Tanque de riego',1],
 [14331,'pantalla','cartel2','Pantalla de Casares',1],
 [14661,'tanque','reparto1','Tanque de Casares',-1],
 [14790,'andamio','obra4','Obra de Casares',1],
 [15500,'kiosco','arbol6','Puesto de sushi',1],
 [15683,'cisterna','caudales1','Camión de caudales',1],
 [15883,'grua_carga','grua4','Grúa de obra',-1],
 [16010,'colectivo_cruza','colectivo4','Colectivo 67',1],
 [16273,'fachada','fachada1','Balcones de Libertador',1],
 [16453,'pantalla','cartel3','Pantalla de Libertador',-1],
 [16623,'andamio','obra3','Obra de Pereyra Lucena',-1],
 [16793,'cisterna','bondi1','Camión de garrafas de Las Heras',1],
 [17227,'palmera','obra2','Palmera de Plaza Eva Perón',1],
 [17414,'kiosco','flores1','Puesto de flores',1],
 [17589,'arbol','arbol8','Jacarandá de la Flor',1],
 [440,'pantalla','illia_pantalla','Cartel de la autopista',1,'illia'],
 [800,'andamio','illia_obra','Obra de la autopista',-1,'illia'],
 [1540,'grua_carga','illia_grua','Grúa de la Central',1,'illia'],
 [660,'fachada','avion_hangar','Portón del hangar',1,'avion'],
 [830,'cisterna','avion_combus','Camión de bomberos',-1,'avion'],
 [1000,'tanque','avion_tanque','Tanque de combustible',1,'avion'],
 [945,'kiosco','lagos_choc','Carrito de pochoclo',1,'lagos'],
 [1150,'andamio','lagos_obra','Escenario del Rosedal',-1,'lagos'],
 [1590,'pantalla','lagos_pantalla','Pantalla de Sarmiento',1,'lagos'],
 [800,'kiosco','plan_micro','Carrito de helados',-1,'planetario'],
 [1070,'pantalla','plan_pantalla','Pantalla de Figueroa',1,'planetario'],
 [1250,'palmera','plan_arbol','Palmera del MALBA',-1,'planetario'],
 [1450,'andamio','plan_obra','Obra de Palermo Chico',1,'planetario']];
/** cuántos metros más allá del cordón va cada tipo, y si mira a la pista (si no, va a lo largo) */
export const PUESTO={colectivo_cruza:[0,0],arbol:[2.7,0],vagon:[3,0],tanque:[2.5,1],camion_troncos:[9,0],losa:[3,0],andamio:[2.5,0],cisterna:[8.6,0],colectivo:[7,0],contenedores:[11,0],grua_carga:[12,1],silo:[6,1],kiosco:[1.7,0],helicoptero:[-1,0],pasarela:[1,0],pantalla:[2.6,0],fachada:[12,1],palmera:[2,0],marquesina:[2,0]};
export const LUGARES=[['Figueroa Alcorta',1100,1822],['Playa de vías de Retiro',1735,2068],['Taller de coches del San Martín',2130,2126],['Barrio 31',2200,1770],['Avenida Castillo',2150,1354],['Central Térmica Nuevo Puerto',1130,672],['Costa Salguero y el puente Ugarteche',560,200],['Club de Pescadores',-130,-430],['Aeroparque: hall de Arribos',-1000,-1190],['Aeroparque: plataforma',-1060,-1080],['Aeroparque: pista de aterrizaje',-800,-682],['Aviación privada',-590,-300],['Avenida Sarmiento',-600,-10],['Hipódromo de Palermo',-1985,128],['Lagos de Palermo y Rosedal',-1500,145],['Planetario',-930,130],['Avenida Casares',-440,365],['Jardín Japonés',-660,840],['Avenida del Libertador',-350,1282],['Biblioteca Nacional',370,1815]];
export const ID='costanera_lagos';
/** caminos que ya están construidos; los demás esperan a su parte */
export const LISTAS=['illia','avion','lagos','planetario','pasillo','bosques','plaza'];
export const SUPERES=[{id:'autopista',tipo:'autopista_cae',nivel:2,nombre:'AUTOPISTA ILLIA',x:2041,z:1890,rumbo:0.6,objetivo:[2068,1930],vista:[25,150],propia:[25,340],abreRuta:'illia',corta:[[2060,1921],[1198,719]]},
 {id:'avion',tipo:'avion_cae',nivel:2,nombre:'AVIÓN DE AEROPARQUE',x:-1128,z:-1050,rumbo:0,objetivo:[-1135,-1185],abreRuta:'avion',corta:[[-1127,-1128],[-516,-232]]},
 {id:'lagos',tipo:'lagos_rompe',nivel:2,nombre:'TREN DE LOS LAGOS',x:-1712,z:262,rumbo:0.7,objetivo:[-1745,290],vista:[240,385],propia:[190,480],abreRuta:'lagos',corta:[[-1800,398],[-979,397]]},
 {id:'planetario',tipo:'planetario_abre',nivel:2,nombre:'PLANETARIO',x:-892,z:184,rumbo:0.4,objetivo:[-975,215],vista:[350,570],propia:[300,640],abreRuta:'planetario',corta:[[-985,322],[-158,1462]]}];

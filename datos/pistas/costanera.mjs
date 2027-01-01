// Recorrido de «De la 31 a los lagos». Sigue las calles reales; lo que va fuera de la calle está dicho tramo por tramo. Cada esquina: [x, z, ancho, radio, altura]
import { redondear } from './redondear.mjs';
const E=[
 // Figueroa Alcorta y Libertador
 [800,1657,26,300],[1048,1794,26,300],[1180,1870,25,300],[1300,1950,24,300],[1430,2032,22,300],[1545,2104,20,300],
 // Libertador sigue derecho; los carteles doblan a la izquierda: cordón, cantero, vereda, y ahí se rompe el alambrado de la playa de vías
 [1628,2158,19,38],[1700,2092,18,60],[1800,2042,18,120],[1920,2045,18,120],[2000,2060,18,90],
 // por adentro del taller de coches
 [2040,2084,17,150],[2234,2176,17,24],[2284,2160,18,30],
 // Barrio 31: Rodolfo Walsh, Flor de Otoño, Alpaca, Perette
 [2270,2110,17,60],[2246,2048,17,34],[2183,2007,17,200],[2050,1914,17,34],[2036,1878,17,70],[2045,1812,17,30],[2114,1840,17,36],[2165,1800,17,90],[2263,1695,18,200],[2332,1591,18,200],[2448,1420,20,60],
 // Avenida Castillo
 [2440,1385,21,34],[2300,1348,22,160],[2052,1354,22,160],[1960,1330,22,150],[1800,1215,22,160],[1680,1160,22,200],[1528,1108,21,50],[1529,954,21,42],
 // Costanera Rafael Obligado
 [1328,808,23,300],[935,539,23,300],[860,490,23,200],[790,474,22,60],[704,468,19,31],
 // Costa Salguero: la calle interna del predio, entre los pabellones 1 a 4 y el estacionamiento 3; a la izquierda, adentro del pabellón grande (el 5 y el 6 hechos uno), y salida al parque
 [699,352,17,46],[649,311,18,200],[521,221,18,33],[481,279,20,42],[397,232,20,36],[350,140,17,60],[340,60,16,60],[392,-20,16,60],[410,-90,16,50],[402,-133,16,90],[355,-169,16,60],[280,-213,17,60],[180,-244,18,60],[58,-268,20,50],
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

// marco de los hangares de Aeroparque: e = a lo largo de la fila hacia el este, w = hacia la pista, desde el medio del hangar grande
const H=(e,w,a,y)=>[+(-1106+.832*e+.556*w).toFixed(1),+(-545+.556*e-.832*w).toFixed(1),...(a===undefined?[]:[a]),...(y?[y]:[])];
// Autopista Illia. Se sube por las losas caídas de la calzada norte, pasada la esquina del barrio; el piso sigue partido y torcido un trecho, después faltan pedazos, y se baja a Talampaya por la losa quebrada.
// Las losas de la subida y del tramo movido miden 12 m: [altura, inclinación] en cada junta
const ILLIA=(()=>{
  const eje=[[2038.3,1858],[2040.2,1838],[2034,1798.5],[2014.7,1748],[1991,1711],[1960,1674.5],[1920.6,1641],[1885,1615],[1801.6,1561.7],[1624.6,1450],[1560,1411.5]],ac=[0];for(let i=1;i<eje.length;i++)ac.push(ac[i-1]+Math.hypot(eje[i][0]-eje[i-1][0],eje[i][1]-eje[i-1][1]));
  const en=s=>{let i=0;while(i<eje.length-2&&ac[i+1]<s)i++;const k=(s-ac[i])/(ac[i+1]-ac[i]);return[+(eje[i][0]+(eje[i+1][0]-eje[i][0])*k).toFixed(1),+(eje[i][1]+(eje[i+1][1]-eje[i][1])*k).toFixed(1)];};
  const J=[[.05,0],[.55,.03],[.35,-.035],[.95,.03],[1.5,-.03],[2.9,.02],[4.4,-.02],[5.9,.025],[7.3,-.02],[8.1,.03],[7.85,-.045],[8.2,.045],[7.8,-.04],[8.15,-.01],[7.85,.045],[8.15,-.04],[7.9,.035],[8.1,-.03],[7.9,.03],[8,0]];
  const P=J.map(([y,k],i)=>[...en(i*12),i<4?17:18,y,...(k?[k]:[])]),ini=J.length*12;for(let s=ini+14;s<ac.at(-1)-8;s+=34)P.push([...en(s),18,8]);
  // agujeros: [metros desde que se empareja el piso, largo, desde, hasta]. Siempre queda media calzada sana, y uno cada 90 m
  const pozos=[[34,24,-10,-1.5],[116,18,-2.8,2.8],[208,24,1.5,10],[302,22,-10,-1.5]].map(([s,l,izq,der])=>({de:en(ini+s),a:en(ini+s+l),izq,der}));
  return{pozos,puntos:[[2180,2005,15],[2110,1957,15.5],[2069.9,1927.9,17],[2058.5,1919.9,17],[2051.2,1913.1,17],[2046.3,1904.4,17],[2042.6,1894.9,17],[2039.2,1883.6,17],[2037.8,1871.8,17],...P,[1560,1411.5,18,8],[1534,1395,17.5,7.7],[1513,1377,17,6.4],[1498,1354,17,4.6],[1488,1327,17,2.6],[1482,1298,17,.9],[1479,1270,17,.05],[1479.5,1240,16.5],[1484,1205,16.5],[1492,1168,17],[1502,1135,18],[1514,1104,20],[1523,1076,21],[1527.5,1050,21],[1528.7,1015,21],[1528.9,985,21]]};
})();
// a = abierto siempre (atajo), los demás los abre una SÚPER
const A=[
 {id:'illia',nombre:'Por arriba de la Autopista Illia',propios:[[[2038.3,1864],[1545,1404]]],pozos:ILLIA.pozos,puntos:ILLIA.puntos},
 {id:'avion',nombre:'Por los hangares',propios:[[[-1031,-905],[-640,-290]]],puntos:[[-1031,-905,20],[-1034,-868,19],[-1040,-820,17],[-1072,-758,15],[-1106,-702,14],[-1120,-660,14],[-1117,-624,13],H(-20,30,14),H(3,20,14),H(25,14.9,13.5),H(46,14.2,12.5),H(62,16.2,13.5),H(78,18.5,13),H(103,20.8,12,3.5),H(107,20.9,12.5,3.5),H(110,20.9,15,1.2),H(113,21.1,18),H(140,21.6,19.5),H(164,20.5,18.5),H(185,16.8,18),H(206,12,12.5),H(241,8.5,12),H(276,9.5,12),H(300,14.5,12),H(318,24,13),H(334,34,14),[-772,-369,15],[-700,-330,17],[-640,-290,18],[-585,-262,19],[-545,-243,19],[-508,-229,20]]},
 {id:'avion_lado',nombre:'Por el costado del avión',sobre:'avion',propios:[[H(56,14.6).slice(0,2),H(164,20).slice(0,2)]],puntos:[H(56,14.6,10),H(68,25,9.5),H(82,36.5,9),H(100,43,9),H(118,43,9),H(132,36,9.5),H(146,30,10.5),H(164,24,13)]},
 {id:'lagos',nombre:'Por los vagones del lago',propios:[[[-1700,252],[-1280,542]]],puntos:[[-1750,290,18],[-1737,275.5,18],[-1717.8,258.7,16.5],[-1702.8,248.6,14],[-1694.3,243.4,11,0],[-1685.7,238.4,7.8,0.36],[-1663.6,226.6,7.4,0.32],[-1642.6,212.9,8,0.32],[-1620.4,201.4,7.8,0.05],[-1599.2,188.1,7.3,0.25],[-1588.3,182,7.5,0.85],[-1577.4,175.9,7.6,2],[-1575.3,174.6,9.5,0.1],[-1572.7,173.1,10.5,0.1],[-1566.2,169.4,13,0.1],[-1557.5,164.4,14,0.1],[-1549.7,159.9,15.2,0.1],[-1535.2,153.9,16,0.1],[-1519.6,151.8,16,0.1],[-1504,153.9,16,0.1],[-1489.5,160,16,0.1],[-1477.1,169.6,14.3,0.1],[-1467.6,182.1,11.2,0.1],[-1465.9,185.5,9.2,0.1],[-1461.5,192.8,9,1.3],[-1455,204.2,9,1.3],[-1450,213,9.5,.1],[-1444,224,11,0],[-1424,260,12],[-1392,300,13],[-1362,352,14],[-1335,420,15],[-1305,490,16],[-1276,550,18],[-1275,650,19],[-1262,730,20],[-1230,800,20],[-1175,812,20],[-1130,765,20],[-1105,690,20],[-1060,610,20],[-1032,535,20],[-1012,478,20],[-990,430,20],[-977,392,19]]},
 {id:'planetario',nombre:'Por el lago vacío del Planetario',propios:[[[-846,160],[-729,358]]],puntos:[[-846,160,15.5],[-846,168,16],[-842.8,192.6,16.5,0],[-833.3,215.5,16,-.25],[-826.5,225.5,15.5,-.8],[-818.2,235.2,15,-1.15],[-811,242.3,14.5,-.6],[-805,248,14,.14],[-798,255,14,.16],[-793,260,14,.16],[-776,277,15,.14],[-765,288,15.5,.04],[-754,299,16],[-737,325,17],[-728,360,18],[-724,400,18],[-705,470,18],[-650,570,18],[-590,652,18],/* Figueroa Alcorta, Cavia, Castex al costado de la Plaza Alemania, y Casares hasta la entrada del Jardín Japonés */...redondear([[-512,712,19],[-450,764,20],[-346,852,20,36],[-429,972,19,36],[-597,846,18,30],[-573,769,15,27],[-606,757.8,10.4]])]},
 {id:'pasillo',a:1,nombre:'El pasillo de la 31',puntos:[[2150,1984.5,9],[2126,1962,8],[2112,1930,8],[2118,1890,8],[2138,1850,8],[2158,1812,8],[2182,1782,9]]},
 {id:'bosques',a:1,nombre:'El camino de tierra de los Bosques',puntos:[[-1040,-113.5,10],[-1085,-119,9],[-1153,-134,9],[-1279,-116,9],[-1330,-145,9],[-1410,-152,9],[-1470,-180,10],[-1520,-213,11]]},
 {id:'plaza',a:1,nombre:'Por la plaza de la Flor',puntos:[[457,1702,10],[458,1678,9],[475,1650,9],[512,1626,9],[600,1606,9],[690,1606,9],[760,1636,11]]},
];

export default {id:'costanera',zona:'costanera',nombre:'De la 31 a los lagos',cerrado:true,holgura:90,sinMeta:{holgura:280,apuro:0},principal:P,alternas:A.map(a=>({id:a.id,nombre:a.nombre,abierta:!!a.a,...(a.sobre?{sobre:a.sobre}:{}),...(a.propios?{propios:a.propios}:{}),...(a.pozos?{pozos:a.pozos}:{}),puntos:a.puntos})),detonadores:[],despejar:[],largada:[1040,1790]};

export const SUPER=[['AUTOPISTA ILLIA',2012,1885],['AVIÓN',-935,-750],['TREN DE LOS LAGOS',-1605,160],['PLANETARIO',-892,184]];
// trampas comunes: [metro de la vuelta, tipo, id, nombre, lado (1 = derecha), camino que abre una SÚPER]. Las posiciones salen con herramientas/armar-circuito.mjs
export const TRAMPAS=[
 [440,'colectivo_cruza','colectivo1','Colectivo 130',1],
 [620,'arbol','arbol1','Tipa de Recoleta',-1],
 [720,'pantalla','retiro1','Cartel de Retiro',1],
 [1110,'tanque','tanque1','Tanque del ferrocarril',-1],
 [1228,'pantalla','troncos1','Cartel del ferrocarril',1],
 [1468,'losa','losa1','Techo del taller',-1],
 [1574,'vagon','vagon1','Coche en reparación',1],
 [1878,'tanque','tanque2','Tanque de agua de la 31',1],
 [1978,'andamio','andamio1','Losa a medio hacer',-1],
 [2298,'cisterna','garrafas1','Camión de garrafas',-1],
 [2414,'kiosco','feria1','Puesto de la feria',1],
 [2524,'andamio','andamio2','Obra de la 31',-1],
 [2634,'tanque','tanque6','Tanque de Perette',1],
 [2844,'pantalla','castillo1','Cartel de Castillo',-1],
 [2974,'camion_troncos','troncos2','Camión de troncos',-1],
 [3088,'grua_carga','grua1','Grúa del puerto',1],
 [3338,'cisterna','cisterna1','Camión cisterna',-1],
 [3508,'contenedores','cont1','Carga del puerto',1],
 [3638,'colectivo','micro2','Micro de Retiro',-1],
 [3978,'silo','silo1','Silo de la Central',1],
 [4148,'grua_carga','grua2','Grúa del dique',1],
 [4338,'tanque','tanque7','Tanque de la Central',-1],
 [4528,'cisterna','cisterna2','Camión arenero',1],
 [4685,'pantalla','costa1','Pantalla de la Costanera',-1],
 [4780,'kiosco','costa3','Boletería de la convención',1],
 [4910,'andamio','expo3','Andamio de la feria',-1],
 [5020,'pantalla','expo1','Pantalla gigante de la feria',1],
 [5370,'palmera','arbol2','Palmera de Parque Salguero',-1],
 [5550,'tanque','expo2','Tanque de agua del parque',-1],
 [5774,'kiosco','chori1','Carrito de choripán',1],
 [5888,'pasarela','muelle1','Pasarela del río',1],
 [5980,'colectivo','micro1','Micro de turismo',-1],
 [6168,'cisterna','combus2','Camión de combustible',-1],
 [6266,'helicoptero','heli1','Helicóptero de la tele',1],
 [6456,'pantalla','costa2','Cartel de Aeroparque',-1],
 [6636,'kiosco','chori2','Puesto de bondiola',1],
 [6826,'colectivo_cruza','colectivo3','Colectivo 33',-1],
 [7016,'arbol','arbol3','Tipa de la rambla',1],
 [7196,'palmera','palmera4','Palmera de Aeroparque',-1],
 [7552,'pantalla','vuelos1','Pantalla de vuelos',-1],
 [7918,'andamio','plat2','Andamio de la terminal',-1],
 [8024,'tanque','plat1','Grupo electrógeno',1],
 [8226,'cisterna','combus1','Camión cisterna de pista',1],
 [8362,'pantalla','pista1','Cartel luminoso de pista',-1],
 [8476,'colectivo','micro3','Micro de pasajeros',1],
 [8586,'tanque','tanque3','Tanque de incendios',-1],
 [8842,'helicoptero','hangar1','Helicóptero privado',1],
 [9054,'palmera','arbol9','Palmera de Sarmiento',1],
 [9402,'cisterna','colectivo2','Camión de garrafas',1],
 [9528,'marquesina','arbol4','Parada del 130',-1],
 [9736,'kiosco','cartel1','Puesto de helados de Sarmiento',1],
 [10188,'palmera','micro4','Palmera de Dorrego',-1],
 [10476,'andamio','obra5','Gradas en obra',1],
 [10746,'tanque','cartel4','Tanque de gas de Figueroa Alcorta',1],
 [10956,'kiosco','pancho1','Carrito de panchos',-1],
 [11178,'tanque','tanque4','Tanque del Hipódromo',1],
 [11488,'andamio','prensa1','Torre de prensa',1],
 [11698,'pantalla','tote1','Totalizador',1],
 [11908,'palmera','palmera5','Palmera de Libertador',1],
 [12038,'pantalla','bondi3','Pantalla del Hipódromo',-1],
 [12240,'kiosco','botes1','Puesto de botes',1],
 [12598,'palmera','palmera2','Palmera del lago',-1],
 [12822,'pantalla','lago1','Pantalla del lago',-1],
 [12932,'kiosco','garrapi1','Carrito de garrapiñadas',1],
 [13038,'tanque','tanque8','Tanque del Rosedal',-1],
 [13548,'kiosco','plan1','Carrito de pochoclo',-1],
 [14064,'pantalla','plan3','Pantalla del Planetario',1],
 [14156,'tanque','tanque5','Tanque de riego',1],
 [14500,'pantalla','cartel2','Pantalla de Casares',1],
 [14830,'tanque','reparto1','Tanque de Casares',-1],
 [14958,'andamio','obra4','Obra de Casares',1],
 [15668,'kiosco','arbol6','Puesto de sushi',1],
 [15852,'cisterna','caudales1','Camión de caudales',1],
 [16052,'grua_carga','grua4','Grúa de obra',-1],
 [16178,'colectivo_cruza','colectivo4','Colectivo 67',1],
 [16442,'fachada','fachada1','Balcones de Libertador',1],
 [16622,'pantalla','cartel3','Pantalla de Libertador',-1],
 [16792,'andamio','obra3','Obra de Pereyra Lucena',-1],
 [16962,'cisterna','bondi1','Camión de garrafas de Las Heras',1],
 [17396,'palmera','obra2','Palmera de Plaza Eva Perón',1],
 [17582,'kiosco','flores1','Puesto de flores',1],
 [17758,'arbol','arbol8','Jacarandá de la Flor',1],
 [810,'andamio','avion_hangar','Andamio del taller',1,'avion'],
 [920,'cisterna','avion_combus','Autobomba de Aeroparque',-1,'avion'],
 [1000,'tanque','avion_tanque','Tanque de combustible',1,'avion'],
 [1110,'andamio','illia_obra','Obra de la bajada',-1,'illia'],
 [1210,'pantalla','illia_pantalla','Cartel de Castillo',1,'illia'],
 [1310,'grua_carga','illia_grua','Grúa de la Central',-1,'illia'],
 [620,'kiosco','plan_micro','Carrito de helados',1,'planetario'],
 [700,'andamio','plan_obra','Obra de Figueroa',-1,'planetario'],
 [780,'palmera','plan_arbol','Palmera del MALBA',1,'planetario'],
 [1110,'pantalla','plan_pantalla','Pantalla de Plaza Alemania',-1,'planetario'],
 [846,'kiosco','lagos_choc','Kiosco de Iraola',1,'lagos'],
 [1220,'andamio','lagos_obra','Escenario del Rosedal',-1,'lagos'],
 [1590,'pantalla','lagos_pantalla','Pantalla de Sarmiento',1,'lagos']];
/** cuántos metros más allá del cordón va cada tipo, y si mira a la pista (si no, va a lo largo) */
export const PUESTO={colectivo_cruza:[0,0],arbol:[2.7,0],vagon:[3,0],tanque:[2.5,1],camion_troncos:[9,0],losa:[3,0],andamio:[2.5,0],cisterna:[8.6,0],colectivo:[7,0],contenedores:[11,0],grua_carga:[12,1],silo:[6,1],kiosco:[1.7,0],helicoptero:[-1,0],pasarela:[1,0],pantalla:[2.6,0],fachada:[12,1],palmera:[2,0],marquesina:[2,0]};
export const LUGARES=[['Figueroa Alcorta',1100,1822],['Playa de vías de Retiro',1735,2068],['Taller de coches del San Martín',2130,2126],['Barrio 31',2200,1770],['Avenida Castillo',2150,1354],['Central Térmica Nuevo Puerto',1130,672],['Costa Salguero y el puente Ugarteche',560,200],['Club de Pescadores',-130,-430],['Aeroparque: hall de Arribos',-1000,-1190],['Aeroparque: plataforma',-1060,-1080],['Aeroparque: pista de aterrizaje',-800,-682],['Aviación privada',-590,-300],['Avenida Sarmiento',-600,-10],['Hipódromo de Palermo',-1985,128],['Lagos de Palermo y Rosedal',-1500,145],['Planetario',-930,130],['Avenida Casares',-440,365],['Jardín Japonés',-660,840],['Avenida del Libertador',-350,1282],['Biblioteca Nacional',370,1815]];
export const ID='costanera_lagos';
/** caminos que ya están construidos; los demás esperan a su parte */
export const LISTAS=['illia','avion','avion_lado','lagos','planetario','pasillo','bosques','plaza'];
export const SUPERES=[{id:'autopista',tipo:'autopista_cae',nivel:2,nombre:'AUTOPISTA ILLIA',x:2041,z:1890,rumbo:0.6,objetivo:[2068,1930],vista:[-45,90],propia:[-45,300],abreRuta:'illia',corta:[[2045,1901],[1528.7,995]]},
 {id:'avion',tipo:'avion_cae',nivel:2,nombre:'AVIÓN DE AEROPARQUE',x:-955,z:-763.5,rumbo:0,objetivo:[-1000,-795],abreRuta:'avion',corta:[[-1003,-797],[-516,-232]]},
 {id:'lagos',tipo:'lagos_rompe',nivel:2,nombre:'TREN DE LOS LAGOS',x:-1605,z:160,rumbo:0.7,objetivo:[-1610,174],abreRuta:'lagos',corta:[[-1692,218],[-979,397]]},
 {id:'planetario',tipo:'planetario_abre',nivel:2,nombre:'PLANETARIO',x:-862,z:205,rumbo:0.4,objetivo:[-848,160],abreRuta:'planetario',corta:[[-862,217],[-597,758.5]]}];

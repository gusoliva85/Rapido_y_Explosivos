// Recorrido de Tigre. Sigue las calles reales; lo que va fuera de la calle está dicho tramo por tramo. Cada esquina: [x, z, ancho, radio, altura]
import { redondear } from './redondear.mjs';
const E=[
 // Ubieto: el Paseo de las Banderas, de la rotonda de Dardo Rocha a la estación
 [-448,826,24,40],[-382,690,23,120],[-378,640,23,60],[-404,556,23,120],[-404,480,23,90],
 // los carteles sacan de la avenida: cordón, pasto y la puerta de la Estación Tigre; el hall y los andenes
 [-372,425,18,60],[-312,436,17,40],[-262,486,16,90],[-170,575.4,16,200],[-72,670.7,16,200],[42,781.5,17,200],
 // por las vías hasta el paso a nivel de Sarmiento, y Cazón
 [116,852,18,26],[206,730,22,32],[104,629,23,300],[-4,525,23,300],[-86,456,23,300],[-178,384,24,60],
 // rotonda del McDonald's y puente Sacriste
 [-205,330,22,26],[-250,314,21,40,0.3],[-285,287,21,300,1.9],[-322,258,21,200,0.3],
 // Libertador y sus bares, puente Lima, Liniers junto al Reconquista
 [-430,172,22,300],[-532,106,22,300],[-668,2,22,300],[-720,-22,22,200],[-845,-64,22,46],[-880,-125,21,80],[-925,-173,20,120],
 [-1003,-238,20,90],[-1044,-346,20,200],[-1097,-472,20,300],[-1174,-659,20,300],[-1237,-811,20,300],[-1306,-973,19,24],
 // Pirovano, Saldías, y por el jardín del Museo de Arte: abajo de la galería de columnas que va al río
 [-1148,-1033,19,26],[-1206,-1132,17,34],[-1194,-1172,16,24],[-1152,-1202,16,24],[-1122,-1172,15,120],[-1085,-1134,16,120],[-1037,-1083,17,120],
 // Paseo Victorica
 [-986,-1033,20,300],[-895,-936,20,300],[-761,-797,20,300],[-635,-668,20,90],[-560,-634,19,90],[-480,-590,19,200],[-389,-541,19,300],[-309,-500,19,300],[-209,-460,19,300],[-112,-426,19,30],
 // Lavalle, y el río por arriba de las lanchas: de la Estación Fluvial Internacional a la Estación Fluvial
 [-109,-330,18,300],[-114,-180,18,300],[-105,-40,18,120],[-114,24,18,90],[-194,122,18,34,0],[-176,139,16,0,0.9],[-157,157,16,0,1.25],[-138,175,16,0,0.9],[-112,200,16,0,0],[-52,246,17,28],
 // Mitre, Vivanco y el Parque de la Costa
 [-24,150,18,80],[-20,20,18,300],[-22,-60,18,200],[-31,-146,18,30],[62,-121,18,200],[108,-116,17,40],[166,-172,15,60],[171,-225,15,60],[200,-264,15,60],[206,-302,16,34],[262,-312,17,60],[297,-292,17,34],[287,-240,16,60],[303,-205,16,60],
 // el casino, por adentro: entra por la fachada del parque y sale por la torre redonda
 [294,-152,16,60],[314,-92,17,120],[330,-30,15,60],[352,34,18,60],
 // Perú y el Puerto de Frutos
 [421,106,19,60],[449,112,19,26],[505,-2,18,300],[561,-106,17,26],[612,-94,17,22],[654,-160,15,300],[702,-248,17,34],[722,-246,16,0,0.9],[741,-243,16,0,1.2],[758,-240,16,0,0.8],[780,-234,17,26],[752,-130,15,300],[662,30,16,22],[640,40,15,40],[574,0,16,20],[533,60,15,60],[524,104,15,34],[578,172,16,120],[636,206,17,34],
 // boulevard Sáenz Peña, plaza San Martín, Chacabuco y el Túnel Bicentenario por abajo del tren
 [612,272,18,30],[556,284,18,60],[462,398,19,24],[326,300,20,30],[288,396,19,90],[258,520,18,60],[284,640,17,40],[412,783,18,26],[352,867,18,200],[336,888,17,0],[276,966,15,0,-5.2],[246,1010,15,60,-5.2],[204,1098,17,0],[145,1214,19,34],
 // Dardo Rocha
 [-40,1124,22,300],[-225,1055,22,300],[-330,990,22,120],[-400,934,22,120],[-432,880,24,60]];
/** caminos que abren las SÚPER */
const A=[
 // la playa de la estación y la calle Coronel Vilela, al lado de las vías, con los coches del tren tirados
 {id:'playa_tren',nombre:'Entre los vagones',puntos:[[-404,505,18],[-396,478,17],[-372,468,16],[-338,490,15],[-285,540,15],[-190,630,15],[-105,706,15],[-30,764,15],[30,806,15],[78,828,16],[104,842,18]]},
 // el surco que deja la Vuelta al Mundo: la kermese, el estacionamiento del casino y Perú
 {id:'rueda',nombre:'Atrás de la rueda',puntos:[[291,-262,17],[283,-232,15],[262,-200,14],[245,-165,14],[240,-130,14],[252,-88,15],[282,-42,16],[298,-13,16],[320,12,17],[356,40,18]]},
 // de la escalera a la plaza del puerto, entre la mercadería
 {id:'almacen',nombre:'Por la mercadería',puntos:[[706,-50,15],[676,4,15],[654,44,15],[630,90,15],[606,134,15],[594,160,16],[592,186,16],[599,212,17],[609,236,17],[612,256,18]]},
];
export default {id:'tigre',zona:'tigre',nombre:'Tigre y el Puerto de Frutos',cerrado:true,holgura:110,apuro:-0.05,bravura:0.35,sinMeta:{holgura:260,apuro:0},largada:[-440,810],principal:redondear(E,true),alternas:A.map(a=>({id:a.id,nombre:a.nombre,abierta:false,...(a.propios?{propios:a.propios}:{}),puntos:a.puntos})),detonadores:[],despejar:[]};
export const ID='tigre_delta';
export const TRAMPAS=[
 [120,'helicoptero','pb_heli','Helicóptero del canal',1],
 [870,'vagon','est_vagon','Vagón del andén 1',-1],
 [1380,'colectivo_cruza','caz_60','El 60 a Tigre',1],
 [1640,'tanque','caz_tanque','Gas de la hamburguesería',-1],
 [2180,'marquesina','lib_toldo','Marquesina de la parrilla',1],
 [2500,'andamio','lib_obra','Obra de Libertador',-1],
 [2900,'losa','lin_losa','Losa de la guardería',1],
 [3270,'camion_troncos','lin_troncos','Troncos de la isla',-1],
 [4250,'palmera','vic_palmera','Palmera del museo',-1],
 [4620,'tanque','vic_surtidor','Surtidor de lanchas',1],
 [5030,'andamio','vic_andamio','Andamio del club de remo',-1],
 [5430,'contenedores','lav_cont','Contenedores de Lavalle',1],
 [6140,'losa','mit_losa','Losa de la obra de Mitre',-1],
 [7170,'cisterna','peru_cisterna','Camión de Perú',1],
 [7600,'grua_carga','pf_grua','Grúa de la dársena',-1],
 [7870,'tanque','pf_garrafas','Garrafas de la lancha',1],
 [8600,'cisterna','sp_aguatero','Camión aguatero de Sáenz Peña',1],
 [8960,'silo','sp_silo','Tanque de agua del barrio',-1],
 [9280,'kiosco','sm_kiosco','Kiosco de la plaza',1],
 [9800,'pantalla','dr_pantalla','Pantalla de Dardo Rocha',-1],
 [10200,'andamio','dr_obra','Obra de la autopista',1],
 [450,'kiosco','pt_kiosco','Kiosco de Coronel Vilela',1,'playa_tren'],
 [560,'andamio','pt_obra','Obra del paso a nivel',-1,'playa_tren'],
];
/** cuántos metros más allá del cordón va cada tipo, y si mira a la pista (si no, va a lo largo) */
export const PUESTO={colectivo_cruza:[0,0],arbol:[2.7,0],vagon:[3,0],tanque:[2.5,1],camion_troncos:[9,0],losa:[3,0],andamio:[2.5,0],cisterna:[8.6,0],colectivo:[7,0],contenedores:[11,0],grua_carga:[12,1],silo:[6,1],kiosco:[1.7,0],helicoptero:[-1,0],pasarela:[1,0],pantalla:[2.6,0],fachada:[12,1],palmera:[2,0],marquesina:[2,0]};
export const SUPERES=[
 {id:'tren_tigre',tipo:'tren_tigre',nivel:2,nombre:'TREN DE TIGRE',x:-300,z:448,rumbo:0.75,objetivo:[-330,432],abreRuta:'playa_tren',corta:[[-395.3,465.5],[86.5,824.9]]},
 {id:'vuelta_mundo',tipo:'vuelta_mundo',nivel:2,nombre:'VUELTA AL MUNDO',x:262,z:-342,rumbo:0,objetivo:[290,-225],vista:[15,92],propia:[20,330],abreRuta:'rueda',corta:[[291.1,-233.9],[346.3,17.7]]},
 {id:'lancha_almacen',tipo:'lancha_almacen',nivel:2,nombre:'LANCHA ALMACÉN',x:622,z:6,rumbo:0.53,objetivo:[632,34],abreRuta:'almacen',corta:[[650.3,34.9],[622,246.4]]}];
/** sólo para el plano (`plano-borrador.mjs`) */
export const SUPER=SUPERES.map(s=>[s.nombre,...s.objetivo]);
export const LUGARES=[['Paseo de las Banderas',-385,640],['Estación Tigre',-250,430],['Walicho',-120,340],['Puente Sacriste y los bares',-500,60],['Liniers y el Reconquista',-1060,-420],['Museo de Arte',-1130,-1150],['Paseo Victorica',-740,-820],['Estación Fluvial',-110,215],['Parque de la Costa',40,-240],['Casino',350,-90],['Puerto de Frutos',680,60],['Plaza San Martín',330,300],['Túnel Bicentenario',310,960],['Dardo Rocha',-40,1160]];
export const MARGEN=2300;

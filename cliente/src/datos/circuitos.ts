import type { DefCircuito } from '../nucleo/tipos';
import { COSTANERA } from './costanera.ts';
const S = 0, N = Math.PI, E = Math.PI / 2, O = -Math.PI / 2; // rumbos
export const CIRCUITOS: Record<string, DefCircuito> = {
  puerto_madero_diques: {
    id: 'puerto_madero_diques', zona: 'puerto_madero', nombre: 'Puerto Madero', cerrado: true,
    largada: [-413, 180],
    principal: [
      // Av. Ing. Huergo / Madero hacia el norte (largada)
      [-352, 840, 28], [-366, 680, 28], [-381, 520, 28], [-396, 360, 30], [-411, 200, 30], [-426, 40, 30], [-441, -120, 28], [-457, -280, 28], [-470, -430, 28], [-480, -530, 26],
      // vuelta al Palacio Libertad: Sarmiento, Alem, Corrientes, Bouchard
      [-525, -574, 25], [-630, -570, 25], [-680, -603, 25], [-689, -672, 25], [-664, -720, 25], [-618, -740, 25], [-588, -785, 25], [-587, -850, 24], [-595, -930, 24], [-603, -1010, 24], [-613, -1100, 24], [-615, -1180, 25],
      // Córdoba, frente de Buquebús y Cecilia Grierson sobre el dique 4
      [-580, -1231, 25], [-500, -1241, 26], [-400, -1238, 26, .6], [-330, -1246, 22, 2], [-260, -1252, 24, .6], [-160, -1261, 25], [-70, -1266, 25], [-15, -1230, 26], [2, -1150, 28],
      // Costanera norte: Giralt y corrimiento a Av. de los Italianos
      [32, -1010, 28], [68, -890, 28], [74, -790, 26], [66, -700, 26], [91, -600, 26], [104, -535, 26],
      // Macacha Güemes frente a la Torre YPF y Juana Manso
      [72, -493, 26], [0, -484, 26], [-42, -455, 25], [-46, -390, 25], [-35, -270, 25], [-33, -205, 24], [-58, -160, 23], [-105, -156, 21, .8],
      // Puente de la Mujer
      [-150, -166, 18, 2], [-215, -164, 18, 3.2], [-280, -158, 18, 2], [-328, -138, 22, .4], [-350, -85, 25], [-341, 30, 26], [-330, 150, 26], [-316, 236, 25],
      // puente Azucena Villaflor
      [-275, 279, 22, .8], [-200, 285, 20, 2.2], [-125, 285, 20, 2.2], [-50, 283, 22, .8], [0, 255, 24], [10, 190, 25], [-3, 60, 25], [-6, -30, 25],
      // Parque Mujeres Argentinas y carritos de la Costanera Sur
      [18, -110, 24], [75, -158, 24], [145, -150, 24], [205, -165, 25], [268, -145, 26], [307, -60, 28], [330, 30, 28], [357, 120, 27],
      // pasarela sobre la laguna y Reserva Ecológica
      [395, 172, 23, .5], [450, 166, 19, 2], [500, 142, 20, 1.2], [528, 90, 21, .5], [512, 20, 22, .5], [545, -36, 23, .6], [640, -78, 24, 1.4], [735, -108, 24, .6], [822, -92, 24, .5], [868, -20, 25, 1.8], [872, 80, 25, .5], [915, 180, 25, .6], [992, 262, 24, 2], [1000, 350, 24, .6], [958, 450, 25, .5], [942, 560, 25, 1.6], [925, 670, 24, .5], [872, 742, 23, .4], [780, 770, 22, .3],
      // salida por Brasil, Costanera y Rosario Vera Peñaloza
      [680, 744, 23, .2], [600, 757, 24], [548, 795, 25], [505, 842, 26], [420, 862, 27], [300, 880, 27], [170, 890, 27], [70, 912, 26], [-10, 919, 23, .3], [-70, 925, 20, 1.5], [-115, 931, 20, 2.2], [-160, 936, 20, 1.5], [-225, 943, 22, .3], [-290, 946, 25], [-336, 912, 27],
    ],
    alternas: [
      // la torre cae sobre Alicia Moreau de Justo y la parte: se salta al Paseo del Bajo, la autopista en trinchera por donde van los camiones, y se vuelve por el túnel que pasa debajo del dique 2
      { id: 'bajo', nombre: 'Paseo del Bajo', abierta: false, propios: [[[-336, -128], [-379.4, -14]]],
        // sin vacío: rápido se salta, y el que llega despacio baja rodando por el derrumbe. Acá no se puede caer nadie
        labio: [[[-376.6, -74.6], [-382, -61]]],
        puntos: [[-280, -158, 18, 2], [-329, -137, 22, 0.4], [-359, -104, 21, 0.6], [-376, -76, 20, 1.5], [-383, -58, 20, -3], [-380.6, -14, 20, -7], [-375.2, 40, 20, -7], [-370.2, 100, 20, -7], [-365.4, 160, 20, -7], [-361.9, 220, 20, -7], [-358.7, 286, 19, -7], [-354.3, 340, 19, -8.6], [-348.8, 400, 19, -11], [-345.3, 460, 19, -12.4], [-342.3, 530, 19, -12.4], [-330, 576, 19, -12.4], [-296.3, 609.7, 19, -12.4], [-250.3, 622, 19, -12.4], [-200, 624, 19, -12.6], [-100, 622, 19, -12.6], [-43, 610.5, 19, -12.4], [-11.5, 579, 19, -11.8], [0, 536, 19, -10.6], [1, 460, 19, -7.2], [1, 400, 19, -3.8], [1, 345, 20, -1.2], [1, 300, 21], [4, 250, 23], [9.5, 195, 24], [6, 150, 24]] },
      // el barco cruza el dique 2 en diagonal y queda clavado en las dos orillas. Se lo cruza por la cubierta (con salto) o por la bodega: se elige en la explanada
      { id: 'cubierta', nombre: 'Por arriba o por adentro del carguero', abierta: false, propios: [[[-34.7, 614.0], [-226.7, 870.0]]],
        // rápido se saltan; el que llega despacio cruza por las chapas del casco que quedaron caídas de puente
        labio: [[[-63.2, 652.0], [-68.6, 659.2]], [[-197.0, 830.4], [-202.4, 837.6]]],
        puntos: [[386, 866, 27], [330, 860, 26], [272, 846, 25], [215, 832, 25], [165, 806, 24], [125, 760, 24], [100, 700, 24], [84, 645, 25], [77.9, 605.2, 26], [63.1, 571.4, 26], [28.3, 559.3, 26], [-4.9, 577.6, 29], [-19.3, 596.8, 30], [-30, 608.8, 19], [-34.7, 614, 14.5], [-62.9, 651.6, 14.5, 7.4], [-68.9, 659.6, 14.5, 7], [-106.7, 710, 14.5, 7], [-151.7, 770, 14.5, 7], [-196.7, 830, 14.5, 7.3], [-202.7, 838, 15, 4.6], [-226.1, 869.2, 17], [-234.9, 882.6, 25], [-262.8, 898.4, 25], [-293.3, 888.6, 25], [-306.9, 858.6, 25], [-318, 760, 24], [-324, 680, 22], [-324, 600, 20], [-326, 510, 20], [-336, 430, 21], [-366, 362, 23], [-403, 296, 27]] },
      { id: 'bodega', nombre: 'Bodega del carguero', abierta: false, sobre: 'cubierta', propios: [[[-34.9, 642.6], [-198.1, 860.2]]],
        puntos: [[-2.9, 586.6, 25], [-14.4, 613, 17], [-21.1, 624.2, 14.5], [-39.1, 648.2, 13.4], [-51.7, 665, 12.4, 0.7], [-93.1, 720.2, 12.4, 0.7], [-138.1, 780.2, 12.4, 0.7], [-186.7, 845, 12.4, 0.7], [-199.3, 861.8, 13.6], [-214.5, 875.4, 16], [-232.1, 887.2, 22], [-293.3, 888.6, 25]] },
      { id: 'sendero', nombre: 'Sendero de los Plumerillos', abierta: false, puntos: [[868, 60, 25, .7], [882, 130, 18, .5], [893, 230, 14, .5], [905, 340, 14, .5], [925, 440, 15, .5], [940, 520, 19, 1], [940, 580, 25, 1.4]] },
    ],
    detonadores: [
      // en orden de paso. Cada una es algo de la calle que se rompe y deja un pedazo tirado; nunca dos iguales seguidas
      { id: 'grua2', tipo: 'grua_carga', nivel: 1, nombre: 'Grúa del astillero', x: -385.8, z: 742.2, rumbo: -4.642, objetivo: [-361.3, 740.5] },
      { id: 'colectivo2', tipo: 'colectivo_cruza', nivel: 1, nombre: 'Colectivo 152', x: -392.3, z: 590.6, rumbo: N, objetivo: [-379, 541.3] },
      { id: 'andamio1', tipo: 'andamio', nivel: 1, nombre: 'Andamio de la obra', x: -410.2, z: 21.9, rumbo: -3.049, objetivo: [-427.5, 23.5] },
      { id: 'cisterna1', tipo: 'camion_cisterna', nivel: 1, nombre: 'Camión cisterna', x: -470, z: -190, rumbo: N, objetivo: [-449, -200] },
      { id: 'pantalla1', tipo: 'pantalla', nivel: 1, nombre: 'Pantalla gigante', x: -487.4, z: -454.1, rumbo: -3.120, objetivo: [-471.3, -454.4] },
      { id: 'fachada1', tipo: 'fachada', nivel: 1, nombre: 'Fachada en obra', x: -622, z: -960, rumbo: O, objetivo: [-598, -960] },
      { id: 'contenedores1', tipo: 'contenedores', nivel: 1, nombre: 'Contenedores de Buquebús', x: -460, z: -1266, rumbo: E, objetivo: [-461.5, -1240.3] },
      { id: 'puente1', tipo: 'puente', nivel: 1, nombre: 'Puente Grierson', x: -309, z: -1234.7, rumbo: E, objetivo: [-310.1, -1247.8] },
      { id: 'kiosco1', tipo: 'kiosco', nivel: 1, nombre: 'Puesto de diarios', x: -144.6, z: -1277.0, rumbo: 1.701, objetivo: [-142.8, -1262.8] },
      { id: 'colectivo1', tipo: 'colectivo', nivel: 1, nombre: 'Colectivo 64', x: -6, z: -1080, rumbo: S, objetivo: [15.4, -1084.2] },
      { id: 'arbol1', tipo: 'arbol', nivel: 1, nombre: 'Tipa de la Costanera', x: 73.4, z: -935, rumbo: S, objetivo: [57.7, -930.1] },
      { id: 'estacion1', tipo: 'estacion_servicio', nivel: 1, nombre: 'Estación de servicio', x: 110, z: -690, rumbo: O, objetivo: [68, -690] },
      { id: 'palmera1', tipo: 'palmera', nivel: 1, nombre: 'Palmera de Juana Manso', x: -53.1, z: -301.5, rumbo: 0.109, objetivo: [-38.0, -303.1] },
      { id: 'grua1', tipo: 'grua_carga', nivel: 1, nombre: 'Grúa del puerto', x: -303, z: 170, rumbo: O, objetivo: [-328, 170] },
      { id: 'puente2', tipo: 'pasarela', nivel: 1, nombre: 'Pasarela del puente Villaflor', x: -161.8, z: 273, rumbo: E, objetivo: [-161.8, 285.5] },
      { id: 'fachada2', tipo: 'fachada', nivel: 1, nombre: 'Edificio en obra', x: 26, z: 100, rumbo: E, objetivo: [1, 100] },
      { id: 'libros1', tipo: 'kiosco', nivel: 1, nombre: 'Puesto de libros', x: 10.5, z: -44.3, rumbo: 2.973, objetivo: [-3.5, -46.7] },
      { id: 'garrafas1', tipo: 'camion_cisterna', nivel: 1, nombre: 'Camión de garrafas', x: 298, z: 0, rumbo: S, objetivo: [322, 0] },
      { id: 'heli1', tipo: 'helicoptero', nivel: 1, nombre: 'Helicóptero de carga', x: 652.2, z: -69.9, rumbo: E, objetivo: [647.8, -81] },
      { id: 'atajo1', tipo: 'abre_atajo', nivel: 1, nombre: 'Portón del guardaparque', x: 887, z: 160, rumbo: S, objetivo: [872, 80], abreRuta: 'sendero' },
      { id: 'tanque1', tipo: 'tanque', nivel: 1, nombre: 'Tanque de agua de la Reserva', x: 977.8, z: 438.8, rumbo: -1.970, objetivo: [964.0, 433.0] },
      { id: 'forestal1', tipo: 'camion_troncos', nivel: 1, nombre: 'Camión de troncos', x: 968.5, z: 546.7, rumbo: S, objetivo: [944.1, 543.8] },
      { id: 'arbol2', tipo: 'arbol', nivel: 1, nombre: 'Eucalipto de la Reserva', x: 712.8, z: 766.4, rumbo: O, objetivo: [717.6, 753.3] },
      { id: 'contenedores2', tipo: 'contenedores', nivel: 1, nombre: 'Volquetes de obra', x: 397.5, z: 890, rumbo: O, objetivo: [393.6, 866.8] },
      { id: 'pasarela1', tipo: 'pasarela', nivel: 1, nombre: 'Pasarela peatonal', x: 213.7, z: 869.7, rumbo: O, objetivo: [214.7, 885.7] },
      // tramos nuevos: existen recién cuando la SÚPER los abre, y ninguna se repite con las de la vuelta
      { id: 'acoplado1', tipo: 'colectivo', nivel: 1, nombre: 'Camión de la otra mano', x: -384.0, z: 90, rumbo: N, objetivo: [-371.0, 90], ruta: 'bajo' },
      { id: 'cisterna2', tipo: 'camion_cisterna', nivel: 1, nombre: 'Cisterna de YPF', x: -374.6, z: 225, rumbo: N, objetivo: [-361.6, 225], ruta: 'bajo' },
      { id: 'techo1', tipo: 'losa', nivel: 1, nombre: 'Techo del túnel', x: -170, z: 617, rumbo: E, objetivo: [-170, 624], ruta: 'bajo' },
      { id: 'grua_b1', tipo: 'grua_bordo', nivel: 1, nombre: 'Grúa de cubierta', x: -140.9, z: 740.6, rumbo: S, objetivo: [-133.7, 746.0], ruta: 'cubierta' },
      { id: 'cuelga1', tipo: 'cuelga', nivel: 1, nombre: 'Contenedor colgado', x: -118.3, z: 763.8, rumbo: N, objetivo: [-123.1, 760.2], ruta: 'bodega' },
      { id: 'silo1', tipo: 'silo', nivel: 1, nombre: 'Silo de cemento', x: -308, z: 560, rumbo: O, objetivo: [-325, 560], ruta: 'cubierta' },
      { id: 'torre', tipo: 'torre_cae', nivel: 2, nombre: 'TORRE RENOIR', x: -303, z: 20, rumbo: O, objetivo: [-344, 20], abreRuta: 'bajo', corta: [[-332, -128], [1, 252]] },
      { id: 'carguero', tipo: 'carguero', nivel: 2, nombre: 'CARGUERO', x: -152, z: 455, rumbo: S, objetivo: [-115, 931], abreRuta: 'cubierta', corta: [[285, 881], [-190, 940]] },
    ],
    despejar: [[-303, 20, 27], [-396, -60, 20], [-395, -30, 20], [104, -690, 30], [-622, -960, 14], [-303, 170, 16], [26, 100, 14], [887, 160, 12], [213.7, 869.7, 9], [204, 867.5, 9], [215.5, 902, 9], [206, 903, 9], [73.4, -935, 9], [-308, 560, 9]],
  },
  nueve_julio_obelisco: {
    id: 'nueve_julio_obelisco', zona: 'nueve_julio', nombre: '9 de Julio · Vuelta del Obelisco', cerrado: true,
    largada: [13, 390],
    // 9 de Julio, Teatro Colón, Santa Fe, por adentro de la estación Retiro, vuelta a la Torre de los Ingleses, barranca de Plaza San Martín, Florida y las Galerías Pacífico, Corrientes, Diagonal Norte, una vuelta amplia a Plaza de Mayo, Av. de Mayo, Quijote, plaza y explanada del Congreso, Rivadavia
    principal: [
      [19, 520, 30], [16, 440, 30], [9, 330, 30], [-12, 235, 28], [-42, 160, 26], [-58, 84, 26], [-48, 0, 27], [-40, -70, 28], [-52, -135, 25], [-100, -166, 20],
      [-165, -167, 19], [-212, -177, 19], [-229, -222, 18], [-231, -262, 19], [-205, -288, 19], [-140, -290, 20], [-82, -306, 23], [-49, -350, 27], [-50, -450, 30], [-58, -560, 30],
      [-66, -680, 30], [-68, -775, 28], [-40, -832, 25], [30, -850, 23], [130, -863, 22], [230, -873, 22], [300, -890, 22], [345, -930, 22], [400, -941, 22], [445, -958, 22],
      [490, -1020, 22], [518, -1062, 21], [528, -1100, 20], [518, -1142, 20], [492, -1186, 20], [462, -1230, 20], [430, -1282, 20], [396, -1340, 20], [354, -1396, 20], [312, -1448, 20],
      [276, -1487, 20], [268.4, -1511, 20], [279, -1536, 20], [304, -1546.6, 20], [328, -1540, 20], [357.7, -1522, 20], [384.1, -1504, 20], [421.3, -1478.7, 19], [450.3, -1459, 18], [485, -1435.4, 18],
      [501.5, -1424.1, 18, 1.1], [532.9, -1402.8, 18, 1.1], [574.3, -1374.6, 18, 1.1], [607.3, -1352.1, 18, 1.1], [637.1, -1331.9, 18, 1.1], [651.4, -1320.9, 18, 0.6], [662.9, -1305.8, 19], [666.3, -1287.8, 20], [661.2, -1269.5, 21], [651.4, -1256.9, 21],
      [637.6, -1238.4, 21], [623, -1211, 21], [610, -1184, 20], [612, -1157, 20], [630, -1137, 20], [658, -1130, 20], [690, -1128, 20], [716.3, -1114.5, 20], [725.2, -1089.9, 20], [713, -1064, 20],
      // Plaza San Martín: por Libertador al pie de la barranca, rodeando Malvinas
      [677, -1042, 20], [666.6, -1037.5, 20], [656, -1036, 20], [645.3, -1037.2, 20], [635.3, -1041, 20], [612.1, -1054.4, 20], [601.1, -1058.2, 20], [589.6, -1058.9, 20], [578.3, -1056.3, 20], [568.1, -1050.8, 20], [559.8, -1042.8, 20], [554.1, -1032.7, 19],
      // la escalinata del oeste, tal como está en la realidad, y la plaza alta de punta a punta
      [552.4, -1029, 18, 0.3], [549.2, -1016, 18, 1.8], [546, -1003, 18, 3.4], [542.6, -986, 18, 5.3], [539.6, -968, 18, 7.5], [538.4, -960, 18.5, 7.5], [536.4, -953.2, 19, 7.5], [531.9, -941.3, 19, 7.5], [524.8, -930.8, 19, 7.5], [515.5, -922.1, 19, 7.5], [504.5, -915.9, 20, 7.5], [474, -903, 20, 7.5],
      // la vuelta frente al Libertador, el costado de Santa Fe y la bajada a Florida
      [442.8, -890, 19.5, 7.5], [430.3, -882, 18.5, 7.5], [421.2, -870.3, 18.5, 7.5], [416.5, -856.3, 18.5, 7.5], [416.7, -841.5, 18.5, 7.5], [421.8, -827.6, 18.5, 7.5], [431.3, -816.2, 18.5, 7.5], [444, -808.5, 18.5, 7.5], [458.5, -805.5, 18.5, 7.5], [486, -806, 18.5, 6.8], [511, -804.5, 18, 4.8], [524.5, -802.2, 18, 3.8], [536.5, -795.5, 18, 2.7], [545.5, -785.2, 18, 1.7], [550.6, -772.4, 18, 0.6], [551, -764, 18, 0.3], [552, -726, 17], [556, -680, 17], [558, -611, 17], [560, -535, 17],
      [562, -510, 17], [563, -482, 17], [567.7, -464.5, 12], [580.5, -451.7, 11], [598, -447, 17, -0.7], [613, -447, 17, -2.5], [628, -447, 17, -4.5], [640, -447, 17, -5.6], [652.2, -444.6, 17.5, -5.8], [662.6, -437.6, 17.5, -5.8],
      [669.6, -427.2, 17.5, -5.8], [672, -415, 17.5, -5.8], [669.6, -402.8, 17.5, -5.8], [662.6, -392.4, 17.5, -5.8], [652.2, -385.4, 17.5, -5.8], [640, -383, 17, -5.6], [628, -383, 17, -4.5], [613, -383, 17, -2.5], [598, -383, 17, -0.7], [580.5, -378.3, 11],
      [567.7, -365.5, 12], [563, -348, 17], [563.5, -320, 17], [567, -292, 16.5], [563, -255, 17], [565, -217, 17], [570, -100, 17], [573, -50, 18], [570, -8, 19], [549, 25, 20],
      [510, 39, 21], [400, 50, 22], [250, 61, 22], [130, 70, 22], [84, 67, 21], [54, 67, 20], [34.3, 77.9, 20], [25.9, 96.5, 20], [30.4, 116, 20], [48, 131, 20],
      [78, 140, 21], [112, 158, 22], [200, 212, 22], [300, 275, 22], [500, 401, 22], [650, 496, 22], [712, 542, 21], [755, 554, 20], [800, 554, 20], [850, 551, 20],
      [893, 549.4, 20], [917, 549, 20], [936.4, 552.9, 20], [952.9, 563.9, 20], [963.9, 580.4, 20], [967.8, 599.8, 20], [963.9, 619.2, 20], [952.9, 635.7, 20], [936.4, 646.7, 20], [917, 650.6, 20],
      [890, 650.6, 20], [835, 651, 20], [787, 649, 20], [752, 636, 19], [722, 615, 19], [688, 607, 20], [640, 613, 21], [500, 629, 22], [300, 645, 22], [163, 658, 22],
      [108, 672, 21], [58, 699, 20], [5, 711, 20], [-48, 700, 20], [-104, 684, 20], [-180, 686, 20], [-307, 697, 20], [-430, 707, 20], [-520, 716, 20], [-580, 727, 20],
      [-640, 740, 20], [-700, 747, 20], [-755, 745, 20], [-792, 744, 20], [-822, 756, 20], [-848, 776, 20], [-885, 787, 20], [-920, 784, 19, 0.6], [-943, 769, 18, 2.2], [-953, 744, 18, 3.2],
      [-947, 717, 18, 2.2], [-925, 699, 19, 0.5], [-895, 692, 20], [-850, 689, 20], [-748, 681, 20], [-654, 670, 20], [-561, 656, 19], [-435, 641, 18], [-306, 630, 18], [-180, 618, 19],
      [-90, 609, 21], [-32, 600, 24], [8, 570, 27],
    ],
    // lo que abre cada SÚPER: el túnel del subte debajo de la 9 de Julio, los andenes de Retiro y el patio de la Casa Rosada
    alternas: [
      { id: 'subte', nombre: 'Por adentro del Teatro Colón', abierta: false, propios: [[[-24,205],[-52,24]],[[-277,-212],[-48,-218]]], labio: [[[-43.5,154],[-48.5,138]]],
        // 9 de Julio partida → estación → el túnel pasa por debajo de Plaza Lavalle → cráter frente a Libertad → foyer, pasillo, escenario → pared del fondo → rampita de escombro y salto → otra vez la avenida
        puntos: [[-12, 235, 28], [-24, 205, 26], [-36, 176, 22, 0.3], [-44, 152, 20, 1.3], [-48.5, 138, 19, -2.8], [-52, 118, 18, -6.6], [-53.5, 90, 18, -7.2], [-52.5, 55, 18, -7.2], [-50, 20, 18.5, -7.6], [-47, -10, 19, -8.2], [-46, -46, 19, -8.2], [-50.3, -69, 19, -8.2], [-64.6, -91.4, 19, -8.2], [-87, -105.7, 19, -8.2], [-112, -112, 19, -8.2], [-160, -119, 19, -8.3], [-210, -124, 19, -8.3], [-262, -127, 19, -8.3], [-285, -131.5, 19, -8.3], [-302, -143, 19, -8.3], [-312, -161, 19, -8.3], [-312, -181, 19, -8.3], [-302.5, -198.5, 19, -7.8], [-288, -208.5, 18.5, -6.4], [-277, -211.3, 18, -5.8], [-268, -212, 18, -4.6], [-243, -211.8, 18, -0.2], [-238, -211.6, 18, 0], [-222, -211.3, 18, 0], [-205, -211.1, 16.5, 0.1], [-190, -211.4, 16, 0.2], [-160, -212.4, 16, 0.2], [-138, -213.2, 16, 0.2], [-136.5, -213.3, 16, 0.2], [-125.6, -213.7, 16.5, 1.55], [-123.4, -213.8, 16.5, 1.3], [-110, -214.3, 17, 1.3], [-97, -214.8, 17, 1.35], [-91, -215, 17.5, 1.8], [-84.5, -215.2, 18, 2.15], [-82.6, -215.3, 19, 0], [-69, -215.9, 23], [-48, -218, 26], [-28, -224.5, 28], [-11, -236.5, 28], [0.5, -254, 27], [5, -276, 25], [2.5, -303, 23], [-6, -333, 22], [-18, -363, 22], [-31, -393, 23], [-43, -430, 24], [-52, -480, 25], [-55, -530, 26], [-58.5, -590, 27], [-62, -632, 28], [-66, -680, 29], [-68, -725, 29]] },
      { id: 'anden', nombre: 'Andenes de Retiro', abierta: false, propios: [[[611,-1198],[575.5,-1498.4]]],
        puntos: [[518, -1062, 21], [534, -1090, 21], [566, -1138, 22], [602, -1186, 22], [628, -1222, 21], [638.1, -1239.2, 20.5], [643.7, -1253.6, 20], [644.4, -1267.0, 19.5], [641.7, -1276.8, 19, 0.02], [638.0, -1282.4, 18, 0.55], [633.6, -1286.7, 17.5, 1.1], [626.9, -1292.0, 16.6, 1.1], [622.9, -1295.1, 16.6, 1.1], [614.2, -1301.8, 18, 1.1], [588.8, -1319.5, 18, 1.1], [561.7, -1338.4, 18, 1.1], [530.3, -1359.8, 18.4, 1.1], [519.6, -1367.1, 18.4, 2.45], [518.2, -1368.0, 18.6, 2.5], [516.7, -1369.0, 19], [491.4, -1386.2, 19], [446.0, -1417.2, 19], [404.6, -1445.3, 19], [383.9, -1457.5, 18.6], [362.4, -1465.0, 19], [342.0, -1466.2, 19], [322.7, -1463.6, 19], [303.8, -1462.5, 19], [286.1, -1466.7, 19], [262.6, -1488, 19], [259.2, -1504.6, 19], [261.6, -1521.5, 19], [269.7, -1536.5, 19], [282.3, -1547.8, 19], [298.2, -1554.1, 19], [315.2, -1554.6, 19], [344, -1548.2, 19], [372.6, -1542.1, 19], [401, -1534.2, 19], [429.8, -1523.2, 19], [470.1, -1502.4, 19], [500.6, -1488.6, 19], [534, -1486.1, 19], [565.7, -1495.4, 19], [597.4, -1504.6, 19], [630.8, -1502.1, 19], [660, -1488, 19], [736, -1441, 19], [790, -1408, 19], [840, -1376, 19], [868, -1350, 20], [869, -1318, 20], [850, -1284, 21], [829, -1250, 22], [818, -1220, 22], [797, -1186, 22], [768, -1143, 22], [738, -1100, 21], [712, -1069, 20], [677, -1042, 20], [656, -1036, 20]] },
      { id: 'patio', nombre: 'Por el despacho de la Casa Rosada', abierta: false, propios: [[[905,559.8],[1119,623.4]]],
        // derrumbe del frente → balcón presidencial → Salón Blanco → despacho → biblioteca → oficinas, con el Patio de las Palmeras a la izquierda → se vuela desde el borde del primer piso a Paseo Colón, sin rampa
        puntos: [[800, 554, 20], [850, 557, 20], [880, 558.9, 19], [905, 559.8, 18, 0.4], [930, 560, 17, 2], [955, 560, 15.5, 3.9], [974, 559.9, 13.5, 5.3], [984, 559.9, 12, 5.8], [993, 559.4, 13, 5.8], [1003, 557.8, 15.5, 5.8], [1013, 557.6, 16, 5.8], [1022, 561.2, 17, 5.8], [1032, 570.2, 18, 5.8], [1042, 581.4, 18, 5.8], [1051, 591, 18, 5.8], [1061, 598.6, 18, 5.8], [1072, 602.2, 18, 5.8], [1083, 603.2, 18, 5.8], [1092, 604.9, 18, 5.8], [1100, 609.1, 18, 5.8], [1107.5, 614.4, 18.5, 5.8], [1109.8, 616.1, 19, 0], [1122, 623.6, 25, 0], [1136, 632, 29], [1147, 646, 28], [1150, 663, 25], [1145, 682, 23], [1132, 703, 21], [1118, 724, 20], [1104.5, 742, 19], [1090, 759, 19], [1064, 773, 18], [1030, 779, 18], [994, 782, 18], [867, 792, 18], [737, 804, 18], [638, 811, 18], [581, 816, 18], [479, 827, 18], [404, 834, 18], [372, 828, 18], [352, 806, 18], [347, 775, 18], [344, 716, 18], [340, 682, 19], [322, 654, 20], [290, 645.5, 21], [240, 650.5, 22]] },
      { id: 'vereda', nombre: 'Por la vereda de Florida', abierta: true, propios: [],
        puntos: [[567, -78, 9], [565.5, -58, 9], [557, -36, 9], [543, -14, 9], [526, 5, 9], [508, 21, 9], [488, 33, 9], [466, 43, 9]] },
    ],
    detonadores: [
      { id: 'colectivo1', tipo: 'colectivo_cruza', nivel: 1, nombre: 'Colectivo 59', x: -31.4, z: 219.1, rumbo: -2.746, objetivo: [-19.7, 214.2] },
      { id: 'arbol1', tipo: 'arbol', nivel: 1, nombre: 'Jacarandá de la 9 de Julio', x: -27.3, z: -25.8, rumbo: 2.982, objetivo: [-43.8, -28.4] },
      { id: 'caudales1', tipo: 'camion_cisterna', nivel: 1, nombre: 'Camión de combustible', x: -161.8, z: -148.2, rumbo: -1.623, objetivo: [-160.8, -166.7] },
      { id: 'grua1', tipo: 'grua_carga', nivel: 1, nombre: 'Grúa de la 9 de Julio', x: -28.4, z: -536.2, rumbo: -1.502, objetivo: [-55.4, -534.3] },
      { id: 'pantalla4', tipo: 'pantalla', nivel: 1, nombre: 'Pantalla de la 9 de Julio', x: -50.3, z: -702, rumbo: -3.058, objetivo: [-67.4, -700.6] },
      { id: 'fachada1', tipo: 'fachada', nivel: 1, nombre: 'Fachada en obra', x: 198.1, z: -892.1, rumbo: 0.098, objetivo: [200.4, -869.2] },
      { id: 'arbol2', tipo: 'arbol', nivel: 1, nombre: 'Jacarandá de la plaza', x: 509, z: -1022.6, rumbo: 2.505, objetivo: [497.9, -1030.9] },
      { id: 'grua5', tipo: 'grua_carga', nivel: 1, nombre: 'Grúa del ferrocarril', x: 437.1, z: -1313.9, rumbo: -1.060, objetivo: [417.9, -1303.1] },
      { id: 'volquetes1', tipo: 'contenedores', nivel: 1, nombre: 'Contenedores del ferrocarril', x: 365, z: -1416.1, rumbo: -2.478, objetivo: [348.4, -1403.1] },
      { id: 'vagon3', tipo: 'vagon', nivel: 1, nombre: 'Tren Mitre', x: 493.3, z: -1415.2, rumbo: 0.972, objetivo: [500.1, -1425.1] },
      { id: 'arbol4', tipo: 'arbol', nivel: 1, nombre: 'Tipa de la barranca', x: 470.0, z: -886.8, rumbo: -1.196, objetivo: [474.8, -874.6] },
      { id: 'fachada2', tipo: 'fachada', nivel: 1, nombre: 'Balcones de Florida', x: 536.7, z: -648.6, rumbo: 1.595, objetivo: [557.1, -649.1] },
      { id: 'pantalla2', tipo: 'pantalla', nivel: 1, nombre: 'Pantalla de la yerba mate', x: 548.6, z: -548.8, rumbo: 0.031, objetivo: [559.4, -549.1] },
      { id: 'kiosco1', tipo: 'kiosco', nivel: 1, nombre: 'Puesto de diarios', x: 575.8, z: -204.4, rumbo: 0.043, objetivo: [565.6, -203.9] },
      { id: 'marquesina1', tipo: 'marquesina', nivel: 1, nombre: 'Marquesina del cine', x: 558.9, z: -111.5, rumbo: 0.046, objetivo: [569.4, -112] },
      { id: 'cisterna2', tipo: 'camion_cisterna', nivel: 1, nombre: 'Camión cisterna', x: 478.1, z: 24.1, rumbo: -1.462, objetivo: [480.3, 43.6] },
      { id: 'pantalla1', tipo: 'pantalla', nivel: 1, nombre: 'Pantalla gigante', x: 289.9, z: 44.8, rumbo: -1.501, objetivo: [290.8, 58.1] },
      { id: 'volquetes3', tipo: 'contenedores', nivel: 1, nombre: 'Volquetes de la Diagonal', x: 142.6, z: 202.2, rumbo: 1.016, objetivo: [154.2, 183.5] },
      { id: 'kiosco3', tipo: 'kiosco', nivel: 1, nombre: 'Kiosco de la Diagonal', x: 247.5, z: 226.8, rumbo: 1.008, objetivo: [240.7, 237.5] },
      { id: 'grua2', tipo: 'grua_carga', nivel: 1, nombre: 'Grúa de la Diagonal', x: 493.2, z: 369.5, rumbo: -0.563, objetivo: [480.9, 389] },
      { id: 'heli1', tipo: 'helicoptero', nivel: 1, nombre: 'Helicóptero de la tele', x: 844, z: 542.3, rumbo: 1.630, objetivo: [844.5, 551.3] },
      { id: 'kiosco2', tipo: 'kiosco', nivel: 1, nombre: 'Puesto de la Plaza', x: 867.1, z: 662.5, rumbo: -1.556, objetivo: [866.9, 650.8] },
      { id: 'fachada3', tipo: 'fachada', nivel: 1, nombre: 'Hotel de Av. de Mayo', x: 452.8, z: 656.2, rumbo: -3.061, objetivo: [450.9, 633.3] },
      { id: 'arbol3', tipo: 'arbol', nivel: 1, nombre: 'Plátano de Av. de Mayo', x: 230.5, z: 636.4, rumbo: -1.491, objetivo: [231.6, 650.4] },
      { id: 'grua3', tipo: 'grua_carga', nivel: 1, nombre: 'Grúa de Av. de Mayo', x: -247.6, z: 669.4, rumbo: 0.094, objetivo: [-245.5, 691.3] },
      { id: 'pantalla3', tipo: 'pantalla', nivel: 1, nombre: 'Pantalla del alfajor', x: -439.7, z: 720.2, rumbo: -1.483, objetivo: [-440.8, 708] },
      { id: 'arbol5', tipo: 'arbol', nivel: 1, nombre: 'Plátano del Congreso', x: -699, z: 760, rumbo: -1.530, objetivo: [-699.5, 747] },
      { id: 'caudales2', tipo: 'camion_cisterna', nivel: 1, nombre: 'Camión de caudales', x: -798.9, z: 704.4, rumbo: 1.646, objetivo: [-800.3, 685.4] },
      { id: 'grua4', tipo: 'grua_carga', nivel: 1, nombre: 'Grúa de Rivadavia', x: -596.4, z: 683.2, rumbo: -2.985, objetivo: [-599.8, 661.8] },
      { id: 'fachada4', tipo: 'fachada', nivel: 1, nombre: 'Obra de Rivadavia', x: -371.1, z: 614.3, rumbo: 0.080, objetivo: [-369.4, 635.2] },
      { id: 'volquetes2', tipo: 'contenedores', nivel: 1, nombre: 'Volquetes de Rivadavia', x: -178.2, z: 638.4, rumbo: 1.668, objetivo: [-180.2, 618] },
      { id: 'losa1', tipo: 'losa', nivel: 1, nombre: 'Techo del túnel', x: -34.2, z: -22, rumbo: -3.1, objetivo: [-46.7, -22], ruta: 'subte' },
      { id: 'cisterna3', tipo: 'camion_cisterna', nivel: 1, nombre: 'Cisterna de la 9 de Julio', x: -15.4, z: -335, rumbo: -3.05, objetivo: [-33, -335], ruta: 'subte' },
      { id: 'pantalla5', tipo: 'pantalla', nivel: 1, nombre: 'Pantalla de Avenida Córdoba', x: -37.2, z: -470, rumbo: -3.05, objetivo: [-51.2, -470], ruta: 'subte' },
      { id: 'vagon2', tipo: 'vagon', nivel: 1, nombre: 'Tren Mitre', x: 432.6, z: -1440.8, rumbo: -2.225, objetivo: [425.3, -1431.3], ruta: 'anden' },
      { id: 'tanque1', tipo: 'tanque', nivel: 1, nombre: 'Tanque de agua de Retiro', x: 442.1, z: -1531.2, rumbo: -0.462, objetivo: [436.5, -1520], ruta: 'anden' },
      { id: 'acoplado1', tipo: 'colectivo', nivel: 1, nombre: 'Camión de mudanza', x: 768.1, z: -1441.4, rumbo: 1.026, objetivo: [759.3, -1426.8], ruta: 'anden' },
      { id: 'palmera1', tipo: 'palmera', nivel: 1, nombre: 'Palmera de Paseo Colón', x: 933.2, z: 774.7, rumbo: -1.494, objetivo: [934.1, 786.6], ruta: 'patio' },
      { id: 'andamio1', tipo: 'andamio', nivel: 1, nombre: 'Obra de Alsina', x: 815.3, z: 809.3, rumbo: -1.475, objetivo: [814.1, 796.9], ruta: 'patio' },
      { id: 'campana1', tipo: 'campanario', nivel: 1, nombre: 'Campanario de San Ignacio', x: 688.2, z: 795.5, rumbo: -1.505, objetivo: [689, 807.5], ruta: 'patio' },
      { id: 'tanque2', tipo: 'tanque', nivel: 1, nombre: 'Tanque de agua de Alsina', x: 441.7, z: 843.6, rumbo: -1.452, objetivo: [440.2, 831.7], ruta: 'patio' },
      { id: 'obelisco', tipo: 'obelisco_cae', nivel: 2, nombre: 'OBELISCO', x: 0, z: 84, rumbo: -1.637, objetivo: [-57,82], abreRuta: 'subte', corta: [[-24.4, 203.2], [-66.6, -690.6]] },
      { id: 'torre_ing', tipo: 'torre_inglesa', nivel: 2, nombre: 'TORRE DE LOS INGLESES', x: 710, z: -1201, rumbo: -2.406, objetivo: [641,-1241], abreRuta: 'anden', corta: [[527.8, -1095.3], [676.1, -1041.3]] },
      { id: 'rosada', tipo: 'rosada_cae', nivel: 2, nombre: 'CASA ROSADA', x: 986, z: 590, rumbo: -1.571, objetivo: [952,567], abreRuta: 'patio', corta: [[834.6, 551.9], [273.5, 647.2]] },
    ],
    despejar: [[-27.3, -25.8, 7], [-161.8, -148.2, 9], [-28.4, -536.2, 14], [-50.3, -702, 5], [198.1, -892.1, 13], [509, -1022.6, 7], [437.1, -1313.9, 14], [365, -1416.1, 9], [470.0, -886.8, 7], [536.7, -648.6, 13], [548.6, -548.8, 5], [575.8, -204.4, 4], [558.9, -111.5, 3], [478.1, 24.1, 9], [289.9, 44.8, 5], [142.6, 202.2, 9], [247.5, 226.8, 4], [493.2, 369.5, 14], [867.1, 662.5, 4], [452.8, 656.2, 13], [230.5, 636.4, 7], [-247.6, 669.4, 14], [-439.7, 720.2, 5], [-699, 760, 7], [-798.9, 704.4, 9], [-596.4, 683.2, 14], [-371.1, 614.3, 13], [-178.2, 638.4, 9], [-15.4, -335, 9], [-37.2, -470, 5], [506.6, -1394, 5], [442.1, -1531.2, 5], [768.1, -1441.4, 5], [815.3, 809.3, 5], [688.2, 795.5, 6], [441.7, 843.6, 5]],
  },
  costanera_lagos: COSTANERA,
};

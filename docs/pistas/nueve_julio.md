# 9 de Julio · Vuelta del Obelisco

![Recorrido](nueve_julio.png)

9,9 km de vuelta sobre lugares reales (OpenStreetMap, `datos/osm/nueve_julio.json`). En el plano: puntos amarillos, trampas; rojos, las tres SÚPER; líneas rojas cortadas, los caminos que abren. Se rehace con `herramientas/plano-pista.mjs`.

Tercera versión (25/12): además de atravesarlos, se **entra** de verdad (reglas 47, 48 y 54): Retiro es más largo y Galerías Pacífico se recorre por el subsuelo; cuando caen el Obelisco y la Casa Rosada se pasa por el escenario del Colón y por el despacho.

Quinta versión (26/12): Plaza San Martín es la de verdad y se **cruza de punta a punta** (regla 68): por Libertador al pie de la barranca, vuelta a Malvinas, escalinata oeste (sube 7,6 m), baldosas entre jacarandás, polvo de ladrillo frente al monumento y salida a Florida. El atajo de Retiro dura casi el triple (780 m entre nave y vías, regla 67). Galerías Pacífico tiene entrada a escala con puertas de vidrio que vuelan; en la Casa Rosada los muebles están a escala y lo que frena son escombros a la vista. Vuelta: 9.946 m.

Cuarta versión (25/12): los lugares se rehicieron comparando con fotos reales al lado (regla 57). Retiro con el hall crema, la boletería de mayólica y los trenes del Mitre; Galerías Pacífico con unos 100 locales con profundidad en nueve rubros; Florida con vidrieras de verdad y piso en damero; el Colón con la herradura de siete niveles; la Casa Rosada con el Salón Blanco y el despacho. En Corrientes y 9 de Julio está **Walicho**, la hamburguesería de la W (nombre inventado).

Segunda versión (25/12): la primera pasaba **al lado** de los lugares y era muy recta. Esta los **atraviesa** (reglas 44 a 46): 29 % de la vuelta es curva, hay 37 curvas cerradas y la barranca de Plaza San Martín sube 6,4 m.

| Tramo | Cómo se maneja | Qué se ve |
|---|---|---|
| Av. 9 de Julio, hacia el norte | recta ancha y rapidísima | Obelisco, Metrobús, jacarandás |
| Vuelta al Teatro Colón | cuatro curvas alrededor del teatro | Teatro Colón, Plaza Lavalle, Tribunales |
| Santa Fe y Libertador | recta larga y curvas encadenadas | Palacio Paz, Círculo Militar |
| **Estación Retiro** | arriba de los rieles, rampa a la plataforma, hall de la boletería y salida por la puerta del frente | trenes a los dos lados, nave de hierro, boletería, el tren que arranca al lado |
| **Torre de los Ingleses** | rodeo cerrado por el sur | el reloj de cerca |
| **Plaza San Martín** | bordea la barranca y Malvinas, sube la escalinata, cruza la plaza por lajas claras con pétalos de jacarandá, da la vuelta al pie del monumento y baja a Florida | San Martín a caballo, Kavanagh, Malvinas, gomero |
| Florida | peatonal angosta, vidrieras pegadas a la pista | Harrods, puestos de diarios |
| **Galerías Pacífico** | se entra por el arco, se baja la rampa de las escaleras, se da la vuelta en el subsuelo y se sube a Florida | hall, patio de comidas, **fuente de granito** bajo la cúpula, locales de ropa |
| Esquina de Florida y Corrientes | atajo opcional por la vereda, rompiendo mesas y puestos (166 m) | toldos, flores, diarios |
| Av. Corrientes, hacia el Obelisco | recta de neones | teatros, pizzerías |
| **Obelisco** | media vuelta cerrada al pie | el Obelisco a menos de 30 m |
| Diagonal Norte | recta en diagonal | cúpulas, fachadas iguales |
| **Plaza de Mayo** | una sola vuelta, amplia, pegada a la Casa Rosada | Catedral, Casa Rosada, Pirámide, Cabildo |
| Av. de Mayo | recta con una S al cruzar la 9 de Julio | cafés, el Quijote, Palacio Barolo |
| **Congreso** | Avenida de Mayo dobla a Rivadavia como en la realidad y los carteles desvían a la plaza: cordón, baranda baja, polvo de ladrillo con eje de lajas y bancos, cruce de Virrey Cevallos y otra baranda; después las rejas del palacio, la rampa de siempre y rejas al bajar | Monumento a los Dos Congresos, Palacio, columnas |
| Rivadavia | recta de regreso | |

## Trampas comunes (31 en la vuelta y 10 en los caminos nuevos)
Propias del Centro (`efectos/detonadores/centro.ts`): marquesina de cine, pantallas gigantes y puestos de diarios. De los caminos nuevos (`tramos9.ts`): losa de túnel, vagón de tren, andamio, palmera y campanario. Las demás son las de siempre.

## Las tres SÚPER (cambian la pista)
| | Qué pasa | Por dónde se sigue |
|---|---|---|
| **Obelisco** | cae cruzado sobre la 9 de Julio y la parte | baja por la avenida hundida al túnel del subte y pasa por debajo de Plaza Lavalle; el frente del **Teatro Colón** sobre Libertad se vino abajo y sus restos son la rampa: foyer, pasillo entre las butacas, escalera, salto corto sobre el escenario, pared de madera que se parte, **rampita de escombro y salto** a la 9 de Julio, que recién ahí vuelve a ser pista (regla 119) |
| **Torre de los Ingleses** | cae hacia Ramos Mejía; la cúpula se desprende al llegar al piso y el golpe hunde el frente de Retiro | sin camino marcado: escalinata del frente, **puertas de vidrio**, hall con boletería y reloj, molinetes, el **andén** del medio, **salto a las vías**, derecho por los rieles, galpones de ladrillo donde las vías se terminan, calle de tierra y **alambrado** que sale volando al volver a la avenida |
| **Casa Rosada** | las cargas corren por la fachada y se abre el frente | rampa de escombros al **balcón presidencial**, que se cruza rompiendo el vidrio; Salón Blanco, **despacho** con el sillón, biblioteca, sala de espera, oficinas y archivo, todo derrumbado (unos 140 m por adentro), con el **Patio de las Palmeras** a la izquierda; pared de ladrillos con el reboque roto, **salto** a Paseo Colón y Alsina hasta Av. de Mayo (reglas 111 a 114, 118 y 120) |

**Lo que sigue pasando (1/1/2027):** al Obelisco lo voltea un camión cisterna. La punta salta al andén, le pega a la formación que está saliendo y sigue rebotando hasta los 460 m de la ruta; el subte corre al lado, pierde puertas, paneles y ruedas y descarrila contra la pared. En Retiro rueda una esfera del reloj y caen vidrios; en la Casa Rosada, molduras y arañas.

Se cae el modelo de verdad, no un reemplazo, y queda roto donde cayó hasta el final de la carrera.

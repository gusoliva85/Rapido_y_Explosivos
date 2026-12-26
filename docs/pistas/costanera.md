# Costanera · De la 31 a los lagos (construida entera, a prueba)

![Recorrido](costanera.png)

17,6 km por lugares reales (OpenStreetMap, `datos/osm/costanera.json`). El trazado está en `datos/pistas/costanera.mjs` y el plano se rehace con `node herramientas/plano-borrador.mjs costanera docs/pistas/costanera.png`. El 30 % de la vuelta es curva, lo mismo que la 9 de Julio. Duración calculada con el ritmo de la 9 de Julio (no medida): unos 6 minutos, así que se propone **una sola vuelta** por carrera.

Reúne lo que el ROADMAP tenía separado como Aeroparque y Villa 31.

## El recorrido
| Metros | Tramo | Cómo se maneja | Qué se ve |
|---|---|---|---|
| 0 – 650 | Figueroa Alcorta | recta ancha de largada | Facultad de Derecho, Floralis |
| 650 – 1.650 | **Fondo abandonado de Retiro** | zigzag entre trenes oxidados y **por adentro del galpón** | vagones pintados, yuyos, vías muertas, la autopista encima |
| 1.650 – 2.550 | **Villa 31** | angosto (17 m), con muros bajos pegados, esquinas cerradas | casas de ladrillo a 3 y 4 pisos, escaleras caracol, tanques, cables, canchita |
| 2.550 – 4.900 | **Puerto** | laberinto de contenedores y recta junto al agua | grúas pórtico, trenes de carga, Central Térmica Nuevo Puerto, dique |
| 4.900 – 7.400 | **Costanera** | rapidísima, con el río a la derecha | amarras con veleros, clubes náuticos, Costa Salguero, carritos, Club de Pescadores, aviones que bajan |
| 7.400 – 8.200 | **Aeroparque por adentro** | se rompe el vidrio, mostradores, control y sala de embarque | pantallas, cintas de valijas, ventanal a los aviones |
| 8.200 – 9.350 | **Plataforma y pista** | entre los aviones y por la pista de aterrizaje | aviones con mangas, torre de control, luces de pista |
| 9.350 – 10.000 | **Hangares** | al lado de los hangares, entre contenedores, camiones y avionetas | avión en reparación, avionetas |
| 10.000 – 12.000 | **Hipódromo de Palermo** | pista de arena, cruce entre los lagos, recta final | tribunas, disco de llegada, gateras |
| 12.000 – 13.300 | **Lagos de Palermo y Rosedal** | curvas largas bordeando el agua | puente blanco, botes, Rosedal |
| 13.300 – 14.000 | **Planetario** | vuelta cerrada alrededor | cúpula iluminada, meteoritos, lago |
| 14.000 – 14.800 | **Jardín Japonés** | por los puentes, angosto | puente rojo, carpas, faroles, casa de té |
| 14.800 – 16.050 | **Parque Las Heras** | bajada por el barrio y S adentro del parque | canchas, gomeros, edificios altos |
| 16.050 – 17.592 | **Biblioteca Nacional y Floralis** | por debajo de la Biblioteca y al pie de la Flor | el gigante de cemento sobre cuatro patas, pétalos de metal |

Contraste buscado: hasta el metro 4.900 todo es óxido, ladrillo y contenedor; de ahí en adelante, río, vidrio, parques y mármol.

Agregados que no estaban en el pedido: Facultad de Derecho, Central Térmica, Club de Pescadores, hangares, Biblioteca Nacional, Monumento de los Españoles, MALBA y Autopista Illia. Ciudad Universitaria queda afuera: está unos 2 km más allá.

## Desniveles
Cinco, en `datos/pistas/costanera.mjs` (debajo del recorrido): paso sobre las vías del puerto (3.580 a 3.900), lomo de la Costanera (6.110 a 6.350), puente Labruna (9.870 a 10.300), puente del Jardín Japonés (14.350 a 14.490) y las barrancas de Las Heras y la Biblioteca (14.950 a 15.300 y 16.500 a 16.920).

## Licencia con el mapa real
Entre Costa Salguero y el Club de Pescadores hay un relleno de 200 a 450 m que esconde el río. `ribera.ts` acerca la orilla a la vereda entre los metros 5.230 y 6.600: la gracia de la Costanera es ir al lado del agua.

## Las cuatro SÚPER
| | Qué pasa | Por dónde se sigue |
|---|---|---|
| **Autopista Illia** | se quiebran las columnas y un tramo cae sobre la villa; la losa caída queda de rampa | se sube a la autopista y se corre **por arriba de la 31**, viendo los techos, hasta bajar en el puerto (2.304 m) |
| **Avión** | pasa rozando la terminal con los motores prendidos fuego, clava la trompa en la plataforma y se parte en tres | **por adentro del fuselaje partido**, entre las butacas, pista a fondo, Lugones y Figueroa Alcorta (2.445 m) |
| **Tren de los lagos** | vuelan los arcos del viaducto cuando pasa el tren; los coches caen sobre la avenida y uno termina en el agua | por pedazos del viaducto que quedaron de rampa: **dos saltos sobre los lagos** con el Rosedal en el medio, y vuelta al Monumento de los Españoles (1.745 m) |
| **Planetario** | revienta el anillo, la cúpula se parte al medio y queda abierta como un huevo | se trepa por la explanada levantada, se pasa **por adentro de la cúpula** a 9 m de alto, se salta el lago y se sigue por el MALBA y Coronel Díaz (2.509 m) |

Los contenedores que caen quedan como trampas comunes del puerto, repetidas y variadas.

## Atajos
- **El pasillo de la 31**: 8 m de ancho, ahorra 150 m.
- **La calle de los contenedores**: 8 m, ahorra 170 m.
- **La canchita de Las Heras**: ahorra 25 m, sin curvas.

## Trampas comunes
Lista y ubicación en `datos/pistas/costanera.mjs`; después de tocarla, `node herramientas/armar-circuito.mjs costanera` y el contrato. Hay 46 en la vuelta y 10 en los caminos que abren las SÚPER. Los árboles piden calles de 19,5 m o más y nada puede quedar a la salida de una curva: por eso la villa y las curvas del puerto tienen pocas.

## Estado
Las tres partes están hechas. Falta que Gustavo pruebe la vuelta completa.

## Dónde está cada cosa
- `cliente/src/mundo/costanera/villa.ts`: 984 casas sobre su planta real. `illia.ts`: las dos calzadas elevadas (la parte que se cae va aparte). `playon.ts`: vías muertas, trenes oxidados y el galpón. `puerto.ts`: contenedores, pórticos, barco y Central Térmica. `vias.ts`: tiende las vías del mapa y estaciona trenes.
- Los edificios bajos alrededor de la 31 y del puerto se deciden en `herramientas/mundo_mapa.mjs`. Las torres del fondo no se ponen a menos de 420 m de la pista.
- `aeroparque.ts` y `avion.ts` (aviones, mangas, vehículos de rampa) · `rio.ts` (carritos, pescadores, clubes) · `hipodromo.ts` · `viaducto.ts` (arcos, bares y trenes; `CORTE` es lo que se cae) · `rosedal.ts` · `planetario.ts` · `japones.ts` · `heras.ts` · `recoleta.ts` (Biblioteca, Floralis, Derecho, monumentos de rotonda) · `manzanas.ts` (rellena las cuadras que el mapa trae vacías).
- `clubes.ts` (amarras, clubes y galpones de la llegada) · `fondo.ts` (torres, arboledas, fuentes, veleros y lo que llena descampados) · `ribera.ts` (orilla del río). `miradores` en `zona.ts`: tramos con cordón bajo del lado del agua en vez de reja.
- `cosas.ts`: objetos repetidos y sus ayudas (`libre`, `trampa`, `enAgua`, `despejar`, `ronda` para lo que se mueve en fila). `pisos.ts`: pisos pintados (arena, plataforma, tablones).
- SÚPER: `cliente/src/efectos/detonadores/{autopista,avion,lagos,planetario}.ts`. Las tres últimas salen de `rampa.ts`: losas que vuelan y caen en su lugar, costados de escombro y, al terminar, todo junto en un par de mallas para no pasarse del presupuesto.

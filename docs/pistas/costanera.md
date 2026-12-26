# Costanera · De la 31 a los lagos (parte 1 construida)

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
| 4.900 – 7.400 | **Costanera** | rapidísima, con el río a la derecha | Costa Salguero, carritos, Club de Pescadores, aviones que bajan |
| 7.400 – 8.200 | **Aeroparque por adentro** | se rompe el vidrio, mostradores, control y sala de embarque | pantallas, cintas de valijas, ventanal a los aviones |
| 8.200 – 9.350 | **Plataforma y pista** | entre los aviones y por la pista de aterrizaje | aviones con mangas, torre de control, luces de pista |
| 9.350 – 10.000 | **Hangares** | por adentro de un hangar | avión en reparación, avionetas |
| 10.000 – 12.000 | **Hipódromo de Palermo** | pista de arena, cruce entre los lagos, recta final | tribunas, disco de llegada, gateras |
| 12.000 – 13.300 | **Lagos de Palermo y Rosedal** | curvas largas bordeando el agua | puente blanco, botes, Rosedal |
| 13.300 – 14.000 | **Planetario** | vuelta cerrada alrededor | cúpula iluminada, meteoritos, lago |
| 14.000 – 14.800 | **Jardín Japonés** | por los puentes, angosto | puente rojo, carpas, faroles, casa de té |
| 14.800 – 16.050 | **Parque Las Heras** | bajada por el barrio y S adentro del parque | canchas, gomeros, edificios altos |
| 16.050 – 17.592 | **Biblioteca Nacional y Floralis** | por debajo de la Biblioteca y al pie de la Flor | el gigante de cemento sobre cuatro patas, pétalos de metal |

Contraste buscado: hasta el metro 4.900 todo es óxido, ladrillo y contenedor; de ahí en adelante, río, vidrio, parques y mármol.

Agregados que no estaban en el pedido: Facultad de Derecho, Central Térmica, Club de Pescadores, hangares, Biblioteca Nacional, Monumento de los Españoles, MALBA y Autopista Illia. Ciudad Universitaria queda afuera: está unos 2 km más allá.

## Las cuatro SÚPER
| | Qué pasa | Por dónde se sigue |
|---|---|---|
| **Autopista Illia** | se quiebran las columnas y un tramo cae sobre la villa; la losa caída queda de rampa | se sube a la autopista y se corre **por arriba de la 31**, viendo los techos, hasta bajar en el puerto (2.304 m) |
| **Avión** | viene aterrizando, se prende fuego un motor, toca de nariz y se parte frente a la terminal | esquivando turbinas y **por adentro del fuselaje partido**, pista a fondo, Lugones y Figueroa Alcorta (2.445 m) |
| **Lagos de Palermo** | revientan las cañerías de gas, la calle se hunde y el agua entra | rampas rotas y **dos saltos sobre los lagos** con el Rosedal en el medio, y vuelta al Monumento de los Españoles (1.745 m) |
| **Planetario** | explota la cúpula y queda abierta como un huevo | se trepa por escombros y tierra, se pasa **por adentro de la cúpula** a 9 m de alto, se salta el lago y se sigue por el MALBA y Coronel Díaz (2.509 m) |

Construida: la de la Autopista Illia. Las otras tres llegan con las partes 2 y 3.

Los contenedores que caen quedan como trampas comunes del puerto, repetidas y variadas.

## Atajos
- **El pasillo de la 31**: 8 m de ancho, ahorra 150 m.
- **La calle de los contenedores**: 8 m, ahorra 170 m.
- **La canchita de Las Heras**: ahorra 25 m, sin curvas.

## Trampas comunes
Lista y ubicación en `datos/pistas/costanera.mjs`; después de tocarla, `node herramientas/armar-circuito.mjs costanera` y el contrato. Hay 46 en la vuelta y 3 sobre la autopista. Los árboles piden calles de 19,5 m o más y nada puede quedar a la salida de una curva: por eso la villa y las curvas del puerto tienen pocas.

## Orden para construirla
1. Retiro abandonado, Villa 31 y puerto, con la súper de la autopista. **Hecho, a prueba.** De ahí en adelante se puede correr, pero con edificios y parques comunes.
2. Costanera, Aeroparque e Hipódromo, con la súper del avión. Parada.
3. Lagos, Planetario, Jardín Japonés, Las Heras y Biblioteca, con las dos súper que faltan. Parada.

## Dónde está cada cosa
- `cliente/src/mundo/costanera/villa.ts`: 984 casas sobre su planta real. `illia.ts`: las dos calzadas elevadas (la parte que se cae va aparte). `playon.ts`: vías muertas, trenes oxidados y el galpón. `puerto.ts`: contenedores, pórticos, barco y Central Térmica. `vias.ts`: tiende las vías del mapa y estaciona trenes.
- Los edificios bajos alrededor de la 31 y del puerto se deciden en `herramientas/mundo_mapa.mjs`. Las torres del fondo no se ponen a menos de 420 m de la pista.
- Los lugares sin construir no salen en el plano ni como cartel: se agregan en `cliente/src/interfaz/lugares.ts` con cada parte.

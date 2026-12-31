# De la 31 a los lagos (tercera corrección, a prueba)

![Recorrido](costanera.png)

17,6 km por calles reales (OpenStreetMap, `datos/osm/costanera.json`). El trazado está en `datos/pistas/costanera.mjs`; las esquinas se redondean con `datos/pistas/redondear.mjs` y el plano se rehace con `node herramientas/plano-borrador.mjs costanera docs/pistas/costanera.png`. Una vuelta lleva unos 6 minutos, así que va **una sola** por carrera.

## El recorrido (metros aproximados)
| Metros | Tramo | Qué se ve |
|---|---|---|
| 0 – 1.000 | Figueroa Alcorta y Libertador | Facultad de Derecho, Floralis, tribunas |
| 1.000 – 1.600 | **Playa de vías de Retiro y taller del San Martín** | se rompe el alambrado, se entra por el portón de tablas y se sale por la pared de ladrillo; locomotoras sobre fosas, vagones levantados, puente grúa |
| 1.600 – 2.700 | **Barrio 31** | casas de ladrillo altas, losas a medio hacer, cables, ropa tendida |
| 2.700 – 3.900 | **Avenida Castillo** | camiones estacionados, paredones, grúas del puerto atrás |
| 3.900 – 4.830 | **Costanera Norte** | Central Térmica, dársena, primeros clubes |
| 4.830 – 5.350 | **Costa Salguero** | los carteles desvían; pabellón 3 con el salón del automóvil, vidrio al entrar y al salir, pasto de Parque Salguero |
| 5.350 – 7.150 | **Puente Ugarteche, Parque Carrasco y Costanera** | río a la derecha, carritos, Club de Pescadores, avión que pasa bajo |
| 7.150 – 7.500 | **Vereda y hall de Aeroparque** | letras AEROPARQUE, vidrio de Arribos |
| 7.500 – 8.900 | **Plataforma, pista 13/31 y aviación privada** | aviones, micros, torre, hangares; portón de rejas |
| 8.900 – 10.850 | **Sarmiento, Figueroa Alcorta y Dorrego** | parque y arcos del viaducto |
| 10.850 – 11.600 | **Hipódromo de Palermo** | Dorrego sigue derecho; se sube el cordón, vereda y pasto, y se rompe la reja; curva y recta del óvalo, Tribuna Oficial por adentro, pórtico |
| 11.600 – 13.160 | **Libertador, lagos y Rosedal** | puentes, botes, corredores, flores |
| 13.160 – 13.830 | **Vuelta al Planetario** | lajas, cúpula de cerca, lago |
| 13.830 – 14.900 | **Sarmiento y Casares** | el Planetario reflejado en el lago |
| 14.900 – 15.240 | **Jardín Japonés** | Shureimon y camino de torii sobre Casares; sendero angosto con el lago a la izquierda, puente de troncos sin barandas, zigzag, casas de té, ajedrez |
| 15.240 – 16.780 | **Libertador, Pereyra Lucena y Las Heras** | edificios altos |
| 16.780 – 17.080 | **Biblioteca Nacional** | rampa, sala de lectura, Plaza Eva Perón |
| 17.080 – 17.591 | **Floralis y largada** | flor de acero, Derecho |

## Las cuatro SÚPER
| | Qué pasa | Por dónde se sigue |
|---|---|---|
| **Autopista Illia** | se quiebran las columnas y un tramo cae sobre la villa; la losa queda de rampa | por arriba de la 31 hasta el puerto (1.831 m) |
| **Avión de Aeroparque** | baja con los motores prendidos fuego, clava la trompa en la plataforma y se parte en tres | por adentro del fuselaje, la pista y el frente de los hangares (1.318 m) |
| **Tren de los lagos** | vuelan los arcos del viaducto con el tren encima | dos saltos sobre los lagos (1.770 m) |
| **Planetario** | revienta el anillo y la cúpula se parte al medio | por adentro de la cúpula, a 9 m de alto (2.054 m) |

Las rutas de dos SÚPER seguidas no se pueden pisar sobre la principal (lagos termina en 13.160 y Planetario empieza en 13.174): si se pisan, los rivales descartan una y se clavan contra el corte.

La de la autopista está a 1.840 m de la largada: en una carrera de una vuelta casi nadie llega ahí con las tres cargas.

## Atajos
El pasillo de la 31 (235 m), los Bosques (509 m) y la plaza de la Biblioteca (359 m).

## Trampas comunes
81 en la vuelta (cada 219 m en promedio) y 13 en los caminos que abren las SÚPER. Después de tocar la lista: `node herramientas/armar-circuito.mjs costanera` y el contrato. Las que barren la calle van en rectas anchas; a la salida de una curva no va ninguna que deje restos: por eso la vuelta al Planetario y la salida del Jardín Japonés casi no tienen; en el Jardín no va ninguna, el sendero es más angosto que lo que necesitan. Los puestos que sirven los dice `node herramientas/buscar-puesto.mjs costanera <trampa>:<tipos>:<desde>-<hasta>`.

## Estado
Corregida con la tercera lista de Gustavo (31/12/2026, reglas 175 y 181 a 185), a prueba.

- **Cosas sueltas**: sólo cajones y bolsas de basura en la 31, asientos y valijas en el hall de Aeroparque, y carros, valijas y conos en la plataforma y la pista (`sueltosPista`).
- **Anchos**: plataforma de 21 a 38 m; sendero del Jardín Japonés 8,4 m (10,4 en la entrada).
- **Trampas corridas**: la obra de Casares y la pantalla de Figueroa quedaban paradas una sobre el camino de la otra ruta, donde Casares se cruza con el camino del Planetario.

## Dónde está cada cosa
- `cliente/src/mundo/costanera/villa.ts`: 984 casas sobre su planta real. `illia.ts`: las dos calzadas elevadas (la parte que se cae va aparte). `playon.ts`: vías muertas, trenes oxidados y el galpón. `taller.ts`: taller del San Martín. `castillo.ts`: Avenida Castillo. `puerto.ts`: pórticos, barco y Central Térmica. `aeroparque.ts`: terminal, plataforma, pista y hangares. `perimetro.ts`: alambrado, luces y el corte de la Costanera. `avion.ts`: aviones y vehículos de rampa. `vias.ts`: tiende las vías del mapa y estaciona trenes.
- Los edificios bajos alrededor de la 31 y del puerto se deciden en `herramientas/mundo_mapa.mjs`. Las torres del fondo no se ponen a menos de 420 m de la pista.
- `aeroparque.ts` y `avion.ts` (aviones, mangas, vehículos de rampa) · `rio.ts` (carritos, pescadores, clubes) · `hipodromo.ts` · `viaducto.ts` (arcos, bares y trenes; `CORTE` es lo que se cae) · `rosedal.ts` · `planetario.ts` · `japones.ts` · `recoleta_hitos.ts` (Biblioteca, Derecho, Floralis) · `recoleta.ts` (Bellas Artes, MALBA, monumentos) · `manzanas.ts` (rellena las cuadras que el mapa trae vacías).
- `clubes.ts` (amarras, clubes y galpones de la llegada) · `fondo.ts` (torres, arboledas, fuentes, veleros y lo que llena descampados) · `salguero.ts` (Costa Salguero y parques) · `desvio.ts` (vallas y cartel que desvían) · `orillas.ts` (corre la orilla de un lago uno o dos metros donde la calzada la pisa) · `letras.ts` (letras corpóreas). `miradores` en `zona.ts`: tramos con cordón bajo del lado del agua en vez de reja.
- `cosas.ts`: objetos repetidos y sus ayudas (`libre`, `trampa`, `enAgua`, `despejar`, `ronda` para lo que se mueve en fila). `pisos.ts`: pisos pintados (arena, plataforma, tablones).
- SÚPER: `cliente/src/efectos/detonadores/{autopista,avion,lagos,planetario}.ts`. Las tres últimas salen de `rampa.ts`: losas que vuelan y caen en su lugar, costados de escombro y, al terminar, todo junto en un par de mallas para no pasarse del presupuesto.

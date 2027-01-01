# De la 31 a los lagos (aprobada el 1/1/2027)

![Recorrido](costanera.png)

17,9 km por calles reales (OpenStreetMap, `datos/osm/costanera.json`). El trazado está en `datos/pistas/costanera.mjs`; las esquinas se redondean con `datos/pistas/redondear.mjs` y el plano se rehace con `node herramientas/plano-borrador.mjs costanera docs/pistas/costanera.png`. Una vuelta lleva unos 6 minutos, así que va **una sola** por carrera.

## El recorrido (metros aproximados)
| Metros | Tramo | Qué se ve |
|---|---|---|
| 0 – 1.000 | Figueroa Alcorta y Libertador | Facultad de Derecho, Floralis, tribunas |
| 1.000 – 1.600 | **Playa de vías de Retiro y taller del San Martín** | la avenida sigue derecho y los carteles desvían; se rompe el alambrado, se entra por el portón de tablas y se sale por la pared de ladrillo; locomotoras sobre fosas, vagones levantados, puente grúa |
| 1.600 – 2.700 | **Barrio 31** | casas de ladrillo altas, losas a medio hacer, cables, ropa tendida |
| 2.700 – 3.900 | **Avenida Castillo** | camiones estacionados, paredones, grúas del puerto atrás |
| 3.900 – 4.830 | **Costanera Norte** | Central Térmica, dársena, primeros clubes |
| 4.830 – 5.450 | **Costa Salguero** | los carteles desvían; unos 300 m por la **calle interna real** (bloque blanco acanalado, entrada bordó con el 4, hall de vidrio curvo, estanque con el cilindro, tótems amarillos numerados); después la Comic Con de anime en un solo salón de 140 × 75 m que une los pabellones 5 y 6: escenario, seis gigantes, puestos y pantallas; vidrio al entrar y al salir, pasto de Parque Salguero |
| 5.450 – 7.360 | **Puente Ugarteche, Parque Carrasco y Costanera** | río a la derecha, carritos, Club de Pescadores, avión que pasa bajo |
| 7.360 – 7.640 | **Vereda y hall de Aeroparque** | letras AEROPARQUE, vidrio de Arribos |
| 7.640 – 9.180 | **Plataforma, pista 13/31 y aviación privada** | aviones, micros, torre, hangares; portón de rejas |
| 9.180 – 11.020 | **Sarmiento, Figueroa Alcorta y Dorrego** | parque y arcos del viaducto |
| 11.020 – 11.780 | **Hipódromo de Palermo** | Dorrego sigue derecho; se sube el cordón, vereda y pasto, y se rompe la reja; curva y recta del óvalo, Tribuna Oficial por adentro, pórtico |
| 11.780 – 13.360 | **Libertador, lagos y Rosedal** | lago a la vista, canteros en ondas, senderos de ladrillo, puente verde de cinco arcos, fuente, león de bronce, gansos, ciclistas y botes; después el Rosedal |
| 13.360 – 14.000 | **Vuelta al Planetario** | lajas, cúpula de cerca, lago |
| 14.000 – 15.080 | **Sarmiento y Casares** | el Planetario reflejado en el lago |
| 15.080 – 15.560 | **Jardín Japonés** | Shureimon y camino de torii sobre Casares; sendero angosto con el lago a la izquierda, puente de troncos sin barandas, zigzag, casas de té, ajedrez |
| 15.560 – 17.120 | **Libertador, Pereyra Lucena y Las Heras** | edificios altos |
| 17.120 – 17.410 | **Biblioteca Nacional** | rampa, sala de lectura, Plaza Eva Perón |
| 17.410 – 17.923 | **Floralis y largada** | flor de acero, Derecho |

## Las cuatro SÚPER
| | Qué pasa | Por dónde se sigue |
|---|---|---|
| **Autopista Illia** | se quiebran las columnas y un tramo cae sobre la villa; las losas quedan de rampa | se anda por el Barrio 31, se sube, unos 140 m de piso roto y torcido, cuatro huecos donde se cae de verdad mientras se vienen abajo los faroles, y se baja a la derecha por Calle 12 hasta Castillo (1.365 m; reemplaza 1.969) |
| **Avión de Aeroparque** | aterriza, se le rompen las ruedas, se arrastra de panza largando chispas, explota una parte y queda cruzado tapando la pista | por el surco que dejó, a los hangares de la aviación privada: por adentro, entre aviones desarmados y por un ala caída que hace de rampa (1.052 m; la otra mano, 121 m) |
| **Tren de los lagos** | descarrila al lado tuyo y los coches caen al lago | por adentro de los coches, abiertos de punta a punta, y por encima de uno acostado que hace de rampa; después el Puente Griego y el Rosedal (1.540 m) |
| **Planetario** | explota en su curva; la bola se cae, rueda delante del auto aplastando vallas y queda al costado, rajada y tirando haces de luz | por el barro del lago que se vació, Sarmiento, Figueroa Alcorta, Cavia, Castex y Casares, y entra al Jardín Japonés como siempre (1.310 m; reemplaza 1.359). El destrozo se apaga a los 570 m |

Las tres se rehicieron el 1/1 (reglas 200 a 204): tienen que parecer un accidente, no un camino hecho. El boceto aprobado tenía ese recorrido. Cómo eran antes: rama local `respaldo-2027-01-01-super`.

Las rutas de dos SÚPER seguidas no se pueden pisar sobre la principal (lagos termina en 13.391 y Planetario empieza en 13.765): si se pisan, los rivales descartan una y se clavan contra el corte.

La de la autopista está a 1.840 m de la largada: en una carrera de una vuelta casi nadie llega ahí con las tres cargas.

## Atajos
El pasillo de la 31 (235 m), los Bosques (509 m) y la plaza de la Biblioteca (359 m). Cada entrada está tapada por una barricada con luz que se rompe (190).

## Trampas comunes
82 en la vuelta (cada 219 m en promedio) y 13 en los caminos que abren las SÚPER. Después de tocar la lista: `node herramientas/armar-circuito.mjs costanera` y el contrato. Las que barren la calle van en rectas anchas; a la salida de una curva no va ninguna que deje restos: por eso la vuelta al Planetario y la salida del Jardín Japonés casi no tienen; en el Jardín no va ninguna, el sendero es más angosto que lo que necesitan. Los puestos que sirven los dice `node herramientas/buscar-puesto.mjs costanera <trampa>:<tipos>:<desde>-<hasta>`.

## Estado
Corregida con la quinta lista de Gustavo (1/1/2027, reglas 205 a 211) y aprobada: «espectacular, una de las mejores». El avión quedó aprobado: no se toca.

- **Licencia**: la orilla del lago frente a Infanta Isabel está unos 60 m más cerca que la real, para que se vea manejando (`aguasCO` en `herramientas/mundo_mapa.mjs`).

- **Cosas sueltas**: sólo cajones y bolsas de basura en la 31, asientos y valijas en el hall de Aeroparque, y carros, valijas y conos en la plataforma y la pista (`sueltosPista`).
- **Anchos**: plataforma de 21 a 38 m; sendero del Jardín Japonés 8,4 m (10,4 en la entrada).
- **Trampas corridas**: la obra de Casares y la pantalla de Figueroa quedaban paradas una sobre el camino de la otra ruta, donde Casares se cruza con el camino del Planetario.

## Dónde está cada cosa
- `cliente/src/mundo/costanera/villa.ts`: 984 casas sobre su planta real. `illia.ts`: las dos calzadas elevadas (la parte que se cae va aparte). `playon.ts`: vías muertas, trenes oxidados y el galpón. `taller.ts`: taller del San Martín. `castillo.ts`: Avenida Castillo. `puerto.ts`: pórticos, barco y Central Térmica. `aeroparque.ts`: terminal, plataforma, pista y hangares. `perimetro.ts`: alambrado, luces y el corte de la Costanera. `avion.ts`: aviones y vehículos de rampa. `vias.ts`: tiende las vías del mapa y estaciona trenes.
- Los edificios bajos alrededor de la 31 y del puerto se deciden en `herramientas/mundo_mapa.mjs`. Las torres del fondo no se ponen a menos de 420 m de la pista.
- `aeroparque.ts` y `avion.ts` (aviones, mangas, vehículos de rampa) · `rio.ts` (carritos, pescadores, clubes) · `hipodromo.ts` · `viaducto.ts` (arcos, bares y trenes; `CORTE` es lo que se cae) · `rosedal.ts` · `planetario.ts` · `japones.ts` · `recoleta_hitos.ts` (Biblioteca, Derecho, Floralis) · `recoleta.ts` (Bellas Artes, MALBA, monumentos) · `manzanas.ts` (rellena las cuadras que el mapa trae vacías).
- `clubes.ts` (amarras, clubes y galpones de la llegada) · `fondo.ts` (torres, arboledas, fuentes, veleros y lo que llena descampados) · `salguero.ts` (el predio, su calle y parques), `feria.ts` (el salón), `comicon.ts` (afiches y personajes dibujados) y `colosos.ts` (los gigantes) · `pescadores.ts` (el club y su muelle) · `paseo_lago.ts` (primera parte de los lagos) · `libertador.ts` · `desvio.ts` (vallas y cartel que desvían) · `orillas.ts` (corre la orilla de un lago uno o dos metros donde la calzada la pisa) · `letras.ts` (letras corpóreas). `miradores` en `zona.ts`: tramos con cordón bajo del lado del agua en vez de reja.
- `cosas.ts`: objetos repetidos y sus ayudas (`libre`, `trampa`, `enAgua`, `despejar`, `ronda` para lo que se mueve en fila). `pisos.ts`: pisos pintados (arena, plataforma, tablones).
- SÚPER: `cliente/src/efectos/detonadores/{autopista,avion,lagos,planetario}.ts`. Lo que queda después va aparte: `avion_ruina.ts`, `hangares.ts`, `avion_partido.ts`, `avion_restos.ts` y `avion_piel.ts` (avión y galpones), `barro.ts` (tierra revuelta con borde que se deshace), `coche_mitre.ts` (los coches, también los del viaducto), `planetario_piezas.ts` y `planetario_roto.ts` (la bola rota).

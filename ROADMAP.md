# Rápido y Explosiones: hoja de ruta

`[ ]` pendiente · `[~]` en curso · `[x]` hecho. Al cierre de cada pista o cambio notorio **se frena y Gustavo prueba**. Lo anterior al 1/1/2027, ronda por ronda, está en [docs/HISTORIAL.md](docs/HISTORIAL.md).

## Dónde estamos
Publicado en https://rapido-y-explosiones.vercel.app (salas en Render). **Van 3 de 9 pistas.**

- [x] Manejo, trampas, SÚPER, rivales, barra, sonido por capas, música
- [x] Carrera, tramo, eliminación y recorrido libre
- [x] En línea: salas, voz, cortes y reconexión
- [x] Taller con autos y pilotos, podio, celular con controles táctiles

## 1 · Pistas (lo que sigue)
Las tres hechas son el **modelo**: investigación, detalle y SÚPER que siguen rompiendo la pista mientras se avanza (reglas 212 a 214). Largo de las nuevas: cerca de 13 km, entre 10 y 15. El análisis de cada una está en [docs/pistas/PROXIMAS.md](docs/pistas/PROXIMAS.md).

| # | Pista | Largo | Cómo es | Estado |
|---|---|---|---|---|
| 1 | Puerto Madero | 7,4 km | diques, torres y la Reserva por adentro | [x] aprobada |
| 2 | 9 de Julio | 9,9 km | el centro: Obelisco, subte, teatros, Retiro y Casa Rosada | [x] aprobada |
| 3 | De la 31 a los lagos | 17,9 km | barrio, autopista, aeropuerto y los bosques de Palermo | [x] aprobada («una de las mejores») |
| 4 | **Tigre** | 10,6 km | río, puentes, remo, parque de diversiones, casino y Puerto de Frutos ([detalle](docs/pistas/tigre.md)) | [~] primera versión subida, falta que la pruebe Gustavo |
| 5 | La Boca y San Telmo | 12 a 13 km | empedrado, conventillos de chapa de colores, Bombonera, Caminito y el Puente Transbordador | [ ] aprobada la idea («me gustan») |
| 6 | Parque de la Ciudad y Parque Roca | 13 a 14 km | juegos mecánicos abandonados, la Torre Espacial, lago y el Autódromo | [ ] |
| 7 | Parque Centenario y Caballito | 9 a 11 km | corta y trabada: lago, museo con dinosaurios, Patio de los Lecheros y puestos de libros | [ ] |
| 8 | Núñez y Belgrano | 12 a 13 km | Monumental, Barrio Chino, barrancas y el tren en altura | [ ] aprobada la idea («me gustan») |
| 9 | Mercado Central | 9 a 10 km | de madrugada entre naves, cajones y camiones de fruta | [ ] la que menos le llama |

- [ ] Cada pista: investigar → plano → construir → probar → **PARADA**. En Tigre Gustavo pidió la primera versión entera, sin frenar en el plano

## 2 · Para pulir (visto al probar)
**Dificultad**
- [x] Difícil más duro (1/1/2027): un jugador medio termina 4.º o peor en las tres (4,5 · 4,2 · 4,3; antes 2,6 · 3,4 · 3,7). Medio no cambió. Se regula con `RITMO.dificil` en `autos/ia.ts`
- [ ] Pocas amenazas al jugador en difícil, y la eliminación le queda corta a un novato
- [ ] Puerto Madero: en 1 de 28 carreras simuladas el puesto cambia 7 veces en un segundo

**Manejo y trampas**
- [ ] Gustavo compara el manejo nuevo con el clásico y elige
- [ ] Llevar las trampas nuevas a las otras pistas, si le gustan

**SÚPER**
- [ ] Muertes sueltas por la SÚPER de otro (4 en 28 carreras simuladas)
- [ ] Obelisco: se destruyen 16 de 78 autos que manejan mal (los que vienen por Libertad caen al cráter). Decidir si se los pasa derecho al camino nuevo
- [x] Las seis SÚPER de Puerto Madero y la 9 de Julio siguen rompiéndose al avanzar (reglas 216 a 220)
- [ ] Carguero: hay bordes sin nada dibujado en la cubierta y la bodega
- [ ] Autopista Illia: queda a unos 2 km de la largada; en una sola vuelta casi nadie junta las tres cargas antes
- [ ] Idea sin decidir: que el carguero se hunda en la segunda vuelta

**Rendimiento**
- [ ] Barrio 31: pasa el tope en alto (hasta 440 dibujos y 1,08 millones de triángulos contra 350 y 900 mil) y en bajo (167 dibujos y 338 mil contra 150 y 300 mil)
- [ ] Cuadros lentos sueltos en calidad alta a 1080p

**Interfaz**
- [ ] Repasar botones y carteles viejos con la regla 206: con filo, sin sombras ni resplandores borrosos
- [ ] Carteles de lugar: elegir versión de las dos que hay y borrar la otra (`?cartel=simple`)
- [ ] El cartel de un lugar puede aparecer todavía adentro del anterior (Barrio 31 sale dentro del taller de Retiro)

**Lugares**
- [ ] Repasar los que se atraviesan en Puerto Madero con la referencia de la Casa Rosada (121 a 127)
- [ ] La Torre Renoir tapa parte del cartel de YPF hasta que cae

**Probar en aparatos reales**
- [ ] Celular, joystick y Windows · dos casas distintas en línea · cerrar `RYE_ORIGENES` en Render

## 3 · Juego completo
- [ ] Partidas para amigos
- [ ] Temporada: 12 temporadas de 8 eventos, créditos, desbloqueos y guardado. Con 9 pistas conviene repensar los números
- [ ] Daño a la vista: piezas que se sueltan, chapa hundida, rayones (se decide junto con los karts)
- [ ] Steam (`docs/PUBLICAR.md`): revisar marcas y nombres reales antes de vender

## 4 · Para lo último: karts y personajes
Casi seguro los autos pasan a ser **karts**, y se rehacen los personajes. Gustavo lo quiere al final, con las pistas hechas. Mejora la jugabilidad donde hay muchas curvas.

**Mientras tanto:** no gastar trabajo en autos ni pilotos nuevos. La selección de piloto con más personalidad, que estaba pendiente, entra acá.

**Lo que va a tocar el cambio**, para no llevarse sorpresas:
- Un kart es más chico: caminos, curvas, saltos, cámara y escala de los lugares se sienten distintos. Hay que volver a medir las 9 pistas
- El piloto se ve entero y suelto: pasa a ser tan importante como el vehículo
- Física, choques, sonido de motor, rivales y dificultad se ajustan de nuevo
- Conviene hacer antes **un solo kart de prueba en una pista terminada**, para decidir con algo manejable. Se puede hacer cuando Gustavo quiera, sin esperar al final

## 5 · Cierre
- [ ] Rendimiento en celulares y PC, instalación en Android
- [ ] Comparación a ciegas final contra Split/Second

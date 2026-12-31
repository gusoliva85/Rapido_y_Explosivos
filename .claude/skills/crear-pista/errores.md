# Lo que ya se rechazó, y cómo quedó aprobado

Una línea por aprendizaje. Al cerrar cada pista se suman los suyos.

## Puerto Madero
- **Entrada inventada a la Reserva** (una calle que se metía sola). Aprobado: subir el cordón y pasar por el puente peatonal real, ensanchado.
- **La SÚPER de la torre metía la pista adentro de otro edificio.** Aprobado: el edificio rompe la calle y se cae al Paseo del Bajo.
- **El carguero chocado estaba impecable.** Aprobado: chapa doblada, fuego chico, carga tirada; parece un accidente.
- **La grúa era un salto prolijo.** Aprobado: calle partida y desordenada que obliga a pasar por arriba, cables colgando y contenedores pesados.
- **Relleno con casitas y obras** en un barrio elegante. Aprobado: docks de ladrillo, UCA, boulevard con plazas.

## 9 de Julio
- **Pasaba al lado de los lugares.** Aprobado: Plaza San Martín cruzada de punta a punta, Galerías Pacífico por dentro.
- **Retiro genérico.** Aprobado: escalinata, puertas de vidrio, hall, molinetes, andén y salto a las vías.
- **Teatro Colón, el modelo a seguir** para un edificio atravesado: escombros en vez de pista, butacas y palcos a la vista, pared de madera que se parte al salir.
- **Rampitas para bajar de un primer piso.** Aprobado: se sale volando y se cae en la calle.
- **Emblemas hechos con círculos y triángulos.** Aprobado: dibujados sobre referencias, con lo que hace único al lugar.

## De la 31 a los lagos
- **Laberinto de contenedores y curvas dobles inventadas.** Aprobado: la Avenida Castillo como es.
- **Aeroparque, muy aprobado**: vereda, vidrio de Arribos, hall con su piso, vidrio de embarque, plataforma con movimiento, portón de rejas y pasto.
- **Taller de Retiro**: gustó el portón de tablas; la pared de ladrillo de atrás se sacó porque tapaba una curva.
- **Hipódromo**: el camino cruzaba las lagunas y el óvalo no se entendía. La arena parecía "una calle marrón". Rehacer: la curva y la recta reales, tribunas mirando a la pista, salida por la Tribuna Oficial y la entrada principal.
- **Jardín Japonés**: la calle entraba derecho, cruzaba el lago y el salón. Rehacer: entrada real, piedritas en todo el piso, ligustro alrededor.
- **Planetario**: sin la SÚPER no se veía. Rehacer: rodearlo de cerca.
- **Costanera**: 3 km casi rectos aburren. Rehacer: ir por adentro de los parques y junto al río.
- **Biblioteca**: una calle pasaba por abajo, y no existe. Rehacer: plaza y rampa.
- **Decoración fantasiosa** (planetas, arcos de neón): fuera.

## Aprendido al corregir los lagos
- **Cerco alto entre la pista y lo lindo**: el ligustro tapaba el lago japonés. Del lado de la vista va baranda baja; el cerco, en el perímetro.
- **Un borde o zócalo dibujado alrededor de un edificio que se atraviesa cruza la pista.** Mirar la foto desde el auto un par de metros antes de cada entrada.
- **Trampas en curva**: casi ninguna cumple. Al trazar, dejar rectas de 100 m entre lugares y usar `herramientas/buscar-puesto.mjs` antes de ponerles nombre.
- **Luz propia fija de más de 0,14 se ve blanca de día.** Para luces de noche, emisión mayor a 0,75 y color oscuro.
- **La superficie .8 agrisa la piedra**; para piedra clara, .03 o liso. Un frente que mira al sur queda a contraluz: aclarar el color.
- **Lo que se mueve en fila puede cruzar la carrera** (caballos): filtrar el recorrido con `libre`.
- **Los carteles 150/100/50 y los faroles automáticos** se meten en los halls: se saltean cerca de una puerta.
- **El cartel de desvío tiene que apuntar para donde dobla la pista**, corto y grande (sólo el nombre y la flecha), sin pilares adelante. Mirarlo 80 m y 30 m antes.
- **Ventana de la SÚPER (`vista`)**: si la pista le da la vuelta al lugar, hay metros donde queda a la espalda. Calcular el ángulo cada 20 m y elegir la ventana de frente.
- **Tramos abiertos (playones, óvalos, parques) son los que pierden contra la 9 de Julio**: canteros, banderas, setos y árboles a 8, 20 y 40 m.
- **Líneas finas repetidas en un piso** arman grillas de lejos: apagarlas con `fwidth`.

## Técnicos
- `prueba-modos` y `prueba-carrera` reciben el circuito por `CIRC=`; como argumento no corren nada.
- Si se mueve el recorrido, se mueven también trampas, puertas, pisos por tramo, carteles de lugar y el video de cada SÚPER. El video de una SÚPER quedó una vez apuntando al lugar viejo.
- La salida de una ruta de SÚPER contra una curva invisible hizo chocar a 19 de 78; ensanchada, a 1.
- Sombra de contacto (`n8ao`): probada, casi no se nota. No insistir. Godot no aplica (es otro motor). Effekseer dibuja aparte del humo propio: solo como reserva.
- **Trampa en calzada de 9 m o menos**: colgaba el juego (zona armada con círculos infinitos). Ya está acotado en `base.ts`, pero igual no van en senderos angostos.
- **Interiores que apagan la ciudad** (Pacífico, Colón): lo que se agregue suelto adentro queda apagado si no se lo exceptúa de la poda.
- **Dibujos por bloques en el sombreador**: usar la normal de la cara, no la del relieve; si no, salen manchas.
- **La SÚPER que «nunca aparece»**: medir cuántos segundos se le ofrece al jugador en cada vuelta y mirar si un rival se la roba, si llega con carga en la primera vuelta, si queda bloqueada viniendo por el camino de otra SÚPER y si el servidor la rechaza por distancia.
- **Repartir mesas, bancos y sillas por toda la pista** para que «no quede pobre»: rechazado. Nada suelto si Gustavo no lo pide, y donde lo pide, ordenado como en el lugar real (filas, no salpicado) (175).
- **Edificio con una sola pared**: la planta venía girada al revés y las otras quedaban mirando para adentro. Normalizar el giro (`derecho()` en `manzanas.ts`) y mirar los rellenos de costado (181).
- **Trampa parada sobre el camino de otra ruta**: al ubicar una cerca de un cruce, medir su distancia a TODAS las rutas, también a las que abre una SÚPER. `prueba-paredes` lo marca como «adentro de la calzada» sólo si esa ruta está abierta (185).
- **`mirar-lugar` justo después de un salto largo** puede mostrar un lugar sin edificios: la ciudad tarda unos cuadros en prenderse. Repetir la toma un metro más adelante antes de asustarse.

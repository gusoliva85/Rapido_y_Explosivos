# Historial: lo que se hizo hasta el 1/1/2027

Es el roadmap viejo tal como estaba, para consultar cuándo y por qué se hizo cada cosa. **Lo que falta está en [ROADMAP.md](../ROADMAP.md)**: las casillas vacías de acá ya se pasaron allá y no se actualizan más.

Estados: `[ ]` pendiente · `[~]` en curso · `[x]` hecho y verificado. Al cierre de cada fase **se frena y Gustavo prueba**.

## Fase 1 · Una carrera completa en Puerto Madero
- [x] Datos reales de OpenStreetMap de las 7 zonas
- [x] Contratos, pista con rutas alternativas y primer circuito
- [x] Mundo: diques, calles, edificios, Puente de la Mujer, cielo, horarios
- [x] Autos: materiales, física arcade, derrape, rebufo, choques, IA
- [x] Espectáculo: 8 detonadores comunes, 2 superdetonaciones (torre y carguero), partículas, posproceso
- [x] Interfaz: menú, garage con todos los autos liberados, HUD, resultados, controles táctiles, PWA e ícono
- [x] Audio sintetizado: motores, explosiones, música
- [x] Modos: carrera, tramo y eliminación
- [x] `iniciar.sh` / `iniciar.bat`
- [~] Revisión visual en bucle. Ronda 1: notas 5 a 7,5. Ronda 2: comparación a ciegas contra Split/Second perdida 6 a 2
  - Pendiente que marcó el juez: explosiones con más contraste (núcleo, humo negro), luz de día con más carácter, árboles y fachadas con más detalle, cámara más dramática al detonar
  - Pendiente: cuadros de 33 ms ocasionales en `alto` a 1080p; probar en celular real
- [x] **PARADA: prueba de Gustavo** (le encantó; pidió los cambios de la ronda 2)

### Fase 1, ronda 2 · Devolución de Gustavo (`REGLAS.md`)
- [x] Circuito nuevo de 8,95 km con 23 curvas y paso por Palacio Libertad, Buquebús, Torre YPF, Puente de la Mujer, carritos y Reserva
- [x] Manejo con más peso, choques que cuestan, derrape con freno de mano, autos rehechos con contornos definidos
- [x] Humo fuera de la calzada, trampas con aviso y carril libre, activación de 110 a 430 m
- [x] Público solo en la largada
- [x] Jueces: visual (aprobado salvo impacto de explosiones, corregido después) y jugabilidad (dos vueltas; cuatro de cinco puntos resueltos, súper ajena corregida)
- [ ] Pendiente: eliminación corta para novatos, pocas amenazas en difícil, muertes ocasionales por súper ajena (4 en 28 carreras simuladas), celular real
- [x] **PARADA: segunda prueba de Gustavo** (le gustó mucho más; pidió los cambios de la ronda 3)

## Ronda 3 · Arcade, trampas con causa, Torre YPF
- [x] Vidrieras y charcos sin destellos; pintura con brillo de auto, no de espejo
- [x] Manejo arcade: la cola afloja doblando rápido, derrape con freno de mano controlable, la pared no destruye por ir rápido
- [x] Quedar patinando por una onda y ahí reventar contra la pared
- [x] Barra más rápida y más trampas para el jugador
- [x] 18 trampas comunes con causa; 17 dejan restos sólidos en la pista (puentes, colectivos, árboles, grúa, andamios…)
- [x] Torre YPF rehecha, con cartel y más visible
- [ ] Pendiente: la Torre Renoir tapa parte del cartel de YPF en un tramo hasta que cae; pocas amenazas en difícil; celular real
- [x] **PARADA: tercera prueba de Gustavo** (derrape perfecto; pidió auto más liviano, lugares fieles y rejas)

## Ronda 4 · Auto liviano, lugares fieles, rejas de la Reserva
- [x] Arranque, dirección y golpes de auto de carrera, sin tocar el carácter del derrape (0 a 100 en 2,3 s; antes 3,5)
- [x] Torre YPF, Puente de la Mujer, Palacio Libertad y Luna Park según fotos reales
- [x] Entrada de la Reserva como la real, con dos rejas que se chocan
- [x] Pruebas de física, red, trampas y rejas; manejo con teclas reales; 60 cuadros por segundo en medio
- [ ] Pendiente: prueba de carrera al límite en amenazas (1,79 contra 1,8 de mínimo); sin frenar nunca sale hasta 4 % más rápido que el piloto medio en algunos autos; decidir para qué lado se inclina el mástil del puente
- [x] **PARADA: Gustavo prueba la ronda 4** (auto y lugares, perfectos; pidió los ajustes de abajo)

## Ajustes tras la ronda 4
- [x] Puente de la Mujer: mástil inclinado hacia los cables, cables sobre el puente, piso de madera
- [x] Pared: se sale enseguida doblando al otro lado; de frente frena en seco y no explota; derrapando casi no cuenta
- [x] Trampas: se ofrecen ~3 s antes, con nombre del rival y barra (dorada, blanca = justo, roja = tarde). Tres resultados: explota, lo sacude la onda, zafa
- [x] Explosiones y música grabadas (cuatro temas a elegir en Opciones)
- [x] **PARADA: Gustavo prueba los ajustes**

## Ronda 5 · SÚPER explosiones que cambian la pista (arranca al cerrar los ajustes; reglas 20 a 23)
**Quedó:** torre 1.240 m nuevos que reemplazan el 17-18 % de la vuelta; carguero 1.208 m (15 %). Medido antes de empezar: la torre cambia el 6,7 % de la vuelta y el carguero el 9 %. Meta: cerca del 20 % (unos 1.800 m) cada una.
- [x] Video: cámara más cerca, más explosión y algo más de humo. Hoy dura hasta 5,4 s y el golpe es a los 3,7: tiene que terminar un poco antes del golpe, para que el impacto se viva manejando
- [x] Impacto en carrera: temblor grande de cámara, desenfoque corto, onda de polvo, sonido grave, vibración del joystick; todos los autos lo sienten
- [x] Torre: queda acostada sobre la avenida y se la atraviesa por ADENTRO (losas, columnas, escombros para sortear) hacia una parte nueva del recorrido; la avenida queda bloqueada
- [x] Carguero: rompe el puente y queda encajado; se pasa por la bodega o por la cubierta, a elección, y sigue por una parte nueva
- [x] Trampas propias en cada parte nueva, que solo existen después de la súper
- [x] Rivales, reaparición, minimapa y carteles entienden el recorrido nuevo
- [x] Correcciones de la prueba: cola del auto un poco más quieta, menos rebote entre paredes, música con percusión propia que crece con la carrera, y el rival elegido siempre siente la trampa
- [x] **PARADA: Gustavo probó la ronda 5** (le gustó el manejo y el carguero; pidió la ronda 6)

## Ronda 6 · Súper para todos, el Bajo y trampas que barren (reglas 24 a 32)
- [x] Sonido de choque real, según la velocidad
- [x] Torre: rompe la pista, salto y caída al Paseo del Bajo; sin manejar por adentro del edificio
- [x] El Puente de la Mujer se ve antes y después de la súper
- [x] Piso roto de la ruta paralela al Puente de la Mujer
- [x] Carguero más grande y más largo; antes por el costado, después por el medio, y es el mismo barco
- [x] Todos ven el video de la súper a la vez, la active quien la active
- [x] Radio grande: destruye a todos los que están en la zona
- [x] Trampas que barren la calle de lado a lado, esquivables si venís lejos
- [x] Trampas prendidas fuego que se vuelven a activar
- [x] **Repaso general** (pedido de Gustavo): revisar TODAS las reglas desde la 1, probar todo y pulir lo que haya; recién después avisar
- Medido: el Bajo reemplaza el 16 % de la vuelta y el carguero el 18 %. 60 cuadros por segundo en calidad media (50 a 60 durante las súper)
- Jueces a ciegas contra Split/Second: torre 6,7 y carguero 5,6; segunda pasada 6,8 en conjunto. Después se rehicieron contenedores, agua, escombros y camiones
- [ ] Pendiente: con el Obelisco, difícil todavía se gana seguido; celular, joystick y Windows reales; los choques nuevos hay que juzgarlos de oído
- [x] **PARADA: Gustavo probó la ronda 6** (pidió la ronda 7: choques sin gracia, señales claras, rivales contra él)

## Ronda 7 · Impacto real, una sola dirección y rivales contra vos (reglas 33 a 38)
- [x] Choques y explosiones con grabaciones reales, con peso y sin nada cómico
- [x] Cuando una súper cambia la ruta, se van los bordes, paneles, flechas y líneas del camino viejo y aparecen los del nuevo
- [x] La bajada al Bajo y el barco: nadie se cae ni se traba aunque vaya despacio (156 recorridos manejando mal, 0 destrozos)
- [x] Rivales: 70 % del foco en el humano, 30 % en los demás
- [x] Las súper pasan siempre adelante del humano
- [x] Rivales más difíciles
- [x] El carguero se ve como un accidente: fuego, humo, chapas rotas, vigas caídas y carga tirada
- [x] Jueces a ciegas y pruebas completas
- [x] **PARADA: Gustavo probó la ronda 7: aprobada** (dificultad, explosiones y barco impecables)
- [x] Ajuste pedido: choque contra la pared con hormigón, chapa y grave propios (16 grabaciones armadas), y el raspón enganchado al golpe
- [x] **PARADA: Gustavo escuchó los choques contra la pared: aprobado**
- Medido (180 carreras): 67 % de los ataques van contra el humano; 303 de 303 súper adelante de él y de frente. Puesto medio de un piloto medio: 2,6 fácil, 4,3 media, 7,2 difícil. Carrera completa en el juego: 56 cuadros por segundo en calidad media, sin errores
- [ ] Pendiente: celular, joystick y Windows reales
- [ ] Al conectar la red a la carrera: marcar `Corredor.bot` en los autos que maneja la máquina de otro

## Fase 2 · Pilotos y podio
- [x] Selección de piloto en el taller: 8 pilotos, piel, pelo, barba, ojos, buzo y colores; cada uno guarda sus retoques
- [x] Animaciones: volante (butaca), saludo, festejos, copa, derrota y bronca
- [x] Podio flotante frente al Puente de la Mujer, en los 4 horarios, con los rivales y el auto ganador; se saltea con Enter, clic o botón A
- [x] **PARADA: Gustavo probó pilotos y podio** (la selección le pareció básica y genérica: pasa a la etapa 2)
- [ ] **Etapa 2 · Selección de piloto con personalidad** (pedida por Gustavo; más elaborada y menos genérica)
- [x] Largada: menos choques, menos ruido y menos sacudida con los autos juntos (hecho; falta que lo pruebe)
- [x] Investigación de Steam, Windows y celular: `PUBLICAR.md` (no hay nada implementado; falta que Gustavo elija)

## Fase 3 · Online
- [x] Salas con código o abiertas, invitación con enlace, bots para completar 8; el que arma la sala elige circuito, modo, vueltas, horario y dificultad
- [x] Sincronización de autos, detonaciones, súper y resultados; nombre arriba del auto de cada persona; espera mirando a los que siguen, podio y vuelta a la sala
- [x] Cortes: reconexión, recarga de la página en plena carrera, y si se va el que armó la sala otro queda manejando a los rivales
- [x] Probado con dos navegadores por los menús (carrera en los dos mapas, eliminación en Puerto Madero) y con tres máquinas sin gráficos y demora de red simulada
- [ ] Probar con dos aparatos distintos y con un celular real
- [x] Preparado para publicar: juego en Vercel y salas en Render, tope de salas, código propio, lista de salas prendidas (`PUBLICAR.md`)
- [x] Crear partida (pública o privada) y buscar partida; voz entre jugadores; recorrido libre (28/12)
- [x] Subido: https://rapido-y-explosiones.vercel.app, con las salas en Render (29/12)
- [ ] Partidas para amigos
- [ ] Jugar desde casas distintas
- [ ] Pendiente viejo, no es de lo online: en 1 de 28 carreras simuladas de Puerto Madero el puesto cambia 7 veces en un segundo (tope 6)
- [ ] **PARADA**

## Fase 4 · Resto de Buenos Aires (una parada cada 2 zonas)
- [x] 9 de Julio, primera versión (8,8 km): probada por Gustavo el 25/12. Le gustó, pero la sintió normal, fácil y con lugares que no se notaban
- [x] 9 de Julio, segunda versión (9,7 km): la pista atraviesa Retiro, Plaza San Martín, Galerías Pacífico, el pie del Obelisco y el Congreso; 41 trampas y tres SÚPER. Detalle en `pistas/nueve_julio.md`
- [x] Segunda versión probada por Gustavo el 25/12: faltaba entrar de verdad a los lugares
- [x] 9 de Julio, tercera versión (9,9 km): Colón, Casa Rosada, Retiro y Galerías Pacífico por adentro, atajo de Florida, tren, manifestación y Obelisco de color
- [x] Generales pedidos el 25/12: minimapa, puntos en vivo que vuelan a la barra, derrape visible, la pared frena
- [x] **PARADA: Gustavo probó la tercera versión** (le gustó; pidió que nadie se escape, que cargue rápido y que los lugares sean como los de verdad también por dentro)
- [x] 9 de Julio, cuarta versión: Florida, Galerías Pacífico, Retiro, Colón y Casa Rosada rehechos con fotos reales al lado; hamburguesería de la W en Corrientes; el que se escapa afloja (reglas 55 a 60); carga recortada
- [x] **PARADA: Gustavo probó la cuarta versión** (varias cosas excelentes; pidió las reglas 61 a 71)
- [x] 9 de Julio, quinta versión: Plaza San Martín real cruzada de punta a punta, atajo de Retiro largo por las vías, puertas de vidrio en Galerías, Casa Rosada a escala; en los dos mapas, un solo minimapa, puntos nuevos (subir un puesto, por un pelo), carteles con estela de neón, seis checkpoints y sin carteles inventados
- [x] **PARADA: Gustavo probó la quinta versión el 26/12** ("quedó perfecto, me encanta"): 9 de Julio aprobada
- [x] Torre de los Ingleses corregida (baranda y esquinas de ladrillo) comparando con fotos
- [x] Costanera (une Aeroparque, Villa 31, puerto y Palermo): recorrido, atajos, trampas y cuatro SÚPER diseñados sobre el mapa real. Detalle en `pistas/costanera.md`
- [x] Gustavo aprobó el recorrido completo de la Costanera y las cuatro súper
- [x] Costanera, parte 1: Retiro abandonado, Villa 31 y puerto; súper de la Autopista Illia
- [x] Gustavo probó la vuelta: fuera de la villa no se reconocía nada (reglas 80 a 91)
- [x] Costanera con las cuatro súper: los rivales también las tiran (en 3 de cada 4 carreras), siempre a la vista; dificultad media en puesto 3; más desniveles, clubes y marinas sobre el río, ribera pegada al camino (reglas 80 a 91). Un juez aparte aprobó la parte visual
- [x] Costanera, parte 2: Costanera, Aeroparque e Hipódromo; súper del avión
- [x] Costanera, parte 3: lagos con el tren elevado, Planetario, Jardín Japonés, Las Heras y Biblioteca; súper del tren y del Planetario
- [x] Quinta lista (1/1/2027, reglas 205 a 211): SÚPER que avisa que se activó, carteles sólo si se pasa, Illia con huecos, tren con guías, Planetario más corto y por el Jardín Japonés
- [ ] **PARADA: Gustavo prueba la vuelta completa de la Costanera con las cuatro SÚPER**
- [x] Manejo nuevo según `FISICAS_Y_MANEJO.md`, con el anterior guardado en `respaldo/manejo-v1` y elegible en Opciones
- [ ] **PARADA: Gustavo prueba el manejo nuevo** y lo compara con el clásico
- [ ] Daño a la vista: piezas que se sueltan, chapa hundida, rayones y suciedad (secciones 17 y 18 del documento)
- [ ] Mercado Central: naves, puestos, cargamento
- [ ] Parque de la Ciudad: Torre Espacial, juegos
- [ ] Caballito: Parque Centenario y su lago

## Correcciones de las pistas (29/12, reglas 99 a 106)
- [x] La pista «Gran Vuelta» pasa a llamarse Puerto Madero
- [x] Fuera los pasacalles y las banderas de broma en las tres pistas
- [x] Torre de los Ingleses: pisos internos derechos y la cúpula se desprende recién al final
- [x] Tren de los lagos: descarrilo con peso, enganches y roce (`cliente/src/efectos/detonadores/descarrilo.ts`)
- [~] Carteles de lugares: silueta, letra más grande y frases nuevas (`cliente/src/interfaz/siluetas.ts` y `lugares.ts`). Revisión 1: 17 aprobados y 16 redibujados con referencias reales (`trazos.ts`). Revisión 2: los 33 redibujados con volumen y emblema fileteado (`emblema.ts`). Falta que elija versión y los apruebe; al elegir, borrar la otra y el parámetro `?cartel=simple`
- [x] Emblema más bajo, igual de largo y más arriba (regla 107)
- [x] Obelisco: avenida hundida de verdad, subida de escombros al Colón, sala más larga, salto en el escenario y pared de madera (`cliente/src/mundo/nueve/crater.ts`, reglas 108 a 110)
- [ ] Decidir si el Obelisco sigue siendo la SÚPER o se cambia por otra que abra el mismo camino (si queda en pie, puede encenderse en la última vuelta)
- [ ] **PARADA: Gustavo prueba el Obelisco, el Colón y el emblema**
- [ ] Probar en línea con amigos en la versión publicada y cerrar `RYE_ORIGENES` en Render
- [x] Retiro, ruta que abre la torre: el tren que arranca ya no se mete en la calzada
- [ ] Barrio 31: queda como está por ahora
- [x] Casa Rosada por dentro como un derrumbe de verdad: sin pista marcada, muebles para llevarse puestos, pared de ladrillos y salto desde el primer piso (reglas 111 a 114); el emblema del Colón sale más tarde (115)
- [x] Gustavo probó la Casa Rosada nueva
- [x] Casa Rosada más larga (balcón, oficinas, Patio de las Palmeras, reboques), salida del Colón con rampita y salto, fuente en Galerías Pacífico sin Navidad, subsuelo que se ponía blanco, y paneles, mástiles y cables fuera de la pista (reglas 116 a 120)
- [ ] `prueba-rutas`, Obelisco: los autos que vienen por Libertad cuando se hunde la calle se estrellan contra el cráter y reaparecen en la ruta nueva (12 de 78 casos). Decidir si se los pasa derecho al camino nuevo
- [x] Gustavo probó Casa Rosada, Colón y Galerías (le gustaron)
- [x] Retiro después de la súper: escalinata, puertas de vidrio, hall, andén, salto a las vías, galpones, tierra y alambrado que vuela (reglas 121 a 124)
- [x] Las súper destrozan a casi todos los que andan cerca, en las tres pistas (regla 125)
- [x] Eliminación en Puerto Madero: al novato lo sacaban primero demasiado seguido; con las trampas nuevas `prueba-modos` da bien
- [x] Gustavo probó Retiro (le encantó; pidió señalizar las vías, galpones con fondo y que la súper explote sólo a los que están adentro)
- [x] Vías de Retiro con tableros de flechas, pilares rotos y escombros altos; galpones enteros con interior (`mundo/nueve/galpon.ts`); alcance de las súper según lo que se ve (reglas 125 a 127)
- [x] **PARADA: Gustavo probó las señales, los galpones y el alcance de las súper** ("quedó perfecta"): 9 de Julio cerrada por ahora
- [x] Cartel de trampa chico y siempre igual, sin distancia (regla 128, en las tres pistas)
- [x] Puerto Madero: siete trampas más en los tramos vacíos (regla 129)
- [x] Puerto Madero: Reserva arbolada, con lagunas, puentecito de madera y cosas al paso (regla 130)
- [x] Tercera súper de Puerto Madero: grúa del puerto en Buquebús (reglas 131 a 135)
- [x] Gustavo probó la súper de la grúa: le gustó, pidió más caída y que esté llevando algo (hecho, regla 140)
- [x] Puerto Madero más corto (8,95 → 7,37 km) y por las calles reales; Reserva con puente para entrar y para salir (reglas 137 y 138)
- [x] Siete tipos de trampa nuevos y 34 en la vuelta (regla 139)
- [x] Carteles de lugar anticipados en las tres pistas (regla 136)
- [ ] **PARADA: Gustavo prueba todo esto, también en el celular**
- [x] Grúa: 38 m más de avenida rota. Carguero: se activa más cerca y los contenedores caen pesados (reglas 144 a 146)
- [x] Temblor, réplicas y tierra flotando después de toda súper, en las tres pistas (regla 143)
- [x] Gustavo eligió el plano A, por adentro de la Reserva ("está perfecto")
- [x] Reserva rehecha sobre el mapa real: cordón, escalinata, portón, pasarela peatonal, sendero de tierra con árboles y pájaros, puentecito y paseo viejo (reglas 141, 142 y 147)
- [x] **PARADA: Gustavo probó la Reserva nueva** ("quedó excelente, me encanta")
- [x] Puerto Madero con sus edificios reales: docks, UCA, boulevard de la Torre YPF, plazas en los huecos y sin obras ni casitas (reglas 148 a 152)
- [x] **PARADA: Gustavo probó los edificios y el boulevard** ("está perfecto, me gusta")
- [x] «De la 31 a los lagos» rehecha sobre calles reales: taller del San Martín, Barrio 31, Avenida Castillo, Costanera con más trampas, Aeroparque por adentro, Hipódromo y lagos (reglas 153 a 161)
- [x] Gustavo probó «De la 31 a los lagos» y pidió correcciones
- [x] Correcciones de los lagos: Costa Salguero, Hipódromo, vuelta al Planetario, Jardín Japonés, Biblioteca, Derecho, Floralis y materiales con relieve (reglas 162 a 173)
- [x] Gustavo probó la corregida y pidió la segunda lista
- [x] Segunda lista: entrada del Hipódromo, Jardín Japonés como el real, Derecho de piedra, SÚPER siempre al alcance, cosas que vuelan en los lugares que se atraviesan (reglas 174 a 180)
- [x] Gustavo probó la segunda corrección y pidió la tercera lista
- [x] Tercera lista: edificios completos, nada suelto salvo donde él pide, filas de asientos en Aeroparque y el Colón, Jardín Japonés como sus fotos, costados de Derecho y plataforma ancha (reglas 175 y 181 a 185)
- [x] **PARADA: Gustavo probó la tercera corrección** ("mejoró bastante, me gusta mucho cómo quedó"; pidió la cuarta lista)
- [x] Cuarta lista, «De la 31 a los lagos»: lo liviano no frena ni sacude; Retiro con la avenida derecho y desvío a la reja; Costa Salguero real por adentro con Comic Con; Club de Pescadores con más presencia; primera parte de los lagos con vista, flores, senderos y puentecitos; agua más celeste; atajos tapados con barricada que se rompe y tiene luz; divisiones sin punta filosa
- [x] Cuarta lista, 9 de Julio (31/12): pisos y plantas nuevos en Plaza San Martín y Plaza del Congreso (los cercos parecen papel); entrada a la Plaza del Congreso con la calle que sigue y desvío por carteles, rompiendo rejas o bancos; rejas reales del Congreso para subir y para bajar (la rampa no se toca); mejores leones y figuras del Congreso; repaso de texturas viejas en todo el circuito
- [x] Barra de explosiones: se larga en cero, por andar no se carga, se llena mucho más despacio y el trazo de luz es más grande (regla 194). Rivales reajustados en las tres pistas para que la dificultad siga igual con menos trampas
- [x] Costa Salguero rehecho (1/1): calle interna real, un salón grande y Comic Con de anime con personajes propios (reglas 188 y 195). Cómo estaba antes: rama local `respaldo-2026-12-31`
- [x] Sonido (1/1): choques por capas, versiones, la explosión manda, eco por lugar, pisos y marchas (reglas 196 a 199)
- [x] Tres SÚPER de la Costanera rehechas sobre el boceto aprobado (1/1): avión que aterriza y va a los hangares, tren que descarrila y se cruza por los coches, bola del Planetario que rueda; todas las SÚPER de las tres pistas pegan a tiempo (reglas 200 a 204)
- [ ] **PARADA: Gustavo prueba las tres SÚPER nuevas, la cuarta lista, Costa Salguero nuevo y los sonidos**
- [ ] Barrio 31: aliviarlo un poco (llega a 921 mil triángulos en alto y 325 mil en bajo; el tope es 900 y 300)
- [x] «De la 31 a los lagos»: la dificultad no separaba los puestos (ya pasaba en la versión publicada)
- [ ] SÚPER del Obelisco: `prueba-rutas` marca 16 de 78 autos destruidos (ya pasaba en la versión publicada)
- [ ] Decidir la súper de la autopista: está muy cerca de la largada y en una sola vuelta casi nadie junta las tres cargas
- [ ] 9 de Julio: difícil y media dan casi el mismo puesto (3,5 y 3,7 en 72 carreras cada una; ya pasaba en la versión publicada). Decidir si se endurece el difícil
- [ ] Llevar las trampas nuevas a la 9 de Julio y la Costanera, si le gustan
- [ ] Ver con Gustavo las sugerencias: que el carguero se hunda a la segunda vuelta y quede una sola pasada
- [ ] Carguero, después de la súper: `prueba-paredes` marca bordes sin nada dibujado en la cubierta y la bodega
- [ ] Aplicar las reglas 121 a 127 a las súper de Puerto Madero (torre y carguero)
- [ ] Aplicar las reglas 121 a 127 a las súper de la Costanera (falta la autopista en la Villa 31; avión, tren y Planetario hechas)
- [ ] Repasar con esa referencia los lugares que se atraviesan en Puerto Madero y la Costanera

## Fase 5 · Temporada
- [ ] 12 temporadas × 8 eventos, créditos, desbloqueos, dificultad, guardado
- [ ] **PARADA**

## Fase 6 · Cierre
- [ ] Rendimiento en celulares reales y en PC, compilado final, instalación en Android
- [ ] Comparación a ciegas final contra Split/Second

## 1/1/2027 · Las SÚPER viejas al nivel de las nuevas
- [x] Obelisco: camión cisterna, punta a los saltos por el túnel y subte andando que pierde partes
- [x] Buquebús: ferry que se sube al muelle, terminal seis metros más alta, cortes de toma en el video
- [x] Torre Renoir: los camiones de enfrente chocan y pierden carga
- [x] Torre de los Ingleses, Casa Rosada y carguero: se siguen rompiendo, suave
- [x] Difícil más duro en las tres pistas

## 1/1/2027 · Tigre y el Puerto de Frutos, primera versión
- [x] Recorrido de 10,56 km por calles reales, diez lugares con emblema, cinco entradas que se rompen y 23 trampas
- [x] SÚPER: tren de Tigre, vuelta al mundo y lancha almacén, cada una con motivo, video y secuelas
- [x] `bravura`: cuánto pesa el difícil en cada pista
- [ ] La prueba Gustavo

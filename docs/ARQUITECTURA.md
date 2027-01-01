# Arquitectura y reglas de trabajo

Juego de carreras arcade con detonaciones (referencia: Split/Second) en Buenos Aires. Three.js 0.187 (WebGL2), TypeScript, Vite. Todo texto visible en **español rioplatense**. Código y comentarios en español.

## Leer antes de tocar nada
`cliente/src/nucleo/tipos.ts` (contratos), `cliente/src/nucleo/pista.ts` (rutas, corredores, cortes), `cliente/src/datos/circuitos.ts`.
Estos tres archivos son compartidos: **no los edites**; si necesitás un cambio, pedilo en tu informe final.

## Dueños
| Carpeta | Exporta |
|---|---|
| `src/mundo/` | `mundo.ts`: `crearMundo(ctx, def, pista, horario): Promise<Mundo>`; `Mundo { grupo; exposicion: number; actualizar(dt, camara): void; cambiarRecorrido(idRuta): void; liberar(): void }` |
| `src/autos/` | `catalogo.ts`: `AUTOS: DefAuto[]`; `visual.ts`: `crearAutoVisual(ctx, def, color): Promise<AutoVisual>`; `fisica.ts`: `estadoInicial(pista, s, lateral)`, `simularAuto(e, entrada, def, pista, dt, eventos)`, `colisionarAutos(lista, dt)`; `ia.ts`: `class PilotoIA { constructor(def, dificultad, semilla); decidir(e, rivales, pista, detonables, dt): { entrada: Entrada; detonar?: string } }` |
| `src/efectos/` | `espectaculo.ts`: `crearEspectaculo(ctx, def, pista): Promise<Espectaculo>`; `Espectaculo { detonables: Detonable[]; explosion(x,y,z,escala); chispas(...); humoDerrape(...); estela...; actualizar(dt, camara); alSacudir?: (s: Sacudida)=>void; alSonar?: (nombre, x,y,z, fuerza)=>void; liberar() }`; `post.ts`: `crearPost(ctx): { render(dt), tamano(w,h), velocidad(0..1), impacto(0..1), exposicion(n), liberar() }` |
| `src/interfaz/` | `hud.ts`: `class Hud { constructor(raiz); mostrar(b); actualizar(e: EstadoHUD); aviso(tipo, texto, puntos?); cuentaRegresiva(n) }`; `menus.ts`: `class Menus { constructor(raiz, ganchos: { correr(cfg: ConfigCarrera), sonar(nombre) }) ; abrir(pantalla); resultados(r: ResultadoCarrera); pausa(b, alSeguir, alSalir) }`; `controles.ts`: `class Controles { leer(): Entrada & { detonar: boolean; super: boolean; mirarAtras: boolean; pausa: boolean } }` |
| `src/audio/` | `audio.ts`: `class Audio { iniciar(); motor(id, rpm01, carga, x,y,z, jugador); quitarMotor(id); efecto(nombre, x?,y?,z?, fuerza?); musica('menu'|'carrera'|null); oyente(camara); volumen({general,musica,efectos}) }` |
| `src/carrera/`, `src/main.ts`, `src/nucleo/` | integrador |
| `servidor/`, `src/red/` | carreras en línea: servidor WebSocket, cliente de red y `enlace.ts`, que lo une con la carrera (`docs/PROTOCOLO.md`) |

## Reglas del juego
8 corredores. Derrapar, chupar rueda, saltar y esquivar llenan energía (3 cargas). 1 carga = detonación común o atajo. 3 cargas = SÚPER, cambia el recorrido: las personas pueden tirar más de una si vuelven a cargar; cada rival, una sola y sólo cuando ninguna persona la puede usar (regla 174). Los que quedan en la zona letal vuelan y reaparecen en ~2,5 s.

## Rendimiento (obligatorio)
- PC de referencia: AMD Vega integrada, 1080p a 60 fps en `alto`. Celular gama media: 30-60 fps en `bajo`/`medio`.
- Presupuesto en `alto`, carrera completa: < 350 draw calls, < 900 mil triángulos. En `bajo`: < 150 y < 300 mil. Usar InstancedMesh, BatchedMesh o geometría fusionada por sector (~200 m) para que funcione el frustum culling. Nada de una malla por edificio.
- Cero asignaciones por cuadro en bucles calientes. Todo lo que explota se precrea y precompila: **ningún tirón al detonar**.
- `ctx.calidad` manda en densidad, sombras y distancia.

## Recursos
Los originales de `/assets` no se tocan: se convierten con guiones de `/herramientas` a `cliente/public/`. Obligatorio usar KayKit, Realistic Car Pack, Universal Animation Library y Universal Base Characters. Se pueden sumar recursos **solo CC0** (Poly Haven, ambientCG), texturas de 1K como máximo en webp/ktx2, registrando cada uno en `docs/CREDITOS.md`. Peso total de `cliente/public` por zona: objetivo < 25 MB. OpenStreetMap es ODbL: atribución visible en la pantalla de créditos.
Marcas reales: usar parodias o nombres ficticios. Nunca mandar datos personales a servicios externos; User-Agent genérico.

## Probar
- Servidor compartido ya levantado: `http://localhost:5199` (sin recarga automática). No levantes otro ni lo mates.
- Cada módulo tiene su página propia en `cliente/pruebas/<modulo>.html`, que pone `window.__listo = true` al estar lista.
- Capturas con GPU real: `node herramientas/captura.mjs <url> <salida.png> [opciones]` (ver encabezado). Tiene un candado: corre **una sola a la vez** en toda la máquina porque hay poca memoria. No abras navegadores por otro lado.
- **Mirá tus capturas con Read** y corregí. Que compile no alcanza. Capturas y descargas temporales van al scratchpad, no al proyecto.
- Guiones de prueba: que terminen en alrededor de un minuto. `npx tsc --noEmit -p cliente/tsconfig.json` sin errores en tus archivos.
- Importá los módulos locales sin extensión, salvo que tengan que correr también en Node.

## Ronda 2 (después de la prueba de Gustavo) — manda sobre lo anterior
Leer `docs/REGLAS.md`. Circuito nuevo: 8,95 km, 18 a 30 m de ancho, 23 curvas. Se corre en un solo sentido:
Huergo (largada) → Palacio Libertad → Bouchard/Luna Park → Buquebús → puente Grierson → Costanera norte → Macacha Güemes frente a Torre YPF → Puente de la Mujer → Alicia Moreau → puente Azucena Villaflor → Parque Mujeres Argentinas → carritos de la Costanera → cordón, escalinata y portón → pasarela peatonal sobre la laguna → Reserva Ecológica (tierra) → puentecito y paseo viejo → Brasil → Rosario Vera Peñaloza y su puente → Huergo.
Contrato de las trampas comunes (nivel 1):
- El jugador las activa entre 110 y 430 m antes. `t=0` es el disparo.
- **Aviso** de 0 a ~1,2 s: se ve qué va a caer y dónde (chispas, crujido, sombra, balizas, inclinación) sin peligro letal.
- La zona letal dura poco (≤ 1,2 s) y **nunca** cubre todo el ancho: queda siempre un carril libre de 9 m o más. Los restos sólidos que quedan ocupan como máximo la mitad.
- El humo sube y se corre a los costados: a los 1,5 s del estallido, la calzada y los autos se ven desde la cámara de juego a 150 m.

## Ronda 3 (segunda prueba de Gustavo) — manda sobre lo anterior
- Las trampas comunes tienen causa y dejan algo sólido: `Detonable.restos` (cajas `Obstaculo`). `carrera/logica.ts` las pasa a `pista.obstaculos` cuando `t >= desde` y las saca al rearmar; la física las choca y la IA las esquiva.
- Puntería (`carrera/logica.ts`): `ofertaDe(c, nivel)` da la trampa, el rival y cuánto queda (`justo`, `tarde`). Al disparar se sortea `Detonable.destino`: `pleno` (la IA del blanco va hacia `cita`), `esquiva` (al costado libre, lo cruza la onda) o `tarde` (sigue de largo). Las chances están en `PLENO`; `sincronizar` estira o acorta el aviso para que el golpe coincida.
- Música, explosiones, choques, fierros, vidrio y agua son grabaciones (`public/musica`, `public/sonidos`, armadas con `herramientas/sonidos.py`); si no cargan, suena un golpe grave sintetizado. **Nada de chapa sintética ni dos grabaciones enteras encimadas en un mismo golpe**: eso era lo que sonaba a juguete. Lo que se suma (`hondo`, `restos_*`) va abajo de 130 Hz o después del golpe. Licencias en `docs/CREDITOS.md`.
- El auto explota sólo por una trampa, por un golpe mientras está descontrolado por una onda (`tDescontrol`) o por dar de frente y rápido contra los restos de una trampa. Una pared sola nunca destruye.
- Energía: los valores mandan en `GANANCIA` y `CARGA_RIVAL` de `carrera/logica.ts` (al 24/12: derrape 0,36/s, rebufo 0,24/s, salto, esquive y destrozo 0,4, sobrepaso 0,2; rivales al 40 %).
- Pintura con brillo, no espejo. Vidrieras sin destellos.

## SÚPER que cambian la pista (ronda 5)
- `DefRutaAlterna.sobre` crea un ramal dentro de otra ruta (la bodega cuelga de la cubierta) y `propios` marca los tramos que dibuja el módulo de efectos (adentro de la torre, el barco); ahí el mundo no pone piso, barandas ni faroles.
- `DefDetonador.ruta` ata una trampa a una ruta: `Detonable.s` se mide sobre ella y solo se ofrece cuando `Taller.armadas` la habilita. Para distancias usar siempre `pista.falta(...)` y `pista.carril(id)`.
- `Detonable.golpeEn`: segundo del impacto. El video (`datos/planos.ts`) termina antes; `LogicaCarrera` sacude a todos los autos y avisa con `Salidas.golpe`, y `Partida.impacto` pone temblor, desenfoque, polvo, sonido y vibración.
- Música: `audio.emocion(n, tapada)` cada cuadro y `audio.caida()` en el impacto. La percusión sale de `percutir(bpm)` y va enganchada al `ritmo` medido de cada tema (`musica.ts`); al agregar un tema hay que medir `bpm` y `fase`, o poner `ritmo: null`.
- Si cambian las rutas: `node herramientas/mundo_mapa.mjs` para despejar edificios. Para ver una súper cuadro por cuadro: `node herramientas/filmar.mjs` (ver encabezado; de a uno o dos a la vez).

## Ronda 6 — manda sobre lo anterior (vale para TODOS los circuitos que vengan)
- **Toda súper cumple cuatro cosas**: cambia ~1/5 de la vuelta; el video (`datos/planos.ts`) lo ven todos en el mismo instante, la active quien la active; alcance común para todas (`impactar()` y `IMPACTO` en `detonadores/base.ts`, regla 125: 110 m alrededor del golpe, la calle que se parte hasta 260 m y los primeros 150 m desde el desvío; más lejos, sólo sacudón) que destruye a todos menos a quien la activó; y el ícono de la zona se sigue pasando antes y después. En la carrera online el servidor manda un solo "súper activada" y cada cliente arranca el video con ese mensaje.
- **El Bajo** (`mundo/bajo.ts`): trinchera, tránsito de camiones y túnel por debajo del dique 2. Existe desde la largada; `romper(true)` saca el parapeto y los camiones de la mano que se corre. El agua se recorta con `SECO` y el suelo con `huecosBajo`. `Ruta.fondo` es la altura más baja de la ruta: por debajo de eso el auto se da por caído.
- La ruta tiene que cruzar el muro de la trinchera ANTES de bajar de y = 0, y aterrizar ya entre los dos muros (`ejeBajo(z)` ± 17 m).
- **Lo que choca es lo que queda**: el barco usa la misma malla amarrado, en el video y como pista. Nada de cambiar un modelo por otro.
- **Barridos**: `Detonable.barre` dice de qué lado queda libre al final; el efecto llama a `barrido(...)` y los peligros siguen al objeto. No llevan carteles de flecha.
- **Segunda explosión**: `repetible` más `recargar()`. La primera deja el fuego prendido; la siguiente revienta en el lugar, sin volver a saltar.
- **Choques**: `audio.choque(m/s, x, y, z, propio)` elige UNA grabación según la velocidad: leve (hasta 5 m/s), medio (hasta 14) o fuerte. Desde 7 m/s `capas` agrega el grave en el mismo instante y, 0,13 s después o más, lo que cae según `contra` (tabla `CONTRA`). `VARIADOS`: a qué sonidos se les corre el color en cada uso.
- **Pruebas**: `prueba-carrera.mjs` se corre con `SEM=10` (con 5 el puesto medio baila ±0,5 y puede dar falla falsa). `prueba-modos.mjs` recorre los tres modos con todos los autos.
- **Eliminación**: primera salida a los 60 s en fácil, 45 en media y 40 en difícil; el servidor usa la misma cuenta.
- **Rivales**: salen de modelos de velocidad parecida a la del auto elegido (`autosRivales`).
- **Fluidez**: medir con la máquina fría y sin otras pruebas corriendo; a 88 °C la placa integrada baja sola a 10 cuadros por segundo.

## Ronda 7 — manda sobre lo anterior (reglas 33 a 38)
- **Señales (`mundo/calzada.ts`)**: cada súper tiene un `Cambio` con dos capas, `viejo` y `nuevo`. Todo lo que marca el camino (bordes, paneles, flechas, líneas, avisos de freno) va en una de las dos, nunca suelto en la escena. `mundo.marcar(id, si)` las cambia en el instante del impacto; `reiniciar` las devuelve.
- **Calle vieja (`nucleo/pista.ts`)**: cada corte guarda `ini` y `fin` (todo el tramo reemplazado) y ese tramo deja de contar como pista, salvo para el auto que quedó adentro.
- **Huecos**: `DefRutaAlterna.labio` son pares de distancias donde el piso SE VE roto, pero se pasa rodando: el que va rápido salta y el que va lento cruza. Reemplaza a `vacios` en `bajo` y `cubierta`: ahí nadie se cae.
- **Accidente (`detonadores/carguero.ts`, `desastre()` y `fuegos()`)**: lo que cae queda roto, con fuego y escombros, sobre todo en la entrada. `pisa()` evita que algo quede sobre la calzada.
- **Agujeros de verdad** (`DefRutaAlterna.pozos`): `{ de, a, izq, der }` en metros de la ruta y costado. El que cae muere y reaparece del lado con piso; los rivales los esquivan (`ia.ts`) y la pantalla avisa (`FALTA EL PISO`). Siempre tienen que quedar 7 m libres de un lado. El quinto valor de un punto (`[x, z, ancho, radio, alto, inclinación]`) ladea el piso y empuja el auto para ese lado.
- **Camino sin calle marcada**: `flechaLuz` y `estacas` en `mundo/balizas.ts` (regla 209).
- **Herramientas**: `node herramientas/prueba-rutas.mjs` maneja mal a propósito por cada ruta nueva y falla si alguien se cae, se traba o la calle vieja sigue abierta. `node herramientas/mirar-ruta.mjs <torre|carguero|torre+carguero|nada> <prefijo> <ruta:s,...> [--noche] [--arriba]` saca fotos (necesita el servidor en el 5199).

- **Aviso de trampa (HUD)**: dibujo de la calzada con la mano libre en verde y texto "DERECHA LIBRE". Nunca flechas: contradecían a la curva.

- **Choque contra la pared**: `audio.choque(ms, x, y, z, propio, roce)`; `roce` (m/s a lo largo del muro) viene en el evento `golpe` de `fisica.ts` y elige los sonidos `pared_*` en vez de `choque_*`. `rozar` agrega el raspón que sigue. La escena `pared` de `cliente/pruebas/audio.html` lo mezcla con motor y música.
- **Lugar y piso** (`datos/sonido.ts`): `TECHOS` y `PISOS` por circuito, de punto a punto; `Oidos` dice en cada cuadro qué se pisa, bajo qué techo y de qué es el borde. `audio/eco.ts` fabrica el eco (galpón, túnel, sala) y lo desconecta afuera. `SUELOS` en `audio.ts`: cuánto queda del asfalto y qué bucle suena. Para revisar: `cliente/pruebas/audio.html` tiene piso, techo y choque a elección.
- Las grabaciones se piden recién con el audio abierto: si se pidieran antes del primer toque, quedarían los sintéticos toda la partida.

### Rivales (ronda 7, reglas 35 a 37)
- **A quién atacan** (`autos/ia.ts`): cada rival sortea antes del ataque si va contra una persona (`FOCO` = 70 %) y espera a que se dé; si no la tiene a tiro (no está entre 60 m atrás y 330 m adelante de él), va por los otros. `reparto` corrige el sorteo con lo que pasó de verdad. `RESPIRA`: segundos entre dos trampas contra la misma persona, sumando a todos los rivales.
- **En línea**, persona es el jugador y todo auto remoto sin `Corredor.bot`: `Enlace.poblar` marca `bot` en los autos que maneja la máquina de otro. `LogicaCarrera.personas()` los da.
- **SÚPER adelante** (`carrera/logica.ts`): `superALaVista` calcula dónde va a estar la persona cuando termina el video (con `golpeEn`). Si la tira un rival usa `superAdelante`: a la vista de una persona por lo menos y ninguna pegada al desvío ni adentro del tramo que se corta; tampoco mientras pasa por una trampa o sus restos. Dos pilotos por carrera (`ahorra`) juntan las tres cargas para eso.
- **A tiempo** (regla 200): `recorre()` calcula cuánto va a andar cada auto con las curvas que le quedan, no a fondo. El jugador puede pedirla antes: queda armada (`pedirSuper`, `armadas`) y sale sola para pegar cerca de 2 s antes de que llegue (`LLEGADA`). Si la tira la máquina, nunca mata a una persona que todavía no pasó el desvío (`deMaquina`). Los rivales no frenan por una SÚPER: si frenan, se salvan todos. Se mide con `LLENA=1 CIRC=<circuito> node herramientas/prueba-impacto.mjs`.
- **Sin tirones al cambiar la pista**: los recorridos de cada desvío se resuelven al cargar (`prepararLineas`) y las combinaciones sólo se repasan en los empalmes; los rivales replanifican de a uno por cuadro (`turno`). `muestra_fuera` en `calzada.ts` prepara al cargar el material de la calle cortada.
- **SÚPER primero para las personas** (regla 174): `LEJOS_PROPIA` es desde cuántos metros se le ofrece al jugador; `esDeUnaPersona` frena a los rivales mientras alguien la tenga lista o le quede otra vuelta. Si una SÚPER dura poco tiempo ofrecida, se le ajusta `propia` en el circuito.
- **Cosas que vuelan** (regla 175): `mundo/rompibles-tipos.ts` y `rompibles.ts` (mesas, butacas, asientos, valijas, carritos…); `mundo/sueltos.ts` las siembra a lo largo de un tramo (`orilla`: sólo contra los bordes). Van únicamente donde Gustavo lo pidió. Los interiores que apagan la ciudad (Pacífico, Colón) dejan afuera de la poda a las mallas `rompibles`.
- **Superficies** (cuarto valor del material): .024 es piedra en sillares; .03 granito; .06 hojas; .09 madera.
- **Nadie se escapa** (regla 55, `autos/ia.ts`): `RITMO` acomoda al pelotón junto y algo adelante de la persona; `FUGA` hace aflojar de a poco al que pasa los 100 a 135 m de ventaja (2 a 3 s), y cerca de la meta lo suelta en las dificultades altas. El anticipo mira también si se está despegando (la persona chocó). El progreso cuenta también lo que se corre un auto al reaparecer: si no, puesto y lugar real se separan.
- **Autos**: `autosRivales` prepara a los modelos inferiores hasta el 97,5 % del auto del jugador.
- `node herramientas/carrera-real.mjs <carpeta>` corre una carrera completa en el juego, anota cada trampa, los cuadros por segundo y los errores, y saca fotos.
- `prueba-carrera.mjs` controla el reparto y la ubicación de cada súper. `PROC=2` limita los procesos.

## Fase 2 · Pilotos y podio
- `herramientas/pilotos.mjs` hornea cuerpos, peinados y clips a `modelos/pilotos.{json,bin}` y `texturas/pilotos/`. Los originales vienen en ropa interior: acá se convierten en buzo, guantes y botas; nunca mostrar la malla original.
- `pilotos/aspectos.ts` (puro): 8 pilotos, 10 rivales por nombre y el código de 8 letras (`m1220000`) que va en `ConfigCarrera.piloto` y por la red. `decodificar` acepta cualquier texto y devuelve algo válido. No cambiar el orden de las listas: los códigos guardados son índices (agregar siempre al final).
- `pilotos/piloto.ts`: `await cargarPilotos()` una vez, `new PilotoVisual(aspecto, {apodo, numero})`, `poner(gesto, fundido)`, `actualizar(dt)`, `liberar()`. El buzo lo dibuja `telas.ts` con la posición en reposo.
- `carrera/podio.ts`: escena aparte con una foto en cubo de la ciudad. `preparar()` reparte el trabajo en cuadros durante la vuelta de honor; si no llega, van directo los resultados. **Cada circuito nuevo necesita su lugar en `LUGARES`** (x, y, z, dirección) y su cartel; sin eso usa la largada.
- Probar: `herramientas/prueba-pilotos.mjs`, fotos con `herramientas/mirar-podio.mjs`, personajes sueltos en `/pruebas/pilotos.html?q=nico,Tano&g=copa&cam=cara`.

## Costanera (tercera pista)
- **Motivo y secuelas de una SÚPER** (reglas 213, 216 y 218): `retraso(s)` + `previa` en `detonadores/base.ts` para lo que la causa (modelos en `causas.ts`); `secuelas` (`sigue.ts`) para lo que se sigue rompiendo según por dónde va la cámara. Es sólo de cada máquina: no viaja por la red. `partida.portones()` pregunta `tropezar()` y frena al que se lleva algo puesto. Lo usan las seis viejas; el subte que anda está en `subte_tren.ts` y los camiones del Bajo en `bajo_choque.ts`.
- SÚPER que dejan un camino con lo que se cayó: heredar de `Rampa` (`efectos/detonadores/rampa.ts`): `calleRota`, `tablero`, `apoyos`, `pieza` (modelos del mundo) y `sellar()` al final del constructor en lugar de `pose(0)`.
- Lo que se cae va en `o.cae.<nombre>` (`mundo.ts`, tabla `CAE`); `enlace.caido` dice qué rutas ya se abrieron para frenar animaciones (los trenes).
- Recorrido y trampas: `datos/pistas/costanera.mjs` → `herramientas/armar-circuito.mjs costanera`; mapa: `herramientas/mundo_mapa.mjs costanera_lagos` (volver a correrlo si cambia el recorrido).
- Desvíos: `costanera/desvio.ts` corta la calle real con vallas, conos, tránsito y cartel; sirve para cualquier esquina. Puertas (`datos/puertas.ts`): vidrio, reja, tablas y `molinete`, que vuela entero.
- Superficies de `Mat[3]` por debajo de .1: .03 granito, .06 hojas de cerco, .09 madera. Pisos con relieve propio en `costanera/pisos.ts`: arena, granza, tablas, laja.
- Reflejo del Planetario: se calcula en el sombreador del agua (`terreno.ts`, `uCupula`) sin dibujar nada de más; se apaga cuando la SÚPER tira la cúpula.
- Puertas rompibles: sólo se dibujan las de las entradas a menos de 170 m. Pieza grande y plana de una SÚPER hecha con `cuadro` (dos caras): marcarla `userData.sinSombra`, si no su propia sombra la llena de rayas.
- `mirar-lugar.mjs --peso` dice qué es lo que más triángulos lleva en cada toma.
- `herramientas/buscar-puesto.mjs` prueba muchos lugares para una trampa contra el contrato y dice cuáles sirven.
- Lámina del barrio: `herramientas/lamina-barrio.mjs` hornea `barrio.webp` (y la de 1024 para gráficos bajos); `costanera/lamina.ts` da las zonas. Alfa 0 recorta y un alfa intermedio marca lo que se prende de noche.
- Muro bajo de hormigón: borde `murito` en los suelos de la zona. Viaducto: donde la ruta `illia` va alta no lleva vereda ni faldón, el piso es el de la autopista.
- Súper `autopista_cae`: `efectos/detonadores/autopista.ts` baja las losas de a tramos de 14 m hasta apoyar justo sobre la ruta nueva.
- Vueltas de siempre por circuito: `vueltasDe` en `interfaz/temporadas.ts` (acá, una).

## Barricadas, divisiones y piezas comunes
- Barricadas de atajo: `barricadas(pista)` en `datos/puertas.ts` las pone solas en la entrada de cada atajo; se dibujan y rompen en `efectos/puertas.ts`.
- Divisiones: `Ruta.boca` y `Ruta.trompas` (`nucleo/pista.ts`) redondean la punta entre dos caminos; `calzada.ts` le pone el amortiguador.
- `mundo/leon.ts` (leones), `mundo/seto.ts` (`seto` con volumen y `florcita`). Las hojas del cerco son la superficie .07 de `materiales.ts`; pegar hojitas sueltas parecía papel.
- Piso 16 de `calzada.ts`: lajas claras con pétalos (Plaza San Martín).
- `nueve/plaza_congreso.ts`: `VANOS` tiene que coincidir con las rejas del Congreso de `datos/puertas.ts`.
- `rompibles.ts`: lo liviano casi no frena ni sacude (regla 186).

## Sumar una zona
1. Trazar la ruta en `datos/circuitos.ts` (el plano sale de `herramientas/mapa.mjs`; el del juego, de `herramientas/plano-pista.mjs`) y generar el mapa: `node herramientas/mundo_mapa.mjs <circuito>`.
2. En `mundo/zona.ts`, una `Zona` nueva: temas por tramo de vuelta (`inicios`), horizonte, árboles, publicidad, señales y si hay agua. Lo común (`calzada`, `edificios`, `utileria`, `terreno`) lee `Z`; no se escribe nada de una zona ahí adentro.
3. Los lugares famosos van en `mundo/<zona>/`, un archivo por lugar que devuelve una `Obra` y declara en `propios` los edificios del mapa que reemplaza (ver `mundo/nueve/`). Las piezas de arquitectura (columnas, cúpulas, balaustradas, estatuas ecuestres, letreros) están en `mundo/nueve/piezas.ts`.
4. Nombres de lugares para los menús y el podio: `interfaz/lugares.ts` y `carrera/podio.ts`. Si por una ruta alternativa el emblema tiene que salir en otro punto, va en `porRuta`.
5. Trampas: `node cliente/pruebas/efectos-contrato.mjs <circuito>` controla que avisen, dejen carril libre y no estén a la salida de una curva. Fotos: `herramientas/mirar-trampa.mjs` y `herramientas/mirar-lugar.mjs`. Las del Centro tienen lámina propia (`matCentro`), que se pinta solo si la pista las usa.
6. Pruebas sin gráficos con `CIRC=<circuito>`: `prueba-carrera`, `prueba-modos`, `prueba-fisica`, `golpes-ia`.

## SÚPER sobre un edificio famoso (`efectos/detonadores/icono.ts`)
- **Se cae el modelo de verdad.** El lugar construye lo que se derrumba en `o.cae.<clave>` (no en `o.solido`); el mundo marca esas mallas con `userData.cae` y el detonador las corta con planos, anima los pedazos y los deja tirados. Clases: `Vertical` (una torre que cae entera) e `Icono` (derrumbe libre).
- **Interior que se atraviesa sin pista**: `propios` en la ruta (circuitos.ts) saca el piso y los bordes de `calzada.ts` en ese tramo y los dibuja el lugar. Ejemplo completo: `mundo/nueve/retiro_adentro.ts`. Señales para un camino sin calle: `mundo/balizas.ts` (`flechaLuz`, `pilarRoto`). Alambrado general: `mundo/alambrado.ts` (fijo) y puerta de tipo `alambre` en `datos/puertas.ts` (el paño que vuela).
- **Alcance de una súper**: `cuantosAgarra` (`carrera/logica.ts`) predice a cuántos destroza; lo usan la máquina para decidir y el cartel del jugador. Se mide con `prueba-impacto.mjs`.
- **Lo que recién existe con la súper** (el subte, el interior de una estación) va en los sectores `nace` de `mundo/mundo.ts`: se dibuja solo desde el golpe. Lo que se ve de cerca y depende del derrumbe va en `ruina`, adentro del detonador.
- `afuera()` y `pisa()` garantizan que ningún pedazo quede sobre el camino nuevo. `hoyo` avisa dónde se abrió el piso, para que los cascotes sueltos caigan hasta el fondo en vez de quedar flotando.
- En `mundo/mundo.ts`, `CAE` une cada ruta nueva con lo que se cae. La cámara de cada una va en `datos/planos.ts` con el id del detonador (los ids no se repiten entre circuitos).
- Pisos por tramo: `zona.ts` → `suelos: [desde, hasta, tipo, borde]` con puntos `[x, z]`. Tipos 9 polvo de ladrillo, 10 andén con rieles, 11 mármol en damero, 12 granito, 13 plataforma de tren con franja amarilla; bordes `seto`, `anden`, `marmol`, `balaustrada`. Los dibuja `calzada.ts`.
- Relieve: la altura de la pista va en el recorrido y el terreno la acompaña con `barranca(x, z)` (`mundo/nueve/barranca.ts`). En los lugares, las distancias salen siempre de `pista.sDe(x, z)`: un número fijo se rompe al cambiar el trazado.
- Interiores que se recorren: `nueve/pacifico.ts` (camino principal, bajo tierra; su hueco en el terreno es `huecosPacifico`), `nueve/colon_adentro.ts` y `nueve/rosada_adentro.ts` (aparecen con su SÚPER). Cada uno se dibuja solo de cerca y, estando adentro, la ciudad no. La Casa Rosada es larga y va en cuatro tandas que `icono.ts` prende según dónde está la cámara; adentro del juego mide 36 m más que la real (`ROSADA.HONDO`).
- Cosas vivas: `nueve/trenvivo.ts` (el tren que arranca al lado), `nueve/manifestacion.ts` (Congreso) y los colores del Obelisco en `nueve/avenida.ts`.
- Locales: `nueve/locales.ts` arma negocios con vidriera, fondo y mercadería; `nueve/hamburguesa.ts` es la de la W. Las texturas propias de cada lugar se hornean con `herramientas/lamina*.mjs` a `public/texturas/lugares/` (una lámina por lugar, con versión de 1024 para gráficos bajos).
- **Carga** (regla 56): lo caro casi nunca es dibujar sino buscar en la pista. `pista.sDe` y `cercana` recorren el trazado: antes de llamarlos en un bucle de edificios, filtrar por distancia al lugar. Un bucle sin filtro llegó a costar 33 de los 55 segundos. Los sombreadores se compilan **una sola vez**, en `crearEspectaculo`, cuando ya están las luces de las explosiones y con el destino del posproceso: agregar una luz después, o compilar contra la pantalla, los rehace todos (eran 177, son 83).
- Rompibles (`mundo/rompibles.ts`): mesas y puestos sin choque duro; saltan, frenan un poco y vuelven cuando te alejás. Sirven para cualquier mapa; los que se ponen con una ruta aparecen recién cuando su SÚPER la abre. El atajo de la vereda es la ruta `vereda` (`abierta: true`); `herramientas/prueba-atajo.mjs` mide cuánto conviene.
- Puertas de vidrio (`efectos/puertas.ts`): hojas que vuelan al cruzarlas y quedan tiradas. Para sumar una entrada alcanza un renglón en `datos/puertas.ts` (punto, cantidad y medida de hojas); el marco de alrededor lo modela el lugar. `herramientas/mirar-puertas.mjs` saca la secuencia cuadro a cuadro. También paredes de `madera` o `ladrillo` (`de`), con pedazos que ya faltan (`faltan`), y giradas respecto del camino (`mira`).
- Pared (`fisica.ts`, `APOYO`): regla 50. `tManiobra` dice si venía frenando o derrapando y `apoyado` cuánto hace que está pegado.
- Interfaz de carrera: `interfaz/minimapa.ts` y `interfaz/acciones.ts` (qué estás haciendo, puntos y la estela de neón a la barra; 1000 puntos = 1 barra). Letra de los carteles: Bangers (licencia OFL, `public/fuentes/`).
- Puntos (`carrera/logica.ts`, `GANANCIA`): derrape, rebufo, salto, esquive, destrozo, sobrepaso y `pelo` (zafar por poco de una trampa). Si se toca, volver a correr prueba-carrera: también cambia cuánto atacan los rivales. Con menos carga la persona remonta menos: se compensa con `holgura`, `apuro` y `sinMeta` de cada circuito, y `RITMO.sinMeta` en `ia.ts` (eliminación). El servidor acredita hasta `energiaPorSegundo` y `energiaDeGolpe` (`servidor/salas.mjs`): si se sube `GANANCIA`, subirlos también.
- Checkpoints: `CHECKPOINTS = 6`, repartidos parejo entre largada y meta; el HUD muestra número y diferencia con el de adelante o el de atrás. En eliminación no hay.
- Cuando se mueve la calle principal, revisar el último punto de cada ruta que vuelve ahí: si no coinciden, los autos se traban y `prueba-rutas` no lo detecta (`prueba-carrera` sí: se dispara el tiempo).
- También de madera (`de: 'madera'`, con `filas`) y sobre una ruta que abre una SÚPER (`ruta`): la pared del fondo del Colón. Sólo se ven con la ruta abierta.
- Piso que se rompe con una SÚPER (regla 108): `calzada.ts` separa en `tapa_*` el asfalto que está arriba de cada hueco de `huecosSubte` y `terreno.ts` hace lo mismo con `suelo_tapa`; se esconden en el golpe. Las losas, los taludes y el escombro los pone `nueve/crater.ts`; las losas partidas y los bloques rotos son generales (`mundo/ruina.ts`) y sirven para cualquier lugar derrumbado (reglas 111 a 114), igual que `reboque` (paño de pared con el revoque roto en dos capas, regla 120). La calzada no se dibuja en los tramos `propios` de la ruta. Las marcas de quemado no se dibujan sobre el agujero (`marcas.agujerear`).
- Rutas bajo tierra: por debajo de y = -0,9 el mundo no dibuja calzada ni barreras; las pone el lugar (`mundo/nueve/subte.ts`).
- Fotos: `node herramientas/mirar-super.mjs <circuito> <prefijo> <id> t1.5 r120 'x,y,z>tx,ty,tz@fov' [--desglose]`.

## Datos de circuito que ajustan el juego
- `vista: [mín, máx]` en una SÚPER: metros que pueden faltar hasta el desvío cuando golpea. Se elige para que el derrumbe quede de frente; `prueba-carrera` cuenta cuántas quedaron de cara a la persona y falla si alguna no.
- `holgura` en el circuito: cuántos metros menos adelante se acomodan los rivales. Solo hace falta en una vuelta muy larga de una sola pasada.
- `prueba-paredes` falla también si algo quedó metido en la calzada. Hay que correrla con cada SÚPER después de sumar objetos: las rutas nuevas pasan por donde antes no había calle.

## Los dos manejos
`autos/dinamica.ts` tiene el nuevo y `ponerManejo()` elige; `fisica.ts` pregunta `manejoNuevo()` donde cambian. La IA usa las mismas funciones (`agarreLateral`, `giroMaximo`, `frenada`, `volanteDerrape`), así que cambia sola. En línea se corre siempre con el nuevo. Detalle en [MANEJO.md](MANEJO.md).

## Costados de Puerto Madero
- `mundo/docks.ts` (frente de los docks, UCA, verde de Huergo y de la Costanera norte) y `mundo/bulevar.ts` (Macacha Güemes) se suman en `mundo.ts`. El tema `dique` de `tramos.ts` es la utilería prolija de esa zona.
- El mapa se genera con `herramientas/mundo_mapa.mjs`. `u: 1` en un edificio quiere decir que es uno solo de verdad: `partir()` no lo divide. El mismo programa baja los volúmenes que quedan flotando y agrega las plazas.

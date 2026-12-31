# Protocolo de red

WebSocket en `/ws` (en desarrollo, Vite lo redirige de 5180 a 8180). Control en JSON (`{tipo, ...}`), estado de autos en binario. Código: `servidor/salas.mjs`, `cliente/src/red/red.ts` y, compartido por los dos, `cliente/src/red/codec.ts`. Si cambia el formato, subir `VERSION` (va por la 2).

## Principios
- El servidor es la autoridad de: sala, reloj, largada, energía gastada, detonaciones, eliminaciones, llegadas y resultados.
- Cada cliente simula **su** auto; el anfitrión simula además los bots. Si el anfitrión se cae o deja de transmitir 3 s (pestaña en segundo plano), pasa a otro (`anfitrion`).
- Todas las horas son ms del reloj del servidor: `red.ahora()` (ajuste tipo NTP, se queda con el ping más corto).

## Cliente → servidor
| tipo | campos | notas |
|---|---|---|
| `hola` | `version, nombre, token?` | primero siempre, antes de 5 s. `token` retoma la sesión |
| `ping` | `t` | responde `pong {t, s}` |
| `nombre` | `nombre` | fuera de sala |
| `listar` / `rapida` / `salir` | `config?` en `rapida` | `rapida` entra a la pública con más gente o crea una |
| `crear` | `publica, config, codigo?` | `codigo` elegido: 4 a 10 letras o números; sin él lo inventa el servidor. `config: {circuito, modo, vueltas 1..5, horario, dificultad 0..1, bots}` |
| `unirse` | `codigo` | los inventados son 5 letras sin vocales ni I/L/O/V; 10 errores por minuto y por conexión a internet |
| `auto` | `auto, color, piloto` | |
| `listo` | `listo` | con 2 o más y todos listos larga sola en 5 s |
| `config` | `config, publica?` | anfitrión |
| `iniciar` | `bots?: [{nombre, auto, color, piloto}]` | anfitrión |
| `cargado` | | terminó de cargar el mundo |
| `detonar` | `id, slot, energia, blanco?, destino?` | `slot` propio, o de un bot si es anfitrión. Quien la pide decide a quién va y cómo le va (`pleno`, `esquiva`, `tarde`): así todos ven lo mismo |
| `destrozo` | `slot, autor` | lo avisa la máquina del que explotó; el servidor le anota el destrozo al autor |
| `voz` | `nivel` | 0 sin voz, 1 escucha, 2 micrófono abierto; se ve en `sala.jugadores[].voz` |
| `senal` | `para, datos` | presentación de la voz entre dos personas de la sala: el servidor la pasa sin mirarla, sólo si las dos tienen voz |
| `hielo` | | pide los servidores para conectar la voz |
| `oculto` | `oculto` | pestaña en segundo plano: si era anfitrión, los bots pasan a otro |

## Servidor → cliente
`bienvenida, pong, error {codigo}, sala, salas, fuera, preparar, largada {en}, detonacion {id, slot, nivel, t, energia, vez, blanco?, destino?}, detonacion_no {id, slot, motivo}, rearmada {id}, destrozo {slot, autor}, eliminado {slot, puesto, quedan, t, proxima}, llegada {slot, tiempo, puesto}, cierre {en}, resultados {filas}, anfitrion {id, slot}, caida {id, slot, hasta}, regreso {id, slot}, abandono {slot}, senal {de, datos}, hielo {servidores}`. Los tipos exactos están en `EventosRed` (`red.ts`).

Secuencia: `iniciar` → `preparar` → cada uno carga y manda `cargado` (tope 60 s) → `largada` (4 s de cuenta) → estados → `llegada`… → `cierre` (30 s desde el primero) → `resultados` → la sala vuelve a `espera`.

## Estados (binario, little endian, 20 Hz)
Cliente: `[1][n][u32 t]` + n × 43 bytes. Servidor: `[2][n][u32 t]` + n × (`u16 edad` + 43 bytes); la hora de cada muestra es `t - edad`. A cada uno le llegan todos menos los autos que él simula.

| byte | campo | byte | campo |
|---|---|---|---|
| 0 | u8 slot | 24-25 | u8 derrapando, rebufo |
| 1 | u8 banderas: 1 en piso, 2 destruido, 4 invulnerable | 26-27 | u8 freno, i8 aceleración |
| 2, 5 | i24 x, z (cm) | 28 | u8 ruta (índice en `preparar.rutas`) |
| 8 | i16 y (cm) | 29, 32 | u24 s, sPrincipal (cm) |
| 10, 12, 14 | i16 rumbo, cabeceo, rolido (rad × 10⁴) | 35 | i16 lateral (cm) |
| 16, 18, 20 | i16 vx, vy, vz (cm/s) | 37 | i32 progreso (dm) desde la largada |
| 22-23 | i8 velRumbo × 12, dirección × 127 | 41-42 | u8 energía × 80, destruido × 25 |

Con 8 autos: unos 6,5 KB/s de bajada por jugador.

## Arbitraje
- **Detonación**: existe, no se usó, el auto es de quien la pide y está en carrera, alcanza la energía, está entre 150 m atrás y 900 m adelante (1.900 una SÚPER), una SÚPER por rival de la máquina (las personas, las que puedan cargar) y no dos en menos de 10 s. Gana el primero que llega; se difunde a todos, incluido el que la pidió. Nadie la dispara antes de recibirla.
- **Rearmado**: una trampa común vuelve a servir a los 25 s si no hay ninguna persona cerca (420 m antes, 260 m después). Las SÚPER, nunca.
- **Energía**: las personas largan con dos cargas y los rivales con ninguna, igual en el cliente y en el servidor. el cliente informa la suya y el servidor acredita sólo aumentos creíbles (1 carga/s, 1,5 de golpe); los gastos los descuenta él.
- **Progreso**: limitado a 200 m/s; antes de largar no puede ser positivo. La llegada se interpola entre muestras.
- **Eliminación**: cada 20 s sale el de menor progreso.

## Límites
Mensaje de hasta 8 KB, 20 textos/s y 30 binarios/s (con ráfaga), 64 conexiones por IP, 6 salas (`RYE_MAX_SALAS`), 2 por IP (`RYE_SALAS_POR_IP`; en la red de la casa no cuenta), 15 minutos sin uso y la sala se cierra (`fuera {motivo: 'dormida'}`), 60 faltas = desconexión (1008). Reconexión: 15 s guardando el lugar; después, `abandono`.

## Voz
`cliente/src/red/voz.ts`. El sonido va directo entre navegadores (WebRTC): por el servidor pasan sólo los mensajes para presentarse.
- Dos personas se conectan cuando las dos tienen voz y al menos una abrió el micrófono. Llama la del `id` menor. Quien no tiene micrófono escucha igual.
- Cada llamada lleva un número (`k`): lo que llega de una anterior se descarta. Si algo se pierde, se reintenta 4 veces.
- `hielo` devuelve lista vacía salvo que el servidor tenga `RYE_TURN_ID` y `RYE_TURN_CLAVE` (puente de Cloudflare); vacía = se usan servidores públicos.

## Lista de salas y servidor aparte
- `GET /api/salas` → `{activas, max, salas: [{codigo, publica, estado, anfitrion, jugadores, max, config}]}`: todas las prendidas. En las que son con código, `codigo` va en `null`. La pantalla Online la pide cada 5 s.
- El juego usa las salas de su misma dirección, salvo que se compile con `VITE_SERVIDOR=https://…`. El servidor acepta sólo las páginas de `RYE_ORIGENES` (vacío = cualquiera). Publicación: `docs/PUBLICAR.md`.

## Del lado del juego
- `cliente/src/red/enlace.ts` une la red con `LogicaCarrera` (sin gráficos, se prueba en Node). Llegadas, eliminaciones y resultados los da solamente el servidor.
- El tiempo es de todos: en línea no hay cámara lenta ni pausa. Una máquina lenta o una pestaña dormida se pone al día con pasos de 0,05 s.
- El que termina da la vuelta de honor y después mira a los que siguen, hasta `resultados`; ahí van el podio, la tabla y la vuelta a la sala.
- Recargar la página en plena carrera devuelve al mismo auto (la sesión queda en `sessionStorage`).
- En `localhost`, `/api/direcciones` da la dirección de la red de la casa para armar la invitación `http://IP:puerto/?sala=CÓDIGO`. Sólo le contesta a la propia máquina.

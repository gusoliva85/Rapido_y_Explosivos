# Tigre y el Puerto de Frutos

Circuito `tigre_delta`, 10,56 km por vuelta, **dos vueltas** (unos 8 minutos). Primera versión: 1/1/2027, falta que Gustavo la pruebe. Trazado en `datos/pistas/tigre.mjs`, lugares en `cliente/src/mundo/tigre/`, SÚPER en `cliente/src/efectos/detonadores/tigre.ts`.

![Plano](tigre.png)

## Recorrido (metros desde la largada)
| m | Lugar | Cómo se pasa |
|---|---|---|
| 0 | Paseo de las Banderas | por Ubieto, entre los mástiles |
| 490 | Estación Tigre | vidrio del frente, hall, molinetes y andenes; se sale por el paso a nivel |
| 1220 | Cazón y Walicho | la M dada vuelta (regla 222) en la rotonda |
| 1880 | Puente Sacriste y los bares de Libertador | |
| 2480 | Liniers, costeando el Reconquista | |
| 3820 | Museo de Arte | por el jardín y abajo de la galería de columnas |
| 4090 | Paseo Victorica | clubes de remo |
| 5810 | Estación Fluvial | se cruza el río por arriba de las lanchas |
| 6530 | Parque de la Kosta | arco, kermese y montaña rusa |
| 6910 | El casino | por adentro: entra por el castillo, sale por la torre redonda |
| 7330 | Puerto de Frutos | portón, feria, las dársenas y la escalinata |
| 9160 | Plaza San Martín y Túnel Bicentenario | por abajo del tren |
| 9730 | Dardo Rocha | vuelta a las banderas |

## SÚPER
- **Tren de Tigre**: no frena, revienta el hall, tira la torre del reloj y un coche pasa volando por arriba del camino nuevo. Abre `playa_tren` (entre los vagones).
- **Vuelta al mundo**: el carrito de la montaña rusa se sale y le pega al eje; la rueda se suelta, cruza el parque rodando y termina en el agua. Abre `rueda`.
- **Lancha almacén**: entra a la dársena sin frenar, trepa la escalinata, da la vuelta en el aire y cae con toda la mercadería. Abre `almacen`.

## Decisiones
- El orden de lugares siguió las calles reales; las entradas a estación, parque, casino y puerto son las verdaderas.
- A una vuelta, la del tren no se podía tirar nunca en carrera (queda al principio, sin barra). Por eso son dos.
- Es enroscada y los rivales no pierden en las curvas: `holgura`, `apuro` y `bravura` (nuevo) la emparejan con las otras.
- El interior del casino y los clubes de remo son interpretaciones: no hay planos públicos para copiarlos pieza por pieza.

## Lo que pidió Gustavo (1/1/2027)
Se hace apenas esté subido lo anterior; la primera versión terminada se sube a Git sin esperar el visto bueno y él la mira después.

Recorrido, en el orden en que lo contó:
1. Estación de Tigre (la más grande) y la parte del tren: que se pase por ahí.
2. Cerca de la estación, la zona con **muchas banderas enormes**: "es muy importante".
3. Un McDonald's: la M va al revés, como una W, para no usar la marca.
4. El puente que cruza al otro lado, donde hay muchos bares; se recorre y se vuelve.
5. La parte de los clubes de remo: el nombre no importa, hay muchos lugares vistosos.
6. Por ahí se pasa por abajo de un tren y se desemboca en la parte del casino, muy grande. Meterse en el casino respetando las dimensiones, si se puede ("si no, no importa").
7. Antes del casino está el Parque de la Costa: también se puede entrar.
8. Se sigue por la avenida hasta el Puerto de Frutos: dar toda la vuelta, lío entre la gente y lo que venden, copiando cada cosa lo mejor posible.
9. La vuelta, por donde convenga: hay plazas y otros lugares.

Reglas del pedido: investigar y medir todo lo más real posible; las calles y rutas se respetan, lo que se mueve son los caminos nuestros. Se puede pasar por arriba de lo que sea, atravesar lo que sea y meterse por las vías.

SÚPER (con motivo, explotan, rompen la pista y siguen rompiendo un poco más):
- Algo del Parque de la Costa: "sería buenísima".
- Puerto de Frutos: un barco almacén, de los que llevan mercadería por las islas, viene muy fuerte, no frena, sube la escalera grande que baja al río y cae en el medio de la pista con toda la mercadería, rompiendo todo lo que hay.
- La clásica: descarrila el tren de Tigre (o el de la Costa) en la estación de Tigre.

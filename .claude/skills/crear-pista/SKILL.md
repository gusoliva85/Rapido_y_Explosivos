---
name: crear-pista
description: Método para crear una pista nueva de Rápido y Explosiones, o rehacer un tramo o un lugar de una existente. Cubre la investigación del lugar real, el trazado y los desvíos, trampas, SÚPER, carteles, fidelidad visual, pruebas y errores ya cometidos. Usar siempre que se hable de una pista, circuito, mapa, recorrido, zona, barrio, lugar emblemático, desvío, atajo o cartel de lugar.
---

# Crear una pista

Una pista sale bien cuando quien conoce el lugar lo reconoce sin leer un cartel, y cuando el recorrido respeta cómo es de verdad. Eso se gana investigando **antes** de modelar. Cada vez que se salteó, Gustavo lo rechazó y hubo que rehacer.

`docs/REGLAS.md` manda sobre esto: leerlo entero. Los números entre paréntesis son sus reglas.

- [investigar.md](investigar.md): cómo se busca y se comprueba un lugar real. Leer al empezar.
- [criterios.md](criterios.md): caminos, desvíos, trampas, SÚPER, carteles y aspecto. Leer antes de dibujar el recorrido.
- [super.md](super.md): cómo se diseña una SÚPER, con las medidas de las aprobadas. Leer antes de pensar la primera.
- [errores.md](errores.md): lo que ya se rechazó, por qué, y cómo quedó aprobado. Leer antes de mostrar algo.

## La idea que ordena todo

**La ciudad es la que es; lo nuestro son los carteles.** La avenida sigue derecho. Si queremos meternos en un lugar, flechas y vallas nuestras desvían por el cordón, la vereda o el pasto hasta el acceso **verdadero**, y ahí se rompe lo que haya (reja, vidrio, molinete). Adentro se anda por el piso de ese lugar, sin calle pintada, y se sale igual. Nunca una calle que "justo" entra a un parque, un lago o un edificio (137, 141, 142, 154, 155).

## Etapas

Se avanza en este orden. En las dos marcadas PARADA se espera la respuesta de Gustavo.

1. **Escuchar el pedido.** Partir de `docs/pistas/PROXIMAS.md`, que ya tiene lugares, largo y riesgos de cada pista que falta. Anotar qué lugares son obligatorios, qué contraste quiere y qué frases usa. Lo nuevo que valga para todo el juego va numerado a `docs/REGLAS.md`.
2. **Investigar cada lugar** con [investigar.md](investigar.md): accesos, piso, bordes, qué lo hace único, qué se ve desde la calle. De día y de noche.
3. **Trazar** sobre OpenStreetMap en `datos/pistas/<id>.mjs` y revisar con `mapa-zona.mjs --revisar` hasta que no pise agua ni edificios, salvo los que se atraviesan a propósito.
4. **PARADA: mostrar el plano.** Un dibujo por zona sobre el mapa real, con el camino nuevo, el viejo punteado y los pasos numerados (carteles → vereda → entrada → adentro → salida). Decir lo que no se pudo: metros de más, rectas que quedan. Se construye recién con el sí.
5. **Construir** tramo por tramo: recorrido y mapa, pisos, lugares, trampas, SÚPER, carteles de lugar, puertas que se rompen. Las trampas se ubican con `herramientas/buscar-puesto.mjs` antes de ponerles nombre.
6. **Mirar** cada lugar con fotos del juego al lado de las reales: manejando, de día, atardecer, noche y calidad baja. Corregir hasta que se reconozca tapando el cartel.
7. **Probar** (abajo) y pasar dos jueces: uno mira imágenes a ciegas, otro la jugabilidad. Se corrige y el mismo juez vuelve a mirar.
8. **PARADA: que lo pruebe él.** Contarle qué cambió y qué quedó flojo. Nunca subir a Git sin su OK: subir a `main` publica y corta partidas.
9. **Cerrar:** `docs/pistas/<id>.md` con su plano, `ROADMAP.md`, `docs/CREDITOS.md`, y lo aprendido en [errores.md](errores.md). Esto último es lo que hace más fácil la siguiente.

## Archivos y comandos

| Paso | Comando o archivo |
|---|---|
| Bajar el mapa real | agregar la zona en `herramientas/osm.mjs` y `node herramientas/osm.mjs <zona>` |
| Mirar una zona y revisar el trazado | `node herramientas/mapa-zona.mjs <id> x0,x1,z0,z1 salida.png --revisar` |
| Plano para mostrar | el mismo con `--limpio --antes viejo.mjs --puntos "x,z,1;…" --nombres "x,z,Texto;…"` |
| Fotos de referencia | `python3 -I herramientas/referencias.py buscar "…"` y `bajar <carpeta> 16 "Categoría"` |
| Pasar el trazado al juego | `node herramientas/armar-circuito.mjs <id>` y `node herramientas/mundo_mapa.mjs <circuito>` |
| Plano entero | `node herramientas/plano-borrador.mjs <id> docs/pistas/<id>.png` |
| Pisos, bordes, árboles, publicidad por tramo | `cliente/src/mundo/zona.ts` |
| Lugares modelados | `cliente/src/mundo/<zona>/`, un archivo por lugar; piezas en `mundo/nueve/piezas.ts`, `costanera/pisos.ts`, `balizas.ts`, `ruina.ts` |
| Rejas, vidrios y molinetes que vuelan | `cliente/src/datos/puertas.ts` |
| Emblema y frase del lugar | `cliente/src/interfaz/lugares.ts` |
| Video de una SÚPER | `cliente/src/datos/planos.ts` |
| Texturas gratuitas | `node herramientas/mundo_texturas.mjs` (Poly Haven, CC0; anotar en `docs/CREDITOS.md`) |
| Fotos del juego | `node herramientas/mirar-lugar.mjs <circuito> <prefijo> s900 s1200 --noche --calidad bajo` |

Ejes: x = este, z = sur, metros. Esquinas `[x, z, ancho, radio, altura]`. Lateral positivo = derecha. Cómo se arma el código de una zona: "Sumar una zona" en `docs/ARQUITECTURA.md`.

## Pruebas

Las de `CLAUDE.md`, "Cómo se comprueba un mapa". Correr las independientes juntas, con dos navegadores como máximo; las de red y en línea miden tiempos y van solas. Además:

- `prueba-paredes` sin SÚPER y con cada una: nada invisible ni metido en la calzada.
- `prueba-rutas` si hay SÚPER o atajos: nadie choca ni se clava en las uniones.
- Presupuesto en toda la vuelta: alto < 350 dibujos y < 900 mil triángulos; bajo < 150 y < 300 mil.

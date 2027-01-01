# Rápido y Explosiones

Juego de carreras arcade (estilo Split/Second) en Three.js, ambientado en Buenos Aires. Todo en español rioplatense.

## Antes de tocar nada
- **[docs/REGLAS.md](docs/REGLAS.md)**: lo que pidió Gustavo, numerado. Son generales: valen para todas las pistas y pesan más que cualquier otra decisión. Leelo entero antes de cambiar jugabilidad, trampas, súper, sonido o un mapa. Cuando pida algo nuevo, agregalo ahí.
- [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md): cómo está hecho y cómo sumar una zona. [ROADMAP.md](ROADMAP.md): qué falta. [docs/pistas/PROXIMAS.md](docs/pistas/PROXIMAS.md): las pistas que vienen. [docs/HISTORIAL.md](docs/HISTORIAL.md): lo ya hecho. `docs/pistas/`: el recorrido de cada mapa. [docs/GUIA_PUBLICAR.md](docs/GUIA_PUBLICAR.md): cómo se sube.

## Pista nueva, o cambiar un tramo
Usar la skill **crear-pista** ([.claude/skills/crear-pista/SKILL.md](.claude/skills/crear-pista/SKILL.md)): investigar el lugar real, trazar, mostrarle el plano a Gustavo y recién después construir. Al cerrar cada pista, sumarle lo aprendido.

## Qué es general y qué es de cada mapa
- General: `cliente/src/nucleo/` (física, trampas, IA, cambio de ruta) y `cliente/src/efectos/` (cómo explota cada cosa). No hacer excepciones por mapa.
- De cada mapa: `cliente/src/datos/circuitos.ts` (recorrido, trampas, súper y rutas que abren), `cliente/src/mundo/zona.ts` y los lugares modelados (`cliente/src/mundo/nueve/` es la 9 de Julio).

## Cómo se comprueba un mapa
- `npm run -s tipos` · `node cliente/pruebas/efectos-contrato.mjs <circuito>` (toda trampa y súper cumple las reglas) · `CIRC=<circuito> node herramientas/prueba-carrera.mjs` · `CIRC=<circuito> node herramientas/medir-puesto.mjs 0.9 medio` (si `prueba-carrera` falla por el puesto: 90 carreras de un solo caso) · `CIRC=<circuito> node herramientas/prueba-modos.mjs` (el circuito va SIEMPRE por `CIRC`: como argumento no corre nada) · `node herramientas/prueba-paredes.mjs <circuito> [súper|nada] [ruta]` (nada invisible ni metido en la calzada; de a dos como mucho) · `node herramientas/buscar-puesto.mjs <pista> <trampa>:<tipos>:<desde>-<hasta>` (dónde entra una trampa que cumpla el contrato; pocas y tramos cortos) · `LLENA=1 CIRC=<circuito> node herramientas/prueba-impacto.mjs` (a cuántos agarra cada súper y cuánto después llega la persona) · `CIRC=<circuito> node herramientas/prueba-libre.mjs` (recorrido libre) · `node herramientas/carrera-real.mjs <carpeta> --circuito <circuito>` (en navegador).
- En línea (`cliente/src/red/`, `servidor/`): `node herramientas/prueba-red.mjs` · `node herramientas/prueba-topes.mjs` (límites de salas) · `node herramientas/prueba-carga.mjs [salas]` · `CIRC=<circuito> node herramientas/prueba-enlace.mjs` (varias máquinas sin gráficos) · `node herramientas/prueba-voz.mjs <carpeta> [--carrera]` (micrófono de mentira en tres navegadores) · `CIRC=<circuito> node herramientas/prueba-online.mjs <carpeta> [--modo eliminacion] [--recargar] [--larga]` (dos navegadores por los menús; usa `dist/`: compilar antes). Miden tiempos: correrlas sin otra prueba pesada al lado.
- Botón de la SÚPER: `node herramientas/mirar-boton.mjs <circuito> <prefijo> [--celular]`. Fotos: `node herramientas/mirar-lugar.mjs <circuito> <prefijo> s900 s1200 ...`. Presupuesto: alto < 350 dibujos y < 900 mil triángulos; bajo < 150 y < 300 mil.
- Frenar en cada cambio notorio y pedirle a Gustavo que lo pruebe.

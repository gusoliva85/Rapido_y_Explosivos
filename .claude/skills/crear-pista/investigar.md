# Investigar un lugar real

El objetivo no es "saber cómo es" sino contestar, con datos, las preguntas de abajo. Lo que no se pudo averiguar se dice.

## Las preguntas, por cada lugar

1. **¿Por dónde entra la gente?** Dirección, sobre qué calle, qué hay en el umbral: reja, vidrio, molinete, portal, escalinata.
2. **¿Por dónde se puede salir?** Otro acceso, un cerco, una bajada. Si no hay salida, qué borde se puede romper sin mentir.
3. **¿Qué hay entre la calle y la entrada?** Cordón, vereda, cantero, explanada, desnivel.
4. **¿Qué piso tiene?** Piedritas, laja, arena, mármol, empedrado. Es lo primero que delata un lugar falso.
5. **¿Con qué limita?** Cerco verde, reja, muro bajo, agua. El Jardín Japonés tiene ligustro, no paredes.
6. **¿Qué lo hace único?** Tres a seis cosas. Van en cantidad y a la vista, no una sola (80).
7. **¿Qué medidas tiene?** Largo, fondo, altura, columnas, pisos. Casi siempre es más grande y más profundo de lo que uno modela.
8. **¿Cómo se ve de noche?** Qué se ilumina y de qué color.
9. **¿Qué puede explotar ahí que sea de ahí?** (147)

## De dónde sale cada respuesta

| Qué | Dónde |
|---|---|
| Calles, senderos, escaleras, puentes, agua, huella de edificios | OpenStreetMap. Nombres de senderos y puentes suelen estar (así apareció el Damero Hyogoken) |
| Accesos, dirección de la entrada, recorrido interno | sitio oficial del lugar, noticias, blogs de visitas |
| Forma, materiales, noche | Wikimedia Commons: buscar la **categoría**, tiene mucho más que la búsqueda de archivos |
| Alturas, columnas, año, arquitecto | Wikipedia y sitios de arquitectura |

Las fotos son para mirar: no van al juego ni al repositorio, y se guardan fuera del proyecto. Lo que sí entra al juego es solo CC0 y se anota en `docs/CREDITOS.md`. A los sitios no se les manda el nombre del proyecto ni datos de Gustavo.

## Cómo se trabaja

1. Dibujar la zona con `mapa-zona.mjs` y mirar la imagen. Con eso ya se ve si el camino pensado cruza un lago.
2. Bajar 10 a 16 fotos por lugar, juntarlas en una hoja con `montage` y mirarlas todas juntas.
3. Ubicar en el plano desde dónde se sacó cada foto importante. Sin eso no se sabe qué lado del edificio es.
4. Anotar las respuestas con coordenadas del juego (x, z). Las coordenadas evitan discutir de memoria.
5. Elegir entrada y salida reales y recién ahí trazar.
6. Correr `--revisar`. Cada "pisa AGUA" o "pisa EDIFICIO" se corrige o se justifica por escrito.

## Lugares ya investigados

Lo averiguado de cada lugar está en `docs/pistas/<id>.md`. Si una pista nueva vuelve a pasar por uno, se parte de ahí.

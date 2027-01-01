# Diseñar una SÚPER

Modelo aprobado el 1/1/2027: las cuatro de «De la 31 a los lagos» («espectacular, una de las mejores»). Lo que las hizo buenas: **no es una explosión, es un tramo entero que sigue pasando cosas**.

## Los cuatro tiempos
1. **Se ve venir.** Algo del lugar se mueve antes: el avión baja, la bola se suelta.
2. **El golpe**, unos 2 s antes de que llegue la persona, agarrando a los que van adelante (200).
3. **Lo que sigue mientras se maneja** (213). Es lo que distingue a una buena. Ejemplos: la autopista se va cayendo a medida que uno avanza; la bola rueda delante del auto; los coches del tren se cruzan por adentro.
4. **Lo que queda.** Restos reconocibles, humo, fuego, y el camino que vuelve a la calle antes del próximo lugar importante (208).

## Preguntas antes de dibujar
- ¿Qué hay **de ese lugar** que se pueda romper? Si serviría igual en otra pista, buscar otra.
- ¿Ya existe una parecida? El reparto está en `docs/pistas/PROXIMAS.md`.
- ¿Qué va a estar pasando a los 3, a los 8 y a los 15 segundos del golpe? Si a los 8 no pasa nada, falta el tercer tiempo.
- ¿Qué puede salirle mal al jugador en el camino roto, y cómo lo ve venir?

## Medidas que funcionaron
| Qué | Valor |
|---|---|
| Largo del camino nuevo | parecido al que reemplaza; las aprobadas van de 1.050 a 1.540 m |
| Parte rota | 350 a 600 m; más, cansa (211) |
| Lo que se cae al acercarse | se suelta a unos 200 m, para que se vea y dé tiempo |
| Hueco donde se muere | siempre 7 m libres de un lado, cartel en pantalla desde 190 m, rivales que lo esquivan |
| Distancia a la largada | 2,5 km o más en una carrera de una vuelta |
| Curva de salida | nada explota ahí: taparía para dónde se dobla |

## Orden de trabajo
1. Boceto de los tres momentos (antes, golpe, camino) sobre el lugar real. **PARADA.**
2. Medir la ruta nueva contra la vieja. Trazar con `pozos` e inclinación si hace falta (`docs/ARQUITECTURA.md`).
3. Construir el golpe, después lo que sigue, después las guías con luz (`estacas` y `flechaLuz`, 209).
4. Buscar lugar para sus trampas: `buscar-puesto.mjs <pista> nombre@ruta:tipos:desde-hasta`.
5. Mirarla desde el volante: `mirar-super.mjs`, de día, de noche y en bajo. Las fotos se le muestran a Gustavo mientras se hacen: corrige antes y mejor.
6. `prueba-rutas.mjs <súper>` y `prueba-paredes.mjs <circuito> <súper> <ruta>`.

## Motivo y secuelas (1/1/2027)
- **Motivo:** `this.retraso(s)` en el constructor corre todo lo demás `s` segundos; la causa se anima en `previa(k, t, dt)` y se modela en `efectos/detonadores/causas.ts`. Alcanza con 1 a 1,5 s. Si la causa y el derrumbe no entran en la misma toma, `luego` en `datos/planos.ts` hace un corte.
- **Secuelas:** `this.secuelas = new Sigue(T, ruta)` (`sigue.ts`). `cae` (pedazo que salta de punto en punto), `cuelga` (queda hamacándose) y `pasa` (chorro, explosión). Cada cosa se suelta según la velocidad del que viene, así siempre se ve. `pega` y `frena` para lo que puede golpear.
- **Cuánto:** uno cada 30 a 40 m, la mayoría termina fuera de la calzada y uno de cada tres adentro. Nada tapa la vista más de medio segundo: la punta del Obelisco tapaba y se corrió antes contra la pared.
- **Mirarlo andando:** `mirar-super.mjs <circuito> <prefijo> <id> v200 v240 v280` recorre la ruta a 200 km/h.

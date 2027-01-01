# Puerto Madero

7,43 km (hasta el 30/12 eran 8,95: se sacaron las vueltas inventadas antes y adentro de la Reserva). Trazado, trampas y súper en `cliente/src/datos/circuitos.ts` (`puerto_madero_diques`). La largada está en el metro 662.

## El recorrido
| Metros | Tramo |
|---|---|
| 0 – 1.330 | Huergo y Madero, largada |
| 1.330 – 2.300 | Palacio Libertad, Luna Park, Bouchard |
| 2.300 – 2.900 | Córdoba, Buquebús, puente Grierson |
| 2.900 – 4.100 | Costanera norte, Torre YPF, Juana Manso |
| 4.100 – 5.070 | Puente de la Mujer, Alicia Moreau de Justo, puente Villaflor |
| 5.070 – 5.481 | Azucena Villaflor derecho hasta cruzar la avenida Giralt, carritos |
| 5.481 – 5.515 | Cordón, vereda, escalinata del monumento a Luis Viale y portón |
| 5.515 – 5.641 | Pasarela peatonal de madera sobre la laguna de los Coipos |
| 5.641 – 6.241 | **Reserva Ecológica**, camino de los Lagartos, de tierra |
| 6.241 – 6.269 | Puentecito peatonal del Acceso Brasil y segundo portón |
| 6.269 – 6.453 | Paseo viejo de baldosas, con el Plus Ultra; baja el cordón |
| 6.453 – 7.431 | Brasil, parrillas, Rosario Vera Peñaloza y vuelta a Huergo |

## Trampas
34 en la vuelta, una cada 217 m (antes 25, una cada 358). Siete tipos nuevos, en `cliente/src/efectos/detonadores/callejeras.ts`, sirven para cualquier pista:

| Tipo | Qué pasa | Restos |
|---|---|---|
| `carrito` | Explotan las garrafas; el carrito cruza dando una vuelta y vuelan chorizos, pan, sillas y sombrillas | el carrito |
| `cloacas` | Gas en las cloacas: seis tapas saltan en cadena con un chorro de fuego cada una | no |
| `pirotecnia` | Vuela un camión de pirotecnia; tres segundos de cañitas y bombas de colores | el camión |
| `cano_maestro` | La calle se hincha y revienta un caño: columna de agua, asfalto por el aire | el caño y una losa |
| `pajonal` | Una pared de fuego sale de las cortaderas y barre media huella | no |
| `transformador` | Fogonazo azul, el transformador cae ardiendo y el cable cortado da latigazos | el transformador |
| `barriles` | Los barriles de cerveza salen como cañonazos y estallan en espuma | no |

Con tantas trampas en una vuelta corta los rivales no llegaban a recuperarse y la pista quedaba un puesto más fácil: por eso lleva `holgura: -120, apuro: 0.2` en `circuitos.ts`. No poner restos entre los metros 6.741 y 6.843: ahí se abre el desvío al carguero.

Las que no dejan restos pueden ir a la salida de una curva. El diario no puede volver a Grierson: con el puente a menos de 100 m, los novatos morían ahí en cadena. Dentro de la terminal hay una más, el techo, que se deshace en cascotes (`seDeshace`) porque el salón es todo curva.

## Súper
- **Grúa del puerto** (Buquebús, metro 2.296): la grúa está moviendo cuatro contenedores. Se cortan los cables, la carga cae sobre la avenida, la punta de la torre se viene abajo en el patio, la pluma se parte, una mitad levanta la avenida de un palancazo y la otra queda de rampa en la esquina de la terminal. Se sube por la avenida rota, se salta al primer piso, se cruza la sala de embarque y se sale saltando a la entrada del puente Grierson. La avenida rota empieza 38 m antes que en la primera versión, para que se disfrute más. Terminal y grúa sanas en `cliente/src/mundo/terminal.ts`, lo roto en `terminal_rota.ts`, la explosión en `efectos/detonadores/grua_puerto.ts`. Los dos saltos tienen escombros abajo: el que llega despacio baja rodando y vuelve a subir. Empieza con el ferry rápido, que entra al puerto sin frenar y se sube al muelle; la proa queda metida en la esquina de la terminal. Adentro caen paneles, una viga y luces, y al salir los últimos pedazos de la grúa.
- **Torre Renoir**: abre el Paseo del Bajo. Los camiones que vienen de frente frenan, se cruzan y vuelcan del otro lado del separador; caen cajones, una rueda y tierra a la pista, y algo del techo en el túnel.
- **Carguero** (desvío en el metro 6.741): abre la cubierta y la bodega. El que la tira la puede activar bastante más cerca (`propia`), porque el barco queda a 528 m del desvío. Los contenedores caen pesados al lado del casco.

## La Reserva
Referencia: la Reserva Ecológica Costanera Sur. El camino de los Lagartos va con los árboles en galería casi todo el trayecto; el de los Alisos cruza monte denso, claros y la laguna de los Macaes; abundan sauces, ceibos, juncos y cortaderas. Los dos puentes peatonales, la escalinata, los accesos y los monumentos están donde figuran en OpenStreetMap; los puentes van ensanchados para que pasen los autos (13 a 16 m).

- **No hay asfalto adentro ni empalmes.** Se entra cruzando la avenida: cordón, vereda, escalones, portón (`PORTON`) y pasarela (`PASARELA`). Se sale por el puentecito (`PUENTECITO`), el segundo portón (`SALIDA`), las baldosas del paseo y el cordón. Los dos portones se rompen.
- `cliente/src/mundo/costanera_sur.ts`: avenida Giralt, murallón, escalinata, monumentos a Viale y al Plus Ultra, paseo. `cliente/src/mundo/pajaros.ts`: garzas y biguás sobre la laguna y bandadas que levantan vuelo cuando pasa un auto (un solo dibujo para todos).
- Trampas: sólo cosas de ahí. Dos árboles que caen y dos pajonales que se prenden, intercalados. El sendero se ensancha a casi 17 m donde cae un árbol, para que quede por dónde pasar.
- Dos trampas con restos a menos de 150 m antes de la entrada dejaban a los rivales frenados y muertos en cadena: por eso en el metro 5.339 van cloacas, que no dejan restos.
- `cliente/src/mundo/reserva_paseo.ts`: los dos puentes, las lagunas (`LAGUNAS`), la arboleda (`alameda`) y lo que hay al costado (`paseo`).
- Las hileras del borde son árboles altos que se meten sobre la calzada. Los sauces van a 8 m o más: sus ramas llegan al piso y no pueden caer sobre la pista.

## Edificios, plazas y boulevard (30/12)
- **Docks y UCA**: los docks de ladrillo salen del mapa real, enteros, con restaurantes, toldos y mesas al pie (`mundo/docks.ts`). Los cuatro del Dique 2, del lado de la ciudad, son la UCA y llevan su cartel.
- **Macacha Güemes** (`mundo/bulevar.ts`): dos calzadas, plazas al medio con sendero, bancos y faroles, rotonda de Juana Manso y espejo de agua al pie de la Torre YPF. La carrera va por la calzada sur.
- **Sin huecos**: `herramientas/mundo_mapa.mjs` llena con plazas y árboles lo que queda entre la pista, las calles y los edificios. Si se mueve el recorrido hay que volver a correrlo: `node herramientas/mundo_mapa.mjs puerto_madero_diques`.
- **Alturas y estilos por nombre** en ese mismo archivo (`ALTURAS`, `CLASICOS`): el Edificio Libertador y la Aduana son de piedra.
- Fuentes: OpenStreetMap, [Histarmar](https://www.histarmar.com.ar/Puertos/BsAs/PuertoMaderoF5-edificios.htm), [Ciudad de Buenos Aires](https://buenosaires.gob.ar/gcaba_historico/laciudad/barrios/puerto-madero) y [WebOeba](https://www.weboeba.com/ptomadero/ptomadero.html).

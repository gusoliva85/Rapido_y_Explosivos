# Cómo se manejan los autos (manejo nuevo)

Sale de `docs/FISICAS_Y_MANEJO.md` (referencia privada, no se publica). Tomamos **cómo está pensado** ese manejo y lo calibramos con nuestros autos, escalas y reglas; los números son propios. Código: `cliente/src/autos/dinamica.ts` (rodar, derrapar, romperse) y `fisica.ts` (pared, saltos, choques entre autos). El anterior está en `respaldo/manejo-v1`.

## Qué cambia al manejar
| Tema | Antes | Ahora |
|---|---|---|
| Agarre | igual a toda velocidad | el aire aprieta el auto al ir rápido: más firme arriba, más suelto abajo |
| Gomas | un solo agarre para todo el auto | adelante y atrás por separado: rompen pronto y casi no pierden agarre deslizando |
| Peso | solo se veía | se corre de verdad: frenar carga la trompa y aliviana la cola |
| Frenar doblando | abría apenas | **suelta la cola: se puede entrar en derrape con el freno**, sin freno de mano |
| Derrape con gas | ganaba velocidad casi como en recta | sostiene la velocidad; cuánto, depende del auto |
| Soltar el gas derrapando | no cambiaba el ángulo | se endereza solo y pierde velocidad |
| Contravolante | igual para todos | cada auto responde a su ritmo |
| Salir de un derrape a fondo | nada | la trompa muerde medio segundo y clava la salida |
| Pared o resto, de punta | la pared nunca destruía | destruye según el golpe: unos 20 m/s de frente, 45 de costado |
| Entre autos | el que empuja perdía la mitad | el embestido sale más liviano y un roce casi no lo hace girar |
| Auto destruido | casi no despegaba del piso | tonel, trompo, voltereta o golpe de punta, según de dónde vino |
| Tierra | igual para todos | las camionetas pierden mucho menos que los bajitos |
| En el aire | quedaba como salió | se acomoda para caer derecho |

## Los autos (tabla `FICHAS`)
| Clase | Autos | Carácter |
|---|---|---|
| Liviano | Gurrumín, Don Carlos, Flecha, Pampero, Obelisco | trazada, aire, contravolante rápido; derrapes cortos |
| Cola | Remís, Tachero, Turbina, Naranjú, Cupé del Domingo, Yaguareté | derrape largo que casi no pierde velocidad; frenar los cruza |
| Pesado | La Patrona, Baqueana, Móvil 911 | tardan en girar, se hamacan, aguantan más el golpe y andan mejor en tierra |

## Lo que no se tomó, y por qué
- **La física de cuerpos rígidos completa** (cuatro ruedas por rayos, suspensión rueda por rueda): el teléfono no la aguanta con ocho autos y no cambia lo que se siente.
- **La gravedad y los saltos**: las pistas y las súper están medidas con los nuestros.
- **Rebufo solo para la máquina**: acá el rebufo es del jugador (regla 11).
- **Rivales cinco veces más frágiles en las trampas**: ya está equilibrado de otra manera.
- **El mismo aguante para los rivales**: lo que maneja la máquina soporta 1,6 veces más golpe contra una pared y 2,6 veces más contra restos tirados. Si no, se mataban solos en los lugares angostos y la carrera quedaba vacía. En las trampas, en los choques entre autos y sin control mueren igual que vos.
- **Piezas que se sueltan, chapa que se hunde, suciedad y rayones**: es dibujo, no manejo. Se puede; queda anotado en el ROADMAP.

## Pruebas
`node herramientas/prueba-fisica.mjs` (`PARTE=vueltas|pelotones|gente|golpes|obstaculos` corre una sola). `MANEJO=clasico` delante de cualquier prueba mide el anterior. `node herramientas/mirar-vuelco.mjs` saca fotos de cómo se rompe.

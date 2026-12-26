# Respaldo del manejo v1 (26 de diciembre de 2026)

Todo lo que define cómo se comportan los autos, tal como estaba **antes** de implementar `docs/FISICAS_Y_MANEJO.md`. Es la versión que Gustavo probó en Puerto Madero, 9 de Julio y Costanera. No editar estos archivos.

## Cómo volver atrás
1. **Desde el juego, sin tocar nada**: Opciones → Manejo → Física de los autos → «Clásica». Usa exactamente estas cuentas.
2. **Todo el proyecto**: la marca de git `manejo-v1` es el juego completo de ese momento (`git checkout manejo-v1` para mirarlo).
3. **Solo el manejo, para siempre**: copiar los archivos de abajo a su lugar.

| Archivo | Va en | Qué tiene |
|---|---|---|
| `fisica.ts` | `cliente/src/autos/` | motor, frenos, agarre, derrape, paredes, choques entre autos, saltos, destrucción, rebufo |
| `catalogo.ts` | `cliente/src/autos/` | los 14 autos y sus números |
| `ia.ts` | `cliente/src/autos/` | los rivales, que calculan con esa física |
| `fisica-arcade.ts` | `cliente/src/carrera/` | la conexión con la carrera |
| `prueba-fisica.mjs`, `piloto-humano.mjs` | `herramientas/` | las pruebas que aseguran esa forma de manejar |

## Los números que la definen
| Cosa | Valor v1 |
|---|---|
| Gravedad | 23 m/s² |
| Agarre de costado | 22,8 × (0,25 + 0,75 × agarre) m/s², igual a toda velocidad |
| Frenada | 22 + 7 × agarre m/s² |
| Radio mínimo | 7,5 m |
| Tierra | 84 % del agarre, para todos los autos igual |
| Inercia | (masa / 1300)^0,36, entre 0,88 y 1,2 |
| Ángulo máximo de derrape | 0,375 + 0,185 × derrape (rad), 18 % más con freno de mano |
| Pared | nunca destruye manejando normal: frena; descontrolado por una trampa, desde 10 m/s de frente |
| Restos en la pista | destruyen desde 38 m/s de frente |
| Destruido | 2,5 s hasta reaparecer |
| Rebufo | hasta +7,5 % de velocidad máxima y +35 % de empuje |
| Entre autos | rebote 0 a 0,2; el que empuja se lleva la mitad del golpe |

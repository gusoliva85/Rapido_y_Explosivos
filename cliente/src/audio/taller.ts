// Fabrica sonidos por clave. Es la entrada del Worker y también se puede usar suelto (respaldo, y pruebas en Node).
import { BUCLES, RECETAS } from './efectos.ts';
import type { Muestra } from './instrumentos.ts';
import { buclesMotor } from './motores.ts';
import type { PerfilMotor } from './motores.ts';

/** Claves: `efecto:x`, `bucle:x`, `motor:perfil:j|r`. */
export function* fabricar(clave: string): Generator<Muestra> {
  const [que, a, b] = clave.split(':');
  if (que === 'efecto') { for (const c of RECETAS[a]?.() ?? []) yield { nombre: a, nota: 0, canales: c }; }
  else if (que === 'bucle') { if (BUCLES[a]) yield { nombre: a, nota: 0, canales: [BUCLES[a]()], bucle: true }; }
  else if (que === 'motor') { for (const x of buclesMotor(a as PerfilMotor, b === 'j')) yield { nombre: a, nota: 0, canales: [x], bucle: true }; }
}

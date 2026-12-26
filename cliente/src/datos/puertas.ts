// Puertas de vidrio que vuelan al pasarlas (efectos/puertas.ts), mapa por mapa. Para sumar una entrada alcanza con agregar un renglón acá.
export interface DefPuerta {
  /** punto de la ruta principal, y cuántos metros más adelante (o más atrás, si es negativo) está el plano de las hojas */ x: number; z: number; corre: number;
  /** cuántas hojas (de a pares) y su medida; el vano entero es hojas × ancho */ hojas: number; ancho: number; alto: number;
  /** alto de los paños fijos de arriba, uno cada dos hojas; 0 = no hay */ arriba: number;
  /** a cuántos metros del borde de la calzada quedan tiradas, para cada lado de la puerta (atrás, adelante) según se circula */ afuera: [number, number];
}
export const PUERTAS: Record<string, DefPuerta[]> = {
  // Galerías Pacífico: se entra por la ochava de Córdoba y se sale por la de Viamonte. Mismos puntos que `planPacifico`
  nueve_julio_obelisco: [
    { x: 577, z: -454.2, corre: 2.2, hojas: 8, ancho: 1.53, alto: 3.4, arriba: 1.86, afuera: [1.1, 2.2] },
    { x: 577.6, z: -376.2, corre: -2.2, hojas: 8, ancho: 1.53, alto: 3.4, arriba: 1.86, afuera: [2.2, 1.1] },
  ],
  // Aeroparque: se entra al hall por la punta y se sale a la plataforma por el contrafrente
  costanera_lagos: [
    { x: -863, z: -1107.7, corre: -1, hojas: 12, ancho: 1.5, alto: 3.4, arriba: 2.7, afuera: [1.1, 1.1] },
    { x: -1280.9, z: -1357.9, corre: 1, hojas: 12, ancho: 1.5, alto: 3.4, arriba: 2.7, afuera: [1.1, 1.1] },
  ],
};

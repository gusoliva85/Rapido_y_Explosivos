// Puertas de vidrio y paredes de madera que vuelan al pasarlas (efectos/puertas.ts), mapa por mapa. Para sumar una entrada alcanza con agregar un renglón acá.
export interface DefPuerta {
  /** punto de la ruta principal, y cuántos metros más adelante (o más atrás, si es negativo) está el plano de las hojas */ x: number; z: number; corre: number;
  /** cuántas hojas (de a pares) y su medida; el vano entero es hojas × ancho */ hojas: number; ancho: number; alto: number;
  /** alto de los paños fijos de arriba, uno cada dos hojas; 0 = no hay */ arriba: number;
  /** ruta en la que está, si no es la principal: aparece recién cuando esa ruta existe */ ruta?: string; /** de qué está hecha; si no dice nada, vidrio y bronce */ de?: 'madera' | 'ladrillo' | 'alambre'; /** madera y ladrillo: cuántas filas de paños, una arriba de la otra */ filas?: number;
  /** hacia dónde mira la pared (planta, unitario) si el camino la cruza en diagonal; si no, va de través a la ruta */ mira?: [number, number]; /** paños que ya se cayeron: [fila, hoja] */ faltan?: [number, number][];
  /** a cuántos metros del borde de la calzada quedan tiradas, para cada lado de la puerta (atrás, adelante) según se circula */ afuera: [number, number];
}
export const PUERTAS: Record<string, DefPuerta[]> = {
  // Galerías Pacífico: se entra por la ochava de Córdoba y se sale por la de Viamonte. Mismos puntos que `planPacifico`
  nueve_julio_obelisco: [
    { x: 577, z: -454.2, corre: 2.2, hojas: 8, ancho: 1.53, alto: 3.4, arriba: 1.86, afuera: [1.1, 2.2] },
    { x: 577.6, z: -376.2, corre: -2.2, hojas: 8, ancho: 1.53, alto: 3.4, arriba: 1.86, afuera: [2.2, 1.1] },
    // Teatro Colón: la pared del fondo del escenario. Mismo hueco que `ROTURA_ATRAS`
    { ruta: 'subte', de: 'madera', x: -101, z: -214.6, corre: 0, hojas: 8, ancho: 2.36, alto: 2.18, filas: 3, arriba: 0, afuera: [1.4, 1.6] },
    // Retiro: las puertas de la entrada, arriba de la escalinata, y el alambrado que separa la playa de la calle. Mismos huecos que `retiro_adentro.ts`
    { ruta: 'anden', x: 625.3, z: -1293.2, corre: 0, mira: [-0.8267, -0.5626], hojas: 10, ancho: 1.7, alto: 3.4, arriba: 1.86, afuera: [1.2, 1.4] },
    { ruta: 'anden', de: 'alambre', x: 566, z: -1495.5, corre: 0, mira: [0.53, -0.848], hojas: 11, ancho: 2.4, alto: 2.7, arriba: 0, afuera: [0.8, 1.2] },
    // Casa Rosada: los ventanales del balcón presidencial, y lo que quedó en pie de la pared que da a Paseo Colón. Mismos huecos que `ROSADA`
    { ruta: 'patio', x: 989.2, z: 559.9, corre: 0, mira: [1, 0], hojas: 8, ancho: 1.36, alto: 3.2, arriba: 1.15, afuera: [1.2, 1.4] },
    { ruta: 'patio', de: 'ladrillo', x: 1100.6, z: 609.5, corre: 0, mira: [1, 0], hojas: 10, ancho: 2.3, alto: 1.25, filas: 4, arriba: 0, afuera: [1.5, 1.8], faltan: [[3, 0], [3, 2], [3, 3], [3, 4], [3, 5], [3, 6], [3, 8], [2, 3], [2, 4], [2, 5], [1, 4]] },
  ],
  // Aeroparque: se entra al hall por la punta y se sale a la plataforma por el contrafrente
  costanera_lagos: [
    { x: -863, z: -1107.7, corre: -1, hojas: 12, ancho: 1.5, alto: 3.4, arriba: 2.7, afuera: [1.1, 1.1] },
    { x: -1280.9, z: -1357.9, corre: 1, hojas: 12, ancho: 1.5, alto: 3.4, arriba: 2.7, afuera: [1.1, 1.1] },
  ],
};

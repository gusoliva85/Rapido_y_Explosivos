// Puertas de vidrio y paredes de madera que vuelan al pasarlas (efectos/puertas.ts), mapa por mapa. Para sumar una entrada alcanza con agregar un renglón acá.
export interface DefPuerta {
  /** punto de la ruta principal, y cuántos metros más adelante (o más atrás, si es negativo) está el plano de las hojas */ x: number; z: number; corre: number;
  /** cuántas hojas (de a pares) y su medida; el vano entero es hojas × ancho */ hojas: number; ancho: number; alto: number;
  /** alto de los paños fijos de arriba, uno cada dos hojas; 0 = no hay */ arriba: number;
  /** ruta en la que está, si no es la principal: aparece recién cuando esa ruta existe */ ruta?: string; /** de qué está hecha; si no dice nada, vidrio y bronce */ de?: 'madera' | 'ladrillo' | 'alambre' | 'reja' | 'molinete'; /** madera y ladrillo: cuántas filas de paños, una arriba de la otra */ filas?: number;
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
  // De la 31 a los lagos
  costanera_lagos: [
    // el alambrado de la playa de vías, y el taller de coches: portón de tablas para entrar; atrás queda abierto, porque viene la curva enseguida
    { de: 'alambre', x: 1590, z: 2117.2, corre: 0, hojas: 10, ancho: 2.4, alto: 2.7, arriba: 0, afuera: [0.8, 1.2] },
    { de: 'madera', x: 2044, z: 2086, corre: 0, hojas: 8, ancho: 2.35, alto: 2.7, filas: 3, arriba: 0, afuera: [1.4, 1.6] },
    // Aeroparque: el vidrio de Arribos, el de la sala de embarque y el portón de rejas que da al pasto. Mismos huecos que `aeroparque.ts`
    { x: -900.3, z: -1168.8, corre: 0, mira: [-0.5556, 0.8315], hojas: 14, ancho: 2, alto: 3.4, arriba: 2.7, afuera: [1.1, 1.1] },
    { x: -1095.9, z: -1234.5, corre: 0, mira: [-0.5556, 0.8315], hojas: 20, ancho: 2.1, alto: 3.6, arriba: 2.7, afuera: [1.1, 1.3] },
    { de: 'reja', x: -431, z: -210.3, corre: 0, hojas: 8, ancho: 2.5, alto: 3, arriba: 0, afuera: [1, 1.4] },
    // Costa Salguero, pabellón 3: los vidrios de la entrada y de la salida. Mismos huecos que `salguero.ts`
    { x: 651.5, z: 261.8, corre: 0, mira: [-0.8232, -0.5677], hojas: 10, ancho: 2.05, alto: 3.6, arriba: 2.6, afuera: [1.2, 1.4] },
    { x: 563.6, z: 200.1, corre: 0, mira: [-0.8232, -0.5677], hojas: 10, ancho: 2.05, alto: 3.6, arriba: 2.6, afuera: [1.2, 1.4] },
    // Hipódromo: la reja de Dorrego, el vidrio y los molinetes de la Tribuna Oficial, y el portón de hierro de la entrada
    { de: 'reja', x: -1771, z: -70, corre: 0, mira: [-0.848, -0.53], hojas: 14, ancho: 2.2, alto: 2.7, arriba: 0, afuera: [1, 1.4] },
    { x: -2189.6, z: 75, corre: 0, mira: [-0.552, 0.833], hojas: 8, ancho: 2.05, alto: 3.4, arriba: 2, afuera: [1, 1.2] },
    { de: 'molinete', x: -2196, z: 87, corre: 0, mira: [-0.552, 0.833], hojas: 14, ancho: 1.17, alto: 1.05, arriba: 0, afuera: [0.8, 1.2] },
    { de: 'reja', x: -2230.4, z: 143, corre: 0, hojas: 8, ancho: 2.3, alto: 3.6, arriba: 0, afuera: [1, 1.4] },
    // Jardín Japonés: las rejas de la entrada de Casares y las de la salida a Libertador
    { de: 'reja', x: -598, z: 759, corre: 1.6, hojas: 8, ancho: 1.7, alto: 2.4, arriba: 0, afuera: [1, 1.3] },
    { de: 'reja', x: -769, z: 900, corre: 0, hojas: 8, ancho: 2, alto: 2.6, arriba: 0, afuera: [1, 1.3] },
    // Biblioteca Nacional: el hall vidriado entre las cuatro patas. Mismos huecos que `recoleta.ts`
    { x: 357, z: 1827, corre: 0, hojas: 8, ancho: 2.02, alto: 3.4, arriba: 1.9, afuera: [1, 1.2] },
    { x: 375.5, z: 1808, corre: 0, hojas: 8, ancho: 2.02, alto: 3.4, arriba: 1.9, afuera: [1, 1.2] },
  ],
};

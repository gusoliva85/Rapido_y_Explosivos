// Qué se puede llevar puesto y cuánto cuesta. Módulo puro, sin THREE: también lo leen las pruebas en Node.
export type TipoRompible = 'mesa' | 'flores' | 'diarios' | 'cajones' | 'pizarra' | 'sillon' | 'mesita' | 'libros' | 'banco' | 'valija' | 'cesto' | 'molinete' | 'tandem' | 'carrito' | 'mesacafe' | 'butacas' | 'basura' | 'cono' | 'dolly';
/** a, b: medio ancho y medio fondo (m) de lo que se choca · frena: parte de la velocidad que se pierde al llevárselo · ruido: efecto de sonido y fuerza */
export const ROMPIBLES: Record<TipoRompible, { a: number; b: number; frena: number; ruido: [string, number] }> = {
  mesa: { a: 1.15, b: 1.15, frena: 0.045, ruido: ['vidrio', 1] },
  flores: { a: 1.5, b: 0.8, frena: 0.06, ruido: ['golpe', 0.45] },
  diarios: { a: 1.4, b: 0.75, frena: 0.06, ruido: ['golpe', 0.5] },
  cajones: { a: 0.95, b: 0.6, frena: 0.045, ruido: ['golpe', 0.4] },
  pizarra: { a: 0.4, b: 0.35, frena: 0.015, ruido: ['golpe', 0.2] },
  // muebles de adentro: casi no frenan, están para llevárselos puestos
  sillon: { a: 0.36, b: 0.36, frena: 0.008, ruido: ['golpe', 0.4] },
  mesita: { a: 0.45, b: 0.45, frena: 0.012, ruido: ['vidrio', 0.6] },
  libros: { a: 0.45, b: 0.35, frena: 0.006, ruido: ['golpe', 0.25] },
  // de estación
  banco: { a: 1.05, b: 0.4, frena: 0.02, ruido: ['golpe', 0.55] },
  valija: { a: 0.35, b: 0.3, frena: 0.004, ruido: ['golpe', 0.3] },
  cesto: { a: 0.3, b: 0.3, frena: 0.006, ruido: ['metal', 0.4] },
  molinete: { a: 0.45, b: 0.8, frena: 0.006, ruido: ['metal', 0.7] },
  // de aeropuerto: hilera de cuatro asientos y carrito cargado · de patio de comidas: mesa redonda con cuatro sillas · de teatro: tres butacas
  tandem: { a: 1.25, b: 0.4, frena: 0.006, ruido: ['metal', 0.7] },
  carrito: { a: 0.35, b: 0.6, frena: 0.008, ruido: ['metal', 0.6] },
  mesacafe: { a: 0.95, b: 0.95, frena: 0.01, ruido: ['golpe', 0.5] },
  butacas: { a: 0.95, b: 0.4, frena: 0.005, ruido: ['golpe', 0.6] },
  // de la calle: bolsas de basura · de plataforma de aeropuerto: cono y carro de equipaje
  basura: { a: 0.7, b: 0.5, frena: 0.006, ruido: ['golpe', 0.3] },
  cono: { a: 0.22, b: 0.22, frena: 0.002, ruido: ['golpe', 0.2] },
  dolly: { a: 0.8, b: 1.45, frena: 0.02, ruido: ['metal', 0.9] },
};
/** un puesto: tipo, metros sobre la ruta, metros a la derecha del eje y giro respecto de la calle */
export type Puesto = [TipoRompible, number, number, number?];
/** El que va por el atajo de Florida: hileras que salen de un lado y del otro. Pasar limpio obliga a ir y venir, y para eso hay que aflojar; derecho se pasa rompiendo. */
export const PUESTOS_VEREDA: Puesto[] = [
  ['pizarra', 49, 2.9, 0.3], ['mesa', 54, 3.1], ['mesa', 56.5, 0.4],
  ['flores', 66, -2.8, 0.12], ['cajones', 66.5, -0.2],
  ['mesa', 76, 3.1], ['mesa', 78, 0.3], ['pizarra', 73, 1.7, -0.2],
  ['diarios', 88, -2.8, -0.1], ['cajones', 89, -0.1, 0.2],
  ['mesa', 99, 3], ['cajones', 100, 0.5, 0.4], ['pizarra', 96.5, 1.6],
  ['flores', 110, -2.8], ['mesa', 111.5, -0.2],
  ['pizarra', 120, 3.2, 0.2], ['mesa', 122, 2.9],
];
/** medio auto: lo que se suma a cada puesto para saber si lo toca */
export const MEDIO_AUTO = 0.95;
/** ¿el auto toca un puesto de este tipo, plantado en (x,z) mirando a `ru`? Se mira la trompa y el medio */
export function toca(t: TipoRompible, x: number, z: number, ru: number, ex: number, ez: number, rumbo: number) {
  const T = ROMPIBLES[t], s = Math.sin(ru), c = Math.cos(ru); for (const d of [1.7, 0]) { const dx = ex + Math.sin(rumbo) * d - x, dz = ez + Math.cos(rumbo) * d - z; if (Math.abs(c * dx - s * dz) < T.a + MEDIO_AUTO && Math.abs(s * dx + c * dz) < T.b + MEDIO_AUTO) return true; } return false;
}

// Catálogo de autos. Módulo puro (corre también en Node). Los GLB los genera herramientas/autos.mjs.
import type { DefAuto, Rango } from '../nucleo/tipos.ts';

export const RANGOS: Record<Rango, string> = { bueno: 'Bueno', muy_bueno: 'Muy bueno', excelente: 'Excelente', super: 'Súper' };

/** Metros por segundo reales por cada m/s que lee el jugador. ÚNICO lugar donde se define: los autos andan un 13 % más despacio y el velocímetro no cambia. */
export const ESCALA_VEL = 0.87;
/** km/h para mostrar (HUD, garage) a partir de la velocidad real en m/s */
export const kmhVisible = (v: number) => (v * 3.6) / ESCALA_VEL;
const kmh = (v: number) => (v / 3.6) * ESCALA_VEL;
const a = (id: string, nombre: string, rango: Rango, vel: number, aceleracion: number, agarre: number, derrape: number, masa: number, resistencia: number, desbloqueo: number, colores: number[], descripcion: string): DefAuto =>
  ({ id, nombre, rango, modelo: `/modelos/autos/${id}.glb`, velMax: kmh(vel), aceleracion: aceleracion * 0.72, agarre, derrape, masa, resistencia, desbloqueo, colores, descripcion });

export const AUTOS: DefAuto[] = [
  // ---- buenos: lo que hay en la cuadra
  a('gurrumin', 'Gurrumín 1.4', 'bueno', 222, 11.5, 0.98, 0.45, 980, 0.2, 0, [0x7fb4c9, 0xc9382c, 0xe9e6dc, 0x2f6b4f, 0xe0a526],
    'Chiquito, cumplidor y con olor a pino. Dobla como los dioses, pero en la recta sacá el mate.'),
  a('don_carlos', 'Don Carlos GLX', 'bueno', 232, 11.0, 0.9, 0.5, 1240, 0.35, 0, [0x8f979c, 0x1f3550, 0x6b1f24, 0xd8d3c4, 0x3d4a3a],
    'El sedán del suegro: único dueño, service al día y jamás pasó de tercera. Hasta hoy.'),
  a('remis', 'Remís Trucho', 'bueno', 236, 11.2, 0.86, 0.72, 1290, 0.4, 600, [0xd9d9d4, 0x3b5f8a, 0x74787a, 0x7a2b28],
    'Una puerta de otro color, portaequipaje y ninguna habilitación. De cola larga: se va de atrás y le gusta.'),
  // ---- muy buenos
  a('tachero', 'El Tachero', 'muy_bueno', 252, 12.4, 1, 0.68, 1350, 0.45, 1200, [0x0b0b0d],
    'Negro y amarillo, como corresponde. Conoce todos los atajos y opina de todos los temas.'),
  a('nordelta', 'La Patrona 4x4', 'muy_bueno', 250, 12.1, 0.93, 0.4, 2150, 0.8, 1800, [0xe8e8e6, 0x17191c, 0x5a2030, 0x27455c, 0x8c7b62],
    'Dos toneladas de camioneta para ir a buscar a los chicos. Al que toca, lo estaciona.'),
  a('turbina', 'Turbina del Conurbano', 'muy_bueno', 258, 13.2, 1.02, 0.78, 1040, 0.25, 2600, [0x7a2fd0, 0x18b26b, 0xf04e23, 0x1f8be0, 0xe8e8e8],
    'Alerón de avión, escape de colectivo y luces abajo. El subwoofer pesa más que el motor.'),
  a('baqueana', 'Baqueana Todo Terreno', 'muy_bueno', 246, 12.9, 0.96, 0.6, 2300, 0.92, 3200, [0x5d6b3a, 0xc7862c, 0x2d3236, 0xa8391f, 0xd6c9a8],
    'Defensa, esnórquel y faros de estadio. Cruzó el Impenetrable; la 9 de Julio le parece un trámite.'),
  // ---- excelentes
  a('patrullero', 'Móvil 911', 'excelente', 282, 14.0, 1.08, 0.62, 1620, 0.7, 4500, [0xf0f2f4],
    'Sirena, balizas y prioridad de paso. Nadie sabe quién lo prestó y mejor no preguntar.'),
  a('naranju', 'Naranjú Sport', 'excelente', 288, 14.6, 1.1, 0.82, 1280, 0.35, 5500, [0xff5a12, 0x35c23c, 0xe01f3d, 0xf3c613, 0x2a7de1],
    'Frío, artificial y te deja la lengua de color. La cupé más divertida para ir de costado.'),
  a('cupe_tc', 'La Cupé del Domingo', 'excelente', 298, 13.7, 1.04, 0.74, 1420, 0.6, 6800, [0x1747a6, 0xc81d25, 0x0f6b3c, 0xf2f2f2],
    'Turismo de ruta: trompa larga, número en la puerta y asado en el baúl. Ruge desde Olavarría.'),
  a('flecha', 'Flecha Porteña', 'excelente', 292, 14.3, 1.15, 0.6, 1330, 0.4, 8000, [0xdfe3e6, 0x101215, 0x9a0f1c, 0x24415f, 0xb08a3c],
    'Fina, filosa y con aires de Recoleta. Agarra como si la 9 de Julio tuviera pegamento.'),
  // ---- súper
  a('pampero', 'Pampero GT', 'super', 312, 15.1, 1.2, 0.7, 1310, 0.45, 11000, [0x0f7fd6, 0xf5f5f5, 0xffb300, 0xd3122a, 0x101114],
    'Viene del sudoeste, llega de golpe y despeina a todos. Ensanchada, bajita y con alerón de dos pisos.'),
  a('yaguarete', 'Yaguareté V12', 'super', 322, 15, 1.17, 0.88, 1380, 0.5, 14000, [0xe89a0c, 0x1a1b1e, 0xb5121b, 0xe8e6df],
    'Autóctono, en peligro y peligroso. Doce cilindros, manchas de fábrica y muy poca paciencia.'),
  a('obelisco', 'Obelisco RS', 'super', 330, 14.8, 1.26, 0.66, 1260, 0.4, 18000, [0xf4f4f2, 0x0c0d10, 0x6fc3ea, 0xd1a13a, 0x7d1022],
    'Si le ganaste a todos, te toca. Aleta central, turbinas y aerodinámica digna de festejo.'),
];
export const autoPorId = (id: string) => AUTOS.find((x) => x.id === id) ?? AUTOS[0];

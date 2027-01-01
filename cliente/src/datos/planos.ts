// Planos cinematográficos de cada SÚPER, en segundos desde el disparo y coordenadas de mundo [x, y, z].
import type { PlanoSuper } from '../carrera/camara';
export const PLANOS: Record<string, PlanoSuper> = {
  // los dos terminan justo ANTES del impacto: el golpe se vive manejando
  // arranca al pie de las cargas y retrocede por Alicia Moreau mientras la torre se viene encima, con la trinchera del Bajo al costado (golpea a los 3,7 s)
  torre: { desde: 0.12, hasta: 3.45, fov: 70, de: [-352, 3.2, -14], a: [-350, 5, -64], miraDe: [-312, 36, 20], miraA: [-344, 28, 19] },
  // primero el muelle: el ferry viene a fondo, con la grúa parada en el medio (pega a los 1,3 s). Después, desde la avenida y retrocediendo: revientan las patas, se cortan los cables y la pluma se viene encima (golpea a los 4,8 s)
  grua_puerto: { desde: 0.05, hasta: 4.55, fovDe: 50, fov: 58, de: [-378, 7, -1336], a: [-392, 9, -1334], miraDe: [-318, 12, -1390], miraA: [-346, 16, -1326],
    luego: { desde: 1.6, hasta: 4.55, fovDe: 50, fov: 66, de: [-506, 3, -1234], a: [-536, 5.5, -1236], miraDe: [-372, 38, -1288], miraA: [-430, 15, -1262] } },
  // el carguero viene de frente a ras del agua; la cámara retrocede por encima del puente y queda viendo juntos el puente que vuela y el choque (4,4 s)
  carguero: { desde: 0.12, hasta: 4.32, fovDe: 17, fov: 46, de: [-168, 5, 842], a: [-96, 21, 893], miraDe: [-152, 14, 690], miraA: [-150, 8, 790] },
  // desde la vereda sur: el camión sin frenos entra por al lado de la cámara y revienta contra la base (1,15 s); recién ahí el Obelisco cede y se viene cruzado sobre la avenida (golpea a los 4,85 s)
  obelisco: { desde: 0.05, hasta: 4.6, fovDe: 54, fov: 72, de: [-20, 2.4, 133], a: [-34, 4, 148], miraDe: [-3, 9, 90], miraA: [-30, 17, 84] },
  // desde Ramos Mejía, con la estación a la izquierda: la torre se inclina hacia la cámara, entera, y la cúpula recién se suelta al llegar al piso
  torre_ing: { desde: 0.12, hasta: 3.45, fovDe: 56, fov: 70, de: [652, 3, -1212], a: [636, 4.5, -1226], miraDe: [706, 26, -1204], miraA: [682, 20, -1246] },
  // las cargas corren por la fachada; la cámara retrocede por el eje de la plaza mientras se hunde el cuerpo central
  rosada: { desde: 0.12, hasta: 3.35, fovDe: 50, fov: 64, de: [938, 3.6, 548], a: [914, 5, 545], miraDe: [988, 10, 558], miraA: [986, 9, 558] },
  // desde la calle de la 31, retrocediendo: saltan los pilares y las dos calzadas se vienen abajo de a pedazos hasta quedar de rampa (golpea a los 3,3 s)
  autopista: { desde: 0.12, hasta: 3.1, fovDe: 58, fov: 68, de: [2061, 2.2, 1914], a: [2082, 4, 1941], miraDe: [2030, 10, 1892], miraA: [2034, 5, 1896] },
  // delante del morro y a un costado: el avión entra en picada con las turbinas prendidas y se agranda hasta tapar el cielo (toca a los 3,7 s)
  avion: { desde: 0, hasta: 2.75, fovDe: 27, fov: 41, de: [-1046, 3.6, -742], a: [-1024, 4.6, -732], miraDe: [-1096, 11, -858], miraA: [-970, 4, -773] },
  // desde el pasto, cerca del viaducto: la explosión levanta apenas el tren, los arcos ceden abajo y los coches caen uno atrás de otro y se desparraman (golpea a los 3,6 s)
  lagos: { desde: 0.1, hasta: 2.75, fovDe: 44, fov: 52, de: [-1697, 4, 252], a: [-1692, 7.5, 247], miraDe: [-1618, 9, 134], miraA: [-1628, 3, 190] },
  // desde la orilla del lago, al ras: revienta el anillo, la cúpula salta entera, cae en la curva y se viene rodando a la cámara (golpea a los 3 s)
  planetario: { desde: 0.12, hasta: 2.72, fovDe: 50, fov: 74, de: [-845, 2.4, 194], a: [-846, 2.1, 183], miraDe: [-886, 12, 176], miraA: [-851, 10, 138] },
};

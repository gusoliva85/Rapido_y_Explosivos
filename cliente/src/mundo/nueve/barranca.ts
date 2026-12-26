// La barranca de Plaza San Martín: altura del terreno en metros. Sin three: la usan el suelo, los monumentos y los árboles.
/** meseta de la plaza alta. La real sube 58 escalones: unos ocho metros */
export const ALTO = 7.6;
/** pie de la barranca: Santa Fe, Maipú, la explanada baja de Malvinas, San Martín y Florida */
export const PIE = [372, -925, 400, -926, 440, -940, 474, -972, 505, -1024, 528, -1040, 553, -1032, 572, -1012, 580, -1000, 592, -994, 606, -993, 617, -993, 633, -985, 634, -960, 618, -905, 602, -868, 584, -846, 578, -812, 566, -772, 540, -752, 500, -748, 462, -762, 430, -790, 396, -826, 370, -856, 356, -884];
/** borde de la plaza alta. Del 448,-926 al 583,-884 es el sendero de los balcones tal como está en OpenStreetMap */
export const CRESTA = [378, -905, 390, -912, 420, -915, 448, -926, 470, -945, 484, -961, 492, -967, 500, -970, 513, -972, 528, -971, 539, -968, 556, -960, 566, -953, 581, -941, 588, -927, 591, -916, 591, -906, 588, -894, 583, -884, 572, -862, 562, -840, 554, -818, 530, -800, 480, -790, 450, -800, 425, -822, 405, -850, 385, -868, 374, -885];
const suave = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** distancia al contorno, positiva adentro */
function hondo(P: number[], x: number, z: number) { let d = 1e9, dentro = false; const n = P.length; for (let i = 0, j = n - 2; i < n; j = i, i += 2) { const ax = P[j], az = P[j + 1], bx = P[i], bz = P[i + 1], ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))), u = x - ax - ex * t, w = z - az - ez * t; d = Math.min(d, u * u + w * w); if (bz > z !== az > z && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) dentro = !dentro; } d = Math.sqrt(d); return dentro ? d : -d; }
export function natural(x: number, z: number): number {
  if (x < 354 || x > 636 || z < -1042 || z > -746) return 0; const a = hondo(PIE, x, z); if (a <= 0) return 0; const b = -hondo(CRESTA, x, z); if (b <= 0) return ALTO;
  const r = a / (a + b); return Math.max(0, ALTO * (r * 0.6 + r * r * (3 - 2 * r) * 0.4) - 1.3 * suave(1.2, 3, b) * suave(0.15, 0.4, r) * suave(-930, -942, z)); /* debajo de los balcones hay un muro de contención */
}
let plancha: ((x: number, z: number) => number) | null = null;
/** el módulo de la plaza pasa acá el terreno ya emparejado con la calzada, así los árboles apoyan donde de verdad está el pasto */
export const planchar = (f: (x: number, z: number) => number) => { plancha = f; };
export const barranca = (x: number, z: number) => (plancha ?? natural)(x, z);

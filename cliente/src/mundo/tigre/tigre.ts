// Lugares de la cuarta pista (Tigre y el Puerto de Frutos). Cada módulo arma los suyos; acá se juntan.
import { dentro } from '../geo';
import type { Animacion, Obra } from '../nueve/nueve';
import { Letreros } from '../nueve/piezas';
import { Cosas, despejar, butacas, bancoPlaza, farolParque, hincha, junco, rosal, sentado, valija } from '../costanera/cosas';
import { Pisos } from '../costanera/pisos';
import { sombrilla } from '../costanera/rio';
import { type Malla, Paños, type RGB, TELA } from './partes';
import { estacion, Trenes } from './estacion';
import { parque, rusa } from './parque';
import { casino } from './casino';
import { frutos } from './frutos';
import { rio } from './rio';
import { calles } from './calles';
import { tunel } from './tunel';
import { museo } from './museo';

/** ningún edificio del plano puede quedar adentro de un camino, tampoco de los que abre una SÚPER */
function sacarDelPaso(o: Obra) { const E = o.mapa.edificios; for (const r of o.pista.rutas) for (let i = 0; i < r.n; i += 3) { if (r.y[i] > 2 && r !== o.pista.principal) continue; for (const l of [-1, -0.5, 0, 0.5, 1]) { const w = l * (r.ancho[i] / 2 + 0.6), x = r.x[i] - r.tz[i] * w, z = r.z[i] + r.tx[i] * w; for (let k = E.length - 1; k >= 0; k--) { const e = E[k]; if (Math.abs(e.p[0] - x) < 160 && Math.abs(e.p[1] - z) < 160 && dentro(e.p, x, z)) E.splice(k, 1); } } } }
/** persona parada, liviana: el color tiñe la ropa */
const parado = (piel: RGB, pant: RGB) => (M: Malla) => { const T: RGB = [1, 1, 1]; M.caja(0, 0, 0, 0.32, 0.82, 0.2, 0, pant, TELA); M.caja(0, 0.82, 0, 0.42, 0.6, 0.24, 0, T, TELA); M.caja(0, 1.44, 0, 0.19, 0.25, 0.2, 0, piel, TELA); M.caja(0, 1.6, -0.02, 0.22, 0.12, 0.22, 0, [0.06, 0.04, 0.03], TELA); for (const u of [-1, 1]) { M.viga([u * 0.25, 1.38, 0], [u * 0.29, 0.98, 0.04], 0.1, 0.1, T, TELA); M.viga([u * 0.29, 0.98, 0.04], [u * 0.25, 0.74, 0.14], 0.08, 0.08, piel, TELA); } };
/** saca los edificios del plano que pisan un lugar nuestro: alcanza con que una esquina o el centro caiga adentro */
function limpiar(o: Obra, pol: number[]) { const E = o.mapa.edificios; for (let k = E.length - 1; k >= 0; k--) { const e = E[k].p; let x = 0, z = 0, si = false; for (let i = 0; i < e.length; i += 2) { x += e[i]; z += e[i + 1]; if (dentro(pol, e[i], e[i + 1])) si = true; } if (si || dentro(pol, (2 * x) / e.length, (2 * z) / e.length)) E.splice(k, 1); } }
export function construirTigre(base: Omit<Obra, 'letreros'>): Animacion | null {
  // los carteles van en láminas separadas por zona: así no se dibuja todo junto
  const L = [0, 1, 2, 3].map((): Obra => ({ ...base, letreros: new Letreros(base.bajo) })), [oE, oN, oP, oF] = L, o = oE, X = new Cosas(o), B = new Paños(o.bajo), T = new Trenes(o), pE = new Pisos(), pP = new Pisos(), pM = new Pisos(), pF = new Pisos();
  const PA: [number, number, number] = [0.5, 0.3, 0.19], PB: [number, number, number] = [0.64, 0.44, 0.32], r1 = o.bajo ? 60 : 95;
  X.def('hin_a', r1, 300, hincha(PA, [0.05, 0.07, 0.14])).def('hin_b', r1, 300, hincha(PB, [0.22, 0.2, 0.17])).def('par_a', r1, 400, parado(PA, [0.05, 0.07, 0.14])).def('par_b', r1, 400, parado(PB, [0.22, 0.2, 0.17])).def('asi_a', r1, 300, sentado(PA, [0.06, 0.08, 0.16])).def('asi_b', r1, 300, sentado(PB, [0.25, 0.2, 0.15]));
  X.def('valija', 75, 120, valija).def('butacas', 95, 80, butacas).def('farolito', 260, 130, farolParque, true).def('banco', 110, 90, bancoPlaza).def('sombrilla', 130, 90, sombrilla, true).def('junco', 80, 200, junco).def('rosal_r', 85, 200, rosal([0.75, 0.02, 0.04], 1, o.bajo)).def('rosal_b', 85, 200, rosal([0.92, 0.9, 0.84], 3, o.bajo));
  limpiar(o, [-392, 402, -300, 396, -236, 470, -160, 540, 60, 760, 110, 850, 60, 850, -130, 690, -290, 530, -345, 460, -400, 470]); // estación y andenes
  limpiar(o, [126, -165, 90, -236, 130, -262, 170, -310, 300, -330, 340, -300, 336, -205, 366, -125, 364, -105, 340, -30, 350, 0, 330, 8, 306, -10, 290, -47, 246, -140, 200, -122]); // parque y casino
  limpiar(o, [-170, 212, -150, 150, -80, 112, -40, 170, -66, 220, -95, 225, -110, 275, -140, 275]); limpiar(o, [-250, 190, -222, 165, -205, 190, -235, 215]); // Estación Fluvial, de los dos lados
  limpiar(o, [-190, 350, -160, 318, -118, 300, -100, 345, -112, 400, -150, 395]); // hamburguesería
  limpiar(o, [-1232, -1172, -1180, -1215, -1100, -1215, -1080, -1180, -1110, -1138, -1140, -1100, -1180, -1115, -1190, -1140]); // museo
  despejar(o, (x, z) => dentro([-1232, -1172, -1180, -1215, -1100, -1215, -1060, -1150, -1100, -1110, -1140, -1090, -1190, -1115, -1190, -1140], x, z) || dentro([-420, 400, -330, 350, -296, 396, -236, 470, 90, 850, 60, 850, -345, 465, -410, 490], x, z) && Math.hypot(x + 392, z - 408) > 14);
  estacion(oE, X, pE, T); parque(oP, X, pP, B); casino(oP, X, pP);
  museo(oN, X, pM, B);
  calles(oE, X, pE, B); tunel(oE, T);
  rio(oN, X, pM, B);
  frutos(oF, X, pF, B);
  sacarDelPaso(o); T.construir(); B.construir(o);
  const ver = [pE, pP, pM, pF].map((p) => p.construir(o.U, o.grupo)), xs = X.terminar(o.grupo); for (const q of L) q.letreros.construir(o.U, o.grupo);
  let t = 0;
  return (dt, cam) => { t += dt; for (const v of ver) v(cam.position.x, cam.position.z); xs(cam); rusa(t); };
}

// Lugares de la tercera pista (De la 31 a los lagos). Cada módulo arma los suyos; acá se juntan.
import type { Mesh } from 'three';
import { dentro } from '../geo';
import type { Animacion, Obra } from '../nueve/nueve';
import { Letreros } from '../nueve/piezas';
import { laminas } from '../nueve/ferro';
import { barrio } from './lamina';
import { villa } from './villa';
import { illia } from './illia';
import { playon } from './playon';
import { puerto } from './puerto';
import { castillo } from './castillo';
import { aeroparque } from './aeroparque';
import { hipodromo } from './hipodromo';
import { viaducto } from './viaducto';
import { rosedal } from './rosedal';
import { planetario } from './planetario';
import { japones } from './japones';
import { manzanas } from './manzanas';
import { recoleta } from './recoleta';
import { pescador, rio, sombrilla } from './rio';
import { fondo } from './fondo';
import { perimetro } from './perimetro';
import { clubes } from './clubes';
import { salguero } from './salguero';
import { sueltos } from '../sueltos';
import { bancoPlaza, trampa, bote, cerezo, junco, piedra, pinoJ, toro, butacas, cono, Cosas, farolParque, hincha, rosal, sentado, valija } from './cosas';

/** ningún edificio del plano puede quedar adentro de un camino, tampoco de los que abre una SÚPER */
function sacarDelPaso(o: Obra) { const E = o.mapa.edificios; for (const r of o.pista.rutas) for (let i = 0; i < r.n; i += 3) { if (r.y[i] > 2 && r !== o.pista.principal) continue; for (const l of [-1, -0.5, 0, 0.5, 1]) { const w = l * (r.ancho[i] / 2 + 0.6), x = r.x[i] - r.tz[i] * w, z = r.z[i] + r.tx[i] * w; for (let k = E.length - 1; k >= 0; k--) { const e = E[k]; if (Math.abs(e.p[0] - x) < 160 && Math.abs(e.p[1] - z) < 160 && dentro(e.p, x, z)) E.splice(k, 1); } } } }
export function construirCostanera(base: Omit<Obra, 'letreros'>): Animacion | null {
  const o: Obra = { ...base, letreros: new Letreros(base.bajo) }, o2: Obra = { ...base, letreros: new Letreros(base.bajo) }, o3: Obra = { ...base, letreros: new Letreros(base.bajo) }, o5: Obra = { ...base, letreros: new Letreros(base.bajo) }, o4: Obra = { ...base, letreros: new Letreros(base.bajo) }, o6: Obra = { ...base, letreros: new Letreros(base.bajo) }, A: Animacion[] = [], X = new Cosas(o);
  X.def('valija', 75, 160, valija).def('cono', 90, 90, cono).def('butacas', 95, 120, butacas).def('sent_a', 80, 150, sentado([0.5, 0.3, 0.19], [0.05, 0.07, 0.14])).def('sent_b', 80, 150, sentado([0.62, 0.42, 0.3], [0.2, 0.18, 0.15]));
  X.def('luz_azul', 260, 260, (M) => { M.tubo([0, 0, 0], [0, 0.35, 0], 0.05, 0.05, 5, [0.7, 0.5, 0.04], [0.45, 0.08, 0]); M.caja(0, 0.35, 0, 0.17, 0.2, 0.17, 0, [0.05, 0.2, 1], [0.3, 0, 0.7]); }).def('luz_blanca', 320, 160, (M) => { M.tubo([0, 0, 0], [0, 0.3, 0], 0.06, 0.06, 5, [0.7, 0.5, 0.04], [0.45, 0.08, 0]); M.caja(0, 0.3, 0, 0.2, 0.22, 0.2, 0, [1, 0.95, 0.85], [0.3, 0, 0.7]); });
  const PA: [number, number, number] = [0.5, 0.3, 0.19], PB: [number, number, number] = [0.64, 0.44, 0.32], r1 = o.bajo ? 60 : 95; X.def('hin_a', r1, 420, hincha(PA, [0.05, 0.07, 0.14])).def('hin_b', r1, 420, hincha(PB, [0.22, 0.2, 0.17])).def('asi_a', r1, 420, sentado(PA, [0.06, 0.08, 0.16])).def('asi_b', r1, 420, sentado(PB, [0.25, 0.2, 0.15]));
  X.def('lejano', 420, 2600, (M) => { M.caja(0, 0, 0, 0.42, 1.25, 0.26, 0, [0.9, 0.9, 0.9], [0.85, 0, 0]); M.quad([-0.12, 1.25, 0.1], [0.12, 1.25, 0.1], [0.12, 1.55, 0.1], [-0.12, 1.55, 0.1], PA, [0.8, 0, 0]); }, false, 95);
  X.def('rosal_r', 85, 230, rosal([0.75, 0.02, 0.04], 1, o.bajo)).def('rosal_p', 85, 230, rosal([0.95, 0.32, 0.45], 2, o.bajo)).def('rosal_b', 85, 230, rosal([0.92, 0.9, 0.84], 3, o.bajo)).def('rosal_a', 85, 230, rosal([0.95, 0.66, 0.05], 4, o.bajo)).def('farolito', 260, 130, farolParque, true).def('banco', 110, 90, bancoPlaza);
  X.def('sombrilla', 130, 90, sombrilla, true).def('pescador_a', 130, 70, pescador(PA, [0.05, 0.08, 0.16])).def('pescador_b', 130, 70, pescador(PB, [0.3, 0.27, 0.2])).def('bote', 170, 24, bote).def('piedra', 110, 240, piedra).def('junco', 80, 160, junco).def('toro', 140, 60, toro, true).def('cerezo_a', 260, 60, cerezo(3), true).def('pino_a', 230, 50, pinoJ(1), true).def('pino_b', 230, 50, pinoJ(9), true).def('luz_led', 200, 110, (M) => { M.tubo([0, 0, 0], [0, 0.75, 0], 0.09, 0.09, 6, [0.05, 0.05, 0.06], [0.45, 0.08, 0]); M.tubo([0, 0.75, 0], [0, 0.95, 0], 0.1, 0.1, 6, [1, 1, 1], [0.3, 0, 1], true); });
  /* regla 175: lo que hay en el piso de cada lugar que se atraviesa */ { const P = o.pista, sin = (_: number, x: number, __: number, z: number) => !trampa(o, x, z, 9), T0 = P.sDe(2044, 2086), V0 = P.sDe(2270, 2110); sueltos(o, T0 + 6, T0 + 175, 8, ['cajones', 'cesto', 'banco', 'cajones', 'carrito'], { sem: 11, giro: 1.2, si: sin }); sueltos(o, V0 + 30, V0 + 800, 22, ['cajones', 'cesto', 'mesacafe', 'valija', 'cesto', 'banco'], { sem: 12, giro: 1, borde: 1.3, si: sin }); sueltos(o, P.sDe(655, 257) + 5, P.sDe(565, 197) - 6, 6, ['pizarra', 'sillon', 'banco', 'pizarra', 'mesita'], { sem: 13, giro: 1.5, si: sin }); }
  const H = barrio(o); villa(o, H); illia(o, H); playon(o, H); puerto(o, H); A.push(castillo(o, H)); A.push(aeroparque(o2, X)); A.push(viaducto(o3)); A.push(hipodromo(o5, X)); A.push(rosedal(o3, X)); A.push(planetario(o3, X)); A.push(japones(o3, X)); A.push(rio(o4, X)); A.push(recoleta(o4, X)); A.push(clubes(o5, X)); A.push(salguero(o6, X)); manzanas(o); A.push(fondo(o4, X)); A.push(perimetro(o5, X)); sacarDelPaso(o);
  const J = laminas(o); J.playa.construir(J.mat, o.grupo, 'solido_lam_', !o.bajo); const ver = H.terminar(); A.push((_, cam) => ver(cam.position.x, cam.position.z)); const xs = X.terminar(o.grupo); A.push((_, cam) => xs(cam));
  o.letreros.construir(o.U, o.grupo); o2.letreros.construir(o.U, o.grupo); o3.letreros.construir(o.U, o.grupo); o4.letreros.construir(o.U, o.grupo); o5.letreros.construir(o.U, o.grupo); o6.letreros.construir(o.U, o.grupo);
  // el barrio y el playón no se dibujan desde la otra punta del mapa: a más de un kilómetro los tapan la bruma y los edificios
  let lejanas: { m: Mesh; x: number; z: number; r: number }[] | null = null, mira = 0; const juntar = () => { const L: { m: Mesh; x: number; z: number; r: number }[] = []; o.grupo.traverse((h) => { const m = h as Mesh; if (!m.isMesh || !/^solido_(barrio|lam)_/.test(m.name)) return; m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere!; L.push({ m, x: b.center.x, z: b.center.z, r: b.radius }); }); return L; };
  A.push((_, cam) => { lejanas ??= juntar(); if (mira++ % 10) return; for (const q of lejanas) q.m.visible = Math.hypot(q.x - cam.position.x, q.z - cam.position.z) - q.r < 1100; });
  return (dt, cam) => { for (const f of A) f(dt, cam); };
}

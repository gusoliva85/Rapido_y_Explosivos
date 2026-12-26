// ¿Cuánto se gana por el atajo de la vereda de Florida? node herramientas/prueba-atajo.mjs
// Corre el mismo tramo por la calle y por la vereda (derecho rompiendo todo, buscando el hueco, y mal manejado) con varios autos, y dice los segundos de diferencia.
import { Pista } from '../cliente/src/nucleo/pista.ts'; import { CIRCUITOS } from '../cliente/src/datos/circuitos.ts'; import { AUTOS } from '../cliente/src/autos/catalogo.ts';
import { agarreLateral, estadoInicial, frenada, simularAuto } from '../cliente/src/autos/fisica.ts'; import { PUESTOS_VEREDA, ROMPIBLES, toca } from '../cliente/src/mundo/rompibles-tipos.ts';
const def = CIRCUITOS.nueve_julio_obelisco, lim = (v, a, b) => Math.max(a, Math.min(b, v));
function correr(auto, ruta, modo) {
  const pista = new Pista(def), V = pista.ruta('vereda'), s0 = V.desde - 160, meta = pista.envolver(V.hasta + 120), e = estadoInicial(pista, s0, ruta === 'vereda' ? 3.5 : 0), k = pista.muestra(s0), rota = new Set(); e.vx = k.tx * 42; e.vz = k.tz * 42;
  const P = PUESTOS_VEREDA.map(([t, s, l, g = 0]) => { const p = pista.punto(s, l, V); return { t, s, l, x: p.x, z: p.z, ru: p.rumbo + g }; }); let t = 0, golpes = 0; const dt = 1 / 60, ev = [];
  for (; t < 40; t += dt) {
    const v = Math.hypot(e.vx, e.vz), enV = ruta === 'vereda' && (e.ruta === 'vereda' || pista.delta(V.desde - 45, e.sPrincipal) > 0) && pista.delta(e.sPrincipal, pista.envolver(V.hasta)) > 8;
    // lateral que busca: en la vereda 'limpio' elige el lado libre de la próxima hilera
    const sV = e.ruta === 'vereda' ? e.s : pista.delta(V.desde, e.sPrincipal), ade = 7 + v * 0.32; let lat = 0; if (enV && modo === 'limpio') { const q = P.filter((p) => p.t !== 'pizarra' && p.s > sV + 1 && p.s < sV + 26)[0]; if (q) lat = q.l > 0 || P.some((p) => Math.abs(p.s - q.s) < 4 && p.l > 2) ? -2.9 : 2.9; }
    const M = (d) => (enV ? (sV + d < 0 ? pista.punto(pista.envolver(V.desde + sV + d), 3.5) : pista.punto(sV + d, sV > 45 && sV < 125 ? lat : 0, V)) : pista.punto(pista.envolver((e.ruta === 'vereda' ? pista.sPrincipalDe(V, e.s) : e.s) + d), 0)), m = M(ade);
    let dir = Math.atan2(m.x - e.x, m.z - e.z) - Math.atan2(e.vx, e.vz); dir = lim(-Math.atan2(Math.sin(dir), Math.cos(dir)) * 4, -1, 1); if (modo === 'mal') dir = lim(dir + 0.7 * Math.sin(t * 2.3), -1, 1);
    let tope = 99; for (let d = 0; d < 90; d += 6) { const c = Math.abs((enV ? pista.muestra(Math.max(0, sV + d), sV + d < V.largo ? V : pista.principal) : pista.muestra(pista.envolver(e.sPrincipal + d))).curva); tope = Math.min(tope, Math.sqrt((agarreLateral(auto) * 0.88) / Math.max(c, 1e-4) + 2 * frenada(auto) * 0.75 * d)); }
    if (modo === 'limpio' && enV && sV > 20 && sV < 122) tope = Math.min(tope, 26);
    ev.length = 0; simularAuto(e, { acelerar: v < tope ? 1 : 0, frenar: v > tope + 1.5 ? 0.9 : 0, direccion: dir, derrape: false }, auto, pista, dt, ev); for (const x of ev) if (x.tipo === 'golpe') golpes++;
    if (e.ruta === 'vereda') P.forEach((p, i) => { if (!rota.has(i) && toca(p.t, p.x, p.z, p.ru, e.x, e.z, e.rumbo)) { rota.add(i); const f = 1 - ROMPIBLES[p.t].frena; e.vx *= f; e.vz *= f; } });
    if (pista.delta(meta, e.sPrincipal) > 0 && pista.delta(meta, e.sPrincipal) < 60) break;
  }
  return { t, golpes, rota: rota.size, sale: Math.hypot(e.vx, e.vz) };
}
const autos = [AUTOS[0], AUTOS[AUTOS.length >> 1], AUTOS[AUTOS.length - 1]];
for (const a of autos) { const c = correr(a, 'principal', 'normal'), L = ['derecho', 'limpio', 'mal'].map((m) => { const r = correr(a, 'vereda', m); return `${m} ${(c.t - r.t >= 0 ? '+' : '') + (c.t - r.t).toFixed(2)} s (${r.rota} rotos, ${r.golpes} golpes, sale a ${(r.sale * 3.6) | 0})`; }); console.log(`${a.nombre}: calle ${c.t.toFixed(2)} s, sale a ${(c.sale * 3.6) | 0} · gana por la vereda: ${L.join(' · ')}`); }

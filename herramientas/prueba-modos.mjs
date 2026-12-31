// Los tres modos con todos los autos y las cuatro dificultades del menú: node herramientas/prueba-modos.mjs [carrera|tramo|eliminacion] [--detalle]   (sin modo, los tres)
// Que terminen, que no haya rivales trabados, que el avance y los puestos no salten, y que la eliminación le dé tiempo a un novato.
import { AUTOS } from '../cliente/src/autos/catalogo.ts';
import { PILOTOS, atender, carrera, repartir } from './piloto-humano.mjs';

if (process.send) atender((q) => {
  const P = new Map(); let nan = false, salto = 0, dondeSalta = '', trabado = 0, donde = '', bailes = 0; const cambios = [];
  const R = carrera({ ...q, piloto: PILOTOS[q.piloto], enPaso(L, R, dt) {
    if (L.fase !== 'corriendo') return; for (const c of L.corredores) {
      if (c.eliminado) continue; const e = c.e, a = P.get(c), v = Math.hypot(e.vx, e.vz); if (!Number.isFinite(e.x + e.y + e.z + v + c.progreso)) nan = true;
      const b = { p: c.progreso, puesto: c.puesto, roto: e.destruido > 0, quieto: !c.termino && e.destruido <= 0 && v < 4 && L.tiempo > 4 ? (a?.quieto ?? 0) + dt : 0 }; P.set(c, b); if (!a) continue;
      if (!a.roto && !b.roto && e.invulnerable < 2.1) { const d = Math.abs(b.p - a.p); if (d > salto) { salto = d; dondeSalta = `${e.ruta} ${e.s | 0}`; } } if (!c.jugador && b.quieto > trabado) { trabado = b.quieto; donde = `${e.ruta} ${e.s | 0}`; }
      if (c.jugador && b.puesto !== a.puesto && !b.roto /* chocado lo pasan todos: es de verdad, no un puesto que titila */) { cambios.push([L.tiempo, Math.sign(b.puesto - a.puesto)]); while (cambios[0][0] < L.tiempo - 1) cambios.shift(); bailes = Math.max(bailes, cambios.reduce((n, x, i) => n + +(i > 0 && x[1] !== cambios[i - 1][1]), 0)); /* titila el que va y vuelve: si lo pasan siete seguidos, perdió siete puestos de verdad */ }
    } } });
  return { q, fin: R.L.fase === 'fin', T: R.L.tiempo, nan, salto, dondeSalta, trabado, donde, bailes, puesto: R.j.puesto, eliminado: R.j.eliminado, unicos: new Set(R.L.filas().map((f) => f.puesto)).size, muertes: R.muertes.length };
});
else {
  const T0 = performance.now(), pide = process.argv[2]?.startsWith('--') ? null : process.argv[2], detalle = process.argv.includes('--detalle'), D = [0.2, 0.5, 0.75, 1], Q = []; let mal = 0; const falla = (t) => { mal++; console.log('  FALLA:', t); }, media = (l, f) => l.reduce((a, x) => a + f(x), 0) / l.length;
  for (const modo of ['carrera', 'tramo', 'eliminacion']) if (!pide || pide === modo) for (const dif of D) for (const [i, a] of AUTOS.entries()) for (const piloto of modo === 'eliminacion' ? ['torpe', 'medio'] : [i % 2 ? 'medio' : 'torpe']) Q.push({ modo, vueltas: modo === 'carrera' && process.env.CIRC !== 'costanera_lagos' ? 2 : 1, dif, auto: a.id, sem: i + 60, piloto });
  // el aviso del novato es una proporción: con 28 carreras lo decidía la suerte (la misma pista daba entre 1 y 5 últimos puestos)
  if (!pide || pide === 'eliminacion') for (const dif of [0.2, 0.5]) for (let k = 1; k < 5; k++) for (const [i, a] of AUTOS.entries()) Q.push({ modo: 'eliminacion', vueltas: 1, dif, auto: a.id, sem: i + 60 + k * 100, piloto: 'torpe' });
  const r = await repartir(import.meta.url, Q);
  for (const x of r) { const n = `${x.q.modo} dif ${x.q.dif} ${x.q.auto} ${x.q.piloto}`; if (!x.fin) falla(n + ': no termina'); if (x.nan) falla(n + ': NaN'); if (x.unicos !== 8) falla(n + ': puestos repetidos'); if (x.trabado > 6) falla(`${n}: un rival trabado ${x.trabado.toFixed(1)} s en ${x.donde}`); if (x.salto > 30) falla(`${n}: el avance salta ${x.salto.toFixed(0)} m en ${x.dondeSalta}`); if (x.bailes > 3) falla(`${n}: el puesto va y vuelve ${x.bailes} veces en un segundo`); if (detalle) console.log(`  ${n.padEnd(42)} ${x.T.toFixed(0)} s · ${x.puesto}.º · salto ${x.salto.toFixed(1)} m ${x.dondeSalta} · trabado ${x.trabado.toFixed(1)} s ${x.donde} · cambios ${x.bailes}`); }
  for (const modo of ['carrera', 'tramo', 'eliminacion']) for (const dif of D) { const l = r.filter((x) => x.q.modo === modo && x.q.dif === dif); if (!l.length) continue; const e = modo === 'eliminacion' ? ['torpe', 'medio'].map((p) => { const z = l.filter((x) => x.q.piloto === p); return `${p}: dura ${media(z, (x) => x.T).toFixed(0)} s, gana ${z.filter((x) => x.puesto === 1).length}, sale primero ${z.filter((x) => x.puesto === 8).length} de ${z.length}`; }).join(' · ') : `${media(l, (x) => x.T).toFixed(0)} s`; console.log(`${modo.padEnd(11)} dif ${String(dif).padEnd(4)} puesto medio ${media(l, (x) => x.puesto).toFixed(1)} · ${e} · peor trabado ${Math.max(...l.map((x) => x.trabado)).toFixed(1)} s · mayor salto ${Math.max(...l.map((x) => x.salto)).toFixed(1)} m · más cambios de puesto en 1 s ${Math.max(...l.map((x) => x.bailes))}`); }
  { const z = r.filter((x) => x.q.modo === 'eliminacion' && x.q.dif <= 0.5 && x.q.piloto === 'torpe'); if (z.length) { if (z.filter((x) => x.puesto === 8).length > z.length * 0.15) falla('eliminación: al novato lo sacan primero seguido'); if (media(z, (x) => x.T) < 90) falla('eliminación: al novato le dura muy poco'); } }
  console.log(`\n${mal ? mal + ' FALLAS' : 'TODO BIEN'} · ${((performance.now() - T0) / 1000).toFixed(1)} s`); process.exit(mal ? 1 : 0);
}

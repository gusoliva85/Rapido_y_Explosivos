// Después de cada SÚPER tiene que quedar un solo camino y nadie se puede trabar ni caer. node herramientas/prueba-rutas.mjs [súper]   (con el id de una SÚPER, sólo esa y dice dónde se destruyen)
// Larga autos a muchas velocidades y desvíos hacia la bifurcación, con manejo malo a propósito, y también los sorprende adentro del tramo que se corta.
import { Pista } from '../cliente/src/nucleo/pista.ts'; import { CIRCUITOS } from '../cliente/src/datos/circuitos.ts'; import { AUTOS } from '../cliente/src/autos/catalogo.ts';
import { estadoInicial, ponerManejo, simularAuto } from '../cliente/src/autos/fisica.ts'; import { manejoNuevo } from '../cliente/src/autos/dinamica.ts'; if (process.env.MANEJO) ponerManejo(process.env.MANEJO);
let mal = 0; const falla = (t) => { mal++; if (mal < 25) console.log('  MAL', t); }, lim = (v, a, b) => Math.max(a, Math.min(b, v));
for (const def of Object.values(CIRCUITOS)) for (const det of def.detonadores.filter((d) => d.nivel === 2 && (!process.argv[2] || d.id === process.argv[2]))) {
  const p0 = new Pista(def), alt0 = p0.ruta(det.abreRuta), solo = p0.def.alternas.find((a) => a.id === det.abreRuta).vacios?.length; let casos = 0, golpes = 0, caidas = 0, peor = 0;
  const correr = (arranca, lat, v, modo, antes, auto) => {
    casos++; const pista = new Pista(def); if (antes) pista.aplicarCambio(det.abreRuta, det.corta); const e = estadoInicial(pista, pista.envolver(arranca), lat), k = pista.muestra(pista.envolver(arranca)); e.vx = k.tx * v; e.vz = k.tz * v; if (!antes) pista.aplicarCambio(det.abreRuta, det.corta);
    const ev = [], dt = 1 / 60; let quieto = 0, t = 0, fase = casos * 1.7, muerto = false; const meta = alt0.largo * 0.97; let listo = false;
    for (; t < 150 && !listo; t += dt) {
      const m = pista.muestra(e.s + 8 + Math.hypot(e.vx, e.vz) * 0.4, e.ruta), vv = Math.hypot(e.vx, e.vz), rumbo = Math.atan2(e.vx, e.vz); let quiere = Math.atan2(m.x - e.x, m.z - e.z); if (vv < 4) quiere = Math.atan2(m.x - e.x, m.z - e.z);
      const d = Math.atan2(Math.sin(quiere - (vv < 4 ? e.rumbo : rumbo)), Math.cos(quiere - (vv < 4 ? e.rumbo : rumbo))); let dir = lim(-d * 3, -1, 1); if (modo === 'torcido') dir = lim(dir + 0.9 * Math.sin(t * 1.3 + fase), -1, 1); if (modo === 'pegado') dir = lim(dir + (lat > 0 ? 0.45 : -0.45), -1, 1);
      const tope = modo === 'lento' && (e.ruta === 'principal' || (e.s < 220 && alt0.fondo < -3) || (alt0.fondo > -3 && e.s > 560 && e.s < 940)) ? 9 : modo === 'fondo' ? 99 : 48, ent = { acelerar: vv < tope ? 1 : 0, frenar: vv > tope + 5 ? 0.4 : 0, direccion: dir, derrape: false }, antesDest = e.destruido; ev.length = 0; simularAuto(e, ent, auto, pista, dt, ev);
      for (const x of ev) if (x.tipo === 'golpe') golpes++; if (e.destruido > 0 && antesDest <= 0) { caidas++; if (process.argv[2]) console.log(`  ${e.ruta} s=${e.s.toFixed(0)} (${e.x.toFixed(0)}, ${e.z.toFixed(0)}) · ${modo}, largó a ${v} m/s, lateral ${lat}, desde ${arranca - alt0.desde | 0}`); const pared = manejoNuevo() && ev.some((x) => x.tipo === 'destruido' && x.valor === 2); /* regla 94: el que no frena y va de punta a una pared se destruye; caerse o quedar enterrado, nunca */ if (!solo && !pared) falla(`${det.id}: se destruyó en ${e.ruta} s=${e.s.toFixed(0)} (${e.x.toFixed(0)},${e.y.toFixed(1)},${e.z.toFixed(0)}) · ${modo}, ${v} m/s, lateral ${lat}`); }
      if (vv < 2.2 && e.destruido <= 0) quieto += dt; else quieto = 0; if (quieto > 2.2) { falla(`${det.id}: trabado en ${e.ruta} s=${e.s.toFixed(0)} (${e.x.toFixed(0)},${e.z.toFixed(0)}) · ${modo}, ${v} m/s, lateral ${lat}, arranca ${arranca | 0}`); break; }
      const A = pista.ruta(e.ruta); if ((A === pista.ruta(det.abreRuta) && e.s > meta) || (e.ruta === 'principal' && t > 3 && pista.delta(pista.envolver(alt0.hasta), e.sPrincipal) > 0 && pista.delta(pista.envolver(alt0.hasta), e.sPrincipal) < 300)) listo = true; if (!Number.isFinite(e.x)) { falla('NaN'); break; }
    }
    if (!listo && quieto <= 2.2) falla(`${det.id}: no llegó al final (${e.ruta} s=${e.s.toFixed(0)}, ${modo}, ${v} m/s, lateral ${lat}, arranca ${arranca | 0})`); peor = Math.max(peor, t);
  };
  for (const [i, modo] of ['normal', 'lento', 'fondo', 'torcido', 'pegado'].entries()) for (const v of [6, 25, 55]) for (const lat of [-7, 0, 7]) correr(alt0.desde - 130, lat, v, modo, true, AUTOS[(i * 3 + casos) % AUTOS.length]);
  for (let s = alt0.desde - 20; s < alt0.desde + 200; s += 20) for (const lat of [-7, 0, 7]) correr(s, lat, 40, 'normal', false, AUTOS[casos % AUTOS.length]); // los agarra pasando
  if (caidas > casos * 0.2) falla(`${det.id}: se destruyen ${caidas} de ${casos}`);
  console.log(`${det.id}: ${casos} recorridos · ${golpes} golpes contra los bordes · ${caidas} destrozos · el más lento ${peor.toFixed(0)} s`);
  // lo que deja de ser calle no puede seguir contando como calle para el que llega
  const q = new Pista(def), P = q.principal; q.aplicarCambio(det.abreRuta, det.corta); const r = q.ruta(det.abreRuta); let bocas = 0; for (let s = r.desde + 4; s < r.hasta - 4; s += 4) { const m = q.muestra(q.envolver(s)), z = q.proyectar(m.x, m.z, m.y); if (z.ruta === P && z.exceso < 0 && q.enCorte(z.s)) bocas++; } if (bocas) falla(`${det.id}: ${bocas} puntos de la calle vieja siguen abiertos`);
}
console.log(mal ? `\n${mal} FALLAS` : '\nTODO BIEN'); process.exit(mal ? 1 : 0);

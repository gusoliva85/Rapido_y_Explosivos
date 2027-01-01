// Recorrido libre sin gráficos: CIRC=<circuito> node herramientas/prueba-libre.mjs [minutos simulados]   (los tres circuitos se pueden correr a la vez)
// Va solo, no termina nunca, la barra está siempre llena, se ofrecen las trampas sin rivales y se pueden tirar todas las SÚPER.
import { AUTOS, LogicaCarrera, PilotoIA, Pista, def, detonables, fisicaArcade, prepararLineas } from './piloto-humano.mjs';
const MIN = +(process.argv[2] ?? 16), pista = new Pista(def); prepararLineas(pista); const D = detonables(pista), dt = 1 / 60, auto = AUTOS[0]; let mal = 0, fin = false; const voladas = new Set(), supers = new Set(), ofrecidas = new Set(); const probar = (n, ok, d = '') => { if (!ok) mal++; console.log(`  ${ok ? 'ok   ' : 'FALLA'} ${n}${d !== '' ? ` (${d})` : ''}`); };
const L = new LogicaCarrera({ circuito: def.id, modo: 'libre', vueltas: 1, horario: 'dia', auto: auto.id, color: 0, piloto: 'base', rivales: 0, dificultad: 0.5 }, pista, D, fisicaArcade, { fin: () => { fin = true; }, detonado: (d) => { voladas.add(d.def.id); if (d.def.nivel === 2) supers.add(d.def.id); } });
const yo = L.agregar('yo', 'Vos', auto, 0, null, true, 0), ia = new PilotoIA(auto, 0.6, 7); L.largar(); probar('arranca sin cuenta regresiva', L.fase === 'corriendo');
let minima = 3, nan = false, muertes = 0, antes = 0, lento = 0;
for (let t = 0; t < MIN * 60; t += dt) {
  const q = ia.decidir(yo.e, [yo.e], pista, D, dt, 3), v = Math.hypot(yo.e.vx, yo.e.vz), despacio = Math.floor(t / 90) % 2 === 0; if (despacio && v > 16) { q.entrada.acelerar = 0; lento += dt; } // tramos a paso de paseo y tramos a fondo
  for (const n of [2, 1]) { const o = L.ofertaDe(yo, n); if (!o) continue; ofrecidas.add(o.d.def.id); if (n === 2) L.pedirSuper(o.d.def.id, yo); else L.pedirDetonacion(o.d.def.id, yo); }
  L.paso(dt, q.entrada); if (L.ofertaDe(yo)) minima = Math.min(minima, yo.energia); if (!Number.isFinite(yo.e.x + yo.e.z + yo.progreso)) { nan = true; break; } if (yo.e.destruido > 0 && antes <= 0) muertes++; antes = yo.e.destruido;
}
const S = def.detonadores.filter((d) => d.nivel === 2).length; probar('no termina nunca', !fin && L.fase === 'corriendo', `${(yo.progreso / pista.largo).toFixed(1)} vueltas en ${MIN} min`); probar('la posición no se rompe', !nan); probar('se ofrecen trampas sin rivales', voladas.size - supers.size > 5, `${voladas.size - supers.size} distintas`); probar('se pueden tirar todas las SÚPER', supers.size === S, `${supers.size} de ${S}: ${[...supers].join()}`); L.paso(dt, { acelerar: 0, frenar: 0, direccion: 0, derrape: false }); probar('la barra vuelve a estar llena', yo.energia === 3 && !yo.superUsada); probar('da vueltas', yo.progreso > pista.largo, `${muertes} choques`);
console.log(mal ? `${mal} FALLAS` : 'TODO BIEN'); process.exit(mal ? 1 : 0);

// Largada: cuántos toques hay entre autos en los primeros segundos, cuántos suenan y cuánto sacuden la cámara del jugador.
// Uso: node herramientas/prueba-largada.mjs [SEM=12] [DET=1 muestra cada caso]
import { carrera, PILOTOS } from './piloto-humano.mjs';
// RYE_SRC=/carpeta/src/ mide otra versión, para comparar.
const pega = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 26) return false; for (const r of [a.rumbo, b.rumbo]) for (const [x, z] of [[Math.sin(r), Math.cos(r)], [-Math.cos(r), Math.sin(r)]]) { let R = 0.1; for (const o of [a, b]) R += 2.25 * Math.abs(Math.sin(o.rumbo) * x + Math.cos(o.rumbo) * z) + 0.96 * Math.abs(-Math.cos(o.rumbo) * x + Math.sin(o.rumbo) * z); if (Math.abs(dx * x + dz * z) > R) return false; } return true; };
const N = +(process.env.SEM ?? 12), T = 14;
const medir = (auto, dif, piloto, sem) => {
  const x = { mios: 0, otros: 0, mFuerte: 0, seg: new Array(T).fill(0), segO: new Array(T).fill(0), max: 0, junto: 0, tr: 0, cm: 0, co: 0 };
  const R = carrera({ auto, dif, sem, piloto: PILOTOS[piloto], detona: false, max: T, enPaso(L, R, dt) {
    if (L.fase !== 'corriendo') return; const s = Math.min(T - 1, L.tiempo | 0), C = L.corredores; for (let i = 0; i < C.length; i++) for (let j = 0; j < i; j++) if (pega(C[i].e, C[j].e)) x[C[i].jugador || C[j].jugador ? 'cm' : 'co'] += dt;
    for (const c of L.corredores) for (const ev of c.eventos) if (ev.tipo === 'golpe' && ev.roce === undefined) { if (c.jugador) { x.mios++; x.seg[s]++; x.max = Math.max(x.max, ev.valor); if (ev.valor > 5) x.mFuerte++; x.tr += Math.min(.5, ev.valor / 40); } else { x.otros += .5; x.segO[s] += .5; } }
  } });
  x.puesto = R.j.puesto; x.v = Math.hypot(R.j.e.vx, R.j.e.vz); const p = R.L.corredores.map((c) => c.progreso).sort((a, b) => b - a); x.largo = p[0] - p.at(-1); x.avance = R.j.progreso; return x;
};
for (const [auto, dif, piloto] of [['gurrumin', .2, 'torpe'], ['gurrumin', .5, 'medio'], ['gurrumin', .9, 'bueno'], ['pampero', .5, 'medio']]) {
  const L = []; for (let s = 1; s <= N; s++) { try { L.push(medir(auto, dif, piloto, s)); } catch (e) { console.log(auto, e.message); break; } } if (!L.length) continue;
  const m = (k) => L.reduce((a, q) => a + q[k], 0) / L.length, t = (k) => Array.from({ length: T }, (_, i) => (L.reduce((a, q) => a + q[k][i], 0) / L.length).toFixed(1)).join(' ');
  console.log(`${auto} dif ${dif} ${piloto}: toques míos ${m('mios').toFixed(1)} (${m('mFuerte').toFixed(1)} de más de 5 m/s, máx ${m('max').toFixed(1)}), entre otros ${m('otros').toFixed(1)}, sacudida ${m('tr').toFixed(2)}, puesto ${m('puesto').toFixed(1)}, pelotón ${m('largo').toFixed(0)} m, avance ${m('avance').toFixed(0)} m, pegados de verdad: yo ${m('cm').toFixed(2)} s, otros ${m('co').toFixed(2)} s\n   míos/s  ${t('seg')}\n   otros/s ${t('segO')}`);
}

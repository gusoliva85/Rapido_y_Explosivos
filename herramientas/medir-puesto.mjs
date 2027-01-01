// En qué puesto termina una persona simulada, con muchas carreras de un solo caso (24 no alcanzan: el puesto medio se mueve ±0,4 por suerte).
// CIRC=<circuito> node herramientas/medir-puesto.mjs 0.9 medio [carreras]
import { PILOTOS, atender, carrera, repartir } from './piloto-humano.mjs';
if (process.send) atender((q) => { const R = carrera({ ...q, piloto: PILOTOS[q.piloto] }); return { p: R.j.puesto, c: R.cerca70 / R.L.tiempo }; });
else { const [dif, piloto, n = 90] = process.argv.slice(2), A = ['gurrumin', 'naranju', 'obelisco'], largo = process.env.CIRC === 'costanera_lagos';
  const r = await repartir(import.meta.url, Array.from({ length: +n }, (_, i) => ({ modo: 'carrera', vueltas: largo ? 1 : 2, dif: +dif, piloto, auto: A[i % 3], sem: 1 + ((i / 3) | 0) }))), m = r.reduce((a, x) => a + x.p, 0) / r.length, d = Math.sqrt(r.reduce((a, x) => a + (x.p - m) ** 2, 0) / r.length / r.length);
  console.log(`${process.env.CIRC ?? ''} dif ${dif} ${piloto}: puesto medio ${m.toFixed(2)} ± ${d.toFixed(2)} en ${r.length} carreras · a menos de 70 m de otro ${((r.reduce((a, x) => a + x.c, 0) / r.length) * 100).toFixed(0)} %`); }

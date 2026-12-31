// La orilla de los lagos se corre lo justo para que ningún tramo de la carrera quede con una rueda en el agua (son uno o dos metros en dos curvas). Va antes de armar el terreno.
import type { Pista } from '../../nucleo/pista';
import type { Mapa } from '../terreno';

export function orillas(mapa: Mapa, P: Pista, aire = 2.2) {
  const R = P.principal; for (const d of mapa.diques) { const n = d.p.length / 2; if (n > 160) continue; let cerca = false; for (let i = 0; i < R.n && !cerca; i += 3) for (let k = 0; k < d.p.length; k += 6) if (Math.hypot(d.p[k] - R.x[i], d.p[k + 1] - R.z[i]) < 60) { cerca = true; break; } if (!cerca) continue;
    const q: number[] = []; for (let i = 0; i < d.p.length; i += 2) { const j = (i + 2) % d.p.length, l = Math.hypot(d.p[j] - d.p[i], d.p[j + 1] - d.p[i + 1]), m = Math.max(1, Math.ceil(l / 5)); for (let k = 0; k < m; k++) q.push(d.p[i] + ((d.p[j] - d.p[i]) * k) / m, d.p[i + 1] + ((d.p[j + 1] - d.p[i + 1]) * k) / m); }
    let toca = false; for (let i = 0; i < q.length; i += 2) { let b = 0, e = 1e9; for (let k = 0; k < R.n; k++) { const v = (R.x[k] - q[i]) ** 2 + (R.z[k] - q[i + 1]) ** 2; if (v < e) { e = v; b = k; } } const w = R.ancho[b] / 2 + aire, l = Math.sqrt(e); if (l >= w || R.y[b] > 0.6) continue; toca = true; let ux = q[i] - R.x[b], uz = q[i + 1] - R.z[b]; if (l < 0.5) { ux = -R.tz[b]; uz = R.tx[b]; } const g = Math.hypot(ux, uz); q[i] = R.x[b] + (ux / g) * w; q[i + 1] = R.z[b] + (uz / g) * w; } if (toca) d.p = q; }
  japones(mapa, P);
}

/** El lago del Jardín Japonés llega hasta la senda: del lado de adentro de la vuelta el agua acompaña al camino, a la izquierda, sin un pasto en el medio que la tape. La otra orilla (islas, cascada, puentes) queda como en el plano. */
function japones(mapa: Mapa, P: Pista) {
  const a = P.sDe(-614, 750), b = P.sDe(-711, 826), d = mapa.diques.find((q) => { let x = 0, z = 0; for (let i = 0; i < q.p.length; i += 2) { x += q.p[i]; z += q.p[i + 1]; } x /= q.p.length / 2; z /= q.p.length / 2; return x > -720 && x < -610 && z > 690 && z < 860; }); if (!d) return;
  const n = d.p.length / 2, de: { s: number; si: boolean }[] = []; for (let i = 0; i < n; i++) { const x = d.p[i * 2], z = d.p[i * 2 + 1], s = P.sDe(x, z), m = P.muestra(s), l = Math.hypot(x - m.x, z - m.z); de.push({ s, si: s >= a && s <= b && l < 30 && !(x > -650 && z > 770) }); }
  // el tramo más largo de orilla que mira al camino (con algún hueco) se cambia por una paralela a la senda
  let ini = de.findIndex((q, i) => q.si && !Array.from({ length: 6 }, (_, k) => de[(i - 1 - k + n * 2) % n]).some((r) => r.si)); if (ini < 0) return; let fin = ini; for (let k = 1; k < n; k++) if (de[(ini + k) % n].si) fin = ini + k;
  const s0 = de[ini].s, s1 = de[fin % n].s, L: number[] = [], pasos = Math.max(2, Math.round(Math.abs(s1 - s0) / 4)); for (let k = 0; k <= pasos; k++) { const s = s0 + ((s1 - s0) * k) / pasos, m = P.muestra(s), l = m.ancho / 2 + 2.5 + Math.sin(s * 0.21) * 0.35; L.push(m.x + m.tz * l, m.z - m.tx * l); }
  for (let k = fin + 1; k < ini + n; k++) L.push(d.p[(k % n) * 2], d.p[(k % n) * 2 + 1]); d.p = L;
}

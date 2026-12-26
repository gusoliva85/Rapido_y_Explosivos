// El río, pegado a la avenida. En el mapa real, entre Costa Salguero y el Club de Pescadores hay un relleno de 200 a 450 metros que lo esconde: acá la orilla se corre hasta la vereda (los clubes conservan su lonja).
import { dentro } from '../geo';
import type { Pista } from '../../nucleo/pista';
import type { Mapa } from '../terreno';

export function ribera(mapa: Mapa, P: Pista) {
  const rio = mapa.diques.reduce((a, b) => (b.p.length > a.p.length ? b : a)), n = rio.p.length / 2, cerca = (x: number, z: number) => { let k = 0, m = 1e9; for (let i = 0; i < n; i++) { const d = Math.hypot(rio.p[i * 2] - x, rio.p[i * 2 + 1] - z); if (d < m) { m = d; k = i; } } return k; };
  const a = P.sDe(810, 475) + 10, b = P.sDe(-60, -370) + 20, L: [number, number][] = [[a, 40], [a + 40, 58], [a + 420, 58], [a + 455, 84], [a + 620, 84], [a + 665, 33], [b, 33]], lat = (s: number) => { for (let i = 1; i < L.length; i++) if (s <= L[i][0]) { const t = (s - L[i - 1][0]) / (L[i][0] - L[i - 1][0]), q = t * t * (3 - 2 * t); return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * q; } return 33; };
  const nuevo: number[] = []; for (let s = a; s <= b; s += 12) { const m = P.muestra(s), l = lat(s); nuevo.push(m.x - m.tz * l, m.z + m.tx * l); }
  // el pedazo de costa que se va: de una punta a la otra, por el lado que pasa por el relleno
  const ia = cerca(nuevo[0], nuevo[1]), ib = cerca(nuevo.at(-2)!, nuevo.at(-1)!), medio = cerca(440, -290), entre = (i: number, j: number, k: number) => (i <= j ? k > i && k < j : k > i || k < j), q: number[] = [];
  const va = entre(ia, ib, medio), [i0, i1] = va ? [ia, ib] : [ib, ia]; for (let k = i1; ; k = (k + 1) % n) { q.push(rio.p[k * 2], rio.p[k * 2 + 1]); if (k === i0) break; }
  const M: number[] = []; for (let i = 0; i < nuevo.length; i += 2) M.push(nuevo[i], nuevo[i + 1]); if (!va) for (let i = 0, j = M.length - 2; i < j; i += 2, j -= 2) { [M[i], M[j]] = [M[j], M[i]]; [M[i + 1], M[j + 1]] = [M[j + 1], M[i + 1]]; }
  rio.p = [...q, ...M]; const caja = [-260, -560, 960, 480], moja = (x: number, z: number) => x > caja[0] && x < caja[2] && z > caja[1] && z < caja[3] && dentro(rio.p, x, z), limpia = (l: ({ p: number[] } | number[])[]) => { for (let i = l.length - 1; i >= 0; i--) { const e = l[i], p = Array.isArray(e) ? e : e.p; let t = 0; for (let k = 0; k < p.length; k += 2) if (moja(p[k], p[k + 1])) t++; if (t * 2 > p.length / 4) l.splice(i, 1); } };
  for (let i = mapa.diques.length - 1; i >= 0; i--) { const d = mapa.diques[i]; if (d !== rio && d.p.length < 100 && d.p[0] > 60 && d.p[0] < 420 && d.p[1] > -460 && d.p[1] < 160) mapa.diques.splice(i, 1); }
  limpia(mapa.edificios); limpia(mapa.calles); limpia(mapa.sendas); limpia(mapa.verdes); const T = mapa.arboles; let k = 0; for (let i = 0; i < T.length; i += 2) if (!moja(T[i], T[i + 1])) { T[k++] = T[i]; T[k++] = T[i + 1]; } T.length = k;
}

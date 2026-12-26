// Recorta datos/osm/<zona>.json a lo que usa un circuito y resuelve choques edificio/corredor. Uso: node herramientas/mundo_mapa.mjs [circuito]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { CIRCUITOS } from '../cliente/src/datos/circuitos.ts';
import { Pista } from '../cliente/src/nucleo/pista.ts';
const RAIZ = fileURLToPath(new URL('..', import.meta.url)), idC = process.argv[2] ?? 'puerto_madero_diques', def = CIRCUITOS[idC], pista = new Pista(def);
const d = JSON.parse(readFileSync(join(RAIZ, 'datos/osm', def.zona + '.json')));
const M = 3, r1 = (v) => Math.round(v * 10) / 10, az = (n) => { let h = Math.imul((n | 0) ^ 0x9e3779b9, 1274126177); h = Math.imul(h ^ (h >>> 13), 668265263); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const area = (p) => { let a = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return a / 2; };
const centro = (p) => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [x * 2 / p.length, z * 2 / p.length]; };
const dentro = (p, x, z) => { let r = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) r = !r; return r; };
const distSeg = (x, z, a, b, c, e) => { const dx = c - a, dz = e - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a - dx * t, z - b - dz * t); };
const distPol = (p, x, z) => { let m = 1e9; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; m = Math.min(m, distSeg(x, z, p[i], p[i + 1], p[j], p[j + 1])); } return m; };
/** semiplano: conserva n·p >= c */
const cortar = (p, nx, nz, c) => { const o = []; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, a = p[i] * nx + p[i + 1] * nz - c, b = p[j] * nx + p[j + 1] * nz - c; if (a >= 0) o.push(p[i], p[i + 1]); if (a >= 0 !== b >= 0) { const t = a / (a - b); o.push(p[i] + (p[j] - p[i]) * t, p[i + 1] + (p[j + 1] - p[i + 1]) * t); } } return o; };
function simplificar(p, tol) { // anillo: saca vértices casi alineados
  let q = []; for (let i = 0; i < p.length; i += 2) q.push([p[i], p[i + 1]]); if (Math.hypot(q[0][0] - q.at(-1)[0], q[0][1] - q.at(-1)[1]) < .05) q.pop();
  for (;;) { let m = tol, k = -1; if (q.length < 5) break; for (let i = 0; i < q.length; i++) { const a = q[(i + q.length - 1) % q.length], b = q[(i + 1) % q.length], e = distSeg(q[i][0], q[i][1], a[0], a[1], b[0], b[1]); if (e < m) { m = e; k = i; } } if (k < 0) break; q.splice(k, 1); }
  return q.flat();
}
const muestras = pista.rutas.flatMap((r) => Array.from({ length: r.n }, (_, i) => ({ r, i, x: r.x[i], z: r.z[i], w: r.ancho[i] / 2 + M })).filter((s) => r.y[s.i] > -8)); // el túnel pasa por debajo de todo
const distPista = (p) => { let m = 1e9; const c = centro(p); for (const s of muestras) { if (Math.abs(s.x - c[0]) > 700) continue; for (let i = 0; i < p.length; i += 2) m = Math.min(m, Math.hypot(p[i] - s.x, p[i + 1] - s.z) - s.w); if (dentro(p, s.x, s.z)) return 0; } return m; };
/** Lavalle no es parte de la vuelta, pero sus cines están modelados sobre veredas anchas y se ven desde el cruce con Florida */
const FANTASMA = def.id !== 'nueve_julio_obelisco' ? [] : new Pista({ ...def, id: 'lavalle', cerrado: false, largada: [180, -105], alternas: [], detonadores: [], despejar: [], principal: [[180, -105, 18], [212, -66, 18], [310, -70, 18], [440, -78, 18], [530, -88, 18], [567, -120, 18]] }).rutas;
let cortados = 0, borrados = 0;
function recortar(p) {
  let piezas = [p];
  for (const r of [...pista.rutas, ...FANTASMA]) {
    const sig = [];
    for (const q of piezas) {
      const t = []; for (let i = 0; i < r.n; i++) { if (r.y[i] < -8) continue; const w = r.ancho[i] / 2 + M; if (dentro(q, r.x[i], r.z[i]) || distPol(q, r.x[i], r.z[i]) < w) t.push(i); }
      if (!t.length) { sig.push(q); continue; } cortados++;
      const a = t[0], b = t.at(-1), ex = r.x[b] - r.x[a], ez = r.z[b] - r.z[a], l = Math.hypot(ex, ez), nx = l > 4 ? -ez / l : -r.tz[a], nz = l > 4 ? ex / l : r.tx[a];
      let mn = 1e9, mx = -1e9; for (const i of t) { const v = r.x[i] * nx + r.z[i] * nz, w = r.ancho[i] / 2 + M; mn = Math.min(mn, v - w); mx = Math.max(mx, v + w); }
      for (const c of [cortar(q, nx, nz, mx), cortar(q, -nx, -nz, -mn)]) { const A = Math.abs(area(c)), per = distancia(c); if (c.length >= 6 && A > 45 && A / per > 1.6) sig.push(c); else borrados++; }
    }
    piezas = sig;
  }
  for (const [cx, cz, R] of def.despejar) piezas = piezas.map((q) => { if (!dentro(q, cx, cz) && distPol(q, cx, cz) >= R) return q; const c = centro(q), l = Math.hypot(c[0] - cx, c[1] - cz) || 1, nx = (c[0] - cx) / l, nz = (c[1] - cz) / l; return cortar(q, nx, nz, cx * nx + cz * nz + R); }).filter((q) => q.length >= 6 && Math.abs(area(q)) > 45);
  return piezas;
}
const distancia = (p) => { let s = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; s += Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]); } return s; };
/** lo que depende de la zona: caja que se recorta, hasta qué distancia de la pista se guardan edificios y cuáles se modelan aparte */
const PM = def.zona === 'puerto_madero', lim = PM ? [-900, -1600, 1500, 1300] : [-1290, -1560, 1300, 1020], LEJOS = PM ? 1100 : 520, en = (p) => { for (let i = 0; i < p.length; i += 2) if (p[i] > lim[0] && p[i] < lim[2] && p[i + 1] > lim[1] && p[i + 1] < lim[3]) return true; return false; };
/** el río entero no entra en el terreno: se recorta a una caja; el orden importa para que los huecos no se toquen */
const caja = (p) => [[-1, 0, -2580], [1, 0, -900], [0, 1, -2580], [0, -1, -2580]].reduce((q, [a, b, c]) => (q.length ? cortar(q, a, b, c) : q), p);
const muelles = d.agua.filter((a) => /^Dique|^Dársena/.test(a.n ?? '') && en(a.p)), natural = d.agua.filter((a) => /Coipos|Antepuerto|Río de la Plata/.test(a.n ?? '')).map((a) => ({ ...a, p: caja(a.p) })).filter((a) => a.p.length > 6);
const diques = muelles;
/** se modelan aparte: acá sólo queda la huella para que nadie construya encima */
const PROPIOS = !PM ? [[-165, -214, 'colon'], [696, -810, 'sacramento'], [632, -842, 'kavanagh'], [352, -758, 'paz'], [604, -772, 'plazahotel'], [584, -736, 'nordiska'], [434, -760, 'parques'], [615, -440, 'pacifico'], [765, 497, 'catedral'], [894, 495, 'nacion'], [698, 578, 'gobierno'], [712, 640, 'cabildo'], [1022, 556, 'rosada'], [1035, 688, 'hacienda'], [228, 22, 'granrex'], [416, 21, 'republica'], [553, 405, 'bencich'], [620, 445, 'boston'], [320, -1024, 'cancilleria'], [617, -1299, 'retiro'], [-1010, 755, 'congreso'], [-990, 655, 'molino'], [-388, 740, 'barolo']] : [[-616, -656, 'libertad'], [-545, -797, 'luna'], [49, -447, 'torre'], [-690, -148, 'rosada'], [-466, -1337, 'buque']];
const partes = d.edificios.filter((e) => e.t === 'part').map((e) => ({ c: centro(e.p), a: Math.abs(area(e.p)), min: e.min }));
const ed = [];
for (const e of d.edificios) {
  if (['roof', 'ship', 'guardhouse'].includes(e.t) || /Fragata/.test(e.n ?? '')) continue;
  const A0 = Math.abs(area(e.p)); if (A0 < 25) continue;
  if (e.t !== 'part') { let s = 0; for (const q of partes) if (q.min < 1 && dentro(e.p, q.c[0], q.c[1])) s += q.a; if (s > A0 * .45) continue; }
  const [x, z] = centro(e.p), dp = distPista(e.p); if (dp > LEJOS) continue;
  const cerca = dp < 130; let p = simplificar(e.p, cerca ? .5 : 3); if (area(p) < 0) { const q = []; for (let i = p.length - 2; i >= 0; i -= 2) q.push(p[i], p[i + 1]); p = q; }
  const s = az(Math.round(x * 7 + z * 131)), s2 = az(Math.round(x * 31 - z * 17)); let dq = 1e9; for (const a of diques) dq = Math.min(dq, distPol(a.p, x, z));
  let h = e.h, est, tono;
  const dock = PM && dq < 34 && A0 > 500 && h < 26;
  if (dock) { h = 17.2; est = 0; }
  else if (A0 < 90) { h ||= 4.2; est = h > 9 ? 7 : 9; }
  else if (dq < 60 && A0 < 900 && !h) { h = 5 + s * 3; est = 9; }
  else if (PM && x > -160) { h ||= A0 > 4000 ? 12 : 15 + s * 16; est = h > 100 ? (s < .55 ? 3 : 2) : h > 55 ? (s < .5 ? 2 : s < .8 ? 3 : 5) : e.t === 'office' || e.t === 'university' ? (s < .6 ? 5 : 2) : s < .3 ? 3 : s < .85 ? 4 : 5; }
  else if (!PM) { h ||= A0 < 160 ? 9 + s * 14 : 21 + s * 26; est = h > 60 ? (s2 < .45 ? 2 : 5) : e.t === 'office' ? 5 : s2 < .4 ? 6 : s2 < .68 ? 7 : s2 < .84 ? 5 : 4; }
  else { h ||= A0 > 6000 ? 16 + s * 14 : 16 + s * s * 40; est = h > 60 ? (s2 < .4 ? 2 : 5) : e.t === 'office' ? 5 : s2 < .36 ? 6 : s2 < .72 ? 7 : s2 < .87 ? 4 : 5; }
  const pr = PROPIOS.find((o) => (PM ? A0 > 800 && Math.hypot(o[0] - x, o[1] - z) < 26 : A0 > 300 && dentro(e.p, o[0], o[1])))?.[2]; if (pr && !PM) { h ||= 26; est = 6; } else if (pr) { h = { libertad: 27, luna: 13, torre: 160, rosada: 17, buque: 15 }[pr]; est = pr === 'torre' || pr === 'buque' ? 2 : pr === 'luna' ? 7 : 6; }
  for (const q of cerca && pr !== 'rosada' && pr !== 'retiro' ? recortar(p) : [p]) ed.push({ p: simplificar(q, .3).map(r1), h: r1(h), m: r1(e.min || 0), e: est, s: Math.round(s2 * 255), c: cerca ? 1 : 0, d: Math.round(Math.max(0, dp)), ...(pr ? { k: pr } : {}) });
}
const VEH = { motorway: 12, trunk: 12, primary: 11, secondary: 11, tertiary: 9, residential: 8, unclassified: 8, motorway_link: 7, trunk_link: 7, primary_link: 7, secondary_link: 7, service: 5 };
const sal = {
  id: d.id, edificios: ed, diques: [...muelles.map((a) => ({ n: a.n, p: simplificar(a.p, .4).map(r1) })), ...natural.map((a) => ({ n: a.n, v: 1, p: simplificar(a.p, /Coipos/.test(a.n) ? 1 : 5).map(r1) }))],
  calles: d.calles.filter((c) => VEH[c.t] && !c.tunel && en(c.p)).map((c) => ({ p: c.p.map(r1), a: VEH[c.t], u: c.puente || c.capa > 0 ? 1 : 0 })), sendas: d.calles.filter((c) => /foot|pedes|path|cycle/.test(c.t) && en(c.p)).map((c) => c.p.map(Math.round)),
  verdes: d.verdes.filter((v) => en(v.p) && v.t !== 'marina').map((v) => ({ t: v.t, p: simplificar(v.p, 1).map(Math.round) })),
  arboles: d.arboles.filter((_, i) => { const k = i - (i % 2); return en([d.arboles[k], d.arboles[k + 1]]); }).map(r1),
};
mkdirSync(join(RAIZ, 'cliente/public/mapas'), { recursive: true }); const t = JSON.stringify(sal); writeFileSync(join(RAIZ, 'cliente/public/mapas', def.zona + '.json'), t);
const n = {}; ed.forEach((e) => (n[e.e] = (n[e.e] ?? 0) + 1)); sal.diques.forEach((a) => console.log(a.n, a.p.length / 2)); ed.filter((e) => e.k).forEach((e) => console.log(e.k, e.h, e.d, e.p.length / 2)); console.log((t.length / 1024) | 0, 'KB', 'edificios', ed.length, 'cerca', ed.filter((e) => e.c).length, 'cortes', cortados, 'borrados', borrados, 'estilos', n, 'verdes', sal.verdes.length, 'árboles', sal.arboles.length / 2);

// Recorta datos/osm/<zona>.json a lo que usa un circuito y resuelve choques edificio/corredor. Uso: node herramientas/mundo_mapa.mjs [circuito]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { CIRCUITOS } from '../cliente/src/datos/circuitos.ts';
import { Pista } from '../cliente/src/nucleo/pista.ts';
import pc from 'polygon-clipping';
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
const alinear = (p, tol = .35) => { /* línea abierta: conserva las puntas */ if (p.length < 6) return p; const n = p.length / 2; let k = 0, m = 0; for (let i = 1; i < n - 1; i++) { const e = distSeg(p[i * 2], p[i * 2 + 1], p[0], p[1], p[n * 2 - 2], p[n * 2 - 1]); if (e > m) { m = e; k = i; } } return m < tol ? [p[0], p[1], p[n * 2 - 2], p[n * 2 - 1]] : [...alinear(p.slice(0, k * 2 + 2), tol), ...alinear(p.slice(k * 2), tol).slice(2)]; };
const distPista = (p) => { let m = 1e9; const c = centro(p); for (const s of muestras) { if (Math.abs(s.x - c[0]) > 700) continue; for (let i = 0; i < p.length; i += 2) m = Math.min(m, Math.hypot(p[i] - s.x, p[i + 1] - s.z) - s.w); if (dentro(p, s.x, s.z)) return 0; } return m; };
/** Lavalle no es parte de la vuelta, pero sus cines están modelados sobre veredas anchas y se ven desde el cruce con Florida */
const FANTASMA = def.id !== 'nueve_julio_obelisco' ? [] : new Pista({ ...def, id: 'lavalle', cerrado: false, largada: [180, -105], alternas: [], detonadores: [], despejar: [], principal: [[180, -105, 18], [212, -66, 18], [310, -70, 18], [440, -78, 18], [530, -88, 18], [567, -120, 18]] }).rutas;
let cortados = 0, borrados = 0;
/** Puerto Madero: se resta el corredor tal cual es, sin cortar de punta a punta: el edificio conserva su forma real y nunca queda una cuña */
const anilloDe = (p) => { const r = []; for (let i = 0; i < p.length; i += 2) r.push([p[i], p[i + 1]]); r.push(r[0]); return [r]; };
const FAJAS = def.zona !== 'puerto_madero' ? [] : [...pista.rutas.flatMap((r) => { const o = []; for (let i = 0; i < r.n; i += 8) { const A = [], B = []; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, baja = false; for (let k = i; k <= Math.min(r.n - 1, i + 9); k++) { if (r.y[k] < -8) { baja = true; break; } const w = r.ancho[k] / 2 + M; for (const [L, l] of [[A, 1], [B, -1]]) { const q = [r.x[k] - r.tz[k] * w * l, r.z[k] + r.tx[k] * w * l]; L.push(q); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); } } if (!baja && A.length > 1) o.push({ g: [[...A, ...B.reverse(), A[0]]], x0, z0, x1, z1 }); } return o; }),
  ...def.despejar.map(([x, z, R]) => ({ g: [[...Array.from({ length: 16 }, (_, i) => [x + Math.cos(i * .3927) * R, z + Math.sin(i * .3927) * R]), [x + R, z]]], x0: x - R, z0: z - R, x1: x + R, z1: z + R }))];
function restar(p) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
  const F = FAJAS.filter((f) => f.x0 < x1 && f.x1 > x0 && f.z0 < z1 && f.z1 > z0); if (!F.length) return [p]; const A0 = Math.abs(area(p)), R = pc.difference(anilloDe(p), ...F.map((f) => f.g)).map((q) => simplificar(q[0].slice(0, -1).flat(), .6)); if (R.length === 1 && Math.abs(Math.abs(area(R[0])) - A0) < 1) return [p]; cortados++;
  /* un resto finito no es un edificio: tiene que quedar uno donde entre gente */ return R.filter((q) => { const a = Math.abs(area(q)), ok = a > Math.min(260, A0 * .5) && a / distancia(q) > 3.2; if (!ok) borrados++; return ok; });
}
function recortar(p) {
  if (def.zona === 'puerto_madero') return restar(p);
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
const PM = def.zona === 'puerto_madero', CO = def.zona === 'costanera', TI = def.zona === 'tigre', lim = TI ? [-1750, -1650, 1400, 1700] : PM ? [-900, -1600, 1500, 1300] : CO ? [-2600, -1700, 3150, 2500] : [-1290, -1560, 1300, 1020], LEJOS = TI ? 420 : PM ? 1100 : CO ? 330 : 520, en = (p) => { for (let i = 0; i < p.length; i += 2) if (p[i] > lim[0] && p[i] < lim[2] && p[i + 1] > lim[1] && p[i + 1] < lim[3]) return true; return false; };
/** el río entero no entra en el terreno: se recorta a una caja; el orden importa para que los huecos no se toquen */
const caja = (p) => [[-1, 0, -2580], [1, 0, -900], [0, 1, -2580], [0, -1, -2580]].reduce((q, [a, b, c]) => (q.length ? cortar(q, a, b, c) : q), p);
const muelles = d.agua.filter((a) => /^Dique|^Dársena/.test(a.n ?? '') && en(a.p)), natural = d.agua.filter((a) => /Coipos|Antepuerto|Río de la Plata/.test(a.n ?? '')).map((a) => ({ ...a, p: caja(a.p) })).filter((a) => a.p.length > 6);
const diques = CO || TI ? [] : muelles;
/** Costanera: todas las aguas unidas en anillos limpios (los muelles se tocan en los datos), sin lo que pisa la pista a nivel. Las islas salen aparte */
function aguasCO() {
  const an = (p) => { const r = []; for (let i = 0; i < p.length; i += 2) r.push([p[i], p[i + 1]]); r.push(r[0]); return [r]; }, C = TI ? [-2600, -2600, 2600, 2400] : [-3600, -3600, 3900, 2600], caja2 = (p) => [[-1, 0, -C[2]], [1, 0, C[0]], [0, 1, C[1]], [0, -1, -C[3]]].reduce((q, [a, b, c]) => (q.length ? cortar(q, a, b, c) : q), p);
  const natural = (n) => /^Lago|Estanque/.test(n ?? ''), L = d.agua.map((a) => ({ n: a.n ?? '', p: ((q) => (q.length > 6 ? simplificar(q, /Plata/.test(a.n ?? '') ? 2 : .6) : []))(caja2(a.p)) })).filter((a) => a.p.length > 6 && Math.abs(area(a.p)) > 900 && a.p.some((v, i) => !(i % 2) && v > C[0] && v < C[2] && distPista([v, a.p[i + 1]]) < 900));
  let U = TI ? pc.union(...L.map((a) => [an(a.p)])) : pc.union(...L.map((a) => [an(a.p)]), [an([-1560, 240, -1596, 296, -1612, 312, -1632, 316, -1651, 306, -1664, 288, -1669, 270, -1664, 254, -1657, 238, -1649, 223, -1636, 208, -1617, 196, -1597, 185, -1581, 178.5, -1572, 180, -1566, 186])]); // la orilla del lago del Rosedal avanza 60 m hacia Infanta Isabel (en la realidad está más lejos) para que se vea desde el auto // la pista a nivel va sobre tierra firme: puentes y saltos los pone cada lugar
  for (const r of pista.rutas) for (let i = 0; i < r.n; i += 40) { const A = [], B = []; let baja = true; for (let k = i; k <= Math.min(r.n - 1, i + 41); k++) { const w = r.ancho[k] / 2 + 4.5; if (r.propio[k] || (TI && r.y[k] > .25)) baja = false; /* los puentes de Tigre pasan por arriba del agua */ A.push([r.x[k] - r.tz[k] * w, r.z[k] + r.tx[k] * w]); B.push([r.x[k] + r.tz[k] * w, r.z[k] - r.tx[k] * w]); } if (!baja || !L.some((a) => distPol(a.p, r.x[i], r.z[i]) < 90 || dentro(a.p, r.x[i], r.z[i]))) continue; const q = [...A, ...B.reverse()]; q.push(q[0]); U = pc.difference(U, pc.union([q])); }
  const s = [], plano = (r) => simplificar(r.slice(0, -1).flat(), .25).map(r1); for (const pol of U) { const p = plano(pol[0]); if (Math.abs(area(p)) < 260) continue; const c = centro(p), n = L.filter((a) => a.n && dentro(a.p, ...(dentro(p, c[0], c[1]) ? c : [p[0], p[1]]))).map((a) => a.n)[0] ?? '', v = L.some((a) => (natural(a.n) || !a.n) && Math.abs(area(a.p)) < 9e4 && distPol(a.p, p[0], p[1]) < 9), dar = (q, si) => (area(q) > 0 === si ? q : Array.from({ length: q.length / 2 }, (_, i) => q.slice(q.length - 2 - i * 2, q.length - i * 2)).flat()); s.push({ n, ...(v ? { v: 1 } : {}), p: dar(p, true) }); for (const h of pol.slice(1)) { const q = plano(h); if (q.length > 5 && Math.abs(area(q)) > 30) s.push({ n: 'isla', isla: 1, ...(v ? { v: 1 } : {}), p: dar(q, false) }); } }
  return s;
}
/** manzanas de la 31 (contorno a mano sobre el plano): sus casas las arma mundo/costanera/villa.ts */
const VILLA = [1890, 1560, 2060, 1600, 2110, 1590, 2240, 1660, 2390, 1790, 2290, 2010, 2330, 2060, 2640, 2280, 2560, 2330, 2100, 2080, 2020, 1975, 1860, 1880, 1690, 1760, 1740, 1680, 1830, 1710, 1960, 1770, 1970, 1700, 1890, 1620];
/** se modelan aparte: acá sólo queda la huella para que nadie construya encima */
const PROPIOS = TI ? [[-300, 440, 'est_tigre'], [-110, 200, 'fluvial'], [-226, 192, 'fluvial2'], [-1146, -1146, 'museo'], [305, -95, 'casino'], [80, -270, 'aquafan'], [-130, 326, 'walicho']] : CO ? [[1700, 430, 'central'], [2130, 2122, 'galpon'], [1590, 1660, 'galpon2'], [933, 1625, 'derecho'], [-890, 184, 'planetario'], [370, 1820, 'biblioteca'], [839, 1768, 'bellas'], [-128, 991, 'malba'], [-134, -520, 'pescadores'], [-1000, -1190, 'terminal'], [-775, -1000, 'terminal2'], [-1230, -1340, 'terminal3']] : !PM ? [[-165, -214, 'colon'], [696, -810, 'sacramento'], [632, -842, 'kavanagh'], [352, -758, 'paz'], [604, -772, 'plazahotel'], [584, -736, 'nordiska'], [434, -760, 'parques'], [615, -440, 'pacifico'], [765, 497, 'catedral'], [894, 495, 'nacion'], [698, 578, 'gobierno'], [712, 640, 'cabildo'], [1022, 556, 'rosada'], [1035, 688, 'hacienda'], [228, 22, 'granrex'], [416, 21, 'republica'], [553, 405, 'bencich'], [620, 445, 'boston'], [320, -1024, 'cancilleria'], [617, -1299, 'retiro'], [-1010, 755, 'congreso'], [-990, 655, 'molino'], [-388, 740, 'barolo']] : [[-616, -656, 'libertad'], [-545, -797, 'luna'], [49, -447, 'torre'], [-690, -148, 'rosada'], [-466, -1337, 'buque']];
/** edificios clásicos de verdad, en piedra: ni vidrio ni cartelería abajo */ const CLASICOS = PM ? ['Edificio Libertador', 'Dirección General de Aduanas'] : [];
const partes = d.edificios.filter((e) => e.t === 'part').map((e) => ({ c: centro(e.p), a: Math.abs(area(e.p)), min: e.min }));
const ed = [];
/** Puerto Madero: alturas que el mapa no trae (metros) y lo que ya está terminado aunque figure en obra */
const ALTURAS = PM ? { 'Hotel Hilton Buenos Aires': 27, 'Dirección General de Aduanas': 26, 'Torre Bouchard Plaza': 98, 'Cruceros I': 31, 'Brisas del Dique': 31, 'Prefectura Naval': 25, 'Administración Puertos': 22, 'Superintendencia de Policía Científica (Policía Federal Argentina)': 21, 'Torre Huergo 475': 84, 'Quartier Madero Urbano': 38, 'Harbour Residences': 34, 'Harbour House': 52, 'Osten Tower': 96, Unica: 36, 'Hotel Madero': 31, 'Edificio Santa María de los Buenos Aires': 13, 'Edificio San José': 13, 'Edificio Santo Tomás Moro': 17.2, 'Edificio San Alberto Magno': 17.2, 'Parroquia Nuestra Señora de la Esperanza': 11, 'Faena Arts Center': 17, 'Comisaría policial Madero': 5, 'Museo del Humor': 9 } : {};
for (const e of d.edificios) {
  if (PM && ALTURAS[e.n]) e.h = ALTURAS[e.n];
  if (PM && Math.hypot(centro(e.p)[0] + 1, centro(e.p)[1] + 448) < 14) continue; // el espejo de agua al pie de la Torre YPF: lo hace `bulevar.ts`
  if (['roof', 'ship', 'guardhouse'].includes(e.t) || /Fragata/.test(e.n ?? '')) continue;
  const A0 = Math.abs(area(e.p)), barrio = CO && A0 < 420 && dentro(VILLA, ...centro(e.p)); if (A0 < (barrio ? 9 : 25)) continue;
  if (e.t !== 'part') { let s = 0; for (const q of partes) if (q.min < 1 && dentro(e.p, q.c[0], q.c[1])) s += q.a; if (s > A0 * .45) continue; }
  const [x, z] = centro(e.p), dp = distPista(e.p); if (dp > LEJOS) continue;
  const cerca = dp < 130; let p = simplificar(e.p, cerca ? .5 : 3); if (area(p) < 0) { const q = []; for (let i = p.length - 2; i >= 0; i -= 2) q.push(p[i], p[i + 1]); p = q; }
  const s = az(Math.round(x * 7 + z * 131)), s2 = az(Math.round(x * 31 - z * 17)); let dq = 1e9; for (const a of diques) dq = Math.min(dq, distPol(a.p, x, z));
  let h = e.h, est, tono;
  let orilla = 1e9; if (PM) for (const a of diques) for (let i = 0; i < p.length; i += 2) orilla = Math.min(orilla, distPol(a.p, p[i], p[i + 1])); /* los de la UCA son el doble de anchos: se mide desde la pared y no desde el medio */
  const dock = PM && orilla < 26 && A0 > 500 && h < 26 && x > -460 && x < 0 && z > -1180;
  if (TI) { h ||= A0 > 1500 ? 8 + s * 4 : A0 > 420 ? 6.5 + s * 6 : 4.2 + s * 4.2; est = h > 30 ? (s2 < .5 ? 2 : 5) : h > 14 ? 7 : A0 > 1500 ? 5 : 9; } // casas y locales bajos: lo alto son unas pocas torres
  else if (barrio) { h = e.h && e.h < 16 ? e.h : 0; est = 8; }
  else if (PM && muelles.some((a) => dentro(a.p, x, z))) { h = 5.5; est = 9; } // el club náutico que flota en el dique
  else if (dock) { h = h >= 12 && h < 14 ? 13 : 17.2; est = 0; }
  else if (CO && x > 1420 && x < 2520 && z > 1380 && z < (dp < 150 ? 2420 : 2230)) { h = x < 1960 && z < 1640 ? 11.5 : 4 + s * 5; est = x < 1960 && z < 1640 ? 5 : 9; } // alrededor de la 31 no hay torres: viviendas nuevas de cuatro pisos y galpones bajos
  else if (CO && x > 1150 && z <= 1380 && z > 300 && dp < 260) { h = A0 > 500 ? 8 + s * 5 : 4.5 + s * 4; est = 9; } // puerto: galpones y oficinas bajas; lo alto son las grúas y las chimeneas
  else if (CO && x > 1150 && z < 2350 && z > 380 && A0 > 500) { h ||= 7 + s * 6; est = 9; } // galpones del puerto y de Retiro
  else if (CO && z < -100) { h ||= A0 > 900 ? 8 + s * 4 : 5 + s * 3; est = A0 > 2500 ? 5 : 9; } // Aeroparque y clubes del bosque
  else if (PM && !h && A0 < 700) { h = A0 < 260 ? 4.2 + s * 2.6 : 7.5 + s * 4; est = 9; } // sin dato y chico: planta baja, no una torrecita
  else if (A0 < 90) { h ||= 4.2; est = h > 9 ? 7 : 9; }
  else if (dq < 60 && A0 < 900 && !h) { h = 5 + s * 3; est = 9; }
  else if (PM && x > -160) { h ||= A0 > 4000 ? 12 : 15 + s * 16; est = h > 100 ? (s < .55 ? 3 : 2) : h > 55 ? (s < .5 ? 2 : s < .8 ? 3 : 5) : e.t === 'office' || e.t === 'university' ? (s < .6 ? 5 : 2) : s < .3 ? 3 : s < .85 ? 4 : 5; }
  else if (!PM) { h ||= A0 < 160 ? 9 + s * 14 : 21 + s * 26; est = h > 60 ? (s2 < .45 ? 2 : 5) : e.t === 'office' ? 5 : s2 < .4 ? 6 : s2 < .68 ? 7 : s2 < .84 ? 5 : 4; }
  else { h ||= A0 > 6000 ? 16 + s * 14 : 16 + s * s * 40; est = h > 60 ? (s2 < .4 ? 2 : 5) : e.t === 'office' ? 5 : s2 < .36 ? 6 : s2 < .72 ? 7 : s2 < .87 ? 4 : 5; }
  if (CLASICOS.includes(e.n)) est = 6;
  const pr = barrio ? 'villa' : PROPIOS.find((o) => (PM ? A0 > 800 && Math.hypot(o[0] - x, o[1] - z) < 26 : A0 > 300 && dentro(e.p, o[0], o[1])))?.[2]; if (pr && (CO || TI)) h ||= 14; else if (pr && !PM) { h ||= 26; est = 6; } else if (pr) { h = { libertad: 27, luna: 13, torre: 160, rosada: 17, buque: 15 }[pr]; est = pr === 'torre' || pr === 'buque' ? 2 : pr === 'luna' ? 7 : 6; }
  for (const q of cerca && pr !== 'rosada' && pr !== 'retiro' ? recortar(p) : [p]) ed.push({ p: simplificar(q, .3).map(r1), h: r1(h), m: r1(e.min || 0), e: est, s: Math.round(s2 * 255), c: cerca ? 1 : 0, d: Math.round(Math.max(0, dp)), ...(PM && (x > -345 || est === 0 || CLASICOS.includes(e.n)) ? { u: 1 } : {}), ...(pr ? { k: pr } : {}) });
}
/** que ningún volumen quede flotando: el mapa abierto a veces trae el piso de arriba y no el de abajo */
if (PM) for (const e of ed.filter((q) => q.m > 1).sort((a, b) => a.m - b.m)) { const [x, z] = centro(e.p), b = Math.max(0, ...ed.filter((o) => o !== e && o.h <= e.m + .6 && dentro(o.p, x, z)).map((o) => o.h)), hueco = e.m - b; if (hueco < .7) continue; if (e.h - e.m > hueco) e.m = b; else if (hueco > 20) ed.splice(ed.indexOf(e), 1); else { e.h = r1(e.h - hueco); e.m = b; } }
const VEH = { motorway: 12, trunk: 12, primary: 11, secondary: 11, tertiary: 9, residential: 8, unclassified: 8, motorway_link: 7, trunk_link: 7, primary_link: 7, secondary_link: 7, service: 5 };
const sal = {
  id: d.id, ...(CO || TI ? { vias: d.vias.filter((v) => distPista(v.p) < 130 && (TI ? !/platform|razed|dismantled|signal/.test(v.t) : v.p.some((q, i) => i % 2 === 0 && q > 1150 && v.p[i + 1] > 380))).map((v) => alinear(v.p).map(r1)) } : {}), edificios: ed, diques: CO || TI ? aguasCO() : [...muelles.map((a) => ({ n: a.n, p: simplificar(a.p, .4).map(r1) })), ...natural.map((a) => ({ n: a.n, v: 1, p: simplificar(a.p, /Coipos/.test(a.n) ? 1 : 5).map(r1) }))],
  calles: d.calles.filter((c) => VEH[c.t] && !c.tunel && en(c.p)).map((c) => ({ p: c.p.map(r1), a: VEH[c.t], u: c.puente || c.capa > 0 ? 1 : 0 })), sendas: d.calles.filter((c) => /foot|pedes|path|cycle/.test(c.t) && en(c.p)).map((c) => c.p.map(Math.round)),
  verdes: d.verdes.filter((v) => en(v.p) && v.t !== 'marina').map((v) => ({ t: v.t, p: simplificar(v.p, 1).map(Math.round) })),
  arboles: d.arboles.filter((_, i) => { const k = i - (i % 2); return en([d.arboles[k], d.arboles[k + 1]]); }).map(r1),
};
/** Puerto Madero: lo que queda entre la carrera, las calles y los edificios es plaza (así es en la realidad), no una explanada pelada. Fajas de césped a los dos lados, sin tapar calles, agua ni caminos */
if (PM) {
  const R0 = pista.principal, casas = ed.filter((e) => e.c), calles = sal.calles.filter((c) => !c.u), verdes = sal.verdes.slice(); let nuevas = 0;
  const cajaDe = (p, g) => { let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); e = Math.max(e, p[i + 1]); } return [a - g, b - g, c + g, e + g]; }, C1 = casas.map((e) => cajaDe(e.p, 6)), C2 = calles.map((c) => cajaDe(c.p, 9)), C3 = verdes.map((v) => cajaDe(v.p, 1)), en1 = (c, x, z) => x > c[0] && z > c[1] && x < c[2] && z < c[3];
  const lineaD = (p, x, z) => { let m = 1e9; for (let i = 0; i + 3 < p.length; i += 2) m = Math.min(m, distSeg(x, z, p[i], p[i + 1], p[i + 2], p[i + 3])); return m; };
  const libre = (x, z) => { for (const r of pista.rutas) for (let i = 0; i < r.n; i += 2) if ((r.x[i] - x) ** 2 + (r.z[i] - z) ** 2 < (r.ancho[i] / 2 + (r === R0 ? 6.5 : 8)) ** 2) return false; if (def.despejar.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + 2)) return false; for (const a of sal.diques) if (dentro(a.p, x, z) || distPol(a.p, x, z) < 7) return false; for (let i = 0; i < C1.length; i++) if (en1(C1[i], x, z) && (dentro(casas[i].p, x, z) || distPol(casas[i].p, x, z) < 5.5)) return false; for (let i = 0; i < C2.length; i++) if (en1(C2[i], x, z) && lineaD(calles[i].p, x, z) < calles[i].a / 2 + 1.6) return false; for (let i = 0; i < C3.length; i++) if (en1(C3[i], x, z) && dentro(verdes[i].p, x, z)) return false; return true; };
  for (const l of [-1, 1]) for (let s = 0; s + 12 < R0.largo; s += 12) { const m = pista.muestra(s + 6); if (m.y > .3 || (s > 5380 && s < 6540)) continue; const q = (a, o) => { const k = pista.punto(s + a, l * (pista.muestra(s + a).ancho / 2 + o)); return [k.x, k.z]; }; let desde = 0;
    for (let o = 8; o <= 58; o += 2) { const ok = o < 58 && [0, 4, 8, 12].every((a) => libre(...q(a, o))); if (ok && !desde) desde = o; if (desde && (!ok || o - desde > 26)) { const h = o - 2; if (h - desde >= 4) { sal.verdes.push({ t: 'plaza', p: [...q(0, desde), ...q(12, desde), ...q(12, h), ...q(0, h)].map(r1) }); nuevas++; } desde = 0; } } }
  // donde igual queda piso (playones, veredas anchas): árboles en su cazoleta
  let sueltos = 0; for (const l of [-1, 1]) for (let s = 0; s < R0.largo; s += 11) { if (s > 5380 && s < 6540 || pista.muestra(s).y > .3) continue; for (const o of [16, 27, 38, 50]) { const k = pista.punto(s, l * (pista.muestra(s).ancho / 2 + o)), a = az(Math.round(s) * 7 + o * 131 + l); if (a > .5 || !libre(k.x, k.z) || sal.verdes.some((v) => dentro(v.p, k.x, k.z))) continue; let lejos = true; for (let i = 0; i < sal.arboles.length; i += 2) if (Math.hypot(sal.arboles[i] - k.x, sal.arboles[i + 1] - k.z) < 9) { lejos = false; break; } if (lejos) { sal.arboles.push(r1(k.x), r1(k.z)); sueltos++; } } }
  console.log('plazas nuevas', nuevas, 'árboles sueltos', sueltos);
}
mkdirSync(join(RAIZ, 'cliente/public/mapas'), { recursive: true }); const t = JSON.stringify(sal); writeFileSync(join(RAIZ, 'cliente/public/mapas', def.zona + '.json'), t);
const n = {}; ed.forEach((e) => (n[e.e] = (n[e.e] ?? 0) + 1)); sal.diques.forEach((a) => console.log(a.n, a.p.length / 2)); ed.filter((e) => e.k && e.k !== 'villa').forEach((e) => console.log(e.k, e.h, e.d, e.p.length / 2)); console.log((t.length / 1024) | 0, 'KB', 'edificios', ed.length, 'cerca', ed.filter((e) => e.c).length, 'cortes', cortados, 'borrados', borrados, 'estilos', n, 'verdes', sal.verdes.length, 'árboles', sal.arboles.length / 2);

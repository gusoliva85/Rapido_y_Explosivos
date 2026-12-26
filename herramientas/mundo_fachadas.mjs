// Hornea el atlas de fachadas (13 estilos) y el racimo de hojas. Uso: node herramientas/mundo_fachadas.mjs [carpeta-cache] (después de mundo_texturas)
// f<i>_c.webp = color lineal sRGB; f<i>_n.webp = (normal x, normal y, vidrio 0..1). Cada azulejo: 4 módulos × 4 pisos.
import sharp from 'sharp';
import { mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
const RAIZ = fileURLToPath(new URL('..', import.meta.url)), CACHE = process.argv[2] ?? join(tmpdir(), 'rye-texturas'), SAL = join(RAIZ, 'cliente/public/texturas/mundo'); mkdirSync(SAL, { recursive: true });
const N = 1024, SS = 2, C = 4;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mez = (a, b, t) => a + (b - a) * t, mez3 = (a, b, t) => [mez(a[0], b[0], t), mez(a[1], b[1], t), mez(a[2], b[2], t)];
const az = (a, b = 0, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function ruido(x, y, per, sem = 0) { const X = Math.floor(x), Y = Math.floor(y), s = (t) => t * t * (3 - 2 * t), fx = s(x - X), fy = s(y - Y), w = (v) => ((v % per) + per) % per, q = (i, j) => az(w(X + i), w(Y + j), sem); return mez(mez(q(0, 0), q(1, 0), fx), mez(q(0, 1), q(1, 1), fx), fy); }
const fbm = (u, v, f, s = 0) => (ruido(u * f, v * f, f, s) * .5 + ruido(u * f * 2, v * f * 2, f * 2, s + 1) * .3 + ruido(u * f * 4, v * f * 4, f * 4, s + 2) * .2);
const en = (x, a, b) => x >= a && x <= b, caja = (x, y, a, b, c, d) => en(x, a, b) && en(y, c, d);
const tex = {}; for (const k of ['ladrillo', 'revoque', 'hormigon']) { const r = await sharp(join(SAL, k + '_c.webp')).resize(512, 512).removeAlpha().raw().toBuffer(); let m = [0, 0, 0]; for (let i = 0; i < r.length; i++) m[i % 3] += r[i] / (512 * 512); tex[k] = { r, m }; }
const foto = (k, u, v, rep) => { const x = ((u * rep * 512) | 0) & 511, y = ((v * rep * 512) | 0) & 511, i = (y * 512 + x) * 3, r = tex[k].r; return [r[i] / 255, r[i + 1] / 255, r[i + 2] / 255]; };
const rel = (k, u, v, rep) => { const f = foto(k, u, v, rep), m = tex[k].m; return (f[0] / m[0] + f[1] / m[1] + f[2] / m[2]) * 85; }; // ~1 en promedio
const esc = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const VID = [.07, .085, .1];
/** arco rebajado: ¿(x,y) bajo el arco de vano a..b con arranque en y1 y flecha f? */
const arco = (x, y, a, b, y0, y1, f) => { if (x < a || x > b || y < y0) return false; const m = (a + b) / 2, t = (x - m) / ((b - a) / 2); return y <= y1 + f * Math.sqrt(Math.max(0, 1 - t * t)); };
/** carpintería: vidrio con parteluces. Devuelve [color, h, vidrio] */
function carp(x, y, a, b, c, d, nx, ny, g, marco, hondo, prop = .92) { const u = (x - a) / (b - a), v = (y - c) / (d - c), px = Math.abs(u * nx - Math.round(u * nx)) / nx * (b - a), py = Math.abs(v * ny - Math.round(v * ny)) / ny * (d - c) * prop; if (px < g || py < g) return [marco, hondo + .03, 0]; return [VID, hondo, 1]; }
const LETRAS = { A: '757755', B: '656566', C: '744447', D: '655556', E: '746447', F: '746444', G: '745557', H: '557555', I: '722227', K: '556655', L: '444447', M: '577555', N: '655555', O: '755557', P: '757444', Q: '755573', R: '756555', S: '742117', T: '722222', U: '555557', V: '555552', X: '552255', Z: '712447' };
/** texto dibujado con letra de 3x6 dentro de la caja a..b, c..d */
const texto = (t, x, y, a, b, c, d) => { if (x < a || x > b || y < c || y > d) return false; const u = (x - a) / (b - a) * (t.length * 4 - 1), k = (u / 4) | 0, cx = (u - k * 4) | 0, fy = Math.min(5, ((1 - (y - c) / (d - c)) * 6) | 0); if (cx > 2) return false; const L = LETRAS[t[k]]; return !!L && ((+L[fy] >> (2 - cx)) & 1) === 1; };
const ORN = [.86, .83, .77];
const E = [
  // 0 dock: ladrillo visto, ventana alta con arco rebajado, pilastras y balcón de hierro
  (x, y, i, j, u, v) => { let c = foto('ladrillo', u, v, 12), h = .5 + (rel('ladrillo', u, v, 12) - 1) * .06; c = esc(c, .82 + .3 * fbm(u, v, 6)); const pil = x < .1 || x > .9; if (pil) h += .14;
    if (y > .93) { c = mez3(c, [.6, .52, .44], .75); h += .2; } else if (y > .9) h += .1;
    if (arco(x, y, .24, .76, .1, .68, .1) && !arco(x, y, .28, .72, .14, .66, .08)) { c = mez3(c, [.68, .6, .5], .8); h += .08; }
    if (arco(x, y, .28, .72, .14, .66, .08)) { const r = carp(x, y, .28, .72, .14, .74, 4, 5, .009, [.07, .1, .09], .1); c = r[0]; h = r[1]; if (r[2]) return [c, h, 1]; }
    if (caja(x, y, .2, .8, .07, .105)) { c = [.62, .56, .48]; h = .85; }
    if ((i + j) % 2 === 0 && caja(x, y, .22, .78, .105, .33)) { const b = Math.abs(((x * 34) % 1) - .5) < .16 || y > .31 || y < .12; if (b) { c = [.05, .055, .06]; h = .95; } } return [c, h, 0]; },
  // 1 planta baja de dock: recova de ladrillo con vidriera al fondo
  (x, y, i, j, u, v) => { let c = foto('ladrillo', u, v, 12), h = .6; c = esc(c, .75 + .3 * fbm(u, v, 6)); if (y < .1) { c = mez3(c, [.3, .29, .28], .8); h = .7; } if (y > .9) { c = [.55, .5, .43]; h = .85; }
    if (arco(x, y, .1, .9, 0, .55, .24)) { const d = arco(x, y, .15, .85, 0, .54, .2); if (!d) { c = [.6, .53, .45]; h = .72; } else { const r = carp(x, y, .15, .85, 0, .8, 4, 3, .008, [.06, .07, .07], .02); c = r[0]; h = r[1]; if (en(y, .56, .64)) return [az(i, 3) > .5 ? [.42, .1, .08] : [.1, .16, .2], .1, 0]; if (r[2] && y > .06) return [c, h, 1]; if (y <= .06) c = [.12, .11, .1]; } } return [c, h, 0]; },
  // 2 muro cortina
  (x, y, i, j, u, v) => { const px = (x * 3) % 1, k = (x * 3) | 0; if (px < .03 || px > .97 || x < .015) return [[.32, .35, .38], .7, 0]; if (y < .02 || y > .985) return [[.22, .24, .26], .62, 0]; if (y < .27) { const t = az(i * 3 + k, j, 5) * .03; return [[.09 + t, .13 + t, .16 + t], .5, .72]; } if (Math.abs(y - .29) < .012) return [[.3, .33, .36], .62, 0]; const t = az(i * 3 + k, j, 9) * .05; return [[.05 + t, .075 + t, .095 + t], .5, 1]; },
  // 3 torre residencial: losas blancas y baranda de vidrio
  (x, y, i, j, u, v) => { const lim = fbm(u, v, 8) * .12; if (y < .1) return [[.86 - lim, .85 - lim, .82 - lim], .95, 0]; if (y < .115) return [[.5, .5, .49], .8, 0]; if (x < .05 && i % 2 === 0) return [[.82 - lim, .81 - lim, .78 - lim], .9, 0]; if (y < .43) { const g = Math.abs(((x * 3) % 1) - .5) > .485; if (y > .415) return [[.7, .72, .73], .92, 0]; return g ? [[.55, .57, .58], .92, 0] : [[.2, .27, .28], .86, .55]; } if (y > .93) return [[.45, .44, .42], .2, 0]; if (i % 2 === 1 && x > .72) return [[.74, .72, .68], .3, 0]; const r = carp(x, y, 0, 1, .1, .93, 3, 1, .012, [.16, .17, .18], .1); return r; },
  // 4 departamentos: columnas de balcones y de ventanas
  (x, y, i, j, u, v) => { const k = rel('revoque', u, v, 5), s = .9 + (k - 1) * .25 - (1 - y) * .04; let c = [.84 * s, .8 * s, .73 * s]; if (y > .94) return [[.66 * s, .63 * s, .58 * s], .66, 0];
    if (i % 2 === 0) { if (x > .06 && x < .94) { if (y < .09) return [[.78 * s, .76 * s, .72 * s], .95, 0]; if (y < .4) { const b = Math.abs(((x * 22) % 1) - .5) < .13 || y > .38; if (b) return [[.13, .13, .14], .95, 0]; } if (y > .88) return [[.4, .38, .35], .3, 0]; if (x > .14 && x < .86 && y > .09 && y < .82) { const r = carp(x, y, .14, .86, .09, .82, 3, 1, .013, [.85, .85, .83], .1); return r; } return [[.62 * s, .59 * s, .54 * s], .22, 0]; } return [c, .6, 0]; }
    if (caja(x, y, .2, .8, .3, .82)) { const p = az(i, j, 4) * .55; if (y > .82 - p * .52) { const l = ((y * 60) % 1) < .2; return [l ? [.45, .43, .38] : [.74, .71, .62], .42, 0]; } return carp(x, y, .2, .8, .3, .82, 2, 1, .014, [.86, .86, .84], .3); } if (caja(x, y, .16, .84, .26, .3)) return [[.75, .73, .69], .82, 0]; return [c, .6, 0]; },
  // 5 oficinas: grilla de hormigón profunda
  (x, y, i, j, u, v) => { const k = rel('hormigon', u, v, 4), m = .74 * (.86 + .28 * fbm(u, v, 5)) * (.4 + .6 * k); if (x < .09 || x > .91 || y < .12 || y > .95) return [[m, m * .96, m * .9], .95, 0]; if (y < .36) return [[m * .62, m * .6, m * .57], .55, 0]; if (x > .78 && az(i, j, 7) > .72 && y < .62) return [((y * 40) % 1) < .4 ? [.5, .5, .48] : [.75, .75, .72], .8, 0]; return carp(x, y, .09, .91, .36, .95, 3, 1, .011, [.14, .14, .14], .15); },
  // 6 francés porteño
  (x, y, i, j, u, v) => { const k = rel('revoque', u, v, 4), s = (.84 + (k - 1) * .3) * (.86 + .22 * fbm(u, v, 6)); let c = esc(ORN, s), h = .5; if (y > .95) return [esc(ORN, s * 1.05), .95, 0]; if (y > .91) return [esc(ORN, s * .9), .75, 0]; if (((y * 9) % 1) < .06) h = .42; if (x < .1 || x > .9) { h = ((y * 9) % 1) < .08 ? .55 : .66; }
    if (caja(x, y, .2, .8, .02, .84)) { h = .66; c = esc(ORN, s * 1.06); } if (caja(x, y, .18, .82, .8, .86)) { h = .92; c = esc(ORN, s * 1.08); } if (j % 4 === 1 && Math.abs(x - .5) < .1 && caja(x, y, .4, .6, .76, .9)) { h = 1; }
    if (caja(x, y, .3, .7, .06, .75)) { const ab = az(i, j, 3); if (ab > .55 && (x < .39 || x > .61)) return [((y * 46) % 1) < .3 ? [.12, .19, .16] : [.2, .3, .25], .5, 0]; const r = carp(x, y, .3, .7, .06, .75, 2, 3, .012, [.8, .77, .7], .15); c = r[0]; h = r[1]; if (y < .27) { const b = Math.abs(((x * 26) % 1) - .5) < .15 || y > .25 || Math.abs(y - .16) < .01; if (b) return [[.05, .05, .055], .95, 0]; } return [c, h, r[2]]; }
    if (caja(x, y, .24, .76, .02, .06)) return [esc(ORN, s), .98, 0]; if (y < .27 && caja(x, y, .25, .75, .06, .27) && (Math.abs(((x * 26) % 1) - .5) < .15 || y > .25)) return [[.05, .05, .055], .95, 0]; return [c, h, 0]; },
  // 7 racionalista con persianas de enrollar
  (x, y, i, j, u, v) => { const k = rel('revoque', u, v, 5), man = fbm(u, v, 7), s = (.76 + (k - 1) * .35) * (.8 + .32 * man); const c = [s * .98, s * .94, s * .86]; if (y < .05) return [esc(c, .85), .74, 0]; if (caja(x, y, .14, .86, .27, .31)) return [esc(c, 1.05), .85, 0];
    if (caja(x, y, .18, .82, .31, .8)) { const p = az(i, j, 11); if (y > .8 - p * p * .49) return [((y * 56) % 1) < .22 ? [.36, .33, .27] : [.66, .61, .5], .4, 0]; return carp(x, y, .18, .82, .31, .8, 3, 1, .013, [.72, .72, .7], .25); }
    if (az(i, j, 21) > .66 && caja(x, y, .36, .64, .1, .25)) { const g = Math.hypot(x - .45, y - .175) < .055; return [g ? [.2, .2, .2] : [.78, .78, .75], .98, 0]; } const ch = az(i, j, 21) > .66 && Math.abs(x - .5) < .05 && y < .1 ? .75 : 1; return [esc(c, ch), .55, 0]; },
  // 8 medianera
  (x, y, i, j, u, v) => { const k = rel('revoque', u, v, 3), man = fbm(u, v, 4), ch = ruido(u * 40, v * 3, 40, 5), s = (.7 + (k - 1) * .5) * (.62 + .5 * man) * (.8 + .25 * ch); const c = [s, s * .95, s * .86]; /* el ladrillo a la vista y la humedad los pone el sombreador, sin repetirse */ if (az(i, j, 31) > .72 && caja(x, y, .4, .62, .4, .68)) return carp(x, y, .4, .62, .4, .68, 2, 1, .015, [.6, .6, .58], .2); return [c, .5 + man * .04, 0]; },
  // 9 local moderno
  (x, y, i, j, u, v) => { if (x < .05 || x > .95) return [[.36, .35, .34], .9, 0]; if (y > .9) return [[.62, .61, .59], .95, 0]; if (y > .72) { const p = [[.07, .08, .1], [.5, .09, .07], [.05, .22, .3], [.82, .8, .74]][i % 4]; const t = texto(['CAFE LA PROA', 'PARRILLA', 'LIBRERIA', 'HELADOS'][i % 4], x, y, .16, .84, .765, .855); return [t ? (i % 4 === 3 ? [.1, .1, .12] : [.95, .9, .78]) : p, .8, 0]; } if (y < .07) return [[.2, .2, .2], .6, 0]; return carp(x, y, .05, .95, .07, .72, 3, 1, .008, [.1, .1, .11], .1); },
  // 10 planta baja porteña: cortinas metálicas, puertas, locales
  (x, y, i, j, u, v) => { const k = rel('revoque', u, v, 5), s = (.66 + (k - 1) * .4) * (.75 + .4 * fbm(u, v, 6)); if (y > .92) return [[s, s * .95, s * .87], .9, 0]; if (x < .08 || x > .92 || y > .82) return [[s * .8, s * .76, s * .7], .7, 0]; const t = i % 4;
    if (t === 0 || t === 2) { if (y > .68) { const p = t ? [.6, .42, .07] : [.08, .2, .36]; const l = texto(t ? 'PIZZERIA' : 'FERRETERIA', x, y, .16, .84, .705, .795); return [l ? [.95, .92, .85] : p, .85, 0]; } if (t === 2 && x < .5) return carp(x, y, .08, .5, 0, .68, 2, 2, .012, [.12, .11, .1], .1); const o = (y * 34) % 1; let c = esc([.42, .43, .44], .75 + .4 * o); const g = ruido(u * 60, v * 60, 60, 9) + ruido(u * 24, v * 24, 24, 4); if (Math.abs(g - 1.05) < .06 && y < .5) c = mez3(c, [[.1, .3, .6], [.7, .15, .3], [.1, .1, .1]][(i + ((x * 3) | 0)) % 3], .8); return [c, .25 + .12 * o, 0]; }
    if (t === 1) { if (caja(x, y, .28, .72, 0, .74)) { if (y > .56) return carp(x, y, .28, .72, .56, .74, 4, 1, .012, [.1, .1, .09], .15); const pn = Math.abs(x - .5) < .012 || ((y * 4.6) % 1) < .08; return [pn ? [.09, .055, .03] : [.24, .13, .07], pn ? .2 : .3, 0]; } return [[s, s * .95, s * .87], .6, 0]; }
    return caja(x, y, .14, .86, .22, .74) ? carp(x, y, .14, .86, .22, .74, 3, 1, .011, [.75, .74, .7], .1) : [[s, s * .95, s * .87], .6, 0]; },
  // 11 azotea
  (x, y, i, j, u, v) => { const m = fbm(u, v, 5), g = fbm(u, v, 40, 3); let s = .3 + .22 * m + (g - .5) * .1; if (x < .02 || y < .012) return [[s * 1.25, s * 1.25, s * 1.22], .6, 0]; if (m > .56) s *= .7; return [[s * 1.04, s, s * .94], .5, 0]; },
  // 12 Torre YPF, cara de acero: panel inoxidable con doble junta por piso y ventana casi cuadrada de cuatro paños
  (x, y, i, j, u, v) => { const g = .97 + .06 * az(i, j, 5) + (fbm(u, v, 30, 4) - .5) * .05; let c = [.63 * g, .67 * g, .715 * g], h = .6; const jv = Math.min(Math.abs(x - .06), Math.abs(x - .94)) < .006, jh = Math.min(Math.abs(y - .05), Math.abs(y - .11), Math.abs(y - .9), Math.abs(y - .96)) < .006; if (jv || jh) { c = esc(c, .5); h = .52; }
    if (caja(x, y, .11, .89, .16, .85)) { c = [.3, .33, .36]; h = .5; } if (caja(x, y, .13, .87, .18, .83)) { const v2 = Math.min(Math.abs(x - .315), Math.abs(x - .685)) < .009 || Math.abs(y - .4) < .009; if (v2) return [[.42, .46, .5], .5, 0]; return [VID, .42, 1]; } return [c, h, 0]; },
];
const HOJAS = process.env.SOLO === 'hojas', SOLO = HOJAS ? [] : process.env.SOLO?.split(',').map(Number);
for (let e = 0; e < E.length; e++) {
  if (SOLO && !SOLO.includes(e)) continue;
  const col = new Float32Array(N * N * 3), H = new Float32Array(N * N), G = new Float32Array(N * N);
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) for (let k = 0; k < SS * SS; k++) {
    const u = (px + ((k % SS) + .5) / SS) / N, v = 1 - (py + ((k / SS | 0) + .5) / SS) / N, a = u * C, b = v * C, i = a | 0, j = b | 0, r = E[e](a - i, b - j, i, j, u, v), q = py * N + px;
    for (let c = 0; c < 3; c++) col[q * 3 + c] += cl(r[0][c]) / 4; H[q] += r[1] / 4; G[q] += r[2] / 4;
  }
  // oclusión: altura menos altura difuminada (separable y periódica)
  const R = 10, T = new Float32Array(N * N), D = new Float32Array(N * N), w = (v) => v & (N - 1);
  for (let y = 0; y < N; y++) { let s = 0; for (let x = -R; x <= R; x++) s += H[y * N + w(x)]; for (let x = 0; x < N; x++) { T[y * N + x] = s / (2 * R + 1); s += H[y * N + w(x + R + 1)] - H[y * N + w(x - R)]; } }
  for (let x = 0; x < N; x++) { let s = 0; for (let y = -R; y <= R; y++) s += T[w(y) * N + x]; for (let y = 0; y < N; y++) { D[y * N + x] = s / (2 * R + 1); s += T[w(y + R + 1) * N + x] - T[w(y - R) * N + x]; } }
  const cb = Buffer.alloc(N * N * 3), nb = Buffer.alloc(N * N * 3);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = y * N + x, ao = cl(1 - Math.max(0, D[q] - H[q]) * 1.5, .3, 1) + cl((H[q] - D[q]) * .25, 0, .1); for (let c = 0; c < 3; c++) cb[q * 3 + c] = Math.round(cl(col[q * 3 + c] * ao) * 255);
    const F = 5.5, dx = (H[y * N + w(x + 1)] - H[y * N + w(x - 1)]) * F, dy = (H[w(y + 1) * N + x] - H[w(y - 1) * N + x]) * F, l = Math.hypot(dx, dy, 1); nb[q * 3] = Math.round((-dx / l * .5 + .5) * 255); nb[q * 3 + 1] = Math.round((dy / l * .5 + .5) * 255); nb[q * 3 + 2] = Math.round(G[q] * 255); }
  const raw = { raw: { width: N, height: N, channels: 3 } }; await sharp(cb, raw).webp({ quality: 86 }).toFile(join(SAL, `f${e}_c.webp`)); await sharp(nb, raw).webp({ quality: 88 }).toFile(join(SAL, `f${e}_n.webp`)); console.log('fachada', e);
}
// Racimos de follaje: 1536x512, tipa (verde), jacarandá en flor (lila apagado) y hoja de palmera
if ((HOJAS || !SOLO) && existsSync(join(CACHE, 'jacaranda_tree_hd.jpg'))) {
  const W = 512, hd = await sharp(join(CACHE, 'jacaranda_tree_hd.jpg')).resize(W, W).removeAlpha().raw().toBuffer(), ha = await sharp(join(CACHE, 'jacaranda_tree_ha.jpg')).resize(W, W).extractChannel(0).raw().toBuffer(), O = new Float32Array(1024 * 512 * 4);
  const GAJOS = [[80, 45, 512, 245, 1], [0, 165, 215, 360, 1], [135, 300, 512, 505, -1]]; let sem = 1; const r = () => az(sem++, 77);
  for (let lado = 0; lado < 2; lado++) for (let n = 0; n < 330; n++) {
    // gajos: cada rama sale del centro y lleva frondas a los costados, así quedan huecos de cielo
    const g0 = (n % 13) / 13 * 6.283 + az(n % 13, lado, 5) * .5, a = g0 + (r() - .5) * 1.9, d = (.1 + .9 * r()) * (120 + 95 * az(n % 13, lado, 9)), cx = 256 + Math.cos(g0) * d + (r() - .5) * 26, cy = 256 + Math.sin(g0) * d + (r() - .5) * 26, [gx0, gy0, gx1, gy1, dir] = GAJOS[(r() * 3) | 0], e = .12 + r() * .09, giro = a + (r() - .5) * 1.4 + (dir < 0 ? Math.PI : 0), cs = Math.cos(giro), sn = Math.sin(giro), luz = (.38 + .72 * n / 330) * (.85 + r() * .3), flor = lado && r() < .8, gw = (gx1 - gx0) / 2, gh = (gy1 - gy0) / 2, R = Math.ceil(Math.hypot(gw, gh) * e);
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const u = (x * cs + y * sn) / e, v = (-x * sn + y * cs) / e; if (Math.abs(u) >= gw || Math.abs(v) >= gh) continue; const px = Math.round(cx + x), py = Math.round(cy + y); if (px < 2 || py < 2 || px > 509 || py > 509) continue; const sx = (gx0 + gw + u) | 0, sy = (gy0 + gh + v) | 0, i = sy * W + sx, al = ha[i] / 255; if (al < .3) continue; const q = (py * 1024 + px + lado * 512) * 4, g = (hd[i * 3] + hd[i * 3 + 1] + hd[i * 3 + 2]) / 300; const c = flor ? [.47 * g + .1, .37 * g + .08, .6 * g + .1] : [hd[i * 3] / 255 * 1.05, hd[i * 3 + 1] / 255 * 1.12, hd[i * 3 + 2] / 255 * .8]; for (let k = 0; k < 3; k++) O[q + k] = mez(O[q + k], c[k] * luz, al); O[q + 3] = Math.max(O[q + 3], al); }
  }
  for (let lado = 0; lado < 2; lado++) { const m = [0, 0, 0]; let k = 0; for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const q = (y * 1024 + x + lado * 512) * 4; if (O[q + 3] > .5) { k++; for (let c = 0; c < 3; c++) m[c] += O[q + c]; } } for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const q = (y * 1024 + x + lado * 512) * 4; if (O[q + 3] < .3) for (let c = 0; c < 3; c++) O[q + c] = m[c] / k; } console.log('cobertura', k / 262144); }
  // hoja de palmera: raquis al medio y folíolos en espiga, base abajo
  const S = []; for (let i = 0; i < 34; i++) { const t = i / 33, y = 500 - t * 470, l = 232 * Math.sin(Math.PI * (.1 + .86 * t)) ** .7, cae = 90 * (1 - t * .75); for (const d of [-1, 1]) { const g = 70 + az(i, d + 3, 8) * 70, h = l * (.86 + az(i, d + 5, 9) * .2); S.push(`<path d="M256,${y} Q${256 + d * h * .55},${y - cae * .95} ${256 + d * h},${y - cae * .45 + 12} Q${256 + d * h * .5},${y - cae * .55} 256,${y + 5}z" fill="rgb(${g * .72 | 0},${g | 0},${g * .34 | 0})"/>`); } } S.push('<path d="M250,512 L254,20 L258,20 L263,512z" fill="#8a7f48"/>');
  const pal = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${S.join('')}</svg>`)).ensureAlpha().raw().toBuffer();
  const W3 = 1536, c = Buffer.alloc(W3 * 512 * 3), a = Buffer.alloc(W3 * 512 * 3); for (let y = 0; y < 512; y++) for (let x = 0; x < W3; x++) { const q = (y * W3 + x) * 3; if (x < 1024) { const i = (y * 1024 + x) * 4; for (let k = 0; k < 3; k++) { c[q + k] = cl(O[i + k]) * 255; a[q + k] = O[i + 3] * 255; } } else { const i = (y * 512 + x - 1024) * 4, al = pal[i + 3]; for (let k = 0; k < 3; k++) { c[q + k] = al > 90 ? pal[i + k] : [62, 88, 30][k]; a[q + k] = al; } } }
  await sharp(c, { raw: { width: W3, height: 512, channels: 3 } }).webp({ quality: 85 }).toFile(join(SAL, 'hojas_c.webp')); await sharp(a, { raw: { width: W3, height: 512, channels: 3 } }).webp({ quality: 80 }).toFile(join(SAL, 'hojas_a.webp'));
}

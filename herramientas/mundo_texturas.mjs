// Baja texturas y cielos CC0 de Poly Haven y los empaqueta en cliente/public/{texturas,cielos}/. Uso: node herramientas/mundo_texturas.mjs [carpeta-cache]
import sharp from 'sharp';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
const RAIZ = fileURLToPath(new URL('..', import.meta.url)), CACHE = process.argv[2] ?? join(tmpdir(), 'rye-texturas');
const TEX = join(RAIZ, 'cliente/public/texturas/mundo'), CIE = join(RAIZ, 'cliente/public/cielos');
for (const d of [CACHE, TEX, CIE]) mkdirSync(d, { recursive: true });
const UA = { headers: { 'User-Agent': 'juego-escenarios/1.0' } };
async function bajar(url, nombre) { const f = join(CACHE, nombre); if (!existsSync(f)) { const r = await fetch(url, UA); if (!r.ok) throw new Error(url + ' ' + r.status); writeFileSync(f, Buffer.from(await r.arrayBuffer())); } return f; }
async function indice(id) { return JSON.parse(readFileSync(await bajar('https://api.polyhaven.com/files/' + id, id + '.json'))); }
const canal = async (f, n) => sharp(f).removeAlpha().resize(n, n).raw().toBuffer();

// Superficies: <capa>_c.webp = color, <capa>_n.webp = (normal x, normal y, rugosidad)
export const SUPERFICIES = { asfalto: 'asphalt_02', baldosa: 'concrete_pavers_02', adoquin: 'cobblestone_square', pasto: 'leafy_grass', hormigon: 'concrete_wall_008', ladrillo: 'red_brick', revoque: 'grey_plaster_02', paver: 'herringbone_pavement_02', tierra: 'gravelly_sand', arena: 'dense_sand', piedrita: 'clean_pebbles', granito: 'granite_tile_03', laja: 'stone_pavers', madera: 'weathered_brown_planks' };
const SOLO = process.env.SOLO; // SOLO=tierra,arena rehace nada más que esas superficies
for (const [capa, id] of Object.entries(SUPERFICIES)) {
  if (SOLO && !SOLO.split(',').includes(capa)) continue;
  const j = await indice(id), n = 1024, c = await bajar(j.Diffuse['1k'].jpg.url, id + '_c.jpg'), nor = await bajar(j.nor_gl['1k'].jpg.url, id + '_n.jpg'), r = await bajar(j.Rough['1k'].jpg.url, id + '_r.jpg');
  await sharp(c).resize(n, n).webp({ quality: 86 }).toFile(join(TEX, capa + '_c.webp'));
  const N = await canal(nor, n), R = await canal(r, n), S = Buffer.alloc(n * n * 3);
  for (let i = 0; i < n * n; i++) { S[i * 3] = N[i * 3]; S[i * 3 + 1] = N[i * 3 + 1]; S[i * 3 + 2] = R[i * 3]; }
  await sharp(S, { raw: { width: n, height: n, channels: 3 } }).webp({ quality: 88 }).toFile(join(TEX, capa + '_n.webp')); console.log(capa);
}

if (SOLO) process.exit(0);
// Hojas y troncos para los árboles
for (const id of ['jacaranda_tree', 'tree_small_02', 'island_tree_02']) {
  const j = await indice(id); await bajar(j.leaves_diff['1k'].jpg.url, id + '_hd.jpg'); await bajar(j.leaves_alpha['1k'].jpg.url, id + '_ha.jpg');
}
{ const j = await indice('tree_small_02'); await sharp(await bajar(j.Diffuse['1k'].jpg.url, 'tronco.jpg')).resize(512, 512).webp({ quality: 82 }).toFile(join(TEX, 'tronco.webp')); }

// Cielos: hemisferio superior, codificados como (c/TOPE)^(1/2.2); el disco del sol lo agrega el sombreador.
function leerHDR(b) {
  let p = 0; const linea = () => { let s = ''; while (b[p] !== 10) s += String.fromCharCode(b[p++]); p++; return s; };
  while (linea() !== ''); const [, h, , w] = linea().split(' ').map((v) => +v || v); const O = new Float32Array(w * h * 3), f = Buffer.alloc(w * 4);
  for (let y = 0; y < h; y++) { p += 4; for (let c = 0; c < 4; c++) for (let x = 0; x < w;) { let n = b[p++]; if (n > 128) { n -= 128; const v = b[p++]; while (n--) f[c * w + x++] = v; } else while (n--) f[c * w + x++] = b[p++]; }
    for (let x = 0; x < w; x++) { const e = 2 ** (f[3 * w + x] - 136); for (let c = 0; c < 3; c++) O[(y * w + x) * 3 + c] = f[c * w + x] * e; } }
  return { w, h, O };
}
export const TOPE = 3;
const CIELOS = { atardecer: 'evening_road_01_puresky', dia: 'kloofendal_48d_partly_cloudy_puresky', amanecer: 'wasteland_clouds_puresky', noche: 'kloppenheim_07_puresky' };
const meta = {};
for (const [hora, id] of Object.entries(CIELOS)) {
  const j = await indice(id), { w, h, O } = leerHDR(readFileSync(await bajar(j.hdri['4k'].hdr.url, id + '_4k.hdr')));
  let mx = -1, mi = 0; for (let i = 0; i < w * h / 2; i++) { const l = O[i * 3] + O[i * 3 + 1] + O[i * 3 + 2]; if (l > mx) { mx = l; mi = i; } }
  // promedio (sin el sol) para normalizar la exposición de los cuatro cielos
  let s = 0, k = 0; for (let y = 0; y < h / 2; y += 4) for (let x = 0; x < w; x += 4) { const i = (y * w + x) * 3, l = O[i] * .21 + O[i + 1] * .72 + O[i + 2] * .07, a = Math.cos((1 - y / (h / 2)) * Math.PI / 2 ); s += Math.min(l, 4) * a; k += a; }
  const med = s / k, g = 0.42 / med, H = Math.round(h * 0.52), B = Buffer.alloc(w * H * 3);
  for (let i = 0; i < w * H * 3; i++) B[i] = Math.min(255, Math.round(255 * Math.min(1, O[i] * g / TOPE) ** (1 / 2.2) + Math.random() * .8 - .4));
  await sharp(B, { raw: { width: w, height: H, channels: 3 } }).webp({ quality: 90 }).toFile(join(CIE, hora + '.webp'));
  meta[hora] = { u: (mi % w) / w, elev: 90 - 180 * Math.floor(mi / w) / h, med: +med.toFixed(3) }; console.log(hora, meta[hora]);
}
writeFileSync(join(CIE, 'cielos.json'), JSON.stringify(meta));

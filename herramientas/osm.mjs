// Descarga OpenStreetMap (ODbL) por zona y lo compacta a metros locales: x=este, z=sur.
// Uso: node herramientas/osm.mjs [zona...]
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
export const ZONAS = {
  // sur, oeste, norte, este
  puerto_madero: [-34.6235, -58.3775, -34.5895, -58.3385],
  aeroparque: [-34.5760, -58.4320, -34.5440, -58.3960],
  mercado_central: [-34.7200, -58.5080, -34.6980, -58.4780],
  parque_ciudad: [-34.6850, -58.4650, -34.6620, -58.4340],
  villa_31: [-34.5930, -58.3900, -34.5740, -58.3670],
  caballito: [-34.6170, -58.4490, -34.5960, -58.4220],
  /** de la Villa 31 y el puerto hasta el Hipódromo, con Aeroparque, los bosques de Palermo y Recoleta */
  costanera: [-34.5960, -58.4400, -34.5400, -58.3640],
  /** centro de Tigre: estación, los dos lados del río, Paseo Victorica, Parque de la Costa y Puerto de Frutos */
  tigre: [-34.4400, -58.6050, -34.3990, -58.5520],
  nueve_julio: [-34.6160, -58.3960, -34.5880, -58.3680],
};
// Origen fijo: ampliar el recuadro no mueve las coordenadas ya usadas en los circuitos.
const ORIGEN = { puerto_madero: [-34.6095, -58.36275], nueve_julio: [-34.603, -58.3815] };
const r1 = (v) => Math.round(v * 10) / 10;
async function bajar(id, b) {
  const crudo = join(RAIZ, 'datos/osm', id + '.crudo.json');
  if (existsSync(crudo)) return JSON.parse(readFileSync(crudo));
  const bb = b.join(',');
  const q = `[out:json][timeout:120][bbox:${bb}];(way["building"];way["building:part"];relation["building"];way["highway"];way["railway"];way["natural"="water"];relation["natural"="water"];way["natural"="coastline"];way["leisure"];way["landuse"];way["man_made"];way["aeroway"];way["bridge"];node["natural"="tree"];node["tourism"];node["historic"];);out geom;`;
  for (const url of ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass-api.de/api/interpreter']) {
    const res = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'User-Agent': 'osm-extract-script/1.0', 'Content-Type': 'application/x-www-form-urlencoded' } }).catch((e) => ({ ok: false, status: String(e) }));
    if (res.ok) { const t = await res.text(); writeFileSync(crudo, t); return JSON.parse(t); }
    console.error(id, url, res.status); await new Promise((r) => setTimeout(r, 8000));
  }
  throw new Error('sin datos para ' + id);
}
function compactar(id, b, d) {
  const [lat0, lon0] = ORIGEN[id] ?? [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], kx = 111320 * Math.cos((lat0 * Math.PI) / 180), kz = 110950;
  const pl = (g) => g.flatMap((p) => [r1((p.lon - lon0) * kx), r1(-(p.lat - lat0) * kz)]);
  const S = { id, origen: { lat: lat0, lon: lon0 }, limites: [r1((b[1] - lon0) * kx), r1(-(b[2] - lat0) * kz), r1((b[3] - lon0) * kx), r1(-(b[0] - lat0) * kz)], edificios: [], calles: [], agua: [], verdes: [], vias: [], pistasAereas: [], costa: [], arboles: [], hitos: [], otros: [] };
  const alto = (t) => parseFloat(t.height) || (parseFloat(t['building:levels']) ? parseFloat(t['building:levels']) * 3.2 + 1 : 0);
  for (const e of d.elements) {
    const t = e.tags || {};
    if (e.type === 'node') {
      const p = pl([e]); if (t.natural === 'tree') S.arboles.push(...p); else if (t.name) S.hitos.push({ p, n: t.name, t: t.tourism || t.historic }); continue;
    }
    const anillos = e.type === 'way' ? [e.geometry] : unir((e.members || []).filter((m) => m.role === 'outer' && m.geometry).map((m) => m.geometry));
    for (const g of anillos) {
      if (!g || g.length < 2) continue; const p = pl(g);
      if (t.building || t['building:part']) S.edificios.push({ p, h: r1(alto(t)), min: parseFloat(t.min_height) || 0, t: t.building || 'part', n: t.name });
      else if (t.highway) S.calles.push({ p, t: t.highway, n: t.name, c: parseInt(t.lanes) || 0, a: parseFloat(t.width) || 0, u: t.oneway === 'yes' ? 1 : 0, puente: t.bridge && t.bridge !== 'no' ? 1 : 0, capa: parseInt(t.layer) || 0, tunel: t.tunnel ? 1 : 0 });
      else if (t.natural === 'water') S.agua.push({ p, n: t.name });
      else if (t.natural === 'coastline') S.costa.push(p);
      else if (t.railway) S.vias.push({ p, t: t.railway });
      else if (t.aeroway) S.pistasAereas.push({ p, t: t.aeroway, n: t.name || t.ref, a: parseFloat(t.width) || 0 });
      else if (t.leisure || ['grass', 'forest', 'recreation_ground', 'cemetery'].includes(t.landuse)) S.verdes.push({ p, t: t.leisure || t.landuse, n: t.name });
      else S.otros.push({ p, t: t.man_made || t.landuse || t.natural || t.bridge, n: t.name });
    }
  }
  return S;
}
function unir(seg) { // une tramos de relaciones en anillos
  const res = []; seg = seg.map((s) => s.slice()); const k = (p) => p.lat + ',' + p.lon;
  while (seg.length) { let a = seg.shift(), ok = true; while (ok && k(a[0]) !== k(a.at(-1))) { ok = false; for (let i = 0; i < seg.length; i++) { const s = seg[i]; if (k(s[0]) === k(a.at(-1))) a = a.concat(s.slice(1)); else if (k(s.at(-1)) === k(a.at(-1))) a = a.concat(s.slice().reverse().slice(1)); else continue; seg.splice(i, 1); ok = true; break; } } res.push(a); }
  return res;
}
mkdirSync(join(RAIZ, 'datos/osm'), { recursive: true });
for (const id of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(ZONAS)) {
  const S = compactar(id, ZONAS[id], await bajar(id, ZONAS[id]));
  const txt = JSON.stringify(S); writeFileSync(join(RAIZ, 'datos/osm', id + '.json'), txt);
  console.log(id, (txt.length / 1024 | 0) + 'KB', 'edif', S.edificios.length, 'conAltura', S.edificios.filter((e) => e.h).length, 'calles', S.calles.length, 'agua', S.agua.length, 'arboles', S.arboles.length / 2, 'lim', S.limites.join());
}

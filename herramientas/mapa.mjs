// Dibuja un plano SVG de una zona (para trazar circuitos). Uso: node herramientas/mapa.mjs zona salida.svg [x0 z0 x1 z1] [circuito.json]
import { readFileSync, writeFileSync } from 'node:fs';
const [, , id, sal, ...r] = process.argv; const d = JSON.parse(readFileSync(new URL(`../datos/osm/${id}.json`, import.meta.url)));
const L = r.length >= 4 ? r.slice(0, 4).map(Number) : d.limites, W = L[2] - L[0], H = L[3] - L[1], e = 1400 / Math.max(W, H);
const pts = (p) => { let s = ''; for (let i = 0; i < p.length; i += 2) s += p[i] + ',' + p[i + 1] + ' '; return s; };
let o = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * e}" height="${H * e}" viewBox="${L[0]} ${L[1]} ${W} ${H}"><rect x="${L[0]}" y="${L[1]}" width="${W}" height="${H}" fill="#eee"/>`;
for (const v of d.verdes) o += `<polygon points="${pts(v.p)}" fill="#cde8b5"/>`;
for (const v of d.agua) o += `<polygon points="${pts(v.p)}" fill="#8cc4ee"/>`;
for (const v of d.edificios) o += `<polygon points="${pts(v.p)}" fill="${v.h > 60 ? '#a33' : v.h > 25 ? '#c96' : '#bbb'}"/>`;
const an = { motorway: 14, trunk: 14, primary: 12, secondary: 10, tertiary: 8, residential: 6, unclassified: 6, motorway_link: 6, service: 3 }, vistos = {};
for (const c of d.calles) { const a = an[c.t] || 1; o += `<polyline points="${pts(c.p)}" fill="none" stroke="${a > 9 ? '#e80' : a > 3 ? '#555' : '#999'}" stroke-width="${a / 2}"/>`; if (c.n && a > 5 && !vistos[c.n + ((c.p[1] / 500) | 0)]) { vistos[c.n + ((c.p[1] / 500) | 0)] = 1; o += `<text x="${c.p[0]}" y="${c.p[1]}" font-size="${W / 75}" fill="#009">${c.n.replace(/&/g, '')}</text>`; } }
for (const h of d.hitos) o += `<text x="${h.p[0]}" y="${h.p[1]}" font-size="${W / 100}" fill="#a0a">${h.n.replace(/[&<>]/g, '')}</text>`;
const paso = W > 1500 ? 200 : 100;
for (let x = Math.ceil(L[0] / paso) * paso; x < L[2]; x += paso) o += `<line x1="${x}" x2="${x}" y1="${L[1]}" y2="${L[3]}" stroke="#0004" stroke-width=".7"/><text x="${x}" y="${L[1] + W / 50}" font-size="${W / 60}">${x}</text>`;
for (let z = Math.ceil(L[1] / paso) * paso; z < L[3]; z += paso) o += `<line y1="${z}" y2="${z}" x1="${L[0]}" x2="${L[2]}" stroke="#0004" stroke-width=".7"/><text x="${L[0]}" y="${z}" font-size="${W / 60}">${z}</text>`;
if (r[4]) { const c = JSON.parse(readFileSync(r[4])); for (const [k, v] of Object.entries(c)) o += `<polyline points="${v.map((p) => p[0] + ',' + p[1]).join(' ')}" fill="none" stroke="${k === 'principal' ? 'red' : 'blue'}" stroke-width="5"/>`; }
writeFileSync(sal, o + '</svg>');

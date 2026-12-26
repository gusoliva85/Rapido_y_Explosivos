// Lámina de fondo de los menús: node herramientas/arte.mjs -> cliente/public/arte/{fondo,auto}.webp
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { COLOR as C, azar, entintarAuto, estallido, nube, obelisco } from './lamina.mjs';
const dir = fileURLToPath(new URL('../cliente/public/arte/', import.meta.url)); mkdirSync(dir, { recursive: true });
const W = 1920, H = 1080, X = 1330, Y = 640; // foco: la explosión
let rayos = ''; for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + 0.05, b = a + 0.12; rayos += `M${X} ${Y}L${X + Math.cos(a) * 2200} ${Y + Math.sin(a) * 2200}L${X + Math.cos(b) * 2200} ${Y + Math.sin(b) * 2200}Z`; }
const edificios = (semilla, piso, min, max, ancho) => { const a = azar(semilla); let d = '', x = -20; while (x < W + 40) { const w = ancho * (0.5 + a()), h = min + (max - min) * a() ** 1.7, r = a(); d += r > 0.75 ? `M${x} ${piso}V${piso - h}L${x + w * 0.5} ${piso - h - w * 0.35}L${x + w} ${piso - h}V${piso}Z` : r > 0.5 ? `M${x} ${piso}V${piso - h}H${x + w * 0.3}V${piso - h - 34}H${x + w * 0.42}V${piso - h}H${x + w}V${piso}Z` : `M${x} ${piso}V${piso - h}H${x + w}V${piso}Z`; x += w + a() * 5; } return d; };
const frente = edificios(57, 750, 20, 190, 92);
const ventanas = (() => { const a = azar(77); let d = ''; for (let i = 0; i < 520; i++) { const x = a() * W, y = 560 + a() * 120; d += `M${x.toFixed(0)} ${y.toFixed(0)}h7v10h-7z`; } return d; })();
// Puente de la Mujer: mástil inclinado y obenques
let obenques = ''; for (let i = 0; i < 13; i++) obenques += `M${760 - i * 11.5} ${470 + i * 13.5}L${800 + i * 23} 716`;
const puente = `<g transform="translate(-160 0)"><path stroke="${C.hueso}" stroke-width="2.4" d="${obenques}" fill="none"/><path fill="${C.hueso}" d="M776 440L600 716L650 716Z"/><path fill="#c9a98a" d="M776 440L628 716L650 716Z"/><path fill="${C.hueso}" d="M420 712H1130V726H420Z"/></g>`;
const cascotes = (() => { const a = azar(9); let s = ''; for (let i = 0; i < 70; i++) { const t = -a() * 3.6 + 0.25, d = 190 + a() * 560, r = 5 + a() * 22 * (d / 600), x = X + Math.cos(t) * d, y = Y + Math.sin(t) * d * 0.85; s += `<path fill="${i % 3 ? C.tinta : i % 2 ? C.oro : C.hueso}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${(a() * 180).toFixed(0)})" d="M${-r} ${-r * 0.5}L${r * 0.4} ${-r * 0.8}L${r} ${r * 0.3}L${-r * 0.3} ${r * 0.7}Z"/>`; } return s; })();
const fondo = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c81a14"/><stop offset=".62" stop-color="#ee3a1e"/></linearGradient><linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a0f14"/><stop offset=".5" stop-color="${C.tinta}"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#c)"/><path d="${rayos}" fill="#ff5a26" opacity=".5"/>
<path d="${edificios(31, 740, 60, 330, 74)}" fill="${C.rojoHondo}"/>
<path id="e" d="${frente}" fill="${C.granate}"/><clipPath id="v"><path d="${frente}"/></clipPath><path clip-path="url(#v)" d="${ventanas}" fill="${C.naranja}" opacity=".6"/>${puente}
<g fill="#3a0a0e">${nube(X + 60, Y - 190, 330, 26, 5)}${nube(X - 210, Y - 30, 190, 16, 15)}${nube(X + 330, Y - 20, 210, 18, 23)}</g>
<g fill="#8c1712">${nube(X + 40, Y - 150, 260, 20, 6)}</g>
<path d="${estallido(X, Y - 40, 400, 17, 21, 0.6)}" fill="${C.naranja}"/><path d="${estallido(X, Y - 25, 290, 15, 8, 0.62)}" fill="${C.oro}"/><path d="${estallido(X, Y - 5, 180, 13, 4, 0.64)}" fill="${C.hueso}"/>
<g transform="translate(${X - 20} ${Y + 60}) rotate(-17)">${obelisco(640)}</g>
<g fill="${C.oro}"><path d="${estallido(X - 10, Y + 60, 150, 12, 13, 0.6)}"/></g><path d="${estallido(X - 5, Y + 68, 88, 11, 3, 0.62)}" fill="${C.hueso}"/>
<path d="M0 742H${W}V${H}H0Z" fill="url(#p)"/><path d="M0 742H${W}" stroke="${C.oro}" stroke-width="5"/>
<path fill="#4b1512" d="M${X - 170} 745H${X + 190}L${X + 520} ${H}H${X - 700}Z"/><path fill="#a63313" d="M${X - 90} 745H${X + 100}L${X + 240} ${H}H${X - 330}Z"/><path fill="${C.oro}" opacity=".75" d="M${X - 34} 745H${X + 40}L${X + 70} ${H}H${X - 110}Z"/>
${cascotes}</svg>`;
await sharp(Buffer.from(fondo)).webp({ quality: 88 }).toFile(dir + 'fondo.webp');
const auto = await entintarAuto({ ancho: 1300, alto: 800, ojo: [-2.5, 0.62, 4.3], mira: [0.05, 0.5, 0.25], fov: 24.5, inclinar: -0.06, luz: [0.2, 0.75, 0.7], giroRuedas: -0.2 });
await sharp(auto).trim().webp({ quality: 90, alphaQuality: 95 }).toFile(dir + 'auto.webp'); console.log(await sharp(dir + 'auto.webp').metadata().then((m) => [m.width, m.height]));
if (process.argv[2]) await sharp(dir + 'fondo.webp').composite([{ input: await sharp(dir + 'auto.webp').toBuffer(), left: 640, top: 440 }]).png().toFile(process.argv[2]);

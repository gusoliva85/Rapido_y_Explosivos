// Emblema del lugar: aparece al entrar, como el logo de cada mundo en un juego de rol, pero en fileteado porteño.
// Es bajo y ancho a propósito: el hud.css lo estira un poco a lo largo para que no tape la calle (regla 107).
// Capas de atrás para adelante: rayos, dibujo del lugar, firuletes, nombre pintado y cinta celeste y blanca con la frase.
import { dibujo, tinte } from './siluetas';

const CHICAS = new Set(['de', 'del', 'la', 'el', 'las', 'los']), AN = 360, MED = AN / 2;
/** hoja de acanto: gota curva desde (x, y), girada g grados y de largo a */
const hoja = (x: number, y: number, g: number, a: number, c: string) => `<g transform="translate(${x} ${y}) rotate(${g})"><path class="${c}" d="M0 0C${a * 0.2} ${-a * 0.42} ${a * 0.75} ${-a * 0.4} ${a} ${-a * 0.05}C${a * 0.7} ${a * 0.06} ${a * 0.35} ${a * 0.2} 0 0z"/><path class="luz" d="M${a * 0.18} ${-a * 0.12}Q${a * 0.5} ${-a * 0.26} ${a * 0.8} ${-a * 0.1}"/></g>`;
/** firulete: el mismo trazo tres veces (contorno, color y brillo), como lo hace un fileteador */
const firu = (d: string, c: string, w: number) => `<path class="fir" pathLength="1" d="${d}" style="stroke:#0a1c2e;stroke-width:${w + 3.4}"/><path class="fir ${c}" pathLength="1" d="${d}" style="stroke-width:${w}"/><path class="fir br" pathLength="1" d="${d}" style="stroke-width:${w * 0.3}" transform="translate(-.6 -.9)"/>`;
const flor = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((g) => `<path class="petalo" transform="rotate(${g})" d="M0 0C${-r * 0.75} ${-r * 0.5} ${-r * 0.5} ${-r * 1.15} 0 ${-r}C${r * 0.5} ${-r * 1.15} ${r * 0.75} ${-r * 0.5} 0 0z"/>`).join('')}<circle class="boton" r="${r * 0.32}"/></g>`;
const LADO = hoja(50, 128, 200, 30, 'cel') + hoja(38, 146, 160, 26, 'col') + hoja(44, 112, 236, 24, 'col') + firu('M84 150C52 160 14 152 10 128 8 110 28 102 36 114 41 123 31 131 25 124', 'cel', 5) + firu('M62 118C48 104 44 84 58 76 70 70 78 82 70 89 65 93 60 88 63 84', 'col', 4) + firu('M72 158C54 172 32 174 24 164 19 156 28 149 34 155', 'cel', 3.6) + flor(52, 134, 10);

export function emblema(id: string, nombre: string, detalle: string) {
  const pal = nombre.split(' '), largo = nombre.length > 17; let corte = pal.length;
  if (largo) { let mejor = 99; for (let i = 1; i < pal.length; i++) { if (CHICAS.has(pal[i - 1].toLowerCase())) continue; const d = Math.abs(pal.slice(0, i).join(' ').length - pal.slice(i).join(' ').length); if (d < mejor) { mejor = d; corte = i; } } }
  const reng = largo ? [pal.slice(0, corte), pal.slice(corte)] : [pal], px = largo ? 40 : 54;
  const linea = (p: string[]) => p.map((w) => (CHICAS.has(w.toLowerCase()) && p.length > 1 ? `<tspan font-size=".62em">${w}</tspan>` : w)).join(' ');
  const capa = (c: string, dx: number, dy: number) => reng.map((p, i) => `<text class="nom ${c}" data-r="${i}" x="${MED + dx + (largo ? (i ? 16 : -16) : 0)}" y="${(largo ? 131 + i * 34 : 156) + dy}" font-size="${px}" text-anchor="middle">${linea(p)}</text>`).join('');
  const rayos = Array.from({ length: 24 }, (_, i) => `<path d="M180 92L${(180 + Math.cos((i / 24) * 6.283 - 0.05) * 150).toFixed(1)} ${(92 + Math.sin((i / 24) * 6.283 - 0.05) * 150).toFixed(1)}L${(180 + Math.cos((i / 24) * 6.283 + 0.05) * 150).toFixed(1)} ${(92 + Math.sin((i / 24) * 6.283 + 0.05) * 150).toFixed(1)}z"/>`).join('');
  return `<svg class="emb sil" viewBox="0 0 ${AN} 182" preserveAspectRatio="none" style="--k:${tinte(id)}"><defs><radialGradient id="emb-r"><stop offset=".25" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="emb-mr"><circle cx="180" cy="92" r="128" fill="url(#emb-r)"/></mask><linearGradient id="emb-g" x1="0" y1="0" x2="0" y2="1"><stop offset="${largo ? 0.62 : 0.82}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="emb-md" maskUnits="userSpaceOnUse" x="-20" y="-14" width="280" height="150"><rect x="-20" y="-14" width="280" height="150" fill="url(#emb-g)"/></mask><linearGradient id="emb-n" x1="0" y1="0" x2="0" y2="1"><stop offset=".42" stop-color="#fffdf5"/><stop offset="1" class="fin"/></linearGradient></defs>
<g class="rayos" mask="url(#emb-mr)">${rayos}</g><g class="cua"><g transform="translate(${largo ? 72 : 66} ${largo ? 9 : 10}) scale(${largo ? 0.9 : 0.95} ${largo ? 0.72 : 0.77})"><g mask="url(#emb-md)">${dibujo(id)}</g></g></g>
<g class="filete"><g transform="translate(0 -15)">${LADO}<g transform="translate(${AN} 0) scale(-1 1)">${LADO}</g></g></g>
<g class="letras"><g transform="translate(0 -24) rotate(-2.5 180 146)">${capa('n1', 1.4, 2.6)}${capa('n2', 2.6, 3.6)}${capa('n3', 0, 0)}${capa('n4', 0, 0)}</g></g>
<g class="cinta"><g transform="translate(0 -14)"><path class="cola"/><path class="cola2"/><path class="tela"/><path class="franja"/><text x="180" y="183.2" text-anchor="middle" font-size="16">${detalle}</text></g></g></svg>`;
}
/** Con el emblema ya puesto en la página: achica el nombre si no entra y corta la cinta a la medida de la frase. */
export function ajustar(svg: SVGSVGElement) {
  const n4 = [...svg.querySelectorAll<SVGTextElement>('.n4')], anchos = n4.map((t) => t.getComputedTextLength()), e = Math.min(1, ...anchos.map((w) => 292 / w)), px = Number(n4[0].getAttribute('font-size')) * e;
  for (const t of svg.querySelectorAll('.nom')) t.setAttribute('font-size', px.toFixed(1));
  const f = svg.querySelector<SVGTextElement>('.cinta text')!, w = Math.min(290, f.getComputedTextLength() + 26) / 2, i = MED - w, d = MED + w, pon = (c: string, p: string) => svg.querySelector(c)!.setAttribute('d', p);
  if (f.getComputedTextLength() > 268) f.setAttribute('font-size', String((16 * 268) / f.getComputedTextLength()));
  pon('.cola', `M${i + 8} 175L${i - 18} 173l7 10-7 10 26 2zM${d - 8} 175L${d + 18} 173l-7 10 7 10-26 2z`); pon('.cola2', `M${i} 188l8 7v-7zM${d} 188l-8 7v-7z`);
  pon('.tela', `M${i} 168Q${MED} 163 ${d} 168V189Q${MED} 184 ${i} 189z`); pon('.franja', `M${i} 168Q${MED} 163 ${d} 168V172Q${MED} 167 ${i} 172zM${i} 185Q${MED} 180 ${d} 185V189Q${MED} 184 ${i} 189z`);
}

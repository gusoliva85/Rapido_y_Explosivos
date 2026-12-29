// Dibujos propios: logo, filete porteño y plano del circuito.
import type { DefCircuito } from '../nucleo/tipos';
import type { Ruta } from '../nucleo/pista';
import { AGUA, LUGARES, pistaDe } from './lugares';

/** Voluta de filete: el mismo trazo tres veces (sombra, color, luz), como lo pinta un fileteador. */
export function filete(clase = '') {
  const v = 'M6 46C34 12 78 8 108 32C128 48 156 50 164 32C170 17 153 8 143 19C136 27 144 37 152 31', r = 'M108 32C120 14 146 -2 182 6C200 10 206 24 196 30C188 34 181 27 186 21';
  const hojas = 'M52 20C52 6 66 -2 82 2C74 6 70 12 70 20C64 18 58 18 52 20ZM78 24C86 10 100 8 110 14C101 16 97 22 96 29C90 25 84 24 78 24ZM30 30C24 18 30 6 42 4C38 11 40 17 44 22C39 24 34 27 30 30ZM118 46C122 58 136 62 148 56C140 54 136 50 134 45C128 47 123 47 118 46Z';
  return `<svg class="filete ${clase}" viewBox="0 -8 212 76" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${v}${r}" stroke="#0c1218" stroke-width="12"/><path d="${hojas}" fill="#0c1218" stroke="#0c1218" stroke-width="6"/><path d="${hojas}" fill="#7cc8ea"/><path d="${v}${r}" stroke="#ffc23a" stroke-width="6"/><path d="${v}${r}" stroke="#fffbe9" stroke-width="1.6" transform="translate(-.6 -1.3)"/><circle cx="198" cy="48" r="5" fill="#ffc23a" stroke="#0c1218" stroke-width="3"/><circle cx="183" cy="55" r="3.4" fill="#ffc23a" stroke="#0c1218" stroke-width="3"/></g></svg>`;
}
export const logo = () => `<div class="logo" role="img" aria-label="Rápido y Explosiones"><span class="l1">RÁPIDO</span><span class="ly">y</span>${filete()}<span class="l2">EXPLOSIONES</span></div>`;
export const ESTALLIDO = 'M20 1l4 10 9-6-3 11 9 2-9 5 5 9-10-3-3 10-5-9-9 6 2-11-9-3 9-5-5-9 10 3z';

/** Plano del circuito con sus trampas y lugares, dibujado con la misma geometría que se corre. Si es más alto que ancho, se acuesta. */
export function plano(c: DefCircuito) {
  const P = pistaDe(c), R = P.principal, lug = LUGARES[c.id] ?? []; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < R.n; i++) { x0 = Math.min(x0, R.x[i]); x1 = Math.max(x1, R.x[i]); z0 = Math.min(z0, R.z[i]); z1 = Math.max(z1, R.z[i]); }
  const acostar = z1 - z0 > x1 - x0, [a, b] = acostar ? [z1 - z0, x1 - x0] : [x1 - x0, z1 - z0], k = 1000 / a, W = 1000, H = b * k, g = (x: number, z: number): [number, number] => (acostar ? [(z - z0) * k, (x1 - x) * k] : [(x - x0) * k, (z - z0) * k]), t = (x: number, z: number) => g(x, z).map((v) => v.toFixed(1)).join(' ');
  const ruta = (r: Ruta) => { let d = ''; for (let i = 0; i < r.n; i += 5) d += `${i ? 'L' : 'M'}${t(r.x[i], r.z[i])}`; return r.cerrada ? d + 'Z' : d + `L${t(r.x[r.n - 1], r.z[r.n - 1])}`; };
  const pr = ruta(R), L = P.muestra(P.sLargada), [lx, ly] = g(L.x, L.z), [mx, my] = g(L.x + L.tx * 50, L.z + L.tz * 50), giro = (Math.atan2(my - ly, mx - lx) * 180) / Math.PI;
  const det = c.detonadores.filter((d) => !d.ruta).map((d) => { const [x, y] = g(...d.objetivo), s = d.nivel === 2 ? 23 : 10; return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><path class="d${d.nivel}" d="M0 ${-s}L${s} 0 0 ${s} ${-s} 0Z"/>${d.nivel === 2 ? `<path class="e2" transform="translate(-12 -12) scale(.6)" d="${ESTALLIDO}"/>` : ''}</g>`; }).join('');
  const PONER = { arriba: [0, -26, 'middle'], abajo: [0, 46, 'middle'], izq: [-22, 10, 'end'], der: [22, 10, 'start'] } as const;
  const marcas = lug.map((l) => { const [x, y] = g(l.x, l.z), [dx, dy, an] = PONER[l.etiqueta]; return `<g class="lugar" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="10"/><text x="${dx}" y="${dy + (l.aire ?? 0)}" text-anchor="${an}">${l.nombre}</text></g>`; }).join('');
  return `<svg class="plano" viewBox="-190 -45 ${W + 235} ${(H + 110).toFixed(0)}" role="img" aria-label="Plano de ${c.nombre}">${(AGUA[c.id] ?? []).map((q) => `<path class="ag" d="M${q.map(([x, z]) => t(x, z)).join('L')}Z"/>`).join('')}<path class="p0" d="${pr}"/>${P.rutas.slice(1).map((r) => `<path class="pa" d="${ruta(r)}"/>`).join('')}<path class="p1" d="${pr}"/><path class="p2" pathLength="100" d="${pr}"/>${det}${marcas}<g transform="translate(${lx.toFixed(1)} ${ly.toFixed(1)}) rotate(${giro.toFixed(0)})"><path class="lg" d="M-6-25h12v50H-6z"/><path class="lf" d="M16-14L40 0 16 14z"/></g></svg>`;
}
// Micrófono y parlante, dibujados una vez para la sala y el HUD. `x`: tachado
const T = 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"', TACHA = `<path d="M4 3l16 18" ${T}/>`;
export const MICRO = (x: boolean) => `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.500" y="2" width="7" height="12" rx="3.500" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4" ${T}/>${x ? TACHA : ''}</svg>`;
export const PARLANTE = (x: boolean) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3z" fill="currentColor"/>${x ? TACHA : `<path d="M16.500 8.500a5 5 0 0 1 0 7M19 5.500a9 9 0 0 1 0 13" ${T}/>`}</svg>`;

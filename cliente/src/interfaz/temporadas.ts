// Las 12 temporadas × 8 eventos. Un evento se puede correr solo si su zona ya tiene circuito en CIRCUITOS.
import type { Horario, IdZona, Modo } from '../nucleo/tipos';
import { CIRCUITOS } from '../datos/circuitos';

export const ZONAS: Record<IdZona, string> = {
  puerto_madero: 'Puerto Madero', aeroparque: 'Aeroparque', mercado_central: 'Mercado Central', parque_ciudad: 'Parque de la Ciudad',
  villa_31: 'Villa 31', caballito: 'Caballito', nueve_julio: '9 de Julio', costanera: 'De la 31 a los lagos', tigre: 'Tigre',
};
export const MODOS: Record<Modo, { nombre: string; corto: string; regla: string }> = {
  carrera: { nombre: 'Carrera', corto: 'Carrera', regla: 'Gana el primero en completar las vueltas.' },
  tramo: { nombre: 'Punto a punto', corto: 'Tramo', regla: 'De A a B, una sola pasada. No hay revancha.' },
  eliminacion: { nombre: 'Eliminación', corto: 'Elimina', regla: 'Cada 20 segundos vuela el último.' },
  libre: { nombre: 'Recorrido libre', corto: 'Libre', regla: 'Vos solo, sin tiempo, sin meta y con la barra siempre llena. Para mirar la pista tranquilo.' },
};
/** El recorrido libre es de prueba: aparece jugando en la compu o en la red de la casa. En la página publicada no se ve, salvo en el navegador que haya entrado una vez con `?libre` (con `?libre=no` se vuelve a esconder). */
export const libreHabilitado = (() => {
  const CLAVE = 'rye.libre', q = new URLSearchParams(location.search).get('libre'); try { if (q === 'no') localStorage.removeItem(CLAVE); else if (q !== null) localStorage.setItem(CLAVE, '1'); if (localStorage.getItem(CLAVE)) return true; } catch { if (q !== null && q !== 'no') return true; }
  return /^(localhost|127\.|\[::1\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);
})();
/** los que se pueden correr en línea */
export const MODOS_EN_LINEA = (Object.keys(MODOS) as Modo[]).filter((m) => m !== 'libre');
/** los de la carrera rápida */
export const MODOS_RAPIDA = libreHabilitado ? [...MODOS_EN_LINEA, 'libre' as Modo] : MODOS_EN_LINEA;
export const HORARIOS: Record<Horario, string> = { amanecer: 'Amanecer', dia: 'Mediodía', atardecer: 'Atardecer', noche: 'Noche' };

/** vueltas de siempre en cada circuito: la Costanera mide el doble que las otras, así que va a una sola */
export const vueltasDe = (circuito: string | null) => (circuito === 'costanera_lagos' ? 1 : 2);
export interface Evento { zona: IdZona; circuito: string | null; modo: Modo; vueltas: number; horario: Horario; dificultad: number }
export interface Temporada { nombre: string; bajada: string; eventos: Evento[] }

const NOMBRES: [string, string][] = [
  ['Programa piloto', 'Nadie te conoce. Todavía.'], ['En el aire', 'Ya hay quien prende la tele por vos.'], ['Rating en alza', 'El canal pide más fuego.'],
  ['Horario central', 'A la hora de la cena, explota todo.'], ['Vivo y directo', 'Sin red y sin segunda toma.'], ['Doble mano', 'Nadie frena, nadie cede.'],
  ['Corte de luz', 'La ciudad a oscuras, los motores no.'], ['Sudestada', 'Sube el río, bajan los rivales.'], ['Cadena nacional', 'Te mira el país entero.'],
  ['Hora pico', 'Toda la avenida en tu contra.'], ['Último momento', 'La placa roja lleva tu nombre.'], ['Gran final', 'Una ciudad, un ganador.'],
];
const Z: Record<string, IdZona> = { P: 'puerto_madero', A: 'aeroparque', M: 'mercado_central', C: 'parque_ciudad', V: 'villa_31', K: 'caballito', N: 'nueve_julio' };
const M: Record<string, Modo> = { c: 'carrera', t: 'tramo', e: 'eliminacion' };
const H: Record<string, Horario> = { a: 'amanecer', d: 'dia', p: 'atardecer', n: 'noche' };
/** zona + modo + horario de cada evento */
const GRILLA = [
  'Pcd Ptp Pen Ncd Ked Acp Vtd Nep', 'Pca Ktd Nep Atd Mcd Pep Ccn Nen', 'Vcd Ptn Kcp Mep Ata Ccd Nep Pcn', 'Ncn Acd Pea Vtp Med Ccp Ktn Nen',
  'Mca Pcp Vep Atn Kcd Cep Ntd Pen', 'Aed Vcn Pta Nca Mcp Ktd Ccn Aen', 'Pcn Nen Vtn Kcn Men Atn Ccn Pen', 'Pcd Kca Aep Mtd Vcp Ced Ntp Pep',
  'Nca Ptp Ved Acn Kep Mcn Cta Nen', 'Kcd Pep Ntd Vca Aen Mcp Cep Pcn', 'Vcn Aep Pcp Ktn Med Ccd Ntn Pen', 'Acd Mep Ktd Vcp Cen Ptn Aep Ncn',
];
const primero = (z: IdZona) => Object.values(CIRCUITOS).find((c) => c.zona === z)?.id ?? null;
export const TEMPORADAS: Temporada[] = GRILLA.map((g, t) => ({
  nombre: NOMBRES[t][0], bajada: NOMBRES[t][1],
  eventos: g.split(' ').map((c, i) => { const zona = Z[c[0]]; return { zona, circuito: primero(zona), modo: M[c[1]], vueltas: M[c[1]] === 'carrera' ? (t === 0 && i === 0 ? 1 : t >= 6 && i === 7 ? vueltasDe(primero(zona)) + 1 : vueltasDe(primero(zona))) : 1, horario: H[c[2]], dificultad: Math.min(1, 0.18 + t * 0.065 + i * 0.013) }; }),
}));

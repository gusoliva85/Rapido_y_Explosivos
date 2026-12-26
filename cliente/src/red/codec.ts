// Formato binario del estado de los autos. Lo usan el cliente Y el servidor (Node lo importa tal cual): si cambia, subir VERSION.
import type { EstadoAuto } from '../nucleo/tipos.ts';

export const VERSION = 2;
export const TIPO_ESTADOS = 1; // cliente -> servidor: [1][n][u32 t] + n × AUTO
export const TIPO_FOTO = 2; //    servidor -> cliente: [2][n][u32 t] + n × ([u16 edad] + AUTO)
export const CABECERA = 6;
export const BYTES_AUTO = 43;
export const MAX_AUTOS = 8;

/** Lo que viaja además del estado físico. */
export interface MuestraRed { slot: number; estado: EstadoAuto; /** metros recorridos sobre la principal desde la línea de largada (negativo en la grilla) */ progreso: number; /** 0..3 */ energia: number }

const lim = (v: number, a: number, b: number) => (v > a ? (v < b ? v : b) : a); // NaN -> a
const PI2 = Math.PI * 2;
const plegar = (a: number) => a - PI2 * Math.round(a / PI2);
const ent24 = (d: DataView, o: number, v: number) => { d.setUint16(o, v & 0xffff, true); d.setUint8(o + 2, (v >> 16) & 0xff); };
const u24 = (d: DataView, o: number) => d.getUint16(o, true) | (d.getUint8(o + 2) << 16);
const i24 = (d: DataView, o: number) => (u24(d, o) << 8) >> 8;

export function escribirAuto(d: DataView, o: number, m: MuestraRed, ruta: number) {
  const e = m.estado;
  d.setUint8(o, m.slot);
  d.setUint8(o + 1, (e.enPiso ? 1 : 0) | (e.destruido > 0 ? 2 : 0) | (e.invulnerable > 0 ? 4 : 0));
  ent24(d, o + 2, Math.round(lim(e.x, -80000, 80000) * 100)); ent24(d, o + 5, Math.round(lim(e.z, -80000, 80000) * 100));
  d.setInt16(o + 8, Math.round(lim(e.y, -320, 320) * 100), true);
  d.setInt16(o + 10, Math.round(lim(plegar(e.rumbo), -Math.PI, Math.PI) * 10000), true);
  d.setInt16(o + 12, Math.round(lim(plegar(e.cabeceo), -Math.PI, Math.PI) * 10000), true);
  d.setInt16(o + 14, Math.round(lim(plegar(e.rolido), -Math.PI, Math.PI) * 10000), true);
  d.setInt16(o + 16, Math.round(lim(e.vx, -320, 320) * 100), true); d.setInt16(o + 18, Math.round(lim(e.vy, -320, 320) * 100), true); d.setInt16(o + 20, Math.round(lim(e.vz, -320, 320) * 100), true);
  d.setInt8(o + 22, Math.round(lim(e.velRumbo, -10, 10) * 12)); d.setInt8(o + 23, Math.round(lim(e.direccion, -1, 1) * 127));
  d.setUint8(o + 24, Math.round(lim(e.derrapando, 0, 1) * 255)); d.setUint8(o + 25, Math.round(lim(e.rebufo, 0, 1) * 255));
  d.setUint8(o + 26, Math.round(lim(e.freno, 0, 1) * 255)); d.setInt8(o + 27, Math.round(lim(e.aceleracion, -1, 1) * 127));
  d.setUint8(o + 28, ruta);
  ent24(d, o + 29, Math.round(lim(e.s, 0, 160000) * 100)); ent24(d, o + 32, Math.round(lim(e.sPrincipal, 0, 160000) * 100));
  d.setInt16(o + 35, Math.round(lim(e.lateral, -320, 320) * 100), true);
  d.setInt32(o + 37, Math.round(lim(m.progreso, -1e6, 1e6) * 10), true);
  d.setUint8(o + 41, Math.round(lim(m.energia, 0, 3) * 80)); d.setUint8(o + 42, Math.ceil(lim(e.destruido, 0, 10) * 25));
}
export const progresoDe = (d: DataView, o: number) => d.getInt32(o + 37, true) / 10;
export const energiaDe = (d: DataView, o: number) => d.getUint8(o + 41) / 80;
export const sPrincipalDe = (d: DataView, o: number) => u24(d, o + 32) / 100;
export const rutaDe = (d: DataView, o: number) => d.getUint8(o + 28);
export const destruidoDe = (d: DataView, o: number) => d.getUint8(o + 42) / 25;
export const xzDe = (d: DataView, o: number): [number, number] => [i24(d, o + 2) / 100, i24(d, o + 5) / 100];

/** Lee sobre un objeto ya creado (sin asignar memoria). */
export function leerAuto(d: DataView, o: number, m: MuestraRed, rutas: readonly string[]) {
  const e = m.estado, b = d.getUint8(o + 1);
  m.slot = d.getUint8(o); e.enPiso = (b & 1) !== 0;
  e.x = i24(d, o + 2) / 100; e.z = i24(d, o + 5) / 100; e.y = d.getInt16(o + 8, true) / 100;
  e.rumbo = d.getInt16(o + 10, true) / 10000; e.cabeceo = d.getInt16(o + 12, true) / 10000; e.rolido = d.getInt16(o + 14, true) / 10000;
  e.vx = d.getInt16(o + 16, true) / 100; e.vy = d.getInt16(o + 18, true) / 100; e.vz = d.getInt16(o + 20, true) / 100;
  e.velRumbo = d.getInt8(o + 22) / 12; e.direccion = d.getInt8(o + 23) / 127; e.derrapando = d.getUint8(o + 24) / 255; e.rebufo = d.getUint8(o + 25) / 255;
  e.freno = d.getUint8(o + 26) / 255; e.aceleracion = d.getInt8(o + 27) / 127;
  e.ruta = rutas[rutaDe(d, o)] ?? 'principal'; e.s = u24(d, o + 29) / 100; e.sPrincipal = u24(d, o + 32) / 100; e.lateral = d.getInt16(o + 35, true) / 100;
  m.progreso = progresoDe(d, o); m.energia = energiaDe(d, o); e.destruido = destruidoDe(d, o); e.invulnerable = b & 4 ? 0.1 : 0;
}
export const estadoVacio = (): EstadoAuto => ({ x: 0, y: 0, z: 0, rumbo: 0, cabeceo: 0, rolido: 0, vx: 0, vy: 0, vz: 0, velRumbo: 0, direccion: 0, enPiso: true, derrapando: 0, rebufo: 0, freno: 0, aceleracion: 0, ruta: 'principal', s: 0, sPrincipal: 0, lateral: 0, destruido: 0, invulnerable: 0 });

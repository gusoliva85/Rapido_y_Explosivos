// Opciones y progreso en localStorage, con versión de esquema. Si el navegador no deja guardar, funciona en memoria.
import type { Modo, Horario, NivelCalidad, ResultadoCarrera } from '../nucleo/tipos';

export interface Opciones {
  calidad: 'auto' | NivelCalidad;
  volGeneral: number; volMusica: number; volEfectos: number; volVoces: number; // 0..1
  /** en línea: escuchar a los demás y poder hablarles */ voz: boolean;
  /** tema de las carreras (audio/musica.ts) o 'ninguna' */
  musica: 'adrenalina' | 'suspenso' | 'pulso' | 'epica' | 'ninguna';
  sensibilidad: number; // 0..1 (0,5 = normal)
  vibracion: boolean;
  /** lado de la pantalla donde va la dirección táctil */
  ladoDireccion: 'izquierda' | 'derecha';
  direccionTactil: 'deslizador' | 'volante';
  aceleradorAuto: boolean;
  /** física de los autos: 'nuevo' (docs/FISICAS_Y_MANEJO.md) o 'clasico' (respaldo/manejo-v1). En línea se corre siempre con la nueva */
  manejo: 'nuevo' | 'clasico';
}
export interface Rapida { circuito: string; modo: Modo; vueltas: number; horario: Horario; dificultad: number; rivales: number }
export interface Progreso {
  creditos: number;
  auto: string; color: number; /** id del piloto elegido (pilotos/aspectos.ts) */ piloto: string; /** retoques de aspecto por piloto: «nico:m1220000,cande:…» */ aspectos: string; apodo: string;
  /** mejor puesto por evento; clave "temporada-evento" (desde 1) */
  eventos: Record<string, number>;
  /** mejor vuelta en segundos por circuito */
  records: Record<string, number>;
  rapida: Rapida;
  /** ya vio la ayuda de controles de la primera carrera */
  vioAyuda: boolean;
}
interface Guardado { version: number; opciones: Opciones; progreso: Progreso }

const CLAVE = 'rapido-y-explosiones', VERSION = 2;
const base = (): Guardado => ({
  version: VERSION,
  opciones: { calidad: 'auto', volGeneral: 0.9, volMusica: 0.6, volEfectos: 1, volVoces: 1, voz: true, musica: 'adrenalina', sensibilidad: 0.5, vibracion: true, ladoDireccion: 'izquierda', direccionTactil: 'deslizador', aceleradorAuto: true, manejo: 'nuevo' },
  progreso: { creditos: 0, auto: '', color: -1, piloto: 'base', aspectos: '', apodo: 'Vos', eventos: {}, records: {}, vioAyuda: false, rapida: { circuito: 'puerto_madero_diques', modo: 'carrera', vueltas: 2, horario: 'atardecer', dificultad: 0.5, rivales: 7 } },
});
/** Pasos de una versión a la siguiente: MIGRAR[n] lleva de n a n+1. */
const MIGRAR: Record<number, (d: any) => any> = {
  // la Gran Vuelta mide 8,95 km: los récords y la cantidad de vueltas del circuito viejo no sirven
  1: (d) => { if (d.progreso?.rapida) d.progreso.rapida.vueltas = 2; if (d.progreso?.records) delete d.progreso.records.puerto_madero_diques; return d; },
};

/** Completa con los valores de fábrica y descarta lo que no tenga el tipo esperado. */
function mezclar<T extends object>(fabrica: T, leido: any): T {
  if (!leido || typeof leido !== 'object') return fabrica;
  const s: any = { ...fabrica };
  for (const k of Object.keys(fabrica)) {
    const f = (fabrica as any)[k], v = leido[k];
    if (v === undefined || v === null || typeof v !== typeof f || (typeof v === 'number' && !Number.isFinite(v))) continue;
    s[k] = typeof f === 'object' ? (Object.keys(f).length ? mezclar(f, v) : Object.fromEntries(Object.entries(v).filter(([, n]) => Number.isFinite(n)))) : v;
  }
  return s;
}
function cargar(): Guardado {
  const f = base();
  try {
    const t = localStorage.getItem(CLAVE); if (!t) return f;
    let d = JSON.parse(t);
    if (d.version > VERSION) return f; // guardado de una versión futura: no lo interpretamos
    while (d.version < VERSION) { const paso = MIGRAR[d.version]; if (!paso) return f; d = paso(d); d.version++; }
    return { version: VERSION, opciones: mezclar(f.opciones, d.opciones), progreso: mezclar(f.progreso, d.progreso) };
  } catch { return f; }
}

const datos = cargar();
const oyentes = new Set<(o: Opciones) => void>();
function escribir() { try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch { /* sin espacio o modo privado */ } }

export const guardado = {
  get opciones(): Readonly<Opciones> { return datos.opciones; },
  get progreso(): Readonly<Progreso> { return datos.progreso; },
  cambiarOpciones(p: Partial<Opciones>) { Object.assign(datos.opciones, p); escribir(); for (const f of oyentes) f(datos.opciones); },
  cambiarProgreso(p: Partial<Progreso>) { Object.assign(datos.progreso, p); escribir(); },
  /** avisa en cada cambio de opciones; devuelve cómo darse de baja */
  alCambiar(f: (o: Opciones) => void) { oyentes.add(f); return () => { oyentes.delete(f); }; },
  /** Suma créditos, récord y puesto. Llamar UNA vez por carrera (Menus.resultados ya lo hace). */
  anotarResultado(r: ResultadoCarrera) {
    const p = datos.progreso; p.creditos += Math.max(0, Math.round(r.creditos));
    if (r.mejorVuelta > 0 && !(p.records[r.config.circuito] <= r.mejorVuelta)) p.records[r.config.circuito] = r.mejorVuelta;
    const t = r.config.temporada; if (t) { const k = `${t.temporada}-${t.evento}`; if (!(p.eventos[k] <= r.puesto)) p.eventos[k] = r.puesto; }
    escribir();
  },
  borrarProgreso() { datos.progreso = base().progreso; escribir(); },
};

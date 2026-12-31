// Menús del juego: un programa de tele de carreras extremas transmitido desde Buenos Aires.
import type { ConfigCarrera, DefAuto, Horario, Modo, NivelCalidad, Rango, ResultadoCarrera } from '../nucleo/tipos';
import type { ConfigSala, EstadoSala, Tablero } from '../red/red';
import { AUTOS, RANGOS, kmhVisible } from '../autos/catalogo';
import { fichaDe, type Ficha } from '../autos/dinamica';
import { CIRCUITOS } from '../datos/circuitos';
import { ESTALLIDO, filete, logo, MICRO, PARLANTE, plano } from './adornos';
import { guardado } from './guardado';
import { ficha } from './lugares';
import { reloj } from './hud';
import { alternarPantallaCompleta, esTactil, montarAvisoGiro, pantallaCompleta } from './pantalla';
import { pwa } from './pwa';
import { BUZOS, codificar, COLORES, decodificar, OJOS, PELOS, PIELES, pilotoGuardado, PILOTOS, retocar, TINTES, type Aspecto } from '../pilotos/aspectos';
import { HORARIOS, MODOS, MODOS_EN_LINEA, MODOS_RAPIDA, TEMPORADAS, vueltasDe, ZONAS } from './temporadas';
import './base.css';
import './menus.css';

export type Pantalla = 'titulo' | 'principal' | 'rapida' | 'garage' | 'piloto' | 'temporada' | 'online' | 'opciones' | 'creditos';
export type VistaPiloto = 'cuerpo' | 'cara' | 'butaca';
export type SonidoMenu = 'menu_mover' | 'menu_elegir' | 'menu_volver';
/** por la dirección de la red (http) el navegador no da el portapapeles moderno: se copia a la antigua */
async function copiar(texto: string) {
  try { if (navigator.clipboard) { await navigator.clipboard.writeText(texto); return true; } } catch { /* sin permiso */ }
  const antes = document.activeElement as HTMLElement | null, c = document.createElement('textarea'); c.value = texto; c.style.cssText = 'position:fixed;opacity:0;user-select:text;-webkit-user-select:text'; document.body.append(c); c.select(); let si = false; try { si = document.execCommand('copy'); } catch { /* nada */ } c.remove(); antes?.focus({ preventScroll: true }); return si;
}
/** Órdenes hacia la red. Las respuestas entran por Menus.sala(), Menus.salas() y Menus.avisoOnline(). */
export interface GanchosOnline {
  /** `codigo` vacío = lo inventa el servidor */
  crear(publica: boolean, apodo: string, codigo: string): void;
  unirse(codigo: string, apodo: string): void;
  listo(si: boolean): void;
  /** solo el anfitrión */
  iniciar(): void;
  /** solo el anfitrión */
  configurar(c: Partial<ConfigSala>, publica?: boolean): void;
  salir(): void;
  elegirAuto?(auto: string, color: number): void;
  /** cambió el piloto o su aspecto */
  elegirPiloto?(): void;
  /** dirección completa para mandarle a alguien */
  invitacion(codigo: string): string;
  voz?: GanchosVoz;
}
/** Chat de voz de la sala. Los cambios se avisan con Menus.vozCambio() y Menus.vozHabla() */
export interface GanchosVoz { readonly activa: boolean; readonly micro: 'cerrado' | 'pidiendo' | 'abierto'; readonly error: string; readonly hablando: ReadonlySet<string>; readonly callados: ReadonlySet<string>; alternar(): void; callar(id: string): void }
export interface GanchosMenus {
  correr(cfg: ConfigCarrera): void;
  sonar(nombre: SonidoMenu): void;
  /** al entrar al garage y en cada cambio: mostrar este auto en 3D detrás de #vitrina */
  alElegirAuto?(id: string, color: number): void;
  /** al entrar a la pantalla de piloto y en cada cambio; `vista` acerca la cámara a la cara o al cuerpo, `nuevo` = recién elegido */
  alElegirPiloto?(codigo: string, apodo: string, vista: VistaPiloto, nuevo: boolean): void;
  /** null = menús cerrados */
  alCambiarPantalla?(p: Pantalla | 'pausa' | 'resultados' | 'carga' | null): void;
  /** si falta, la pantalla Online dice "Próximamente" */
  online?: GanchosOnline;
}

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
const DIFICULTADES: [number, string][] = [[0.2, 'Domingo a la tarde'], [0.5, 'Hora pico'], [0.75, 'Tachero apurado'], [1, 'Sin registro']];
const CONSEJOS = [
  'Derrapá con el freno de mano, chupá rueda y saltá: así se llena la energía.', 'Una carga detona una trampa. Con las tres, se cae media ciudad.', 'La SÚPER cambia el recorrido para todos, también para vos.',
  'Pegate a la cola del de adelante: el rebufo carga y empuja.', 'En los dos puentes de la Reserva no hay para dónde correrse: ahí una trampa vale doble.', 'Si aparece el cartel de peligro, fijate en el dibujo: la mano verde está libre.',
  'Esquivar una explosión por poco también suma energía.', 'En Eliminación no hace falta ganar: alcanza con no ir último.', 'Las camionetas aguantan más la onda expansiva. Los livianitos, no.',
];
const CREDITOS: [string, [string, string][]][] = [
  ['Autos', [['Realistic Car Pack', 'Quaternius · CC0']]], ['Ciudad', [['City Builder Bits', 'Kay Lousberg · CC0'], ['Mapa de Buenos Aires', '© colaboradores de OpenStreetMap · ODbL'], ['Texturas y cielos', 'Poly Haven · CC0']]],
  ['Pilotos', [['Universal Base Characters', 'Quaternius · CC0'], ['Universal Animation Library', 'Quaternius · CC0']]], ['Letras', [['Sofia Sans', 'The Sofia Sans Project Authors · SIL OFL 1.1']]],
  ['Música', [['Hyper Ultra-Racing', 'cynicmusic · CC0'], ['Perpetual Tension', 'Zander Noriega · CC BY 3.0 · nivel ajustado'], ['Drum and bass', 'bertsz · CC0'], ['Epic Boss Battle', 'Juhani Junkala · CC0']]], ['Sonidos', [['Explosiones', 'rubberduck, derplayer, BigSoundBank y Kenney · CC0'], ['Choques', 'PauliusI, craigsmith, squareal, LPA134, mickyman5000, vestibule-door, kmyers1316, FairhavenCollection y kyles · CC0']]],
  ['Motor', [['three.js', 'autores de three.js · MIT'], ['postprocessing', 'Raoul van Rüschen · Zlib']]],
];
interface Opcion<T> { et: string; v: T[]; n: (v: T) => string; val: () => T; pon: (v: T) => void; no?: () => string | false }
/** cómo se maneja cada clase de auto, en el garage */
const CARACTER: Record<Ficha['clase'], string> = { liviano: 'Liviano: gana por trazada', cola: 'De cola: hecho para derrapar', pesado: 'Pesado: empuja y aguanta' };

export class Menus {
  private r: HTMLElement; private caja: HTMLElement; private g: GanchosMenus; private actual: Pantalla | 'pausa' | 'resultados' | 'carga' | null = null;
  private pila: Pantalla[] = []; private foco = new Map<string, number>(); private acciones: Record<string, (n: HTMLElement) => void> = {};
  private ops: Opcion<any>[] = []; private temporadaVista = 0; private estadoSala: EstadoSala | null = null; private tablero: Tablero | null = null; private miId = ''; private error = '';
  private alSeguir?: () => void; private alSalir?: () => void; private alReiniciar?: () => void; private enPausa = false; private bajas: (() => void)[] = [];
  private raf = 0; private antes = new Uint8Array(20); private repite = 0; private consejo = Math.floor(Math.random() * CONSEJOS.length);

  constructor(raiz: HTMLElement, ganchos: GanchosMenus) {
    this.g = ganchos; const r = this.r = document.createElement('div'); r.className = 'menus'; r.hidden = true;
    r.innerHTML = `<div class="m-afiche" aria-hidden="true"><i class="fondo"></i><i class="auto"></i></div><main class="m-caja"></main><div class="m-corte" aria-hidden="true"></div>`; raiz.append(r); this.caja = r.querySelector('main')!; montarAvisoGiro(raiz);
    r.addEventListener('click', (e) => this.clic(e)); r.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const n = (e.target as HTMLElement).closest<HTMLElement>('[data-foco]'); if (n && n !== document.activeElement && document.activeElement?.tagName !== 'INPUT') n.focus({ preventScroll: true }); });
    let ultimo: Element | null = null; r.addEventListener('focusin', (e) => { const n = (e.target as HTMLElement).closest('[data-foco]'); if (n && n !== ultimo) { if (ultimo?.isConnected) this.g.sonar('menu_mover'); ultimo = n; this.alEnfocar(n as HTMLElement); } });
    const tecla = (e: KeyboardEvent) => this.tecla(e); addEventListener('keydown', tecla, true); this.bajas.push(() => removeEventListener('keydown', tecla, true)); this.bajas.push(pwa.alCambiar(() => { if (this.actual === 'principal' || this.actual === 'opciones') this.pintar(); }));
  }

  // ---------- público
  abrir(p: Pantalla) { this.pila = p === 'titulo' || p === 'principal' ? [] : ['principal']; this.enPausa = false; this.ir(p); }
  cerrar() { if (this.actual === null) return; this.guardarFoco(); this.actual = null; this.r.hidden = true; cancelAnimationFrame(this.raf); (document.activeElement as HTMLElement)?.blur?.(); this.g.alCambiarPantalla?.(null); }
  /** true = hay una escena 3D detrás y no hace falta el afiche */
  escena3d(b: boolean) { this.r.classList.toggle('con-escena', b); }
  pausa(b: boolean, alSeguir?: () => void, alSalir?: () => void, alReiniciar?: () => void) { this.enPausa = b; if (!b) return this.cerrar(); this.alSeguir = alSeguir; this.alSalir = alSalir; this.alReiniciar = alReiniciar; this.pila = []; this.foco.delete('pausa'); this.ir('pausa'); }
  resultados(r: ResultadoCarrera) { guardado.anotarResultado(r); this.pila = []; this.enPausa = false; this.ultimo = r; this.foco.delete('resultados'); this.ir('resultados'); }
  private ultimo: ResultadoCarrera | null = null; private cargando: ConfigCarrera | null = null;
  carga(cfg: ConfigCarrera) { this.cargando = cfg; this.consejo = (this.consejo + 1) % CONSEJOS.length; this.pila = []; this.ir('carga'); }
  /** avance 0..1 de la pantalla de carga */
  progreso(v: number, texto?: string) { const b = this.caja.querySelector<HTMLElement>('.m-barra u'); if (!b) return; b.style.transform = `scaleX(${Math.min(1, Math.max(0, v))})`; if (texto) this.caja.querySelector('.m-que')!.textContent = texto; }
  sala(s: EstadoSala | null, miId = this.miId) { if (!s !== !this.estadoSala) { this.foco.delete('online'); if (this.actual === 'online') (document.activeElement as HTMLElement | null)?.blur?.(); } this.estadoSala = s; this.miId = miId; this.error = ''; if (this.actual === 'online') this.pintar(); }
  /** salas prendidas en este momento: se refresca sin tocar lo que la persona está escribiendo */
  salas(t: Tablero | null) {
    this.tablero = t; const l = this.caja.querySelector<HTMLElement>('.m-espera .m-desliza'); if (this.actual !== 'online' || this.estadoSala || !l) return;
    const html = this.listaSalas(); if (l.dataset.h === html) return; const a = document.activeElement as HTMLElement | null, k = a && l.contains(a) ? [...l.children].indexOf(a) : -1; l.innerHTML = html; l.dataset.h = html; this.caja.querySelector('.m-cuantas')!.textContent = this.cuantas(); if (k >= 0) (l.children[Math.min(k, l.children.length - 1)] as HTMLElement)?.focus?.({ preventScroll: true });
  }
  private cuantas() { const t = this.tablero; return t ? (t.activas >= t.max ? `Completo: ${t.max} de ${t.max}` : `${t.activas} de ${t.max}`) : ''; }
  private listaSalas() {
    const t = this.tablero; if (!this.g.online) return '<p>Acá van a aparecer las carreras por largar.</p>'; if (!t) return '<p>Buscando partidas…</p>'; if (!t.salas.length) return '<p>No hay ninguna partida esperando gente. Creá una pública y va a aparecer acá para todos.</p>';
    return t.salas.map((x) => { const corre = x.estado !== 'espera', llena = x.jugadores >= x.max, no = corre || llena; return `<button class="${no ? 'no' : ''}" data-foco ${no ? 'aria-disabled="true"' : x.publica ? `data-ac="entrar" data-c="${esc(x.codigo!)}"` : 'data-ac="pedir"'}><b>${esc(x.anfitrion)}</b><span>${MODOS[x.config.modo].nombre} · ${esc(CIRCUITOS[x.config.circuito]?.nombre.split(' · ')[0] ?? '')}<small>${corre ? 'Corriendo' : llena ? 'Completa' : x.publica ? 'Entrar' : 'Privada: con código'}</small></span><i>${x.jugadores}/${x.max}</i></button>`; }).join('');
  }
  /** se abrió o cerró mi micrófono, o callé a alguien */
  vozCambio() { if (this.actual === 'online' && this.estadoSala) this.pintar(); }
  /** alguien empezó o dejó de hablar: sólo se prende su renglón */
  vozHabla() { const v = this.g.online?.voz; if (this.actual === 'online' && v) for (const n of this.caja.querySelectorAll<HTMLElement>('.m-lobby li[data-j]')) n.classList.toggle('habla', v.hablando.has(n.dataset.j!)); }
  private botonVoz(j: EstadoSala['jugadores'][number]) {
    const v = this.g.online?.voz; if (!v?.activa) return '<u></u>'; const yo = j.id === this.miId, n = j.voz ?? 0;
    if (yo) return `<button class="m-voz" data-foco data-ac="micro" aria-label="${v.micro === 'abierto' ? 'Cerrar' : 'Abrir'} mi micrófono">${MICRO(v.micro !== 'abierto')}</button>`;
    if (n < 2) return `<u class="m-voz no" title="${n ? 'Escucha, con el micrófono cerrado' : 'No usa la voz'}">${MICRO(true)}</u>`; const c = v.callados.has(j.id); return `<button class="m-voz" data-foco data-ac="callar" data-id="${esc(j.id)}" aria-label="${c ? 'Volver a escuchar' : 'Silenciar'} a ${esc(j.nombre)}">${PARLANTE(c)}</button>`;
  }
  /** franja de error al pie de la pantalla abierta */
  falla(texto: string) { this.caja.insertAdjacentHTML('beforeend', `<p class="m-error" role="alert">${esc(texto)}</p>`); }
  /** vuelve a la sala después de una carrera, o a la pantalla Online con un código ya escrito */
  abrirOnline(codigo = '') { this.pila = ['principal']; this.enPausa = false; this.codigoDado = codigo; this.ir('online'); }
  private codigoDado = ''; private claveDada = '';
  avisoOnline(texto: string) { this.error = texto; if (this.actual === 'online') this.pintar(); }
  get abierto() { return this.actual; }
  liberar() { this.cerrar(); for (const f of this.bajas) f(); this.r.remove(); }

  // ---------- armado
  private auto(): DefAuto { return AUTOS.find((a) => a.id === guardado.progreso.auto) ?? AUTOS[0]; }
  private color(a = this.auto()) { const c = guardado.progreso.color; return a.colores.includes(c) ? c : a.colores[0]; }
  private config(x: Partial<ConfigCarrera> = {}): ConfigCarrera { const a = this.auto(), r = this.rapidaElegida(); return { ...r, rivales: r.modo === 'libre' ? 0 : r.rivales, circuito: CIRCUITOS[r.circuito] ? r.circuito : Object.keys(CIRCUITOS)[0], vueltas: r.modo === 'carrera' ? r.vueltas : 1, auto: a.id, color: this.color(a), piloto: this.piloto().codigo, nombrePiloto: this.piloto().piloto.nombre, ...x }; }
  /** si el recorrido libre no está habilitado acá, un modo guardado de antes vuelve a carrera */
  private rapidaElegida() { const r = guardado.progreso.rapida; return MODOS_RAPIDA.includes(r.modo) ? r : { ...r, modo: 'carrera' as Modo }; }
  private piloto() { return pilotoGuardado(guardado.progreso.piloto, guardado.progreso.aspectos); }
  private vista: VistaPiloto = 'cuerpo';
  private verPiloto(nuevo = false) { const p = this.piloto(); this.g.online?.elegirPiloto?.(); this.g.alElegirPiloto?.(p.codigo, p.piloto.nombre.split(' ').at(-1)!, this.vista, nuevo); }
  private correr(c: ConfigCarrera) { this.g.sonar('menu_elegir'); if (esTactil()) pantallaCompleta(); this.g.correr(c); }

  private ir(p: NonNullable<Menus['actual']>) {
    this.guardarFoco(); const nueva = this.actual !== p; this.actual = p; const arr = document.getElementById('arranque'); if (arr && !arr.className) { arr.className = 'listo'; setTimeout(() => arr.remove(), 500); }
    const cerrado = this.r.hidden; this.r.hidden = false; this.r.dataset.p = p; this.pintar(); if (nueva) this.g.alCambiarPantalla?.(p); if (p === 'garage') this.g.alElegirAuto?.(this.auto().id, this.color()); if (p === 'piloto') { this.vista = 'cuerpo'; this.g.alElegirAuto?.(this.auto().id, this.color()); this.verPiloto(true); }
    if (nueva && !cerrado && p !== 'pausa' && !matchMedia('(prefers-reduced-motion:reduce)').matches) this.r.querySelector('.m-corte')!.animate([{ transform: 'translateX(-130%) skewX(-14deg)' }, { transform: 'translateX(130%) skewX(-14deg)' }], { duration: 420, easing: 'cubic-bezier(.4,0,.2,1)' });
    if (cerrado) { this.antes.fill(1); cancelAnimationFrame(this.raf); const g = () => { this.mando(); this.raf = requestAnimationFrame(g); }; this.raf = requestAnimationFrame(g); }
  }
  private guardarFoco() { if (this.actual) { const i = this.focos().indexOf(document.activeElement as HTMLElement); if (i >= 0) this.foco.set(this.actual, i); } }
  private focos() { return [...this.caja.querySelectorAll<HTMLElement>('[data-foco]:not([disabled])')]; }
  private pintar() {
    const p = this.actual; if (!p) return; if (this.caja.dataset.p === p) this.guardarFoco(); this.ops = []; this.acciones = {}; const des = this.caja.querySelector('.m-desliza')?.scrollTop ?? 0, misma = this.caja.dataset.p === p; this.caja.dataset.p = p; this.caja.innerHTML = p === 'pausa' ? this.pausa_() : p === 'resultados' ? this.resultados_() : p === 'carga' ? this.carga_() : p === 'piloto' ? this.pilotoPantalla() : this[p]();
    const l = this.focos(), i = this.foco.get(p) ?? l.findIndex((n) => n.hasAttribute('data-primero')); (l[Math.min(l.length - 1, Math.max(0, i))])?.focus({ preventScroll: true }); if (misma) { const d = this.caja.querySelector('.m-desliza'); if (d) d.scrollTop = des; } else document.activeElement?.scrollIntoView?.({ block: 'nearest' });
    this.caja.classList.toggle('quieta', misma);
  }
  private volver(): void {
    if (this.actual === 'pausa') return this.accion('seguir'); if (this.actual === 'carga' || this.actual === 'titulo') return; this.g.sonar('menu_volver');
    if (this.actual === 'online' && this.estadoSala && this.g.online) { this.g.online.salir(); return this.sala(null); }
    if (this.actual === 'resultados') return this.ultimo?.config.online && this.estadoSala ? this.abrirOnline() : this.ir('principal'); if (this.enPausa) return this.ir('pausa'); const p = this.pila.pop(); this.ir(p ?? (this.actual === 'principal' ? 'titulo' : 'principal'));
  }
  private accion(a: string, n: HTMLElement = this.caja): void {
    if (a === 'volver') return this.volver();
    if (a.startsWith('ir:')) { this.g.sonar('menu_elegir'); if (this.actual && this.actual !== 'titulo' && this.actual !== 'pausa' && this.actual !== 'resultados' && this.actual !== 'carga') this.pila.push(this.actual); return this.ir(a.slice(3) as Pantalla); }
    if (a === 'seguir') { this.g.sonar('menu_volver'); this.cerrar(); this.enPausa = false; return this.alSeguir?.(); }
    if (a === 'salir') { this.g.sonar('menu_elegir'); this.enPausa = false; return this.alSalir?.(); }
    if (a === 'reiniciar') { this.g.sonar('menu_elegir'); this.cerrar(); this.enPausa = false; return this.alReiniciar?.(); }
    this.g.sonar('menu_elegir'); this.acciones[a]?.(n);
  }
  private cab(t: string, extra = '') { return `<header class="m-cab"><button class="m-volver" data-ac="volver" aria-label="Volver"><svg viewBox="0 0 24 24"><path d="M15 3L6 12l9 9 3-3-6-6 6-6z"/></svg></button><h1>${t}</h1>${extra}</header>`; }
  private fila(o: Opcion<any>) { const i = this.ops.push(o) - 1, no = o.no?.(); return `<div class="m-op ${no ? 'no' : ''}" data-foco data-op="${i}" role="spinbutton" tabindex="0" aria-label="${o.et}" aria-valuetext="${esc(no || o.n(o.val()))}"><span>${o.et}</span><button tabindex="-1" data-paso="-1" aria-label="Anterior">‹</button><b>${esc(no || o.n(o.val()))}</b><button tabindex="-1" data-paso="1" aria-label="Siguiente">›</button></div>`; }
  private cambiar(n: HTMLElement, d: number) {
    const o = this.ops[Number(n.dataset.op)]; if (!o || o.no?.()) return; const i = o.v.indexOf(o.val()), k = n.dataset.barra !== undefined ? Math.min(o.v.length - 1, Math.max(0, i + d)) : (i + d + o.v.length) % o.v.length; if (k === i) return;
    o.pon(o.v[k]); this.g.sonar('menu_mover'); this.pintar();
  }

  // ---------- pantallas
  private titulo() {
    this.acciones.empezar = () => { if (esTactil()) pantallaCompleta(); this.ir('principal'); };
    return `<div class="m-vivo"><b>EN VIVO</b> desde Buenos Aires</div>${logo()}<button class="m-empezar" data-foco data-ac="empezar">${esTactil() ? 'Tocá para empezar' : 'Apretá Enter para empezar'}</button>`;
  }
  private principal() {
    const on = !!this.g.online, l: [string, string, string][] = [['temporada', 'Temporada', '12 temporadas, 96 eventos'], ['rapida', 'Carrera rápida', 'Elegí, largá y rompé'], ['online', 'Online', on ? 'Creá una partida o buscá una' : 'Próximamente'], ['garage', 'Garage', this.auto().nombre], ['piloto', 'Piloto', this.piloto().piloto.nombre], ['opciones', 'Opciones', 'Gráficos, sonido y controles'], ['creditos', 'Créditos', 'Quiénes están detrás']];
    this.acciones.instalar = () => { pwa.instalar(); }; this.acciones.recargar = () => location.reload();
    return `<div class="m-chico">${logo()}</div><nav class="m-lista">${l.map(([p, t, d]) => `<button data-foco data-ac="ir:${p}"><b>${t}</b><i>${esc(d)}</i></button>`).join('')}</nav>${pwa.hayVersionNueva ? '<button class="m-pie" data-foco data-ac="recargar"><b>Hay una versión nueva</b> Actualizar</button>' : pwa.instalable ? '<button class="m-pie" data-foco data-ac="instalar"><b>Instalá el juego</b> en este equipo</button>' : ''}`;
  }
  private rapida() {
    const r = this.rapidaElegida(), libre = r.modo === 'libre', pon = (k: string) => (v: any) => guardado.cambiarProgreso({ rapida: { ...guardado.progreso.rapida, [k]: v, ...(k === 'circuito' ? { vueltas: vueltasDe(v) } : {}) } }), c = CIRCUITOS[r.circuito] ?? Object.values(CIRCUITOS)[0], ids = Object.keys(CIRCUITOS), rec = guardado.progreso.records[c.id], [zona, nombre] = c.nombre.split(' · '), fi = ficha(c);
    this.acciones.largar = () => this.correr(this.config());
    const o = (et: string, k: string, v: any[], n: (v: any) => string, no?: () => string | false) => this.fila({ et, v, n, val: () => (this.rapidaElegida() as any)[k], pon: pon(k), no });
    return `<div class="m-panel">${this.cab('Carrera rápida')}<div class="m-ops m-desliza">
      ${o('Circuito', 'circuito', ids, (v) => (CIRCUITOS[v] ?? c).nombre.split(' · ')[1] ?? c.nombre, () => ids.length < 2 && (nombre ?? zona))}${o('Modo', 'modo', MODOS_RAPIDA, (v: Modo) => MODOS[v].nombre)}${o('Vueltas', 'vueltas', [1, 2, 3], (v) => String(v), () => r.modo !== 'carrera' && (libre ? 'Sin límite' : r.modo === 'tramo' ? 'Una sola pasada' : 'Hasta que quede uno'))}
      ${o('Horario', 'horario', Object.keys(HORARIOS), (v: Horario) => HORARIOS[v])}${o('Dificultad', 'dificultad', DIFICULTADES.map((d) => d[0]), (v) => DIFICULTADES.find((d) => d[0] === v)?.[1] ?? 'Hora pico', () => libre && 'Sin rivales')}${o('Rivales', 'rivales', [1, 2, 3, 4, 5, 6, 7], String, () => libre && 'Vas solo')}
      <button class="m-op" data-foco data-ac="ir:garage"><span>Auto</span><b>${esc(this.auto().nombre)}</b><i class="m-color" style="background:${hex(this.color())}"></i></button><button class="m-op" data-foco data-ac="ir:piloto"><span>Piloto</span><b>${esc(this.piloto().piloto.nombre)}</b></button></div>
      <button class="m-largar" data-foco data-primero data-ac="largar">LARGAR</button></div>
      <section class="m-mapa"><h2>${esc(zona)}</h2><p>${esc(nombre ?? '')}</p><dl class="m-medidas"><div><dt>Largo</dt><dd>${fi.km} km</dd></div><div><dt>Ancho</dt><dd>${fi.ancho}</dd></div><div><dt>Por vuelta</dt><dd>${fi.minutos}</dd></div></dl>${plano(c)}<div class="m-refe"><span><i class="r1"></i>${c.detonadores.filter((d) => d.nivel === 1 && !d.ruta).length} trampas</span><span><i class="r2"></i>${c.detonadores.filter((d) => d.nivel === 2).length} súper</span><span><i class="r3"></i>Recorrido oculto</span>${rec ? `<span>Tu mejor vuelta <b>${reloj(rec, 2)}</b></span>` : ''}</div><p class="m-regla">${MODOS[r.modo].regla}</p></section>`;
  }
  private garage() {
    const a = this.auto(), col = this.color(a), rel = (f: (d: DefAuto) => number) => { const v = AUTOS.map(f), m = Math.min(...v), M = Math.max(...v); return 0.15 + 0.85 * ((f(a) - m) / (M - m || 1)); }, est: [string, number, string][] = [['Velocidad', rel((d) => d.velMax), `${Math.round(kmhVisible(a.velMax))} km/h`], ['Aceleración', rel((d) => d.aceleracion), ''], ['Agarre', rel((d) => d.agarre), ''], ['Derrape', rel((d) => d.derrape), ''], ['Resistencia', rel((d) => d.resistencia), ''], ['Peso', rel((d) => d.masa), `${a.masa} kg`]];
    this.acciones.auto = (n) => { const id = n.dataset.id!; if (id !== a.id) { const d = AUTOS.find((x) => x.id === id)!; guardado.cambiarProgreso({ auto: id, color: d.colores[0] }); this.g.alElegirAuto?.(id, d.colores[0]); this.g.online?.elegirAuto?.(id, d.colores[0]); this.pintar(); } };
    this.acciones.color = (n) => { const c = Number(n.dataset.c); guardado.cambiarProgreso({ auto: a.id, color: c }); this.g.alElegirAuto?.(a.id, c); this.g.online?.elegirAuto?.(a.id, c); this.pintar(); };
    return `<div id="vitrina"></div><div class="m-panel m-autos">${this.cab('Garage')}<div class="m-desliza">${(Object.keys(RANGOS) as Rango[]).map((r) => `<h3>${RANGOS[r]}</h3>${AUTOS.filter((x) => x.rango === r).map((x) => `<button data-foco data-ac="auto" data-id="${x.id}" class="${x === a ? 'si' : ''}" ${x === a ? 'data-primero aria-current="true"' : ''}>${esc(x.nombre)}</button>`).join('')}`).join('')}</div></div>
      <div class="m-prueba"><b>Modo prueba</b> Todos los autos liberados</div>
      <section class="m-ficha"><div class="m-quien"><h2>${esc(a.nombre)}</h2><p>${esc(a.descripcion)}</p>${guardado.opciones.manejo === 'nuevo' ? `<p><b>${CARACTER[fichaDe(a).clase]}</b></p>` : ''}<div class="m-colores" role="group" aria-label="Color">${a.colores.map((c) => `<button data-foco data-ac="color" data-c="${c}" class="${c === col ? 'si' : ''}" aria-pressed="${c === col}" aria-label="Color ${hex(c)}"><i style="background:${hex(c)}"></i></button>`).join('')}</div></div>
      <dl>${est.map(([n, v, t]) => `<div><dt>${n}</dt><dd><u style="--v:${Math.min(1, Math.max(0.06, v)).toFixed(3)}"></u></dd><small>${t}</small></div>`).join('')}</dl></section>`;
  }
  private pilotoPantalla() {
    const { piloto: p, codigo, tocado } = this.piloto(), a = decodificar(codigo); type K = Exclude<keyof Aspecto, 'cuerpo'>;
    this.acciones.piloto = (n) => { if (n.dataset.id === p.id) return; guardado.cambiarProgreso({ piloto: n.dataset.id! }); this.vista = 'cuerpo'; this.verPiloto(true); this.pintar(); };
    this.acciones.toque = (n) => { const k = n.dataset.k as K, v = Number(n.dataset.v); this.vista = k === 'buzo' || k === 'colores' ? 'cuerpo' : 'cara'; if (a[k] !== v) guardado.cambiarProgreso({ piloto: p.id, aspectos: retocar(p.id, codificar({ ...a, [k]: v }), guardado.progreso.aspectos) }); this.verPiloto(); this.pintar(); };
    this.acciones.original = () => { guardado.cambiarProgreso({ aspectos: retocar(p.id, null, guardado.progreso.aspectos) }); this.vista = 'cuerpo'; this.verPiloto(true); this.pintar(); };
    this.acciones.butaca = () => { this.vista = this.vista === 'butaca' ? 'cuerpo' : 'butaca'; this.verPiloto(); this.pintar(); };
    const grupo = (t: string, k: K, l: { n: string; f?: string }[]) => `<div class="m-toque" role="group" aria-label="${t}"><span>${t}</span><p>${l.map((x, v) => `<button data-foco data-ac="toque" data-k="${k}" data-v="${v}" class="${a[k] === v ? 'si' : ''} ${x.f ? 'mu' : ''}" aria-pressed="${a[k] === v}" ${x.f ? `aria-label="${x.n}" title="${x.n}"` : ''}>${x.f ? `<i style="background:${x.f}"></i>` : x.n}</button>`).join('')}</p></div>`;
    return `<div id="vitrina"></div><div class="m-panel m-autos m-pilotos">${this.cab('Piloto')}<div class="m-desliza">${PILOTOS.map((x) => `<button data-foco data-ac="piloto" data-id="${x.id}" class="${x === p ? 'si' : ''}" ${x === p ? 'data-primero aria-current="true"' : ''}>${esc(x.nombre)}</button>`).join('')}</div></div>
      <section class="m-toques m-desliza"><h2>Aspecto</h2>${grupo('Piel', 'piel', PIELES.map((c, i) => ({ n: `Tono ${i + 1}`, f: hex(c) })))}${grupo('Peinado', 'pelo', PELOS.map((x) => ({ n: x.nombre })))}${grupo('Color de pelo', 'tinte', TINTES.map(([n, c]) => ({ n, f: hex(c) })))}${a.cuerpo === 'm' ? grupo('Barba', 'barba', [{ n: 'Sin barba' }, { n: 'Candado' }]) : ''}${grupo('Ojos', 'ojos', OJOS.map(([n, c]) => ({ n, f: hex(c) })))}${grupo('Buzo', 'buzo', BUZOS.map((n) => ({ n })))}${grupo('Colores', 'colores', COLORES.map(([n, x, y, z]) => ({ n, f: `linear-gradient(115deg,${hex(x)} 50%,${hex(y)} 50% 82%,${hex(z)} 82%)` })))}</section>
      <section class="m-lema"><div><h2>${esc(p.nombre)}</h2><p>${esc(p.frase)}</p></div><div class="m-dos"><button class="m-boton m-listo" data-foco data-ac="volver">Listo</button><button class="m-boton" data-foco data-ac="butaca">${this.vista === 'butaca' ? 'Bajarse' : 'Probar la butaca'}</button>${tocado ? '<button class="m-boton" data-foco data-ac="original">Volver al original</button>' : ''}</div></section>`;
  }
  private temporada() {
    const t = this.temporadaVista, T = TEMPORADAS[t], ev = guardado.progreso.eventos, total = TEMPORADAS.flatMap((x) => x.eventos).filter((e) => e.circuito).length;
    this.acciones.temp = (n) => { this.temporadaVista = Number(n.dataset.t); this.foco.delete('temporada'); this.pintar(); this.caja.querySelector<HTMLElement>(`[data-t="${this.temporadaVista}"]`)?.focus({ preventScroll: true }); };
    this.acciones.evento = (n) => { const i = Number(n.dataset.e), e = T.eventos[i]; if (e.circuito) this.correr(this.config({ circuito: e.circuito, modo: e.modo, vueltas: e.vueltas, horario: e.horario, dificultad: e.dificultad, rivales: 7, temporada: { temporada: t + 1, evento: i + 1 } })); };
    const listos = T.eventos.map((_, i) => i).filter((i) => T.eventos[i].circuito), sigue = listos.find((i) => !ev[`${t + 1}-${i + 1}`]) ?? listos[0];
    return `${this.cab('Temporada', `<p class="m-cuenta">${guardado.progreso.creditos.toLocaleString('es-AR')} créditos</p>`)}<div class="m-temps" role="tablist">${TEMPORADAS.map((x, i) => `<button role="tab" data-foco data-ac="temp" data-t="${i}" aria-selected="${i === t}" aria-label="Temporada ${i + 1}: ${x.nombre}">${i + 1}</button>`).join('')}</div>
      <div class="m-grilla"><div class="m-tit"><h2>${T.nombre}</h2><p>${T.bajada}</p><small>Ya se corre en ${[...new Set(Object.values(CIRCUITOS).map((c) => ZONAS[c.zona]))].join(' y ')}: ${total} de los 96 eventos están listos.</small></div>
      <div class="m-eventos m-desliza">${T.eventos.map((e, i) => { const p = ev[`${t + 1}-${i + 1}`]; return `<button class="${e.circuito ? '' : 'no'}" data-foco data-ac="evento" data-e="${i}" ${e.circuito ? (i === sigue ? 'data-primero' : '') : 'aria-disabled="true"'}><em>${i + 1}</em><b>${ZONAS[e.zona]}</b><span>${MODOS[e.modo].nombre}${e.modo === 'carrera' ? ` a ${e.vueltas} vuelta${e.vueltas > 1 ? 's' : ''}` : ''}</span><span class="h">${HORARIOS[e.horario]}</span><i>${e.circuito ? (p ? `${p}° puesto` : 'Correr') : 'Próximamente'}</i></button>`; }).join('')}</div></div>`;
  }
  private online() {
    const o = this.g.online, s = this.estadoSala, apodo = () => { const v = this.caja.querySelector<HTMLInputElement>('#m-apodo')?.value.trim().slice(0, 16) || this.piloto().piloto.nombre; guardado.cambiarProgreso({ apodo: v }); return v; };
    if (o && s) {
      const yo = s.jugadores.find((j) => j.id === this.miId), jefe = s.anfitrion === this.miId; this.acciones.listo = () => o.listo(!yo?.listo); this.acciones.iniciar = () => o.iniciar(); const vz = o.voz; this.acciones.micro = () => vz?.alternar(); this.acciones.callar = (n) => vz?.callar(n.dataset.id!); this.acciones.copiar = (n) => { void copiar(o.invitacion(s.codigo)).then((si) => { n.querySelector('i')!.textContent = si ? 'Copiado: pegalo en un mensaje' : 'No se pudo copiar: pasá el código'; }); };
      const c = s.config, ids = Object.keys(CIRCUITOS), pon = (k: keyof ConfigSala) => (v: any) => o.configurar({ [k]: v, ...(k === 'circuito' ? { vueltas: vueltasDe(v) } : {}) }), f = (et: string, k: keyof ConfigSala, v: any[], n: (v: any) => string, no?: () => string | false) => this.fila({ et, v, n, val: () => c[k], pon: pon(k), no }), dif = (v: number) => DIFICULTADES.reduce((a, b) => (Math.abs(b[0] - v) < Math.abs(a[0] - v) ? b : a))[1];
      const reglas = jefe ? `<div class="m-ops m-desliza">${f('Circuito', 'circuito', ids, (v) => CIRCUITOS[v]?.nombre.split(' · ')[0] ?? v)}${f('Modo', 'modo', MODOS_EN_LINEA, (v: Modo) => MODOS[v].nombre)}${f('Vueltas', 'vueltas', [1, 2, 3], String, () => c.modo !== 'carrera' && (c.modo === 'tramo' ? 'Una sola pasada' : 'Hasta que quede uno'))}${f('Horario', 'horario', Object.keys(HORARIOS), (v: Horario) => HORARIOS[v])}${f('Rivales', 'bots', [true, false], (v) => (v ? 'Personas y máquina' : 'Solo personas'))}${f('Dificultad', 'dificultad', DIFICULTADES.map((d) => d[0]), dif, () => !c.bots && 'Sin rivales')}${this.fila({ et: 'Sala', v: [false, true], n: (v) => (v ? 'Pública' : 'Privada'), val: () => s.publica, pon: (v) => o.configurar({}, v) })}</div>` : `<p>${esc(CIRCUITOS[c.circuito]?.nombre ?? c.circuito)}<br>${MODOS[c.modo].nombre}${c.modo === 'carrera' ? ` a ${c.vueltas} vuelta${c.vueltas > 1 ? 's' : ''}` : ''} · ${HORARIOS[c.horario]}<br>${c.bots ? `Los lugares libres los ocupan rivales de la máquina: ${dif(c.dificultad)}` : 'Solo personas'}</p>`;
      return `${this.cab('Sala', s.cuentaEn ? '<p class="m-cuenta">Todos listos: ya larga</p>' : '')}<div class="m-lobby"><section><button class="m-codigo" data-foco data-ac="copiar"><small>Código para invitar</small><b>${esc(s.codigo)}</b><i>Tocá para copiar la invitación</i></button><p class="m-direccion">${esc(o.invitacion(s.codigo))}</p>${reglas}</section>
        <ol>${Array.from({ length: s.max }, (_, i) => { const j = s.jugadores[i]; return j ? `<li data-j="${esc(j.id)}" class="${j.id === this.miId ? 'yo' : ''} ${j.listo ? 'ok' : ''} ${vz?.hablando.has(j.id) ? 'habla' : ''}"><b>${esc(j.nombre)}</b><span>${esc(AUTOS.find((a) => a.id === j.auto)?.nombre ?? '')}</span><i>${!j.conectado ? 'Sin señal' : j.listo ? 'Listo' : 'Eligiendo'}</i>${this.botonVoz(j)}</li>` : '<li class="libre"><b>Lugar libre</b></li>'; }).join('')}</ol>
        <div class="m-dos"><button class="m-largar" data-foco data-primero data-ac="listo">${yo?.listo ? 'NO ESTOY LISTO' : 'ESTOY LISTO'}</button>${jefe ? `<button class="m-boton" data-foco data-ac="iniciar">${s.jugadores.length > 1 ? 'Largar ya' : 'Largar sin esperar'}</button>` : ''}<button class="m-boton" data-foco data-ac="ir:garage">Cambiar auto</button><button class="m-boton" data-foco data-ac="ir:piloto">Cambiar piloto</button>${vz?.activa ? `<button class="m-boton m-micro ${vz.micro === 'abierto' ? 'si' : ''}" data-foco data-ac="micro">${MICRO(vz.micro !== 'abierto')}${{ cerrado: 'Abrir micrófono', pidiendo: 'Dale permiso…', abierto: 'Cerrar micrófono' }[vz.micro]}</button>` : ''}</div></div>${this.error || vz?.error ? `<p class="m-error" role="alert">${esc(this.error || vz!.error)}</p>` : ''}`;
    }
    const no = o ? '' : 'disabled';
    if (o) {
      const clave = () => { const c = this.caja.querySelector<HTMLInputElement>('#m-clave')!.value.trim().toUpperCase(); this.claveDada = c; if (!c || /^[A-Z0-9]{4,10}$/.test(c)) return c; this.avisoOnline('El código lleva de 4 a 10 letras o números, sin espacios.'); return null; }, crear = (publica: boolean) => { const c = clave(); if (c !== null) o.crear(publica, apodo(), c); };
      this.acciones.publica = () => crear(true); this.acciones.privada = () => crear(false); this.acciones.pedir = () => { this.avisoOnline('Esa partida es privada: pedile el código a quien la creó y escribilo en «Me invitaron».'); this.caja.querySelector<HTMLInputElement>('#m-codigo')?.focus(); };
      this.acciones.unirse = () => { const c = this.caja.querySelector<HTMLInputElement>('#m-codigo')!.value.trim().toUpperCase(); this.codigoDado = c; if (/^[A-Z0-9]{4,10}$/.test(c)) o.unirse(c, apodo()); else this.avisoOnline('El código lleva de 4 a 10 letras o números.'); }; this.acciones.entrar = (n) => o.unirse(n.dataset.c!, apodo());
    }
    return `${this.cab('Online')}${o ? '' : '<div class="m-placa"><b>PRÓXIMAMENTE</b><span>Vas a poder correr contra otras personas con un código o buscando sala. Todavía no está conectado.</span></div>'}
      <div class="m-red ${o ? '' : 'apagada'}"><section><h2>Tu nombre</h2><input id="m-apodo" ${no} data-foco maxlength="16" autocomplete="off" value="${esc(guardado.progreso.apodo === 'Vos' ? '' : guardado.progreso.apodo)}" placeholder="${esc(this.piloto().piloto.nombre)}" aria-label="Tu nombre"><h2>Crear partida</h2><input id="m-clave" ${no} data-foco maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(this.claveDada)}" placeholder="Tu código (opcional)" aria-label="Código que querés ponerle a la partida, opcional"><div class="m-dos"><button class="m-boton" ${no} data-foco data-ac="privada">Privada</button><button class="m-boton" ${no} data-foco data-ac="publica">Pública</button></div><p class="m-aclara">Privada: entra quien tenga el código. Pública: la ve cualquiera y entra.</p></section>
      <section><h2>Me invitaron</h2><div class="m-dos"><input id="m-codigo" ${no} data-foco maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(this.codigoDado)}" placeholder="CÓDIGO" aria-label="Código de la sala"><button class="m-boton" ${no} data-foco data-ac="unirse">Entrar</button></div></section>
      <section class="m-espera"><h2>Buscar partida <em class="m-cuantas">${this.cuantas()}</em></h2><div class="m-desliza">${this.listaSalas()}</div></section></div>${this.error ? `<p class="m-error" role="alert">${esc(this.error)}</p>` : ''}`;
  }
  private opciones() {
    const f = (et: string, k: string, v: any[], n: (v: any) => string) => this.fila({ et, v, n, val: () => (guardado.opciones as any)[k], pon: (x) => guardado.cambiarOpciones({ [k]: x }) }), pasos = Array.from({ length: 11 }, (_, i) => i / 10);
    const b = (et: string, k: string) => { const val = () => Math.round((guardado.opciones as any)[k] * 10) / 10, i = this.ops.push({ et, v: pasos, n: String, val, pon: (x) => guardado.cambiarOpciones({ [k]: x }) }) - 1; return `<div class="m-op barra" data-foco data-op="${i}" data-barra role="slider" tabindex="0" aria-label="${et}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${val() * 100}"><span>${et}</span><button tabindex="-1" data-paso="-1" aria-label="Menos">‹</button><b><u style="--v:${val()}"></u></b><button tabindex="-1" data-paso="1" aria-label="Más">›</button></div>`; };
    const si = (v: boolean) => (v ? 'Sí' : 'No'); let seguro = false; this.acciones.completa = () => { alternarPantallaCompleta(); }; this.acciones.borrar = (n) => { if (!seguro) { seguro = true; n.querySelector('b')!.textContent = '¿Seguro? Tocá otra vez'; } else { guardado.borrarProgreso(); this.pintar(); } }; this.acciones.instalar = () => { pwa.instalar(); };
    return `${this.cab('Opciones')}<div class="m-cols m-desliza"><section><h2>Imagen</h2>${f(this.enPausa ? 'Calidad (próxima carrera)' : 'Calidad', 'calidad', ['auto', 'bajo', 'medio', 'alto', 'ultra'], (v: 'auto' | NivelCalidad) => ({ auto: 'Automática', bajo: 'Baja', medio: 'Media', alto: 'Alta', ultra: 'Ultra' })[v])}<button class="m-op" data-foco data-ac="completa"><span>Pantalla completa</span><b>Cambiar</b></button>${pwa.instalable ? '<button class="m-op" data-foco data-ac="instalar"><span>Instalar el juego</span><b>Instalar</b></button>' : ''}
      <h2>Sonido</h2>${b('General', 'volGeneral')}${b('Música', 'volMusica')}${b('Efectos', 'volEfectos')}${f('Voz en línea', 'voz', [true, false], (v) => (v ? 'Prendida' : 'Apagada'))}${b('Volumen de las voces', 'volVoces')}${f('Tema', 'musica', ['adrenalina', 'suspenso', 'pulso', 'epica', 'ninguna'], (v) => ({ adrenalina: 'Adrenalina', suspenso: 'Suspenso', pulso: 'Pulso', epica: 'Épica', ninguna: 'Sin música' })[v as string]!)}</section>
      <section><h2>Manejo</h2>${f(this.enPausa ? 'Física (próxima carrera)' : 'Física de los autos', 'manejo', ['nuevo', 'clasico'], (v) => (v === 'nuevo' ? 'Nueva' : 'Clásica'))}${b('Sensibilidad', 'sensibilidad')}${f('Vibración', 'vibracion', [true, false], si)}<h2>Pantalla táctil</h2>${f('Dirección', 'direccionTactil', ['deslizador', 'volante'], (v) => (v === 'volante' ? 'Volante' : 'Deslizador'))}${f('Lado de la dirección', 'ladoDireccion', ['izquierda', 'derecha'], (v) => (v === 'izquierda' ? 'Izquierda' : 'Derecha'))}${f('Acelerar solo', 'aceleradorAuto', [true, false], si)}${this.enPausa ? '' : '<button class="m-op" data-foco data-ac="borrar"><span>Progreso</span><b>Borrar todo</b></button>'}</section>
      <section class="m-teclas"><h2>Teclado y joystick</h2><dl>${[['W A S D o flechas', 'Palanca y gatillos', 'Manejar'], ['Espacio', 'A', 'Derrapar'], ['E o Shift', 'X', 'Detonar'], ['Q', 'Y', 'Súper'], ['C', 'B', 'Mirar atrás'], ['Esc o P', 'Start', 'Pausa'], ['M', 'Cruceta arriba', 'Micrófono']].map(([t, m, q]) => `<div><dt>${q}</dt><dd>${t}</dd><dd>${m}</dd></div>`).join('')}</dl></section></div>`;
  }
  private creditos() { return `${this.cab('Créditos')}<div class="m-creditos m-desliza" data-foco tabindex="0">${CREDITOS.map(([t, l]) => `<section><h2>${t}</h2>${l.map(([a, b]) => `<p><b>${a}</b><br>${b}</p>`).join('')}</section>`).join('')}<p class="m-nota">Los datos del mapa están disponibles bajo la Open Database License: openstreetmap.org/copyright. Los nombres de autos, equipos y comercios son inventados.</p>${filete()}</div>`; }
  private get enLibre() { return this.cargando?.modo === 'libre'; }
  private pausa_() { return `<div class="m-panel"><h1>${this.enLibre ? 'Recorrido libre' : this.alReiniciar ? 'Tanda publicitaria' : 'La carrera sigue'}</h1><nav class="m-lista"><button data-foco data-ac="seguir"><b>Seguir</b></button>${this.alReiniciar ? `<button data-foco data-ac="reiniciar"><b>${this.enLibre ? 'Empezar de nuevo' : 'Largar de nuevo'}</b></button>` : ''}<button data-foco data-ac="ir:opciones"><b>Opciones</b></button><button data-foco data-ac="salir"><b>${this.enLibre ? 'Terminar' : 'Abandonar'}</b></button></nav></div>`; }
  private resultados_() {
    const r = this.ultimo!, c = r.config, fuera = r.filas.some((x) => x.jugador && x.eliminado), solo = r.filas.filter((x) => !x.eliminado).length === 1, gano = r.puesto === 1, f = [...r.filas].sort((a, b) => a.puesto - b.puesto), t0 = f[0]?.tiempo ?? 0, T = c.temporada, sig = T && TEMPORADAS[T.temporada - 1].eventos.findIndex((e, i) => i >= T.evento && e.circuito);
    this.acciones.otra = () => this.correr(c); this.acciones.sala = () => this.abrirOnline(); this.acciones.seguir2 = () => { this.temporadaVista = T!.temporada - 1; this.foco.delete('temporada'); this.pila = ['principal']; this.ir('temporada'); }; this.acciones.cambiar = () => { this.pila = ['principal']; this.ir('rapida'); };
    return `<section class="m-puesto ${gano ? 'gano' : ''}"><p>${esc(CIRCUITOS[c.circuito]?.nombre ?? '')}</p><strong>${r.puesto}°</strong><h1>${gano ? '¡Ganaste!' : fuera ? 'Eliminado' : r.puesto <= 3 ? '¡Al podio!' : 'Habrá revancha'}</h1>${gano ? filete() : ''}<dl><div><dt>Créditos</dt><dd>+${Math.round(r.creditos).toLocaleString('es-AR')}</dd></div><div><dt>Destrozos</dt><dd>${r.destrozos}</dd></div>${r.mejorVuelta > 0 ? `<div><dt>Mejor vuelta</dt><dd>${reloj(r.mejorVuelta, 2)}</dd></div>` : ''}</dl></section>
      <section class="m-tabla"><ol>${f.map((x, i) => `<li class="${x.jugador ? 'yo' : ''}" style="--i:${i}"><em>${x.puesto}</em><b>${esc(x.nombre)}</b><span>${x.abandono ? 'Abandonó' : x.eliminado ? 'Eliminado' : c.modo === 'eliminacion' ? (solo ? 'Sobrevivió' : 'En carrera') : x.tiempo > 0 ? (i ? `+${(x.tiempo - t0).toFixed(2).replace('.', ',')}` : reloj(x.tiempo, 2)) : 'En carrera'}</span></li>`).join('')}</ol><div class="m-dos">${c.online ? '<button class="m-largar" data-foco data-primero data-ac="sala">VOLVER A LA SALA</button>' : T && sig !== undefined ? '<button class="m-largar" data-foco data-primero data-ac="seguir2">SEGUIR</button><button class="m-boton" data-foco data-ac="otra">Correr otra vez</button>' : '<button class="m-largar" data-foco data-primero data-ac="otra">OTRA VEZ</button><button class="m-boton" data-foco data-ac="cambiar">Cambiar carrera</button>'}<button class="m-boton" data-foco data-ac="ir:principal">Menú</button></div></section>`;
  }
  private carga_() { const c = this.cargando!, [z, n] = (CIRCUITOS[c.circuito]?.nombre ?? '').split(' · '); return `<div class="m-carga"><p>${MODOS[c.modo].nombre}${c.modo === 'carrera' ? ` a ${c.vueltas} vuelta${c.vueltas > 1 ? 's' : ''}` : ''} · ${HORARIOS[c.horario]}</p><h1>${esc(z)}</h1><h2>${esc(n ?? '')}</h2></div><div class="m-abajo"><p>${CONSEJOS[this.consejo]}</p><div class="m-barra"><u></u></div><span class="m-que">Armando la ciudad…</span></div>`; }

  // ---------- entrada
  private alEnfocar(n: HTMLElement) { if (this.actual === 'garage' && n.dataset.ac === 'auto' && n.dataset.id !== this.auto().id && !esTactil() && this.porTecla) this.acciones.auto?.(n); if (this.actual === 'piloto' && n.dataset.ac === 'piloto' && n.dataset.id !== this.piloto().piloto.id && !esTactil() && this.porTecla) this.acciones.piloto?.(n); }
  private porTecla = false;
  private clic(e: MouseEvent) {
    const t = e.target as HTMLElement, p = t.closest<HTMLElement>('[data-paso]'); if (p) return this.cambiar(p.closest<HTMLElement>('[data-op]')!, Number(p.dataset.paso));
    const op = t.closest<HTMLElement>('[data-op]'); if (op) { if (op.dataset.barra !== undefined) { const r = op.querySelector('b')!.getBoundingClientRect(), o = this.ops[Number(op.dataset.op)]; if (e.clientX && r.width) { o.pon(Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * 10) / 10); this.g.sonar('menu_mover'); this.pintar(); } } else this.cambiar(op, 1); return; }
    const a = t.closest<HTMLElement>('[data-ac]'); if (a && !a.hasAttribute('disabled') && a.getAttribute('aria-disabled') !== 'true') { a.focus({ preventScroll: true }); this.accion(a.dataset.ac!, a); }
  }
  private tecla(e: KeyboardEvent) {
    if (!this.actual || e.ctrlKey || e.altKey || e.metaKey) return; const input = (e.target as HTMLElement)?.tagName === 'INPUT', k = e.key;
    const dir = k === 'ArrowUp' || (!input && e.code === 'KeyW') ? [0, -1] : k === 'ArrowDown' || (!input && e.code === 'KeyS') ? [0, 1] : k === 'ArrowLeft' || (!input && e.code === 'KeyA') ? [-1, 0] : k === 'ArrowRight' || (!input && e.code === 'KeyD') ? [1, 0] : null;
    if (dir) { if (input && dir[0]) return; e.preventDefault(); e.stopPropagation(); return this.mover(dir[0], dir[1]); }
    if (k === 'Escape' || (this.actual === 'pausa' && e.code === 'KeyP') || (k === 'Backspace' && !input)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) this.volver(); return; }
    if (k === 'Enter' || (k === ' ' && !input)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) this.activar(); return; }
    if (!input && k !== 'Tab') e.stopPropagation();
  }
  private activar() { const n = document.activeElement as HTMLElement; if (n?.tagName === 'INPUT') { this.accion(n.id === 'm-codigo' ? 'unirse' : 'privada'); return; } if (n && this.caja.contains(n)) { if (n.dataset.op !== undefined) { if (n.dataset.barra === undefined) this.cambiar(n, 1); } else n.click(); } else this.focos()[0]?.focus(); }
  /** Foco espacial: el más cercano en esa dirección. En los selectores, izquierda y derecha cambian el valor. */
  private mover(dx: number, dy: number) {
    const n = document.activeElement as HTMLElement, l = this.focos(); if (!l.includes(n)) return l[0]?.focus(); if (dx && n.dataset.op !== undefined) return this.cambiar(n, dx);
    if (this.actual === 'creditos') { this.caja.querySelector('.m-desliza')!.scrollBy({ top: dy * 90 }); return; }
    const r = n.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let mejor: HTMLElement | null = null, puntaje = Infinity;
    for (const o of l) { if (o === n) continue; const q = o.getBoundingClientRect(), hx = Math.max(q.left - r.right, r.left - q.right, 0), hy = Math.max(q.top - r.bottom, r.top - q.bottom, 0), ox = q.left + q.width / 2 - cx, oy = q.top + q.height / 2 - cy; if (dx ? ox * dx < 4 || (hx === 0 && hy > 0) : oy * dy < 4 || (hy === 0 && hx > 0)) continue; const p = dx ? hx + hy * 4 + Math.abs(oy) * 0.3 : hy + hx * 4 + Math.abs(ox) * 0.05; if (p < puntaje) { puntaje = p; mejor = o; } }
    if (!mejor && dy && l.length) mejor = this.actual === 'garage' || this.actual === 'piloto' ? null : l[(l.indexOf(n) + dy + l.length) % l.length]; if (this.actual === 'piloto' && mejor?.dataset.ac === 'piloto' && n.dataset.ac !== 'piloto') mejor = l.find((o) => o.dataset.id === this.piloto().piloto.id) ?? mejor; /* volver a la lista no cambia de piloto */ if (mejor) { this.porTecla = true; mejor.focus({ preventScroll: true }); mejor.scrollIntoView({ block: 'nearest' }); this.porTecla = false; }
  }
  private mando() {
    let g: Gamepad | null = null; const l = navigator.getGamepads?.() ?? []; for (let i = 0; i < l.length; i++) if (l[i]?.connected && (!g || l[i]!.timestamp > g.timestamp)) g = l[i]; if (!g) return;
    const b = (i: number) => !!g!.buttons[i]?.pressed, nuevo = (i: number) => b(i) && !this.antes[i], x = b(15) || g.axes[0] > 0.6 ? 1 : b(14) || g.axes[0] < -0.6 ? -1 : 0, y = b(13) || g.axes[1] > 0.6 ? 1 : b(12) || g.axes[1] < -0.6 ? -1 : 0, t = performance.now();
    if (!x && !y) this.repite = 0; else if (t > this.repite) { this.repite = t + (this.repite ? 130 : 380); this.mover(y ? 0 : x, y); }
    const ok = nuevo(0), no = nuevo(1), st = nuevo(9); for (let i = 0; i < this.antes.length; i++) this.antes[i] = b(i) ? 1 : 0; if (ok || (st && this.actual === 'titulo')) this.activar(); else if (no || (st && this.actual === 'pausa')) this.volver();
  }
}

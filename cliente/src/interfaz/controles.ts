// Teclado, gamepad y táctil. leer() se llama UNA vez por cuadro y devuelve siempre el mismo objeto.
import type { Entrada } from '../nucleo/tipos';
import { guardado } from './guardado';
import { esTactil } from './pantalla';
import './controles.css';

export type Dispositivo = 'teclado' | 'gamepad' | 'tactil';
/** detonar, super y pausa valen true un solo cuadro por pulsación; mirarAtras, mientras se mantiene. */
export interface Lectura extends Entrada { detonar: boolean; super: boolean; mirarAtras: boolean; pausa: boolean }

const JUEGO = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyE', 'ShiftLeft', 'ShiftRight', 'KeyQ', 'KeyC', 'Escape', 'KeyP']);
const lim = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const BOTON = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, START: 9, IZQ: 14, DER: 15, ARRIBA: 12 };

export class Controles {
  dispositivo: Dispositivo = esTactil() ? 'tactil' : 'teclado';
  alCambiarDispositivo?: (d: Dispositivo) => void;
  /** cruceta arriba: abrir o cerrar el micrófono (en el teclado, la M: main.ts) */ alMicro?: () => void;
  private l: Lectura = { acelerar: 0, frenar: 0, direccion: 0, derrape: false, detonar: false, super: false, mirarAtras: false, pausa: false };
  private teclas = new Set<string>(); private flanco = { detonar: false, super: false, pausa: false };
  private dirTeclas = 0; private ultima = 0; private activo = false;
  private mandos = 0; private antes = new Uint8Array(20); private mando: Gamepad | null = null;
  private t = { dir: 0, freno: false, derrape: false, acelerar: false };
  private raiz: HTMLElement; private caja: HTMLElement; private perilla!: HTMLElement; private volante!: HTMLElement; private zona!: HTMLElement;
  private bDet!: HTMLElement; private bSup!: HTMLElement; private hab = -1; private saltear: HTMLButtonElement; private bajas: (() => void)[] = [];

  constructor(raiz: HTMLElement = document.body) {
    this.raiz = raiz; this.caja = document.createElement('div'); this.caja.className = 'tactil'; this.caja.hidden = true; raiz.append(this.caja);
    this.saltear = document.createElement('button'); this.saltear.className = 'saltear'; this.saltear.type = 'button'; this.saltear.tabIndex = -1; this.saltear.innerHTML = '<span></span>'; document.body.append(this.saltear); this.rotularSalteo();
    this.saltear.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (e.pointerType === 'touch') this.usar('tactil'); this.pedir(1); });
    this.armarTactil(); this.aplicarOpciones(); this.bajas.push(guardado.alCambiar(() => this.aplicarOpciones()));
    const oir = <K extends keyof WindowEventMap>(n: K, f: (e: WindowEventMap[K]) => void, o?: AddEventListenerOptions) => { addEventListener(n, f, o); this.bajas.push(() => removeEventListener(n, f, o)); };
    oir('keydown', (e) => this.abajo(e)); oir('keyup', (e) => { this.teclas.delete(e.code); }); oir('blur', () => this.soltarTodo());
    oir('gamepadconnected', () => { this.mandos++; }); oir('gamepaddisconnected', () => { this.mandos = Math.max(0, this.mandos - 1); this.mando = null; });
    oir('pointerdown', (e) => { if (e.pointerType === 'touch') this.usar('tactil'); }, { passive: true });
    const visible = () => { if (document.hidden) this.soltarTodo(); }; document.addEventListener('visibilitychange', visible); this.bajas.push(() => document.removeEventListener('visibilitychange', visible));
    this.mandos = navigator.getGamepads?.().filter(Boolean).length ?? 0;
  }

  /** true al largar, false en menús y pausa: muestra los controles táctiles y captura las teclas del juego */
  activar(b: boolean) { this.activo = b; this.soltarTodo(); this.mostrarTactil(); }
  /** Enciende o apaga los botones táctiles según haya algo para detonar. Se puede llamar en cada cuadro. */
  habilitar(detonar: boolean, sup: boolean) {
    const h = (detonar ? 1 : 0) | (sup ? 2 : 0); if (h === this.hab) return; this.hab = h;
    this.bDet.classList.toggle('listo', detonar); this.bSup.classList.toggle('listo', sup);
  }
  /** la SÚPER quedó tirada: el botón revienta en luz y se apaga */
  activada() { this.bSup.animate([{ transform: 'scale(1)', filter: 'brightness(3)' }, { transform: 'scale(1.5)', filter: 'brightness(2.4)', offset: 0.3 }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 520, easing: 'ease-out' }); }
  /** Equivale a apretar DETONAR o SÚPER; lo usa el HUD cuando tocan el rombo en pantalla. */
  pedir(nivel: 1 | 2) { if (!this.activo) return; if (nivel === 2) this.flanco.super = true; else this.flanco.detonar = true; }
  /** Vibración del mando o del teléfono. fuerza 0..1 */
  vibrar(fuerza: number, ms = 180) {
    if (!guardado.opciones.vibracion || fuerza <= 0) return; const f = lim(fuerza, 0, 1);
    if (this.dispositivo === 'gamepad') (this.mando as any)?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: f, weakMagnitude: f * 0.7 })?.catch?.(() => {});
    else if (this.dispositivo === 'tactil') navigator.vibrate?.(Math.round(lim(ms * f, 10, 250)));
  }

  leer(): Lectura {
    const ahora = performance.now(), hueco = ahora - this.ultima, dt = Math.min(hueco / 1000, 0.05), l = this.l, o = guardado.opciones; this.ultima = ahora;
    const T = this.teclas, F = this.flanco;
    if (hueco > 400) { F.detonar = F.super = F.pausa = false; } // venimos de una pausa: lo apretado antes no cuenta
    const izq = T.has('KeyA') || T.has('ArrowLeft'), der = T.has('KeyD') || T.has('ArrowRight'), meta = (der ? 1 : 0) - (izq ? 1 : 0);
    const paso = (meta === 0 || meta * this.dirTeclas < 0 ? 14 : 4 + o.sensibilidad * 9) * dt; this.dirTeclas += lim(meta - this.dirTeclas, -paso, paso);
    l.acelerar = T.has('KeyW') || T.has('ArrowUp') ? 1 : 0; l.frenar = T.has('KeyS') || T.has('ArrowDown') ? 1 : 0; l.direccion = this.dirTeclas;
    l.derrape = T.has('Space'); l.mirarAtras = T.has('KeyC'); l.detonar = F.detonar; l.super = F.super; l.pausa = F.pausa; F.detonar = F.super = F.pausa = false;
    if (this.dispositivo === 'tactil' && this.activo) {
      const t = this.t; if (Math.abs(t.dir) > Math.abs(l.direccion)) l.direccion = t.dir;
      if (t.freno) l.frenar = 1; if (t.derrape) l.derrape = true; if (t.acelerar || (o.aceleradorAuto && !t.freno)) l.acelerar = 1;
    }
    if (this.mandos) this.leerMando(l, hueco > 400, o.sensibilidad);
    return l;
  }
  private leerMando(l: Lectura, cebar: boolean, sens: number) {
    const lista = navigator.getGamepads(); let g: Gamepad | null = null;
    for (let i = 0; i < lista.length; i++) { const m = lista[i]; if (m?.connected && (!g || m.timestamp > g.timestamp)) g = m; }
    this.mando = g; if (!g) return;
    const B = g.buttons, v = (i: number) => B[i]?.value ?? 0, a = this.antes; let toque = false;
    const eje = g.axes[0] ?? 0, m = Math.abs(eje), zm = 0.12, x = m < zm ? 0 : Math.sign(eje) * ((m - zm) / (1 - zm)) ** (2.1 - sens * 1.2);
    for (let i = 0; i < B.length && i < a.length; i++) if (B[i].pressed && !a[i]) toque = true;
    if (toque || m > 0.35) this.usar('gamepad');
    if (this.dispositivo === 'gamepad') {
      const d = (v(BOTON.DER) > 0.5 ? 1 : 0) - (v(BOTON.IZQ) > 0.5 ? 1 : 0), dir = d || x; if (Math.abs(dir) > Math.abs(l.direccion)) l.direccion = dir;
      l.acelerar = Math.max(l.acelerar, v(BOTON.RT)); l.frenar = Math.max(l.frenar, v(BOTON.LT)); l.derrape ||= v(BOTON.A) > 0.5 || v(BOTON.RB) > 0.5; l.mirarAtras ||= v(BOTON.B) > 0.5 || v(BOTON.LB) > 0.5;
      if (!cebar) { l.detonar ||= v(BOTON.X) > 0.5 && !a[BOTON.X]; l.super ||= v(BOTON.Y) > 0.5 && !a[BOTON.Y]; l.pausa ||= v(BOTON.START) > 0.5 && !a[BOTON.START]; if (v(BOTON.ARRIBA) > 0.5 && !a[BOTON.ARRIBA]) this.alMicro?.(); }
    }
    for (let i = 0; i < B.length && i < a.length; i++) a[i] = B[i].pressed ? 1 : 0;
  }
  private abajo(e: KeyboardEvent) {
    if (!JUEGO.has(e.code) || (e.target as HTMLElement)?.tagName === 'INPUT') return;
    if (this.activo) e.preventDefault(); const F = this.flanco, corta = e.code === 'KeyE' || e.code === 'KeyQ' || e.code === 'KeyP' || e.code === 'Escape' || e.code.startsWith('Shift');
    if (e.repeat) { if (this.activo && !corta) this.teclas.add(e.code); return; } // venía apretada desde la carga o la pausa: vale igual
    this.usar('teclado'); this.teclas.add(e.code);
    if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') F.detonar = true; else if (e.code === 'KeyQ') F.super = true; else if (e.code === 'Escape' || e.code === 'KeyP') F.pausa = true;
  }
  private usar(d: Dispositivo) { if (d === this.dispositivo) return; this.dispositivo = d; this.mostrarTactil(); this.rotularSalteo(); this.alCambiarDispositivo?.(d); }
  /** cartel de la cinemática: aparece con body.cine */
  private rotularSalteo() { this.saltear.firstElementChild!.textContent = { teclado: 'E para saltear', gamepad: 'X para saltear', tactil: 'Tocá para saltear' }[this.dispositivo]; }
  private mostrarTactil() { this.caja.hidden = !(this.activo && this.dispositivo === 'tactil'); if (this.caja.hidden) this.soltarTactil(); }
  private soltarTodo() { this.teclas.clear(); this.dirTeclas = 0; const F = this.flanco; F.detonar = F.super = F.pausa = false; this.soltarTactil(); }
  private soltarTactil() { const t = this.t; t.dir = 0; t.freno = t.derrape = t.acelerar = false; this.pintarDir(); for (const b of this.caja.querySelectorAll('.apretado')) b.classList.remove('apretado'); }
  private aplicarOpciones() { const o = guardado.opciones, c = this.caja.classList; c.toggle('zurdo', o.ladoDireccion === 'derecha'); c.toggle('con-volante', o.direccionTactil === 'volante'); c.toggle('manual', !o.aceleradorAuto); }

  private armarTactil() {
    const rayo = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 1l4 10 9-6-3 11 9 2-9 5 5 9-10-3-3 10-5-9-9 6 2-11-9-3 9-5-5-9 10 3z"/></svg>';
    this.caja.innerHTML = `<div class="t-zona"><div class="t-riel"><i class="t-perilla"></i></div><svg class="t-volante" viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="66" fill="none" stroke="#0c1218" stroke-width="24"/><circle cx="80" cy="80" r="66" fill="none" stroke="#fbf1dc" stroke-width="13"/><path d="M20 84h120M80 84v58" stroke="#0c1218" stroke-width="24"/><path d="M22 84h116M80 84v54" stroke="#fbf1dc" stroke-width="13"/><path d="M74 6h12v18H74z" fill="#e2261b"/></svg></div>
      <div class="t-botones"><button class="t-b t-super" type="button"><span>${rayo}<b>SÚPER</b></span></button><button class="t-b t-detonar" type="button"><span>${rayo}<b>DETONAR</b></span></button><button class="t-b t-pedal t-freno" type="button"><span><b>FRENO</b></span></button><button class="t-b t-pedal t-derrape" type="button"><span><b>DERRAPE</b></span></button><button class="t-b t-pedal t-acelerar" type="button"><span><b>ACELERAR</b></span></button></div>
      <button class="t-pausa" type="button" aria-label="Pausa"><svg viewBox="0 0 24 24"><path d="M5 3h5v18H5zM14 3h5v18h-5z"/></svg></button><button class="t-atras" type="button" aria-label="Mirar atrás"><svg viewBox="0 0 24 24"><path d="M10 4v5c7 0 11 4 11 11-3-4-6-5-11-5v5L2 12z"/></svg></button>`;
    const q = (s: string) => this.caja.querySelector(s) as HTMLElement;
    this.zona = q('.t-zona'); this.perilla = q('.t-perilla'); this.volante = q('.t-volante'); this.bDet = q('.t-detonar'); this.bSup = q('.t-super');
    this.caja.addEventListener('contextmenu', (e) => e.preventDefault());
    const boton = (n: HTMLElement, si: () => void, no?: () => void) => {
      const soltar = () => { n.classList.remove('apretado'); no?.(); };
      n.addEventListener('pointerdown', (e) => { e.preventDefault(); n.setPointerCapture(e.pointerId); n.classList.add('apretado'); si(); }); n.addEventListener('pointerup', soltar); n.addEventListener('pointercancel', soltar); n.addEventListener('lostpointercapture', soltar); n.tabIndex = -1;
    };
    const t = this.t, F = this.flanco;
    boton(this.bDet, () => { F.detonar = true; this.vibrar(0.3, 60); }); boton(this.bSup, () => { F.super = true; this.vibrar(0.6, 90); });
    boton(q('.t-freno'), () => { t.freno = true; }, () => { t.freno = false; }); boton(q('.t-derrape'), () => { t.derrape = true; }, () => { t.derrape = false; }); boton(q('.t-acelerar'), () => { t.acelerar = true; }, () => { t.acelerar = false; });
    boton(q('.t-pausa'), () => { F.pausa = true; }); boton(q('.t-atras'), () => { this.teclas.add('KeyC'); }, () => { this.teclas.delete('KeyC'); });
    // Dirección: en cualquier parte de la zona. Deslizador = distancia desde donde apoyaste; volante = giro alrededor del centro.
    let dedo = -1, x0 = 0, ang0 = 0, cx = 0, cy = 0;
    this.zona.addEventListener('pointerdown', (e) => {
      if (dedo >= 0) return; e.preventDefault(); dedo = e.pointerId; this.zona.setPointerCapture(dedo); x0 = e.clientX; this.zona.classList.add('usando');
      const r = this.volante.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; ang0 = Math.atan2(e.clientY - cy, e.clientX - cx);
    });
    this.zona.addEventListener('pointermove', (e) => {
      if (e.pointerId !== dedo) return; const s = guardado.opciones.sensibilidad;
      if (guardado.opciones.direccionTactil === 'volante') { let d = Math.atan2(e.clientY - cy, e.clientX - cx) - ang0; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; t.dir = lim(d / (1.9 - s * 1.1), -1, 1); }
      else { const largo = 105 - s * 60, d = (e.clientX - x0) / largo; if (d > 1.15) x0 = e.clientX - largo * 1.15; else if (d < -1.15) x0 = e.clientX + largo * 1.15; const m = Math.abs(d); t.dir = m < 0.05 ? 0 : Math.sign(d) * Math.min(1, m) ** 1.25; }
      this.pintarDir();
    });
    const fin = (e: PointerEvent) => { if (e.pointerId !== dedo) return; dedo = -1; t.dir = 0; this.zona.classList.remove('usando'); this.pintarDir(); };
    this.zona.addEventListener('pointerup', fin); this.zona.addEventListener('pointercancel', fin); this.zona.addEventListener('lostpointercapture', fin);
  }
  private pintarDir() { const d = this.t.dir; this.perilla.style.transform = `translateX(${(d * 100).toFixed(1)}%)`; this.volante.style.transform = `rotate(${(d * 95).toFixed(1)}deg)`; }
  liberar() { for (const f of this.bajas) f(); this.caja.remove(); this.saltear.remove(); }
}

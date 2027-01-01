// HUD pegado al paragolpes. Regla: el DOM se toca solo cuando cambia el valor que se ve.
import type { EstadoHUD, FilaPosicion, TipoAviso } from '../nucleo/tipos';
import type { Dispositivo } from './controles';
import type { Pista } from '../nucleo/pista';
import type { Checkpoint } from '../carrera/logica';
import { Acciones } from './acciones';
import { Minimapa } from './minimapa';
import { guardado } from './guardado';
import { LUGARES, type Lado } from './lugares';
import { silueta } from './siluetas';
import { ajustar, emblema } from './emblema';
import { MICRO } from './adornos';
import './base.css';
import './hud.css';

const TECLAS: Record<Dispositivo, [string, string]> = { teclado: ['E', 'Q'], gamepad: ['X', 'Y'], tactil: ['TOCÁ', 'TOCÁ'] };
const ESTILO: Record<TipoAviso, string> = { derrape: '', rebufo: '', salto: '', esquive: '', destrozo: 'rojo', detonacion: 'claro', super: 'oro', eliminado: 'rojo', vuelta: 'claro', destruido: 'rojo', info: '' };
const ESTRELLA = 'M52 12l7 22 19-13-8 22 21 6-19 9 9 20-21-7-6 20-10-18-18 12 5-21-22-4 19-11-12-18 21 5z';
/** arco en sonrisa, centro (190,-118), radio 200; ángulos desde la vertical */
const arco = (a: number, b: number) => { const p = (g: number) => { const t = (g * Math.PI) / 180; return `${(190 + 200 * Math.sin(t)).toFixed(1)} ${(-118 + 200 * Math.cos(t)).toFixed(1)}`; }; return `M${p(a)}A200 200 0 0 0 ${p(b)}`; };
/** barra de poderes: tres tramos, en grados del arco */
const TRAMOS = [[-44, -16], [-13.5, 13.5], [16, 44]] as const;
/** punta de la barra con esa carga, en em desde el ancla del auto (mismas medidas que .h-arco) */
const punta = (nivel: number): [number, number] => { const v = Math.max(0, Math.min(2.999, nivel)), i = Math.floor(v), [a, b] = TRAMOS[i], t = ((a + (b - a) * (v - i)) * Math.PI) / 180; return [-9.5 + (190 + 200 * Math.sin(t)) * 0.05, -0.35 + (-118 + 200 * Math.cos(t)) * 0.05]; };
export const reloj = (t: number, dec = 1) => { if (!(t > 0) || !Number.isFinite(t)) t = 0; const f = 10 ** dec, n = Math.floor(t * f + 1e-6), m = Math.floor(n / (60 * f)), s = Math.floor(n / f) % 60; return `${m}:${s < 10 ? '0' : ''}${s}${dec ? ',' + String(n % f).padStart(dec, '0') : ''}`; };

/** Trampa ya activada que viene adelante. Se puede reusar el mismo objeto en cada cuadro. */
export interface PeligroHUD { nombre: string; /** metros hasta el impacto */ distancia: number; /** de ladoLibre(pista, detonable); null = no hay lugar: frenar */ lado: Lado | null }
const SALE = 'cubic-bezier(.16,1,.3,1)';
interface Aviso { tipo: TipoAviso; texto: string; puntos: number }
interface Fila { n: HTMLElement; b: HTMLElement; s: HTMLElement; puesto: number; fuera: boolean; nombre: string }

/** cartel de un lugar: cuánto dura y con cuántos segundos de anticipación sale para terminar de irse justo en su punto */
const DURA = 3900, SE_VA = 3.55;
export class Hud {
  private r: HTMLElement; private ancho = 1; private alto = 1; private em = 16; private ro: ResizeObserver;
  private n: Record<string, HTMLElement> = {}; private seg: { g: Element; e: SVGPathElement; n: SVGPathElement; b: SVGPathElement; v: number; nv: string }[] = []; private acc: Acciones; /** mapa de la carrera */ mapa: Minimapa;
  /** últimos valores pintados */
  private u: Record<string, number | string | boolean> = {};
  private filas = new Map<string, Fila>(); 
  private cola: Aviso[] = []; private anim: Animation | null = null; private tecla = TECLAS.teclado; private tactil = false; private disp: Dispositivo = 'teclado'; private pendiente = ''; private animPlaca: Animation | null = null; private durElim = 20;

  constructor(raiz: HTMLElement) {
    const r = this.r = document.createElement('div'); r.className = 'hud'; r.hidden = true;
    r.innerHTML = `<div class="h-peligro" data-n="peligro" hidden></div>
    <div class="h-auto" data-n="auto"><svg class="h-arco" viewBox="0 0 380 128">${TRAMOS.map(([a, b]) => `<g><g class="brillo">${`<path d="${arco(a, b)}"/>`.repeat(4)}</g><path class="halo" d="${arco(a, b)}"/><path class="f" d="${arco(a - 1.4, b + 1.4)}"/><path class="v" d="${arco(a, b)}"/><path class="e" pathLength="100" stroke-dashoffset="100" d="${arco(a, b)}"/><path class="n" pathLength="100" d="${arco(a, b)}"/></g>`).join('')}</svg>
      <div class="h-puesto"><svg class="flecha" data-n="flecha" viewBox="0 0 40 40"><path d="M20 4l16 18H26v14H14V22H4z"/></svg><b class="tr" data-n="puesto">1</b><i class="tr" data-n="total">/8</i></div><div class="h-vel"><b class="tr" data-n="vel">0</b><i class="tr">km/h</i></div><div class="h-vuelta tr" data-n="cajaVuelta">Vuelta <b data-n="vuelta">1/3</b></div>
      <div class="h-lista" data-n="lista" hidden><span class="tecla" data-n="teclaS">Q</span><b class="tr">SÚPER</b><span class="tr" data-n="superTxt">lista</span><i class="eco"></i></div><div class="h-activa" data-n="activa" hidden><i></i><b>¡SÚPER ACTIVADA!</b></div></div>
    <div class="h-riesgo" data-n="riesgo" hidden><svg viewBox="0 0 100 100"><path fill="#0c1218" d="M50-2L102 50 50 102-2 50z"/><path fill="#ffc23a" d="M50 5L95 50 50 95 5 50z"/><path fill="#0c1218" d="M43 22h14l-3 34h-8zM43.500 63h13v13h-13z"/></svg><div class="tx"><b data-n="riesgoT"></b><span><em data-n="riesgoD"></em> <i data-n="riesgoN"></i></span></div><svg class="mano" viewBox="0 0 100 100"><path class="l i" d="M34 6h15v88H4z"/><path class="l d" d="M66 6H51v88h45z"/><path class="x i" d="M18 44l22 26M40 44L18 70"/><path class="x d" d="M60 44l22 26M82 44L60 70"/><path class="x c" d="M36 40l28 30M64 40L36 70"/></svg></div>
    <div class="h-arriba"><div class="h-lugar" data-n="lugar"><div class="dib" data-n="lugarD"></div><b data-n="lugarT"></b><i data-n="lugarS"></i></div><div class="h-check" data-n="check"><i data-n="checkN"></i><span><em data-n="checkT"></em><b data-n="checkQ"></b></span></div></div>
    <div class="h-obj" data-n="obj" hidden><u class="tallo" data-n="tallo"></u><svg class="h-rombo" viewBox="0 0 100 100"><path class="onda o2" d="M50 4L96 50 50 96 4 50z"/><path class="onda" d="M50 4L96 50 50 96 4 50z"/><g class="cuerpo"><path class="r1" d="M50-4L104 50 50 104-4 50z"/><path class="r2" d="M50 3L97 50 50 97 3 50z"/><path class="r3" d="M50 11L89 50 50 89 11 50z"/><path class="ic" transform="translate(50 50) scale(.8) translate(-50 -50)" d="${ESTRELLA}"/></g></svg><div class="h-tag"><span class="tecla" data-n="tecla">E</span><span class="n"><b data-n="objNombre"></b><s class="queda" data-n="objQueda" hidden><em data-n="objBarra"></em></s></span></div></div>
    <canvas class="h-mapa" data-n="mapa"></canvas><div class="h-tabla" data-n="tabla"></div><div class="h-tiempo tr" data-n="tiempo">0:00,0</div>
    <div class="h-elim" data-n="elim" hidden><div class="caja"><i>Vuela el último</i><b data-n="elimN">20</b></div><div class="barra"><u data-n="elimB"></u></div></div><div class="h-ultimo tr" data-n="ultimo" hidden>¡VAS ÚLTIMO!</div>
    <div class="h-tramo" data-n="tramo" hidden><u data-n="tramoB"></u><span class="a tr">Largada</span><span class="b tr" data-n="tramoN"></span></div>
    <div class="h-contra" data-n="contra" hidden><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#fbf1dc"/><circle cx="50" cy="50" r="43" fill="#d8231a"/><path fill="#fbf1dc" d="M18 41h64v18H18z"/></svg><div><b class="tr">CONTRAMANO</b><i class="tr">Pegá la vuelta</i></div></div>
    <div class="h-aviso" data-n="aviso"><div><span></span><em></em></div></div><div class="h-placa" data-n="placa"><div class="um">ÚLTIMO MOMENTO</div><div class="tx"><b data-n="placaT"></b><i data-n="placaS"></i></div></div>
    <div class="h-ayuda" data-n="ayuda" hidden></div><div class="h-nombres" data-n="nombres"></div><div class="h-voz" data-n="voz" hidden><button data-n="vozB" tabindex="-1" aria-label="Micrófono"></button><p data-n="vozQ"></p></div><button class="h-espera" data-n="espera" tabindex="-1" hidden></button><div class="h-cuenta" data-n="cuenta"><b></b></div><div class="h-fin" data-n="fin" hidden><b></b></div>`;
    raiz.append(r); for (const e of r.querySelectorAll<HTMLElement>('[data-n]')) this.n[e.dataset.n!] = e; this.n.espera.addEventListener('click', () => this.alTocarEspera?.()); this.n.vozB.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.alTocarMicro?.(); });
    this.n.obj.addEventListener('pointerdown', (ev) => { ev.preventDefault(); if (this.u.objNivel) this.alTocarObjetivo?.(this.u.objNivel as 1 | 2); });
    this.seg = [...r.querySelectorAll('.h-arco>g')].map((g) => ({ g, e: g.querySelector('.e') as SVGPathElement, n: g.querySelector('.n') as SVGPathElement, b: g.querySelector('.brillo') as SVGPathElement, v: 0, nv: '' }));
    this.acc = new Acciones(this.n.auto, punta); this.acc.alLlegar = (v) => { this.seg[Math.min(2, Math.floor(v))].b.animate([{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 0.35, offset: 0.2 }, { opacity: 0.95, offset: 0.3 }, { opacity: 0 }], { duration: 750, easing: 'ease-out' }); this.alLlegar?.(v); }; this.mapa = new Minimapa(this.n.mapa as unknown as HTMLCanvasElement);
    this.ro = new ResizeObserver(() => { this.ancho = r.clientWidth || this.ancho; this.alto = r.clientHeight || this.alto; this.em = parseFloat(getComputedStyle(r).fontSize) || 16; this.u.ax = this.u.ox = NaN; this.medir(); }); this.ro.observe(r);
  }
  /** la pelotita de una acción llegó a la barra (0..3: por dónde va) */ alLlegar?: (nivel: number) => void;
  /** se completó una barra: 1, 2 o 3 */ alLlenar?: (n: number) => void;
  private medir() { this.acc.medir(this.em * 0.82, this.tactil); this.mapa.medir(this.em, this.tactil || this.alto < 480); }
  /** al tocar el rombo con el dedo: conectar a Controles.pedir */
  alTocarObjetivo?: (nivel: 1 | 2) => void;
  mostrar(b: boolean) { this.r.hidden = !b; this.acc.vaciar(); if (b) { if (this.pendiente) this.cambioDeRecorrido(this.pendiente); return; } this.n.fin.hidden = this.n.ayuda.hidden = true; this.r.classList.remove('termino'); this.cola.length = 0; this.anim?.cancel(); this.anim = null; for (const a of this.r.getAnimations({ subtree: true })) if (!(a instanceof CSSAnimation)) a.cancel(); }
  /** Antes de cada carrera: olvida la tabla y los valores pintados. */
  reiniciar() { this.peligro(null); this.esperando(null); this.nombres([]); this.acc.vaciar(); this.sLugar = NaN; this.espera.length = 0; this.arriba?.cancel(); this.pendiente = ''; this.n.ayuda.hidden = true; this.filas.clear(); this.n.tabla.textContent = ''; this.u = {}; this.cola.length = 0; this.durElim = 20; this.n.fin.hidden = true; this.r.classList.remove('termino'); }
  dispositivo(d: Dispositivo) { this.tecla = TECLAS[d]; this.tactil = d === 'tactil'; this.disp = d; this.u.objNivel = 0; this.u.ax = NaN; this.n.teclaS.textContent = TECLAS[d][1]; this.r.classList.toggle('tactil-si', this.tactil); this.medir(); if (!this.n.ayuda.hidden) this.pintarAyuda(); }

  private cambia(k: string, v: number | string | boolean) { if (this.u[k] === v) return false; this.u[k] = v; return true; }
  private texto(k: string, v: string) { if (this.cambia(k, v)) this.n[k].textContent = v; }
  private ver(k: string, b: boolean) { if (this.cambia('ver' + k, b)) this.n[k].hidden = !b; }

  /** `dt`: segundos reales desde el cuadro anterior */
  actualizar(e: EstadoHUD, dt = 1 / 60) {
    const N = this.n, u = this.u; this.acc.actualizar(e, dt, (this.ancho * (1 - e.autoX) - (this.tactil ? 150 : this.em * 15)) / (this.em * 0.82)); const carga = e.armada ? 0 : this.acc.nivel; /* apretada = gastada: la barra se vacía y el cartel se va en el acto (regla 205) */ // la dibujada: va detrás de la real lo que tarda la pelotita
    // ---- pegado al auto (medio píxel de precisión)
    const ax = Math.round(Math.min(this.tactil ? 0.57 : 0.8, Math.max(this.tactil ? 0.43 : 0.2, e.autoX)) * this.ancho * 2) / 2, ay = Math.round(Math.min(this.alto - this.em * (carga >= 2.99 && !e.superUsada ? 5.3 : 3.9), Math.max(this.alto * 0.4, e.autoY * this.alto)) * 2) / 2;
    if (ax !== u.ax || ay !== u.ay) { u.ax = ax; u.ay = ay; N.auto.style.transform = `translate3d(${ax}px,${ay}px,0)`; }
    for (let i = 0; i < 3; i++) {
      const s = this.seg[i], v = Math.round(Math.min(1, Math.max(0, carga - i)) * 100), ini = this.acc.nuevo > 0 ? Math.round(Math.min(1, Math.max(0, this.acc.nuevoDesde - i)) * 100) : v, nv = v > ini ? `0 ${ini} ${v - ini} 300` : '';
      if (nv !== s.nv) { s.nv = nv; s.n.style.visibility = nv ? 'visible' : 'hidden'; if (nv) { s.n.style.strokeDasharray = nv; s.n.style.stroke = this.acc.nuevoColor; } } if (nv) s.n.style.opacity = Math.min(1, this.acc.nuevo * 1.6).toFixed(2);
      if (v === s.v) continue;
      s.e.setAttribute('stroke-dashoffset', String(100 - v)); if ((v === 100) !== (s.v === 100)) { s.g.classList.toggle('llena', v === 100); s.g.classList.toggle('golpe', v === 100); if (v === 100) this.alLlenar?.(i + 1); } s.v = v;
    }
    const tres = carga >= 2.99 && !e.superUsada; if (this.cambia('tres', tres)) { N.auto.classList.toggle('tres', tres); N.lista.hidden = !tres; } { const ya = tres && !!e.agarra; if (this.cambia('superYa', ya)) N.lista.classList.toggle('ya', ya); } if (tres) this.texto('superTxt', e.agarra ? `agarrás a ${e.agarra}` : 'lista');
    const vel = Math.max(0, Math.round(e.velocidad)); if (this.cambia('velN', vel)) N.vel.textContent = String(vel);
    if (u.puestoN !== e.puesto) { const antes = u.puestoN as number | undefined; u.puestoN = e.puesto; N.puesto.textContent = String(e.puesto); if (antes !== undefined) this.cambioPuesto(e.puesto < antes); }
    if (this.cambia('totalN', e.total)) N.total.textContent = `/${e.total}`;
    if (this.cambia('libre', e.modo === 'libre')) this.r.classList.toggle('libre', e.modo === 'libre');
    const conVueltas = e.modo === 'carrera'; this.ver('cajaVuelta', conVueltas); if (conVueltas && (this.cambia('vn', e.vuelta) || u.vt !== e.vueltas)) { u.vt = e.vueltas; N.vuelta.textContent = `${Math.min(e.vuelta, e.vueltas)}/${e.vueltas}`; }
    if (this.cambia('decima', Math.floor(e.tiempo * 10))) N.tiempo.textContent = reloj(e.tiempo);
    // ---- objetivo
    const o = e.objetivo; this.ver('obj', !!o);
    if (o) {
      const sup = o.nivel === 2; if (this.cambia('objNivel', o.nivel)) { N.obj.classList.toggle('sup', sup); N.tecla.textContent = this.tecla[sup ? 1 : 0]; } this.texto('objNombre', o.nombre);
      // barra que se vacía: dorada = la puede ver venir, blanca y latiendo = el momento justo, roja = ya llega tarde
      const q = o.queda; this.ver('objQueda', q !== undefined); if (q !== undefined) { const b = Math.round(q * 40); if (this.cambia('objQ', b)) N.objBarra.style.transform = `scaleX(${b / 40})`; const tarde = !!o.tarde; if (this.cambia('objTarde', tarde)) N.obj.classList.toggle('tarde', tarde); } else if (this.cambia('objTarde', false)) N.obj.classList.remove('tarde'); { const j = sup || (q !== undefined && !!o.justo); if (this.cambia('objJusto', j)) N.obj.classList.toggle('justo', j); }
      // el cartel es chico y no cambia nunca de tamaño: flota a la misma altura sobre el lugar y un palito blanco baja hasta el punto. De cerca sube con él y deja libre la calle
      const m = this.em * 2.4, x = Math.round(Math.min(this.ancho - m, Math.max(m, o.x * this.ancho))), pie = Math.min(this.alto * 0.56, o.y * this.alto), y = Math.round(Math.min(this.alto * 0.44, Math.max(this.alto * (u.conRiesgo ? 0.36 : 0.3), pie - this.em * 5)));
      const ta = Math.max(Math.round(this.em * 1.6), Math.round((pie - y - this.em * 1.35) / 2) * 2); if (this.cambia('tallo', ta)) N.tallo.style.height = `${ta}px`;
      if (x !== u.ox || y !== u.oy) { u.ox = x; u.oy = y; N.obj.style.transform = `translate3d(${x}px,${y}px,0)`; const lim = this.tactil ? 0.46 : 0.6, izq = x > this.ancho * (u.izq ? lim - 0.05 : lim + 0.04); if (this.cambia('izq', izq)) N.obj.classList.toggle('izq', izq); }
    }
    this.tabla(e.posiciones);
    // ---- eliminación
    const el = e.modo === 'eliminacion'; this.ver('elim', el);
    if (el) {
      const c = Math.max(0, e.cuentaEliminacion), apuro = c < 5; if (c > this.durElim) this.durElim = c; if (this.cambia('apuro', apuro)) N.elim.classList.toggle('apuro', apuro);
      const k = apuro ? Math.ceil(c * 10) : Math.ceil(c) * 1000; if (this.cambia('elimK', k)) N.elimN.textContent = apuro ? (k / 10).toFixed(1).replace('.', ',') : String(Math.ceil(c));
      const b = Math.round((c / this.durElim) * 100); if (this.cambia('elimBar', b)) N.elimB.style.transform = `scaleX(${b / 100})`;
    }
    const pel = el && e.enPeligro; this.ver('peligro', pel); this.ver('ultimo', pel);
    // ---- tramo
    const tr = e.modo === 'tramo'; this.ver('tramo', tr); if (tr) { const p = Math.round(Math.min(1, Math.max(0, e.progreso)) * 200); if (this.cambia('tramoP', p)) { N.tramoB.style.transform = `scaleX(${p / 200})`; N.tramoN.textContent = `${Math.round(p / 2)} %`; } }
    this.ver('contra', e.contramano);
  }
  /** El botón de la SÚPER hizo caso: fogonazo en los bordes, el cartel revienta y se va. Aunque caiga un rato después, queda claro que ya está tirada. */
  superActivada() {
    const n = this.n.activa, r = this.r; n.hidden = false; for (const a of n.getAnimations({ subtree: true })) a.cancel(); r.classList.remove('fogon'); void r.offsetWidth; r.classList.add('fogon'); clearTimeout(this.tActiva);
    n.animate([{ opacity: 0, transform: 'translateX(-50%) scale(.5)', easing: SALE }, { opacity: 1, transform: 'translateX(-50%) scale(1.28)', offset: 0.1 }, { opacity: 1, transform: 'translateX(-50%) scale(1)', offset: 0.22 }, { opacity: 1, transform: 'translateX(-50%) scale(1)', offset: 0.78 }, { opacity: 0, transform: 'translateX(-50%) scale(1.35)' }], { duration: 1500, fill: 'forwards' });
    (n.firstElementChild as HTMLElement).animate([{ opacity: 1, transform: 'rotate(45deg) scale(.2)' }, { opacity: 0, transform: 'rotate(45deg) scale(2.6)' }], { duration: 620, easing: 'ease-out', fill: 'forwards' });
    this.tActiva = window.setTimeout(() => { n.hidden = true; r.classList.remove('fogon'); }, 1510);
  }
  private tActiva = 0;
  private cambioPuesto(gana: boolean) {
    const N = this.n, y = gana ? 40 : -40; N.puesto.animate([{ transform: `translateY(${y}%) scale(1.5)`, color: gana ? '#7cc8ea' : '#ff5a3c' }, { transform: 'none', color: gana ? '#7cc8ea' : '#ff5a3c', offset: 0.55 }, { transform: 'none' }], { duration: 620 });
    const f = N.flecha, giro = gana ? 'rotate(0)' : 'rotate(180deg)'; (f as any).style.fill = gana ? '#7cc8ea' : '#ff5a3c';
    f.animate([{ opacity: 1, transform: `translateY(${gana ? 45 : -45}%) ${giro}` }, { opacity: 1, transform: `translateY(0) ${giro}`, offset: 0.6 }, { opacity: 0, transform: `translateY(${gana ? -20 : 20}%) ${giro}` }], { duration: 900 });
  }
  private tabla(l: FilaPosicion[]) {
    for (let i = 0; i < l.length; i++) {
      const p = l[i]; let f = this.filas.get(p.id);
      if (!f) { const n = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); n.append(b, s); if (p.jugador) n.className = 'yo'; this.n.tabla.append(n); this.filas.set(p.id, (f = { n, b, s, puesto: -1, fuera: false, nombre: '' })); }
      if (f.nombre !== p.nombre) { f.nombre = p.nombre; f.s.textContent = p.nombre; }
      if (f.puesto !== p.puesto) { f.puesto = p.puesto; f.b.textContent = String(p.puesto); f.n.style.transform = `translateY(${(p.puesto - 1) * 106}%)`; }
      if (f.fuera !== p.eliminado) { f.fuera = p.eliminado; f.n.classList.toggle('fuera', p.eliminado); }
    }
  }

  /** Carteles grandes, arriba. Lo que da energía (derrape, rebufo, salto…) va aparte, al lado del auto: `acciones.ts`. */
  aviso(tipo: TipoAviso, texto: string, puntos = 0) {
    if (this.r.hidden) return;
    const a = { tipo, texto, puntos }; if (tipo === 'super' || tipo === 'destruido' || tipo === 'eliminado') this.cola.unshift(a); else this.cola.push(a);
    if (this.cola.length > 3) this.cola.length = 3; if (this.anim) this.anim.playbackRate = 2.2; else this.siguiente();
  }
  private siguiente() {
    const a = this.cola.shift(); if (!a) { this.anim = null; return; } const n = this.n.aviso, d = n.firstElementChild!; n.className = `h-aviso ${ESTILO[a.tipo]}`;
    d.children[0].textContent = a.texto; const p = d.children[1] as HTMLElement; p.hidden = !a.puntos; p.textContent = a.puntos ? `+${a.puntos}` : '';
    this.anim = n.animate([{ opacity: 0, transform: 'scale(2.1)', easing: SALE }, { opacity: 1, transform: 'scale(.95)', offset: 0.09 }, { opacity: 1, transform: 'scale(1)', offset: 0.15 }, { opacity: 1, transform: 'scale(1.03)', offset: 0.86 }, { opacity: 0, transform: 'translateX(9%) scale(1.03)' }], { duration: a.tipo === 'super' ? 1900 : 1350 });
    if (this.cola.length) this.anim.playbackRate = 1.7; this.anim.onfinish = () => this.siguiente();
  }
  /** Placa de noticiero a todo el ancho. Si el HUD está oculto (cinemática), sale al volver. */
  cambioDeRecorrido(nombre: string) {
    if (this.r.hidden) { this.pendiente = nombre; return; } this.pendiente = '';
    if (this.cambia('placa', nombre)) { this.n.placaT.textContent = 'CAMBIO DE RECORRIDO'; this.n.placaS.textContent = /^por /i.test(nombre) ? `Ahora se corre p${nombre.slice(1)}` : `Ahora se corre por: ${nombre}`; }
    const cl = this.r.classList; cl.add('con-placa'); this.animPlaca?.cancel(); const an = this.animPlaca = this.n.placa.animate([{ transform: 'translateX(-105%)', easing: SALE }, { transform: 'none', offset: 0.13 }, { transform: 'none', offset: 0.87, easing: 'cubic-bezier(.7,0,.84,0)' }, { transform: 'translateX(105%)' }], { duration: 1950 });
    an.onfinish = an.oncancel = () => { if (this.animPlaca === an) { this.animPlaca = null; cl.remove('con-placa'); } };
  }
  /** 3, 2, 1 y 0 = ¡LARGARON! */
  cuentaRegresiva(n: number) {
    if (n === 3 && !guardado.progreso.vioAyuda) this.ayuda();
    const c = this.n.cuenta; c.classList.toggle('va', n <= 0); c.firstElementChild!.textContent = n > 0 ? String(n) : '¡LARGARON!'; for (const a of c.getAnimations()) a.cancel();
    c.animate(n > 0 ? [{ opacity: 0, transform: 'scale(2.4)', easing: SALE }, { opacity: 1, transform: 'scale(1)', offset: 0.18 }, { opacity: 1, transform: 'scale(.94)', offset: 0.8 }, { opacity: 0, transform: 'scale(.6)' }] : [{ opacity: 0, transform: 'translateX(-60%)', easing: SALE }, { opacity: 1, transform: 'none', offset: 0.12 }, { opacity: 1, transform: 'translateX(1.5%)', offset: 0.75 }, { opacity: 0, transform: 'translateX(70%)' }], { duration: n > 0 ? 960 : 1300 });
  }
  // ---------- lugares emblemáticos
  private paradas: { s: number; id: string; nombre: string; detalle: string; /** entrada propia sobre una ruta que abre una SÚPER: ahí manda ésta y no la de la calle */ por: Map<string, number>; /** todavía no salió en esta vuelta */ listo: boolean }[] = []; private pista: Pista | null = null; private velLugar = 45; private largo = 1; private sLugar = NaN; private rutaLugar = ''; private sRuta = 0;
  /** Una vez por carrera, con la pista de la carrera: deja listos los carteles de lugares. */
  prepararLugares(pista: Pista) { void document.fonts?.load('900 40px "Sansita Swashed"', 'Ñandú'); this.pista = pista; this.largo = pista.largo; this.sLugar = NaN; this.paradas = (LUGARES[pista.def.id] ?? []).map((l) => ({ s: pista.sDe(...l.entrada), id: l.id, nombre: l.nombre, detalle: l.detalle, por: new Map(Object.entries(l.porRuta ?? {}).map(([r, p]) => [r, pista.carril(r).sDe(p[0], p[1])])), listo: true })); }
  /** En cada cuadro, con el sPrincipal del jugador (y su ruta, metros sobre ella y velocidad): el cartel sale con el tiempo justo para irse cuando el lugar ya se ve de frente. */
  pasarPor(sPrincipal: number, ruta = 'principal', s = 0, vel = 45) {
    this.velLugar = Math.max(24, vel);
    const b = this.rutaLugar === ruta ? this.sRuta : NaN; this.rutaLugar = ruta; this.sRuta = s; if (s - b > 0 && s - b < 120) for (const p of this.paradas) { const e = p.por.get(ruta); if (e !== undefined && e > b && e <= s) { this.sLugar = sPrincipal; this.lugar(p.nombre, p.detalle, p.id); return; } }
    this.sLugar = sPrincipal; const L = this.largo, antes = this.velLugar * SE_VA; for (const p of this.paradas) { const falta = (((p.s - sPrincipal) % L) + L) % L; if (falta > antes) { if (falta > antes + 60) p.listo = true; } else if (p.listo) { p.listo = false; if (falta > this.velLugar && !p.por.has(ruta) && this.pasa(p.s, ruta, s)) { this.lugar(p.nombre, p.detalle, p.id, p.s); return; } } }
  }
  /** Regla 207: el cartel sale sólo si por donde va de verdad se llega al lugar. Sin eso, en la calle que abrió una SÚPER salían los de la calle vieja. */
  private pasa(sLugar: number, ruta: string, s: number) { return !this.pista || this.pista.falta({ ruta, s, sPrincipal: this.sLugar }, undefined, sLugar) < 1e5; }
  /** Texto suelto arriba al medio, unos segundos, sin caja: no tapa la ruta. Si justo hay un puesto de control, espera su turno. pasarPor() lo llama solo. */
  private simple = new URLSearchParams(location.search).get('cartel') === 'simple'; // ?cartel=simple: dibujo y texto, sin emblema. Queda hasta que Gustavo elija
  lugar(nombre: string, detalle = '', id = '', seVa = NaN) { /* si tuvo que esperar a un checkpoint dura lo que queda, o no sale: nunca tapa el lugar */ const falta = () => { if (Number.isNaN(seVa)) return 4200; const L = this.largo, d = (((seVa - this.sLugar) % L) + L) % L; return d > L / 2 ? 0 : Math.min(DURA, (d / this.velLugar) * 1100); }; this.turno(this.n.lugar, falta, () => { this.n.lugar.classList.toggle('emblema', !this.simple); this.n.lugarD.innerHTML = this.simple ? silueta(id) : emblema(id, nombre, detalle); if (!this.simple) ajustar(this.n.lugarD.firstElementChild as SVGSVGElement); this.n.lugar.dataset.l = id; this.n.lugarT.textContent = nombre; this.n.lugarS.textContent = detalle; }); }
  /** Pasaste uno de los seis puntos de control (en la pista no se ven): cuánto le llevás al segundo, o cuánto te lleva el que tenés adelante. */
  checkpoint(k: Checkpoint) {
    const seg = k.dif < 60 ? `${k.dif.toFixed(1).replace('.', ',')} s` : reloj(k.dif, 0);
    this.turno(this.n.check, 3600, () => { this.n.checkN.textContent = `CHECKPOINT ${k.n} DE ${k.total}`; this.n.checkT.textContent = (k.primero ? '+' : '−') + seg; this.n.checkQ.textContent = `${k.primero ? 'adelante de' : 'atrás de'} ${k.nombre}`; this.n.check.classList.toggle('gana', k.primero); }, true);
  }
  private arriba: Animation | null = null; private espera: (() => void)[] = [];
  /** de a un texto por vez; `ya`: pasa adelante del que esté esperando */
  private turno(n: HTMLElement, dura: number | (() => number), llenar: () => void, ya = false) {
    if (this.r.hidden) return; const sale = () => {
      const ms = typeof dura === 'number' ? dura : dura(); if (ms < 1500) { const q = this.espera.shift(); if (q) q(); else this.r.classList.remove('con-arriba', 'con-lugar'); return; } llenar(); this.r.classList.add('con-arriba'); this.r.classList.toggle('con-lugar', n === this.n.lugar); const an = (this.arriba = n.animate([{ opacity: 0, transform: 'translateY(-1.6em) scale(.94)', easing: SALE }, { opacity: 1, transform: 'none', offset: 0.1 }, { opacity: 1, transform: 'none', offset: 0.88 }, { opacity: 0, transform: 'translateY(-.5em)' }], { duration: ms }));
      an.onfinish = an.oncancel = () => { if (this.arriba !== an) return; this.arriba = null; const q = this.espera.shift(); if (q) q(); else this.r.classList.remove('con-arriba', 'con-lugar'); };
    };
    if (!this.arriba) sale(); else { if (ya) this.espera.unshift(sale); else this.espera.push(sale); this.espera.length = Math.min(2, this.espera.length); }
  }
  /** Peligro adelante. Llamar en cada cuadro con la trampa activada más cercana (hasta ~400 m), o null si no hay. */
  peligro(p: PeligroHUD | null) {
    const N = this.n, si = !!p && p.distancia > 0; this.ver('riesgo', si); if (this.cambia('conRiesgo', si)) this.r.classList.toggle('con-riesgo', si); if (!si) return;
    if (this.cambia('riesgoL', p.lado ?? 'no')) { N.riesgo.dataset.l = p.lado ?? 'no'; N.riesgoT.textContent = p.lado === null ? '¡FRENÁ!' : p.lado === 'ambos' ? 'COSTADOS LIBRES' : `${p.lado.toUpperCase()} LIBRE`; }
    this.texto('riesgoN', p.nombre); const d = Math.max(10, Math.round(p.distancia / 10) * 10); if (this.cambia('riesgoM', d)) N.riesgoD.textContent = `${d} m`; if (this.cambia('riesgoYa', d < 150)) N.riesgo.classList.toggle('ya', d < 150);
  }
  private pintarAyuda() {
    const g = this.disp === 'gamepad', l: [string[], string][] = [[g ? ['RT', 'LT'] : ['W', 'S'], 'Acelerar y frenar'], [g ? ['Palanca'] : ['A', 'D'], 'Doblar'], [g ? ['A'] : ['Espacio'], 'Derrapar: junta energía'], [g ? ['B'] : ['C'], 'Mirar atrás'], [[this.tecla[0]], 'Detonar: gasta una carga'], [[this.tecla[1]], 'SÚPER: gasta las tres']];
    this.n.ayuda.innerHTML = this.tactil ? '<p>Deslizá a un costado para doblar. Derrapando juntás energía.</p><p>Cuando aparezca un rombo, tocalo y volá todo.</p>' : l.map(([k, t]) => `<p><span>${k.map((x) => `<kbd>${x}</kbd>`).join('')}</span>${t}</p>`).join('');
  }
  /** Ayuda de controles. Sale sola en la primera carrera, durante la cuenta y unos segundos más. */
  ayuda() {
    this.pintarAyuda(); const a = this.n.ayuda; a.hidden = false; guardado.cambiarProgreso({ vioAyuda: true });
    a.animate([{ opacity: 0 }, { opacity: 1, offset: 0.04 }, { opacity: 1, offset: 0.95 }, { opacity: 0 }], { duration: this.tactil ? 6500 : 10000 }).onfinish = () => { a.hidden = true; };
  }
  /** Franja del final. Queda puesta hasta mostrar(false) o reiniciar(). */
  fin(puesto: number, eliminado = false) {
    const f = this.n.fin; f.classList.toggle('gano', puesto === 1 && !eliminado); f.firstElementChild!.textContent = eliminado ? 'ELIMINADO' : puesto === 1 ? '¡GANASTE!' : `LLEGASTE ${puesto}°`; f.hidden = false; this.r.classList.add('termino'); this.acc.vaciar();
    f.animate([{ transform: 'translateX(-100%) skewY(-3deg)' }, { transform: 'skewY(-3deg)' }], { duration: 480, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
  /** saca la franja del final para mirar a los que siguen corriendo */
  soltarFin() { this.n.fin.hidden = true; }
  /** en línea: qué se está esperando (null = nada). Al tocarlo se abre el menú */
  esperando(texto: string | null) { const e = this.n.espera; e.hidden = !texto; if (texto) e.textContent = texto; }
  alTocarEspera?: () => void; alTocarMicro?: () => void;
  /** en línea: mi micrófono y quiénes están hablando. null = sin voz */
  voz(v: { abierto: boolean; hablo: boolean; quienes: readonly string[]; aviso?: string } | null) {
    const N = this.n; N.voz.hidden = !v; if (!v) return; const k = `${v.abierto}${this.disp}`; if (this.vozK !== k) { this.vozK = k; N.vozB.innerHTML = `${MICRO(!v.abierto)}<kbd>${{ teclado: 'M', gamepad: '↑', tactil: '' }[this.disp]}</kbd>`; N.vozB.classList.toggle('si', v.abierto); }
    N.vozB.classList.toggle('habla', v.hablo); const t = v.aviso || v.quienes.join(', '); if (N.vozQ.textContent !== t) N.vozQ.textContent = t;
  }
  private vozK = '';
  /** en línea: nombre de cada persona arriba de su auto (x, y en 0..1; `d` en metros) */
  nombres(l: readonly { nombre: string; x: number; y: number; d: number }[]) {
    const c = this.n.nombres; while (c.children.length < l.length) c.append(document.createElement('b'));
    for (let i = 0; i < c.children.length; i++) { const e = c.children[i] as HTMLElement, m = l[i]; if (!m) { if (e.style.opacity !== '0') e.style.opacity = '0'; continue; } if (e.textContent !== m.nombre) e.textContent = m.nombre; e.style.opacity = String(Math.min(1, (170 - m.d) / 50)); e.style.transform = `translate(${(m.x * this.ancho).toFixed(1)}px,${(m.y * this.alto).toFixed(1)}px) translate(-50%,-100%) scale(${Math.max(0.62, Math.min(1.1, 1.15 - m.d / 190)).toFixed(3)})`; }
  }
  liberar() { this.ro.disconnect(); this.r.remove(); }
}

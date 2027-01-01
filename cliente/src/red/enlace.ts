// Une la red con la carrera: reloj común, autos de los demás, trampas, llegadas y quién maneja a los rivales de la máquina.
// Sin THREE ni DOM: `herramientas/prueba-enlace.mjs` corre carreras enteras entre varias máquinas en Node.
import { PilotoIA } from '../autos/ia.ts';
import { AUTOS, autoPorId } from '../autos/catalogo.ts';
import { autosRivales, CUENTA, type Corredor, type LogicaCarrera, type Orden } from '../carrera/logica.ts';
import type { DefAuto, EstadoAuto, FilaPosicion, ResultadoCarrera } from '../nucleo/tipos.ts';
import type { DetonacionRed, FilaResultado, MuestraRed, Preparacion, Red } from './red.ts';

/** sin noticias de un auto por más de esto (ms) no se lo choca: está cortado */
const MUDO = 1500;
export interface GanchosEnlace {
  /** cartel de estado (null = sacarlo) */ estado?(texto: string | null): void;
  /** el servidor cerró la carrera: resultados definitivos */ resultados?(r: ResultadoCarrera): void;
}

export class Enlace {
  red: Red; prep: Preparacion; L!: LogicaCarrera; porSlot: Corredor[] = []; resultado: ResultadoCarrera | null = null; ganchos: GanchosEnlace = {};
  /** poniéndose al día al volver a una carrera empezada: sin carteles ni sonidos */ alDia = false;
  private bajas: (() => void)[] = []; private slotDe = new Map<Corredor, number>(); private envio: MuestraRed[] = []; private atrasadas: DetonacionRed[] = []; private vistas = new Set<string>(); private armada = false; private cierre = 0; private cartel: string | null = null; private aviso = { texto: '', hasta: 0 }; private listoLargar: (() => void) | null = null; private muerto = false;
  constructor(red: Red, prep: Preparacion) {
    this.red = red; this.prep = prep; this.cierre = prep.cierraEn ?? 0; for (const d of prep.detonaciones ?? []) this.atrasadas.push(d);
    this.bajas = [
      red.en('largada', () => this.listoLargar?.()),
      red.en('detonacion', (d) => (this.armada ? this.disparo(d) : this.atrasadas.push(d))),
      red.en('rearmada', ({ id }) => { if (this.armada) this.L.volverAArmar(id); else this.atrasadas = this.atrasadas.filter((d) => d.id !== id); }),
      red.en('destrozo', ({ slot, autor }) => { const v = this.porSlot[slot], a = this.porSlot[autor]; if (this.armada && v && a) this.L.acreditar(a, v); }),
      red.en('eliminado', (m) => { const c = this.porSlot[m.slot]; if (this.armada && c) this.L.quedoAfuera(c, m.puesto, m.quedan, m.proxima ? (m.proxima - red.ahora()) / 1000 : 0); }),
      red.en('llegada', (m) => { const c = this.porSlot[m.slot]; if (this.armada && c) this.L.llego(c, m.tiempo / 1000); }),
      red.en('cierre', ({ en }) => { this.cierre = en; }),
      red.en('abandono', ({ slot }) => { const c = this.porSlot[slot]; if (this.armada && c) this.L.seFue(c); }),
      red.en('caida', ({ slot }) => { const c = this.porSlot[slot]; if (c && !c.jugador && !c.eliminado && !c.termino) this.decir(`${c.nombre} se quedó sin señal`); }),
      red.en('regreso', ({ slot }) => { const c = this.porSlot[slot]; if (c && !c.jugador) this.decir(`${c.nombre} volvió`); }),
      red.en('anfitrion', () => this.repartirBots()),
      red.en('sala', () => this.repartirBots()), // al que se le cortó mientras cargaba no le llegó el cambio: se entera por el estado de la sala
      // se cortó y volvió con la carrera en marcha: sólo se aplica lo que pasó mientras tanto
      red.en('preparar', (p) => { if (p.reanudado && this.armada && p.semilla === this.prep.semilla) this.ponerAlDia(p); }),
      red.en('resultados', ({ filas }) => { this.resultado = this.armar(filas); this.ganchos.resultados?.(this.resultado); }),
    ];
  }
  liberar() { this.muerto = true; for (const f of this.bajas) f(); this.bajas = []; this.listoLargar?.(); }
  private decir(texto: string) { this.aviso = { texto, hasta: performance.now() + 3500 }; }
  get miSlot() { return this.prep.slot; }

  /** Arma la grilla igual en todas las máquinas. */
  poblar(L: LogicaCarrera, miDef: DefAuto) {
    this.L = L; L.meta = this.prep.meta || Infinity; L.arbitro = (id, c, orden) => { const s = this.slotDe.get(c); if (s !== undefined) this.red.detonar(id, c.energia, s, orden ? this.slotDe.get(orden.blanco) : undefined, orden?.destino); };
    // los rivales de la máquina vienen preparados contra el mejor auto que eligió una persona (la misma cuenta que el servidor)
    const suyos = this.prep.autos.filter((a) => !a.bot).map((a) => AUTOS.find((x) => x.id === a.auto) ?? AUTOS[0]), vara = suyos.reduce((a, b) => (b.velMax > a.velMax ? b : a), suyos[0] ?? AUTOS[0]), preparados = autosRivales(AUTOS, vara, 7);
    for (const a of this.prep.autos) {
      const mio = a.slot === this.prep.slot, def = mio ? miDef : a.bot ? preparados.find((x) => x.id === a.auto) ?? autoPorId(a.auto) : autoPorId(a.auto);
      const c = L.agregar(a.id, mio ? 'Vos' : a.nombre, def, a.color, null, mio, Math.max(0, this.prep.grilla.indexOf(a.slot)), !mio); c.bot = a.bot; this.porSlot[a.slot] = c; this.slotDe.set(c, a.slot); this.envio.push({ slot: a.slot, estado: c.e, progreso: 0, energia: 0 });
      (c.e as { auto?: DefAuto }).auto = def; // la IA mide su ritmo contra este auto
    }
    this.repartirBots();
  }
  /** El anfitrión maneja a los rivales de la máquina; si cambia, los toma el nuevo desde donde estaban. */
  private repartirBots() {
    if (!this.L) return; const yo = this.red.soyAnfitrion; let k = 0;
    for (const a of this.prep.autos) { if (!a.bot) continue; const c = this.porSlot[a.slot], i = k++; if (yo === !c.remoto) continue;
      if (yo) { const u = this.red.ultimaDe(a.slot); if (u) { this.red.estadoDe(a.slot, c.e); c.energia = u.energia; c.sPrev = c.e.sPrincipal; c.progreso = u.progreso; } c.fantasma = false; c.caido = c.e.destruido > 0; const d = this.prep.config.dificultad; c.ia = new PilotoIA(c.def, Math.max(0.05, Math.min(1, d + (0.5 - i / 7) * 0.2)), (this.prep.semilla % 1e6) + i); if (c.superUsada) c.ia.superVista = true; }
      else c.ia = null;
      c.remoto = !yo; }
    this.referencias();
  }
  /** cada rival de la máquina corre midiéndose con una persona distinta: hay pelea para todos, no sólo para el anfitrión */
  private referencias() {
    const g = this.L.corredores.filter((c) => (c.jugador || (c.remoto && !c.bot)) && !c.eliminado && !c.termino && !c.fantasma), l = g.length ? g : this.L.corredores.filter((c) => !c.bot && !c.eliminado); let k = 0;
    for (const c of this.L.corredores) if (c.ia instanceof PilotoIA && c.bot) { const r = l[k++ % Math.max(1, l.length)]; if (r) c.ia.referencia = r.e; }
  }

  /** Avisa que esta máquina ya cargó y espera la largada. Falso si la carrera se canceló. */
  async esperarLargada(): Promise<boolean> { this.red.cargado(); if (!this.red.largadaEn) await new Promise<void>((ok) => { this.listoLargar = ok; }); return !this.muerto; }
  /** Arranca. Si la carrera ya estaba en marcha, entra donde va. */
  largar() {
    const L = this.L; L.largar(); this.armada = true; const R = this.reloj(), tarde = R > CUENTA + 0.5;
    if (tarde) { L.fase = 'corriendo'; L.reloj = R; L.tiempo = R - CUENTA; } else L.reloj = Math.max(0, R);
    if (this.prep.reanudado || tarde) this.ponerAlDia({ ...this.prep, detonaciones: this.atrasadas }); else for (const d of this.atrasadas) this.disparo(d); this.atrasadas = [];
  }
  /** segundos desde que empezó la cuenta, según el servidor */
  private reloj() { return CUENTA + (this.red.ahora() - this.red.largadaEn) / 1000; }
  /** Segundos que tiene que avanzar la carrera en este cuadro para ir con el reloj de todos. */
  paso(dtReal: number) {
    if (this.L.fase === 'espera') return 0; const falta = this.reloj() - (this.L.reloj + dtReal);
    if (falta > 0.05) return Math.min(60, dtReal + falta); // máquina lenta o pestaña dormida: se pone al día
    return Math.max(0, dtReal + (falta < -0.25 ? falta : Math.max(-0.003, Math.min(0.003, falta * 0.08))));
  }

  /** Antes de cada paso: los autos de los demás, donde están ahora. */
  traer() {
    const L = this.L; let cambio = false;
    for (const [c, s] of this.slotDe) {
      if (!c.remoto || c.eliminado) continue; const roto = c.e.destruido > 0, mudo = this.red.edadDe(s) > MUDO && L.fase !== 'cuenta'; if (mudo !== !!c.fantasma) { c.fantasma = mudo; cambio = true; }
      if (!this.red.estadoDe(s, c.e)) continue; const u = this.red.ultimaDe(s)!; c.energia = u.energia; if (mudo) c.e.vx = c.e.vz = 0;
      if (Math.abs(u.progreso - c.progreso) > 40) { c.progreso = u.progreso; c.sPrev = c.e.sPrincipal; while (c.vuelta * L.pista.largo <= c.progreso) c.vuelta++; } // perdió el hilo (corte largo): manda el servidor
      const ahora = c.e.destruido > 0; if (ahora && !c.caido) { c.caido = true; L.sal.destruido?.(c); } else if (!ahora && c.caido && roto) { c.caido = false; L.sal.reaparecio?.(c); }
    }
    if (cambio || (this.revisa = (this.revisa + 1) % 120) === 0) this.referencias();
    // cartel de abajo
    const t = this.textoEstado(); if (t !== this.cartel) { this.cartel = t; this.ganchos.estado?.(t); }
  }
  private revisa = 0;
  /** Después de cada paso: lo que maneja esta máquina. */
  mandar(oculta = false) {
    const l: MuestraRed[] = []; for (const m of this.envio) { const c = this.porSlot[m.slot]; if (c.remoto || (c.eliminado && !c.jugador) || (oculta && c.bot && this.hayOtro())) continue; m.progreso = c.progreso; m.energia = c.energia; m.estado = c.e; l.push(m); }
    this.red.enviarEstados(l);
  }
  private hayOtro() { return !!this.red.sala && this.red.sala.jugadores.some((j) => j.id !== this.red.id && j.conectado); }
  private textoEstado(): string | null {
    if (this.red.estado === 'reconectando') return 'Se cortó la conexión. Volviendo…'; if (performance.now() < this.aviso.hasta) return this.aviso.texto;
    const j = this.L.jugador; if (this.L.fase !== 'fin' || this.resultado) { return this.cierre && !j.termino && !j.eliminado && !this.resultado ? `La carrera cierra en ${Math.max(0, Math.ceil((this.cierre - this.red.ahora()) / 1000))}` : null; }
    const n = this.L.corredores.filter((c) => !c.bot && !c.jugador && !c.termino && !c.eliminado).length; if (!n) return null; const s = this.cierre ? Math.max(0, Math.ceil((this.cierre - this.red.ahora()) / 1000)) : 0;
    return `${n === 1 ? 'Falta que llegue uno' : `Faltan llegar ${n}`}${s && this.prep.config.modo !== 'eliminacion' ? ` · ${s}` : ''}`;
  }

  private disparo(d: DetonacionRed) {
    const clave = `${d.id}/${d.t}`; if (this.vistas.has(clave)) return; this.vistas.add(clave);
    const c = this.porSlot[d.slot] ?? null, b = d.blanco === undefined ? null : this.porSlot[d.blanco], orden: Orden | null = b && d.destino ? { blanco: b, destino: d.destino } : null; this.L.confirmar(d.id, c, d.energia, orden, d.vez);
  }
  /** Aplica de corrido todo lo que pasó sin que esta máquina lo viera. `avanzar` mueve también los dibujos. */
  avanzar: ((seg: number) => void) | null = null;
  private ponerAlDia(p: Preparacion) {
    const L = this.L, hoy = this.red.ahora(), nuevas = (p.detonaciones ?? []).filter((d) => !this.vistas.has(`${d.id}/${d.t}`)).sort((a, b) => a.t - b.t); this.alDia = true;
    try {
      for (const a of p.abandonos ?? []) { const c = this.porSlot[a]; if (c) L.seFue(c); }
      for (const e of p.eliminados ?? []) { const c = this.porSlot[e.slot]; if (c) L.quedoAfuera(c, e.puesto, 9, 0); }
      for (const l of p.llegadas ?? []) { const c = this.porSlot[l.slot]; if (c) L.llego(c, l.tiempo / 1000); }
      if (p.proxElim) L.proximaElim = Math.max(0, (p.proxElim - hoy) / 1000); if (p.cierraEn) this.cierre = p.cierraEn;
      const yo = L.jugador, u = this.red.ultimaDe(this.prep.slot); if (p.reanudado && !this.vuelto && this.prep.reanudado && u) { Object.assign(yo.e, u.estado, { destruido: 0 }); yo.progreso = u.progreso; yo.sPrev = yo.e.sPrincipal; yo.energia = u.energia; if (isFinite(L.meta)) while (L.pista.def.cerrado && yo.vuelta * L.pista.largo <= yo.progreso) yo.vuelta++; } this.vuelto = true;
      const inv = yo.e.invulnerable; yo.e.invulnerable = 99; let t = nuevas.length ? nuevas[0].t : hoy;
      for (const d of nuevas) { if (d.t > t) this.correr(Math.min(12, (d.t - t) / 1000)); t = d.t; this.disparo(d); }
      if (nuevas.length) this.correr(Math.min(20, (hoy - t) / 1000)); yo.e.invulnerable = Math.max(inv, 2.5);
    } finally { this.alDia = false; }
  }
  private vuelto = false;
  private correr(seg: number) { for (let t = 0; t < seg; t += 0.05) { this.L.adelantarTrampas(0.05); this.avanzar?.(0.05); } }

  /** el orden definitivo es el del servidor */
  private armar(filas: FilaResultado[]): ResultadoCarrera {
    const L = this.L, j = L.jugador, pr = new Map(this.prep.autos.map((a) => [a.slot, a])), prom = Math.max(...filas.map((f) => f.distancia), 1) / Math.max(1, L.tiempo);
    const l: FilaPosicion[] = filas.map((f) => { const c = this.porSlot[f.slot], a = pr.get(f.slot)!; return { id: f.id, nombre: c?.nombre ?? f.nombre, puesto: f.puesto, jugador: !!c?.jugador, eliminado: f.eliminado || f.abandono, abandono: f.abandono || undefined, piloto: a.bot ? undefined : a.piloto, distancia: f.distancia, tiempo: f.tiempo !== null ? f.tiempo / 1000 : f.eliminado || f.abandono || !isFinite(L.meta) ? 0 : L.tiempo + Math.max(0.1, (L.meta - f.distancia) / prom) }; });
    const p = l.find((f) => f.jugador)?.puesto ?? j.puesto; return { config: L.cfg, filas: l, puesto: p, creditos: [1000, 700, 500, 350, 250, 150, 100, 50][p - 1] + j.destrozos * 75, destrozos: j.destrozos, mejorVuelta: j.mejorVuelta };
  }
  /** la persona que conviene mirar cuando uno ya terminó */
  aQuienMirar(): { c: Corredor; e: EstadoAuto } | null { const v = this.L.corredores.filter((c) => !c.eliminado && !c.termino && !c.fantasma), p = v.filter((c) => !c.bot), c = (p.length ? p : v).sort((a, b) => a.puesto - b.puesto)[0]; return c ? { c, e: c.e } : null; }
}

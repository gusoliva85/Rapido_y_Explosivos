import { Oidos } from '../datos/sonido';
import * as THREE from 'three';
import { crearMundo, type Mundo } from '../mundo/mundo'; // primero: ajusta la niebla de THREE para todos los materiales
import { Rejas, SALIDA } from '../mundo/reserva';
import { Puertas } from '../efectos/puertas';
import { barricadas, PUERTAS } from '../datos/puertas';
import type { AutoVisual, ConfigCarrera, Contexto, Detonable, EstadoHUD, ResultadoCarrera } from '../nucleo/tipos';
import { Pista } from '../nucleo/pista';
import { CIRCUITOS } from '../datos/circuitos';
import { AUTOS, autoPorId, kmhVisible } from '../autos/catalogo';
import { ambienteAutos, crearAutoVisual } from '../autos/visual';
import { PilotoIA, prepararLineas } from '../autos/ia';
import { crearEspectaculo, type Espectaculo } from '../efectos/espectaculo';
import { crearPost, type Post } from '../efectos/post';
import type { Hud, PeligroHUD } from '../interfaz/hud';
import { ladoLibre } from '../interfaz/lugares';
import type { Controles, Lectura } from '../interfaz/controles';
import { CajaCambios, motorDe, type Audio } from '../audio/audio';
import { CamaraCarrera, type PlanoSuper } from './camara';
import { PLANOS } from '../datos/planos';
import { estadoTren } from '../mundo/nueve/trenvivo';
import { Podio, precargarPodio } from './podio';
import { cargarPilotos } from '../pilotos/piloto';
import { fisicaArcade } from './fisica-arcade';
import { ponerManejo } from '../autos/fisica';
import { guardado } from '../interfaz/guardado';
import { autosRivales, ENERGIA_MAX, LogicaCarrera, type Corredor } from './logica';
import type { Enlace } from '../red/enlace';

const RIVALES = ['Tano', 'La Colo', 'Chelo', 'Pipa', 'Negra Sosa', 'Turco', 'Rulo', 'Mirta', 'Cachito', 'La Rusa'];
const VACIA = { acelerar: 0, frenar: 0, direccion: 0, derrape: false };

export class Partida {
  logica!: LogicaCarrera; pista!: Pista; cfg: ConfigCarrera; pausada = false; terminada = false; escala = 1; pilotoAutomatico = false;
  private ctx: Contexto; private hud: Hud; private con: Controles; private audio: Audio; private alTerminar: (r: ResultadoCarrera) => void;
  private mundo!: Mundo; private fx!: Espectaculo; post!: Post; private cam: CamaraCarrera; private vis = new Map<Corredor, AutoVisual>();
  private cajas = new Map<Corredor, CajaCambios>(); private raspon = 0; private lento = 0; private tFin = 0; private cine: { p: PlanoSuper; t: number } | null = null; private proy = new THREE.Vector3(); private puestoAnt = 0; private ia!: PilotoIA; private tRap = 0; private alerta = false; private estados: Corredor['e'][] = [];
  private eh: EstadoHUD = { velocidad: 0, energia: 0, superUsada: false, puesto: 8, total: 8, vuelta: 1, vueltas: 1, tiempo: 0, modo: 'carrera', cuentaEliminacion: 0, enPeligro: false, objetivo: null, autoX: 0.5, autoY: 0.8, posiciones: [], progreso: 0, contramano: false, rebufo: 0, derrape: 0 };
  private rejas: Rejas[] = []; private puertas: Puertas | null = null; private enRejas: { e: Corredor['e']; jugador: boolean; vivo: boolean }[] = [];
  private lados = new Map<string, PeligroHUD['lado']>(); private pel: PeligroHUD = { nombre: '', distancia: 0, lado: null };
  private obj = { nombre: '', nivel: 1 as 1 | 2, x: 0, y: 0, distancia: 0, a: undefined as string | undefined, queda: undefined as number | undefined, tarde: false, justo: false };

  /** en línea: el puente con el servidor. Sin esto, carrera de un jugador */ enlace: Enlace | null;
  constructor(ctx: Contexto, cfg: ConfigCarrera, hud: Hud, con: Controles, audio: Audio, alTerminar: (r: ResultadoCarrera) => void, enlace: Enlace | null = null) {
    this.enlace = enlace; this.ctx = ctx; this.cfg = cfg; this.hud = hud; this.con = con; this.audio = audio; this.alTerminar = alTerminar; this.cam = new CamaraCarrera(ctx.camara);
  }

  async cargar(avance: (p: number, t: string) => void) {
    ponerManejo(this.enlace ? 'nuevo' : guardado.opciones.manejo); // en línea, todos con la misma física
    const def = CIRCUITOS[this.cfg.circuito]; this.pista = new Pista(def); this.oidos = new Oidos(this.pista, this.cfg.circuito); const respiro = () => new Promise<void>((f) => setTimeout(f, 0));
    avance(0.05, 'Trazando el recorrido'); await respiro();
    avance(0.12, 'Levantando la ciudad'); { const p = this.pista.punto(this.pista.sLargada - 40); this.ctx.camara.position.set(p.x, p.y + 2, p.z); this.ctx.camara.lookAt(p.x + p.m.tx * 9, p.y + 1, p.z + p.m.tz * 9); this.ctx.camara.updateMatrixWorld(); } { const m = crearMundo(this.ctx, def, this.pista, this.cfg.horario); prepararLineas(this.pista); /* las cuentas del recorrido se hacen mientras bajan las texturas */ this.mundo = await m; } this.ctx.escena.add(this.mundo.grupo); await respiro();
    avance(0.5, 'Colocando explosivos'); this.fx = await crearEspectaculo(this.ctx, def, this.pista); if (this.cfg.circuito === 'puerto_madero_diques') this.rejas = [new Rejas(this.mundo.grupo, this.pista, this.fx.fx), new Rejas(this.mundo.grupo, this.pista, this.fx.fx, undefined, SALIDA, false)]; const vanos = [...(PUERTAS[this.cfg.circuito] ?? []), ...barricadas(this.pista)]; if (vanos.length) this.puertas = new Puertas(this.mundo.grupo, this.pista, vanos, this.fx.fx, this.cfg.horario === 'noche', this.ctx.calidad.nivel === 'bajo'); await respiro();
    this.fx.alSacudir = (s) => { this.cam.sacudir(s); const d = Math.hypot(s.x - this.ctx.camara.position.x, s.z - this.ctx.camara.position.z), f = s.fuerza / (1 + d / 60); this.post.impacto(Math.min(1, f)); this.con.vibrar(Math.min(1, f), 260); };
    this.fx.alSonar = this.mundo.enlace.sonar = (n, x, y, z, f) => void this.audio.efecto(n, x, y, z, f);
    this.hud.alLlegar = (nivel) => this.audio.efecto('menu_mover', undefined, undefined, undefined, 0.6, 1 + nivel * 0.17); this.hud.alLlenar = (n) => this.audio.efecto('energia_llena', undefined, undefined, undefined, n / 3); // suenan cuando la barra se estira, no antes
    const L = (this.logica = new LogicaCarrera(this.cfg, this.pista, this.fx.detonables, fisicaArcade, {
      aviso: (c, tipo, texto, puntos) => { if (this.enlace?.alDia) return; if (c.jugador || tipo === 'eliminado') this.hud.aviso(tipo, texto, puntos || undefined); if (c.jugador && tipo === 'vuelta') this.audio.efecto('vuelta'); },
      destrozo: (v, a) => { const E = this.enlace; if (E) E.red.destrozo(E.porSlot.indexOf(v), E.porSlot.indexOf(a)); },
      detonado: (d, c) => { if (d.def.nivel === 1 && d.def.tipo !== 'abre_atajo') this.lados.set(d.def.id, ladoLibre(this.pista.carril(d.def.ruta), d)); if (this.enlace?.alDia) return; this.audio.efecto(d.def.nivel === 2 ? 'super' : 'detonar'); if (d.def.nivel === 2) { this.mundo.enlace.cayendo = d.def.abreRuta ?? null; this.hud.aviso('super', c && !c.jugador ? `${d.def.nombre} · ${c.nombre}` : d.def.nombre); } const p = d.def.nivel === 2 && !this.terminada ? PLANOS[d.def.id] : undefined; /* la SÚPER la ven todos, en el mismo momento, la tire quien la tire */ if (p) { this.cine = { p, t: 0 }; this.logica.protegidoHasta = this.logica.tiempo + p.hasta + 1.2; } else if (c?.jugador && !this.enlace) this.lento = 0.18; },
      recorrido: (d) => { if (d.def.abreRuta) { this.mundo.cambiarRecorrido(d.def.abreRuta); } },
      golpe: (d) => { if (this.enlace?.alDia) { if (d.def.abreRuta) this.mundo.romper(d.def.abreRuta); } else this.impacto(d); },
      destruido: (c) => { this.vis.get(c)!.destruir(); const palo = c.eventos.some((x) => x.tipo === 'destruido' && x.valor === 2); /* contra algo duro manda la chapa, no la bola de fuego */ this.fx.explosion(c.e.x, c.e.y + 0.6, c.e.z, palo ? 0.45 : c.jugador ? 1 : 0.8); this.audio.efecto('explosion', c.e.x, c.e.y, c.e.z, palo ? 0.45 : 0.8); if (c.jugador) { this.lento = 0.9; this.hud.aviso('destruido', 'DESTRUIDO'); this.con.vibrar(1, 500); } },
      reaparecio: (c) => { this.vis.get(c)!.reparar(); if (c.jugador) this.cam.reiniciar(); },
      eliminado: (c) => { this.vis.get(c)!.destruir(); this.fx.explosion(c.e.x, c.e.y + 0.6, c.e.z, 1.2); this.audio.efecto('explosion', c.e.x, c.e.y, c.e.z, 1); this.audio.efecto('eliminado'); this.audio.quitarMotor(c.id); const g = this.vis.get(c)!.grupo; if (!c.jugador) setTimeout(() => (g.visible = false), 1400); },
      checkpoint: (k) => { this.hud.checkpoint(k); this.audio.efecto('vuelta', undefined, undefined, undefined, 0.6, 1.25); },
      cuenta: (n) => { if (this.enlace?.alDia) return; this.hud.cuentaRegresiva(n); this.audio.efecto(n ? 'cuenta' : 'largada'); },
      fin: () => this.fin(),
    }));
    // parrilla: rivales de nivel parecido al auto elegido; el jugador larga último
    const mio = autoPorId(this.cfg.auto), n = L.libre ? 0 : Math.min(7, this.cfg.rivales), cerca = autosRivales(AUTOS, mio, 7);
    const lugar = this.cfg.modo === 'eliminacion' ? n >> 1 : n; // en eliminación larga en el medio: último sería quedar afuera enseguida
    let yo: Corredor;
    if (this.enlace) { this.enlace.poblar(L, mio); yo = L.jugador; this.ia = new PilotoIA(mio, 0.7, this.enlace.prep.semilla % 1e6); this.enlace.ganchos = { estado: (t) => this.hud.esperando(t), resultados: () => this.cerrarEnLinea() }; this.enlace.avanzar = (s) => { this.fx.actualizar(s, this.ctx.camara); this.mundo.actualizar(s, this.ctx.camara); }; if (this.enlace.resultado) throw new Error('la carrera terminó mientras cargaba'); }
    else {
    const mezcla = [...RIVALES].sort(() => Math.random() - 0.5), sem = (Math.random() * 1e6) | 0;
    for (let i = 0; i < n; i++) { const d = cerca[i % cerca.length], ia = new PilotoIA(d, Math.max(0.05, Math.min(1, this.cfg.dificultad + (0.5 - i / 7) * 0.2)), sem + i); L.agregar('r' + i, mezcla[i], d, d.colores[(sem + i) % d.colores.length], ia, false, i < lugar ? i : i + 1); }
    yo = L.agregar('yo', 'Vos', mio, this.cfg.color, null, true, lugar); this.ia = new PilotoIA(mio, 0.7, sem + 99); for (const c of L.corredores) if (c.ia instanceof PilotoIA) c.ia.referencia = yo.e; }
    for (const c of L.corredores) { this.estados.push(c.e); this.enRejas.push({ e: c.e, jugador: c.jugador, vivo: true }); this.cajas.set(c, new CajaCambios()); }
    precargarPodio(); this.audio.precargar(L.corredores.map((c) => motorDe(c.def))); this.audio.precargarMusica('carrera');
    avance(0.72, 'Calentando motores'); ambienteAutos.noche.value = { noche: 1, amanecer: 0.45, atardecer: 0.35, dia: 0 }[this.cfg.horario];
    await Promise.all(L.corredores.map(async (c) => { const v = await crearAutoVisual(this.ctx, c.def, c.color, { jugador: c.jugador }); this.vis.set(c, v); this.ctx.escena.add(v.grupo); v.actualizar(c.e, 0); }));
    this.post = crearPost(this.ctx); this.post.exposicion(this.mundo.exposicion); this.redimensionar();
    avance(0.88, 'Revelando la escena'); this.cam.actualizar(yo.e, 0.016, false); this.mundo.actualizar(0.016, this.ctx.camara);
    await this.fx.precalentar(); 
    // sube texturas y calienta sombras desde varios puntos del circuito, así la primera vuelta no tironea
    for (let i = 0; i < 6; i++) { const p = this.pista.punto((this.pista.largo * i) / 6); this.ctx.camara.position.set(p.x, p.y + 3, p.z); this.ctx.camara.lookAt(p.x + p.m.tx * 20, p.y + 2, p.z + p.m.tz * 20); this.mundo.actualizar(0.016, this.ctx.camara); this.post.render(0.016); await respiro(); }
    this.cam.reiniciar(); this.puestoAnt = yo.puesto; avance(1, 'Al aire');
  }
  largar() { this.hud.reiniciar(); this.hud.prepararLugares(this.pista); this.hud.mostrar(true); this.con.activar(true); this.audio.musica('carrera'); if (this.enlace) { this.enlace.largar(); this.cam.reiniciar(); if (this.enlace.resultado) this.cerrarEnLinea(); } else this.logica.largar(); }
  redimensionar() { this.post?.tamano(innerWidth, innerHeight); }

  /** en línea: el servidor cerró la carrera. Si todavía estaba corriendo, hasta acá llegó */
  private cerrarEnLinea() {
    const r = this.enlace!.resultado!, j = this.logica.jugador; if (this.cerrada || this.logica.fase === 'espera') return; this.cerrada = true; this.hud.esperando(null); if (!this.terminada) { j.puesto = r.puesto; this.logica.fase = 'fin'; this.fin(); }
    void this.alPodio(); let v = 0; const ver = () => { if (!this.viva) return; if (this.podio && this.tFin > 2.5) this.subir(); else if (v++ < 45 && !this.sinPodio) setTimeout(ver, 200); else { this.sinPodio = true; this.hud.mostrar(false); this.alTerminar(r); } }; setTimeout(ver, 1200);
  }
  private cerrada = false;
  private fin() {
    if (this.enlace) { const j = this.logica.jugador; this.terminada = true; this.tFin = 0; this.hud.fin(j.puesto, j.eliminado); this.audio.efecto(j.puesto <= 3 && !j.eliminado ? 'victoria' : 'derrota'); this.con.activar(false); j.ia = this.ia; return; } // los resultados los da el servidor cuando llegan todos
    const r = this.logica.resultado(), j = this.logica.jugador; this.terminada = true; this.tFin = 0; this.hud.fin(r.puesto, j.eliminado); this.audio.efecto(r.puesto <= 3 ? 'victoria' : 'derrota'); this.con.activar(false);
    j.ia = this.ia; setTimeout(() => void this.alPodio(), 700); let v = 0; const ver = () => { if (!this.viva) return; if (this.podio) this.subir(); else if (v++ < 25 && !this.sinPodio) setTimeout(ver, 200); else { this.sinPodio = true; this.hud.mostrar(false); this.alTerminar(this.logica.resultado()); } }; setTimeout(ver, 4200);
  }
  /** se arma mientras quien ganó da la vuelta de honor; si no llega a tiempo, van directo los resultados */
  private podio: Podio | null = null; private enPodio = false; private sinPodio = false; private armando: Podio | null = null;
  private async alPodio() {
    if (!this.viva) return; try { await cargarPilotos(); if (!this.viva) return; const r = this.enlace?.resultado ?? this.logica.resultado(), g = [...r.filas].sort((a, b) => a.puesto - b.puesto)[0], c = this.logica.corredores.find((x) => x.id === g.id), p = (this.armando = new Podio(this.ctx, this.mundo, this.pista, r, { sonar: (n) => this.audio.efecto(n), alPasar: () => this.alTerminar(r) })); this.ganador = c ? this.vis.get(c)! : null; await p.preparar([...this.vis.values()].map((v) => v.grupo), this.ganador); if (this.viva && !this.sinPodio && p.listo) this.podio = p; else p.liberar(); } catch (e) { console.error('podio', e); this.sinPodio = true; this.armando?.liberar(); } finally { this.armando = null; }
  }
  private ganador: AutoVisual | null = null;
  private subir() { this.hud.mostrar(false); document.body.classList.remove('cine'); this.enPodio = true; for (const c of this.logica.corredores) this.audio.quitarMotor(c.id); this.audio.rodar(0, 0, false, 0); this.podio!.empezar(); if (this.ganador) this.podio!.conAuto(this.ganador); this.alPodioListo?.(); }
  /** aviso para subir la nitidez: la escena del podio es liviana */
  alPodioListo?: () => void; get mostrandoPodio() { return this.enPodio; }
  private viva = true; private enCine = false;

  cuadro(dtReal: number) {
    if (this.enPodio) { this.podio!.cuadro(dtReal); return; } if (this.pausada) { this.post.render(0); return; }
    const L = this.logica, j = L.jugador, lee = this.con.leer(); let ent: Lectura | typeof VACIA = lee;
    if (lee.pausa) this.alPausar?.();
    if (this.enlace) this.lento = 0; /* el tiempo es de todos: nadie lo frena */ this.lento = Math.max(0, this.lento - dtReal); const objEsc = this.lento > 0 ? 0.42 : 1; this.escala += (objEsc - this.escala) * Math.min(1, dtReal * 12); let dt = this.enlace ? this.enlace.paso(dtReal) : dtReal * this.escala;
    if (this.cine) { this.cine.t += dt; if (this.cine.t > this.cine.p.hasta || (this.cine.t > 0.9 && (lee.detonar || lee.mirarAtras))) { this.cine = null; this.cam.reiniciar(); } }
    const enCine = !!this.cine && this.cine.t >= this.cine.p.desde; if (enCine !== this.enCine) { this.enCine = enCine; document.body.classList.toggle('cine', enCine); this.hud.mostrar(!enCine); }
    if ((this.pilotoAutomatico || enCine) && !j.termino) { const d = this.ia.decidir(j.e, this.estados, this.pista, this.fx.detonables, dt, j.energia); ent = { ...d.entrada }; if (this.pilotoAutomatico && d.detonar && L.tiempo > 9) L.pedirDetonacion(d.detonar, j); }
    const o1 = L.fase === 'corriendo' ? L.ofertaDe(j, 1) : null, o2 = L.fase === 'corriendo' ? L.ofertaDe(j, 2) : null;
    if ((o1?.d ?? null) !== this.ofrecida) { this.ofrecida = o1?.d ?? null; if (o1 && !enCine && !this.terminada) this.audio.efecto('aviso'); } // un tic: hay a quién tirarle
    const armada = !!L.armada(j); if (lee.super && o2 && !armada) { if (L.pedirSuper(o2.d.def.id, j)) { this.hud.superActivada(); this.con.activada(); this.con.vibrar(0.7, 160); this.audio.efecto('energia_llena', undefined, undefined, undefined, 1, 1.5); this.audio.efecto('onda', undefined, undefined, undefined, 0.5); } } else if (lee.detonar && o1 && !armada /* la carga ya está puesta en la SÚPER */) L.pedirDetonacion(o1.d.def.id, j);
    { const ya = !!L.armada(j); this.con.habilitar(!!o1 && !ya, !!o2 && !ya); }
    if (this.terminada && j.ia) j.e.vx *= 1 - dt * 0.35, j.e.vz *= 1 - dt * 0.35; // vuelta de honor: afloja
    if (this.enlace) { dt = this.alcanzar(dt, ent); this.enlace.traer(); }
    L.paso(dt, ent); this.portones(dt); if (this.enlace) { this.enlace.mandar(); this.losDemas(); }
    this.efectosAutos(dt);
    for (const [c, v] of this.vis) if (v.grupo.visible) v.actualizar(c.e, dt);
    if (this.terminada && this.enlace && !this.cerrada && this.tFin > 4.5 && !enCine && this.mirar(dt)) { if (this.tFin < 100) { this.tFin = 100; this.hud.soltarFin(); } } else if (this.terminada) { this.tFin += dtReal; if (j.eliminado) this.cam.actualizar(j.e, dtReal, false); else this.cam.orbitar(j.e, dtReal, this.tFin); } else if (enCine) { const { p, t } = this.cine!; const q = p.luego && t >= p.luego.desde ? p.luego : p, fin = q === p && p.luego ? p.luego.desde : p.hasta; this.cam.cine(q, Math.min(1, (t - q.desde) / (fin - q.desde)), dt); } else this.cam.actualizar(j.e, dt, lee.mirarAtras);
    if (!enCine && !this.enPodio) this.despues(dt); this.fx.actualizar(dt, this.ctx.camara); this.mundo.actualizar(dt, this.ctx.camara);
    const v = Math.hypot(j.e.vx, j.e.vz); this.post.velocidad(enCine ? 0 : Math.min(1, Math.max(0, (v - 30) / 44))); this.sonido(dt); this.emocion(dt, enCine);
    if (!this.terminada && !enCine) this.actualizarHud(o2 ?? o1, v, dtReal);
    this.post.render(dt);
  }
  alPausar?: () => void;
  /** en línea: si esta máquina se atrasó, corre de a pasitos lo que falta y devuelve el último */
  private alcanzar(dt: number, ent: Lectura | typeof VACIA) { const E = this.enlace!, q = 0.05; while (dt > q * 1.35) { E.traer(); this.logica.paso(q, ent); this.portones(q); this.fx.actualizar(q, this.ctx.camara); if (this.cine) this.cine.t += q; dt -= q; } return dt; }
  /** pestaña en segundo plano: la carrera sigue para todos, así que el auto sigue de largo sin nadie al volante */
  enSegundoPlano() { const E = this.enlace; if (!E || this.enPodio || this.logica.fase === 'espera') return; const dt = this.alcanzar(E.paso(0), VACIA); E.traer(); this.logica.paso(dt, VACIA); this.portones(dt); this.fx.actualizar(dt, this.ctx.camara); E.mandar(true); }
  private carteles: { nombre: string; x: number; y: number; d: number }[] = []; private mirado: Corredor | null = null;
  /** nombres sobre los autos de las otras personas, y el auto de quien se fue */
  private losDemas() {
    const j = this.logica.jugador, l = this.carteles; l.length = 0;
    for (const c of this.logica.corredores) {
      if (!c.remoto) continue; if (c.abandono) { const g = this.vis.get(c)!.grupo; if (g.visible) { g.visible = false; this.audio.quitarMotor(c.id); } continue; } if (c.bot || c.eliminado) continue;
      const d = Math.hypot(c.e.x - this.ctx.camara.position.x, c.e.z - this.ctx.camara.position.z); if (d > 170 || (c === this.mirado && this.terminada)) continue; const p = this.aPantalla(c.e.x, c.e.y + 1.9 + d * 0.012, c.e.z); if (p.z > 1 || Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1) continue; l.push({ nombre: c.nombre, x: p.x * 0.5 + 0.5, y: 0.5 - p.y * 0.5, d }); }
    this.hud.nombres(this.enCine || this.enPodio ? [] : l); void j;
  }
  /** ya terminé y faltan otros: se mira la carrera de los que siguen */
  private mirar(dt: number) { const m = this.enlace!.aQuienMirar(); if (!m) return false; if (m.c !== this.mirado) { this.mirado = m.c; this.cam.reiniciar(); } this.cam.actualizar(m.e, dt, false); return true; }

  /** impacto de una SÚPER: el video ya terminó y el golpe se vive manejando */
  private impacto(d: Detonable) {
    const id = d.def.abreRuta; if (id) { this.mundo.romper(id); this.hud.cambioDeRecorrido(this.pista.def.alternas.find((a) => a.id === id)?.nombre ?? ''); }
    const e = this.logica.jugador.e, dx = d.def.objetivo[0] - e.x, dz = d.def.objetivo[1] - e.z, D = Math.hypot(dx, dz) || 1, f = 0.55 + 0.45 / (1 + (D / 300) ** 2);
    this.cam.terremoto(f); this.post.aturdir(f); this.post.impacto(0.45 * f); this.con.vibrar(1, 900); this.audio.efecto('terremoto', undefined, undefined, undefined, f); this.audio.caida(); this.furor = 1;
    this.secuela = { x: d.def.objetivo[0], z: d.def.objetivo[1], ruta: id ?? '', t: 0 };
    // la onda de polvo le viene de frente por la calle y le pasa por encima
    if (D < 480) { const v = Math.hypot(e.vx, e.vz), s = v > 5 ? e.vx / v : Math.sin(e.rumbo), c = v > 5 ? e.vz / v : Math.cos(e.rumbo), a = 45 + v * 0.5; this.fx.onda(e.x + s * a, e.z + c * a, Math.atan2(-s, -c)); }
  }
  /** lo que queda después del golpe, igual en todas las SÚPER y en todas las pistas: la tierra sigue temblando, vienen réplicas y queda polvo flotando sobre lo que se rompió */
  private secuela: { x: number; z: number; ruta: string; t: number } | null = null; private static REPLICAS = [2.4, 4.9, 8.2, 12.4];
  private despues(dt: number) {
    const q = this.secuela; if (!q || dt <= 0) return; const e = this.logica.jugador.e, antes = q.t; q.t += dt; const adentro = !!q.ruta && (e.ruta === q.ruta || this.pista.def.alternas.find((a) => a.id === e.ruta)?.sobre === q.ruta), D = Math.hypot(q.x - e.x, q.z - e.z), cerca = adentro ? Math.max(0.75, 1 - (D - 160) / 500) : Math.max(0, Math.min(1, (400 - D) / 240)), edad = Math.max(0, 1 - q.t / 17), k = cerca * (adentro ? Math.max(0.22, edad) : edad); if (k <= 0.01) return;
    if (edad > 0) { this.cam.temblar(0.2 * cerca * edad * (0.75 + 0.25 * Math.sin(q.t * 3.1))); for (const r of Partida.REPLICAS) if (antes < r && q.t >= r) { const f = cerca * (0.62 - r * 0.022); this.cam.terremoto(f); this.post.impacto(0.18 * f); this.con.vibrar(0.6 * f, 420); this.audio.efecto('terremoto', undefined, undefined, undefined, 0.55 * f); } }
    const v = Math.hypot(e.vx, e.vz), ru = v > 5 ? Math.atan2(e.vx, e.vz) : e.rumbo; this.fx.neblina(e.x + e.vx * 0.5, e.y, e.z + e.vz * 0.5, ru, k, dt);
  }
  private furor = 0; private animo = 0.2;
  /** cuánta emoción pide la carrera en este momento (0..1): la música abre la percusión y los graves con esto */
  private emocion(dt: number, enCine: boolean) {
    const L = this.logica, j = L.jugador, C = this.cfg; this.furor = Math.max(0, this.furor - dt / 14); let q = 0;
    if (L.fase === 'corriendo') { let cerca = 0; for (const c of L.corredores) if (c !== j && !c.eliminado && c.e.destruido <= 0) { const d = Math.hypot(c.e.x - j.e.x, c.e.z - j.e.z); if (d < 45) cerca += 1 - d / 45; }
      const ultima = C.modo === 'carrera' && C.vueltas > 1 && j.vuelta >= C.vueltas, final = isFinite(L.meta) ? Math.max(0, j.progreso / L.meta - 0.75) * 2 : 0;
      q = 0.12 + Math.min(0.42, cerca * 0.3) + (ultima ? 0.3 : 0) + final * 0.5 + (j.puesto <= 2 ? 0.12 : 0) + (this.eh.enPeligro ? 0.25 : 0) + this.furor * 0.7 + (j.e.derrapando > 0.4 ? 0.08 : 0); }
    const o = Math.min(1, q); this.animo += (o - this.animo) * Math.min(1, dt * (o > this.animo ? 2.2 : 0.35)); this.audio.emocion(this.animo, enCine);
  }
  /** rejas de la Reserva y puertas de vidrio: rápido vuelan sin sacar velocidad; despacio ceden y frenan un poco */
  private portones(dt: number) {
    const L = this.logica, cs = L.corredores, yo = L.jugador; let vivos = 0;
    // mesas y puestos: cada máquina frena sólo a los autos que maneja ella; los de afuera ya vienen frenados en su posición
    for (const c of cs) { if (c.eliminado) continue; vivos++; if (c.e.destruido > 0) continue; if (c.e.ruta) for (const d of this.fx.detonables) { const f = d.def.nivel === 2 && d.usado ? d.tropezar?.(c.e) ?? 1 : 1; if (f === 1) continue; if (!c.remoto) { c.e.vx *= f; c.e.vz *= f; } if (c.jugador) { this.cam.golpe(0.24); this.con.vibrar(0.45, 140); } } const g = this.mundo.rompibles.tocar(c.e); if (!g) continue; if (!c.remoto) { c.e.vx *= g.factor; c.e.vz *= g.factor; } this.audio.efecto(g.ruido[0], g.x, g.y, g.z, g.ruido[1] * (g.liviano ? 0.7 : 1)); if (g.liviano) { if (c.jugador) this.con.vibrar(0.12, 50); continue; } if (g.t !== 'pizarra') this.audio.efecto('golpe', g.x, g.y, g.z, 0.35); if (c.jugador) { this.cam.golpe(0.18); this.con.vibrar(0.35, 120); } }
    this.mundo.enlace.ultima = L.fase !== 'cuenta' && (this.cfg.modo === 'eliminacion' ? vivos <= 2 : this.cfg.modo === 'carrera' && this.cfg.vueltas > 1 ? yo.vuelta >= this.cfg.vueltas : isFinite(L.meta) && yo.progreso >= L.meta * 0.75);
    if (!this.rejas.length && !this.puertas) return; for (let i = 0; i < cs.length; i++) this.enRejas[i].vivo = cs[i].e.destruido <= 0 && !cs[i].eliminado;
    let g: { fuerte: boolean; factor: number } | null = null; for (const r of this.rejas) g = r.actualizar(dt, this.enRejas) ?? g; g ??= this.puertas?.actualizar(dt, this.enRejas, this.ctx.camara.position) ?? null; if (g) { const e = this.logica.jugador.e; e.vx *= g.factor; e.vz *= g.factor; this.con.vibrar(g.fuerte ? 0.6 : 0.3, 160); }
  }
  private efectosAutos(dt: number) {
    const cs = this.logica.corredores;
    for (let i = 0; i < cs.length; i++) {
      const c = cs[i], e = c.e; if (c.eliminado) { if (this.vis.get(c)!.grupo.visible) this.fx.autoEnLlamas(e.x, e.y + 0.7, e.z, dt); continue; }
      const v = Math.hypot(e.vx, e.vz), sr = Math.sin(e.rumbo), cr = Math.cos(e.rumbo), anda = e.destruido <= 0 && e.enPiso, frena = e.freno > 0.6 && v > 25 ? 0.35 : 0, huella = anda && v > 8 ? Math.max(e.derrapando > 0.2 ? e.derrapando : 0, frena) : 0;
      for (let k = 0; k < 2; k++) { // rueda trasera izquierda y derecha
        const l = k ? 0.78 : -0.78, x = e.x - sr * 1.35 - cr * l, z = e.z - cr * 1.35 + sr * l;
        this.fx.estela(i * 2 + k, x, e.y + 0.02, z, v > 1 ? e.vx / v : sr, v > 1 ? e.vz / v : cr, 0.24, huella); if (huella > 0.1) this.fx.humoDerrape(x, e.y, z, e.vx, e.vz, huella);
      }
      if (e.destruido > 0) this.fx.autoEnLlamas(e.x, e.y + 0.7, e.z, dt);
      for (const ev of c.eventos) {
        if (ev.tipo === 'raspon' || ev.tipo === 'golpe') { this.fx.chispas(ev.x, ev.y, ev.z, -e.vx * 0.02, 0.5, -e.vz * 0.02, Math.min(1, ev.valor / 12)); if (ev.tipo === 'golpe') this.audio.choque(ev.valor, ev.x, ev.y, ev.z, c.jugador, ev.roce, ev.roce === undefined ? undefined : this.oidos.borde(e.ruta, e.s)); else this.audio.efecto('raspon', ev.x, ev.y, ev.z, 0.4 + 0.6 * Math.min(1, ev.valor / 40)); if (c.jugador && ev.tipo === 'golpe') {
            if (ev.valor > 20 && v < ev.valor * 0.6) { // de punta contra algo: se siente el golpe y el tiempo se frena un instante
              const f = Math.min(1, ev.valor / 45); this.cam.golpe(0.55 + 0.45 * f); this.post.impacto(0.5 + 0.4 * f); this.lento = Math.max(this.lento, 0.22); this.con.vibrar(1, 320); this.fx.chispas(ev.x, ev.y, ev.z, 0, 1.4, 0, 1);
            } else if (ev.roce !== undefined || ev.valor > 4) { const f = ev.roce === undefined ? ev.valor - 4 : ev.valor; /* un toquecito entre autos no sacude la pantalla */ this.cam.golpe(Math.min(0.5, f / 40)); this.con.vibrar(Math.min(1, f / 15), 120); } } }
        else if (c.jugador && ev.tipo === 'aterrizaje') { this.audio.efecto('aterrizaje', ev.x, ev.y, ev.z, 0.8); this.cam.golpe(Math.min(0.45, ev.valor / 25)); }
        else if (ev.tipo === 'destruido' && ev.valor === 3) this.fx.salpicadura(ev.x, ev.y, ev.z, 1), this.audio.efecto('agua', ev.x, ev.y, ev.z, 1);
      }
    }
  }
  /** el tren que arranca en Retiro: último reloj oído y metros desde la última junta de riel */ private tren = { t: -1, m: 0 };
  /** qué se pisa, bajo qué techo y contra qué se choca, según por dónde va */ private oidos!: Oidos;
  private sonido(dt: number) {
    const T = estadoTren, R = this.tren; if (T.t >= 0 && T.t !== R.t) { if (R.t < 0 || T.t < R.t) { R.m = 0; this.audio.efecto('bocina_barco', T.x, 3, T.z, 0.8, 2.2); this.audio.efecto('soplido', T.x, 1, T.z, 1.4, 0.6); } if ((R.m += T.v * dt) > 11.3) { R.m = 0; this.audio.efecto('golpe', T.x, 1, T.z, 0.5, 0.7); } } R.t = T.t;
    const cuenta = this.logica.fase === 'cuenta';
    for (const c of this.logica.corredores) {
      if (c.eliminado) continue; const roto = c.e.destruido > 0, k = this.cajas.get(c)!, v = Math.hypot(c.e.vx, c.e.vz);
      k.actualizar(roto ? 0 : v, c.def.velMax, roto ? 0 : cuenta ? 0.15 : c.entrada.acelerar, dt, c.e.derrapando); this.audio.motor(c.id, k.rpm01, k.carga, c.e.x, c.e.y, c.e.z, c.jugador, motorDe(c.def), roto ? -1 : k.marcha);
    }
    const j = this.logica.jugador; for (const ev of j.eventos) if (ev.tipo === 'raspon') this.raspon = Math.min(1, ev.valor / 12); this.raspon = Math.max(0, this.raspon - dt * 4);
    this.audio.rodar(Math.hypot(j.e.vx, j.e.vz), j.e.destruido > 0 ? 0 : j.e.derrapando, j.e.enPiso, this.raspon, this.oidos.suelo(j.e.ruta, j.e.s), this.oidos.techo(j.e.ruta, j.e.s, j.e.y)); this.audio.oyente(this.ctx.camara);
  }
  private aPantalla(x: number, y: number, z: number) { return this.proy.set(x, y, z).project(this.ctx.camara); }
  private ofrecida: Detonable | null = null;
  private actualizarHud(of: ReturnType<LogicaCarrera['ofertaDe']>, v: number, dt: number) {
    const o = of?.d;
    const L = this.logica, j = L.jugador, h = this.eh; let vivos = 0; for (const c of L.corredores) if (!c.eliminado) vivos++;
    h.velocidad = kmhVisible(v); h.energia = j.energia; h.superUsada = j.superUsada; h.puesto = j.puesto; h.total = L.corredores.length; h.vuelta = Math.min(j.vuelta, this.cfg.modo === 'carrera' ? this.cfg.vueltas : 99); h.vueltas = this.cfg.modo === 'carrera' ? this.cfg.vueltas : 0; h.tiempo = L.tiempo; h.modo = this.cfg.modo;
    h.cuentaEliminacion = L.proximaElim; h.enPeligro = this.cfg.modo === 'eliminacion' && L.fase === 'corriendo' && j.puesto === vivos; h.progreso = isFinite(L.meta) ? Math.max(0, Math.min(1, j.progreso / L.meta)) : 0; h.contramano = j.contramano > 0.8 && !L.libre; h.rebufo = j.e.rebufo; h.derrape = j.e.derrapando; h.acciones = j.acciones;
    const p = this.aPantalla(j.e.x - Math.sin(j.e.rumbo) * 2.3, j.e.y, j.e.z - Math.cos(j.e.rumbo) * 2.3); h.autoX = p.x * 0.5 + 0.5; h.autoY = 0.5 - p.y * 0.5;
    if (o) { const m = this.pista.carril(o.def.ruta).muestra(o.s), q = this.aPantalla((o.def.x + m.x) / 2, m.y + 5, (o.def.z + m.z) / 2); this.obj.nombre = o.def.nombre; h.agarra = of?.agarra ?? 0; this.obj.nivel = o.def.nivel; this.obj.a = of?.a?.nombre; this.obj.queda = of?.a ? of.queda : undefined; this.obj.tarde = !!of?.tarde; this.obj.justo = !!of?.justo; this.obj.x = Math.max(0.08, Math.min(0.92, q.x * 0.5 + 0.5)); this.obj.y = Math.max(0.14, Math.min(0.6, 0.5 - q.y * 0.5)); this.obj.distancia = L.falta(j.e, o); h.objetivo = this.obj; } else { h.objetivo = null; h.agarra = 0; } h.armada = !!L.armada(j); if (h.armada) h.objetivo = null;
    if (L.tiempo - this.tRap > 0.25 || j.puesto !== this.puestoAnt || !h.posiciones.length) { this.tRap = L.tiempo; this.puestoAnt = j.puesto; h.posiciones = L.filas(); }
    if (h.enPeligro && h.cuentaEliminacion < 5 && !this.alerta) { this.alerta = true; this.audio.efecto('aviso'); } else if (h.cuentaEliminacion > 5) this.alerta = false;
    // trampa común volada más cercana: se avisa mientras dure la detonación (los restos quedan fuera de la calzada)
    let cerca = 400; this.pel.nombre = '';
    for (const { d } of L.activas) { if (!this.lados.has(d.def.id)) continue; const q = L.falta(j.e, d); if (q > 0 && q < cerca) { cerca = q; this.pel.nombre = d.def.nombre; this.pel.distancia = q; this.pel.lado = this.lados.get(d.def.id)!; } }
    { const r = this.pista.ruta(j.e.ruta); for (const q of r.pozos) { const d = q.s0 - j.e.s; if (d > 0 && d < Math.min(cerca, 190)) { const W = r.ancho[Math.round(q.s0 / (r.largo / (r.n - 1)))] / 2, i = q.izq > -W + 4, k = q.der < W - 4; cerca = d; this.pel.nombre = 'FALTA EL PISO'; this.pel.distancia = d; this.pel.lado = i && k ? 'ambos' : i ? 'izquierda' : k ? 'derecha' : null; } } }
    this.hud.peligro(this.pel.nombre && j.e.destruido <= 0 ? this.pel : null); if (L.fase === 'corriendo') this.hud.pasarPor(j.e.sPrincipal, j.e.ruta, j.e.s, Math.hypot(j.e.vx, j.e.vz));
    this.hud.actualizar(h, dt); this.hud.mapa.actualizar(this.pista, L.corredores, j, this.cfg.modo, L.meta, dt);
  }
  /** solo para pruebas: ubica al jugador antes de una trampa y la dispara */
  probarTrampa(id: string, metros = 0) { const d = this.fx.detonables.find((x) => x.def.id === id)!; metros ||= d.def.nivel === 2 ? this.pista.delta(this.pista.ruta(d.def.abreRuta!).desde, d.s) + 50 * (d.cambiaRutaEn ?? 5) + 20 : 150; const j = this.logica.jugador, p = this.pista.punto(this.pista.envolver(d.s - metros)); Object.assign(j.e, { x: p.x, y: p.y, z: p.z, rumbo: p.rumbo, vx: p.m.tx * 45, vz: p.m.tz * 45, s: this.pista.envolver(d.s - metros), sPrincipal: this.pista.envolver(d.s - metros), ruta: 'principal' }); j.sPrev = j.e.sPrincipal; j.energia = 3; this.cam.reiniciar(); this.logica.detonar(d, j); }
  /** solo para pruebas: adelanta la carrera sin dibujar */
  adelantar(seg: number) { const d = 1 / 60; for (let t = 0; t < seg; t += d) { const j = this.logica.jugador, r = this.ia.decidir(j.e, this.estados, this.pista, this.fx.detonables, d, j.energia); if (r.detonar && this.logica.tiempo > 9) this.logica.pedirDetonacion(r.detonar, j); this.logica.paso(d, r.entrada); this.portones(d); this.fx.actualizar(d, this.ctx.camara); } this.cine = null; this.cam.reiniciar(); }
  liberar() { this.viva = false; this.podio?.liberar(); this.podio = null; this.armando?.liberar(); this.enPodio = false; document.body.classList.remove('cine'); this.audio.limpiar(); for (const c of this.logica?.corredores ?? []) this.audio.quitarMotor(c.id); for (const v of this.vis.values()) { this.ctx.escena.remove(v.grupo); v.liberar(); } this.rejas.forEach((r) => r.liberar()); this.puertas?.liberar(); if (this.mundo) { this.ctx.escena.remove(this.mundo.grupo); this.mundo.liberar(); } this.fx?.liberar(); this.post?.liberar(); this.hud.mostrar(false); this.con.activar(false); }
}
export { ENERGIA_MAX };

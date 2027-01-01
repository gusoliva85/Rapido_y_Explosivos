// Sonido del juego. Explosiones, derrumbes, choques, fierros, vidrio, agua y música son grabaciones libres (public/sonidos, public/musica; se arman con herramientas/sonidos.py); motores, gomas y avisos se sintetizan. Ver cliente/pruebas/audio.html
import type * as THREE from 'three';
import { FS } from './dsp.ts';
import { Eco } from './eco.ts';
import type { Techo } from './eco.ts';
import type { Muestra } from './instrumentos.ts';
import { BANDAS, PERFILES, rpmDeBanda } from './motores.ts';
import type { PerfilMotor } from './motores.ts';
import { percutir, TEMAS } from './musica.ts';
import type { Pista, Sonido, Tema } from './musica.ts';
import { fabricar } from './taller.ts';
export { CajaCambios, motorDe } from './motores.ts';
export type { PerfilMotor } from './motores.ts';
export type { Techo } from './eco.ts';
/** lo que pisa el auto · `liso`: mármol, cerámica o cemento pulido de adentro */
export type Suelo = 'asfalto' | 'liso' | 'tierra' | 'pasto' | 'adoquin' | 'madera';
/** contra qué se pega, para saber qué se rompe y qué cae después */
export type Contra = 'piedra' | 'chapa' | 'vidrio' | 'madera' | 'hojas' | 'plastico';

export type NombreEfecto = 'explosion' | 'explosion_grande' | 'derrumbe' | 'metal' | 'vidrio' | 'bocina_barco' | 'sirena' | 'helicoptero' | 'agua' | 'onda' | 'derrape' | 'raspon' | 'golpe' | 'choque_leve' | 'choque_medio' | 'choque_fuerte' | 'pared_leve' | 'pared_media' | 'pared_fuerte' | 'salto' | 'aterrizaje' | 'energia_llena' | 'detonar' | 'super' | 'aviso' | 'cuenta' | 'largada' | 'vuelta' | 'eliminado' | 'victoria' | 'derrota' | 'menu_mover' | 'menu_ok' | 'menu_atras' | 'cambio' | 'petardo' | 'soplido' | 'terremoto' | 'bombo' | 'avion' | 'tren' | 'hondo' | 'restos_chapa' | 'restos_vidrio' | 'restos_piedra' | 'restos_madera' | 'restos_hojas';
/** gan: volumen · ref: metros a los que empieza a bajar · cada: segundos mínimos entre repeticiones · agacha: cuánto baja música y motores · var: variación de altura */
interface Ficha { gan: number; ref?: number; cada?: number; agacha?: number; var?: number; largo?: boolean }
const FICHAS: Record<NombreEfecto, Ficha> = {
  explosion: { gan: 1.15, ref: 120, agacha: 0.85, var: 0.04, cada: 0.09 }, explosion_grande: { gan: 1.3, ref: 220, agacha: 0.95, var: 0.03, cada: 0.25 }, derrumbe: { gan: 0.95, ref: 130, agacha: 0.55, var: 0.04, cada: 0.35 }, metal: { gan: 0.5, ref: 45, var: 0.05, cada: 0.2 }, vidrio: { gan: 0.45, ref: 18, var: 0.05 },
  bocina_barco: { gan: 0.9, ref: 120, cada: 1 }, sirena: { gan: 0.4, ref: 30, cada: 1 }, helicoptero: { gan: 0.8, ref: 35, cada: 1 }, agua: { gan: 0.85, ref: 40, var: 0.08 }, onda: { gan: 0.8, ref: 50, cada: 0.15 },
  derrape: { gan: 0.4, ref: 14, cada: 0.35, var: 0.1 }, raspon: { gan: 0.5, ref: 14, cada: 0.5, var: 0.04 }, choque_leve: { gan: 0.8, ref: 10, cada: 0.3, var: 0.04 }, choque_medio: { gan: 1.1, ref: 24, cada: 0.02, var: 0.04 }, choque_fuerte: { gan: 1.75, ref: 45, cada: 0.02, var: 0.03 }, pared_leve: { gan: 0.8, ref: 16, cada: 0.02, var: 0.06 }, pared_media: { gan: 1.15, ref: 24, cada: 0.02, var: 0.05 }, pared_fuerte: { gan: 1.75, ref: 45, cada: 0.02, var: 0.04 }, golpe: { gan: 0.7, ref: 45, cada: 0.2, var: 0.05 }, salto: { gan: 0.45, ref: 14, cada: 0.3 }, aterrizaje: { gan: 0.75, ref: 16, cada: 0.2, var: 0.06 },
  energia_llena: { gan: 0.55 }, detonar: { gan: 0.7 }, super: { gan: 1.1, agacha: 0.7 }, terremoto: { gan: 1.3, agacha: 0.55 }, aviso: { gan: 0.4, cada: 0.12 }, cuenta: { gan: 0.7 }, largada: { gan: 0.85 }, vuelta: { gan: 0.55 }, eliminado: { gan: 0.8, agacha: 0.4 }, victoria: { gan: 0.9, agacha: 0.8, largo: true }, derrota: { gan: 0.8, agacha: 0.8, largo: true },
  menu_mover: { gan: 0.5, cada: 0.03 }, menu_ok: { gan: 0.6 }, menu_atras: { gan: 0.55 }, cambio: { gan: 0.5, ref: 10, var: 0.06 }, petardo: { gan: 0.22, ref: 14, var: 0.08, cada: 0.03 }, soplido: { gan: 0.3, ref: 10, var: 0.08 }, bombo: { gan: 0.5, ref: 16, var: 0.03, cada: 0.1 }, avion: { gan: 0.85, ref: 90, cada: 2, var: 0.04 }, tren: { gan: 0.5, ref: 40, cada: 2, var: 0.03 },
  hondo: { gan: 0.85, ref: 26, cada: 0.05, var: 0.08 }, restos_chapa: { gan: 0.42, ref: 18, cada: 0.05, var: 0.1 }, restos_vidrio: { gan: 0.3, ref: 16, cada: 0.05, var: 0.1 }, restos_piedra: { gan: 0.45, ref: 18, cada: 0.05, var: 0.1 }, restos_madera: { gan: 0.5, ref: 18, cada: 0.05, var: 0.1 }, restos_hojas: { gan: 0.5, ref: 14, cada: 0.05, var: 0.12 },
};
const ORDEN: string[] = ['menu_mover', 'menu_ok', 'menu_atras', 'cuenta', 'largada', 'explosion', 'pared_leve', 'pared_media', 'pared_fuerte', 'choque_leve', 'choque_medio', 'choque_fuerte', 'golpe', 'hondo', 'restos_chapa', 'restos_piedra', 'restos_vidrio', 'restos_hojas', 'restos_madera', 'raspon', 'derrape', 'detonar', 'aviso', 'cambio', 'petardo', 'soplido', 'metal', 'aterrizaje', 'salto', 'explosion_grande', 'super', 'terremoto', 'onda', 'energia_llena', 'derrumbe', 'vidrio', 'agua', 'vuelta', 'eliminado', 'helicoptero', 'sirena', 'bocina_barco', 'bombo', 'tren', 'avion', 'victoria', 'derrota'];
const AMBIENTES = ['viento', 'rodadura', 'goma', 'raspado', 'turbina', 'tierra', 'adoquin', 'pasto'] as const; type Ambiente = (typeof AMBIENTES)[number];
const lim = (v: number, a = 0, b = 1) => (v > a ? (v < b ? v : b) : a); // también limpia NaN
const VEL_SONIDO = 343, NIVEL_MUSICA = 0.5;
/** efectos grabados: cuántas versiones hay de cada uno. Si no se pueden bajar, suena el sintetizado */
const GRABADOS: Partial<Record<string, number>> = { explosion: 4, explosion_grande: 2, derrumbe: 2, choque_leve: 5, choque_medio: 5, choque_fuerte: 5, pared_leve: 5, pared_media: 6, pared_fuerte: 5, raspon: 2, metal: 3, golpe: 2, vidrio: 2, agua: 2, aterrizaje: 3, terremoto: 1, super: 1, detonar: 1, raspado: 1, tierra: 1, adoquin: 1, pasto: 1, hondo: 3, restos_chapa: 4, restos_vidrio: 3, restos_piedra: 3, restos_madera: 3, restos_hojas: 3 };
/** a estos, además de cambiar de versión y de altura, se les corre un poco el color: la misma grabación no suena igual dos veces */
const VARIADOS = /^(choque|pared|restos|golpe|explosion|derrumbe|metal|aterrizaje)/;
/** contra qué: qué cae después del golpe, cuánto pega y a qué frecuencia se apaga (las cañas y el plástico amortiguan) */
const CONTRA: Record<Contra, { cae: NombreEfecto; fuerza: number; tapa?: number }> = { piedra: { cae: 'restos_piedra', fuerza: 1 }, chapa: { cae: 'restos_chapa', fuerza: 1 }, vidrio: { cae: 'restos_vidrio', fuerza: 0.95 }, madera: { cae: 'restos_madera', fuerza: 0.9, tapa: 6000 }, hojas: { cae: 'restos_hojas', fuerza: 0.7, tapa: 1800 }, plastico: { cae: 'restos_chapa', fuerza: 0.8, tapa: 3500 } };
/** qué se oye sobre cada piso: cuánto queda del asfalto y del chillido, y el bucle propio [cuál, volumen, velocidad, Hz] */
const SUELOS: Record<Suelo, { asfalto: number; goma: number; agudo: number; propio?: ['tierra' | 'adoquin' | 'pasto', number, number, number] }> = { asfalto: { asfalto: 1, goma: 1, agudo: 1 }, liso: { asfalto: 0.45, goma: 1.1, agudo: 1.16 }, tierra: { asfalto: 0.25, goma: 0.08, agudo: 0.8, propio: ['tierra', 0.34, 1, 5200] }, pasto: { asfalto: 0.3, goma: 0.05, agudo: 0.8, propio: ['pasto', 0.48, 0.85, 5200] }, adoquin: { asfalto: 0.4, goma: 0.55, agudo: 0.94, propio: ['adoquin', 0.36, 1, 5000] }, madera: { asfalto: 0.3, goma: 0.5, agudo: 0.9, propio: ['adoquin', 0.42, 0.66, 1500] } };
/** en el menú suena más bajo que en la carrera */
const GAN_TEMA: Record<Tema, number> = { menu: 0.75, carrera: 1.7 };

/** lo que acompaña a una explosión */
const ACOMPANA = new Set(['metal', 'golpe', 'vidrio']);
interface Nota { g: GainNode; fin: number; peso: number }
interface Choque { t: number; peso: number; x: number; z: number; notas: Nota[] }
interface Motor { id: string; perfil: PerfilMotor; jugador: boolean; rpm: number; rpmAntes: number; carga: number; cargaAntes: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; visto: number; dist: number; voz: Voz | null; soplo: number; corte: number; marcha: number }
interface Voz { rpm: ConstantSourceNode; ganRpm: GainNode[]; fuentes: AudioBufferSourceNode[]; gan: GainNode[]; filtro: BiquadFilterNode; pan: StereoPannerNode; sal: GainNode; jugador: boolean; perfil: PerfilMotor }

export class Audio {
  private ctx: BaseAudioContext | null = null; private ajeno: BaseAudioContext | undefined; private movil: boolean; private reloj: () => number;
  private vol = { general: 0.9, musica: 0.7, efectos: 1 };
  private nGeneral!: GainNode; private nMusica!: GainNode; private nEfectos!: GainNode; private agMusica!: GainNode; private cuerpo!: BiquadFilterNode; private tapa!: BiquadFilterNode; private animo = -1; private tapada = false; private percusion = new Map<Pista, AudioBuffer>(); private agMotor!: GainNode; private nMotor!: GainNode; private crudo!: GainNode; private eco!: Eco;
  private listos = new Map<string, Sonido[]>(); private pedidos = new Map<string, Promise<Sonido[]>>(); private cola: { clave: string; ok: (m: Muestra[]) => void }[] = []; private ocupado = false; private obrero: Worker | null = null; private sinObrero = false;
  private motores = new Map<string, Motor>(); private ambientes = new Map<Ambiente, { f: AudioBufferSourceNode; g: GainNode; b: BiquadFilterNode }>(); private rodarVisto = -9;
  private ultimo = new Map<string, number>(); private sonando: Nota[] = []; private choques: Record<'propio' | 'ajeno', Choque | null> = { propio: null, ajeno: null }; private agachadoHasta = 0;
  private quiere: Tema | null = null; private elegida: Pista = 'adrenalina'; private tocando: { s: AudioBufferSourceNode; g: GainNode; r: AudioBufferSourceNode | null; k: GainNode; p: Pista; t: Tema } | null = null; private temas = new Map<Pista, Promise<AudioBuffer | null>>();
  private ox = 0; private oy = 0; private oz = 0; private ovx = 0; private ovy = 0; private ovz = 0; private rx = 1; private ry = 0; private rz = 0; private fx = 0; private fz = -1; private ot = -1; private cuadro = 0; private cerca: Motor[] = [];

  /** `contexto`: para renderizar fuera de línea en las pruebas. `reloj`: segundos. */
  constructor(op: { movil?: boolean; contexto?: BaseAudioContext; reloj?: () => number } = {}) {
    this.ajeno = op.contexto; this.movil = op.movil ?? (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches); this.reloj = op.reloj ?? (() => performance.now() / 1000);
  }
  get listo() { return !!this.ctx; }

  /** Llamar dentro del primer toque o tecla (los navegadores no dejan sonar antes). Se puede llamar varias veces. */
  iniciar() {
    if (this.ctx) { this.despertar(); return; }
    let c: BaseAudioContext; try { c = this.ajeno ?? new AudioContext({ latencyHint: this.movil ? 'balanced' : 'interactive' }); } catch { return; }
    this.ctx = c; const G = (v: number, a: AudioNode) => { const g = c.createGain(); g.gain.value = v; g.connect(a); return g; };
    // salida: limitador (el compresor de Web Audio suma ganancia solo, se la descuento) + recorte suave que nunca llega a 1
    const n = 4097, forma = new Float32Array(n); for (let i = 0; i < n; i++) { const x = ((i / (n - 1)) * 2 - 1) * 2, a = Math.abs(x); forma[i] = Math.sign(x) * (a < 0.75 ? a : 0.75 + 0.22 * Math.tanh((a - 0.75) / 0.22)); }
    const recorte = c.createWaveShaper(); recorte.curve = forma; recorte.connect(c.destination); const medio = G(0.5, recorte), comp = c.createDynamicsCompressor(); comp.threshold.value = -5; comp.knee.value = 4; comp.ratio.value = 10; comp.attack.value = 0.002; comp.release.value = 0.16;
    comp.connect(G(0.8, medio)); this.nGeneral = G(this.vol.general, comp); this.nMusica = G(this.vol.musica * NIVEL_MUSICA, this.nGeneral); this.nEfectos = G(this.vol.efectos, this.nGeneral); this.agMusica = G(1, this.nMusica); this.cuerpo = c.createBiquadFilter(); this.cuerpo.type = 'lowshelf'; this.cuerpo.frequency.value = 130; this.tapa = c.createBiquadFilter(); this.tapa.type = 'lowpass'; this.tapa.frequency.value = 20000; this.tapa.Q.value = 0.5; this.cuerpo.connect(this.tapa); this.tapa.connect(this.agMusica); this.agMotor = G(1, this.nEfectos); this.nMotor = G(1, this.agMotor); this.crudo = G(1, this.nEfectos); this.eco = new Eco(c, this.crudo, this.agMotor, this.nEfectos, this.movil);
    if (!this.ajeno) { document.addEventListener('visibilitychange', this.despertar); for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, this.despertar, { passive: true }); this.despertar(); }
    if (this.quiere) { const t = this.quiere; this.quiere = null; this.musica(t); }
    for (const k of ORDEN.slice(0, 3)) void this.pedir(`efecto:${k}`); void Promise.resolve().then(() => { if (!this.ajeno) this.precargar(); });
  }
  private despertar = () => { const c = this.ctx as AudioContext | null; if (!c || this.ajeno) return; if (document.hidden) void c.suspend(); else if (c.state !== 'running') void c.resume().catch(() => {}); };
  /** Fabrica todo de antemano, en segundo plano. `perfiles`: motores de la carrera que viene (el del jugador primero). */
  precargar(perfiles: PerfilMotor[] = []): Promise<unknown> { const l = perfiles.map((p, i) => `motor:${p}:${i ? 'r' : 'j'}`); return Promise.all([...new Set([...l, ...AMBIENTES.map((a) => `bucle:${a}`), ...ORDEN.map((e) => `efecto:${e}`)])].map((k) => this.pedir(k))); }
  /** Prepara un banco de música sin tocarlo todavía. */
  precargarMusica(t: Tema) { return this.traerTema(this.pistaDe(t)); }

  // ---- fábrica de sonidos (Worker; si no hay, de a poco en el hilo principal) ----
  private pedir(clave: string, urgente = false): Promise<Sonido[]> {
    const ya = this.pedidos.get(clave); if (ya) { if (urgente) { const i = this.cola.findIndex((c) => c.clave === clave); if (i > 0) this.cola.unshift(...this.cola.splice(i, 1)); } return ya; }
    const grab = GRABADOS[clave.replace(/^(efecto|bucle):/, '')]; if (grab) { if (!this.ctx) return Promise.resolve([]); /* antes del primer toque no hay con qué abrirlas: no se da por perdida, `iniciar` vuelve a pedirlas */ const p = this.bajar(clave, grab).catch((e) => { console.warn('[audio] sin la grabación de', clave, e); return this.fabricado(clave, urgente); }); this.pedidos.set(clave, p); return p; }
    const p = this.fabricado(clave, urgente); this.pedidos.set(clave, p); return p;
  }
  private async leer(ruta: string) { const r = await fetch(ruta); if (!r.ok) throw new Error(`${ruta}: ${r.status}`); return this.ctx!.decodeAudioData(await r.arrayBuffer()); }
  private async bajar(clave: string, n: number): Promise<Sonido[]> { const bucle = clave.startsWith('bucle:'), s = (await Promise.all(Array.from({ length: n }, (_, i) => this.leer(bucle ? `/sonidos/bucle_${clave.slice(6)}_${i + 1}.flac` /* el mp3 agrega un silencio y se nota la vuelta */ : `/sonidos/${clave.slice(7)}_${i + 1}.mp3`)))).map((buf) => ({ nota: 0, buf, bucle })); this.listos.set(clave, s); return s; }
  private fabricado(clave: string, urgente: boolean): Promise<Sonido[]> {
    return new Promise<Muestra[]>((ok) => { const c = { clave, ok }; if (urgente) this.cola.unshift(c); else this.cola.push(c); this.avanzar(); }).then((ms) => {
      if (this.movil && clave.startsWith('efecto:') && ms.length > 1 && ms[0].canales[0].length > FS * 2.5) ms = ms.slice(0, 1); // memoria
      const s = ms.map((m) => { const b = new AudioBuffer({ numberOfChannels: m.canales.length, length: m.canales[0].length, sampleRate: FS }); m.canales.forEach((x, i) => b.copyToChannel(x as Float32Array<ArrayBuffer>, i)); return { nota: m.nota, buf: b, bucle: !!m.bucle, nombre: m.nombre }; }); this.listos.set(clave, s); return s; });
  }
  private avanzar() {
    if (this.ocupado || !this.cola.length) return; this.ocupado = true; const { clave, ok } = this.cola.shift()!; const fin = (m: Muestra[]) => { this.ocupado = false; ok(m); this.avanzar(); };
    const aMano = () => { const g = fabricar(clave), ms: Muestra[] = []; const sigue = () => { try { const n = g.next(); if (!n.done) { ms.push(n.value); setTimeout(sigue, 0); return; } } catch (e) { console.warn('[audio]', clave, e); } fin(ms); }; setTimeout(sigue, 0); };
    if (this.sinObrero || typeof Worker === 'undefined') return aMano();
    try { this.obrero ??= new Worker(new URL('./taller.worker.ts', import.meta.url), { type: 'module' }); } catch { this.sinObrero = true; return aMano(); }
    const w = this.obrero; w.onmessage = (e: MessageEvent<{ muestras: Muestra[] }>) => fin(e.data.muestras); w.onerror = () => { this.sinObrero = true; w.terminate(); this.obrero = null; aMano(); }; w.postMessage(clave);
  }

  // ---- efectos ----
  /** Sin posición suena "en la cabeza" (interfaz). Con posición: distancia, paneo, retardo del sonido y aire. Un nombre desconocido no hace nada. `tono`: menos de 1 = más grave. `op.espera`: segundos hasta que suena; `op.tapa`: Hz desde donde se apaga. */
  efecto(nombre: NombreEfecto | (string & {}), x?: number, y?: number, z?: number, fuerza = 1, tono = 1, op?: { espera?: number; tapa?: number }): Nota | undefined {
    const c = this.ctx, F = (Object.hasOwn(FICHAS, nombre) ? FICHAS[nombre as NombreEfecto] : undefined); if (!c || !F || (c.state === 'suspended' && !this.ajeno)) return;
    const l = this.listos.get(`efecto:${nombre}`); if (!l?.length) { void this.pedir(`efecto:${nombre}`, true); return; }
    const ya = c.currentTime; if (ya - (this.ultimo.get(nombre) ?? -9) < (F.cada ?? 0.04)) return;
    let g = F.gan * lim(fuerza, 0, 1.6), pan = 0, corte = 20000, demora = 0; const donde = x !== undefined && z !== undefined && Number.isFinite(x) && Number.isFinite(z);
    if (donde) { const dx = x - this.ox, dy = (y || 0) - this.oy, dz = z - this.oz, d = Math.hypot(dx, dy, dz), ref = F.ref ?? 20; g *= d < ref ? 1 : (ref / d) ** 1.15; pan = lim((dx * this.rx + dy * this.ry + dz * this.rz) / Math.max(d, 6), -1, 1) * 0.8; corte = ref >= 100 ? 20000 / (1 + (d / (ref * 1.15)) ** 1.9) : 20000 / (1 + (d / (ref * 2.6)) ** 1.3); /* una explosión lejana es un trueno sordo: el aire se come el agudo */ if (this.eco.techo && d > 70) { corte = Math.min(corte, 1400); g *= 0.75; } /* estando adentro, lo de afuera llega por las paredes */ if (ref >= 100) demora = Math.min(0.3, d / VEL_SONIDO); /* poco retardo: si el ruido llega tarde, el golpe que se ve queda mudo */ }
    if (op?.tapa) corte = Math.min(corte, op.tapa); demora += op?.espera ?? 0;
    if (ACOMPANA.has(nombre) && ya - this.estallo < 0.6) g *= 0.55; // atrás de una explosión los fierros se oyen debajo, no encima
    if (g < 0.012) return; this.ultimo.set(nombre, ya); if (nombre.startsWith('explosion')) this.estallo = ya;
    const t = ya + demora, s = c.createBufferSource(), a = c.createGain(), v = F.var ?? 0; s.buffer = l[this.otra(nombre, l.length)].buf; s.playbackRate.value = tono * (1 + (Math.random() * 2 - 1) * v); a.gain.value = g; s.connect(a); let u: AudioNode = a;
    if (VARIADOS.test(nombre)) { const b = c.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = 350 * 9 ** Math.random(); b.Q.value = 0.7; b.gain.value = (Math.random() * 2 - 1) * 3.5; u.connect(b); u = b; }
    if (corte < 15000) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = corte; b.Q.value = 0.4; u.connect(b); u = b; } if (pan) { const p = c.createStereoPanner(); p.pan.value = pan; u.connect(p); u = p; } u.connect(this.crudo); s.start(t);
    const yo = { g: a, fin: t + s.buffer.duration, peso: g * (F.agacha ? 2 : 1) }; this.sonando.push(yo); s.onended = () => { u.disconnect(); const i = this.sonando.indexOf(yo); if (i >= 0) this.sonando.splice(i, 1); };
    const tope = this.movil ? 16 : 30; if (this.sonando.length > tope) { let m = this.sonando[0]; for (const q of this.sonando) if (q.peso < m.peso) m = q; m.peso = 1e9; m.g.gain.setTargetAtTime(0, ya, 0.02); }
    if (F.agacha && g > 0.3) this.agachar(t, F.agacha * Math.min(1, g / F.gan), F.largo ? s.buffer.duration * 0.75 : 0.35 + F.agacha * 0.7, !!F.largo);
    return yo;
  }
  private estallo = -9; private dada = new Map<string, number>();
  /** una versión distinta de la anterior */
  private otra(n: string, k: number) { const a = this.dada.get(n) ?? -1, i = k < 2 ? 0 : a < 0 ? (Math.random() * k) | 0 : (a + 1 + ((Math.random() * (k - 1)) | 0)) % k; this.dada.set(n, i); return i; }
  /** Choque de un auto a `ms` m/s: toque (hasta 5), golpe (hasta 14) o choque pleno. Una sola grabación por golpe; `capas` le suma el grave y lo que cae. Más rápido suena más fuerte y más grave. `propio`: el auto del jugador.
   *  `roce`: contra una pared, los m/s que siguen a lo largo del muro (indefinido: contra otro auto u objeto). Pegarle de refilón a 200 no es un toquecito: esa velocidad también pesa, y al golpe le sigue el raspón. `contra`: de qué es lo que se choca. */
  choque(ms: number, x: number, y: number, z: number, propio = false, roce?: number, contra: Contra = roce === undefined ? 'chapa' : 'piedra') {
    const c = this.ctx; if (!c || !(ms > 0)) return; const muro = roce !== undefined; if (muro) { const v = Math.abs(roce); ms += Math.min(ms, 0.11 * v); if (propio) this.rozar(v, ms); } const t = c.currentTime, d = Math.hypot(x - this.ox, y - this.oy, z - this.oz), peso = ms * Math.min(1, 22 / Math.max(1, d)), Q = this.choques;
    // un choque tapa a los más flojos por un rato; uno bastante más fuerte lo pisa. Los ajenos nunca tapan al del jugador
    const reciente = (q: Choque | null) => !!q && t - q.t < 0.12 + 0.25 * Math.min(1, q.peso / 25), tapa = (q: Choque | null) => reciente(q) && peso < q!.peso * 1.35; if (tapa(Q.propio) || (!propio && tapa(Q.ajeno))) return;
    const notas: Nota[] = [], u = Math.min(1, ms / 45), tono = 1.03 - 0.11 * u, fuerte = ms >= 14 ? 1 : 0, K = CONTRA[contra], como = K.tapa ? { tapa: K.tapa } : undefined;
    const s = ms < 5 ? this.efecto(muro ? 'pared_leve' : 'choque_leve', x, y, z, (muro ? 0.3 + 0.12 * ms : (0.12 + 0.11 * ms) * (propio ? 1 : 0.6)) * K.fuerza, tono, como) : ms < 14 ? this.efecto(muro ? 'pared_media' : 'choque_medio', x, y, z, (0.6 + 0.045 * (ms - 5)) * K.fuerza, tono, como) : this.efecto(muro ? 'pared_fuerte' : 'choque_fuerte', x, y, z, (0.78 + 0.42 * lim((ms - 14) / 28)) * K.fuerza, tono, como); if (!s) return; notas.push(s); this.capas(ms, x, y, z, propio, d, K.cae, notas);
    for (const q of [Q.propio, Q.ajeno]) if (q && reciente(q) && peso > q.peso * 0.8 && Math.hypot(q.x - x, q.z - z) < 8) for (const s of q.notas) { s.g.gain.setTargetAtTime(0, t, 0.02); s.peso = 0; }
    Q[propio ? 'propio' : 'ajeno'] = { t, peso, x, z, notas }; if (propio && fuerte > 0) this.agachar(t, (0.35 + 0.3 * u) * fuerte, 0.25 + 0.3 * u, false);
  }
  /** Abajo del golpe, un empujón grave (sólo lo que está por debajo de 130 Hz: no compite con la chapa). Atrás, cuando el golpe ya se oyó, lo que se desprende y cae: primero lo del lugar, después lo del auto. Un toque no desprende nada. */
  private capas(ms: number, x: number, y: number, z: number, propio: boolean, d: number, cae: NombreEfecto, notas: Nota[]) {
    const pon = (n: NombreEfecto, f: number, tono: number, espera: number) => { const s = this.efecto(n, x, y, z, f, tono, { espera }); if (s) notas.push(s); }, u = lim((ms - 7) / 30); if (ms < 7 || (!propio && d > 55)) return;
    pon('hondo', (0.35 + 0.75 * u) * (propio ? 1 : 0.6), 1.1 - 0.25 * u, 0); pon(cae, 0.35 + 0.65 * u, 1.06 - 0.16 * u, 0.13 + 0.07 * Math.random()); if (ms < 18 || this.movil) return;
    pon(cae === 'restos_chapa' ? 'restos_vidrio' : 'restos_chapa', 0.3 + 0.6 * u, 1.04 - 0.1 * u, 0.3 + 0.16 * Math.random()); if (ms > 30) pon(Math.random() < 0.5 ? 'restos_vidrio' : cae, 0.35 * u, 1.12, 0.62 + 0.3 * Math.random());
  }
  private roza = { t: -9, dura: 0, vol: 0 };
  /** Raspón que sigue al golpe: entra cuando el golpe ya se oyó y se apaga solo. Dura más cuanto más rápido se venía. */
  private rozar(v: number, ms: number) { if (v < 8) return; this.roza = { t: this.reloj(), dura: 0.25 + 0.6 * lim(v / 70), vol: (0.35 + 0.65 * lim(ms / 18)) * lim(v / 35) }; }
  /** La explosión manda: música y motores bajan en 25 ms y vuelven de a poco. */
  private agachar(t: number, cuanto: number, sostiene: number, largo: boolean) {
    if (t + sostiene < this.agachadoHasta) return; this.agachadoHasta = t + sostiene;
    for (const [p, k] of [[this.agMusica.gain, 0.85], [this.agMotor.gain, largo ? 0.9 : 0.8]] as const) { p.cancelScheduledValues(t); p.setTargetAtTime(1 - cuanto * k, t, 0.025); p.setTargetAtTime(1, t + sostiene, 0.45); }
  }

  // ---- motores ----
  /** Todos los cuadros, para cada auto. `perfil`: motorDe(defAuto). `marcha`: la de CajaCambios; al cambiar se oye el cambio (0: se adivina por las vueltas; -1: auto roto, no cambia). Un motor que deja de actualizarse se calla solo. */
  motor(id: string, rpm01: number, carga: number, x: number, y: number, z: number, jugador: boolean, perfil?: PerfilMotor, marcha = 0) {
    if (!this.ctx) return; const t = this.reloj(); let m = this.motores.get(id);
    if (!m) { m = { id, perfil: perfil ?? 'l4', jugador, rpm: rpm01, rpmAntes: rpm01, carga, cargaAntes: carga, x, y, z, vx: 0, vy: 0, vz: 0, t, visto: t, dist: 0, voz: null, soplo: 0, corte: 0, marcha }; this.motores.set(id, m); }
    const dt = t - m.t; if (dt > 0.004) { const k = Math.min(1, dt * 14), i = 1 / dt; const vx = (x - m.x) * i, vy = (y - m.y) * i, vz = (z - m.z) * i; if (vx * vx + vz * vz < 25000) { m.vx += (vx - m.vx) * k; m.vy += (vy - m.vy) * k; m.vz += (vz - m.vz) * k; } m.x = x; m.y = y; m.z = z; m.t = t; }
    m.visto = t; m.jugador = jugador; if (perfil) m.perfil = perfil; m.rpm = lim(rpm01); m.carga = lim(carga); if (jugador) this.pedales(m, marcha);
  }
  quitarMotor(id: string) { const m = this.motores.get(id); if (m) { this.soltar(m); this.motores.delete(id); } }
  private pedales(m: Motor, marcha: number) { // cambios de marcha, soplido del turbo y contraexplosiones
    const D = PERFILES[m.perfil], c = this.ctx!, t = c.currentTime, sube = marcha !== 0 ? marcha > m.marcha && m.marcha > 0 : m.rpmAntes - m.rpm > 0.13, baja = marcha > 0 && marcha < m.marcha; m.marcha = marcha;
    if (sube && t > m.corte) { // se corta la fuerza, entra la marcha con un golpe seco y el motor vuelve empujando
      m.corte = t + 0.25; this.efecto('cambio', undefined, undefined, undefined, 1.15, 0.94); if (m.voz) { const g = m.voz.sal.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0.16, t, 0.007); g.setTargetAtTime(1.22, t + 0.1, 0.014); g.setTargetAtTime(1, t + 0.19, 0.12); }
      if (D.petardos > 0.5 && m.cargaAntes > 0.7) this.petardear(1 + Math.round(Math.random()), 1.2); if (D.turbo && m.cargaAntes > 0.6) this.efecto('soplido', undefined, undefined, undefined, D.turbo * 0.8); }
    else if (baja && t > m.corte) { m.corte = t + 0.18; this.efecto('cambio', undefined, undefined, undefined, 0.75, 1.12); if (m.voz) { const g = m.voz.sal.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0.5, t, 0.008); g.setTargetAtTime(1.15, t + 0.06, 0.015); g.setTargetAtTime(1, t + 0.16, 0.1); } } // rebaje: un toquecito de acelerador
    if (m.cargaAntes > 0.6 && m.carga < 0.2 && m.rpm > 0.55 && t > m.corte) { m.corte = t + 0.5; if (D.turbo) this.efecto('soplido', undefined, undefined, undefined, D.turbo); this.petardear(Math.round(D.petardos * (2 + Math.random() * 4)), D.petardos); }
    m.rpmAntes += (m.rpm - m.rpmAntes) * 0.35; m.cargaAntes += (m.carga - m.cargaAntes) * 0.25;
  }
  private petardear(n: number, f: number) { const l = this.listos.get('efecto:petardo'), c = this.ctx!; if (!l) return; let t = c.currentTime + 0.04; for (let i = 0; i < n; i++) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = l[(Math.random() * l.length) | 0].buf; s.playbackRate.value = 0.8 + Math.random() * 0.5; g.gain.value = (0.14 + Math.random() * 0.26) * f; s.connect(g); g.connect(this.nMotor); s.onended = () => g.disconnect(); s.start(t); t += 0.045 + Math.random() * 0.13; } }
  private encender(m: Motor) {
    const c = this.ctx!, clave = `motor:${m.perfil}:${m.jugador ? 'j' : 'r'}`, l = this.listos.get(clave); if (!l?.length) { void this.pedir(clave, m.jugador); return; }
    // una sola señal de vueltas mueve todos los bucles: quedan enganchados en fase y no baten al cruzarse
    const rpm = c.createConstantSource(), filtro = c.createBiquadFilter(), pan = c.createStereoPanner(), sal = c.createGain(), t = c.currentTime + 0.01; filtro.type = 'lowpass'; filtro.frequency.value = 18000; filtro.Q.value = 0.3; sal.gain.value = 1;
    const v: Voz = { rpm, ganRpm: [], fuentes: [], gan: [], filtro, pan, sal, jugador: m.jugador, perfil: m.perfil }; const bandas = m.jugador ? [...Array(BANDAS).keys()].flatMap((k) => [k, k]) : [1, 3]; rpm.offset.value = rpmDeBanda(m.perfil, 0);
    l.forEach((s, i) => { const f = c.createBufferSource(), g = c.createGain(), k = c.createGain(); f.buffer = s.buf; f.loop = true; f.playbackRate.value = 0; k.gain.value = 1 / rpmDeBanda(m.perfil, bandas[i]); rpm.connect(k); k.connect(f.playbackRate); g.gain.value = 0; f.connect(g); g.connect(filtro); f.start(t); v.fuentes.push(f); v.gan.push(g); v.ganRpm.push(k); });
    filtro.connect(pan); pan.connect(sal); sal.connect(this.nMotor); rpm.start(t); m.voz = v;
  }
  private soltar(m: Motor) { const v = m.voz; if (!v || !this.ctx) return; m.voz = null; const t = this.ctx.currentTime; for (const g of v.gan) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.05); } for (const f of v.fuentes) f.stop(t + 0.4); v.rpm.stop(t + 0.4); v.rpm.onended = () => v.sal.disconnect(); }
  private mezclarMotor(m: Motor, base: number) {
    const v = m.voz!, D = PERFILES[m.perfil], t = this.ctx!.currentTime, suave = m.jugador ? 0.018 : 0.035; let vol = base, doppler = 1;
    if (!m.jugador) {
      const dx = m.x - this.ox, dy = m.y - this.oy, dz = m.z - this.oz, d = Math.max(1, m.dist), ale = ((m.vx - this.ovx) * dx + (m.vy - this.ovy) * dy + (m.vz - this.ovz) * dz) / d;
      doppler = lim(VEL_SONIDO / (VEL_SONIDO + ale), 0.6, 1.7); vol *= d < 7 ? 1 : (7 / d) ** 1.1; const atras = (dx * this.fx + dz * this.fz) / d < -0.2 ? 0.55 : 1;
      v.filtro.frequency.setTargetAtTime((14000 * atras) / (1 + d / 45), t, 0.05); v.pan.pan.setTargetAtTime(lim((dx * this.rx + dy * this.ry + dz * this.rz) / Math.max(d, 5), -1, 1) * 0.85, t, 0.05);
    }
    // vueltas: apenas temblorosas en ralentí; en el corte, tartamudea
    const temblor = m.jugador ? Math.sin(t * 7.3) * 0.004 + Math.sin(t * 17.1) * 0.003 : 0, rpm = D.ralenti + (D.corte - D.ralenti) * (m.rpm + temblor * (1.2 - m.rpm)); v.rpm.offset.setTargetAtTime(rpm * doppler, t, suave);
    vol *= 0.5 + 0.5 * m.rpm; if (m.jugador && m.rpm > 0.985 && m.carga > 0.5) vol *= Math.sin(t * 100) > 0 ? 1 : 0.45;
    if (m.jugador) { const b = lim(Math.log(rpm / D.ralenti) / Math.log(D.corte / D.ralenti)) * (BANDAS - 1), k = Math.min(BANDAS - 2, Math.floor(b)), u = b - k, con = Math.sqrt(m.carga), sin = Math.sqrt(1 - m.carga * 0.85); for (let i = 0; i < BANDAS; i++) { const w = i === k ? Math.cos((u * Math.PI) / 2) ** 0.8 : i === k + 1 ? Math.sin((u * Math.PI) / 2) ** 0.8 : 0; v.gan[i * 2].gain.setTargetAtTime(w * con * vol, t, suave); v.gan[i * 2 + 1].gain.setTargetAtTime(w * sin * vol, t, suave); } }
    else { const u = lim((m.rpm - 0.25) / 0.5), q = vol * (0.5 + 0.5 * m.carga); v.gan[0].gain.setTargetAtTime(Math.cos((u * Math.PI) / 2) * q, t, suave); v.gan[1].gain.setTargetAtTime(Math.sin((u * Math.PI) / 2) * q, t, suave); }
  }

  // ---- rodar: viento, asfalto, goma y chapa continuos ----
  /** Todos los cuadros con el auto del jugador. velocidad en m/s; derrape y raspon 0..1. `suelo`: qué pisa; `techo`: bajo qué está (eco). Si no se llama, el viento sale de la velocidad de la cámara. */
  rodar(velocidad: number, derrape: number, enPiso: boolean, raspon = 0, suelo: Suelo = 'asfalto', techo: Techo | null = null) { if (!this.ctx) return; this.rodarVisto = this.reloj(); this.suelo = suelo; this.eco.poner(techo); this.sonarRodar(lim(velocidad, 0, 130), lim(derrape), enPiso, lim(raspon)); }
  private suelo: Suelo = 'asfalto';
  private sonarRodar(v: number, der: number, piso: boolean, ras: number) {
    const u = v / 85, S = SUELOS[this.suelo]; let turbo = 0, rpmJ = 0; for (const m of this.motores.values()) if (m.jugador) { const D = PERFILES[m.perfil]; rpmJ = m.rpm; m.soplo += (m.rpm * m.carga - m.soplo) * 0.06; turbo = D.turbo * m.soplo; }
    this.ambiente('viento', 0.26 * u * u * (piso ? 1 : 1.35), 0.7 + 0.6 * u, 700 + 5500 * u); this.ambiente('rodadura', piso ? 0.2 * S.asfalto * Math.min(1, u * 1.2) : 0, 0.55 + 0.7 * u, 1200 + 2600 * u);
    this.ambiente('goma', piso ? 0.36 * S.goma * der * Math.min(1, v / 12) : 0, S.agudo * (0.86 + 0.28 * Math.min(1, u) + 0.06 * der), 7000); for (const k of ['tierra', 'adoquin', 'pasto'] as const) { const p = S.propio; if (p?.[0] === k) this.ambiente(k, piso ? p[1] * Math.min(1, v / 26) * (1 + 0.7 * der) : 0, p[2] * (0.72 + 0.6 * Math.min(1, u) + 0.12 * der), p[3] * (0.55 + 0.45 * Math.min(1, u * 1.6))); else this.ambiente(k, 0, 1, 3000); } const q = (this.reloj() - this.roza.t) / Math.max(0.1, this.roza.dura), sigue = q >= 0 && q < 1 ? this.roza.vol * Math.min(1, q * 8) * (1 - q) ** 1.2 : 0; this.ambiente('raspado', Math.max(0.3 * ras * Math.min(1, v / 10), 0.42 * sigue), 0.75 + 0.5 * u, 9000); this.ambiente('turbina', 0.1 * turbo * turbo, 0.7 + 1.1 * turbo + 0.2 * rpmJ, 9000);
  }
  private ambiente(n: Ambiente, vol: number, vel: number, corte: number) {
    const c = this.ctx!; let a = this.ambientes.get(n);
    if (!a) { if (vol < 0.01) return; const l = this.listos.get(`bucle:${n}`); if (!l?.length) { void this.pedir(`bucle:${n}`); return; } const f = c.createBufferSource(), g = c.createGain(), b = c.createBiquadFilter(); f.buffer = l[0].buf; f.loop = true; g.gain.value = 0; b.type = 'lowpass'; b.Q.value = 0.3; f.connect(b); b.connect(g); g.connect(this.nMotor); f.start(0, 0); a = { f, g, b }; this.ambientes.set(n, a); }
    const t = c.currentTime, k = n === 'goma' || n === 'raspado' ? 0.035 : 0.09; a.g.gain.setTargetAtTime(vol, t, k); a.f.playbackRate.setTargetAtTime(vel, t, k); a.b.frequency.setTargetAtTime(corte, t, k);
  }

  // ---- oyente y cuadro ----
  /** Una vez por cuadro, después de los motor(...). */
  oyente(camara: THREE.Camera) {
    if (!this.ctx) return; const e = camara.matrixWorld.elements, t = this.reloj(), dt = t - this.ot, x = e[12], y = e[13], z = e[14];
    if (this.ot >= 0 && dt > 0.004) { const vx = (x - this.ox) / dt, vy = (y - this.oy) / dt, vz = (z - this.oz) / dt, k = Math.min(1, dt * 10); if (vx * vx + vy * vy + vz * vz < 25000) { this.ovx += (vx - this.ovx) * k; this.ovy += (vy - this.ovy) * k; this.ovz += (vz - this.ovz) * k; } }
    this.ox = x; this.oy = y; this.oz = z; this.rx = e[0]; this.ry = e[1]; this.rz = e[2]; const l = Math.hypot(e[8], e[10]) || 1; this.fx = -e[8] / l; this.fz = -e[10] / l; this.ot = t; this.cuadro++; this.actualizar(t);
  }
  private actualizar(t: number) {
    const L = this.cerca; L.length = 0; for (const m of this.motores.values()) { if (t - m.visto > 0.5) { this.soltar(m); this.motores.delete(m.id); continue; } m.dist = m.jugador ? 0 : Math.hypot(m.x - this.ox, m.y - this.oy, m.z - this.oz) - (m.voz ? 6 : 0); L.push(m); } // histéresis: el que ya suena tiene ventaja
    L.sort((a, b) => a.dist - b.dist); const tope = this.movil ? 3 : 5; let n = 0;
    for (const m of L) { const suena = m.jugador || (n < tope && m.dist < 160); if (!m.jugador && suena) n++; if (m.voz && (!suena || m.voz.jugador !== m.jugador || m.voz.perfil !== m.perfil)) this.soltar(m); if (suena && !m.voz) this.encender(m); if (m.voz && (m.jugador || (this.cuadro & 1) === 0)) { m.dist += m.jugador ? 0 : 6; this.mezclarMotor(m, m.jugador ? 0.34 : 0.4); } }
    if (t - this.rodarVisto > 0.3) this.suelo = 'asfalto', this.sonarRodar(L.length ? Math.hypot(this.ovx, this.ovz) : 0, 0, L.length > 0, 0);
  }

  // ---- música ----
  private pistaDe(t: Tema): Pista { void t; return this.elegida; }
  private traerTema(p: Pista) { if (p === 'ninguna' || !this.ctx) return Promise.resolve(null); let q = this.temas.get(p); if (!q) { for (const k of this.temas.keys()) if (k !== this.tocando?.p) this.temas.delete(k); /* un tema ocupa unos 30 MB ya abierto: se guarda uno solo además del que suena */ q = this.leer(`/musica/${p}.mp3`).catch((e) => { console.warn('[audio]', e); this.temas.delete(p); return null; }); this.temas.set(p, q); } return q; }
  /** Qué tema suena en las carreras; `ninguna` calla también el menú. */
  elegirMusica(p: Pista) { if (p === this.elegida) return; this.elegida = p === 'ninguna' || Object.hasOwn(TEMAS, p) ? p : 'adrenalina'; const t = this.quiere; if (t) { this.quiere = null; this.musica(t); } }
  musica(nombre: Tema | null) {
    if (this.quiere === nombre) return; this.quiere = nombre; if (!this.ctx) return; const p = nombre && this.pistaDe(nombre), ya = this.tocando;
    if (ya && p === ya.p) { ya.t = nombre!; ya.g.gain.setTargetAtTime(GAN_TEMA[nombre!], this.ctx.currentTime, 0.4); return; }
    if (ya) { const t = this.ctx.currentTime; ya.g.gain.cancelScheduledValues(t); ya.g.gain.setTargetAtTime(0, t, 0.25); ya.s.stop(t + 1.5); ya.r?.stop(t + 1.5); ya.s.onended = () => ya.g.disconnect(); this.tocando = null; } if (!p || p === 'ninguna') return;
    void this.traerTema(p).then((b) => {
      if (!b || this.quiere !== nombre || this.pistaDe(nombre!) !== p || this.tocando) return; const c = this.ctx!, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + 0.05, [a, z] = TEMAS[p].vuelta;
      s.buffer = b; s.loop = true; s.loopStart = a; s.loopEnd = z; s.connect(g); g.connect(this.cuerpo); g.gain.value = GAN_TEMA[nombre!]; s.start(t);
      // percusión propia encima del tema: un bucle de 4 compases con el mismo pulso, enganchado en fase; se abre con la emoción
      const R = TEMAS[p].ritmo, k = c.createGain(); k.gain.value = 0; k.connect(g); let r: AudioBufferSourceNode | null = null; if (R) { let q = this.percusion.get(p); if (!q) { const m = percutir(R.bpm); q = new AudioBuffer({ numberOfChannels: 2, length: m[0].length, sampleRate: FS }); m.forEach((x, i) => q!.copyToChannel(x as Float32Array<ArrayBuffer>, i)); this.percusion.set(p, q); } const largo = (16 * 60) / R.bpm, de = a + (R.fase * 60) / R.bpm; r = c.createBufferSource(); r.buffer = q; r.loop = true; r.loopStart = 0; r.loopEnd = largo; r.connect(k); r.start(t, (((-de) % largo) + largo) % largo); }
      this.animo = -1; this.tocando = { s, g, r, k, p, t: nombre! };
    });
  }

  /** Todos los cuadros de una carrera. `n` 0..1: abre percusión y graves y apura apenas el tema. `tapada`: durante el video de una SÚPER la música queda como del otro lado de una pared. */
  emocion(n: number, tapada = false) {
    const c = this.ctx, q = this.tocando; if (!c || !q || q.t !== 'carrera') return; n = lim(n); if (tapada === this.tapada && Math.abs(n - this.animo) < 0.02 && !(n === 0 && this.animo > 0)) return; const t = c.currentTime;
    if (tapada !== this.tapada || this.animo < 0) this.tapa.frequency.setTargetAtTime(tapada ? 420 : 20000, t, tapada ? 0.25 : 0.05); this.tapada = tapada; this.animo = n;
    q.k.gain.setTargetAtTime(tapada ? 0 : 0.3 * lim((n - 0.15) / 0.75) ** 1.2, t, 0.35); this.cuerpo.gain.setTargetAtTime(4.5 * n, t, 0.5); q.g.gain.setTargetAtTime(GAN_TEMA.carrera * (1 + 0.14 * n), t, 0.4);
    const v = 1 + 0.03 * lim((n - 0.5) / 0.5); q.s.playbackRate.setTargetAtTime(v, t, 1.2); q.r?.playbackRate.setTargetAtTime(v, t, 1.2);
  }
  /** El impacto: un instante sin música y vuelve de golpe con todo. */
  caida() { const c = this.ctx, q = this.tocando; if (!c || !q) return; const t = c.currentTime, g = this.tapa.frequency; this.tapada = false; g.cancelScheduledValues(t); g.setTargetAtTime(180, t, 0.02); g.setTargetAtTime(20000, t + 0.75, 0.09); }

  volumen(v: { general?: number; musica?: number; efectos?: number }) {
    Object.assign(this.vol, Object.fromEntries(Object.entries(v).filter(([, x]) => Number.isFinite(x)).map(([k, x]) => [k, lim(x as number)]))); if (!this.ctx) return; const t = this.ctx.currentTime;
    this.nGeneral.gain.setTargetAtTime(this.vol.general, t, 0.03); this.nMusica.gain.setTargetAtTime(this.vol.musica * NIVEL_MUSICA, t, 0.03); this.nEfectos.gain.setTargetAtTime(this.vol.efectos, t, 0.03);
  }
  private sosegar() { const q = this.tocando; this.animo = -1; this.tapada = false; if (!this.ctx) return; const t = this.ctx.currentTime; this.tapa.frequency.cancelScheduledValues(t); this.tapa.frequency.setTargetAtTime(20000, t, 0.2); this.cuerpo.gain.setTargetAtTime(0, t, 0.3); if (q) { q.k.gain.setTargetAtTime(0, t, 0.3); for (const s of [q.s, q.r]) s?.playbackRate.setTargetAtTime(1, t, 0.3); } }
  /** Pausa del juego: calla motores y ambiente, la música sigue bajita. */
  pausa(si: boolean) { if (!this.ctx) return; const t = this.ctx.currentTime; this.nMotor.gain.setTargetAtTime(si ? 0 : 1, t, 0.05); this.crudo.gain.setTargetAtTime(si ? 0.6 : 1, t, 0.05); }
  /** Al salir de una carrera: corta motores y ambiente. */
  limpiar() { this.sosegar(); this.suelo = 'asfalto'; if (this.ctx) this.eco.poner(null); for (const id of [...this.motores.keys()]) this.quitarMotor(id); if (this.ctx) for (const a of this.ambientes.values()) a.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1); }
}

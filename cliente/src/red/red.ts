// Cliente de red. Protocolo: docs/PROTOCOLO.md. No depende de THREE ni del DOM (corre también en Node para las pruebas).
import type { EstadoAuto, Horario, Modo } from '../nucleo/tipos.ts';
import { BYTES_AUTO, CABECERA, MAX_AUTOS, TIPO_ESTADOS, TIPO_FOTO, VERSION, escribirAuto, estadoVacio, leerAuto } from './codec.ts';
import type { MuestraRed } from './codec.ts';
export type { MuestraRed } from './codec.ts';

export interface ConfigSala { circuito: string; modo: Modo; vueltas: number; horario: Horario; dificultad: number; /** completar hasta 8 con bots */ bots: boolean }
export interface JugadorSala { id: string; nombre: string; auto: string; color: number; piloto: string; listo: boolean; conectado: boolean; /** 0 sin voz, 1 escucha, 2 micrófono abierto (red/voz.ts) */ voz?: 0 | 1 | 2 }
/** lo que se dicen dos navegadores para conectarse la voz; el servidor lo pasa sin mirarlo */
export interface Senal { k: number; sdp?: { type: 'offer' | 'answer'; sdp: string }; cand?: RTCIceCandidateInit[]; /** el que espera la llamada pide que lo llamen */ pedir?: boolean }
export interface EstadoSala { codigo: string; publica: boolean; estado: 'espera' | 'cargando' | 'carrera'; config: ConfigSala; anfitrion: string; /** hora de servidor en que larga sola (0 = no) */ cuentaEn: number; max: number; jugadores: JugadorSala[] }
export interface SalaPublica { codigo: string; anfitrion: string; jugadores: number; max: number; config: ConfigSala }
/** una sala prendida, como la ve cualquiera en la pantalla Online; `codigo` null = hace falta el código */
export interface SalaActiva { codigo: string | null; publica: boolean; estado: 'espera' | 'cargando' | 'carrera'; anfitrion: string; jugadores: number; max: number; config: ConfigSala }
export interface Tablero { activas: number; max: number; salas: SalaActiva[] }
export interface AutoCarrera { slot: number; id: string; nombre: string; bot: boolean; auto: string; color: number; piloto: string }
export interface DetonacionRed { id: string; slot: number; nivel: 1 | 2; /** hora de servidor del disparo */ t: number; /** energía que le queda al que disparó */ energia: number; /** cuántas veces voló ya */ vez?: number; /** a qué auto se la tiraron, y cómo le va */ blanco?: number; destino?: Destino }
export type Destino = 'pleno' | 'esquiva' | 'tarde';
export interface Preparacion {
  config: ConfigSala; semilla: number; /** metros de progreso para terminar (0 en eliminación) */ meta: number; rutas: string[]; /** slots en orden de salida: grilla[0] larga primero */ grilla: number[];
  anfitrion: string; autos: AutoCarrera[]; /** mi auto; -1 = espectador */ slot: number;
  /** presentes al volver a una carrera empezada */
  reanudado?: boolean; detonaciones?: DetonacionRed[]; largadaEn?: number; eliminados?: { slot: number; puesto: number }[]; llegadas?: { slot: number; tiempo: number }[]; abandonos?: number[]; /** hora de servidor de la próxima eliminación y del cierre, 0 = no hay */ proxElim?: number; cierraEn?: number;
}
export interface FilaResultado { slot: number; id: string; nombre: string; bot: boolean; puesto: number; /** ms, null = no llegó */ tiempo: number | null; distancia: number; eliminado: boolean; abandono: boolean }
export interface BotDef { nombre?: string; auto: string; color: number; piloto?: string }
export type CodigoError = 'codigo_invalido' | 'sala_llena' | 'en_carrera' | 'ya_en_sala' | 'sin_sala' | 'no_sos_anfitrion' | 'faltan_jugadores' | 'demasiados_intentos' | 'servidor_lleno' | 'muchas_salas' | 'codigo_malo' | 'codigo_ocupado' | 'version_distinta' | 'sin_conexion' | 'mensaje_desconocido';
export const TEXTO_ERROR: Record<CodigoError, string> = {
  codigo_invalido: 'No hay ninguna sala con ese código.', sala_llena: 'La sala está completa.', en_carrera: 'Esa sala ya está corriendo. Probá en un rato.', ya_en_sala: 'Ya estás en una sala.', sin_sala: 'No estás en ninguna sala.',
  no_sos_anfitrion: 'Eso sólo lo puede hacer el anfitrión.', faltan_jugadores: 'Hace falta otro jugador, o activá los bots.', demasiados_intentos: 'Demasiados códigos equivocados. Esperá un minuto.', servidor_lleno: 'Ya están ocupadas todas las salas. Entrá a una abierta o probá en un rato.', muchas_salas: 'Desde tu conexión ya hay salas armadas. Usá una de esas o cerrala.',
  codigo_malo: 'El código lleva de 4 a 10 letras o números, sin espacios.', codigo_ocupado: 'Ese código ya lo está usando otra sala. Elegí otro.',
  version_distinta: 'Hay una versión nueva del juego. Recargá la página.', sin_conexion: 'No se pudo conectar con el servidor.', mensaje_desconocido: 'El servidor no entendió el pedido.',
};
export type MotivoNo = 'usada' | 'sin_energia' | 'super_usada' | 'otra_super' | 'lejos' | 'fuera' | 'no_empezo' | 'no_existe' | 'ajeno';
export interface EventosRed {
  conectado: { id: string; nombre: string; reanudado: boolean };
  /** se cortó y está reintentando */ reconectando: { intento: number };
  /** se perdió del todo (o desconectar()) */ desconectado: { motivo: string };
  error: { codigo: CodigoError; texto: string };
  sala: EstadoSala; salas: SalaPublica[]; fuera: { motivo: 'saliste' | 'cerrada' | 'dormida' };
  preparar: Preparacion; largada: { en: number };
  detonacion: DetonacionRed; detonacion_no: { id: string; slot: number; motivo: MotivoNo };
  eliminado: { slot: number; puesto: number; quedan: number; t: number; /** hora de servidor de la próxima, 0 = no hay */ proxima: number };
  llegada: { slot: number; tiempo: number; puesto: number }; cierre: { en: number }; resultados: { filas: FilaResultado[] };
  /** cambió quién simula los bots: mirar red.soyAnfitrion */ anfitrion: { id: string; slot: number };
  caida: { id: string; slot: number; hasta: number }; regreso: { id: string; slot: number }; abandono: { slot: number };
  /** una trampa mía reventó a alguien que maneja otra máquina */ destrozo: { slot: number; autor: number };
  /** esa trampa vuelve a estar lista */ rearmada: { id: string };
  /** voz: mensaje de otra persona de la sala, y servidores para conectarse */ senal: { de: string; datos: Senal }; hielo: { servidores: RTCIceServer[] };
}

const HISTORIA = 16, CADA = 48;
interface Pista { n: number; cab: number; t: Float64Array; m: MuestraRed[] }
const guardado = { get: () => { try { return sessionStorage.getItem('rye.sesion'); } catch { return null; } }, set: (v: string | null) => { try { if (v) sessionStorage.setItem('rye.sesion', v); else sessionStorage.removeItem('rye.sesion'); } catch { /* modo privado o Node */ } } };

export class Red {
  /** quedó una sala abierta en esta pestaña (recargó la página) */ static haySesion() { return !!guardado.get(); }
  id = ''; nombre = ''; sala: EstadoSala | null = null; carrera: Preparacion | null = null; largadaEn = 0;
  /** ms de ida y vuelta */ latencia = 0;
  /** retardo de interpolación en uso (ms): ~100 en red local, sube solo si la red es peor */ retardo = 100;
  estado: 'cerrada' | 'conectando' | 'abierta' | 'reconectando' = 'cerrada';
  private ws: WebSocket | null = null; private url: string; private token: string | null;
  private oyentes = new Map<string, Set<(v: never) => void>>();
  private desfase = 0; private muestrasReloj: { ida: number; d: number }[] = []; private relojListo = false;
  private pulso: ReturnType<typeof setInterval> | undefined; private reintento: ReturnType<typeof setTimeout> | undefined; private intentos = 0; private cortadoEn = 0;
  private pistas: Pista[] = Array.from({ length: MAX_AUTOS }, () => ({ n: 0, cab: 0, t: new Float64Array(HISTORIA), m: Array.from({ length: HISTORIA }, () => ({ slot: 0, estado: estadoVacio(), progreso: 0, energia: 0 })) }));
  private salida = new DataView(new ArrayBuffer(CABECERA + MAX_AUTOS * BYTES_AUTO)); private ultimoEnvio = 0; private atraso = 60;

  /** Sin url usa el mismo origen de la página (/ws). `token` permite retomar una sesión (por defecto la de esta pestaña). */
  constructor(url?: string, token?: string) { this.url = url ?? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`; this.token = token ?? guardado.get(); }

  en<K extends keyof EventosRed>(ev: K, f: (v: EventosRed[K]) => void): () => void { let s = this.oyentes.get(ev); if (!s) this.oyentes.set(ev, (s = new Set())); s.add(f as never); return () => { s.delete(f as never); }; }
  private emitir<K extends keyof EventosRed>(ev: K, v: EventosRed[K]) { for (const f of this.oyentes.get(ev) ?? []) try { (f as (v: EventosRed[K]) => void)(v); } catch (e) { console.error('[red]', ev, e); } }

  /** Se resuelve con el saludo del servidor. Rechaza si no se puede conectar en 6 s. */
  conectar(nombre: string): Promise<void> {
    this.nombre = nombre;
    if (this.estado === 'abierta') { this.mandar({ tipo: 'nombre', nombre }); return Promise.resolve(); }
    if (this.estado !== 'cerrada') this.desconectar();
    return new Promise((ok, mal) => {
      this.estado = 'conectando'; let hecho = false;
      const quitar = this.en('conectado', () => { hecho = true; clearTimeout(limite); quitar(); ok(); });
      const falla = () => { if (hecho) return; hecho = true; clearTimeout(limite); quitar(); this.cerrar(); this.estado = 'cerrada'; mal(new Error(TEXTO_ERROR.sin_conexion)); };
      const limite = setTimeout(falla, 6000); this.abrir(falla);
    });
  }
  /** Corta y olvida la sesión (si estaba en una sala, sale). */
  desconectar() { const antes = this.estado; if (antes === 'abierta') this.mandar({ tipo: 'salir' }); this.cerrar(); this.token = null; guardado.set(null); this.sala = null; this.carrera = null; this.estado = 'cerrada'; if (antes !== 'cerrada') this.emitir('desconectado', { motivo: 'saliste' }); }
  /** Sólo pruebas: corta el cable sin avisar. */
  simularCorte() { this.ws?.close(4000, 'corte'); }

  private cerrar() { clearInterval(this.pulso); clearTimeout(this.reintento); const w = this.ws; this.ws = null; if (w) { w.onclose = w.onmessage = w.onopen = w.onerror = null; try { w.close(); } catch { /* ya cerrada */ } } }
  private abrir(alFallar?: () => void) {
    let w: WebSocket; try { w = new WebSocket(this.url); } catch { alFallar?.(); return; }
    this.ws = w; w.binaryType = 'arraybuffer'; let saludada = false;
    w.onopen = () => { this.muestrasReloj.length = 0; w.send(JSON.stringify({ tipo: 'hola', version: VERSION, nombre: this.nombre, token: this.token ?? undefined })); let k = 0; const ping = () => { if (w.readyState === 1) w.send(JSON.stringify({ tipo: 'ping', t: performance.now() })); }; ping(); clearInterval(this.pulso); this.pulso = setInterval(() => { if (k++ < 8 || k % 10 === 0) ping(); }, 200); };
    w.onmessage = (e) => { if (typeof e.data === 'string') { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.tipo === 'bienvenida') saludada = true; this.recibir(m); } else this.recibirFoto(new DataView(e.data as ArrayBuffer)); };
    w.onclose = (e) => {
      if (this.ws !== w) return; this.ws = null; clearInterval(this.pulso);
      if (alFallar && !saludada) return alFallar();
      if (e.code === 4001 || e.code === 1008) return this.perder(e.code === 4001 ? 'Abriste el juego en otra pestaña.' : 'El servidor cerró la conexión.');
      this.reconectar();
    };
  }
  private reconectar() {
    if (this.estado !== 'reconectando') { this.estado = 'reconectando'; this.intentos = 0; this.cortadoEn = performance.now(); }
    if (performance.now() - this.cortadoEn > (this.sala ? 15000 : 30000)) return this.perder('Se perdió la conexión con el servidor.');
    this.emitir('reconectando', { intento: ++this.intentos });
    this.reintento = setTimeout(() => { this.abrir(); const w = this.ws; setTimeout(() => { if (w && this.ws === w && w.readyState === 0) w.close(); }, 4000); }, this.intentos === 1 ? 150 : Math.min(2500, 400 * 1.6 ** this.intentos));
  }
  private perder(motivo: string) { this.cerrar(); this.estado = 'cerrada'; this.sala = null; this.carrera = null; this.token = null; guardado.set(null); this.emitir('desconectado', { motivo }); }
  private mandar(o: object) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(o)); else if (this.estado === 'cerrada') this.emitir('error', { codigo: 'sin_conexion', texto: TEXTO_ERROR.sin_conexion }); }

  // ---- salas ----
  /** `codigo` elegido por la persona; vacío = lo inventa el servidor */
  crearSala(publica: boolean, config: Partial<ConfigSala>, codigo = '') { this.mandar({ tipo: 'crear', publica, config, codigo: codigo || undefined }); }
  unirse(codigo: string) { this.mandar({ tipo: 'unirse', codigo }); }
  partidaRapida(config: Partial<ConfigSala> = {}) { this.mandar({ tipo: 'rapida', config }); }
  listarPublicas() { this.mandar({ tipo: 'listar' }); }
  salirDeSala() { this.mandar({ tipo: 'salir' }); }
  listo(si: boolean) { this.mandar({ tipo: 'listo', listo: si }); }
  elegirAuto(auto: string, color: number, piloto: string) { this.mandar({ tipo: 'auto', auto, color, piloto }); }
  /** sólo anfitrión */ configurar(config: Partial<ConfigSala>, publica?: boolean) { this.mandar({ tipo: 'config', config, publica }); }
  /** sólo anfitrión: larga ya. `bots` = aspecto de los que completan la grilla */ iniciar(bots: BotDef[] = []) { this.mandar({ tipo: 'iniciar', bots: bots.slice(0, 7) }); }
  /** Avisar cuando el mundo terminó de cargar; al estar todos llega `largada`. */ cargado() { this.mandar({ tipo: 'cargado' }); }
  /** voz: si escucho y si tengo el micrófono abierto */ voz(nivel: 0 | 1 | 2) { if (this.estado === 'abierta') this.mandar({ tipo: 'voz', nivel }); }
  senal(para: string, datos: Senal) { if (this.estado === 'abierta') this.mandar({ tipo: 'senal', para, datos }); }
  pedirHielo() { if (this.estado === 'abierta') this.mandar({ tipo: 'hielo' }); }
  get soyAnfitrion() { return !!this.sala && this.sala.anfitrion === this.id; }
  get miSlot() { return this.carrera?.slot ?? -1; }

  // ---- carrera ----
  /** Hora del servidor (ms), suave y monótona a efectos prácticos. */
  ahora() { return performance.now() + this.desfase; }
  /** Pedir una detonación. No disparar nada hasta que llegue el evento `detonacion` (también le llega al que la pidió). */
  detonar(id: string, energia: number, slot = this.miSlot, blanco?: number, destino?: Destino) { this.mandar({ tipo: 'detonar', id, slot, energia: Math.max(0, Math.min(3, energia)), blanco, destino }); }
  /** Reventó un auto que manejo yo, por la trampa de otro. */
  destrozo(slot: number, autor: number) { this.mandar({ tipo: 'destrozo', slot, autor }); }
  /** La pestaña quedó en segundo plano (o volvió). */
  oculto(si: boolean) { if (this.estado === 'abierta') this.mandar({ tipo: 'oculto', oculto: si }); }
  /** ms desde la última muestra de ese auto */
  edadDe(slot: number) { const p = this.pistas[slot]; return p?.n ? this.ahora() - p.t[(p.cab + HISTORIA - 1) % HISTORIA] : Infinity; }
  /** Llamar todos los cuadros con mi auto (y los bots, si soy anfitrión): solo envía a 20 Hz. */
  enviarEstados(lista: readonly MuestraRed[]) {
    const h = performance.now(), w = this.ws; if (h - this.ultimoEnvio < CADA || !w || w.readyState !== 1 || !this.carrera || !this.relojListo || !lista.length || w.bufferedAmount > 16384) return;
    this.ultimoEnvio = h - this.ultimoEnvio > CADA * 2 ? h : this.ultimoEnvio + CADA;
    const n = Math.min(MAX_AUTOS, lista.length), d = this.salida; d.setUint8(0, TIPO_ESTADOS); d.setUint8(1, n); d.setUint32(2, Math.max(0, Math.round(this.ahora())), true);
    for (let i = 0; i < n; i++) escribirAuto(d, CABECERA + i * BYTES_AUTO, lista[i], Math.max(0, this.carrera.rutas.indexOf(lista[i].estado.ruta)));
    w.send(new Uint8Array(d.buffer as ArrayBuffer, 0, CABECERA + n * BYTES_AUTO));
  }

  private recibirFoto(d: DataView) {
    if (d.byteLength < CABECERA || d.getUint8(0) !== TIPO_FOTO || !this.carrera) return;
    const n = d.getUint8(1), t = d.getUint32(2, true); if (n > MAX_AUTOS || d.byteLength !== CABECERA + n * (BYTES_AUTO + 2)) return;
    const llega = this.ahora();
    for (let i = 0; i < n; i++) {
      const o = CABECERA + i * (BYTES_AUTO + 2), tm = t - d.getUint16(o, true), slot = d.getUint8(o + 2); if (slot >= MAX_AUTOS) continue;
      const p = this.pistas[slot]; if (p.n && tm <= p.t[(p.cab + HISTORIA - 1) % HISTORIA]) continue;
      leerAuto(d, o + 2, p.m[p.cab], this.carrera.rutas); p.t[p.cab] = tm; p.cab = (p.cab + 1) % HISTORIA; p.n = Math.min(HISTORIA, p.n + 1);
      // cuánto tarda en llegarme una muestra: sube rápido, baja lento
      const a = Math.max(0, Math.min(1000, llega - tm)); this.atraso += (a - this.atraso) * (a > this.atraso ? 0.2 : 0.01);
    }
    const quiere = Math.max(100, Math.min(300, this.atraso + 45)); this.retardo += Math.max(-1, Math.min(4, quiere - this.retardo));
  }
  /**
   * Escribe en `sale` el estado interpolado de un auto remoto (`retardo` ms atrás; extrapola hasta 250 ms si falta información).
   * Devuelve false si todavía no hay datos. `sale` no puede ser un objeto compartido con otro auto.
   */
  estadoDe(slot: number, sale: EstadoAuto, t = this.ahora() - this.retardo): boolean {
    const p = this.pistas[slot]; if (!p || !p.n) return false;
    let j = (p.cab + HISTORIA - 1) % HISTORIA; const ult = j;
    let k = 0; while (k < p.n - 1 && p.t[j] > t) { j = (j + HISTORIA - 1) % HISTORIA; k++; }
    const A = p.m[j].estado, ta = p.t[j];
    if (j === ult || t <= ta) {
      Object.assign(sale, A); const e = Math.max(0, Math.min(0.25, (t - ta) / 1000)); // extrapolación corta, girando con el auto
      if (e > 0 && !A.destruido) { const g = A.velRumbo * e * 0.5, c = Math.cos(g), s = Math.sin(g); sale.x += (A.vx * c + A.vz * s) * e; sale.z += (A.vz * c - A.vx * s) * e; if (!A.enPiso) sale.y += A.vy * e - 4.9 * e * e; sale.rumbo += A.velRumbo * e; sale.s += Math.hypot(A.vx, A.vz) * e; }
      return true;
    }
    const i = (j + 1) % HISTORIA, B = p.m[i].estado, dt = (p.t[i] - ta) / 1000, u = (t - ta) / (p.t[i] - ta);
    const salto = Math.hypot(B.x - A.x, B.z - A.z) > 25 + 100 * dt; // reapareció en otro lado
    Object.assign(sale, u < 0.5 ? A : B); if (salto) return true;
    const u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = (u3 - 2 * u2 + u) * dt, h3 = 3 * u2 - 2 * u3, h4 = (u3 - u2) * dt;
    sale.x = h1 * A.x + h2 * A.vx + h3 * B.x + h4 * B.vx; sale.y = A.y + (B.y - A.y) * u; sale.z = h1 * A.z + h2 * A.vz + h3 * B.z + h4 * B.vz;
    const m = (a: number, b: number) => a + (b - a) * u, g = (a: number, b: number) => { const q = b - a; return a + (q - Math.PI * 2 * Math.round(q / (Math.PI * 2))) * u; };
    sale.rumbo = g(A.rumbo, B.rumbo); sale.cabeceo = g(A.cabeceo, B.cabeceo); sale.rolido = g(A.rolido, B.rolido);
    sale.vx = m(A.vx, B.vx); sale.vy = m(A.vy, B.vy); sale.vz = m(A.vz, B.vz); sale.velRumbo = m(A.velRumbo, B.velRumbo); sale.direccion = m(A.direccion, B.direccion);
    sale.derrapando = m(A.derrapando, B.derrapando); sale.rebufo = m(A.rebufo, B.rebufo); sale.freno = m(A.freno, B.freno); sale.aceleracion = m(A.aceleracion, B.aceleracion); sale.lateral = m(A.lateral, B.lateral);
    if (A.ruta === B.ruta && Math.abs(B.s - A.s) < 50) sale.s = m(A.s, B.s); if (Math.abs(B.sPrincipal - A.sPrincipal) < 50) sale.sPrincipal = m(A.sPrincipal, B.sPrincipal);
    return true;
  }
  /** Última muestra cruda (progreso y energía incluidos): para posiciones, y para tomar el control de los bots al pasar a ser anfitrión. */
  ultimaDe(slot: number): Readonly<MuestraRed> | null { const p = this.pistas[slot]; return p?.n ? p.m[(p.cab + HISTORIA - 1) % HISTORIA] : null; }

  private recibir(m: any) {
    switch (m.tipo) {
      case 'pong': {
        const h = performance.now(), ida = h - m.t; if (ida < 0 || ida > 5000) return;
        this.muestrasReloj.push({ ida, d: m.s + ida / 2 - h }); if (this.muestrasReloj.length > 12) this.muestrasReloj.shift();
        let b = this.muestrasReloj[0]; for (const x of this.muestrasReloj) if (x.ida < b.ida) b = x;
        this.latencia = this.latencia ? this.latencia * 0.8 + ida * 0.2 : ida;
        const q = b.d - this.desfase; this.desfase = !this.relojListo || Math.abs(q) > 150 ? b.d : this.desfase + Math.max(-4, Math.min(4, q)); this.relojListo = true; return;
      }
      case 'bienvenida':
        this.id = m.id; this.token = m.token; this.nombre = m.nombre; guardado.set(m.token);
        if (this.estado === 'reconectando' && !m.reanudado && this.sala) return this.perder('Se venció el tiempo para volver a la sala.');
        this.estado = 'abierta'; if (!this.relojListo) { this.desfase = m.s - performance.now(); } return this.emitir('conectado', { id: m.id, nombre: m.nombre, reanudado: m.reanudado });
      case 'error': return this.emitir('error', { codigo: m.codigo, texto: TEXTO_ERROR[m.codigo as CodigoError] ?? 'Error de red.' });
      case 'sala': delete m.tipo; this.sala = m; return this.emitir('sala', m);
      case 'salas': return this.emitir('salas', m.salas);
      case 'fuera': this.sala = null; this.carrera = null; return this.emitir('fuera', { motivo: m.motivo });
      case 'preparar': delete m.tipo; this.carrera = m; this.largadaEn = m.largadaEn ?? 0; if (this.sala) this.sala.anfitrion = m.anfitrion; for (const p of this.pistas) p.n = p.cab = 0; return this.emitir('preparar', m);
      case 'largada': this.largadaEn = m.en; return this.emitir('largada', { en: m.en });
      case 'anfitrion': if (this.sala) this.sala.anfitrion = m.id; return this.emitir('anfitrion', m);
      case 'resultados': this.emitir('resultados', m); this.carrera = null; return;
      case 'detonacion': case 'detonacion_no': case 'eliminado': case 'llegada': case 'cierre': case 'caida': case 'regreso': case 'abandono': case 'destrozo': case 'rearmada': case 'senal': case 'hielo': return this.emitir(m.tipo as 'detonacion', m);
    }
  }
}

// Salas, carreras y arbitraje. No sabe nada de HTTP: recibe conexiones ya abiertas.
import { randomInt, randomBytes } from 'node:crypto';
import * as C from '../cliente/src/red/codec.ts';
import { Pista } from '../cliente/src/nucleo/pista.ts';
import { CIRCUITOS } from '../cliente/src/datos/circuitos.ts';
import { autosRivales, primeraElim, REPETIBLES, RESPIRO } from '../cliente/src/carrera/logica.ts';
import { AUTOS } from '../cliente/src/autos/catalogo.ts';

export const REGLAS = {
  hz: 20, reconexion: 15000, esperaCarga: 60000, cuenta: 4000, cuentaListos: 5000, cierreTrasPrimero: 30000, cadaEliminacion: 20000, primeraEliminacion: 40000, hastaResultados: 1500,
  maxSalas: 6 /* a la vez, entre abiertas y con código: RYE_MAX_SALAS */, conexionesPorIP: 64, salasPorIP: 2 /* que arma una misma conexión a internet: RYE_SALAS_POR_IP */, salaDormida: 900000 /* ms sin que nadie toque nada en la sala: se cierra y libera el lugar */, silencioAnfitrion: 3000, velMax: 200 /* m/s sobre la principal: los atajos rinden más que la velocidad real */, energiaPorSegundo: 1, energiaDeGolpe: 1.5, margenRepetir: 400, entreSupers: 10000 /* cada una mueve el recorrido: de a una */,
  rearme: 25000 /* ms hasta que una trampa común vuelve a estar lista */, lejosParaRearmar: 420 /* m de camino que tiene que haber hasta la persona más cercana, y 260 en línea recta: igual que LogicaCarrera, nadie la ve reaparecer */, creditoDestrozo: 25000, metaPrueba: 0 /* m; sólo para pruebas: carreras cortitas */,
};
for (const [k, v] of [['maxSalas', 'RYE_MAX_SALAS'], ['salasPorIP', 'RYE_SALAS_POR_IP']]) { const n = Number(process.env[v]); if (Number.isInteger(n) && n > 0) REGLAS[k] = n; }
if (process.env.RYE_REGLAS) Object.assign(REGLAS, JSON.parse(process.env.RYE_REGLAS)); // sólo para pruebas
// Voz: el sonido va directo entre los navegadores. Si se cargó un puente de Cloudflare, se reparten credenciales que vencen; la clave nunca sale de acá.
const PUENTE = { id: process.env.RYE_TURN_ID ?? '', clave: process.env.RYE_TURN_CLAVE ?? '', hasta: 0, lista: Promise.resolve([]) };
function servidoresDeVoz() {
  if (!PUENTE.id || !PUENTE.clave) return PUENTE.lista; if (Date.now() < PUENTE.hasta) return PUENTE.lista; PUENTE.hasta = Date.now() + 4 * 3600000; // duran 8 h y se renuevan cada 4
  return (PUENTE.lista = fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(PUENTE.id)}/credentials/generate-ice-servers`, { method: 'POST', headers: { authorization: `Bearer ${PUENTE.clave}`, 'content-type': 'application/json' }, body: '{"ttl":28800}', signal: AbortSignal.timeout(2000) })
    .then(async (r) => { if (!r.ok) throw new Error(`respondió ${r.status}`); const { iceServers } = await r.json(); return Array.isArray(iceServers) ? iceServers : []; }).catch((e) => { console.error('[voz] el puente no anda:', e.message); PUENTE.hasta = Date.now() + 60000; return []; }));
}
const LETRAS = 'BCDFGHJKMNPQRSTWXYZ'; // sin vocales (no arma palabras), sin I/L/O ni V (se confunde con B al dictarla)
const MODOS = ['carrera', 'tramo', 'eliminacion'], HORARIOS = ['amanecer', 'dia', 'atardecer', 'noche'];
const BOTS = ['Tano', 'La Colo', 'Chelo', 'Pipa', 'Negra Sosa', 'Turco', 'Rulo', 'Mirta', 'Cachito', 'La Rusa']; // los mismos rivales de la carrera de un jugador
const inicio = performance.now();
export const ahora = () => Math.round(performance.now() - inicio + 1000);

const esObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const idSano = (v, def) => (typeof v === 'string' && /^[a-z0-9_-]{1,40}$/i.test(v) ? v : def);
const entero = (v, a, b, def) => (Number.isInteger(v) && v >= a && v <= b ? v : def);
const numero = (v, a, b, def) => (typeof v === 'number' && v >= a && v <= b ? v : def);
export function limpiarNombre(v, def = 'Piloto') {
  if (typeof v !== 'string') return def;
  const t = v.slice(0, 200).normalize('NFKC').replace(/[^\p{L}\p{N}\p{Emoji_Presentation} ._'!¡?¿-]/gu, '').replace(/\s+/g, ' ').trim();
  return [...t].slice(0, 16).join('').trim() || def;
}

// Geometría de cada circuito, calculada una vez
const pistas = new Map();
function datosDe(id) {
  let d = pistas.get(id);
  if (!d) {
    const def = CIRCUITOS[id], p = new Pista(def);
    d = { def, pista: p, rutas: p.rutas.map((r) => r.id), detonadores: new Map(def.detonadores.map((x) => [x.id, { nivel: x.nivel, x: x.x, z: x.z, atajo: x.tipo === 'abre_atajo', repite: REPETIBLES[x.tipo] ?? null, s: p.sDeRuta(x.ruta, p.carril(x.ruta).sDe(x.objetivo[0], x.objetivo[1])) }])) };
    pistas.set(id, d);
  }
  return d;
}
const metaDe = (cfg) => { if (cfg.modo === 'eliminacion') return 0; if (REGLAS.metaPrueba) return REGLAS.metaPrueba; const { pista, def } = datosDe(cfg.circuito); return def.cerrado ? pista.largo * (cfg.modo === 'tramo' ? 0.93 : cfg.vueltas) /* igual que LogicaCarrera.meta */ : pista.largo - pista.sLargada - 20; };

function validarConfig(v, base) {
  const c = { ...base }; if (!esObj(v)) return c;
  if (typeof v.circuito === 'string' && Object.hasOwn(CIRCUITOS, v.circuito)) c.circuito = v.circuito;
  if (MODOS.includes(v.modo)) c.modo = v.modo;
  if (HORARIOS.includes(v.horario)) c.horario = v.horario;
  c.vueltas = entero(v.vueltas, 1, 5, c.vueltas); c.dificultad = numero(v.dificultad, 0, 1, c.dificultad);
  if (typeof v.bots === 'boolean') c.bots = v.bots;
  if (!CIRCUITOS[c.circuito].cerrado) c.modo = 'tramo'; // un recorrido abierto se acaba: no da para vueltas ni eliminación
  return c;
}
const configBase = () => ({ circuito: Object.keys(CIRCUITOS)[0], modo: 'carrera', vueltas: 2, horario: 'atardecer', dificultad: 0.6, bots: true });

/** código elegido por quien arma la sala: 4 a 10 letras o números. null si no sirve */
const codigoSano = (v) => { const c = typeof v === 'string' ? v.trim().toUpperCase() : ''; return /^[A-Z0-9]{4,10}$/.test(c) ? c : null; };

export class Jugador {
  /** `ip` = null en la red de la casa: ahí no hay topes por conexión */
  constructor(ws, nombre, ip = null) { this.ip = ip; this.id = randomBytes(4).toString('hex'); this.token = randomBytes(18).toString('base64url'); this.ws = ws; this.nombre = nombre; this.sala = null; this.slot = -1; this.listo = false; this.cargado = false; this.auto = AUTOS[0].id; this.color = AUTOS[0].colores[0]; this.piloto = 'base'; this.caidoEn = 0; this.oculto = false; /** 0 sin voz, 1 escucha, 2 micrófono abierto */ this.voz = 0; }
  get conectado() { return this.ws !== null; }
  enviar(o) { this.crudo(JSON.stringify(o)); }
  crudo(b) { const w = this.ws; if (w && w.readyState === 1 && w.bufferedAmount < 262144) w.send(b); }
}

class Sala {
  constructor(casa, codigo, publica, config) { this.casa = casa; this.codigo = codigo; this.publica = publica; this.config = config; this.estado = 'espera'; this.jugadores = []; this.anfitrion = null; this.cuentaEn = 0; this.autos = null; this.usadaEn = ahora(); }
  difundir(o, menos) { const t = JSON.stringify(o); for (const j of this.jugadores) if (j !== menos) j.crudo(t); }
  resumen() {
    return { tipo: 'sala', codigo: this.codigo, publica: this.publica, estado: this.estado, config: this.config, anfitrion: this.anfitrion?.id ?? '', cuentaEn: this.cuentaEn, max: 8,
      jugadores: this.jugadores.map((j) => ({ id: j.id, nombre: j.nombre, auto: j.auto, color: j.color, piloto: j.piloto, listo: j.listo, conectado: j.conectado, voz: j.voz })) };
  }
  avisar() { this.usadaEn = ahora(); this.difundir(this.resumen()); }

  entrar(j) {
    if (this.jugadores.length >= 8) return 'sala_llena';
    if (this.estado !== 'espera') return 'en_carrera';
    let n = j.nombre; for (let k = 2; this.jugadores.some((o) => o.nombre === n); k++) n = `${[...j.nombre].slice(0, 13).join('')} ${k}`;
    j.nombre = n; j.sala = this; j.listo = false; j.slot = -1; this.jugadores.push(j); this.anfitrion ??= j; this.revisarListos(); this.avisar(); return null;
  }
  salir(j, porCaida = false) {
    const i = this.jugadores.indexOf(j); if (i < 0) return;
    this.jugadores.splice(i, 1); j.sala = null;
    const a = this.autos?.[j.slot]; if (a && a.jugador === j) { a.jugador = null; if (a.fin === null && !a.eliminado) { a.abandono = true; this.difundir({ tipo: 'abandono', slot: a.slot }); } }
    j.slot = -1; j.listo = false;
    if (!this.jugadores.length || this.jugadores.every((o) => !o.conectado && porCaida && ahora() - o.caidoEn >= REGLAS.reconexion)) return this.casa.cerrar(this);
    if (this.anfitrion === j) this.migrar();
    this.revisarListos(); this.avisar();
  }
  caer(j) { // se cortó la conexión: se le guarda el lugar
    j.ws = null; j.caidoEn = ahora(); j.listo = false;
    if (this.estado === 'espera') this.cuentaEn = 0;
    this.difundir({ tipo: 'caida', id: j.id, slot: j.slot, hasta: j.caidoEn + REGLAS.reconexion });
    if (this.anfitrion === j) this.migrar();
    this.avisar();
  }
  volver(j) {
    j.enviar({ ...this.resumen() }); this.difundir({ tipo: 'regreso', id: j.id, slot: j.slot }, j); this.avisar();
    if (this.estado !== 'espera') {
      j.enviar({ ...this.preparacion(), reanudado: true, slot: j.slot, detonaciones: this.detonaciones, largadaEn: this.largadaEn, proxElim: this.config.modo === 'eliminacion' ? this.proxElim : 0, cierraEn: this.primero ? this.primero + REGLAS.cierreTrasPrimero : 0, eliminados: this.autos.filter((a) => a.eliminado).map((a) => ({ slot: a.slot, puesto: a.eliminado })), llegadas: this.autos.filter((a) => a.fin !== null).map((a) => ({ slot: a.slot, tiempo: a.fin })), abandonos: this.autos.filter((a) => a.abandono).map((a) => a.slot) });
      this.foto(j);
    }
    if (!this.anfitrion?.conectado) this.migrar();
  }
  migrar(evitar = null) {
    const sirve = (j) => j.conectado && j !== this.anfitrion && j !== evitar, nuevo = this.jugadores.find((j) => sirve(j) && !j.oculto && (this.estado !== 'carrera' || (j.slot >= 0 && !this.autos[j.slot]?.abandono))) ?? this.jugadores.find((j) => sirve(j) && (this.estado !== 'carrera' || !this.autos[j.slot]?.abandono)) ?? (this.anfitrion && this.jugadores.includes(this.anfitrion) ? this.anfitrion : this.jugadores[0] ?? null);
    if (!nuevo || nuevo === this.anfitrion) return;
    this.anfitrion = nuevo; this.anfitrionDesde = ahora();
    this.difundir({ tipo: 'anfitrion', id: nuevo.id, slot: nuevo.slot });
  }
  revisarListos() { // todos listos (2 o más): larga sola en 5 s
    if (this.estado !== 'espera') return;
    const todos = this.jugadores.length >= 2 && this.jugadores.every((j) => j.listo && j.conectado);
    if (todos && !this.cuentaEn) this.cuentaEn = ahora() + REGLAS.cuentaListos; else if (!todos) this.cuentaEn = 0;
  }

  preparar(bots) {
    this.estado = 'cargando'; this.cuentaEn = 0; this.datos = datosDe(this.config.circuito); this.meta = metaDe(this.config); this.semilla = randomInt(2 ** 31);
    this.largadaEn = 0; this.detonaciones = []; this.primero = 0; this.cierraEn = 0; this.prepEn = ahora(); this.anfitrionDesde = ahora();
    const nuevo = (slot, jugador, d) => ({ slot, jugador, bot: !jugador, id: jugador?.id ?? `bot${slot}`, nombre: d.nombre, auto: d.auto, color: d.color, piloto: d.piloto, buf: Buffer.alloc(C.BYTES_AUTO), vista: null, t: 0, fresco: false, hay: false, progreso: 0, energia: jugador ? 2 : 0 /* las personas largan con dos cargas, igual que en logica.ts */, energiaDicha: jugador ? 2 : 0, cupo: REGLAS.energiaDeGolpe, energiaT: 0, superUsada: false, fin: null, eliminado: 0, abandono: false });
    this.autos = this.jugadores.filter((j) => j.conectado).map((j, i) => { j.slot = i; j.cargado = false; j.listo = false; return nuevo(i, j, j); });
    if (this.config.bots) {
      // autos parecidos al mejor de los que eligieron las personas, y nombres sin repetir
      const suyos = this.autos.map((a) => AUTOS.find((x) => x.id === a.auto) ?? AUTOS[0]), vara = suyos.reduce((a, b) => (b.velMax > a.velMax ? b : a), suyos[0] ?? AUTOS[0]), cerca = autosRivales(AUTOS, vara, 7), nombres = [...BOTS].sort(() => randomInt(3) - 1).filter((n) => !this.autos.some((a) => a.nombre === n));
      for (let i = this.autos.length, k = 0; i < 8; i++, k++) {
        const b = Array.isArray(bots) && esObj(bots[k]) ? bots[k] : {}, d = cerca[k % cerca.length];
        this.autos.push(nuevo(i, null, { nombre: limpiarNombre(b.nombre, nombres[k]), auto: idSano(b.auto, d.id), color: entero(b.color, 0, 0xffffff, d.colores[randomInt(d.colores.length)]), piloto: idSano(b.piloto, '') }));
      }
    }
    for (const a of this.autos) a.vista = new DataView(a.buf.buffer, a.buf.byteOffset, a.buf.length);
    this.grilla = this.autos.map((a) => a.slot); for (let i = this.grilla.length - 1; i > 0; i--) { const k = randomInt(i + 1); [this.grilla[i], this.grilla[k]] = [this.grilla[k], this.grilla[i]]; }
    for (const j of this.jugadores) j.enviar({ ...this.preparacion(), slot: j.slot });
    this.avisar();
  }
  preparacion() { return { tipo: 'preparar', config: this.config, semilla: this.semilla, meta: this.meta, rutas: this.datos.rutas, grilla: this.grilla, anfitrion: this.anfitrion.id, autos: this.autos.map((a) => ({ slot: a.slot, id: a.id, nombre: a.nombre, bot: a.bot, auto: a.auto, color: a.color, piloto: a.piloto })) }; }
  largar() {
    this.estado = 'carrera'; this.largadaEn = ahora() + REGLAS.cuenta; this.proxElim = this.largadaEn + REGLAS.primeraEliminacion + (primeraElim(this.config.dificultad) - primeraElim(1)) * 1000; // en fácil espera más, igual que LogicaCarrera
    for (const a of this.autos) { a.energiaT = this.largadaEn; a.t = 0; }
    this.anfitrionDesde = this.largadaEn; this.difundir({ tipo: 'largada', en: this.largadaEn });
  }
  dueno(a) { return a.jugador ?? (a.bot ? this.anfitrion : null); }

  recibirEstados(j, b) {
    if (this.estado !== 'carrera' || b.length < C.CABECERA) return false;
    const n = b[1]; if (n < 1 || n > 8 || b.length !== C.CABECERA + n * C.BYTES_AUTO) return false;
    const v = new DataView(b.buffer, b.byteOffset, b.length), t = v.getUint32(2, true), hoy = ahora();
    if (t > hoy + 100 || t < hoy - 2000) return true; // reloj todavía sin ajustar: se descarta sin castigar
    j.ultimoEstado = hoy;
    for (let i = 0; i < n; i++) {
      const o = C.CABECERA + i * C.BYTES_AUTO, a = this.autos[b[o]];
      if (!a || this.dueno(a) !== j) continue; // nadie mueve autos ajenos
      if (a.eliminado || a.abandono || t <= a.t || C.rutaDe(v, o) >= this.datos.rutas.length) continue;
      const [x, z] = C.xzDe(v, o); if (Math.abs(x) > 20000 || Math.abs(z) > 20000) continue;
      // progreso: no puede crecer más rápido que lo físicamente posible, ni antes de largar
      let p = C.progresoDe(v, o); const seg = a.hay ? (t - a.t) / 1000 : 0;
      if (t < this.largadaEn || !a.hay) p = Math.min(p, 0); else p = Math.min(p, a.progreso + REGLAS.velMax * seg + 5);
      if (!a.hay && t > this.largadaEn) p = Math.min(C.progresoDe(v, o), REGLAS.velMax * (t - this.largadaEn) / 1000);
      if (this.meta && a.fin === null && t > this.largadaEn && p >= this.meta) {
        const d = p - a.progreso, f = d > 0 ? Math.min(1, Math.max(0, (this.meta - a.progreso) / d)) : 1;
        this.llego(a, Math.round((a.hay ? a.t + (t - a.t) * f : t) - this.largadaEn));
      }
      this.cargar(a, C.energiaDe(v, o));
      b.copy(a.buf, 0, o, o + C.BYTES_AUTO); a.vista.setInt32(37, Math.round(p * 10), true); a.vista.setUint8(41, Math.round(a.energia * 80));
      a.progreso = p; a.t = t; a.fresco = true; a.hay = true;
    }
    return true;
  }
  /** El cliente informa su energía; el servidor lleva la cuenta: sólo acredita aumentos y con un ritmo creíble. Los gastos los hace él. */
  cargar(a, dicha) {
    const hoy = ahora(); a.cupo = Math.min(REGLAS.energiaDeGolpe, a.cupo + (Math.max(0, hoy - a.energiaT) / 1000) * REGLAS.energiaPorSegundo); a.energiaT = hoy;
    const gana = Math.min(a.cupo, Math.max(0, dicha - a.energiaDicha)); a.energiaDicha = dicha; a.cupo -= gana; a.energia = Math.min(3, a.energia + gana);
  }
  llego(a, tiempo) { a.fin = tiempo; const puesto = this.autos.filter((o) => o.fin !== null).length; this.difundir({ tipo: 'llegada', slot: a.slot, tiempo, puesto }); if (!this.primero) { this.primero = ahora(); this.difundir({ tipo: 'cierre', en: this.primero + REGLAS.cierreTrasPrimero }); } }

  detonar(j, m) {
    const no = (motivo) => j.enviar({ tipo: 'detonacion_no', id: idSano(m.id, ''), slot: entero(m.slot, 0, 7, j.slot), motivo });
    if (this.estado !== 'carrera' || ahora() < this.largadaEn) return no('no_empezo');
    const a = this.autos[m.slot === undefined ? j.slot : entero(m.slot, 0, 7, -1)], d = typeof m.id === 'string' ? this.datos.detonadores.get(m.id) : null;
    if (!a || this.dueno(a) !== j) return no('ajeno');
    if (!d) return no('no_existe');
    if (a.eliminado || a.abandono || a.fin !== null || !a.hay || C.destruidoDe(a.vista, 0) > 0) return no('fuera');
    // la que quedó prendida se vuelve a volar con el mismo respiro que en LogicaCarrera, más un margen para que a todos ya se les haya recargado
    const previas = this.detonaciones.filter((x) => x.id === m.id), vez = previas.length + 1; if (vez > 1 && (!d.repite || ahora() - previas.at(-1).t < (d.repite[vez > 2 ? 1 : 0] + RESPIRO) * 1000 + REGLAS.margenRepetir)) return no('usada');
    if (d.nivel === 2 && a.superUsada && !a.jugador) return no('super_usada');
    const costo = d.nivel === 2 ? 3 : 1, hoy = ahora();
    if (d.nivel === 2 && this.detonaciones.some((x) => x.nivel === 2 && hoy - x.t < REGLAS.entreSupers)) return no('otra_super');
    if (typeof m.energia === 'number' && m.energia >= 0 && m.energia <= 3) this.cargar(a, m.energia); // lo ganado desde el último paquete
    if (a.energia < costo - 0.02) return no('sin_energia');
    const dist = this.datos.pista.delta(C.sPrincipalDe(a.vista, 0), d.s); if (dist < -150 || dist > (d.nivel === 2 ? 1900 : 900)) return no('lejos'); // la SÚPER se tira de más lejos: tiene que caer adelante de las personas. Eso lo controla LogicaCarrera (superAdelante) en la máquina que maneja al que la tira
    a.energia = Math.max(0, a.energia - costo); if (d.nivel === 2) a.superUsada = true;
    // a quién se la tiró y cómo le va lo decide quien la disparó, que es lo que vio en pantalla; todos muestran lo mismo
    const b = this.autos[entero(m.blanco, 0, 7, -1)], apuntada = b && b !== a && !b.eliminado && ['pleno', 'esquiva', 'tarde'].includes(m.destino);
    const r = { id: m.id, vez, slot: a.slot, nivel: d.nivel, t: hoy, energia: a.energia, ...(apuntada ? { blanco: b.slot, destino: m.destino } : {}) }; this.detonaciones.push(r); a.disparo = hoy; this.difundir({ tipo: 'detonacion', ...r });
  }

  /** la máquina que maneja al que reventó avisa de quién era la trampa: se le acredita al que la tiró, una vez por golpe */
  destrozo(j, m) {
    const v = this.estado === 'carrera' ? this.autos[entero(m.slot, 0, 7, -1)] : null, a = v && this.autos[entero(m.autor, 0, 7, -1)], hoy = ahora();
    if (!a || a === v || this.dueno(v) !== j || hoy - (a.disparo ?? -1e9) > REGLAS.creditoDestrozo || hoy - (v.rotoEn ?? -1e9) < 1500) return;
    v.rotoEn = hoy; this.dueno(a)?.enviar({ tipo: 'destrozo', slot: v.slot, autor: a.slot });
  }
  /** Las trampas comunes se rearman cuando no hay ninguna persona cerca: en todas las vueltas hay algo para volar. */
  rearmar(hoy) {
    const gente = this.autos.filter((a) => a.jugador && a.hay && !a.eliminado && !a.abandono && a.fin === null);
    this.detonaciones = this.detonaciones.filter((x) => {
      const d = this.datos.detonadores.get(x.id); if (d.nivel === 2 || d.atajo || d.repite || hoy - x.t < REGLAS.rearme) return true;
      for (const a of gente) { const [ax, az] = C.xzDe(a.vista, 0); if (Math.abs(this.datos.pista.delta(C.sPrincipalDe(a.vista, 0), d.s)) < REGLAS.lejosParaRearmar || Math.hypot(ax - d.x, az - d.z) < 260) return true; }
      this.difundir({ tipo: 'rearmada', id: x.id }); return false;
    });
  }

  foto(solo = null) { // retransmisión: a cada uno todo menos lo propio (salvo al que vuelve)
    const hoy = ahora();
    for (const j of solo ? [solo] : this.jugadores) {
      if (!j.conectado) continue;
      const lista = this.autos.filter((a) => (solo ? a.hay : a.fresco && this.dueno(a) !== j) && !a.abandono); if (!lista.length) continue;
      const b = Buffer.allocUnsafe(C.CABECERA + lista.length * (C.BYTES_AUTO + 2)); b[0] = C.TIPO_FOTO; b[1] = lista.length; b.writeUInt32LE(hoy, 2);
      let o = C.CABECERA; for (const a of lista) { b.writeUInt16LE(Math.min(65535, Math.max(0, hoy - a.t)), o); a.buf.copy(b, o + 2); o += C.BYTES_AUTO + 2; }
      j.crudo(b);
    }
    if (!solo) for (const a of this.autos) a.fresco = false;
  }
  paso() {
    const hoy = ahora();
    for (const j of [...this.jugadores]) if (!j.conectado && hoy - j.caidoEn >= REGLAS.reconexion) { this.casa.olvidar(j); this.salir(j, true); if (this.muerta) return; }
    if (this.estado === 'espera') { if (this.cuentaEn && hoy >= this.cuentaEn) this.preparar(null); else if (hoy - this.usadaEn > REGLAS.salaDormida) this.casa.cerrar(this, 'dormida'); return; }
    if (this.estado === 'cargando') {
      const vivos = this.jugadores.filter((j) => j.conectado && j.slot >= 0);
      if ((vivos.length && vivos.every((j) => j.cargado)) || hoy - this.prepEn > REGLAS.esperaCarga) this.largar();
      return;
    }
    this.foto();
    if (hoy < this.largadaEn) return;
    // anfitrión colgado (pestaña en segundo plano): los bots pasan a otro
    const h = this.anfitrion; if (this.autos.some((a) => a.bot) && h && hoy - Math.max(h.ultimoEstado ?? 0, this.anfitrionDesde) > REGLAS.silencioAnfitrion) {
      const otro = this.jugadores.find((j) => j !== h && j.conectado && hoy - (j.ultimoEstado ?? 0) < 1000); if (otro) { this.anfitrion = otro; this.anfitrionDesde = hoy; this.difundir({ tipo: 'anfitrion', id: otro.id, slot: otro.slot }); this.avisar(); }
    }
    if (hoy - (this.rearmeEn ?? 0) > 1000) { this.rearmeEn = hoy; this.rearmar(hoy); }
    const activos = this.autos.filter((a) => !a.eliminado && !a.abandono);
    if (this.config.modo === 'eliminacion' && hoy >= this.proxElim && activos.length > 1) {
      let peor = activos[0]; for (const a of activos) if (a.progreso < peor.progreso || (a.progreso === peor.progreso && a.slot > peor.slot)) peor = a;
      peor.eliminado = activos.length; this.proxElim += REGLAS.cadaEliminacion;
      this.difundir({ tipo: 'eliminado', slot: peor.slot, puesto: peor.eliminado, quedan: activos.length - 1, t: hoy, proxima: activos.length > 2 ? this.proxElim : 0 });
    }
    if (!this.cierraEn) {
      const siguen = this.autos.filter((a) => !a.eliminado && !a.abandono && a.fin === null), humanos = siguen.filter((a) => !a.bot);
      if ((this.config.modo === 'eliminacion' && siguen.length <= 1) || !humanos.length || (this.primero && hoy >= this.primero + REGLAS.cierreTrasPrimero)) this.cierraEn = hoy + REGLAS.hastaResultados;
    }
    if (this.cierraEn && hoy >= this.cierraEn) this.terminar();
  }
  terminar() {
    // orden: llegados por tiempo, después los que siguen por distancia, eliminados por puesto y al final abandonos
    const clase = (a) => (a.abandono ? 3 : a.eliminado ? 2 : a.fin !== null ? 0 : 1);
    const filas = [...this.autos].sort((a, b) => clase(a) - clase(b) || (clase(a) === 0 ? a.fin - b.fin : clase(a) === 2 ? a.eliminado - b.eliminado : b.progreso - a.progreso) || a.slot - b.slot)
      .map((a, i) => ({ slot: a.slot, id: a.id, nombre: a.nombre, bot: a.bot, puesto: i + 1, tiempo: a.fin, distancia: Math.round(a.progreso * 10) / 10, eliminado: a.eliminado > 0, abandono: a.abandono }));
    this.difundir({ tipo: 'resultados', filas }); this.estado = 'espera'; this.autos = null;
    for (const j of this.jugadores) { j.slot = -1; j.listo = false; }
    this.avisar();
  }
}

/** Todas las salas del servidor. */
export class Casa {
  constructor() { this.salas = new Map(); this.porToken = new Map(); this.fallos = new Map(); this.reloj = setInterval(() => { for (const s of this.salas.values()) try { s.paso(); } catch (e) { console.error('[sala]', s.codigo, e); this.cerrar(s); } }, 1000 / REGLAS.hz); }
  detener() { clearInterval(this.reloj); }
  olvidar(j) { this.porToken.delete(j.token); }
  cerrar(s, motivo = 'cerrada') { s.muerta = true; for (const j of s.jugadores) { j.sala = null; j.slot = -1; if (j.conectado) j.enviar({ tipo: 'fuera', motivo }); else this.olvidar(j); } s.jugadores = []; this.salas.delete(s.codigo); }
  crear(j, m) {
    if (this.salas.size >= REGLAS.maxSalas) return j.enviar({ tipo: 'error', codigo: 'servidor_lleno' });
    if (j.ip && [...this.salas.values()].filter((s) => s.ip === j.ip).length >= REGLAS.salasPorIP) return j.enviar({ tipo: 'error', codigo: 'muchas_salas' });
    let c = codigoSano(m.codigo); if (m.codigo && !c) return j.enviar({ tipo: 'error', codigo: 'codigo_malo' }); if (c && this.salas.has(c)) return j.enviar({ tipo: 'error', codigo: 'codigo_ocupado' });
    if (!c) do c = Array.from({ length: 5 }, () => LETRAS[randomInt(LETRAS.length)]).join(''); while (this.salas.has(c));
    const s = new Sala(this, c, m.publica === true, validarConfig(m.config, configBase())); s.ip = j.ip; this.salas.set(c, s); s.entrar(j);
  }
  publicas() { return [...this.salas.values()].filter((s) => s.publica && s.estado === 'espera' && s.jugadores.length < 8).slice(0, 50).map((s) => ({ codigo: s.codigo, anfitrion: s.anfitrion?.nombre ?? '', jugadores: s.jugadores.length, max: 8, config: s.config })); }

  /** Lo que ve cualquiera en la pantalla Online: todas las salas prendidas. De las que son con código no se dice el código. */
  tablero() { return { activas: this.salas.size, max: REGLAS.maxSalas, salas: [...this.salas.values()].map((s) => ({ codigo: s.publica ? s.codigo : null, publica: s.publica, estado: s.estado, anfitrion: s.anfitrion?.nombre ?? '', jugadores: s.jugadores.length, max: 8, config: s.config })).sort((a, b) => (a.estado !== 'espera') - (b.estado !== 'espera') || b.publica - a.publica).slice(0, 50) }; }
  /** Códigos errados: 10 por minuto por conexión a internet (o por persona, en la red de la casa). Reconectarse no los borra. */
  intentos(j) { const k = j.ip ?? j.id, h = ahora(); let f = this.fallos.get(k); if (!f || h - f.desde > 60000) { if (this.fallos.size > 2000) for (const [q, v] of this.fallos) if (h - v.desde > 60000) this.fallos.delete(q); this.fallos.set(k, (f = { desde: h, n: 0 })); } return f; }

  mensaje(j, m) {
    const s = j.sala, err = (codigo) => j.enviar({ tipo: 'error', codigo }), manda = s && s.anfitrion === j;
    switch (m.tipo) {
      case 'nombre': if (!s) j.nombre = limpiarNombre(m.nombre, j.nombre); return;
      case 'listar': return j.enviar({ tipo: 'salas', salas: this.publicas() });
      case 'crear': if (s) return err('ya_en_sala'); return this.crear(j, m);
      case 'unirse': {
        if (s) return err('ya_en_sala');
        const c = typeof m.codigo === 'string' ? m.codigo.trim().toUpperCase() : '', otra = this.salas.get(c), f = this.intentos(j);
        if (!otra) return err(++f.n > 10 ? 'demasiados_intentos' : 'codigo_invalido'); if (f.n > 10) return err('demasiados_intentos');
        const e = otra.entrar(j); return e ? err(e) : undefined;
      }
      case 'rapida': {
        if (s) return err('ya_en_sala');
        const libre = [...this.salas.values()].filter((o) => o.publica && o.estado === 'espera' && o.jugadores.length < 8).sort((a, b) => b.jugadores.length - a.jugadores.length)[0];
        if (libre) libre.entrar(j); else this.crear(j, { publica: true, config: m.config }); return;
      }
      case 'voz': { const n = entero(m.nivel, 0, 2, 0); if (n === j.voz) return; j.voz = n; if (s) s.avisar(); return; }
      case 'salir': if (s) { s.salir(j); j.enviar({ tipo: 'fuera', motivo: 'saliste' }); } return;
    }
    if (!s) return m.tipo === 'senal' || m.tipo === 'hielo' ? undefined /* llegó tarde: ya había salido */ : err('sin_sala');
    switch (m.tipo) {
      // la voz de dos personas de la misma sala: se pasa el mensaje, sólo si las dos la quieren
      case 'senal': { const o = s.jugadores.find((x) => x.id === m.para); if (o && o !== j && o.conectado && o.voz && j.voz && esObj(m.datos)) o.enviar({ tipo: 'senal', de: j.id, datos: m.datos }); return; }
      case 'hielo': return void servidoresDeVoz().then((servidores) => j.enviar({ tipo: 'hielo', servidores }));
      case 'listo': if (s.estado !== 'espera') return; j.listo = m.listo === true; s.revisarListos(); return s.avisar();
      case 'auto': if (s.estado !== 'espera') return; j.auto = idSano(m.auto, j.auto); j.color = entero(m.color, 0, 0xffffff, j.color); j.piloto = idSano(m.piloto, j.piloto); return s.avisar();
      case 'config': if (!manda) return err('no_sos_anfitrion'); if (s.estado !== 'espera') return err('en_carrera'); s.config = validarConfig(m.config, s.config); if (typeof m.publica === 'boolean') s.publica = m.publica; for (const o of s.jugadores) if (o !== j) o.listo = false; s.revisarListos(); return s.avisar();
      case 'iniciar': if (!manda) return err('no_sos_anfitrion'); if (s.estado !== 'espera') return err('en_carrera'); if (!s.config.bots && s.jugadores.filter((o) => o.conectado).length < 2) return err('faltan_jugadores'); return s.preparar(m.bots);
      case 'cargado': if (s.estado === 'cargando') j.cargado = true; return;
      case 'detonar': return s.detonar(j, m);
      case 'destrozo': return s.destrozo(j, m);
      case 'oculto': // pestaña en segundo plano: los bots los maneja otro
        j.oculto = m.oculto === true; if (j.oculto && s.anfitrion === j && s.estado === 'carrera' && s.jugadores.some((o) => o !== j && o.conectado && !o.oculto)) { s.migrar(j); s.avisar(); } return;
      default: return err('mensaje_desconocido');
    }
  }
}

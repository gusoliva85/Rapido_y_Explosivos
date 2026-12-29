import * as THREE from 'three';
import './mundo/mundo'; // primero: ajusta la niebla de THREE
import { nieblaColor, nieblaSol, nieblaTinte } from './mundo/materiales';
import type { ConfigCarrera, Contexto, NivelCalidad } from './nucleo/tipos';
import { calidadDe, detectar, ResolucionDinamica } from './nucleo/calidad';
import { Hud } from './interfaz/hud';
import { Menus } from './interfaz/menus';
import { Controles } from './interfaz/controles';
import { guardado } from './interfaz/guardado';
import { completarSinRed, iniciarPWA } from './interfaz/pwa';
import { Audio } from './audio/audio';
import { Partida } from './carrera/partida';
import { Vitrina } from './carrera/vitrina';
import { AUTOS } from './autos/catalogo';
import { Red, type ConfigSala, type Preparacion, type Tablero } from './red/red';
import { Enlace } from './red/enlace';
import { Voz } from './red/voz';
import { pilotoGuardado } from './pilotos/aspectos';

const q = new URLSearchParams(location.search), raiz = document.getElementById('interfaz')!, lienzo = document.getElementById('lienzo') as HTMLCanvasElement;
const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: matchMedia('(pointer: coarse)').matches, powerPreference: 'high-performance', stencil: false });
const nivelAuto = detectar(render.getContext()), nivel = () => (q.get('calidad') as NivelCalidad) || (guardado.opciones.calidad === 'auto' ? nivelAuto : guardado.opciones.calidad);
const camara = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.3, 6000), escena = new THREE.Scene();
const ctx: Contexto = { render, escena, camara, calidad: calidadDe(nivel()) };
let partida: Partida | null = null, vitrina: Vitrina | null = null, ultimaCfg: ConfigCarrera | null = null, cargando = false;

const res = new ResolucionDinamica(() => ajustar());
function ajustar() { camara.aspect = innerWidth / innerHeight; camara.updateProjectionMatrix(); const e = ctx.calidad.escala; render.setDrawingBufferSize(innerWidth, innerHeight, (vitrina?.visible || partida?.mostrandoPodio) && ctx.calidad.nivel !== 'bajo' ? Math.max(1.5, e) : e * res.factor); /* el garage no tiene suavizado: va con más puntos */ partida?.redimensionar(); }
function aplicarCalidad() { ctx.calidad = calidadDe(nivel()); render.shadowMap.enabled = ctx.calidad.sombras > 0; render.shadowMap.type = THREE.PCFShadowMap; camara.far = 4000; ajustar(); }

const NADIE: ReadonlySet<string> = new Set(); let voz: Voz | null = null;
const audio = new Audio(), hud = new Hud(raiz), con = new Controles(raiz);
const volumen = () => { const o = guardado.opciones; audio.volumen({ general: o.volGeneral, musica: o.volMusica, efectos: o.volEfectos }); audio.elegirMusica(o.musica); };
const menus = new Menus(raiz, {
  online: {
    crear: (publica, apodo, codigo) => void conRed(apodo, (r) => { const f = guardado.progreso.rapida; r.crearSala(publica, { circuito: f.circuito, modo: f.modo === 'libre' ? 'carrera' : f.modo, vueltas: f.vueltas, horario: f.horario, dificultad: f.dificultad, bots: true }, codigo); }),
    unirse: (codigo, apodo) => void conRed(apodo, (r) => r.unirse(codigo)),
    listo: (si) => red?.listo(si), iniciar: () => red?.iniciar(), configurar: (c: Partial<ConfigSala>, publica) => red?.configurar(c, publica), salir: () => red?.salirDeSala(),
    elegirAuto: () => mandarAuto(), elegirPiloto: () => mandarAuto(), invitacion: (codigo) => `${origen}/?sala=${codigo}`,
    voz: { get activa() { return guardado.opciones.voz; }, get micro() { return voz?.micro ?? 'cerrado'; }, get error() { return voz?.error ?? ''; }, get hablando() { return voz?.hablando ?? NADIE; }, get callados() { return voz?.callados ?? NADIE; }, alternar: () => void voz?.alternar(), callar: (id) => voz?.callar(id) },
  },
  correr: (cfg) => void correr(cfg), sonar: (n) => audio.efecto(n),
  alElegirAuto: (id, color) => { vitrina ??= new Vitrina(ctx); void vitrina.mostrar(id, color); },
  alElegirPiloto: (codigo, apodo, vista, nuevo) => { vitrina ??= new Vitrina(ctx); void vitrina.mostrarPiloto(codigo, apodo, vista, nuevo); },
  alCambiarPantalla: (p) => { mirarSalas(p === 'online'); if (partida?.terminada && p && p !== 'resultados' && p !== 'carga') { soltarPartida(); menus.escena3d(false); } /* de los resultados a los menús: la carrera de fondo se apaga */ if (partida) return; const g = p === 'garage' || p === 'piloto'; if (g) vitrina ??= new Vitrina(ctx); vitrina?.activar(g); vitrina?.modoPiloto(p === 'piloto'); ajustar(); menus.escena3d(g); if (p) audio.musica('menu'); },
});
con.alCambiarDispositivo = (d) => { hud.dispositivo(d); pintarVoz(); }; hud.dispositivo(con.dispositivo); hud.alTocarObjetivo = (n) => con.pedir(n);

// ---------- en línea
/** dónde están las salas: en la misma dirección que el juego, o en un servidor aparte (VITE_SERVIDOR al compilar, docs/PUBLICAR.md) */
const APARTE = String(import.meta.env.VITE_SERVIDOR ?? '').trim().replace(/\/+$/, '').replace(/^(?!https?:)(?=.)/, 'https://'), URL_RED = APARTE ? `${APARTE.replace(/^http/, 'ws')}/ws` : undefined;
const pedirSalas = async (ms: number) => { const r = await fetch(`${APARTE}/api/salas`, { cache: 'no-store', signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error(String(r.status)); return (await r.json()) as Tablero; };
/** mientras la pantalla Online está abierta se actualiza la lista cada 5 s */
let mirando: ReturnType<typeof setTimeout> | undefined;
function mirarSalas(si: boolean) { clearTimeout(mirando); mirando = undefined; if (!si) return; const ver = async () => { const yo = mirando; if (!red?.sala && !document.hidden) try { const t = await pedirSalas(20000); if (mirando === yo) menus.salas(t); } catch { if (mirando === yo) menus.salas(null); } if (mirando === yo) mirando = setTimeout(ver, 5000); }; mirando = setTimeout(ver, 0); }
/** el servidor gratis se duerme si nadie juega: se lo despierta y se espera hasta un minuto y medio */
async function despertar() { const tope = performance.now() + 90000, cartel = setTimeout(() => menus.avisoOnline('Prendiendo el servidor de salas. La primera vez puede tardar un minuto…'), 2500); try { for (;;) { try { return await pedirSalas(30000); } catch (e) { if (performance.now() > tope) throw e; await new Promise((f) => setTimeout(f, 2000)); } } } finally { clearTimeout(cartel); } }
if (APARTE) void pedirSalas(60000).catch(() => {}); // que se vaya despertando mientras la persona mira el menú
let red: Red | null = null, origen = location.origin, enlace: Enlace | null = null;
/** la dirección con la que entra otra persona de la casa, si acá se juega en localhost */
async function buscarOrigen() { if (APARTE || !/^(localhost|127\.|\[::1\])/.test(location.host)) return; try { const { ips } = await (await fetch('/api/direcciones')).json(); if (ips?.[0]) origen = `http://${ips[0]}:${location.port}`; } catch { /* sin servidor: queda la de acá */ } }
let autoDicho = '';
function mandarAuto() { if (!red?.sala || red.sala.estado !== 'espera') return; const g = guardado.progreso, a = AUTOS.find((x) => x.id === g.auto) ?? AUTOS[0], color = a.colores.includes(g.color) ? g.color : a.colores[0], piloto = pilotoGuardado(g.piloto, g.aspectos).codigo, k = `${red.sala.codigo} ${a.id} ${color} ${piloto}`; if (k === autoDicho) return; autoDicho = k; red.elegirAuto(a.id, color, piloto); }
function armarRed() {
  const r = new Red(URL_RED), v = (voz = new Voz(r, () => ({ activa: guardado.opciones.voz, volumen: guardado.opciones.volVoces })));
  v.alCambiar = () => { menus.vozCambio(); pintarVoz(); }; v.alHablar = () => { menus.vozHabla(); pintarVoz(); };
  r.en('sala', (s) => { v.actualizar(s); menus.sala(s, r.id); mandarAuto(); pintarVoz(); }); r.en('error', (e) => { if (partida || cargando) console.warn('[red]', e.texto); else menus.avisoOnline(e.texto); });
  r.en('preparar', (p) => { if (p.reanudado && enlace && enlace.prep.semilla === p.semilla) return; /* volvió de un corte: el enlace se pone al día solo */ if (p.slot < 0) return; void correrEnLinea(p); });
  r.en('fuera', ({ motivo }) => { autoDicho = ''; v.actualizar(null); pintarVoz(); menus.sala(null); if (motivo !== 'saliste') cortar(motivo === 'dormida' ? 'La sala se cerró porque nadie la usó por un buen rato.' : 'La sala se cerró.'); });
  r.en('desconectado', ({ motivo }) => { autoDicho = ''; v.actualizar(null); pintarVoz(); menus.sala(null); if (motivo !== 'saliste') cortar(motivo); });
  return r;
}
/** en carrera: mi micrófono y los nombres de los que hablan. Si no hay nadie más en la sala, no se muestra */
function pintarVoz() { const s = red?.sala, v = voz; if (!s || !v || !guardado.opciones.voz || s.jugadores.length < 2) return hud.voz(null); hud.voz({ abierto: v.micro === 'abierto', hablo: v.hablando.has(red!.id), quienes: s.jugadores.filter((j) => j.id !== red!.id && v.hablando.has(j.id)).map((j) => j.nombre), aviso: v.error }); }
const alternarMicro = () => { if (red?.sala && guardado.opciones.voz) void voz?.alternar(); };
hud.alTocarMicro = con.alMicro = alternarMicro;
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && (e.target as HTMLElement)?.tagName !== 'INPUT') alternarMicro(); }, true);
/** se perdió la carrera en línea: vuelve a la pantalla Online con el motivo */
function cortar(motivo: string) { const corria = enlace && (cargando || (partida && !partida.mostrandoPodio && menus.abierto !== 'resultados')); if (!corria) return menus.avisoOnline(motivo); enlace?.liberar(); if (cargando) { cortado = motivo; return; } dejarDePausar(); soltarPartida(); menus.escena3d(false); menus.abrirOnline(); menus.avisoOnline(motivo); audio.musica('menu'); }
let cortado = '';
let conectando = false;
async function conRed(apodo: string, f: (r: Red) => void) { if (conectando) return; conectando = true; red ??= armarRed(); void buscarOrigen().then(() => menus.sala(red?.sala ?? null, red?.id)); try { if (APARTE && red.estado !== 'abierta') { await despertar(); if (menus.abierto !== 'online') return; menus.avisoOnline(''); } await red.conectar(apodo); f(red); } catch { menus.avisoOnline('No se pudo conectar con el servidor. Fijate que esté prendido y probá de nuevo.'); } finally { conectando = false; } }
async function correrEnLinea(p: Preparacion) {
  while (cargando) await new Promise((f) => setTimeout(f, 100)); const yo = p.autos.find((a) => a.slot === p.slot)!, c = p.config; dejarDePausar(); enlace?.liberar(); cortado = ''; enlace = new Enlace(red!, p);
  await correr({ circuito: c.circuito, modo: c.modo, vueltas: c.vueltas, horario: c.horario, dificultad: c.dificultad, auto: yo.auto, color: yo.color, piloto: yo.piloto, nombrePiloto: yo.nombre, rivales: p.autos.length - 1, online: { sala: red!.sala?.codigo ?? '' } }, enlace);
}
function salirDeLinea() { enlace?.liberar(); enlace = null; red?.salirDeSala(); menus.sala(null); }

async function correr(cfg: ConfigCarrera, en: Enlace | null = null) {
  if (cargando) return; cargando = true; ultimaCfg = cfg; if (!en) { enlace?.liberar(); enlace = null; } partida?.liberar(); partida = null; vitrina?.activar(false); menus.escena3d(false); menus.carga(cfg); aplicarCalidad(); audio.musica(null);
  await new Promise((f) => setTimeout(f, 60));
  const p = new Partida(ctx, cfg, hud, con, audio, (r) => { menus.escena3d(true); menus.resultados(r); audio.musica('menu'); }, en);
  try { await p.cargar((a, t) => menus.progreso(a, t)); if (en) { menus.progreso(1, 'Esperando a los demás'); if (cortado || !(await en.esperarLargada())) throw new Error(cortado || 'se canceló'); } } catch (e) { console.error(e); cargando = false; (window as any).__listo = true; try { p.liberar(); } catch { /* a medio armar */ } menus.escena3d(false); if (en) { en.liberar(); menus.abrirOnline(); menus.avisoOnline(cortado || (en.resultado ? 'La carrera terminó antes de que cargara. Ya podés correr la próxima.' : 'No se pudo armar la carrera.')); audio.musica('menu'); return; } menus.abrir('principal'); menus.falla('No se pudo armar la carrera. Fijate la conexión y probá de nuevo.'); return; }
  p.alPausar = pausar; p.alPodioListo = () => { dejarDePausar(); ajustar(); }; partida = p; cargando = false; p.pilotoAutomatico = q.has('ia'); if (q.has('adelantar')) { p.logica.largar(); p.adelantar(+q.get('adelantar')! + 4); }
  menus.cerrar(); if (!q.has('adelantar')) p.largar(); else { hud.reiniciar(); hud.mostrar(true); con.activar(true); } if (q.has('correr') && q.has('energia') && !en) p.logica.jugador.energia = Math.min(3, +q.get('energia')! || 3); ultimo = performance.now(); (window as any).__listo = true; completarSinRed();
  if (document.hidden && !en) pausar(); // se fue a otra pestaña mientras cargaba
}
/** apaga la carrera y deja todo como al abrir el juego: sin la niebla de la calle y con la nitidez que haya bajado la resolución dinámica */
function soltarPartida() { partida?.liberar(); partida = null; res.factor = 1; for (const n of [nieblaColor, nieblaSol, nieblaTinte]) n.fill(0); aplicarCalidad(); }
function salir(pantalla: 'principal' | 'rapida' = 'principal') { soltarPartida(); menus.escena3d(false); menus.abrir(pantalla); audio.musica('menu'); }
let menuEnCarrera = false;
/** en línea no se puede frenar el tiempo: el menú se abre y la carrera sigue atrás */
function dejarDePausar() { if (menuEnCarrera) { menuEnCarrera = false; document.body.classList.remove('en-pausa'); menus.pausa(false); } }
function pausar() {
  if (enlace && partida?.enlace) { if (menuEnCarrera || menus.abierto || partida.mostrandoPodio) return; menuEnCarrera = true; document.body.classList.add('en-pausa'); con.activar(false); menus.pausa(true, () => { dejarDePausar(); if (partida && !partida.terminada) con.activar(true); }, () => { dejarDePausar(); salirDeLinea(); salir(); menus.abrirOnline(); }); return; }
  if (!partida || partida.pausada || partida.terminada) return; partida.pausada = true; document.body.classList.add('en-pausa'); con.activar(false); audio.pausa(true);
  const soltar = () => { document.body.classList.remove('en-pausa'); audio.pausa(false); }, seguir = () => { soltar(); if (partida) partida.pausada = false; con.activar(true); ultimo = performance.now(); };
  menus.pausa(true, seguir, () => { soltar(); salir(); }, () => { soltar(); if (ultimaCfg) void correr(ultimaCfg); });
}
let atras: ReturnType<typeof setInterval> | undefined;
document.addEventListener('visibilitychange', () => {
  clearInterval(atras); if (!enlace) { if (document.hidden) pausar(); return; }
  red?.oculto(document.hidden); audio.pausa(document.hidden); if (document.hidden) atras = setInterval(() => { if (!cargando) partida?.enSegundoPlano(); }, 250); else ultimo = performance.now();
});
hud.alTocarEspera = () => pausar(); addEventListener('keydown', (e) => { if (enlace && partida?.terminada && !menus.abierto && !partida.mostrandoPodio && (e.key === 'Escape' || e.code === 'KeyP')) { e.preventDefault(); pausar(); } });

let ultimo = performance.now();
function cuadro(ahora: number) {
  requestAnimationFrame(cuadro); const ms = ahora - ultimo, dt = Math.min(0.05, Math.max(0, ms / 1000)); ultimo = ahora; if (cargando) return;
  if (partida) { if (!partida.pausada && !partida.mostrandoPodio) res.cuadro(ms, dt); /* antes de dibujar: cambiar el tamaño borra el lienzo */ partida.cuadro(dt); } else if (vitrina?.visible) vitrina.cuadro(dt);
}
addEventListener('resize', () => { ajustar(); if (!enlace && matchMedia('(orientation:portrait) and (pointer:coarse)').matches) pausar(); /* el cartel de girar el teléfono tapa todo */ }); guardado.alCambiar(() => { volumen(); voz?.opciones(); pintarVoz(); if (!partida && calidadDe(nivel()).nivel !== ctx.calidad.nivel) aplicarCalidad(); });
for (const ev of ['pointerdown', 'keydown', 'touchend'] as const) addEventListener(ev, () => audio.iniciar(), { once: true });
iniciarPWA(); aplicarCalidad(); volumen();
(window as any).__otra = () => { if (ultimaCfg) void correr(ultimaCfg); };
(window as any).__juego = { ctx, get partida() { return partida; }, get voz() { return voz; }, menus, res, THREE };
if (q.has('correr')) { // acceso directo para pruebas: ?correr&modo=&horario=&auto=&ia&adelantar=segundos&calidad=&energia=3 (sólo sin red)
  const a = AUTOS.find((x) => x.id === q.get('auto')) ?? AUTOS[0];
  menus.abrir('titulo'); void correr({ circuito: q.get('circuito') || 'puerto_madero_diques', modo: (q.get('modo') as any) || 'carrera', vueltas: +(q.get('vueltas') || 2), horario: (q.get('horario') as any) || 'atardecer', auto: a.id, color: a.colores[0], piloto: 'base', rivales: +(q.get('rivales') || 7), dificultad: 0.5 });
} else if (q.has('sala')) { // invitación: la pantalla Online con el código puesto
  menus.abrirOnline(q.get('sala')!.toUpperCase().slice(0, 10)); (window as any).__listo = true; history.replaceState(null, '', location.pathname);
} else { menus.abrir('titulo'); (window as any).__listo = true; }
// recargó la página en medio de una carrera en línea: tiene 15 s para volver a su lugar
if (!q.has('correr') && Red.haySesion()) { const r = (red = armarRed()), quitar = r.en('conectado', ({ reanudado }) => { quitar(); if (reanudado) { void buscarOrigen(); if (r.sala?.estado !== 'carrera') menus.abrirOnline(); } else r.desconectar(); }); r.conectar(guardado.progreso.apodo).catch(() => { quitar(); }); }
requestAnimationFrame(cuadro);

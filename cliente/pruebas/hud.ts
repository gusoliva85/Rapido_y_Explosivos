// ?fondo=dia|noche|claro  &caso=normal|super|eliminacion|tramo|contramano|cuenta|fin|vivo
import type { EstadoHUD } from '../src/nucleo/tipos';
import { Hud } from '../src/interfaz/hud';
import { Controles } from '../src/interfaz/controles';
import { montarAvisoGiro } from '../src/interfaz/pantalla';
const q = new URLSearchParams(location.search), caso = q.get('caso') ?? 'normal', fondo = q.get('fondo') ?? 'dia', raiz = document.getElementById('interfaz')!;
const P: Record<string, string[]> = { dia: ['#9fd0ee', '#e8f3f7', '#8d9092', '#c9bfa9', '#e9e4d8'], noche: ['#050912', '#101b2c', '#14181d', '#0b1018', '#101722'], claro: ['#ffffff', '#fff6e0', '#e9e6df', '#fdf8ea', '#ffffff'] }, c = P[fondo];
document.getElementById('calle')!.innerHTML = `<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><path fill="url(#g)" d="M0 0h1600v420H0z"/><path fill="${c[3]}" d="M0 130h180v40h140v120h150v90h200v60H0zM1600 60h-220v180h-130v90h-170v70h-120v60h640z"/><path fill="${c[4]}" d="M0 430h1600v470H0z"/><path fill="${c[2]}" d="M720 430h160l900 470H-180z"/><path stroke="#fff" stroke-width="7" stroke-dasharray="40 46" d="M800 440v460"/><g transform="translate(800 590)"><path fill="#a01818" d="M-120-40l28-62h184l28 62 10 28v52h-260v-52z"/><path fill="#1b2530" d="M-92-46l20-44h144l20 44z"/><path fill="#ff4b30" d="M-124-20h54v18h-54zM70-20h54v18h-54z"/><path fill="#111" d="M-126 36h48v26h-48zM78 36h48v26h-48z"/></g>`;
const hud = new Hud(raiz), con = new Controles(raiz); montarAvisoGiro(raiz); hud.dispositivo(con.dispositivo); con.alCambiarDispositivo = (d) => hud.dispositivo(d); hud.alTocarObjetivo = (n) => con.pedir(n);
const nombres = ['Turbina Méndez', 'La Rusa', 'Vos', 'Beto Freno', 'Tincho', 'Yuyo', 'Doña Chola', 'El Ñato'];
const e: EstadoHUD = { velocidad: 214, energia: 1.62, superUsada: false, puesto: 3, total: 8, vuelta: 2, vueltas: 3, tiempo: 83.4, modo: 'carrera', cuentaEliminacion: 13.2, enPeligro: false, objetivo: { nombre: 'Camión cisterna', nivel: 1, x: 0.6, y: 0.42, distancia: 118 }, autoX: 0.5, autoY: 0.725, posiciones: nombres.map((nombre, i) => ({ id: 'c' + i, nombre, puesto: i + 1, jugador: i === 2, eliminado: false, tiempo: 0, distancia: 0 })), progreso: 0.42, contramano: false, rebufo: 0, derrape: 0 };
if (caso === 'super' || q.has('lejos')) { e.objetivo!.distancia = 430; }
if (q.has('peligro')) { const l = q.get('peligro')!; setInterval(() => { hud.peligro({ nombre: 'Camión cisterna', distancia: +(q.get('metros') ?? 280), lado: l === 'no' ? null : (l as any) }); }, 50); }
if (q.has('lugar')) setTimeout(() => hud.lugar('Carritos de la Costanera', 'Olor a choripán'), 60);
if (caso === 'super') { e.energia = 3; e.objetivo = { nombre: 'TORRE RENOIR', nivel: 2, x: 0.42, y: 0.25, distancia: 260 }; }
if (caso === 'eliminacion') { e.modo = 'eliminacion'; e.cuentaEliminacion = 3.7; e.enPeligro = true; e.puesto = 6; e.posiciones[2].puesto = 6; e.posiciones[3].puesto = 3; e.posiciones[4].puesto = 4; e.posiciones[5].puesto = 5; e.posiciones[6].eliminado = e.posiciones[7].eliminado = true; e.objetivo = null; e.total = 6; }
if (caso === 'tramo') e.modo = 'tramo'; if (caso === 'contramano') { e.contramano = true; e.objetivo = null; }
hud.mostrar(true); con.activar(true); con.habilitar(!!e.objetivo && e.energia >= 1, caso === 'super');
let t0 = performance.now(), prox = 0;
const cuadro = (t: number) => {
  const dt = Math.min(0.05, (t - t0) / 1000); t0 = t; const l = con.leer();
  if (caso === 'vivo') { // simulación continua, para mirar y medir
    e.tiempo += dt; e.velocidad = 190 + Math.sin(e.tiempo) * 60; e.energia = (e.energia + dt * 0.3) % 3.2; e.autoX = 0.5 + l.direccion * 0.1 + Math.sin(e.tiempo * 1.3) * 0.03; e.autoY = 0.725 + Math.sin(e.tiempo * 3) * 0.01; if (e.objetivo) { e.objetivo.x = 0.5 + Math.sin(e.tiempo * 0.7) * 0.4; e.objetivo.distancia = 150 + Math.sin(e.tiempo) * 100; }
    if (e.tiempo > prox) { prox = e.tiempo + 1.2; const a = [['derrape', 'DERRAPE'], ['destrozo', '¡DESTROZO!'], ['rebufo', 'REBUFO'], ['salto', 'SALTO'], ['super', '¡SÚPER!'], ['esquive', 'ESQUIVE']] as const, k = a[Math.floor(Math.random() * a.length)]; hud.aviso(k[0], k[1], 100 + Math.floor(Math.random() * 400)); const i = 1 + Math.floor(Math.random() * 6), x = e.posiciones; const A = x.find((f) => f.puesto === i)!, B = x.find((f) => f.puesto === i + 1)!; A.puesto++; B.puesto--; e.puesto = x[2].puesto; }
  }
  hud.actualizar(e); requestAnimationFrame(cuadro);
};
Object.assign(window, { hud, con, e }); await document.fonts.ready; requestAnimationFrame(cuadro);
if (caso === 'cuenta') hud.cuentaRegresiva(3); if (caso === 'fin') hud.fin(1);
(window as any).__listo = true;

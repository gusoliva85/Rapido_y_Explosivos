// Piloto humano simulado (torpe y medio) y carreras completas sin gráficos, con los peligros reales de cada detonador.
// Lo usan prueba-fisica.mjs y prueba-carrera.mjs. El juego se empaqueta a un archivo temporal y las carreras se reparten entre procesos.
import { fork } from 'node:child_process'; import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'; import { availableParallelism, tmpdir } from 'node:os'; import { join } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const SRC = process.env.RYE_SRC ?? /* otra versión del juego, para comparar */ fileURLToPath(new URL('../cliente/src/', import.meta.url)), MODULOS = fileURLToPath(new URL('../node_modules', import.meta.url));
async function empaquetar() {
  const { rolldown } = await import('rolldown'), dir = mkdtempSync(join(tmpdir(), 'rye-prueba-')), salida = join(dir, 'juego.mjs'), entrada = join(dir, 'entrada.ts'), de = (que, donde) => `export ${que} from ${JSON.stringify(SRC + donde)};`;
  writeFileSync(entrada, [de('{ armar }', 'efectos/detonadores/armar'), de('{ Pista }', 'nucleo/pista'), de('{ ladoLibre }', 'interfaz/lugares'), de('{ CIRCUITOS }', 'datos/circuitos'), de('{ PLANOS }', 'datos/planos'), de('{ AUTOS }', 'autos/catalogo'), de('{ PilotoIA, prepararLineas }', 'autos/ia'), de('* as F', 'autos/fisica'), de('{ fisicaArcade }', 'carrera/fisica-arcade'), de('{ metrosAlDesvio, LogicaCarrera, autosRivales }', 'carrera/logica'), de('{ Red }', 'red/red'), de('{ Enlace }', 'red/enlace'), "export * as THREE from 'three';"].join('\n'));
  const b = await rolldown({ input: entrada, platform: 'node', logLevel: 'silent', resolve: { modules: [MODULOS] } }); await b.write({ file: salida, format: 'esm', codeSplitting: false }); process.on('exit', () => rmSync(dir, { recursive: true, force: true })); return salida;
}
const JUEGO = process.env.RYE_JUEGO ?? (await empaquetar());
const { metrosAlDesvio, armar, ladoLibre, Pista, CIRCUITOS, THREE, AUTOS, PilotoIA, fisicaArcade, LogicaCarrera, autosRivales, PLANOS, F, Red, Enlace, prepararLineas } = await import(pathToFileURL(JUEGO).href);
if (process.env.MANEJO) F.ponerManejo?.(process.env.MANEJO); // MANEJO=clasico: el manejo v1
export { prepararLineas, F, PilotoIA, Red, Enlace, Pista, AUTOS, LogicaCarrera, fisicaArcade, PLANOS };
/** reparte tareas entre procesos hijos que corren `archivo` (cada hijo recibe una tarea y devuelve un resultado); quedan en el orden pedido */
export async function repartir(archivo, tareas) {
  const res = [], q = tareas.map((t, i) => [t, i]); await Promise.all(Array.from({ length: Math.min(+(process.env.PROC ?? 8), availableParallelism(), q.length) }, () => new Promise((ok, mal) => { const h = fork(fileURLToPath(archivo), [], { env: { ...process.env, RYE_JUEGO: JUEGO } }); let i = -1; const sigue = () => { const x = q.shift(); if (!x) return h.send(null); i = x[1]; h.send(x[0]); };
    h.on('message', (m) => { if (m !== 'listo') res[i] = m; sigue(); }); h.on('exit', (c) => (c ? mal(new Error('se cayó un proceso de prueba')) : ok())); }))); return res;
}
/** lado del hijo */
export function atender(fn) { process.on('message', (t) => { if (t === null) process.exit(0); process.send(fn(t)); }); process.send('listo'); }
const nada = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nada), apply: () => nada, set: () => true });
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => nada }) };
/** CIRC=nueve_julio_obelisco para probar otra pista */
export const def = CIRCUITOS[process.env.CIRC ?? 'puerto_madero_diques'];
const env = (a) => Math.atan2(Math.sin(a), Math.cos(a)), lim = (v, a, b) => Math.max(a, Math.min(b, v));
export const azarDe = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// detonables reales: se toman los peligros y tiempos verdaderos, sin animar
export function detonables(pista) {
  const escena = new THREE.Scene(), fx = { ctx: { escena }, az: { n: () => .5, r: (a, b) => (a + b) / 2, s: () => 0 }, vol: {}, cam: new THREE.Vector3(), callado: false }; for (const k of ['explosion', 'escombrar', 'polvareda', 'rafaga', 'sonar', 'sacudir', 'derrumbe', 'humareda', 'fuego', 'agua', 'espuma', 'ola', 'brasas']) fx[k] = () => {};
  const base = new THREE.MeshBasicMaterial(), mats = { base, quemado: base.clone() };
  return def.detonadores.map((d) => { const b = armar(d, { fx, mats, pista, densidad: .3, sombras: false }); return { def: d, s: b.s, usado: false, duracion: b.duracion, cambiaRutaEn: b.cambiaRutaEn, golpeEn: b.golpeEn, impacto: b.impacto, peligros: b.peligros.map((p) => ({ ...p })), restos: b.restos?.map((o) => ({ ...o })), aviso: b.aviso, ritmo: 1, reloj: 0, barre: b.barre, repetible: b.repetible, vez: 1, tomar() { this.vez = b.vez; this.peligros = b.peligros.map((p) => ({ ...p })); this.duracion = b.duracion; this.usado = false; }, recargar: b.repetible ? function () { b.recargar(); this.tomar(); } : undefined, disparar() { this.usado = true; }, saltarAlFinal() {}, reiniciar() { b.reiniciar(); this.tomar(); } }; });
}
export class Humano {
  // op: reaccion en s, optimismo (cuánto cree que agarra), tarde (fracción de la frenada real con la que decide), mano (usa freno de mano), freno (false = nunca), esquiva 'sigue'|'nada'
  constructor(def, sem, op = {}) { this.d = def; this.op = { reaccion: .25, optimismo: 1.12, tarde: 1, ruido: .15, mano: false, freno: true, esquiva: 'sigue', anticipa: 1, v0: 6, mira: .7, umbral: .38, ...op }; this.az = azarDe(sem); this.cola = []; this.dirT = 0; this.kd = 0; this.tDec = 0; this.t = 0; this.err = 1; this.sErr = 0; this.ent = { acelerar: 1, frenar: 0, direccion: 0, derrape: false }; this.deriva = 0; this.lat = 0; this.fr = 0; this.obst = null; }
  manejar(e, pista, dt, tramp) { // tramp: {s, lado, m} objetivo lateral forzado por una trampa
    this.t += dt; const P = e; this.cola.push({ t: this.t, x: e.x, z: e.z, y: e.y, rumbo: e.rumbo, vr: e.velRumbo, vx: e.vx, vz: e.vz, s: e.s, ruta: e.ruta, sP: e.sPrincipal, lat: e.lateral, der: e.derrapando });
    while (this.cola.length > 2 && this.cola[1].t <= this.t - this.op.reaccion) this.cola.shift(); const o0 = this.cola[0], A = this.op.anticipa * (this.t - o0.t), o = { ...o0 }; { o.rumbo = o0.rumbo + o0.vr * A; const g = o0.vr * A, c = Math.cos(g), z = Math.sin(g); o.vx = o0.vx * c + o0.vz * z; o.vz = o0.vz * c - o0.vx * z; o.x += (o0.vx + o.vx) / 2 * A; o.z += (o0.vz + o.vz) / 2 * A; const d = Math.hypot(o0.vx, o0.vz) * A; o.s = pista.ruta(o0.ruta) === pista.principal ? pista.envolver(o0.s + d) : o0.s + d; o.sP = pista.envolver(o0.sP + d); } const D = this.d, ent = this.ent;
    if ((this.tDec -= dt) <= 0) { this.tDec = .07;
      const v = Math.hypot(o.vx, o.vz), vis = this.op.v0 + v * this.op.mira; let r = pista.ruta(o.ruta), s = o.s;
      // elige la ruta que sigue cuando hay corte (el juego la señala)
      const pto = (a) => { // punto adelante sobre el recorrido transitable
        if (r !== pista.principal) { const q = s + a, M = r.madre; if (q <= r.largo) return [r, q]; if (M) return r.mb + q - r.largo <= M.largo ? [M, r.mb + q - r.largo] : [pista.principal, pista.envolver(M.hasta + r.mb + q - r.largo - M.largo)]; return [pista.principal, pista.envolver(r.hasta + q - r.largo)]; }
        for (const c of pista.cortes) { const alt = pista.rutas.find((x) => x !== r && !x.madre && x.abierta && pista.delta(x.desde, c.desde) >= -5 && pista.delta(x.desde, c.desde) < 400 && pista.delta(c.hasta, pista.envolver(x.hasta)) >= -60); if (!alt) continue; const f = pista.delta(s, alt.desde); if (f < a && f > -15 && pista.delta(s, c.desde) > -5) return [alt, lim(a - f, 0, alt.largo)]; }
        return [r, pista.envolver(s + a)]; };
      if (Math.abs(pista.delta(this.sErr, o.sP)) > 170) { this.sErr = o.sP; this.err = 1 + (this.az() - .5) * 2 * this.op.ruido; this.deriva = (this.az() - .5) * 5; }
      const [rr, ss] = pto(vis), m = pista.muestra(ss, rr); let L = this.deriva + lim(m.curva * 120, -1, 1) * m.ancho * .22; 
      if (tramp) { const f = pista.falta({ ruta: o.ruta, s: o.s, sPrincipal: o.sP }, tramp.ruta, tramp.s); if (f > -25 && f < 200 + v) L = tramp.lat; }
      L = lim(L, -m.ancho / 2 + 2.5, m.ancho / 2 - 2.5); const q = pista.punto(ss, L, rr), er = env(Math.atan2(q.x - o.x, q.z - o.z) - (v > 5 ? Math.atan2(o.vx, o.vz) : o.rumbo));
      const T = o.der > .1 ? 1 : 0, gm = F.giroMaximo(D, Math.max(v, 5), e.tierra ?? 0), quiere = -2 * Math.sin(lim(er, -1.4, 1.4)) * v / Math.hypot(q.x - o.x, q.z - o.z) / gm, tiene = -o.vr / gm; // + = derecha
      const f = quiere + (quiere - tiene) * .5; this.kd = this.kd ? (f * this.kd > .15 ? this.kd : 0) : Math.abs(f) > this.op.umbral ? Math.sign(f) : 0;
      this.lev = false; if (T && this.op.sabe) { const sd = Math.sign(e.sentidoDerrape || tiene), q = quiere * sd; this.kd = q < .5 ? -sd : q > .86 ? sd : 0; }
      // freno
      let nec = 0, sobra = 0; for (let a = 4; a < 190; a += 5) { const [r2, s2] = pto(a), c = Math.abs(pista.muestra(s2, r2).curva), c2 = Math.abs(pista.muestra(s2 + 8, r2).curva); const k = (c + c2) / 2; if (k < .004) continue; const va = Math.sqrt(F.agarreLateral(D, e.tierra ?? 0) * this.op.optimismo * this.err / k); if (v > va) { nec = Math.max(nec, (v * v - va * va) / (2 * Math.max(4, a - 4))); if (a < 25) sobra = Math.max(sobra, v / va); } }
      const F0 = F.frenada(D, 0) * this.op.tarde; this.fr = this.op.freno && (nec > F0 || (this.fr && nec > F0 * .35)) ? 1 : 0; this.sm = this.op.mano && sobra > 1.03 && this.kd && v > 20;
    }
    const meta = this.kd, paso = (meta === 0 || meta * this.dirT < 0 ? 14 : 8.5) * dt; this.dirT += lim(meta - this.dirT, -paso, paso);
    ent.direccion = this.dirT; ent.frenar = this.fr; ent.acelerar = this.fr || this.lev ? 0 : 1; ent.derrape = !!this.sm; return ent;
  }
}
export function carrera({ modo = 'carrera', vueltas = 2, auto = 'gurrumin', dif = .5, sem = 1, rivales = 7, piloto = {}, detona = true, reDet = .5, usaSuper = true, sal = {}, max = 900, enPaso, prep, jugadorIA = false }) {
  const pista = new Pista(def), det = detonables(pista), mio = AUTOS.find((a) => a.id === auto), cerca = autosRivales(AUTOS, mio, 7);
  const R = { golpes: 0, fuertes: 0, raspon: 0, muertes: [], dets: [], avisos: {}, ocas: [], objT: 0, cargaT: 0, cerca70: 0, t: 0, puestoT: [], des: [], rec: [], sup: 0 };
  let L; L = new LogicaCarrera({ modo, vueltas, circuito: def.id, dificultad: dif }, pista, det, fisicaArcade, {
    aviso(c, tipo, tx) { if (c.jugador) R.avisos[tipo] = (R.avisos[tipo] ?? 0) + 1; },
    detonado(d, c) { const f = L.falta(L.jugador.e, d); R.dets.push({ t: L.tiempo, id: d.def.id, nivel: d.def.nivel, autor: c, falta: f }); if (d.def.nivel === 2) { /* el video lo ven todos, la tire quien la tire: igual que Partida */ const p = PLANOS[d.def.id]; if (p) { L.protegidoHasta = L.tiempo + p.hasta + 1.2; cine = p.hasta; } } sal.detonado?.(L, d, c, R); },
    destruido(c) { R.des.push({ c: c.id, t: L.tiempo, s: c.e.sPrincipal }); if (c.jugador) R.muertes.push(+L.tiempo.toFixed(1)); sal.destruido?.(L, c, R); }, recorrido(d) { R.rec.push({ t: L.tiempo, id: d.def.id }); sal.recorrido?.(L, d, R); }, reaparecio(c) { sal.reaparecio?.(L, c, R); }, checkpoint(k) { sal.checkpoint?.(k, L, R); } });
  let cine = 0; const lugar = modo === 'eliminacion' ? rivales >> 1 : rivales; // igual que Partida
  for (let i = 0; i < rivales; i++) L.agregar('r' + i, 'R' + i, cerca[i % 7], 0, new PilotoIA(cerca[i % 7], Math.max(.05, Math.min(1, dif + (.5 - i / 7) * .2)), sem * 7919 + i), false, i < lugar ? i : i + 1);
  const j = L.agregar('yo', 'Vos', mio, 0, null, true, lugar); for (const c of L.corredores) if (c.ia) c.ia.referencia = j.e; const E = L.corredores.map((c) => c.e);
  R.L = L; R.j = j; R.pista = pista;
  const h = new Humano(mio, sem * 31 + 7, piloto), ia = new PilotoIA(mio, .7, sem + 99); L.largar(); prep?.(L, R); let tObj = 0, obj = null, dt = 1 / 60;
  while (L.fase !== 'fin' && L.tiempo < max) {
    let ent, tr = null, cerca = 1e9;
    if (L.fase === 'corriendo' && h.op.esquiva === 'sigue') { let m = 1e9; for (const a of L.activas) { if (a.d.def.nivel !== 1 || a.d.def.tipo === 'abre_atajo' || a.t < h.op.reaccion + .35) continue; const f = L.falta(j.e, a.d), cp = pista.carril(a.d.def.ruta); if (f < -20 || f > 400 || f > m) continue; m = f; const ld = ladoLibre(cp, a.d), an = cp.muestra(a.d.s).ancho; if (ld === 'izquierda' || ld === 'derecha') tr = { s: a.d.s, ruta: a.d.def.ruta, lat: (ld === 'derecha' ? 1 : -1) * (an / 2 - 4.2) }, cerca = m; } }
    // lo que ya quedó tirado en la pista también se esquiva
    if (L.fase === 'corriendo' && h.op.esquiva === 'sigue' && pista.obstaculos.length) { let m = Math.min(260, cerca); /* primero lo que tiene más cerca */ for (const d of det) { if (!d.restos?.some((o) => pista.obstaculos.includes(o))) continue; const f = L.falta(j.e, d); if (f < -8 || f > m) continue; m = f; const cp = pista.carril(d.def.ruta), ld = ladoLibre(cp, d), an = cp.muestra(d.s).ancho; if (ld === 'izquierda' || ld === 'derecha') tr = { s: d.s, ruta: d.def.ruta, lat: (ld === 'derecha' ? 1 : -1) * (an / 2 - 4) }; } }
    if (cine > 0 || jugadorIA) { cine -= dt; ent = { ...ia.decidir(j.e, E, pista, det, dt, j.energia).entrada }; h.cola.length = 0; h.manejar(j.e, pista, 1e-6); } else ent = h.manejar(j.e, pista, dt, tr);
    if (L.fase === 'corriendo') { const o1 = L.objetivoDe(j, 1), o2 = L.objetivoDe(j, 2); if (o1) R.objT += dt; if (j.energia >= 1) R.cargaT += dt; const o = usaSuper && o2 ? o2 : o1; if (o !== obj) { if (o) R.ocas.push({ t: +L.tiempo.toFixed(1), id: o.def.id, dur: 0 }); obj = o; tObj = 0; } if (o) { tObj += dt; R.ocas.at(-1).dur += dt; /* con la súper mira el cartel «agarrás a N»: si no agarra a nadie espera, hasta que se le va la ocasión */ const nadie = o.def.nivel === 2 && !L.ofertaDe(j, 2)?.agarra && metrosAlDesvio(L.pista, o, j.e) > 55; if (detona && tObj > reDet && !nadie) { if (o.def.nivel === 2) L.pedirSuper(o.def.id, j); else L.pedirDetonacion(o.def.id, j); } }
      let c70 = false; for (const c of L.corredores) if (!c.jugador && !c.eliminado && Math.abs(c.progreso - j.progreso) < 70) c70 = true; if (c70) R.cerca70 += dt; R.puestoT.push(j.puesto); }
    L.paso(dt, ent); if (L.fase === 'corriendo') for (const ev of j.eventos) { if (ev.tipo === 'golpe') { R.golpes++; if (ev.valor > 12) R.fuertes++; } else if (ev.tipo === 'raspon') R.raspon++; }
    enPaso?.(L, R, dt);
  }
  R.L = L; R.j = j; R.pista = pista; return R;
}
/** torpe: calcula mal las curvas, frena tarde y tiembla; medio: conoce el auto y corrige el derrape */
export const PILOTOS = { torpe: { optimismo: 1.2, tarde: 1.1, ruido: .2, anticipa: .8 }, medio: { optimismo: 1.4, tarde: 1.1, ruido: .1, sabe: true }, /** reacciona rápido y frena donde hay que frenar */ bueno: { reaccion: .17, optimismo: 1.5, tarde: 1, ruido: .04, sabe: true }, sin_freno: { freno: false, sabe: true }, /** entra más tarde y da vuelta el auto con el freno de mano */ medio_mano: { optimismo: 1.4, tarde: 1.3, ruido: .1, sabe: true, mano: true } };

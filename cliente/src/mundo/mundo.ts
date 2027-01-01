import { LAGUNAS, PASARELA, PUENTECITO } from './reserva_paseo';
import { Pajaros } from './pajaros';
import * as THREE from 'three';
import type { Contexto, DefCircuito, Horario } from '../nucleo/tipos';
import type { Pista, Ruta } from '../nucleo/pista';
import { Atmosfera } from './atmosfera';
import { azar, cargarModelos, Sectores } from './geo';
import { cargarTexturas, crearUniformes, materialSolido, menosNiebla } from './materiales';
import { Agua, ajustarDiques, construirTerreno, pintarLuces, RESERVA, type Mapa } from './terreno';
import { Carteles, construirCalzada, texturaAvisos } from './calzada';
import { construirEdificios } from './edificios';
import { docks, verdesMadero } from './docks';
import { bulevar } from './bulevar';
import { baldios, construirUtileria, Ocupacion } from './utileria';
import { construirTramos } from './tramos';
import { construirEmblemas } from './emblemas';
import { construirGente } from './gente';
import { arcosPuente, fragata, grua, puenteBajo, velero } from './hitos';
import { amueblar, terminalSana } from './terminal';
import { construirBajo } from './bajo';
import { construirSubte } from './nueve/subte';
import { construirCrater } from './nueve/crater';
import { construirColonAdentro } from './nueve/colon_adentro';
import { leer, Relieve } from './recorrido';
import { costanera, elegirZona, madero, nueve, tigre, Z } from './zona';
import { VERDES } from './costanera/fondo';
import { construirCostanera } from './costanera/costanera';
import { construirTigre } from './tigre/tigre';
import { construirNueve, type Enlace, type Siembra } from './nueve/nueve';
import { orillas } from './costanera/orillas';
import { Rompibles } from './rompibles';

export interface Mundo {
  grupo: THREE.Group; exposicion: number;
  /** dirección hacia el sol, por si efectos o posproceso la necesitan */
  sol: THREE.Vector3; luz: THREE.DirectionalLight;
  actualizar(dt: number, camara: THREE.Camera): void; cambiarRecorrido(idRuta: string): void; /** el impacto de la SÚPER ya rompió lo que tenía que romper */ romper(idRuta: string): void;
  /** vuelve al recorrido inicial (reinicio de carrera sin recargar) */
  reiniciar(): void; liberar(): void;
  /** mesas y puestos que los autos se llevan por delante */ rompibles: Rompibles; /** última vuelta y ruidos del lugar */ enlace: Enlace;
}
export async function crearMundo(ctx: Contexto, def: DefCircuito, pista: Pista, horario: Horario): Promise<Mundo> {
  elegirZona(def.zona); const pm = madero(), grupo = new THREE.Group(); grupo.name = 'mundo'; const U = crearUniformes(), ld = new THREE.TextureLoader(), nivel = ctx.calidad.nivel;
  const [mapa, metas, cielo, modelos] = await Promise.all([fetch(`/mapas/${def.zona}.json`).then((r) => r.json()) as Promise<Mapa>, fetch('/cielos/cielos.json').then((r) => r.json()), ld.loadAsync(`/cielos/${horario}.webp`), cargarModelos(), cargarTexturas(U, nivel, ctx.render)]);
  const atm = new Atmosfera(ctx, U, horario, cielo, metas[horario]); grupo.add(atm.luz, atm.luz.target, atm.cielo); atm.crearEntorno();
 
  if (costanera()) orillas(mapa, pista);
  if (pm) mapa.diques.push(...LAGUNAS);
  const solido = new Sectores(), bajo = nivel === 'bajo', avisos = new Carteles(), mat = materialSolido(U, nivel === 'bajo'), diques = pm ? ajustarDiques(mapa, pista) : Z.agua ? mapa.diques : [], relieve = new Relieve(pista, diques); leer(pista); if (pm) mapa.verdes.push(...verdesMadero(pista), { t: 'reserva', p: RESERVA }, { t: 'plaza', p: [560, 806, 574, 764, 656, 759, 662, 766, 688, 770, 680, 788, 640, 802, 600, 811] }, { t: 'plaza', p: [586, 838, 640, 828, 690, 812, 712, 796, 726, 770, 790, 772, 800, 870, 600, 885] }); if (costanera()) for (const p of VERDES) mapa.verdes.push({ t: 'pitch', p });
  // el módulo de efectos arma la cubierta y las rampas sobre el agua
  const tierra = (r: Ruta, i: number) => !r.propio[i % r.n];
  construirTerreno(ctx, mapa, diques, pista, U, grupo, solido, relieve);
  Sectores.medioAlcance = bajo ? 140 : 205; const oc = new Ocupacion(mapa, diques, pista, def), calz = construirCalzada(def, pista, U, grupo, solido, avisos, mat, mapa.calles, tierra, bajo ? 2 : 1, diques, (x, z) => relieve.en(x, z)); solido.tope = bajo ? 110 : 330; const trinchera = construirBajo(pista, solido, grupo, mat, bajo); U.uTunel.value = trinchera ? 1 : nueve() ? 2 : 0;
  // ---- hitos ----
  const pSano = new Sectores(1e5), pRoto = new Sectores(1e5), pTorre = new Sectores(1e5), pCristal = new Sectores(1e5), luces: number[] = [], cae = { obelisco: new Sectores(1e5), torre: new Sectores(1e5), rosada: new Sectores(1e5), /** el medio del frente del Teatro Colón, por donde se sale */ colon: new Sectores(1e5), /** el tramo de la Autopista Illia que se viene abajo */ illia: new Sectores(1e5), /** cúpula y anillo del Planetario */ planetario: new Sectores(1e5), /** el tramo del tren elevado que se corta */ viaducto: new Sectores(1e5), /** la terminal del puerto y la baranda del puente donde se cae al salir */ terminal: new Sectores(1e5), /** el hall de la estación de Tigre con su torre */ tigre: new Sectores(1e5) }; let animar: ((dt: number, cam: THREE.Camera) => void) | null = null;
  const siembra: Siembra = { arboles: [], gente: [], matas: [], autos: [] }, rompibles = new Rompibles(), enlace: Enlace = { ultima: false, sonar() {} }; if (!pm) animar = (nueve() ? construirNueve : tigre() ? construirTigre : construirCostanera)({ siembra, def, cae, solido, pista, avisos, oc, mapa, bajo, luces, grupo, U, mat, rompe: rompibles, enlace });
  else {
  fragata(solido.en(-266, -60), -262, -58, Math.PI + 0.06, 1); fragata(solido.en(-318, -588), -318, -588, 0.05, 0.62); terminalSana(cae.terminal, avisos, luces, pista); amueblar(rompibles, pista); arcosPuente(pSano, pista, 0); arcosPuente(pRoto, pista, 0, true); puenteBajo(solido.en(-248, -485)); construirEmblemas({ torre: pTorre, cristal: pCristal, solido, pista, avisos, oc, mapa, relieve, bajo, luces }); bulevar({ solido, pista, mapa, bajo, luces, oc }); docks({ solido, pista, avisos, mapa, bajo, luces, oc });
  const orilla = (z: number, este: boolean) => { let v = NaN; for (const d of diques) for (let i = 0; i < d.p.length; i += 2) { const j = (i + 2) % d.p.length, a = d.p[i + 1], b = d.p[j + 1]; if (a > z === b > z) continue; const x = d.p[i] + ((d.p[j] - d.p[i]) * (z - a)) / (b - a); if (Number.isNaN(v) || (este ? x > v : x < v)) v = x; } return v; };
  for (const [z, e, al] of [[-380, 0, 1.0], [-250, 0, 0.75], [95, 0, 1.05], [120, 1, 0.8], [200, 0, 0.7], [350, 0, 1.0], [470, 1, 0.9], [560, 0, 0.75], [690, 1, 1.05], [735, 0, 0.9], [870, 0, 0.8], [1010, 0, 0.9], [-560, 0, 0.8], [-700, 0, 0.9], [-930, 0, 0.75], [-1090, 1, 0.95]] as [number, number, number][]) { const x = orilla(z, !!e); if (Number.isNaN(x)) continue; const gx = x + (e ? 5 : -5); if (oc.rect(gx, z, 6, 6, 0, 1)) { grua(solido.en(gx, z), gx, z, e ? -Math.PI / 2 + 0.5 : Math.PI / 2 - 0.4, al); oc.ocupar(gx, z, 4); } }
  { const r = azar(31); for (const [z0, z1, e] of [[-440, -265, 1], [60, 250, 0], [330, 460, 1], [560, 610, 0], [-640, -520, 1], [955, 1090, 1], [-900, -760, 0], [-1120, -960, 1]] as [number, number, number][]) for (let z = z0; z < z1; z += 13 + r() * 9) { const x = orilla(z, !!e); if (!Number.isNaN(x)) velero(solido.en(x, z), x + (e ? -9 : 9), z, (e ? -1 : 1) * Math.PI / 2 + (r() - 0.5) * 0.08, r); } }
  }
  const gente = await construirGente(ctx, pista, oc, U, grupo, solido, avisos, siembra);
  const tramos = construirTramos(def, pista, oc, solido, avisos, calz.sendas, nivel === 'bajo');
  const pajaros = pm ? new Pajaros(grupo, pista, (x, z) => relieve.en(x, z), pista.sDe(...PASARELA[1]), pista.sDe(...PUENTECITO[0]), bajo) : null;
  const { mallas: edif, vidrieras } = construirEdificios(mapa, U, grupo, solido, modelos, nivel, baldios(pista, oc, nivel === 'bajo'), diques, pista), util = await construirUtileria(ctx, def, pista, mapa, oc, U, grupo, solido, avisos, modelos, mat, calz.sendas, tramos, relieve, gente.grupos, diques, siembra);
  U.tLuz.value = pintarLuces([...util.faroles, ...tramos.luces, ...vidrieras, ...luces, ...gente.luces], Math.round((nivel === 'bajo' ? 512 : 1024) * (Z.detalle ?? 1)));
  rompibles.construir(U, grupo, bajo); solido.construir(mat, grupo, 'solido_'); pSano.construir(mat, grupo, 'puente_'); pRoto.construir(mat, grupo, 'puenteroto_'); for (const [k, s] of Object.entries(cae)) { s.construir(mat, grupo, `cae_${k}_`); for (const m of [...s.mallas, ...(s.mitad?.mallas ?? []), ...(s.detalle?.mallas ?? [])]) m.userData.cae = k; } /** lo que recién existe con la SÚPER */ const nace = new Sectores(160), adentro = !nueve() ? null : construirColonAdentro(pista, nace, grupo, U, bajo); if (!pm) { if (nueve()) { construirSubte(pista, nace, bajo); construirCrater(pista, nace, bajo); } nace.construir(mat, grupo, 'nace_'); } const tapa = grupo.getObjectByName('suelo_tapa'), nacer = (si: boolean) => { if (tapa) tapa.visible = !si; for (const m of nace.mallas) m.visible = si; adentro?.ver(si); }; /** ruta que abre cada SÚPER de la 9 de Julio y lo que se cae con ella */ const CAE: Record<string, keyof typeof cae> = { subte: 'obelisco', 'subte+': 'colon', anden: 'torre', patio: 'rosada', illia: 'illia', planetario: 'planetario', lagos: 'viaducto', terminal: 'terminal', playa_tren: 'tigre' }, caer = (id: string | null, si: boolean) => { for (const [r, k] of Object.entries(CAE)) if (id === null || id === r.replace('+', '')) for (const m of [...cae[k].mallas, ...(cae[k].mitad?.mallas ?? []), ...(cae[k].detalle?.mallas ?? [])]) { m.visible = !si; m.userData.caido = si; } }, elegirCae = (x: number, z: number) => { for (const c of Object.values(cae)) if (!c.mallas[0]?.userData.caido) c.elegir(x, z); }; pTorre.construir(menosNiebla(materialSolido(U, bajo), 0.22), grupo, 'torre_'); { const v = menosNiebla(materialSolido(U, bajo), 0.22); v.transparent = true; v.opacity = 0.2; v.depthWrite = false; pCristal.construir(v, grupo, 'cristal_', false); } const puente = (roto: boolean) => { for (const m of pSano.mallas) m.visible = !roto; for (const m of pRoto.mallas) m.visible = roto; }; puente(false); const tAv = texturaAvisos(nivel === 'bajo' ? 0.5 : 1); grupo.add(avisos.construir(U, tAv)); for (const c of calz.cambios) for (const [g, a] of [[c.viejo, c.avisosViejo], [c.nuevo, c.avisosNuevo]] as const) if (a.pos.length) g.add(a.construir(U, tAv));
  /** cambia TODO lo que marca el camino de una vez: bordes, paneles, carteles, rayas y flechas del piso */
  const marcar = (id: string, si: boolean) => { const cierre = calz.cierres.get(id), f = calz.flechas.get(id), c = calz.cambios.find((q) => q.id === id); if (cierre) cierre.visible = !si; if (f) f.visible = si; if (!c) return; c.viejo.visible = !si; c.nuevo.visible = si; c.calzada(si); };
  const agua = Z.agua ? new Agua(ctx, U, atm.dirSol) : null; if (agua) grupo.add(agua.malla); grupo.updateMatrixWorld(true); grupo.traverse((o) => o.updateMatrixWorld(true));
  atm.hornearSombra([...edif, ...grupo.children.filter((o) => /^solido_|^torre_|^cae_/.test(o.name))], Z.sombra, nivel === 'bajo' ? ((Z.detalle ?? 1) > 1 ? 2048 : 1024) : nivel === 'medio' ? 2048 : 4096);
  // primera pasada para tener algo que reflejar en los diques
  ctx.escena.add(grupo); util.actualizar(ctx.camara); atm.actualizar(ctx.camara); for (const f of calz.flechas.values()) f.visible = true; agua?.capturar(grupo); for (const f of calz.flechas.values()) f.visible = false; for (const c of calz.cambios) { c.nuevo.visible = true; c.calzada(true); } // así todo queda subido a la GPU antes de largar
  /* compilar no va acá: los efectos agregan luces y habría que rehacer todo (ver `crearEspectaculo`) */ nacer(false); for (const c of calz.cambios) c.nuevo.visible = false, c.calzada(false);
  const lejos = grupo.children.filter((o) => /^calzada_|^lomas|^barranca/.test(o.name)) as THREE.Mesh[]; for (const m of lejos) if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const alcance = bajo ? 480 : 900, cuadros = calz.cambios.flatMap((c) => [...c.viejo.children, ...c.nuevo.children]).filter((o) => o.name.startsWith('cuadro_')) as THREE.Mesh[], podar = (c: THREE.Vector3) => { for (const m of cuadros) { const b = m.geometry.boundingSphere!; m.visible = Math.hypot(b.center.x - c.x, b.center.z - c.z) < (bajo ? 360 : 420) + b.radius; } for (const m of lejos) { const b = m.geometry.boundingSphere!; m.visible = Math.hypot(b.center.x - c.x, b.center.z - c.z) < alcance + b.radius; } };
  return {
    grupo, exposicion: atm.clima.exposicion, sol: atm.dirSol, luz: atm.luz, rompibles, enlace,
    actualizar(dt, cam) { U.uTiempo.value += dt; if (agua && costanera()) { const q = cae.planetario.mallas[0]?.userData, seco = !!q?.caido && !!q.hundido; U.uPlaRoto.value = seco ? 1 : 0; agua.planetario(dt, !!q?.caido, seco); } atm.actualizar(cam); util.actualizar(cam); solido.elegir(cam.position.x, cam.position.z); elegirCae(cam.position.x, cam.position.z); podar(cam.position); calz.actualizar(U.uTiempo.value); trinchera?.actualizar(dt, cam.position.x, cam.position.z); animar?.(dt, cam); pajaros?.actualizar(dt, cam.position.x, cam.position.z); adentro?.actualizar(cam); rompibles.actualizar(cam.position.x, cam.position.z); },
    cambiarRecorrido(id) { if (!calz.cambios.some((c) => c.id === id)) marcar(id, true); /* en una SÚPER las marcas cambian con el golpe, no antes */ },
    romper(id) { enlace.cayendo = null; marcar(id, true); rompibles.abrir(id, true); (enlace.caido ??= new Set()).add(id); if (id === 'cubierta') puente(true); if (id === 'bajo') trinchera?.romper(true); caer(id, true); if (id === 'subte') nacer(true); },
    reiniciar() { rompibles.reiniciar(); enlace.ultima = false; enlace.caido?.clear(); enlace.cayendo = null; for (const c of calz.cambios) marcar(c.id, false); puente(false); caer(null, false); nacer(false); trinchera?.romper(false); for (const [id, c] of calz.cierres) c.visible = !def.alternas.find((a) => a.id === id)!.abierta; for (const f of calz.flechas.values()) f.visible = false; },
    liberar() { ctx.escena.remove(grupo); util.liberar(); agua?.liberar(); atm.liberar(); tAv.dispose(); grupo.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); const t = m.material as THREE.Material | undefined; t?.dispose?.(); if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose(); }); for (const k of ['tSup', 'tSupN', 'tFach', 'tFachN', 'tRuido', 'tPlano', 'tLuz']) (U[k].value as THREE.Texture | null)?.dispose(); },
  };
}

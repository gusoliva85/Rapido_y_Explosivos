// Cuánto aguanta el servidor con muchas salas llenas a la vez: node herramientas/prueba-carga.mjs [salas=6] [personas=8]     (~35 s)
// Mide procesador y memoria del servidor (Linux). El plan gratis de Render da 0,1 de procesador (10 %) y 512 MB.
import { spawn } from 'node:child_process'; import { readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import { Red } from '../cliente/src/red/red.ts'; import { estadoVacio } from '../cliente/src/red/codec.ts'; import { Pista } from '../cliente/src/nucleo/pista.ts'; import { CIRCUITOS } from '../cliente/src/datos/circuitos.ts';
const SALAS = +(process.argv[2] ?? 6), GENTE = +(process.argv[3] ?? 8), PUERTO = +(process.env.PUERTO ?? 8196), dormir = (ms) => new Promise((f) => setTimeout(f, ms));
const srv = spawn(process.execPath, [fileURLToPath(new URL('../servidor/index.mjs', import.meta.url))], { env: { ...process.env, PUERTO, RYE_MAX_SALAS: SALAS, RYE_REGLAS: '{"cuenta":1500,"conexionesPorIP":999}' }, stdio: ['ignore', 'ignore', 'inherit'] });
const cpu = () => { const s = readFileSync(`/proc/${srv.pid}/stat`, 'utf8'), l = s.slice(s.lastIndexOf(')') + 2).split(' '); return (+l[11] + +l[12]) / 100; }, mem = () => +readFileSync(`/proc/${srv.pid}/status`, 'utf8').match(/VmRSS:\s+(\d+)/)[1] / 1024;
let mal = 0;
try {
  for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://localhost:${PUERTO}/api/salud`)).ok) break; } catch { await dormir(100); } }
  const pista = new Pista(CIRCUITOS.puerto_madero_diques), todos = [];
  await Promise.all(Array.from({ length: SALAS }, async (_, s) => {
    const R = Array.from({ length: GENTE }, () => new Red(`ws://localhost:${PUERTO}/ws`, '')); for (const r of R) { await r.conectar('Carga'); r.muestra = { slot: 0, estado: { ...estadoVacio(), ruta: 'principal' }, progreso: 0, energia: 0 }; }
    const espera = (r, ev) => new Promise((ok) => { const q = r.en(ev, (v) => { q(); ok(v); }); });
    let e = espera(R[0], 'sala'); R[0].crearSala(false, { circuito: 'puerto_madero_diques', vueltas: 5 }, `SALA${s}`); const cod = (await e).codigo; for (const r of R.slice(1)) { e = espera(r, 'sala'); r.unirse(cod); await e; }
    const P = R.map((r) => espera(r, 'preparar')); R[0].iniciar(); await Promise.all(P); const L = R.map((r) => espera(r, 'largada')); for (const r of R) r.cargado(); await Promise.all(L); todos.push(...R);
  }));
  const reloj = setInterval(() => { for (const r of todos) { const m = r.muestra, d = Math.max(0, (r.ahora() - r.largadaEn) / 1000) * (50 + r.miSlot), q = pista.punto(pista.envolver(pista.sLargada + d), r.miSlot - 3.5); m.slot = r.miSlot; Object.assign(m.estado, { x: q.x, z: q.z, sPrincipal: pista.envolver(pista.sLargada + d), s: pista.envolver(pista.sLargada + d) }); m.progreso = d; r.enviarEstados([m]); } }, 16);
  await dormir(4000); const c0 = cpu(), t0 = performance.now(); await dormir(20000); const uso = (cpu() - c0) / ((performance.now() - t0) / 1000), edades = todos.flatMap((r) => Array.from({ length: GENTE }, (_, k) => k).filter((k) => k !== r.miSlot).map((k) => r.edadDe(k))).sort((a, b) => a - b); clearInterval(reloj);
  const peor = edades[Math.floor(edades.length * 0.99)]; if (peor > 250 || todos.some((r) => r.estado !== 'abierta')) mal++;
  console.log(`${SALAS} salas de ${GENTE}: procesador ${(uso * 100).toFixed(1)} % de un núcleo de esta máquina · memoria ${mem().toFixed(0)} MB · última noticia de los demás: 99 % en menos de ${peor.toFixed(0)} ms · conexiones vivas ${todos.filter((r) => r.estado === 'abierta').length}/${todos.length}`);
} catch (e) { mal++; console.error(e); } finally { srv.kill(); console.log(mal ? 'FALLA' : 'TODO BIEN'); process.exit(mal ? 1 : 0); }

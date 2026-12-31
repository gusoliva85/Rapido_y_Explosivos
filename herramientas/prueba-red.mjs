// Prueba del servidor y de la clase Red real con 8 clientes simulados. node herramientas/prueba-red.mjs   (~45 s, puerto 8198)
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import { WebSocket as WS } from 'ws';
import { Red } from '../cliente/src/red/red.ts';
import { estadoVacio } from '../cliente/src/red/codec.ts';
import { Pista } from '../cliente/src/nucleo/pista.ts';
import { CIRCUITOS } from '../cliente/src/datos/circuitos.ts';

const PUERTO = 8198, URL_WS = `ws://localhost:${PUERTO}/ws`, t0 = performance.now();
const srv = spawn(process.execPath, [fileURLToPath(new URL('../servidor/index.mjs', import.meta.url)), '--produccion'], { env: { ...process.env, PUERTO, RYE_REGLAS: '{"cadaEliminacion":1000,"primeraEliminacion":1000,"cuenta":1500}' }, stdio: ['ignore', 'inherit', 'inherit'] });
const dormir = (ms) => new Promise((f) => setTimeout(f, ms)); let fallas = 0, pasan = 0;
const probar = (n, ok, d = '') => { ok ? pasan++ : fallas++; console.log(`${ok ? '  ok   ' : 'FALLA  '} ${n}${d !== '' ? ` (${d})` : ''}`); };
const espera = (r, ev, filtro = () => true, ms = 6000) => new Promise((ok, mal) => { const l = setTimeout(() => { q(); mal(new Error(`no llegó "${ev}"`)); }, ms); const q = r.en(ev, (v) => { if (filtro(v)) { clearTimeout(l); q(); ok(v); } }); });
if (process.env.VER) for (const n of ['recibir']) { const o = Red.prototype[n]; Red.prototype[n] = function (m) { if (m.tipo !== 'pong') console.log(this.nombre, JSON.stringify(m).slice(0, 160)); return o.call(this, m); }; }
const fin = setTimeout(() => { console.error('LIMITE de 95 s'); srv.kill(); process.exit(2); }, 95000);
const nuevo = async (n) => { const r = new Red(URL_WS, ''); await r.conectar(n); return r; };
const pedir = (ruta) => new Promise((ok) => http.request({ port: PUERTO, path: ruta }, (r) => { let b = ''; r.on('data', (d) => (b += d)); r.on('end', () => ok({ c: r.statusCode, b })); }).end());

try {
  for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://localhost:${PUERTO}/api/salud`)).ok) break; } catch { await dormir(100); } }
  console.log('Salas');
  const R = []; for (let i = 0; i < 8; i++) R.push(await nuevo(i === 0 ? '  <b>Gus\u202Eta\u0000vo</b>   de nombre larguísimo' : 'Rival'));
  let e = espera(R[1], 'error'); R[1].unirse('ZZZZZ'); probar('código inexistente', (await e).codigo === 'codigo_invalido');
  e = espera(R[1], 'error'); R[1].unirse({ $ne: 1 }); probar('código que no es texto', (await e).codigo === 'codigo_invalido');
  let s = espera(R[0], 'sala'); R[0].crearSala(false, { circuito: 'puerto_madero_diques', modo: 'tramo', vueltas: 99, dificultad: 7, bots: true }); s = await s; const cod = s.codigo;
  probar('código de 5 letras claras', /^[BCDFGHJKMNPQRSTWXYZ]{5}$/.test(cod), cod);
  probar('configuración fuera de rango ignorada', s.config.vueltas === 2 && s.config.dificultad === 0.6 && s.config.modo === 'tramo');
  probar('nombre limpiado', /^[\p{L}\p{N} ]{1,16}$/u.test(s.jugadores[0].nombre), s.jugadores[0].nombre);
  for (let i = 1; i < 6; i++) { const p = espera(R[i], 'sala'); R[i].unirse(i % 2 ? cod.toLowerCase() : ` ${cod} `); await p; }
  probar('nombres repetidos se distinguen', new Set(R[5].sala.jugadores.map((j) => j.nombre)).size === 6);
  e = espera(R[7], 'salas'); R[7].listarPublicas(); probar('la privada no aparece en la lista', (await e).length === 0);
  s = espera(R[6], 'sala'); R[6].partidaRapida({ circuito: 'puerto_madero_diques' }); await s; e = espera(R[7], 'salas'); R[7].listarPublicas(); probar('la pública sí', (await e)[0]?.codigo === R[6].sala.codigo);
  s = espera(R[7], 'sala'); R[7].partidaRapida(); probar('partida rápida se suma a la que espera', (await s).codigo === R[6].sala.codigo);
  for (const i of [7, 6]) { const p = espera(R[i], 'fuera'); R[i].salirDeSala(); await p; } for (const i of [6, 7]) { const p = espera(R[i], 'sala'); R[i].unirse(cod); await p; }
  const nueve = await nuevo('Nueve'); e = espera(nueve, 'error'); nueve.unirse(cod); e = (await e).codigo; probar('sala llena', e === 'sala_llena', e);
  e = espera(R[3], 'error'); R[3].configurar({ vueltas: 3 }); probar('sólo el anfitrión configura', (await e).codigo === 'no_sos_anfitrion');
  for (const i of [6, 7]) { const p = espera(R[i], 'fuera'); R[i].salirDeSala(); await p; } // quedan 6 personas + 2 bots

  console.log('Mensajes basura');
  const crudo = () => new Promise((ok) => { const w = new WS(URL_WS); w.on('error', () => {}); w.on('open', () => ok(w)); }), cierre = (w) => new Promise((ok) => { w.on('close', (c) => ok(c)); setTimeout(() => ok(0), 3000); });
  { const w = await crudo(), c = cierre(w); w.send('x'.repeat(9000)); probar('mensaje gigante corta la conexión', (await c) === 1009); }
  { const w = await crudo(), c = cierre(w); w.send(JSON.stringify({ tipo: 'hola', version: 1 })); const B = ['{', 'null', '[]', '1', '{"tipo":5}', '{"tipo":"__proto__"}', '{"tipo":"crear","config":{"circuito":"__proto__","modo":[],"vueltas":1e99}}', '{"tipo":"iniciar","bots":{"length":1e9}}', '{"tipo":"detonar","id":{}}', '{"tipo":"cargado"}'];
    for (let k = 0; k < 400; k++) { if (w.readyState !== 1) break; w.send(k % 3 ? B[k % B.length] : Buffer.from(Array.from({ length: 60 }, () => (Math.random() * 256) | 0))); if (k % 40 === 0) await dormir(10); } probar('inundación de basura corta la conexión', (await c) === 1008); }
  { const s = await fetch(`http://localhost:${PUERTO}/api/salud`).then((r) => r.json()); probar('el servidor sigue sano', s.ok); }
  for (const p of ['/../package.json', '/..%2f..%2fpackage.json', '/%2e%2e/%2e%2e/etc/passwd', '/assets/..%5c..%5cpackage.json', '/.env', '/%00', '/%zz']) { const r = await pedir(p); if (r.c === 200 || /"scripts"|root:/.test(r.b)) probar(`salirse de dist: ${p}`, false, r.c); } probar('ningún pedido sale de dist/', true);

  let repetir; console.log('Carrera (6 personas + 2 bots)');
  const pista = new Pista(CIRCUITOS.puerto_madero_diques), prep = R.slice(0, 6).map((r) => espera(r, 'preparar')); R[0].iniciar([{ auto: 'bot_a', color: 255 }]);
  const P = await Promise.all(prep); probar('todos reciben la misma preparación', P.every((p) => p.semilla === P[0].semilla && p.autos.length === 8 && p.meta > 3000) && new Set(P.map((p) => p.slot)).size === 6, `meta ${P[0].meta.toFixed(0)} m`);
  const lar = R.slice(0, 6).map((r) => espera(r, 'largada')); for (let i = 0; i < 6; i++) R[i].cargado(); const L = await Promise.all(lar); const en = L[0].en;
  await dormir(1700); const rel = R.slice(0, 6).map((r) => r.ahora()); probar('relojes sincronizados', Math.max(...rel) - Math.min(...rel) < 15, `dif. ${(Math.max(...rel) - Math.min(...rel)).toFixed(1)} ms, latencia ${R[0].latencia.toFixed(1)} ms`);
  // movimiento conocido: permite medir el error de interpolación contra la verdad
  const VEL = [180, 176, 172, 168, 164, 160, 150, 35 /* un bot lento: sigue cerca de la cisterna cuando se puede repetir */], corre = new Array(8).fill(true), energia = [2, 2, 2, 2, 2, 2, 0, 0] /* las personas largan con dos cargas */;
  const verdad = (slot, t, sale = estadoVacio()) => { const d = Math.max(0, (t - en) / 1000) * VEL[slot], q = pista.punto(pista.envolver(pista.sLargada + d), slot - 3.5); sale.x = q.x; sale.z = q.z; sale.y = q.m.y; sale.rumbo = q.rumbo; sale.vx = q.m.tx * VEL[slot]; sale.vz = q.m.tz * VEL[slot]; sale.s = sale.sPrincipal = pista.envolver(pista.sLargada + d); sale.lateral = slot - 3.5; return { d, sale }; };
  const listas = R.map(() => []), pelota = Array.from({ length: 8 }, (_, k) => ({ slot: k, estado: estadoVacio(), progreso: 0, energia: 0 })), errores = [], visto = estadoVacio();
  const reloj = setInterval(() => { for (let i = 0; i < 6; i++) { const r = R[i]; if (!r.carrera || !corre[i]) continue; const l = listas[i]; l.length = 0; const t = Math.round(r.ahora());
    for (const k of r.soyAnfitrion ? [r.miSlot, 6, 7] : [r.miSlot]) { const v = verdad(k, t, pelota[k].estado); pelota[k].progreso = v.d; pelota[k].energia = energia[k]; l.push(pelota[k]); } r.enviarEstados(l);
    if (i === 5 && t > en + 600) for (let k = 0; k < 8; k++) if (k !== 5 && corre[k] && r.estadoDe(k, visto)) { const v = verdad(k, r.ahora() - r.retardo).sale; errores.push(Math.hypot(v.x - visto.x, v.z - visto.z)); } } }, 16);
  await dormir(1200);
  const no = (r) => Promise.race([espera(r, 'detonacion_no').then((m) => m.motivo), espera(r, 'detonacion', (d) => d.slot === r.miSlot).then(() => 'si')]);
  let q; /* las personas largan con dos cargas: sin ninguna, sólo un rival */ { const h = R.slice(0, 6).find((r) => r.soyAnfitrion); q = Promise.race([espera(h, 'detonacion_no', (m) => m.slot === 6).then((m) => m.motivo), espera(h, 'detonacion', (d) => d.slot === 6).then(() => 'si')]); h.detonar('fachada1', 0, 6); q = await q; } probar('sin energía no detona', q === 'sin_energia', q);
  q = no(R[2]); R[2].detonar('carguero', 2); q = await q; probar('con las dos cargas de la largada no alcanza para la SÚPER', q === 'sin_energia', q);
  q = no(R[2]); R[2].detonar('nada', 3); probar('trampa inexistente', (await q) === 'no_existe');
  q = no(R[2]); R[2].detonar('fachada1', 3, 4); probar('no se puede detonar con el auto de otro', (await q) === 'ajeno');
  energia[1] = energia[3] = 1; await dormir(200); const vistos = R.map(() => 0); R.slice(0, 6).forEach((r, i) => r.en('detonacion', (d) => { if (d.id === 'cisterna1') vistos[i]++; }));
  const a = no(R[1]), b = no(R[3]); R[1].detonar('cisterna1', 1); R[3].detonar('cisterna1', 1); const dos = [await a, await b].sort(); await dormir(100);
  probar('dos disparos simultáneos: gana uno solo', dos[0] === 'si' && dos[1] === 'usada' && vistos.slice(0, 6).every((n) => n === 1), dos.join(' / '));
  { // la cisterna queda prendida: enseguida no, pasada la explosión más tres segundos sí. La tira el bot lento, por medio del anfitrión
    const desde = performance.now(), pide = () => { const h = R.slice(0, 6).find((r) => r.soyAnfitrion); const p = Promise.race([espera(h, 'detonacion_no', (m) => m.slot === 7).then((m) => m.motivo), espera(h, 'detonacion', (d) => d.slot === 7).then((d) => 'si, vez ' + d.vez)]); h.detonar('cisterna1', 1, 7); return p; };
    energia[7] = 1; await dormir(200); const pronto = await pide(); repetir = (async () => { await dormir(8300 - (performance.now() - desde)); let otra = await pide(); const antes8 = otra; while (otra === 'usada' && performance.now() - desde < 14000) { await dormir(100); otra = await pide(); } const t = (performance.now() - desde) / 1000; await dormir(100); probar('la repetible: enseguida no, después sí y les llega a todos', pronto === 'usada' && antes8 === 'usada' && otra === 'si, vez 2' && t > 8.7 && t < 9.7 && vistos[1] === 2 && vistos[2] === 2, `${pronto} / ${antes8} / ${otra} a los ${t.toFixed(1)} s`); })(); }
  energia[6] = 3; { const h = R.slice(0, 6).find((r) => r.soyAnfitrion); q = Promise.race([espera(h, 'detonacion_no', (m) => m.slot === 6).then((m) => m.motivo), espera(h, 'detonacion', (d) => d.slot === 6).then(() => 'si')]); h.detonar('carguero', 3, 6); q = await q; } probar('energía inventada de golpe no habilita la SÚPER', q === 'sin_energia', q);
  // caída definitiva de 4 (abandono a los 15 s) y corte breve del anfitrión
  corre[4] = false; const ab = espera(R[0], 'abandono', () => true, 17000), c0 = performance.now(); { const w = R[4]; w.reconectar = () => {}; w.simularCorte(); }
  await dormir(500); const mig = espera(R[2], 'anfitrion'), vuelve = espera(R[0], 'preparar', (p) => p.reanudado), reg = espera(R[2], 'regreso'); R[0].simularCorte(); const nuevoA = await mig; await dormir(60); // a R1 el aviso le llega por otro socket
  probar('cae el anfitrión: migra', nuevoA.id === R[1].id && R[1].soyAnfitrion, `nuevo ${nuevoA.id === R[1].id ? 'R1' : nuevoA.id === R[0].id ? 'R0' : 'otro'}, R1 lo sabe: ${R[1].soyAnfitrion}`); const v0 = await vuelve; await reg; probar('reconexión: recupera carrera y detonaciones', v0.slot === P[0].slot && v0.detonaciones.length === 1 && v0.largadaEn === en && !R[0].soyAnfitrion);
  const antes = R[2].ultimaDe(6).progreso; await dormir(1200); probar('los bots siguen con el nuevo anfitrión', R[2].ultimaDe(6).progreso > antes + 50);
  const fines = R.slice(0, 6).map((r, i) => (i === 4 ? null : espera(r, 'resultados', () => true, 60000))).filter(Boolean);
  const seg0 = await ab.then(() => performance.now()); await repetir; const seg = (seg0 - c0) / 1000; probar('a los 15 s sin volver, abandona', seg > 14.5 && seg < 16.5, `${seg.toFixed(1)} s`);
  const F = await Promise.all(fines); clearInterval(reloj); const f = F[0].filas; probar('resultados iguales para todos y en orden', F.every((x) => JSON.stringify(x) === JSON.stringify(F[0])) && f.slice(0, 4).map((x) => x.slot).join() === '0,1,2,3' && f.at(-1).slot === 4 && f.at(-1).abandono);
  const ideal = P[0].meta / VEL[0] * 1000; probar('tiempo de llegada preciso', Math.abs(f[0].tiempo - ideal) < 25, `${f[0].tiempo} ms, ideal ${ideal.toFixed(0)} ms`);
  errores.sort((x, y) => x - y); const p50 = errores[errores.length >> 1], p95 = errores[(errores.length * 0.95) | 0]; probar('interpolación fiel a 145-180 m/s', p95 < 1.5, `mediana ${p50.toFixed(2)} m, p95 ${p95.toFixed(2)} m, retardo ${R[5].retardo.toFixed(0)} ms, ${errores.length} muestras`);

  console.log('Eliminación (acelerada a 1 s)');
  const E = [R[1], R[2], R[3]]; // R1 sigue de anfitrión
  let pr = espera(R[1], 'preparar'); R[1].configurar({ modo: 'eliminacion' }); R[1].iniciar(); await pr; const orden = []; R[2].en('eliminado', (x) => orden.push(x.slot)); pr = espera(R[2], 'resultados', () => true, 20000); const l2 = espera(R[1], 'largada'); for (const r of [R[0], ...E, R[5]]) r.cargado(); const en2 = (await l2).en;
  const rj = setInterval(() => { for (const r of [R[0], ...E, R[5]]) { if (!r.carrera) continue; const l = (r.soyAnfitrion ? r.carrera.autos.filter((x) => x.bot).map((x) => x.slot) : []).concat(r.miSlot).map((k) => ({ slot: k, estado: verdad(k, en).sale, progreso: Math.max(0, (r.ahora() - en2) / 1000) * (30 + k), energia: 0 })); r.enviarEstados(l); } }, 16);
  const re = await pr; clearInterval(rj); probar('sale siempre el último', orden.length > 2 && orden.every((x, i) => x === i), orden.join()); probar('gana el que queda', re.filas[0].slot > orden.at(-1) && re.filas.at(-1).slot === 0);
  for (const r of [...R, nueve]) r.desconectar(); await dormir(200); const z = await fetch(`http://localhost:${PUERTO}/api/salud`).then((r) => r.json()); probar('no quedan salas ni conexiones', z.salas === 0 && z.conexiones === 0, JSON.stringify(z));
} catch (e) { fallas++; console.error('FALLA  excepción:', e); }
clearTimeout(fin); srv.kill(); console.log(`\n${pasan} bien, ${fallas} mal, ${((performance.now() - t0) / 1000).toFixed(1)} s`); setTimeout(() => process.exit(fallas ? 1 : 0), 400);

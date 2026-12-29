// Voz en línea con navegadores de verdad y un micrófono de mentira que hace «bip»: node herramientas/prueba-voz.mjs <carpeta de fotos> [--carrera]      (~30 s; usa dist/: compilar antes)
// Que quien no tiene micrófono escuche, que se corte al cerrarlo, que se pueda silenciar a uno, y que el que entra después o recarga la página también escuche.
import { chromium } from 'playwright-core'; import { spawn } from 'node:child_process'; import { homedir } from 'node:os'; import { join } from 'node:path'; import { mkdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const dir = process.argv[2] ?? 'fotos-voz', PUERTO = +(process.env.PUERTO ?? 8193), URL_ = `http://localhost:${PUERTO}`, t0 = Date.now(); mkdirSync(dir, { recursive: true });
const srv = spawn(process.execPath, [fileURLToPath(new URL('../servidor/index.mjs', import.meta.url)), '--produccion'], { env: { ...process.env, PUERTO }, stdio: ['ignore', 'ignore', 'inherit'] });
let mal = 0; const probar = (n, ok, d = '') => { if (!ok) mal++; console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(3)} s ${ok ? 'ok   ' : 'FALLA'} ${n}${d !== '' ? ` (${d})` : ''}`); }, errores = [];
const nav = await chromium.launch({ executablePath: join(homedir(), '.cache/ms-playwright/chromium-1259/chrome-linux64/chrome'), args: ['--headless=new', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--use-fake-device-for-media-stream'] });
const limite = setTimeout(() => { console.error('LIMITE'); nav.close().catch(() => {}); srv.kill(); process.exit(2); }, 150000);
async function persona(nombre, micro) {
  const ctx = await nav.newContext({ viewport: { width: 960, height: 540 }, permissions: micro ? ['microphone'] : [] }), p = await ctx.newPage(); p.nombre = nombre;
  if (!micro) await p.addInitScript(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('no hay', 'NotFoundError'); }; }); // auriculares sin micrófono
  p.on('pageerror', (e) => errores.push(`${nombre}: ${String(e.stack || e).slice(0, 400)}`)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && /voz|WebRTC|Uncaught/i.test(m.text())) errores.push(`${nombre}: ${m.text().slice(0, 300)}`); });
  await p.goto(`${URL_}/?calidad=bajo`); await p.waitForFunction(() => window.__listo === true); await p.evaluate(() => window.__juego.menus.abrir('online')); await p.fill('#m-apodo', nombre); return p;
}
const toca = (p, ac) => p.evaluate((ac) => document.querySelector(`.menus [data-ac="${ac}"]`).click(), ac), foto = (p, n) => p.screenshot({ path: `${dir}/${n}_${p.nombre}.jpg`, type: 'jpeg', quality: 88 });
const hasta = async (p, f, ms, arg) => { const t = Date.now(); try { await p.waitForFunction(f, arg, { timeout: ms, polling: 60 }); return Date.now() - t; } catch { return 0; } };
/** ¿p escucha hablar a ese nombre? */ const oye = (p, n, ms = 9000) => hasta(p, (n) => { const { voz, menus } = window.__juego, j = menus.estadoSala?.jugadores.find((x) => x.nombre === n); return !!j && voz.hablando.has(j.id); }, ms, n);
/** ¿estuvo callado un segundo y medio seguido? */ const nada = async (p, n) => { await p.waitForTimeout(900); return !(await oye(p, n, 1500)); };
const entrar = async (p, c) => { await p.fill('#m-codigo', c); await toca(p, 'unirse'); return hasta(p, () => !!document.querySelector('.m-lobby'), 5000); };
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(URL_ + '/api/salud')).ok) break; } catch { await new Promise((f) => setTimeout(f, 100)); } }
  const [ana, beto, caro] = await Promise.all([persona('Ana', true), persona('Beto', false), persona('Caro', true)]); await foto(ana, '01_online');
  await toca(ana, 'privada'); await hasta(ana, () => !!document.querySelector('.m-codigo b'), 5000); const cod = await ana.textContent('.m-codigo b'); await entrar(beto, cod);
  probar('sin micrófonos abiertos no hay conexiones', (await ana.evaluate(() => window.__juego.voz.conexiones.length)) === 0);
  await toca(ana, 'micro'); let ms = await oye(beto, 'Ana'); probar('Beto, sin micrófono, escucha a Ana', !!ms, `${ms} ms`); probar('el que habla se ve en la sala', await hasta(beto, () => !!document.querySelector('.m-lobby li.habla'), 3000)); await foto(beto, '02_sala'); await foto(ana, '02_sala');
  const suena = () => beto.evaluate(() => { const p = [...window.__juego.voz.puntas.values()][0]; return { corre: !p.audio.paused && p.audio.currentTime > 0, volumen: p.audio.volume }; }), q = await suena(); probar('y el parlante está sonando', q.corre && q.volumen === 1, JSON.stringify(q));
  await toca(beto, 'micro'); probar('Beto intenta abrir el suyo y se le explica', await hasta(beto, () => /ningún micrófono/.test(document.querySelector('.m-error')?.textContent), 3000)); probar('y sigue escuchando', !!(await oye(beto, 'Ana')));
  await entrar(caro, cod); ms = await oye(caro, 'Ana'); probar('Caro entra después y escucha', !!ms, `${ms} ms`); await toca(caro, 'micro'); probar('los dos la escuchan', !!(await oye(beto, 'Caro')) && !!(await oye(ana, 'Caro')) && !!(await oye(caro, 'Ana')));
  await beto.evaluate(() => { const n = [...document.querySelectorAll('.m-lobby li')].find((l) => /Ana/.test(l.textContent)); n.querySelector('.m-voz').click(); }); probar('Beto silencia a Ana', await nada(beto, 'Ana')); probar('pero sigue escuchando a Caro', !!(await oye(beto, 'Caro'))); await foto(beto, '03_silenciada');
  await ana.keyboard.press('KeyM'); probar('Ana cierra el micrófono con la M', await nada(caro, 'Ana')); probar('y el navegador lo suelta', await ana.evaluate(() => window.__juego.voz.pista === null && window.__juego.voz.micro === 'cerrado'));
  await ana.keyboard.press('KeyM'); probar('lo vuelve a abrir', !!(await oye(caro, 'Ana')));
  await caro.reload(); await hasta(caro, () => !!document.querySelector('.m-lobby'), 9000); ms = await oye(caro, 'Ana', 20000); probar('Caro recarga la página y vuelve a escuchar', !!ms, `${ms} ms`); probar('con su micrófono cerrado', await caro.evaluate(() => window.__juego.voz.micro === 'cerrado'));
  if (process.argv.includes('--carrera')) {
    for (const p of [ana, beto, caro]) await toca(p, 'listo'); const l = await Promise.all([ana, beto, caro].map((p) => hasta(p, () => window.__juego.partida?.logica?.fase === 'corriendo' && !window.__juego.menus.abierto, 80000))); probar('largan', l.every(Boolean));
    probar('en carrera se sigue escuchando', !!(await oye(caro, 'Ana'))); probar('y se lee quién habla', await hasta(caro, () => /Ana/.test(document.querySelector('.h-voz p').textContent), 4000)); await foto(caro, '04_carrera'); await foto(ana, '04_carrera'); await caro.keyboard.press('KeyM'); probar('se habla corriendo', !!(await oye(ana, 'Caro'))); await foto(ana, '05_carrera');
  } else { await toca(ana, 'volver'); probar('Ana se va: se apaga su micrófono y se cortan las conexiones', !!(await hasta(ana, () => window.__juego.voz.micro === 'cerrado' && !window.__juego.voz.conexiones.length, 3000)) && !!(await hasta(beto, () => !window.__juego.voz.hablando.size, 3000))); }
} catch (e) { mal++; console.log('FALLA la prueba se cortó:', String(e.stack || e).slice(0, 600)); }
finally { clearTimeout(limite); console.log(errores.length ? 'ERRORES\n' + [...new Set(errores)].slice(0, 12).join('\n') : 'sin errores de página'); console.log(mal || errores.length ? `${mal} FALLAS` : 'TODO BIEN'); await nav.close().catch(() => {}); srv.kill(); process.exit(mal || errores.length ? 1 : 0); }

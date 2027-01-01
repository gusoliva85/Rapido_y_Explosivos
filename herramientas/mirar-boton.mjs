// El aviso de la SÚPER antes de apretar, justo después y mientras espera el golpe: node herramientas/mirar-boton.mjs <circuito> <prefijo> [--celular] [--calidad bajo]. Necesita el servidor en el 5199.
import { chromium } from 'playwright-core'; import { homedir } from 'node:os'; import { join } from 'node:path';
const [circ, pre, ...r] = process.argv.slice(2), cel = r.includes('--celular'), cal = r.includes('--calidad') ? r[r.indexOf('--calidad') + 1] : 'medio';
const nav = await chromium.launch({ executablePath: join(homedir(), '.cache/ms-playwright/chromium-1259/chrome-linux64/chrome'), args: ['--headless=new', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
try {
  const c = await nav.newContext(cel ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } }), p = await c.newPage(), err = []; p.on('pageerror', (e) => err.push(String(e)));
  await p.goto(`http://localhost:5199/?correr&ia&calidad=${cal}&auto=naranju&circuito=${circ}`); await p.waitForFunction(() => window.__listo === true, null, { timeout: 100000 }); if (cel) await p.touchscreen.tap(420, 60);
  const ver = () => p.evaluate(() => { const L = window.__juego.partida.logica, j = L.jugador; return { o: !!L.ofertaDe(j, 2), a: !!L.armada(j), e: +j.energia.toFixed(2), s: j.e.s | 0, cine: document.body.classList.contains('cine') }; });
  await p.evaluate(() => { const L = window.__juego.partida.logica; window.__lleno = setInterval(() => { L.jugador.energia = 3; L.jugador.superUsada = false; for (const c of L.corredores) if (!c.jugador) c.energia = 0; }, 30); });
  const f = async (n) => { await p.screenshot({ path: `${pre}_${n}.jpg`, type: 'jpeg', quality: 82 }); console.log(n, JSON.stringify(await ver())); };
  const t0 = Date.now(); while (!(await ver()).o) { if (Date.now() - t0 > 150000) throw new Error('nunca se ofreció'); await p.waitForTimeout(80); } await f('0_antes'); await p.waitForTimeout(150); await f('1_antes'); await p.waitForTimeout(200); await f('1b_antes');
  await p.evaluate(() => clearInterval(window.__lleno)); if (cel) { const b = await p.locator('.t-sup, [class*=super]').evaluateAll((l) => l.filter((x) => x.offsetWidth).map((x) => { const q = x.getBoundingClientRect(); return [x.className, q.x + q.width / 2, q.y + q.height / 2]; })); console.log(JSON.stringify(b)); await p.evaluate(() => 0); const q = b.find((x) => /t-|boton|sup/.test(x[0])) ?? b[0]; await p.touchscreen.tap(q[1], q[2]); } else await p.keyboard.press('KeyQ');
  await f('2_apretado'); await p.waitForTimeout(350); await f('3_luego'); await p.waitForTimeout(900); await f('4_luego'); console.log(err.length ? err : 'sin errores');
} finally { await nav.close(); }

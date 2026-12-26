// Captura con GPU real. node herramientas/captura.mjs <url> <salida.png> [--ancho 1280] [--alto 720] [--espera ms] [--movil] [--medir]
//   [--paso "js" --espera2 ms ...]: cada --paso evalúa JS en la página, espera (--luego ms, 500 por defecto) y guarda salida-1.png, salida-2.png...
import { chromium } from 'playwright-core';
import { mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
const [url, salida, ...r] = process.argv.slice(2); const op = { ancho: 1280, alto: 720, espera: 800 }, pasos = [];
for (let i = 0; i < r.length; i++) { const k = r[i].slice(2); if (k === 'movil' || k === 'medir') op[k] = true; else if (k === 'paso') pasos.push({ js: r[++i], luego: 500 }); else if (k === 'luego') pasos.at(-1).luego = +r[++i]; else op[k] = +r[++i]; }
const candado = join(tmpdir(), 'rye-captura.lock'); const dormir = (ms) => new Promise((f) => setTimeout(f, ms));
const vivo = (p) => { try { process.kill(p, 0); return true; } catch { return false; } };
for (;;) { try { mkdirSync(candado); writeFileSync(join(candado, 'pid'), String(process.pid)); break; } catch { let p = 0; try { p = +readFileSync(join(candado, 'pid')); } catch {} if (p && !vivo(p)) rmSync(candado, { recursive: true, force: true }); else await dormir(400); } }
let nav; const soltar = () => rmSync(candado, { recursive: true, force: true });
const limite = setTimeout(async () => { console.error('LIMITE de 90 s'); await nav?.close().catch(() => {}); soltar(); process.exit(2); }, 90000);
try {
  nav = await chromium.launch({ executablePath: join(homedir(), '.cache/ms-playwright/chromium-1259/chrome-linux64/chrome'), args: ['--headless=new', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const c = await nav.newContext(op.movil ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: op.ancho, height: op.alto } });
  const p = await c.newPage(); let n = 0;
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && n++ < 15) console.log(`[${m.type()}]`, m.text().slice(0, 600)); }); p.on('pageerror', (e) => console.log('[excepcion]', String(e.stack || e).slice(0, 900)));
  const t0 = Date.now(); await p.goto(url, { waitUntil: 'load' });
  await p.waitForFunction(() => window.__listo === true, null, { timeout: 20000 }).catch(() => console.log('[aviso] __listo no llegó en 45 s'));
  console.log('listo en', Date.now() - t0, 'ms'); await dormir(op.espera); await p.screenshot({ path: salida });
  for (let i = 0; i < pasos.length; i++) { const v = await p.evaluate(pasos[i].js).catch((e) => 'ERROR ' + e); if (v !== undefined && typeof v !== 'object') console.log(`paso ${i + 1}:`, v); else if (v) console.log(`paso ${i + 1}:`, JSON.stringify(v).slice(0, 1500)); await dormir(pasos[i].luego); await p.screenshot({ path: salida.replace(/\.png$/, `-${i + 1}.png`) }); }
  if (op.medir) console.log('cuadros:', await p.evaluate(() => new Promise((f) => { const t = []; let u = performance.now(); const g = (a) => { t.push(a - u); u = a; t.length < 180 ? requestAnimationFrame(g) : (t.shift(), t.sort((x, y) => x - y), f({ mediana: +t[t.length >> 1].toFixed(1), p95: +t[(t.length * 0.95) | 0].toFixed(1), peor: +t.at(-1).toFixed(1) })); }; requestAnimationFrame(g); })));
} finally { clearTimeout(limite); await nav?.close().catch(() => {}); soltar(); }

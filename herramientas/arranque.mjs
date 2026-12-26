// Arranque de Rápido y Explosiones (lo llaman iniciar.sh e iniciar.bat). Opciones: --produccion  --sin-navegador
// Sin dependencias: tiene que poder correr antes de instalar nada.
import { spawn, spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readlinkSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const RAIZ = resolve(fileURLToPath(new URL('..', import.meta.url))), DIR = join(RAIZ, '.ejecucion'), REGISTRO = join(DIR, 'procesos.json');
const WIN = process.platform === 'win32', arg = new Set(process.argv.slice(2)), produccion = arg.has('--produccion'), navegador = !arg.has('--sin-navegador');
const PS = 8180, PF = 5180, dormir = (ms) => new Promise((f) => setTimeout(f, ms));
const decir = (t) => console.log(`\x1b[36m▸\x1b[0m ${t}`), bien = (t) => console.log(`\x1b[32m✔\x1b[0m ${t}`), mal = (t) => console.error(`\x1b[31m✖\x1b[0m ${t}`);
for (const a of arg) if (a !== '--produccion' && a !== '--sin-navegador') { mal(`Opción desconocida: ${a}. Se puede usar --produccion y --sin-navegador.`); process.exit(1); }
const [may, men] = process.versions.node.split('.').map(Number);
if (may < 22 || (may === 22 && men < 18)) { mal(`Hace falta Node 22.18 o más nuevo (tenés ${process.versions.node}).`); process.exit(1); }

// ---- procesos ----
const powershell = (c) => spawnSync('powershell', ['-NoProfile', '-Command', c], { encoding: 'utf8' }).stdout?.trim() ?? '';
const vivo = (pid) => { try { process.kill(pid, 0); if (process.platform === 'linux') return !/^\d+ \(.*\) Z/s.test(readFileSync(`/proc/${pid}/stat`, 'utf8')); return true; } catch { return false; } };
/** Datos de un proceso, para no confundirlo con otro que haya heredado el mismo número. */
function ficha(pid) {
  if (process.platform === 'linux') try {
    const st = readFileSync(`/proc/${pid}/stat`, 'utf8'), orden = readFileSync(`/proc/${pid}/cmdline`, 'utf8').replace(/\0/g, ' ').trim(); let cwd = ''; try { cwd = readlinkSync(`/proc/${pid}/cwd`); } catch { /* de otro usuario */ }
    return { inicio: st.slice(st.lastIndexOf(')') + 2).split(' ')[19], orden, cwd };
  } catch { return null; }
  if (WIN) { const [inicio, orden = ''] = powershell(`$p=Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}'; if($p){$p.CreationDate.Ticks; $p.CommandLine}`).split(/\r?\n/); return inicio ? { inicio, orden, cwd: '' } : null; }
  const o = spawnSync('ps', ['-o', 'lstart=,command=', '-p', String(pid)], { encoding: 'utf8' }).stdout?.trim(); return o ? { inicio: o.slice(0, 24), orden: o.slice(24), cwd: '' } : null;
}
const igual = (a, b) => (WIN ? a.toLowerCase().replaceAll('/', '\\').includes(b.toLowerCase()) : a.includes(b));
/** ¿Es un proceso de ESTE proyecto? Su orden nombra la carpeta, o corre desde ella con nuestros programas. */
const esNuestro = (f) => !!f && /servidor[\\/]index\.mjs|vite|arranque\.mjs/.test(f.orden) && (igual(f.orden, RAIZ) || f.cwd === RAIZ);
async function cerrar(pid) {
  if (!vivo(pid)) return;
  if (WIN) spawnSync('taskkill', ['/PID', String(pid), '/T', '/F']); else process.kill(pid, 'SIGTERM');
  for (let i = 0; i < 50 && vivo(pid); i++) await dormir(100);
  if (vivo(pid)) try { process.kill(pid, 'SIGKILL'); await dormir(200); } catch { /* se fue solo */ }
}
function quienEscucha(puerto) {
  if (process.platform === 'linux') { const o = spawnSync('ss', ['-ltnpH', `sport = :${puerto}`], { encoding: 'utf8' }).stdout ?? '', m = o.match(/pid=(\d+)/); if (m) return +m[1]; }
  if (WIN) return +powershell(`(Get-NetTCPConnection -State Listen -LocalPort ${puerto} -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess`) || 0;
  return +(spawnSync('lsof', ['-tiTCP:' + puerto, '-sTCP:LISTEN'], { encoding: 'utf8' }).stdout?.split('\n')[0] ?? 0) || 0;
}
const libreEn = (puerto, host) => new Promise((ok) => { const s = createServer(); s.once('error', (e) => ok(e.code !== 'EADDRINUSE' && e.code !== 'EACCES')); s.listen({ port: puerto, host, exclusive: true }, () => s.close(() => ok(true))); });
const libre = async (p) => (await libreEn(p, '::')) && (await libreEn(p, '0.0.0.0')) && (await libreEn(p, '127.0.0.1'));

async function limpiarAnterior() {
  let previo = {}; try { previo = JSON.parse(readFileSync(REGISTRO, 'utf8')); } catch { /* primera vez */ }
  let n = 0;
  for (const quien of ['lanzador', 'frontend', 'servidor']) { // primero el lanzador: él cierra a los suyos
    const p = previo[quien]; if (!p || p.pid === process.pid || !vivo(p.pid)) continue; const f = ficha(p.pid);
    if (f && f.inicio === p.inicio && esNuestro(f)) { await cerrar(p.pid); n++; }
  }
  rmSync(REGISTRO, { force: true });
  for (const p of produccion ? [PS] : [PS, PF]) {
    if (await libre(p)) continue;
    const pid = quienEscucha(p), f = pid ? ficha(pid) : null;
    if (esNuestro(f)) { await cerrar(pid); n++; for (let i = 0; i < 20 && !(await libre(p)); i++) await dormir(100); if (await libre(p)) continue; }
    mal(`El puerto ${p} lo está usando otro programa${pid ? ` (PID ${pid}${f ? `: ${f.orden.slice(0, 90)}` : ''})` : ''}.`); mal('No es de este juego, así que no lo toco. Cerralo y volvé a probar.'); process.exit(1);
  }
  bien(n ? 'Cerré lo que había quedado de la vez anterior.' : 'No había nada abierto de antes.');
}

// ---- hijos ----
const hijos = new Map(), registro = {}; let cerrando = false;
const anotar = (quien, pid) => { registro[quien] = { pid, inicio: ficha(pid)?.inicio ?? '' }; writeFileSync(REGISTRO, JSON.stringify(registro)); };
const cola = (quien) => { try { return readFileSync(join(DIR, `${quien}.log`), 'utf8').trim().split('\n').slice(-15).join('\n'); } catch { return ''; } };
function levantar(quien, args) {
  const log = openSync(join(DIR, `${quien}.log`), 'w'), h = spawn(process.execPath, args, { cwd: RAIZ, stdio: ['ignore', log, log], env: { ...process.env, PUERTO: String(PS), FORCE_COLOR: '0' }, windowsHide: true }); closeSync(log);
  hijos.set(quien, h); anotar(quien, h.pid);
  h.on('exit', (c) => { hijos.delete(quien); if (!cerrando) { mal(`Se cerró el ${quien} (código ${c}). Últimas líneas de .ejecucion/${quien}.log:`); console.error(cola(quien)); void terminar(1); } });
}
async function terminar(codigo) {
  if (cerrando) return; cerrando = true; if (hijos.size) decir('Cerrando todo...');
  await Promise.all([...hijos.values()].map((h) => cerrar(h.pid)));
  try { if (JSON.parse(readFileSync(REGISTRO, 'utf8')).lanzador?.pid === process.pid) rmSync(REGISTRO, { force: true }); } catch { /* ya no está */ }
  if (codigo === 0) bien('Listo, no quedó nada abierto.'); process.exit(codigo);
}
async function responde(url, segundos, sirve = (r) => r.ok) { for (const fin = Date.now() + segundos * 1000; Date.now() < fin && !cerrando; await dormir(150)) try { const r = await fetch(url, { signal: AbortSignal.timeout(2000) }); if (await sirve(r)) return true; } catch { /* todavía no */ } return false; }
function ipLocal() {
  const malas = /^(lo|docker|br-|veth|virbr|vmnet|tun|tap|wg|zt|tailscale)|virtual|vethernet/i, todas = Object.entries(networkInterfaces()).filter(([n]) => !malas.test(n)).flatMap(([, l]) => l).filter((d) => d.family === 'IPv4' && !d.internal && !d.address.startsWith('169.254.'));
  return (todas.find((d) => d.address.startsWith('192.168.')) ?? todas[0])?.address;
}
const npm = (a) => spawnSync(`npm ${a}`, { cwd: RAIZ, stdio: 'inherit', shell: true }).status === 0;

for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => void terminar(0));
console.log('\n  \x1b[1;31mRÁPIDO Y EXPLOSIONES\x1b[0m\n'); mkdirSync(DIR, { recursive: true });
await limpiarAnterior(); anotar('lanzador', process.pid);
if (!existsSync(join(RAIZ, 'node_modules', 'ws'))) { decir('Instalando dependencias (sólo la primera vez)...'); if (!npm('install --no-fund --no-audit')) { mal('No se pudieron instalar las dependencias. ¿Hay internet?'); await terminar(1); } }
if (produccion) { decir('Compilando el juego...'); if (!npm('run construir')) { mal('Falló la compilación.'); await terminar(1); } }
decir('Levantando el servidor...'); levantar('servidor', [join(RAIZ, 'servidor', 'index.mjs'), ...(produccion ? ['--produccion'] : [])]);
if (!(await responde(`http://127.0.0.1:${PS}/api/salud`, 15, async (r) => r.ok && (await r.json()).app === 'rapido-y-explosiones'))) { if (!cerrando) { mal('El servidor no respondió:'); console.error(cola('servidor')); } await terminar(1); await dormir(1e6); }
bien(`Servidor listo (puerto ${PS}).`); const puerto = produccion ? PS : PF;
if (!produccion) {
  decir('Levantando el juego...'); levantar('frontend', [join(RAIZ, 'node_modules', 'vite', 'bin', 'vite.js'), '--config', join(RAIZ, 'herramientas', 'vite.arranque.ts')]);
  if (!(await responde(`http://localhost:${PF}/`, 40))) { if (!cerrando) { mal('El juego no respondió:'); console.error(cola('frontend')); } await terminar(1); await dormir(1e6); }
  bien(`Juego listo (puerto ${PF}).`);
}
const url = `http://localhost:${puerto}/`, ip = ipLocal();
console.log(`\n  En esta computadora:   \x1b[1m${url}\x1b[0m`);
if (ip) console.log(`  Desde el celular:      \x1b[1mhttp://${ip}:${puerto}/\x1b[0m   (misma red wifi)\n                         Si no abre, permití el puerto ${puerto} en el cortafuegos.`);
console.log('\n  Ctrl+C para cerrar todo.\n');
if (navegador) { const [c, a] = WIN ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]]; const h = spawn(c, a, { stdio: 'ignore', detached: true }); h.on('error', () => decir(`Abrí ${url} en el navegador.`)); h.unref(); }

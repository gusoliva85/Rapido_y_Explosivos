// Servidor de Rápido y Explosiones: WebSocket en /ws, salud en /api/salud y, en producción, el juego compilado (dist/).
// node servidor/index.mjs [--produccion]   ·   PUERTO=8180 por defecto
// En internet (docs/PUBLICAR.md): PORT lo da el alojamiento · RYE_PROXY=1 si hay un intermediario adelante, para saber la IP de cada uno
//   RYE_TURN_ID y RYE_TURN_CLAVE: puente de Cloudflare para la voz de quien no puede conectarse directo (optativo)
//   RYE_ORIGENES=https://mi-juego.vercel.app,https://mi-juego-*.vercel.app  páginas que pueden usar este servidor (vacío = cualquiera) · RYE_MAX_SALAS · RYE_SALAS_POR_IP
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { WebSocketServer } from 'ws';
import { Casa, Jugador, REGLAS, ahora, limpiarNombre } from './salas.mjs';
import { crearEstaticos } from './estaticos.mjs';
import { VERSION, TIPO_ESTADOS } from '../cliente/src/red/codec.ts';

const PUERTO = Number(process.env.PUERTO || process.env.PORT) || 8180, dist = fileURLToPath(new URL('../dist/', import.meta.url));
const produccion = process.argv.includes('--produccion') || process.env.NODE_ENV === 'production';
const casa = new Casa(), servir = produccion ? crearEstaticos(dist) : null, porIP = new Map();
const MAX_BYTES = 8192 /* la presentación de la voz entre dos navegadores pasa los 4 KB */, MAX_CONEXIONES = () => REGLAS.maxSalas * 8 + 200;
const ORIGENES = (process.env.RYE_ORIGENES ?? '').split(',').map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean).map((o) => new RegExp(`^${o.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '[a-z0-9-]*')}$`, 'i'));
const PROXY = process.env.RYE_PROXY === '1', deCasa = (ip) => /^(::1|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|f[cd])/i.test(ip);
const ipDe = (req) => { const c = PROXY ? req.headers['cf-connecting-ip'] ?? String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() : ''; return (c || req.socket.remoteAddress || '?').replace(/^::ffff:/, ''); };

const http = createServer((req, res) => {
  res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('referrer-policy', 'no-referrer');
  const ruta = (req.url ?? '/').split('?')[0];
  if (ruta === '/api/salud') { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); return res.end(JSON.stringify({ ok: true, app: 'rapido-y-explosiones', version: VERSION, pid: process.pid, produccion, salas: casa.salas.size, conexiones: wss.clients.size })); }
  // las salas prendidas, para la pantalla Online. La puede pedir cualquier página: no dice ningún código privado
  if (ruta === '/api/salas') { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*' }); return res.end(JSON.stringify(casa.tablero())); }
  // para invitar a alguien de la misma casa: sólo se le contesta a quien está en esta máquina
  if (ruta === '/api/direcciones') {
    const deAca = /^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress ?? '') && !req.headers['x-forwarded-for'], malas = /^(lo|docker|br-|veth|virbr|vmnet|tun|tap|wg|zt|tailscale)|virtual|vethernet/i;
    const ips = deAca ? Object.entries(networkInterfaces()).filter(([n]) => !malas.test(n)).flatMap(([, l]) => l).filter((d) => d.family === 'IPv4' && !d.internal && !d.address.startsWith('169.254.')).map((d) => d.address).sort((a, b) => +b.startsWith('192.168.') - +a.startsWith('192.168.')) : [];
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); return res.end(JSON.stringify({ ips }));
  }
  if (servir && !ruta.startsWith('/api/')) return void servir(req, res);
  res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('No encontrado');
});
http.headersTimeout = 10000; http.requestTimeout = 30000;

const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_BYTES, perMessageDeflate: false });
http.on('upgrade', (req, socket, cabeza) => {
  socket.on('error', () => {});
  const ip = ipDe(req), origen = req.headers.origin;
  if (ORIGENES.length && !(origen && ORIGENES.some((o) => o.test(origen)))) return void socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
  if (wss.clients.size >= MAX_CONEXIONES()) return void socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');
  if ((req.url ?? '').split('?')[0] !== '/ws' || (porIP.get(ip) ?? 0) >= REGLAS.conexionesPorIP) return void socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
  wss.handleUpgrade(req, socket, cabeza, (ws) => { porIP.set(ip, (porIP.get(ip) ?? 0) + 1); ws.once('close', () => { const n = porIP.get(ip) - 1; if (n > 0) porIP.set(ip, n); else porIP.delete(ip); }); conectar(ws, req, deCasa(ip) ? null : ip); });
});

/** Cubo de fichas: `ritmo` por segundo con ráfaga. */
const cubo = (ritmo, rafaga) => { let f = rafaga, t = performance.now(); return () => { const h = performance.now(); f = Math.min(rafaga, f + ((h - t) / 1000) * ritmo); t = h; return f >= 1 ? (f--, true) : false; }; };

function conectar(ws, req, ip) {
  req.socket.setNoDelay(true);
  let j = null, faltas = 0; const texto = cubo(20, 40), binario = cubo(30, 45);
  const falta = (peso = 1) => { faltas += peso; if (faltas >= 60) ws.close(1008, 'demasiados mensajes invalidos'); };
  const limite = setTimeout(() => { if (!j) ws.close(1008, 'sin saludo'); }, 5000);
  ws.vivo = true; ws.on('pong', () => { ws.vivo = true; }); ws.on('error', () => {});
  ws.on('message', (datos, esBinario) => {
    try {
      if (esBinario) { if (!binario()) return falta(0.2); if (!j?.sala || !Buffer.isBuffer(datos) || datos[0] !== TIPO_ESTADOS) return falta(); if (!j.sala.recibirEstados(j, datos) && j.sala.estado === 'carrera') falta(); return; }
      if (!texto()) return falta(0.5);
      let m; try { m = JSON.parse(datos.toString('utf8')); } catch { return falta(); }
      if (m === null || typeof m !== 'object' || typeof m.tipo !== 'string') return falta();
      if (m.tipo === 'ping') return void ws.send(JSON.stringify({ tipo: 'pong', t: typeof m.t === 'number' ? m.t : 0, s: ahora() }));
      if (m.tipo === 'hola') {
        if (j) return falta();
        if (m.version !== VERSION) { ws.send(JSON.stringify({ tipo: 'error', codigo: 'version_distinta' })); return ws.close(1008, 'version'); }
        const viejo = typeof m.token === 'string' ? casa.porToken.get(m.token) : null;
        if (viejo?.sala) { j = viejo; const w = j.ws; j.ws = ws; if (w) w.close(4001, 'reemplazada'); } else { j = new Jugador(ws, limpiarNombre(m.nombre), ip); casa.porToken.set(j.token, j); }
        clearTimeout(limite);
        j.enviar({ tipo: 'bienvenida', id: j.id, token: j.token, nombre: j.nombre, reanudado: j === viejo, s: ahora() });
        if (j === viejo) j.sala.volver(j); return;
      }
      if (!j) return falta(5);
      casa.mensaje(j, m);
    } catch (e) { console.error('[mensaje]', e); falta(10); }
  });
  ws.on('close', () => { clearTimeout(limite); if (!j || j.ws !== ws) return; if (j.sala) j.sala.caer(j); else { j.ws = null; casa.olvidar(j); } });
}
// conexiones muertas (celular que perdió la señal): se detectan en 5 a 10 s
const latido = setInterval(() => { for (const w of wss.clients) { if (!w.vivo) { w.terminate(); continue; } w.vivo = false; w.ping(); } }, 5000);

http.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `El puerto ${PUERTO} está ocupado por otro programa.` : e); process.exit(1); });
http.listen(PUERTO, () => { console.log(`[servidor] listo en http://localhost:${PUERTO}${produccion ? ' (producción)' : ''}`); if (produccion && !existsSync(dist + 'index.html')) console.warn('[servidor] falta dist/: compilá con npm run construir'); });
const apagar = () => { clearInterval(latido); casa.detener(); for (const w of wss.clients) w.close(1001, 'servidor apagado'); http.close(); setTimeout(() => process.exit(0), 300); };
process.on('SIGINT', apagar); process.on('SIGTERM', apagar); process.on('SIGHUP', apagar);

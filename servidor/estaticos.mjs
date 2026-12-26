// Sirve dist/ en producción: compresión en memoria, tipos MIME, ETag y sin salirse nunca de la carpeta.
import { realpath, stat, readFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { brotliCompress, gzip, constants } from 'node:zlib';
import { promisify } from 'node:util';
import { extname, join, sep } from 'node:path';

const br = promisify(brotliCompress), gz = promisify(gzip);
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.ktx2': 'image/ktx2', '.hdr': 'application/octet-stream', '.wasm': 'application/wasm',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.map': 'application/json; charset=utf-8',
};
const COMPRIMIR = new Set(['.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.svg', '.txt', '.glb', '.gltf', '.bin', '.wasm', '.hdr', '.ttf', '.map']);
const TOPE = 8 * 1024 * 1024, TOPE_CACHE = 96 * 1024 * 1024;

export function crearEstaticos(carpeta) {
  const cache = new Map(); let ocupado = 0, raiz = null;
  async function ubicar(ruta) {
    raiz ??= await realpath(carpeta);
    const real = await realpath(join(raiz, ruta)); // resuelve .. y enlaces simbólicos
    if (real !== raiz && !real.startsWith(raiz + sep)) throw Object.assign(new Error('fuera'), { fuera: true });
    const s = await stat(real);
    return s.isDirectory() ? ubicar(join(ruta, 'index.html')) : { real, s };
  }
  return async function servir(req, res) {
    const cortar = (codigo, texto) => { res.writeHead(codigo, { 'content-type': 'text/plain; charset=utf-8' }); res.end(req.method === 'HEAD' ? undefined : texto); };
    if (req.method !== 'GET' && req.method !== 'HEAD') return cortar(405, 'Método no permitido');
    let ruta;
    try { ruta = decodeURIComponent(req.url.split(/[?#]/)[0]); } catch { return cortar(400, 'Pedido inválido'); }
    if (ruta.includes('\0') || ruta.includes('\\') || ruta.split('/').some((p) => p.startsWith('.') && p !== '.well-known')) return cortar(403, 'Prohibido');
    let hallado;
    try { hallado = await ubicar(ruta); } catch (e) {
      if (e.fuera) return cortar(403, 'Prohibido');
      if (extname(ruta)) return cortar(404, 'No encontrado');
      try { hallado = await ubicar('/index.html'); } catch { return cortar(404, 'Falta compilar el juego: ./iniciar.sh --produccion'); }
    }
    try {
      const { real, s } = hallado, ext = extname(real).toLowerCase(), etag = `"${s.size.toString(36)}-${Math.round(s.mtimeMs).toString(36)}"`;
      const cab = { 'content-type': MIME[ext] ?? 'application/octet-stream', etag, vary: 'accept-encoding',
        // sólo lo que Vite marca con huella puede quedar guardado para siempre
        'cache-control': /[\\/]assets[\\/].+-[\w-]{8,}\.\w+$/.test(real) ? 'public, max-age=31536000, immutable' : 'no-cache' };
      if (req.headers['if-none-match'] === etag) { res.writeHead(304, cab); return res.end(); }
      const acepta = String(req.headers['accept-encoding'] ?? ''), modo = !COMPRIMIR.has(ext) || s.size > TOPE || s.size < 512 ? '' : /\bbr\b/.test(acepta) ? 'br' : /\bgzip\b/.test(acepta) ? 'gzip' : '';
      if (modo) {
        const clave = modo + real + etag; let p = cache.get(clave);
        if (!p) {
          p = readFile(real).then((b) => (modo === 'br' ? br(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }) : gz(b, { level: 6 })));
          cache.set(clave, p); p.then((b) => { ocupado += b.length; while (ocupado > TOPE_CACHE && cache.size > 1) { const [k, v] = cache.entries().next().value; cache.delete(k); v.then((x) => { ocupado -= x.length; }); } }, () => cache.delete(clave));
        }
        const b = await p; res.writeHead(200, { ...cab, 'content-encoding': modo, 'content-length': b.length });
        return res.end(req.method === 'HEAD' ? undefined : b);
      }
      res.writeHead(200, { ...cab, 'content-length': s.size });
      if (req.method === 'HEAD') return res.end();
      createReadStream(real).on('error', () => res.destroy()).pipe(res);
    } catch { if (!res.headersSent) cortar(500, 'Error interno'); else res.destroy(); }
  };
}

import { defineConfig } from 'vite';
import { readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const publica = fileURLToPath(new URL('./public', import.meta.url)), salida = fileURLToPath(new URL('../dist/recursos.json', import.meta.url));
// SIN_HMR=1: servidor compartido para capturas automáticas (sin recargas al editar).
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  publicDir: 'public',
  // lista de recursos para que el service worker complete lo que falta y se pueda jugar sin red (la música se guarda al usarla)
  plugins: [{ name: 'recursos', apply: 'build', closeBundle() { const l = readdirSync(publica, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${f.parentPath}/${f.name}`.replaceAll('\\', '/').slice(publica.length)); writeFileSync(salida, JSON.stringify(l.filter((u) => !/^\/(musica\/|sw\.js|.*\.txt$)/.test(u)))); } }],
  server: { host: true, port: 5180, strictPort: true, hmr: process.env.SIN_HMR ? false : undefined, proxy: { '/ws': { target: 'ws://localhost:8180', ws: true }, '/api': 'http://localhost:8180' } },
  build: { outDir: '../dist', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 3000 },
});

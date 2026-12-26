// Compila y corre la simulación y guarda los atlas en cliente/public/texturas/efectos/. node herramientas/humo/hornear.mjs [carpeta con .raw ya hechos]
import { execFileSync } from 'node:child_process'; import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url'; import sharp from 'sharp';
const aca = dirname(fileURLToPath(import.meta.url)), sal = join(aca, '../../cliente/public/texturas/efectos'); mkdirSync(sal, { recursive: true });
let dir = process.argv[2];
if (!dir) { dir = mkdtempSync(join(tmpdir(), 'humo-')); execFileSync('gcc', ['-O3', '-march=native', '-ffast-math', '-fopenmp', join(aca, 'simular.c'), '-o', join(dir, 'simular'), '-lm']); for (const t of ['fuego', 'humo']) execFileSync(join(dir, 'simular'), [t, dir, '160'], { stdio: 'inherit' }); }
const meta = {};
for (const t of ['fuego', 'humo']) { meta[t] = JSON.parse(readFileSync(join(dir, t + '.json')));
  for (const c of ['luz', 'dat']) for (const n of [1536, 1024]) { const f = join(sal, `${t}_${c}_${n}.webp`); const i = await sharp(readFileSync(join(dir, `${t}_${c}.raw`)), { raw: { width: 2048, height: 2048, channels: 3 } }).resize(n, n, { kernel: 'lanczos3' }).webp({ quality: 88, smartSubsample: true, effort: 6 }).toFile(f); console.log(f, (i.size / 1024) | 0, 'KB'); } }
writeFileSync(join(aca, '../../cliente/src/efectos/curvas.json'), JSON.stringify(meta));

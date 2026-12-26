// Fabrica todos los sonidos en Node y los mide: node herramientas/prueba-audio.mjs [carpeta para los WAV]
import { writeFileSync } from 'node:fs';
import { fabricar } from '../cliente/src/audio/taller.ts';
import { RECETAS, BUCLES } from '../cliente/src/audio/efectos.ts';
import { PERFILES } from '../cliente/src/audio/motores.ts';
import { FS, pico, rms } from '../cliente/src/audio/dsp.ts';
const carpeta = process.argv[2]; let mal = 0, bytes = 0, total = 0;
export function wav(ch) { const n = ch[0].length, k = ch.length, b = Buffer.alloc(44 + n * k * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * k * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(k, 22); b.writeUInt32LE(FS, 24); b.writeUInt32LE(FS * k * 2, 28); b.writeUInt16LE(k * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * k * 2, 40); let o = 44; for (let i = 0; i < n; i++) for (const c of ch) { b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(c[i] * 32767))), o); o += 2; } return b; }
const db = (x) => (20 * Math.log10(Math.max(1e-6, x))).toFixed(1).padStart(6);
/** Costura del bucle: el salto en la unión comparado con los saltos normales. */
const costura = (x) => { let m = 0; for (let i = 1; i < x.length; i++) m = Math.max(m, Math.abs(x[i] - x[i - 1])); return Math.abs(x[0] - x.at(-1)) / m; };
const claves = [...Object.keys(RECETAS).map((k) => `efecto:${k}`), ...Object.keys(BUCLES).map((k) => `bucle:${k}`), ...Object.keys(PERFILES).map((k) => `motor:${k}:j`)];
for (const clave of claves) {
  const t = performance.now(), ms = [...fabricar(clave)], dt = performance.now() - t; total += dt; const notas = [];
  ms.forEach((m, i) => { const todo = m.canales, p = Math.max(...todo.map(pico)); bytes += todo.reduce((a, c) => a + c.byteLength, 0);
    if (todo.some((c) => c.some((v) => !Number.isFinite(v)))) notas.push(`#${i} NaN`); if (p > 1) notas.push(`#${i} recorta ${p.toFixed(2)}`); if (p < 0.05) notas.push(`#${i} casi mudo`);
    if (m.bucle) { for (const c of todo) if (costura(c) > 1.05) notas.push(`#${i} costura ${costura(c).toFixed(2)}`); } else for (const c of todo) if (Math.abs(c[0]) > 0.02 || Math.abs(c.at(-1)) > 0.002) notas.push(`#${i} clic en el borde`);
    if (carpeta) writeFileSync(`${carpeta}/${clave.replaceAll(':', '_')}${ms.length > 1 ? `_${i}` : ''}.wav`, wav(todo)); });
  const c = ms[0].canales[0]; if (notas.length) mal++;
  console.log(`${notas.length ? 'MAL' : 'ok '} ${clave.padEnd(26)} ${String(ms.length).padStart(2)}× ${(c.length / FS).toFixed(2)} s  pico ${db(pico(c))} dB  rms ${db(rms(c))} dB  ${dt.toFixed(0).padStart(5)} ms  ${notas.join(', ')}`);
}
console.log(`\n${mal} con problemas · ${(bytes / 1048576).toFixed(1)} MB en total · ${(total / 1000).toFixed(1)} s de cálculo`); process.exitCode = mal ? 1 : 0;

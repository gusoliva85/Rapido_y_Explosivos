// Íconos de la PWA desde un SVG propio: node herramientas/iconos.mjs -> cliente/public/iconos/
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { COLOR as C, entintarAuto, estallido, obelisco } from './lamina.mjs';
const dir = fileURLToPath(new URL('../cliente/public/iconos/', import.meta.url)); mkdirSync(dir, { recursive: true });
const auto = await entintarAuto({ ancho: 1100, alto: 760, ojo: [0, 0.75, 6.2], mira: [0, 0.6, 0], fov: 19, luz: [0.35, 0.8, 0.6] });
const { data, info } = await sharp(auto).trim().png().toBuffer({ resolveWithObject: true });
/** esc: tamaño del dibujo dentro del lienzo (la versión recortable deja margen de seguridad) */
const icono = (esc, esquina, baja = 0) => {
  let r = ''; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, b = a + 0.2; r += `M256 250L${256 + Math.cos(a) * 700} ${250 + Math.sin(a) * 700}L${256 + Math.cos(b) * 700} ${250 + Math.sin(b) * 700}Z`; }
  const w = 372, h = (w * info.height) / info.width;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1024" height="1024" viewBox="0 0 512 512"><clipPath id="r"><rect width="512" height="512" rx="${esquina}"/></clipPath><g clip-path="url(#r)">
<rect width="512" height="512" fill="${C.rojo}"/><path d="${r}" fill="#ff5a26" opacity=".55"/>
<g transform="translate(256 ${256 + baja}) scale(${esc}) translate(-256 -256)">
<path d="${estallido(262, 268, 226, 13, 21, 0.62)}" fill="${C.tinta}"/><path d="${estallido(262, 268, 186, 13, 21, 0.62)}" fill="${C.naranja}"/><path d="${estallido(262, 280, 138, 11, 8, 0.64)}" fill="${C.oro}"/>
<g transform="translate(270 372) rotate(-13)"><path fill="${C.tinta}" d="M-37 12L-27 -330L0 -364L27 -330L37 12Z"/><g transform="scale(1.35 1)">${obelisco(346)}</g></g>
<path fill="${C.tinta}" d="M-200 452H712V712H-200Z"/>
<image x="${256 - w / 2}" y="${468 - h}" width="${w}" height="${h}" xlink:href="data:image/png;base64,${data.toString('base64')}"/></g></g></svg>`;
};
const lleno = icono(1, 0), redondo = icono(1, 96), recortable = icono(0.8, 0, 14), px = (svg, n, f) => sharp(Buffer.from(svg)).resize(n, n).png({ compressionLevel: 9, palette: true, quality: 95 }).toFile(dir + f);
await Promise.all([px(redondo, 48, 'icono-48.png'), px(redondo, 192, 'icono-192.png'), px(redondo, 512, 'icono-512.png'), px(recortable, 192, 'recortable-192.png'), px(recortable, 512, 'recortable-512.png'), px(lleno, 180, 'apple-180.png')]);
if (process.argv[2]) { // muestra de control
  const g = async (svg, n, x, y) => ({ input: await sharp(Buffer.from(svg)).resize(n, n).png().toBuffer(), left: x, top: y });
  await sharp({ create: { width: 1200, height: 560, channels: 3, background: '#445' } }).composite([await g(redondo, 512, 20, 20), await g(recortable, 400, 550, 20), await g(redondo, 192, 970, 20), await g(redondo, 96, 970, 230), await g(redondo, 48, 1080, 230)]).png().toFile(process.argv[2]);
}

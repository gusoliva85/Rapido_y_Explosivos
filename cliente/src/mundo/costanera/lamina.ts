// Lámina horneada del barrio, la playa vieja y el puerto (texturas/lugares/barrio.webp, la dibuja herramientas/lamina-barrio.mjs). Un solo material para todo.
import * as THREE from 'three';
import { materialMundo } from '../materiales';
import { Laminas, rec, type Zona } from '../nueve/ferro';
import type { Obra } from '../nueve/nueve';

const G = 224;
/** paños de pared de 3,2 x 2,8 m. Fila 0 ladrillo, 1 revoque, 2 ladrillo con columnas · columna 0 ciego, 1 con revoque, 2 ventana, 3 ventana y aire, 4 puerta, 5 puerta ventana, 6 ventanita y bajada, 7 portón */
export const pano = (fila: number, col: number): Zona => [col * 256, fila * G, 256, G];
/** locales: 0 persiana, 1 kiosco, 2 verdulería, 3 peluquería, 4 almacén, 5 carnicería cerrada, 6 salteñas, 7 gomería */
export const local = (i: number): Zona => [i * 256, 672, 256, G];
export const B = { chapa: [0, 896, 512, G], ventanal: [512, 896, 512, G], adentro: [1024, 896, 512, G], hormigon: [1536, 896, 512, G], techo: [0, 1696, 256, 176], losa: [256, 1696, 256, 176], ropa: [512, 1696, 512, 120], tierra: [1024, 1696, 256, 176], conte: [1280, 1696, 384, 176], puerta: [1664, 1696, 176, 176], baranda: [1840, 1696, 208, 176], casilla: [0, 1872, 512, 176] } satisfies Record<string, Zona>;
export const mural = (i: number): Zona => [(i % 4) * 512, 1120, 512, 256];
/** grafitis calados: 0..3 grandes (512 x 192), 4..11 firmas (256 x 128) */
export const grafiti = (i: number): Zona => (i < 4 ? [i * 512, 1376, 512, 192] : [(i - 4) * 256, 1568, 256, 128]);
export { rec };
export interface Barrio { mat: THREE.Material; /** se ve siempre */ todo: Laminas; /** sin sombra y sólo de cerca */ fino: Laminas; terminar(): (x: number, z: number) => void }
export function barrio(o: Obra): Barrio {
  const gris = new THREE.DataTexture(new Uint8Array([150, 108, 88, 255]), 1, 1); gris.needsUpdate = true; const tLam = { value: gris as THREE.Texture };
  void fetch(`${import.meta.env.BASE_URL}texturas/lugares/barrio${o.bajo ? '_1024' : ''}.webp`).then((r) => r.blob()).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then((im) => { const t = new THREE.Texture(im as unknown as HTMLImageElement); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = o.bajo ? 2 : 8; t.needsUpdate = true; tLam.value = t; gris.dispose(); }).catch((e) => console.warn('Costanera sin lámina', e));
  const mat = materialMundo({ ...o.U, tLam }, { clave: 'lamina_barrio', atributos: 'attribute vec2 aUv; attribute vec4 aLam; attribute vec4 aTin; varying vec2 vU; varying vec4 vL; varying vec4 vT;', vertice: 'vU=aUv; vL=aLam; vT=aTin;', pars: 'uniform sampler2D tLam; varying vec2 vU; varying vec4 vL; varying vec4 vT;',
    color: 'vec4 tx=texture2D(tLam,vU); if(tx.a<.3) discard; float lz=1.-smoothstep(.62,.9,tx.a); float mg=texture2D(tRuido,vMundo.xz*.07+vMundo.yy*.13).g; diffuseColor.rgb=tx.rgb*mix(vT.rgb,vec3(1.),lz*.85)*(.7+.6*mg); rug=mix(vL.z+(mg-.5)*.16,.16,lz); met=vL.w*(1.-lz); emi=diffuseColor.rgb*vL.y+vec3(1.,.62,.28)*lz*vL.x*2.*uFarol*(.12+1.7*dot(tx.rgb,vec3(.33)));' }, {}, o.bajo);
  const todo = new Laminas(220), fino = new Laminas(110);
  return { mat, todo, fino, terminar() { todo.construir(mat, o.grupo, 'solido_barrio_', !o.bajo); fino.construir(mat, o.grupo, 'barriofino_', false); return (x, z) => { const al = o.bajo ? 90 : 190; for (const m of fino.mallas) { const b = m.geometry.boundingSphere!; m.visible = Math.hypot(b.center.x - x, b.center.z - z) < al + b.radius * 0.7; } if (o.bajo) for (const m of todo.mallas) { const b = m.geometry.boundingSphere!; m.visible = Math.hypot(b.center.x - x, b.center.z - z) < 300 + b.radius; } }; } };
}
/** tinte del paño (1 = tal cual la lámina) */
export const tin = (r: number, g = r, b = r): [number, number, number] => [r, g, b];

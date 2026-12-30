import * as THREE from 'three';
import type { Contexto } from '../nucleo/tipos';
import type { Pista } from '../nucleo/pista';
import { areaP, dentro, Sectores, type Mat, type RGB } from './geo';
import { materialMundo, type Uniformes } from './materiales';
import { enCorredor, NEGRO } from './calzada';
import { huecosBajo, SECO } from './bajo';
import { huecoCrater, huecosSubte } from './nueve/subte';
import { huecosPacifico } from './nueve/pacifico';
import { piso, Relieve } from './recorrido';
import { costanera, madero, nueve, Z } from './zona';

export interface Dique { n: string; p: number[]; /** orilla natural: laguna y río */ v?: number; /** tierra adentro de un lago (anillo al revés) */ isla?: number }
export interface Mapa { edificios: { p: number[]; h: number; m: number; e: number; s: number; c: number; d: number; k?: string; t?: RGB }[]; diques: Dique[]; calles: { p: number[]; a: number; u: number }[]; sendas: number[][]; verdes: { t: string; p: number[] }[]; arboles: number[]; /** vías de tren reales, sólo donde hay playa ferroviaria */ vias?: number[][] }
export const NIVEL_AGUA = -2.5, /** en la Costanera los lagos se ven desde el auto */ NIVEL_LAGOS = -1.15, nivelAgua = () => (costanera() ? NIVEL_LAGOS : NIVEL_AGUA);

/** Corre la costa para que ningún corredor en tierra quede sobre el agua (la costanera va pegada al dique). */
/** en los datos la Reserva no figura como verde: contorno a mano entre la laguna y el río */
export const RESERVA = [500, -300, 1300, -300, 1300, 700, 1000, 860, 700, 830, 660, 760, 590, 700, 470, 200, 440, -60];
const CORTES = [-1254.5, -485, 284.5, 929.5];
export function ajustarDiques(m: Mapa, pista: Pista): Dique[] {
  const cortesZ = CORTES, R = pista.rutas.filter((r) => r.id !== 'cubierta' && r.id !== 'bodega' && r.id !== 'bajo');
  return m.diques.map((d) => {
    if (d.v && !/Coipos/.test(d.n)) return areaP(d.p) < 0 ? { ...d, p: darVuelta(d.p) } : d;
    let p: number[] = []; for (let i = 0; i < d.p.length; i += 2) { const j = (i + 2) % d.p.length, l = Math.hypot(d.p[j] - d.p[i], d.p[j + 1] - d.p[i + 1]), n = Math.max(1, Math.ceil(l / (d.v ? 9 : 6))); for (let k = 0; k < n; k++) { const x = d.p[i] + ((d.p[j] - d.p[i]) * k) / n, z = d.p[i + 1] + ((d.p[j + 1] - d.p[i + 1]) * k) / n, o = d.v ? (Math.sin(x * 0.05 + z * 0.037) + Math.sin(z * 0.11 - x * 0.02) * 0.6) * 5 : 0; p.push(x + o, z + o * 0.3); } }
    for (const r of R) for (let i = 0; i < p.length; i += 2) if (enCorredor(r, p[i], p[i + 1], 3.6)) { let b = 0, q = 1e9; for (let k = 0; k < r.n; k++) { const e = (r.x[k] - p[i]) ** 2 + (r.z[k] - p[i + 1]) ** 2; if (e < q) { q = e; b = k; } } if (r.y[b] > 0.4) continue; const w = r.ancho[b] / 2 + 3.7; p[i] = r.x[b] + r.tz[b] * w; p[i + 1] = r.z[b] - r.tx[b] * w; if (!dentro(d.p, p[i], p[i + 1])) { p[i] = r.x[b] - r.tz[b] * w; p[i + 1] = r.z[b] + r.tx[b] * w; } }
    const cz = p.filter((_, i) => i % 2).reduce((a, b) => a + b, 0) / (p.length / 2);
    if (!d.v) for (const z of cortesZ) { const s = cz > z ? 1 : -1, c = s * z + 0.6, o: number[] = []; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, a = s * p[i + 1] - c, b = s * p[j + 1] - c; if (a >= 0) o.push(p[i], p[i + 1]); if (a >= 0 !== b >= 0) { const t = a / (a - b); o.push(p[i] + (p[j] - p[i]) * t, p[i + 1] + (p[j + 1] - p[i + 1]) * t); } } p = o; }
    const q: number[] = []; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; if (Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1]) > 0.05) q.push(p[i], p[i + 1]); }
    return { ...d, p: areaP(q) < 0 ? darVuelta(q) : q };
  });
}

const darVuelta = (p: number[]) => { const o: number[] = []; for (let i = p.length - 2; i >= 0; i -= 2) o.push(p[i], p[i + 1]); return o; };
function pintarPlano(m: Mapa, diques: { p: number[] }[], pista: Pista, W: number) {
  const [x0, z0, x1, z1] = Z.plano, k = W / (x1 - x0), H = Math.round((z1 - z0) * k), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, X = (x: number) => (x - x0) * k, ZZ = (z: number) => (z - z0) * k;
  const pol = (p: number[], cerrar = true) => { g.beginPath(); g.moveTo(X(p[0]), ZZ(p[1])); for (let i = 2; i < p.length; i += 2) g.lineTo(X(p[i]), ZZ(p[i + 1])); if (cerrar) g.closePath(); };
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round'; g.globalCompositeOperation = 'source-over'; // R = calle, G = pasto, B = oclusión de edificios + adoquín de dique
  g.fillStyle = '#0f0'; for (const v of m.verdes) { pol(v.p); g.fill(); }
  g.strokeStyle = '#000'; for (const s of m.sendas) { g.lineWidth = 2.6 * k; pol(s, false); g.stroke(); }
  g.lineWidth = 4 * k; g.strokeStyle = '#000'; for (const e of m.edificios) if (e.c) { pol(e.p); g.stroke(); }
  for (const a of m.calles) { g.strokeStyle = '#000'; g.lineWidth = (a.a + 5) * k; pol(a.p, false); g.stroke(); } for (const a of m.calles) { g.strokeStyle = '#f00'; g.lineWidth = a.a * k; pol(a.p, false); g.stroke(); }
  // el corredor manda: la vereda de la pista tapa lo que cruce
  for (const r of pista.rutas) { if (r.id === 'bajo' || r.id === 'subte') continue; g.strokeStyle = '#000'; g.lineCap = 'butt'; g.beginPath(); for (let i = 0; i <= r.n; i++) { const q = r.cerrada ? i % r.n : Math.min(i, r.n - 1); if (piso(pista, r, q) === 4) g.moveTo(X(r.x[q]), ZZ(r.z[q])); else g.lineTo(X(r.x[q]), ZZ(r.z[q])); } g.lineWidth = (Math.min(...r.ancho) + 3) * k; g.stroke(); }
  // oclusión: silueta de edificios difuminada, en el canal azul
  const e8 = document.createElement('canvas'), q = 4; e8.width = W / q; e8.height = H / q; const h = e8.getContext('2d')!; h.fillStyle = '#000'; h.fillRect(0, 0, e8.width, e8.height); h.scale(1 / q, 1 / q);
  const pin = (w: number, al: number) => { h.strokeStyle = h.fillStyle = `rgba(0,0,255,${al})`; h.lineWidth = w * k; h.lineJoin = 'round'; for (const e of m.edificios) { h.beginPath(); h.moveTo(X(e.p[0]), ZZ(e.p[1])); for (let i = 2; i < e.p.length; i += 2) h.lineTo(X(e.p[i]), ZZ(e.p[i + 1])); h.closePath(); h.fill(); h.stroke(); } }; pin(7, 0.25); pin(4.5, 0.3); pin(2.2, 0.4);
  g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; g.drawImage(e8, 0, 0, W, H);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t;
}
/** Mapa de luz de faroles: manchas aditivas en planta, lo muestrean todos los materiales del mundo */
export function pintarLuces(faroles: number[], W: number) { const [x0, z0, x1, z1] = Z.plano, k = W / (x1 - x0), c = document.createElement('canvas'); c.width = W; c.height = Math.round((z1 - z0) * k); const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < faroles.length; i += 3) { const x = (faroles[i] - x0) * k, z = (faroles[i + 1] - z0) * k, r = faroles[i + 2] * k, q = g.createRadialGradient(x, z, 0, x, z, r); q.addColorStop(0, 'rgba(255,255,255,.85)'); q.addColorStop(0.3, 'rgba(255,255,255,.42)'); q.addColorStop(0.65, 'rgba(255,255,255,.1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - r, z - r, r * 2, r * 2); } const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; return t; }

export function construirTerreno(ctx: Contexto, m: Mapa, diques: Dique[], pista: Pista, U: Uniformes, grupo: THREE.Object3D, solido: Sectores, relieve: Relieve) {
  const niv = ctx.calidad.nivel, W = Math.round((niv === 'bajo' ? 768 : niv === 'medio' ? 1280 : 2048) * (Z.detalle ?? 1)); U.tPlano.value = pintarPlano(m, diques, pista, W); U.uPlano.value.set(Z.plano[0], Z.plano[1], Z.plano[2] - Z.plano[0], Z.plano[3] - Z.plano[1]);
  const T = Z.suelo ?? 2600, RE = relieve, s = new THREE.Shape([new THREE.Vector2(-T, -T), new THREE.Vector2(T, -T), new THREE.Vector2(T, T), new THREE.Vector2(-T, T)]); const islas: THREE.Shape[] = []; for (const d of diques) { const v: THREE.Vector2[] = []; for (let i = 0; i < d.p.length; i += 2) v.push(new THREE.Vector2(d.p[i], d.p[i + 1])); if (d.isla) islas.push(new THREE.Shape(v)); else s.holes.push(new THREE.Path(v)); }
  for (const h of [...huecosBajo(pista), ...huecosSubte(pista), ...(nueve() ? huecosPacifico(pista) : [])]) { const v: THREE.Vector2[] = []; for (let i = 0; i < h.length; i += 2) v.push(new THREE.Vector2(h[i], h[i + 1])); s.holes.push(new THREE.Path(v)); }
  const g = new THREE.ShapeGeometry([s, ...islas]), po = g.attributes.position; const pos = new Float32Array(po.count * 3), nor = new Float32Array(po.count * 3); for (let i = 0; i < po.count; i++) { pos[i * 3] = po.getX(i); pos[i * 3 + 1] = -0.03; pos[i * 3 + 2] = po.getY(i); nor[i * 3 + 1] = 1; }
  const ix = Array.from(g.index!.array); for (let i = 0; i < ix.length; i += 3) { const a = ix[i], b = ix[i + 1], c = ix[i + 2], ar = (pos[b * 3] - pos[a * 3]) * (pos[c * 3 + 2] - pos[a * 3 + 2]) - (pos[b * 3 + 2] - pos[a * 3 + 2]) * (pos[c * 3] - pos[a * 3]); if (ar > 0) { ix[i + 1] = c; ix[i + 2] = b; } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setIndex(ix);
  const mat = materialMundo(U, { clave: 'suelo' + Z.id, color: `vec2 w=vMundo.xz; vec4 rA=texture2D(tRuido,w*.0057),rB=texture2D(tRuido,w*.043),rC=texture2D(tRuido,w*.29); float dist=length(vViewPosition); vec2 up=(w-uPlano.xy)/uPlano.zw; vec3 mk=texture2D(tPlano,up).rgb; vec2 fu=abs(up-.5); if(max(fu.x,fu.y)>.5) mk=vec3(0.,step(.5,rA.g+step(${madero() ? '1000.' : '99999.'},w.x)),0.);
float ca=smoothstep(.42,.58,mk.r+(rC.b-.5)*.06),pa=smoothstep(.35,.65,mk.g+(rC.b-.5)*.5)*(1.-ca); float ad=step(rA.r,.5);
vec2 uv=w*(ca>.5?.21:(pa>.5?.27:.36)); float capa=ca>.5?0.:(pa>.5?3.:(ad>.5?7.:1.)); vec2 dx=dFdx(w)*.3,dy=dFdy(w)*.3; vec3 a=textureGrad(tSup,vec3(uv,capa),dx,dy).rgb,nn=textureGrad(tSupN,vec3(uv,capa),dx,dy).rgb; vec3 c=a; rug=nn.b;
if(capa==0.){ c*=1.15; float cr=smoothstep(.03,0.,abs(texture2D(tRuido,w*.021).b-.5)); c*=1.-cr*.5; } else if(capa==3.){ float l=dot(a,vec3(.3,.6,.1)); c=mix(vec3(l)*vec3(.62,.85,.3),a*vec3(.62,.86,.42),.5)*(.6+.75*rB.g); rug=.95; c*=mix(vec3(1.),vec3(1.3,1.1,.75),smoothstep(.5,.75,rA.g)); } else { float l=dot(a,vec3(.3,.6,.1)); c=mix(vec3(l),a,.6)*vec3(1.05,1.02,.98); }
c*=.6+.7*rB.g; c*=.82+.36*rC.g; float hum=clamp(uHumedad*.7+(rB.g-.5)*.8,0.,1.)*(1.-pa); c*=mix(1.,.68,hum*.7); rug=mix(rug,rug*.6,hum); float ch=smoothstep(.65-.1*uHumedad,.73-.1*uHumedad,rA.g*.5+rB.r*.5)*step(.05,uHumedad)*(1.-pa); c*=1.-ch*.4; rug=mix(rug,mix(.06,.13,smoothstep(.7,1.,uFarol)),ch);
ocl=1.-mk.b*.75; c*=1.-mk.b*.3; diffuseColor.rgb=c*.9; vec2 nxy=(nn.xy*2.-1.)*(1.-ch*.95)*(1.-smoothstep(25.,90.,dist)); nM=normalize(vec3(nxy.x,1.,-nxy.y));` });
  mat.polygonOffset = true; mat.polygonOffsetFactor = 1; mat.polygonOffsetUnits = 4; const suelo = new THREE.Mesh(G, mat); suelo.receiveShadow = true; suelo.name = 'suelo'; suelo.renderOrder = 5; suelo.matrixAutoUpdate = false; grupo.add(suelo);
  // el suelo que tapa el cráter de Libertad hasta que la SÚPER lo hunde (`mundo.ts` lo saca)
  { const h = huecoCrater(pista); if (h) { const v: THREE.Vector2[] = []; for (let i = 0; i < h.length; i += 2) v.push(new THREE.Vector2(h[i], h[i + 1])); const f = new THREE.ShapeGeometry(new THREE.Shape(v)), q = f.attributes.position, p = new Float32Array(q.count * 3), n = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) { p[i * 3] = q.getX(i); p[i * 3 + 1] = -0.031; p[i * 3 + 2] = q.getY(i); n[i * 3 + 1] = 1; } const x = Array.from(f.index!.array); for (let i = 0; i < x.length; i += 3) { const [a, b, c] = [x[i], x[i + 1], x[i + 2]]; if ((p[b * 3] - p[a * 3]) * (p[c * 3 + 2] - p[a * 3 + 2]) - (p[b * 3 + 2] - p[a * 3 + 2]) * (p[c * 3] - p[a * 3]) > 0) { x[i + 1] = c; x[i + 2] = b; } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setIndex(x); const t = new THREE.Mesh(g, mat); t.receiveShadow = true; t.name = 'suelo_tapa'; t.renderOrder = 5; t.matrixAutoUpdate = false; grupo.add(t); } }
  // ---- lomas y médanos de la Reserva: la misma tierra, siguiendo la altura de la pista ----
  { const p: number[] = [], ix2: number[] = [], id = new Int32Array(RE.W * RE.H).fill(-1), v = (i: number, j: number) => { const k = j * RE.W + i; if (id[k] < 0) { id[k] = p.length / 3; p.push(Relieve.X0 + i * Relieve.P, RE.h[k], Relieve.Z0 + j * Relieve.P); } return id[k]; }; for (let j = 0; j < RE.H - 1; j++) for (let i = 0; i < RE.W - 1; i++) { const k = j * RE.W + i, H = RE.h; if (Math.max(H[k], H[k + 1], H[k + RE.W], H[k + RE.W + 1]) < -0.02) continue; const a = v(i, j), b = v(i, j + 1), c = v(i + 1, j + 1), d = v(i + 1, j); ix2.push(a, b, c, a, c, d); }
    if (ix2.length) { const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g2.setIndex(ix2); g2.computeVertexNormals(); g2.computeBoundingSphere(); const l = new THREE.Mesh(g2, mat); l.name = 'lomas'; l.receiveShadow = true; l.renderOrder = 4; l.matrixAutoUpdate = false; grupo.add(l); } }
  // ---- muros de dique ----
  const M: Mat = [0.8, 0, 0], PIE: RGB = [0.25, 0.225, 0.195], CAP: RGB = [0.4, 0.375, 0.335], BARRO: RGB = [0.16, 0.13, 0.07], MAD: RGB = [0.075, 0.05, 0.035];
  // donde una ruta de súper cruza el borde a nivel no hay cordón ni bolardos
  const pasa = (x: number, z: number, m: number) => pista.rutas.some((r, q) => { if (!q) return false; for (let i = 0; i < r.n; i++) if (Math.abs(r.y[i]) < 1 && Math.hypot(r.x[i] - x, r.z[i] - z) < r.ancho[i] / 2 + m) return true; return false; });
  for (const d of diques) for (let i = 0, k = 0; i < d.p.length; i += 2, k++) {
    const j = (i + 2) % d.p.length, ax = d.p[i], az = d.p[i + 1], bx = d.p[j], bz = d.p[j + 1], l = Math.hypot(bx - ax, bz - az); if (l < 0.1 || (madero() && (az < -1700 || az > 1500 || ax > 1900))) continue; const nx = -(bz - az) / l, nz = (bx - ax) / l, S = solido.en(ax, az); // normal hacia el agua (anillo positivo)
    if (d.v) { const h = (d.p.length + i - 2) % d.p.length, q = (j + 2) % d.p.length, nr = (a: number, b: number): [number, number] => { const x = d.p[b] - d.p[a], z = d.p[b + 1] - d.p[a + 1], m = Math.hypot(x, z) || 1; return [-z / m, x / m]; }, A = nr(h, j), B = nr(i, q); S.quad([ax + A[0] * 5, -2.75, az + A[1] * 5], [bx + B[0] * 5, -2.75, bz + B[1] * 5], [bx - B[0] * 2, -0.04, bz - B[1] * 2], [ax - A[0] * 2, -0.04, az - A[1] * 2], BARRO, [0.95, 0, 0, 0.8]); continue; }
    const puente = madero() && CORTES.some((z) => Math.abs(az - z) < 0.9 && Math.abs(bz - z) < 0.9) || pasa((ax + bx) / 2, (az + bz) / 2, l / 2);
    S.quad([ax, -4, az], [ax, 0, az], [bx, 0, bz], [bx, -4, bz], PIE, M); if (puente) continue;
    S.quad([ax + nx * 0.12, -0.42, az + nz * 0.12], [ax + nx * 0.12, 0.1, az + nz * 0.12], [bx + nx * 0.12, 0.1, bz + nz * 0.12], [bx + nx * 0.12, -0.42, bz + nz * 0.12], CAP, M); S.quad([ax + nx * 0.12, 0.1, az + nz * 0.12], [ax - nx * 0.7, 0.1, az - nz * 0.7], [bx - nx * 0.7, 0.1, bz - nz * 0.7], [bx + nx * 0.12, 0.1, bz + nz * 0.12], CAP, M); S.quad([bx - nx * 0.7, -0.05, bz - nz * 0.7], [bx - nx * 0.7, 0.1, bz - nz * 0.7], [ax - nx * 0.7, 0.1, az - nz * 0.7], [ax - nx * 0.7, -0.05, az - nz * 0.7], CAP, M);
    if (l > 3) { const r = Math.atan2(nx, nz); S.caja(ax + nx * 0.22, -3, az + nz * 0.22, 0.35, 2.7, 0.35, r, MAD, M); if (k % 3 === 0) { const x = ax - nx * 0.35, z = az - nz * 0.35; S.tubo([x, 0.1, z], [x, 0.5, z], 0.16, 0.13, 8, NEGRO, [0.5, 0.5, 0]); S.tubo([x, 0.5, z], [x, 0.62, z], 0.24, 0.2, 8, NEGRO, [0.5, 0.5, 0], true); } }
  }
  return suelo;
}

/** Agua: reflejo de un cubo capturado en el medio de cada dique, corregido por paralaje, y brillo del sol */
export class Agua {
  malla: THREE.Mesh; mat: THREE.ShaderMaterial; cubos: THREE.WebGLCubeRenderTarget[] = [];
  constructor(private ctx: Contexto, U: Uniformes, dirSol: THREE.Vector3) {
    this.mat = new THREE.ShaderMaterial({ fog: true, uniforms: { ...THREE.UniformsLib.fog, tRuido: U.tRuido, uTiempo: U.uTiempo, uSolC: U.uSolC, tSombraL: U.tSombraL, mSombraL: U.mSombraL, uSombraL: U.uSombraL, tLuz: U.tLuz, uPlano: U.uPlano, uFarol: U.uFarol, uColFarol: U.uColFarol, uVentana: U.uVentana, uHumedad: U.uHumedad, tCubo: { value: null }, tCubo2: { value: null }, tCubo3: { value: null }, tCubo4: { value: null }, uSol: { value: dirSol }, uProf: { value: new THREE.Color(0.028, 0.034, 0.024) }, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 } },
      vertexShader: `varying vec3 vMundo;\n#include <fog_pars_vertex>\nvoid main(){ vec4 mvPosition=modelViewMatrix*vec4(position,1.); vMundo=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
      fragmentShader: `#include <common>\n#include <fog_pars_fragment>\nuniform sampler2D tRuido,tSombraL,tLuz; uniform mat4 mSombraL; uniform vec4 uPlano; uniform samplerCube tCubo,tCubo2,tCubo3,tCubo4; uniform float uTiempo,uSombraL,uFarol; uniform vec3 uSolC,uSol,uProf,uColFarol; varying vec3 vMundo;
vec2 onda(vec2 p,float t){ vec2 a=texture2D(tRuido,p*.021+vec2(t*.006,t*.004)).gb+texture2D(tRuido,p*.053-vec2(t*.011,-t*.008)).gb+texture2D(tRuido,p.yx*.13+vec2(t*.017,t*.021)).gb*.7+texture2D(tRuido,p*.31+vec2(-t*.05,t*.035)).ba*.35; return a-vec2(1.52); }
void main(){ vec2 w=vMundo.xz; vec3 v=normalize(vMundo-cameraPosition); float dist=length(vMundo-cameraPosition); float ate=1./(1.+dist*.012); ${costanera() ? 'bool rio=!(w.x<-600.&&w.y>-450.); if(rio) ate=max(ate,.42);' : ''} vec2 o=onda(w,uTiempo)*vec2(.2,.2)*ate; vec3 n=normalize(vec3(o.x,1.,o.y)); vec3 r=reflect(v,n); r.y=abs(r.y)+.004; r=normalize(r);
 int zo=${madero() ? 'w.x>-20.||w.y>930.?2:w.y>285.?1:w.y>-486.?0:w.y>-1255.?3:2' : '2'}, zt=${madero() ? 'zo' : 'w.x>820.?1:w.x<-1700.?3:w.x<-450.&&w.y>60.?0:2'}; vec3 c0=vec3(-212.,-2.5,-100.),b0=vec3(-330.,-3.,-486.),b1=vec3(-92.,90.,286.); if(zo==1){ c0=vec3(-150.,-2.5,607.); b0=vec3(-260.,-3.,284.); b1=vec3(-38.,90.,930.); } else if(zo==3){ c0=vec3(-262.,-2.5,-860.); b0=vec3(-350.,-3.,-1255.); b1=vec3(-150.,90.,-486.); } else if(zo==2){ c0=vMundo; b0=vMundo-vec3(150.); b1=vMundo+vec3(150.); } vec3 q=max((b0-vMundo)/r,(b1-vMundo)/r); float tt=min(min(q.x,q.y),q.z); vec3 d=vMundo+r*tt-c0; float lod=1.+dist*.004; vec3 re=zt==0?textureLod(tCubo,d,lod).rgb:zt==1?textureLod(tCubo2,d,lod).rgb:zt==2?textureLod(tCubo3,d,lod).rgb:textureLod(tCubo4,d,lod).rgb;
 float fr=.03+.97*pow(1.-max(dot(-v,n),0.),5.); fr=min(fr*1.15,${costanera() ? '(rio?.5:.27)' : '.92'}); float so=1.; if(uSombraL>.5){ so=0.; for(int k=0;k<4;k++){ vec3 c=(mSombraL*vec4(vMundo+vec3(n.x*22.+float(k/2)*.7-.35,0.,n.z*22.+float(k-(k/2)*2)*.7-.35),1.)).xyz; so+=.25*step(c.z-.0014,texture2D(tSombraL,c.xy).r); } }
 vec3 agua=mix(uProf,vec3(.085,.055,.03),${madero() ? 'smoothstep(760.,1100.,w.x)*.8' : '.62'})${costanera() ? '*(rio?vec3(1.3,1.22,1.18)*(.5+1.*smoothstep(.3,.7,texture2D(tRuido,w*vec2(.0045,.0085)+uTiempo*.0016).g))*(.62+.76*smoothstep(.35,.65,texture2D(tRuido,w*vec2(.03,.055)+vec2(uTiempo*.011,-uTiempo*.007)).b)):vec3(.75,2.1,2.3))' : ''}*(uSolC*(.25+.5*so)*max(uSol.y,.1)+.35*re); vec3 col=mix(agua,re,fr); vec3 h=normalize(uSol-v); vec3 n2=normalize(vec3(o.x*1.6,1.,o.y*1.6)); float sp=pow(max(dot(n2,h),0.),420.)*18.+pow(max(dot(n2,h),0.),60.)*.35; col+=uSolC*sp*so*${costanera() ? '(rio?1.3:.55)' : '.55'}; vec2 ul=(w+n.xz*9.-uPlano.xy)/uPlano.zw; col+=uColFarol*texture2D(tLuz,ul).r*uFarol*.12;
 float esp=smoothstep(.62,.8,texture2D(tRuido,w*.09+uTiempo*.004).b)*smoothstep(.55,.7,texture2D(tRuido,w*.011).g); col+=esp*.012*uSolC; gl_FragColor=vec4(col,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}` });
    const caja = (x0: number, z0: number, x1: number, z1: number) => [new THREE.Vector2(x0, -z0), new THREE.Vector2(x1, -z0), new THREE.Vector2(x1, -z1), new THREE.Vector2(x0, -z1)], forma = new THREE.Shape(madero() ? caja(-900, -2600, 2700, 2600) : caja(...Z.mar!)); for (const q of madero() ? SECO : []) forma.holes.push(new THREE.Path(caja(...q))); const g = new THREE.ShapeGeometry(forma).rotateX(-Math.PI / 2).translate(0, nivelAgua(), 0); this.malla = new THREE.Mesh(g, this.mat); this.malla.name = 'agua'; this.malla.renderOrder = 50; this.malla.matrixAutoUpdate = false;
  }
  capturar(grupo: THREE.Object3D) { const n = this.ctx.calidad.nivel === 'bajo' ? 128 : 256, esc = this.ctx.escena; this.malla.visible = false; const padre = grupo.parent; if (!padre) esc.add(grupo);
    for (const [i, p] of (Z.cubos ?? [[-212, -2.4, -100], [-150, -2.4, 607], [440, -2.4, 60], [-262, -2.4, -860]]).entries()) { const rt = new THREE.WebGLCubeRenderTarget(n, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(0.5, 1800, rt); c.position.set(p[0], p[1] + 0.3, p[2]); const tm = this.ctx.render.toneMapping, au = this.ctx.render.shadowMap.autoUpdate; this.ctx.render.toneMapping = THREE.NoToneMapping; c.update(this.ctx.render, esc); this.ctx.render.toneMapping = tm; this.ctx.render.shadowMap.autoUpdate = au; this.mat.uniforms[i ? 'tCubo' + (i + 1) : 'tCubo'].value = rt.texture; this.cubos.push(rt); }
    if (!padre) esc.remove(grupo); this.malla.visible = true; }
  liberar() { this.cubos.forEach((c) => c.dispose()); this.mat.dispose(); this.malla.geometry.dispose(); }
}

// Partículas. Volumen: humo y fuego con cuadros horneados de una simulación de fluidos real (herramientas/humo),
// iluminados según la posición del sol. Chispas: balísticas, resueltas enteras en la GPU.
import * as THREE from 'three';
import type { Calidad, Contexto } from '../nucleo/tipos';
import type { Capas } from './capas';
import curvas from './curvas.json';
import { lim, tramo } from './azar';
import type { Corredor } from './corredor';

// POLVO: humo achatado que rueda al ras. AGUA: gotas y cortinas estiradas. ESPUMA: encaje acostado sobre el agua
export const FUEGO = 0, HUMO = 1, BRILLO = 2, POLVO = 3, AGUA = 4, ESPUMA = 5;
const CAPA = [0, 1, 2, 1, 3, 4];
const LADO = 8, CUADROS = 64;

async function cargarImagen(url: string) {
  const b = await (await fetch(url)).blob();
  return createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}
/** Une los atlas de fuego y humo en una textura de dos capas. */
async function texturaCapas(canal: string, n: number, aniso: number) {
  const lienzo = document.createElement('canvas'); lienzo.width = lienzo.height = n; const g = lienzo.getContext('2d', { willReadFrequently: true })!;
  const datos = new Uint8Array(n * n * 8);
  for (const [k, t] of (['fuego', 'humo'] as const).entries()) { const im = await cargarImagen(`${import.meta.env.BASE_URL}texturas/efectos/${t}_${canal}_${n}.webp`); g.drawImage(im, 0, 0); im.close(); datos.set(g.getImageData(0, 0, n, n).data, k * n * n * 4); }
  const x = new THREE.DataArrayTexture(datos, n, n, 2); x.minFilter = THREE.LinearMipmapLinearFilter; x.magFilter = THREE.LinearFilter; x.generateMipmaps = true; x.anisotropy = aniso; x.needsUpdate = true;
  x.onUpdate = () => { (x.image as { data: Uint8Array | null }).data = null; x.onUpdate = null; };
  return x;
}

/** ruido fractal repetible: desgasta el borde de cada bocanada */
function texturaRuido(n = 256) {
  const d = new Uint8Array(n * n * 4), oct = (sem: number, c: number) => { const g = new Float32Array(c * c); let q = sem; for (let i = 0; i < g.length; i++) { q = (q * 16807) % 2147483647; g[i] = q / 2147483647; } return (x: number, y: number) => { const X = x * c, Y = y * c, a = Math.floor(X), b = Math.floor(Y); let u = X - a, v = Y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const G = (i: number, j: number) => g[((j + c) % c) * c + ((i + c) % c)]; return (G(a, b) * (1 - u) + G(a + 1, b) * u) * (1 - v) + (G(a, b + 1) * (1 - u) + G(a + 1, b + 1) * u) * v; }; };
  const A = [5, 11, 23, 47, 97].map((c, i) => oct(101 + i * 37, c)), B = [9, 19, 41, 83].map((c, i) => oct(907 + i * 53, c));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0, w = 0.5, cr = 0, wc = 0.5; for (const f of A) { s += f(x / n, y / n) * w; w *= 0.55; } for (const f of B) { cr += (1 - Math.abs(2 * f(x / n, y / n) - 1)) * wc; wc *= 0.55; } const o = (y * n + x) * 4; d[o] = Math.max(0, Math.min(255, (s / 1.05 - 0.22) * 440)); d[o + 1] = Math.max(0, Math.min(255, (cr / 0.98 - 0.25) * 340)); d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
/** cuatro salpicaduras distintas (una por canal): corona de hilos de agua que nace abajo y se deshace en gotas arriba */
function texturaAgua(n = 256) {
  const d = new Uint8Array(n * n * 4); let q = 4177; const al = () => (q = (q * 16807) % 2147483647) / 2147483647, sg = () => al() * 2 - 1;
  for (let k = 0; k < 4; k++) {
    const F = new Float32Array(n * n), pone = (x: number, y: number, r: number, v: number) => { const X = x * n, Y = y * n, R = Math.max(1.1, r * n), c = Math.ceil(R); for (let j = -c; j <= c; j++) for (let i = -c; i <= c; i++) { const a = Math.round(X) + i, b = Math.round(Y) + j; if (a < 2 || b < 0 || a >= n - 2 || b >= n - 2) continue; const m = 1 - ((a - X) ** 2 + (b - Y) ** 2) / (R * R); if (m > 0) F[b * n + a] += v * m * m; } };
    const abre = [0.34, 0.62, 0.2, 0.48][k]; for (let i = 0; i < 95; i++) { const u = sg(), g = u * abre * (0.5 + 0.5 * al()), l = (0.4 + 0.55 * al()) * (1 - 0.45 * Math.abs(u)), x0 = 0.5 + sg() * 0.07, cur = sg() * 0.05, gr = 0.008 + 0.02 * al() * al(); let x = x0, y = 0; for (let s = 0; s <= 1; s += 0.012) { x = x0 + g * l * s * (0.6 + 0.55 * s) + cur * s * s; y = s * l * (1 - 0.1 * s); if (s > 0.5 && al() < (s - 0.5) * 1.1) continue; /* el hilo se corta en gotas */ pone(x, y, gr * (1.25 - 0.85 * s), 0.34 * (1 - 0.5 * s)); } for (let j = 0; j < 4; j++) pone(x + sg() * 0.03, y + sg() * 0.04, 0.005 + 0.008 * al(), 0.8); }
    for (let i = 0; i < 170; i++) { const h = al(); pone(0.5 + sg() * (0.1 + 0.36 * h), h * 0.92, 0.004 + 0.007 * al() * al(), 0.75); }
    for (let i = 0; i < 40; i++) pone(0.5 + sg() * 0.17, al() * al() * 0.34, 0.03 + 0.05 * al(), 0.2);
    for (let i = 0; i < F.length; i++) d[i * 4 + k] = 255 * (1 - Math.exp(-1.5 * F[i]));
  }
  const t = new THREE.DataTexture(d, n, n); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const VERT = /* glsl */ `
precision highp float;
attribute vec4 a0; attribute vec4 a1; attribute vec4 a2; attribute vec4 a3;
uniform vec3 uSolDir, uSol, uCielo, uPiso; uniform vec4 uFoco[3]; uniform vec3 uFocoColor;
uniform float uNieblaD, uNieblaN, uNieblaF;
varying vec2 vUv; varying vec3 vCuadro; varying vec4 vColor; varying float vEmision, vZ, vNiebla, vTam; varying vec3 vL, vF; varying float vFocoI, vQ; varying vec2 vRu;
void main(){
  float capa = floor(a1.w); vQ = fract(a1.w); float esp = sign(a3.y); vRu = fract(vec2(abs(a3.y) * 0.3719, abs(a3.y) * 0.6173));
  vec4 mv = viewMatrix * vec4(a0.xyz, 1.0);
  float c = cos(a1.x), s = sin(a1.x);
  vec2 q = position.xy; vUv = vec2(q.x * esp, q.y) + 0.5; q.y *= a3.x;
  vec2 o = vec2(c * q.x - s * q.y, s * q.x + c * q.y) * a0.w;
  if (capa > 3.5) mv = viewMatrix * vec4(a0.xyz + vec3(o.x, 0.0, -o.y), 1.0);
  else { float le = length(a3.zw); if (le > 0.001) { vec2 dv = a3.zw / le; o += dv * dot(o, dv) * le; } mv.xy += o; }
  vCuadro = vec3(floor(a1.y), min(floor(a1.y) + 1.0, 63.0), fract(a1.y)); vColor = a2; vEmision = a1.z; vTam = a0.w;
  vZ = -mv.z;
  vec3 l = (viewMatrix * vec4(uSolDir, 0.0)).xyz; l.xy = vec2(c * l.x + s * l.y, -s * l.x + c * l.y); l.x *= esp; vL = l;
  // resplandor del fuego cercano sobre el humo
  vec3 f = vec3(0.0); float fi = 0.0;
  for (int i = 0; i < 3; i++) { vec3 d = uFoco[i].xyz - a0.xyz; float r = length(d) + 1.0; float k = uFoco[i].w / (1.0 + r * r * 0.006); f += (viewMatrix * vec4(d / r, 0.0)).xyz * k; fi += k; }
  f.xy = vec2(c * f.x + s * f.y, -s * f.x + c * f.y); f.x *= esp; vF = f; vFocoI = fi;
  vNiebla = uNieblaD > 0.0 ? 1.0 - exp(-uNieblaD * uNieblaD * vZ * vZ) : (uNieblaF > 0.0 ? smoothstep(uNieblaN, uNieblaF, vZ) : 0.0);
  gl_Position = projectionMatrix * mv; vF.z = f.z; vColor.a = a2.a; vCuadro.x += capa * 100.0;
}`;
const FRAG = /* glsl */ `
precision highp float; precision highp sampler2DArray;
uniform sampler2DArray tLuz, tDat; uniform sampler2D tRuido, tAgua; uniform vec3 uSol, uCielo, uPiso, uFocoColor, uNieblaC;
#ifdef SUAVE
uniform sampler2D tProf; uniform vec2 uNF, uRes;
#endif
varying vec2 vUv; varying vec3 vCuadro; varying vec4 vColor; varying float vEmision, vZ, vNiebla, vTam; varying vec3 vL, vF; varying float vFocoI, vQ; varying vec2 vRu;
vec3 celda(float n, float capa){ float f = mod(n, 8.0), r = floor(n / 8.0 + 0.001); vec2 u = clamp(vUv, 0.012, 0.988); return vec3((vec2(f, r) + vec2(u.x, 1.0 - u.y)) / 8.0, capa); }
void main(){
  float capa = floor(vCuadro.x / 100.0 + 0.001), c0 = vCuadro.x - capa * 100.0;
  float suave = 1.0;
#ifdef SUAVE
  float d = texture2D(tProf, gl_FragCoord.xy / uRes).r; float z = uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x));
  if (capa < 3.5 && z < vZ - vTam * 0.35) discard;
  suave = capa > 3.5 ? step(-1.0, z - vZ) : capa > 1.5 && capa < 2.5 ? clamp((z - vZ) / (vTam * 0.16) + 1.0, 0.0, 1.0) : smoothstep(-0.12, 0.42, (z - vZ) / (vTam + 0.4));
#endif
  if (capa > 3.5) { // espuma: encaje que se abre y se rompe
    float r = length(vUv - 0.5) * 2.0; vec2 n = texture2D(tRuido, vUv * (vTam * 0.10) + vRu).rg; float cr = n.g * 0.75 + texture2D(tRuido, vUv * (vTam * 0.27) - vRu).g * 0.45;
    if (vEmision > 0.001) { // anillo: el frente que corre sobre el agua
      vec2 di = (vUv - 0.5) / max(r, 0.01); float ga = texture2D(tRuido, di * 0.13 + vRu).r, gb = texture2D(tRuido, di * 0.31 + vRu.yx).g; r += 0.26 * (ga - 0.5) + 0.10 * (gb - 0.5); // cada anillo tiene su contorno y sus cortes
      float s = (r - 0.78) / (0.05 + 0.13 * gb), an = exp(-s * s) * smoothstep(0.30, 0.85, cr) * smoothstep(0.30 + 0.25 * vQ, 0.62 + 0.2 * vQ, ga * 0.6 + gb * 0.6) * 0.85 + 0.26 * smoothstep(0.55, 0.95, cr) * smoothstep(0.95, 0.4, r); an *= smoothstep(1.0, 0.95, r) * vColor.a * suave * (1.0 - vQ); if (an < 0.004) discard;
      an = min(an, 1.0); gl_FragColor = vec4(mix(vColor.rgb * (uSol * 0.5 + uCielo), uNieblaC, vNiebla) * an, an); return; }
    float b = smoothstep(0.42 + 0.5 * vQ, 0.95 + 0.25 * vQ, cr + (0.42 - 0.7 * r * r) * (1.0 - 0.5 * vQ)) * smoothstep(1.0, 0.55, r) * vColor.a * suave; if (b < 0.004) discard;
    gl_FragColor = vec4(mix(vColor.rgb * (uSol * 0.5 * (0.7 + 0.5 * n.r) + uCielo), uNieblaC, vNiebla) * b, b); return; }
  if (capa > 1.5 && capa < 2.5) { float r = length(vUv - 0.5) * 2.0; float b = pow(max(0.0, 1.0 - r), 2.6); gl_FragColor = vec4(vColor.rgb * b * vEmision * vColor.a * suave, 0.0); return; }
  bool esAgua = capa > 2.5; if (esAgua) capa = 1.0;
  vec2 cu = (vec2(mod(c0, 8.0), floor(c0 / 8.0 + 0.001)) + vec2(vUv.x, 1.0 - vUv.y)) / 8.0; vec2 dx = dFdx(cu), dy = dFdy(cu);
  vec3 p0 = celda(c0, capa), p1 = celda(vCuadro.y, capa);
  vec3 dat = mix(textureGrad(tDat, p0, dx, dy).rgb, textureGrad(tDat, p1, dx, dy).rgb, vCuadro.z);
  vec2 ru = vUv * (capa < 0.5 ? 0.55 : 0.42) + vRu; float nz = texture2D(tRuido, ru - vec2(0.0, vQ * 0.10)).r * 0.66 + texture2D(tRuido, ru * 2.9 + vec2(vQ * 0.12, 0.0)).r * 0.34;
  float cuerpo = 1.0; if (esAgua) { // hilos y gotas de verdad: al envejecer se corta de los bordes hacia adentro y queda la bruma
    vec2 ua = clamp(vUv + (texture2D(tRuido, vUv * 0.8 + vRu).rg - 0.5) * (0.03 + 0.09 * vQ), 0.004, 0.996); vec4 f = texture2D(tAgua, ua); int k = int(vRu.x * 3.999); float m = k == 0 ? f.r : k == 1 ? f.g : k == 2 ? f.b : f.a;
    float er = 0.05 + 0.62 * vQ * vQ, fino = texture2D(tRuido, vUv * vec2(5.0, 1.6) - vRu + vec2(0.0, vQ * 0.8)).g; m *= (0.45 + 0.6 * nz + 0.35 * fino) * smoothstep(0.0, 0.07, vUv.y); cuerpo = smoothstep(er, er + 0.75, m); dat.r = min(0.94, smoothstep(er, er + 0.30, m) * (0.42 + 0.58 * cuerpo) + 0.10 * smoothstep(0.02, 0.30, m)); dat.b = 0.7; }
  else if (capa > 0.5) { float er = 0.03 + 0.50 * vQ * vQ; vec2 rc = vUv - 0.5; dat.r = smoothstep(er, er + 0.66, dat.r * (0.34 + 1.12 * nz) * (1.22 - 4.6 * dot(rc, rc))); } // el borde se deshace, no se recorta
  else { float er = 0.34 * vQ * vQ; dat.r *= smoothstep(er, er + 0.42, dat.r * (0.45 + 1.0 * nz)); dat.g *= 0.62 + 0.72 * nz; }
  float a = dat.r * vColor.a * suave; if (a < 0.004 && dat.g * vEmision < 0.01) discard;
  vec3 luz = mix(textureGrad(tLuz, p0, dx, dy).rgb, textureGrad(tLuz, p1, dx, dy).rgb, vCuadro.z); luz *= luz; float frente = dat.b * dat.b;
  vec3 w = vL * vL; float abajo = (luz.r + luz.g) * 0.35;
  float sol = (vL.x > 0.0 ? luz.r : luz.g) * w.x + (vL.y > 0.0 ? luz.b : abajo) * w.y + (vL.z > 0.0 ? frente : (1.0 - dat.r * 0.85) * 1.3 + 0.10) * w.z;
  float oc = 0.35 + 0.65 * frente; if (esAgua) { sol = 0.42 + 0.5 * sol + 0.5 * pow(max(-vL.z, 0.0), 2.0); oc = 1.0; }
  if (esAgua) { sol *= 0.45 + 0.75 * cuerpo; oc = 0.65 + 0.35 * cuerpo; }
  vec3 L = uSol * sol + mix(uPiso, uCielo, clamp(luz.b * 0.9 + 0.1, 0.0, 1.0)) * oc;
  if (vFocoI > 0.002) { float ff = (vF.x > 0.0 ? luz.r : luz.g) * abs(vF.x) + (vF.y > 0.0 ? luz.b : abajo + 0.1) * abs(vF.y) + frente * max(vF.z, 0.0) + 0.12 * vFocoI; vec3 lf = uFocoColor * ff; L += lf / (1.0 + lf.r * 0.22); }
  vec3 col = mix(vColor.rgb * L, uNieblaC, vNiebla) * a;
  float g = dat.g * dat.g; float e = -log(1.0 - min(g, 0.995)) * vEmision * suave;
  // rampa de cuerpo negro: blanco, amarillo, naranja, rojo hollín
  e *= smoothstep(0.05, 0.40, e); vec3 fuego = min(vec3(e * 5.2, pow(e, 1.55) * 1.95, pow(e, 2.55) * 0.5), vec3(9.0, 6.6, 3.4));
  gl_FragColor = vec4(col + fuego * (1.0 - vNiebla * 0.6), a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export class Volumen {
  malla: THREE.Mesh; max: number; n = 0;
  x: Float32Array; y: Float32Array; z: Float32Array; vx: Float32Array; vy: Float32Array; vz: Float32Array;
  edad: Float32Array; vida: Float32Array; t0: Float32Array; t1: Float32Array; rot: Float32Array; vrot: Float32Array; f0: Float32Array; f1: Float32Array;
  r: Float32Array; g: Float32Array; b: Float32Array; op: Float32Array; em: Float32Array; drag: Float32Array; flot: Float32Array; tipo: Uint8Array; espejo: Int8Array;
  uni: Record<string, THREE.IUniform>; mat: THREE.ShaderMaterial; geo: THREE.InstancedBufferGeometry;
  viento = new THREE.Vector3(1.1, 0, 0.5);
  private todo: (Float32Array | Uint8Array | Int8Array)[]; private claves: Uint32Array; private A: THREE.InstancedBufferAttribute[]; private semilla = 7;
  /** pantallas completas de sobredibujo estimadas del último cuadro */
  cobertura = 0; private recorte = 1;
  /** altura del piso que se suma a todo lo que se emite; 0 fuera de los detonadores */
  piso = 0;
  /** regla de oro: humo, polvo y fuego no se quedan sobre la calzada. `paciencia` estira ese plazo (planos de las SÚPER) */
  corredor: Corredor | null = null; paciencia = 1; private pac: Float32Array;
  /** altura del techo sobre el piso local: adentro de un túnel el fuego y el humo ruedan por abajo y no lo atraviesan */
  tope = Infinity; private techo: Float32Array;
  constructor(calidad: Calidad, capas: Capas, luz: THREE.Texture, dat: THREE.Texture, private suave: boolean) {
    const M = (this.max = Math.round(380 + 1660 * calidad.densidad)), F = () => new Float32Array(M);
    this.x = F(); this.y = F(); this.z = F(); this.vx = F(); this.vy = F(); this.vz = F(); this.edad = F(); this.vida = F(); this.t0 = F(); this.t1 = F(); this.rot = F(); this.vrot = F(); this.f0 = F(); this.f1 = F();
    this.r = F(); this.g = F(); this.b = F(); this.op = F(); this.em = F(); this.drag = F(); this.flot = F(); this.tipo = new Uint8Array(M); this.espejo = new Int8Array(M); this.claves = new Uint32Array(M); this.pac = F(); this.techo = F();
    this.todo = [this.x, this.y, this.z, this.vx, this.vy, this.vz, this.edad, this.vida, this.t0, this.t1, this.rot, this.vrot, this.f0, this.f1, this.r, this.g, this.b, this.op, this.em, this.drag, this.flot, this.pac, this.techo, this.tipo, this.espejo];
    const geo = (this.geo = new THREE.InstancedBufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.A = [4, 4, 4, 4].map((t, i) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(M * t), t); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('a' + i, a); return a; });
    geo.instanceCount = 0;
    const V = (v = 0) => ({ value: new THREE.Vector3(v, v, v) });
    this.uni = { tLuz: { value: luz }, tDat: { value: dat }, tRuido: { value: texturaRuido() }, tAgua: { value: texturaAgua() }, tProf: capas.profundidad, uNF: capas.camaraNF, uRes: capas.resolucion, uSolDir: { value: new THREE.Vector3(0.6, 0.5, 0.3).normalize() }, uSol: V(1), uCielo: V(0.4), uPiso: V(0.15),
      uFoco: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, uFocoColor: { value: new THREE.Vector3(5.5, 1.9, 0.42) }, uNieblaC: V(0.5), uNieblaD: { value: 0 }, uNieblaN: { value: 0 }, uNieblaF: { value: 0 } };
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.uni, defines: suave ? { SUAVE: 1 } : {}, transparent: true, depthWrite: false, depthTest: !suave, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, toneMapped: !suave });
    this.malla = new THREE.Mesh(geo, this.mat); this.malla.frustumCulled = false; this.malla.renderOrder = 900; this.malla.matrixAutoUpdate = false; this.malla.name = 'fx_humo';
  }
  private alea() { this.semilla = (this.semilla * 16807) % 2147483647; return this.semilla / 2147483647; }
  /** colores = albedo; tam = diámetro en m; f0→f1 = cuadros de la simulación; edad negativa = demora */
  emitir(tipo: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, vida: number, t0: number, t1: number, f0: number, f1: number, r: number, g: number, b: number, op: number, em: number, drag: number, flot: number, demora = 0) {
    let i = this.n; if (i >= this.max) { // lleno: pisa la más vieja en proporción de una muestra chica
      let m = -1; i = 0; for (let k = 0; k < 12; k++) { const j = (this.alea() * this.max) | 0, q = this.edad[j] / this.vida[j] + (tipo === FUEGO && this.tipo[j] !== FUEGO ? 0.5 : 0); if (q > m) { m = q; i = j; } } if (m < 0.35) return; /* el fuego siempre entra: es lo que se mira */ } else this.n++;
    if (this.tope < 1e3) { t0 = Math.min(t0, 5); t1 = Math.min(t1, 7.5); } this.techo[i] = this.tope + this.piso; this.tipo[i] = tipo; this.pac[i] = this.paciencia; this.x[i] = x; this.y[i] = y + this.piso; this.z[i] = z; this.vx[i] = vx; this.vy[i] = vy; this.vz[i] = vz; this.vida[i] = vida; this.edad[i] = -demora; this.t0[i] = t0; this.t1[i] = t1; this.f0[i] = f0; this.f1[i] = f1;
    this.r[i] = r; this.g[i] = g; this.b[i] = b; this.op[i] = op; this.em[i] = em; this.drag[i] = drag; this.flot[i] = flot;
    const fuego = tipo === FUEGO, ras = tipo === POLVO || tipo === AGUA; this.rot[i] = (this.alea() - 0.5) * (tipo === AGUA && flot === 0 ? 0.95 : ras ? 0.5 : fuego ? 1.6 : 6.28); this.vrot[i] = (this.alea() - 0.5) * (ras ? 0.08 : fuego ? 0.25 : 0.22); this.espejo[i] = (this.alea() < 0.5 ? -1 : 1) * (1 + ((this.alea() * 125) | 0));
  }
  private borrar(i: number) { const j = --this.n; if (i === j) return; for (const a of this.todo) a[i] = a[j]; }
  actualizar(dt: number, cam: THREE.PerspectiveCamera) {
    for (let i = 0; i < this.n; i++) {
      const e = (this.edad[i] += dt); if (e < 0) continue; if (e >= this.vida[i]) { this.borrar(i--); continue; }
      const k = Math.exp(-this.drag[i] * dt); this.vx[i] *= k; this.vy[i] = this.vy[i] * k + this.flot[i] * dt; this.vz[i] *= k;
      const v = this.tipo[i] === BRILLO ? 0 : Math.min(1, e * 0.4); this.x[i] += (this.vx[i] + this.viento.x * v) * dt; if (this.tipo[i] === AGUA && this.flot[i] === 0) { this.z[i] += this.vz[i] * dt; continue; } this.y[i] += this.vy[i] * dt; { const h = this.techo[i] - this.t1[i] * 0.42; if (this.y[i] > h) { this.y[i] = h; if (this.vy[i] > 0) this.vy[i] = 0; } } this.z[i] += (this.vz[i] + this.viento.z * v) * dt; this.rot[i] += this.vrot[i] * dt;
    }
    // orden de atrás hacia adelante
    const C = this.corredor;
    const me = cam.matrixWorldInverse.elements, ex = me[0], ey = me[4], ez = me[8], fx = me[1], fY = me[5], fz = me[9], a = me[2], b = me[6], c = me[10], d = me[14]; let m = 0, area = 0; const fy = cam.projectionMatrix.elements[5], asp = cam.aspect;
    for (let i = 0; i < this.n; i++) { if (this.edad[i] < 0) continue; const z = -(a * this.x[i] + b * this.y[i] + c * this.z[i] + d); if (z < 0.6 || z > 1400) continue; this.claves[m++] = (32767 - Math.min(32767, (z * 22) | 0)) * 2048 + i; }
    const K = this.claves.subarray(0, m).sort(), [A0, A1, A2, A3] = this.A.map((q) => q.array as Float32Array); let o = 0;
    for (let k = 0; k < m; k++) {
      const i = K[k] & 2047, q = this.edad[i] / this.vida[i], tp = this.tipo[i], z = -(a * this.x[i] + b * this.y[i] + c * this.z[i] + d);
      const f = Math.min(62.99, this.f0[i] + (this.f1[i] - this.f0[i]) * (tp === FUEGO ? 1 - Math.pow(1 - q, 1.6) : q)), cur = tp === FUEGO ? curvas.fuego : curvas.humo;
      let t = this.t0[i] + (this.t1[i] - this.t0[i]) * (1 - Math.pow(1 - q, 2.6)), al = this.op[i], em = this.em[i];
      const col = tp === AGUA && this.flot[i] === 0; let asp2 = tp === POLVO ? 0.55 : 1; /* AGUA sin gravedad = columna plantada en el agua: sube de golpe, se queda un instante y se desploma */
      if (col) { const u = q < 0.34 ? 1 - (1 - q / 0.34) ** 2.4 : 1 - ((q - 0.34) / 0.66) ** 2 * 0.8; t = this.t1[i] * (0.55 + 0.45 * Math.min(1, q * 2.2)); asp2 = Math.max(0.05, (this.em[i] * u) / t); al *= Math.min(1, q * 25) * Math.min(1, (1 - q) * 2.2); em = 0; } else if (tp === AGUA) { al *= Math.min(1, q * 14) * Math.min(1, (1 - q) * 2.6); } else if (tp === BRILLO) al *= (1 - q) * (1 - q); else { t *= cur.escala[f | 0] / 0.7; al *= Math.min(1, q * (tp === FUEGO ? 60 : 14)) * Math.min(1, (1 - q) * 2.6); em *= Math.min(1, (1 - q) * 3); }
      if (tp === BRILLO) { const k = lim(z / (t * 1.3)); al *= k * k; } else if (tp !== ESPUMA) { al *= lim((z - 1.5) / (1.5 + t * 0.32)); if (tp === FUEGO) { const k = lim((z - 1.5) / (2 + t * 0.9)); al *= k; em *= k; } } /* pasar al lado de la llama no encandila ni tapa */ if (al < 0.006 && em < 0.02) continue;
      let sx = 0, sy = 0; if (tp !== BRILLO && tp !== ESPUMA) { const X = this.vx[i], Y = this.vy[i], Z = this.vz[i], u = ex * X + ey * Y + ez * Z, w = fx * X + fY * Y + fz * Z, l = Math.hypot(u, w); if (l > 0.5) { const e = Math.min(tp === AGUA ? 2.2 : 0.85, (l / t) * (tp === AGUA ? 0.42 : tp === FUEGO ? 0.09 : 0.13)); sx = (u / l) * e; sy = (w / l) * e; } }
      if (C && tp !== BRILLO && tp < AGUA && this.t1[i] > 6) { // sobre la calzada se corre y se deshace: a 1,5 s del estallido se ve por dónde pasar
        const D = C.borde(this.x[i], this.z[i]), alc = t * 0.42; if (D < alc) { const e = this.edad[i] / this.pac[i], bajo = 1 - tramo(this.y[i] - t * 0.32 - C.altura(this.x[i], this.z[i]), 5, 11), k = (tp === FUEGO ? tramo(e, 0.75, 1.35) : tramo(e, 0.35, 1.15)) * bajo * lim((alc - D) / (alc * 0.6 + 1)); al *= 1 - k; em *= 1 - k; if (al < 0.006 && em < 0.02) continue; }
      }
      let ix = 0; if (col) ix = -Math.sin(this.rot[i]) * t * asp2 * 0.47; /* la columna se inclina desde la base */
      const h = Math.min(2, (t * fy) / z); const cob = (h * h) / (4 * asp); area += Math.min(1, cob);
      if (this.recorte < 1 && cob > 0.08 && (tp === HUMO || tp === POLVO) && (i % 100) / 100 > this.recorte) continue;
      const p = o * 4; A0[p] = this.x[i] + ex * ix; A0[p + 1] = this.y[i] + (col ? t * asp2 * 0.47 : cur.centro[f | 0] * t * (tp === BRILLO || tp >= AGUA ? 0 : 1)); A0[p + 2] = this.z[i] + ez * ix; A0[p + 3] = t;
      A1[p] = this.rot[i]; A1[p + 1] = f; A1[p + 2] = em; A1[p + 3] = CAPA[tp] + Math.min(0.998, q); A2[p] = this.r[i]; A2[p + 1] = this.g[i]; A2[p + 2] = this.b[i]; A2[p + 3] = al; A3[p] = asp2; A3[p + 1] = this.espejo[i]; A3[p + 2] = sx; A3[p + 3] = sy; o++;
    }
    this.cobertura = area; const tope = this.suave ? 26 : 9; this.recorte = area > tope ? tope / area : 1; // tope de sobredibujo: descarta parte de los humos que llenan la pantalla
    this.geo.instanceCount = o; this.malla.visible = o > 0;
    for (const q of this.A) { q.clearUpdateRanges(); q.addUpdateRange(0, o * q.itemSize); q.needsUpdate = true; }
  }
  vaciar() { this.n = 0; this.geo.instanceCount = 0; }
}
export async function crearVolumen(ctx: Contexto, capas: Capas) {
  const n = ctx.calidad.nivel === 'bajo' || ctx.calidad.nivel === 'medio' ? 1024 : 1536;
  const [luz, dat] = await Promise.all([texturaCapas('luz', n, 1), texturaCapas('dat', n, 1)]);
  return new Volumen(ctx.calidad, capas, luz, dat, ctx.calidad.post);
}

// ---------- Chispas ----------
const VCH = /* glsl */ `
attribute vec4 p0; attribute vec4 v0; attribute vec4 c0; attribute vec4 s0; // s0 = piso y techo donde nació (en el túnel el piso está 11 m bajo cero)
 // p0.w=nacimiento, v0.w=vida, c0.a=tamaño (negativo = brasa)
uniform float uT, uPx; varying vec3 vC; varying vec2 vQ;
vec3 pos(float t, float brasa){ float k = brasa > .5 ? 1.1 : .55; vec3 p = p0.xyz + v0.xyz * (1.0 - exp(-k * t)) / k; float g = brasa > .5 ? -.35 : 9.0; p.y -= .5 * g * t * t / (1.0 + .25 * t);
  if (brasa > .5) p += vec3(sin(t * 2.3 + p0.x * 9.), sin(t * 1.7 + p0.z * 7.) * .5, cos(t * 2.1 + p0.z * 11.)) * min(t, 1.5) * .55;
  float h = p.y - s0.x; if (h < .04) p.y = s0.x + .04 + min(abs(h) * .32, 1.2) * exp(-t * .6); p.y = min(p.y, s0.y); return p; }
void main(){
  float t = uT - p0.w, q = t / v0.w; if (t < 0. || q > 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float brasa = c0.a < 0. ? 1. : 0., tam = abs(c0.a); vec4 a = viewMatrix * vec4(pos(t, brasa), 1.), b = viewMatrix * vec4(pos(max(0., t - (brasa > .5 ? .012 : .035)), brasa), 1.);
  if (a.z > -.3 || b.z > -.3) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vec2 d = a.xy / -a.z - b.xy / -b.z; float l = length(d); d = l > 1e-5 ? d / l : vec2(0., 1.); vec2 n = vec2(-d.y, d.x);
  float w = clamp(tam, uPx * -a.z * 0.85, uPx * -a.z * 1.5), ap = min(1., tam / w + .25); vec4 m = position.y > 0. ? a : b; m.xy += n * position.x * w + d * position.y * w;
  float f = brasa > .5 ? (.55 + .45 * sin(t * 13. + p0.x * 40.)) * (1. - q) : (1. - q * q); vC = mix(c0.rgb, c0.rgb * vec3(1., .35, .12), q) * f * ap; vQ = position.xy;
  gl_Position = projectionMatrix * m; }`;
const FCH = /* glsl */ `varying vec3 vC; varying vec2 vQ; void main(){ float r = 1. - smoothstep(.35, 1., abs(vQ.x)); gl_FragColor = vec4(vC * r, 0.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export class Chispas {
  malla: THREE.Mesh; max: number; t = 0; piso = 0; private i = 0; private hasta = 0; private A: THREE.InstancedBufferAttribute[]; geo: THREE.InstancedBufferGeometry; mat: THREE.ShaderMaterial; tope = Infinity; private sucioA = -1; private sucioN = 0;
  constructor(densidad: number, aditivoPost: boolean) {
    const M = (this.max = Math.round(500 + 2600 * densidad)); const g = (this.geo = new THREE.InstancedBufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.A = ['p0', 'v0', 'c0', 's0'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(M * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); (this.A[0].array as Float32Array).fill(-1e6);
    this.mat = new THREE.ShaderMaterial({ vertexShader: VCH, fragmentShader: FCH, uniforms: { uT: { value: 0 }, uPx: { value: 0.001 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, toneMapped: !aditivoPost });
    this.malla = new THREE.Mesh(g, this.mat); this.malla.frustumCulled = false; this.malla.renderOrder = 901; this.malla.name = 'fx_chispas'; g.instanceCount = M; this.malla.visible = false;
  }
  emitir(x: number, y: number, z: number, vx: number, vy: number, vz: number, vida: number, r: number, g: number, b: number, tam: number, demora = 0) {
    if (this.tope < 1e3) vy = Math.min(vy, Math.sqrt(16 * Math.max(0.01, this.tope - y))); const i = this.i, p = i * 4, [P, V, C, S] = this.A; { const s = S.array as Float32Array; s[p] = y < -0.5 ? y + this.piso - 0.6 : this.piso; s[p + 1] = Math.min(1e5, this.tope + this.piso); } this.i = (i + 1) % this.max; const a = P.array, v = V.array, c = C.array;
    a[p] = x; a[p + 1] = y + this.piso; a[p + 2] = z; a[p + 3] = this.t + demora; v[p] = vx; v[p + 1] = vy; v[p + 2] = vz; v[p + 3] = vida; c[p] = r; c[p + 1] = g; c[p + 2] = b; c[p + 3] = tam;
    if (this.sucioN === 0) this.sucioA = i; this.sucioN = Math.min(this.max, this.sucioN + 1); this.hasta = Math.max(this.hasta, this.t + demora + vida);
  }
  actualizar(dt: number, cam: THREE.PerspectiveCamera, alto: number) {
    this.t += dt; this.mat.uniforms.uT.value = this.t; this.mat.uniforms.uPx.value = 2 / (cam.projectionMatrix.elements[5] * alto) / 2; this.malla.visible = this.t < this.hasta;
    if (this.sucioN) { for (const q of this.A) { q.clearUpdateRanges(); const f = Math.min(this.max - this.sucioA, this.sucioN); q.addUpdateRange(this.sucioA * 4, f * 4); if (f < this.sucioN) q.addUpdateRange(0, (this.sucioN - f) * 4); q.needsUpdate = true; } this.sucioN = 0; }
  }
  vaciar() { (this.A[0].array as Float32Array).fill(-1e6); this.A[0].clearUpdateRanges(); this.A[0].needsUpdate = true; this.hasta = 0; }
}

// Posproceso: escena HDR → humo a media resolución → una sola pasada con lente, bloom y color → antialias.
import * as THREE from 'three';
import { BloomEffect, Effect, EffectAttribute, EffectComposer, EffectPass, FXAAEffect, Pass, RenderPass, SMAAEffect, SMAAPreset } from 'postprocessing';
import type { Contexto } from '../nucleo/tipos';
import { capasDe, type Capas } from './capas';

export interface Post { render(dt: number): void; tamano(w: number, h: number): void; velocidad(v: number): void; impacto(v: number): void; /** desenfoque corto de todo el cuadro */ aturdir(v: number): void; exposicion(n: number): void; liberar(): void }

/** Amplía el humo sin que se meta en la silueta de lo que está adelante: donde hay salto de profundidad toma la muestra que corresponde. */
const QUAD = /* glsl */ `uniform sampler2D t, prof; uniform vec2 res, nf; varying vec2 u;
float lz(vec2 q) { float d = texture2D(prof, q).r; return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }
void main() {
  vec4 c = texture2D(t, u); vec2 b = (floor(u * res - 0.5) + 0.5) / res, e = 1.0 / res; float z = lz(u); vec4 zz = vec4(lz(b), lz(b + vec2(e.x, 0.0)), lz(b + vec2(0.0, e.y)), lz(b + e)), dz = abs(zz - z);
  if (max(max(dz.x, dz.y), max(dz.z, dz.w)) > 0.06 * z + 0.25) { vec2 q = b; float m = dz.x; if (dz.y < m) { m = dz.y; q = b + vec2(e.x, 0.0); } if (dz.z < m) { m = dz.z; q = b + vec2(0.0, e.y); } if (dz.w < m) q = b + e; c = texture2D(t, q); }
  gl_FragColor = c; }`;
/** Dibuja humo y fuego a resolución reducida, los compone sobre la escena y suma las chispas. */
class PasadaFx extends Pass {
  rt: THREE.WebGLRenderTarget; private quad: THREE.ShaderMaterial; private negro = new THREE.Color(0); private previo = new THREE.Color(); private w = 1; private h = 1;
  constructor(private capas: Capas, private cam: THREE.PerspectiveCamera, private factor: number) {
    super('PasadaFx'); this.needsSwap = false; this.needsDepthTexture = true;
    this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.rt.texture.name = 'fx_volumen';
    this.quad = new THREE.ShaderMaterial({ uniforms: { t: { value: this.rt.texture }, prof: capas.profundidad, res: capas.resolucion, nf: capas.camaraNF }, vertexShader: 'varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: QUAD, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false });
    this.fullscreenMaterial = this.quad;
  }
  override setDepthTexture(t: THREE.Texture) { this.capas.profundidad.value = t; }
  override getDepthTexture() { return this.capas.profundidad.value as THREE.Texture; }
  override render(r: THREE.WebGLRenderer, entrada: THREE.WebGLRenderTarget | null) {
    const c = this.capas; if (!c.hayVolumen && !c.hayChispas) return; const cam = this.cam; c.camaraNF.value.set(cam.near, cam.far);
    const sm = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    if (c.hayVolumen) { r.getClearColor(this.previo); const a = r.getClearAlpha(); r.setRenderTarget(this.rt); r.setClearColor(this.negro, 0); r.clear(true, false, false); r.setClearColor(this.previo, a); r.render(c.volumen, cam); r.setRenderTarget(entrada); r.render(this.scene, this.camera); }
    if (c.hayChispas) { r.setRenderTarget(entrada); r.render(c.chispas, cam); }
    r.shadowMap.autoUpdate = sm;
  }
  override setSize(w: number, h: number) { this.w = Math.max(1, Math.round(w * this.factor)); this.h = Math.max(1, Math.round(h * this.factor)); this.rt.setSize(this.w, this.h); this.capas.resolucion.value.set(this.w, this.h); }
  override dispose() { this.rt.dispose(); this.quad.dispose(); super.dispose(); }
}

const LENTE = /* glsl */ `
uniform float uVel, uDes, uImp, uAsp; uniform vec2 uFuga; uniform vec4 uAuto[8]; uniform int uNA; uniform vec4 uOnda[4]; uniform float uAncho[4];
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 p = uv; bool mueve = false;
  for (int i = 0; i < 4; i++) { if (uOnda[i].w == 0.0) continue; vec2 d = uv - uOnda[i].xy; d.x *= uAsp; float r = length(d), k = (r - uOnda[i].z) / uAncho[i]; if (abs(k) < 1.0) { float f = (1.0 - k * k); p -= d / max(r, 1e-3) * f * f * uOnda[i].w * vec2(1.0 / uAsp, 1.0); mueve = true; } }
  vec2 c = uv - uFuga; vec4 col = inputColor;
  float tono = min(0.5, uImp * 0.5 + uVel * 0.22); // aberración: el rojo y el azul se corren a lo largo del propio barrido
  if (uVel > 0.02 || uImp > 0.02 || uDes > 0.02) {
    // nítidos el auto (elipse baja) y todo el centro con los bordes de la pista: solo se estiran el quinto exterior del cuadro y el piso cercano
    float nit = 1.0; vec2 au = (uv - vec2(0.5, 0.30)) * vec2(uAsp / 1.78, 1.0) / vec2(0.150, 0.235); vec2 lado = abs(uv - 0.5) * 2.0; float libre = max(smoothstep(0.64, 1.0, max(lado.x, (uv.y * 2.0 - 1.0) * 0.96)), 0.85 * smoothstep(0.27, 0.02, uv.y)) * smoothstep(0.80, 1.75, dot(au, au));
    for (int i = 0; i < 8; i++) { if (i >= uNA) break; vec2 q8 = (uv - uAuto[i].xy) / uAuto[i].zw; nit *= smoothstep(1.0, 2.1, dot(q8, q8)); } // ningún auto se desenfoca
    float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec2 paso = c * nit * (uVel * 0.104 * libre + uImp * 0.030 * smoothstep(0.80, 1.75, dot(au, au))) / 8.0; vec3 s = vec3(0.0); vec2 q = p - paso * j;
    for (int i = 0; i < 8; i++) { float g = j * 6.283 + float(i) * 2.4; vec3 a = texture2D(inputBuffer, q + uDes * 0.0065 * sqrt((float(i) + 0.5) / 8.0) * vec2(cos(g) / uAsp, sin(g))).rgb; float w = (float(i) / 3.5 - 1.0) * tono; s += min(a, vec3(24.0)) * vec3(1.0 + w, 1.0, 1.0 - w); q -= paso; }
    s /= 8.0; col.rgb = max(s, vec3(0.0));
  } else if (mueve) col.rgb = texture2D(inputBuffer, p).rgb;
  if (!(dot(col.rgb, vec3(1.0)) < 1e5)) col.rgb = vec3(0.0);
  outputColor = vec4(col.rgb, 1.0);
}`;
class Lente extends Effect {
  constructor() { super('Lente', LENTE, { attributes: EffectAttribute.CONVOLUTION, uniforms: new Map<string, THREE.Uniform>([['uVel', new THREE.Uniform(0)], ['uImp', new THREE.Uniform(0)], ['uDes', new THREE.Uniform(0)], ['uAsp', new THREE.Uniform(1.7)], ['uNA', new THREE.Uniform(0)], ['uAuto', new THREE.Uniform([0, 1, 2, 3, 4, 5, 6, 7].map(() => new THREE.Vector4(0, 0, 1, 1)))], ['uFuga', new THREE.Uniform(new THREE.Vector2(0.5, 0.52))], ['uOnda', new THREE.Uniform([0, 1, 2, 3].map(() => new THREE.Vector4()))], ['uAncho', new THREE.Uniform([1, 1, 1, 1])]]) }); }
}
const COLOR = /* glsl */ `
uniform float uExpo, uDestello;
vec3 curva(vec3 c) { // ACES ajustado (Hill), igual al de three.js para que ambos caminos se vean parecidos
  const mat3 e = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777), s = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  c = e * (c * uExpo / 0.6); c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); return clamp(s * c, 0.0, 1.0); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = curva(inputColor.rgb * (1.0 + uDestello)); float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // sombras frías, luces doradas
  c *= mix(vec3(0.88, 0.98, 1.13), vec3(1.0), smoothstep(0.0, 0.32, l)); c *= mix(vec3(1.0), vec3(1.055, 1.0, 0.90), smoothstep(0.28, 0.85, l));
  l = dot(c, vec3(0.2126, 0.7152, 0.0722)); float s = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); c = mix(vec3(l), c, 1.07 + 0.10 * (1.0 - s));
  vec3 g = sqrt(clamp(c, 0.0, 1.0)); g = mix(g, g * g * (3.0 - 2.0 * g), 0.34); c = g * g;
  vec2 v = (uv - 0.5) * vec2(1.0, 0.86); c *= 1.0 - smoothstep(0.16, 0.62, dot(v, v) * 1.7) * 0.62;
  vec3 h3 = fract(vec3(gl_FragCoord.xyx + floor(fract(time) * 97.0) * 17.0) * 0.1031); h3 += dot(h3, h3.yzx + 33.33); float n = fract((h3.x + h3.y) * h3.z) - 0.5; c += n * 0.008 * (0.4 + sqrt(l));
  outputColor = vec4(max(c, 0.0), 1.0);
}`;
class ColorCine extends Effect { constructor() { super('ColorCine', COLOR, { uniforms: new Map<string, THREE.Uniform>([['uExpo', new THREE.Uniform(1)], ['uDestello', new THREE.Uniform(0)]]) }); } }

export function crearPost(ctx: Contexto): Post {
  const { render: r, escena, camara, calidad } = ctx, capas = capasDe(ctx);
  if (!calidad.post) { r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; return { render() { r.render(escena, camara); }, tamano(w, h) { r.setSize(w, h, false); }, velocidad() {}, impacto() {}, aturdir() {}, exposicion(n) { r.toneMappingExposure = n; }, liberar() {} }; }
  r.toneMapping = THREE.NoToneMapping;
  const comp = new EffectComposer(r, { frameBufferType: THREE.HalfFloatType, stencilBuffer: false, multisampling: 0 });
  const factor = calidad.nivel === 'ultra' ? 0.6 : calidad.nivel === 'alto' ? 0.45 : 0.4;
  const alta = calidad.nivel === 'alto' || calidad.nivel === 'ultra', lente = new Lente(), color = new ColorCine();
  const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 1.0, luminanceSmoothing: 0.25, intensity: 0.7, radius: 0.7, levels: alta ? 6 : 5 });
  // el reflejo del sol en un vidrio o una chapa llega a 20-60 de brillo en un par de píxeles y el resplandor lo volvía un flash que titila:
  // arriba de 4 se comprime (tope ~10). Lo que emite de verdad (fuego, faros, carteles) está por debajo y no cambia
  // un solo píxel infinito o NaN de la escena se volvía un rectángulo negro enorme al pasar por los niveles del resplandor: se corta antes
  const lum = bloom.luminancePass.fullscreenMaterial as THREE.ShaderMaterial; lum.fragmentShader = lum.fragmentShader.replace(/vec4 texel\s*=\s*texture2D\(inputBuffer,\s*vUv\);/, 'vec4 texel=texture2D(inputBuffer,vUv);if(!(dot(texel.rgb,vec3(1.0))<1e5))texel=vec4(0.0);texel=clamp(texel,0.0,60.0);float mx=max(texel.r,max(texel.g,texel.b));if(mx>4.0)texel.rgb*=(4.0+(mx-4.0)/(1.0+(mx-4.0)*0.16))/mx;'); lum.needsUpdate = true;
  comp.addPass(new RenderPass(escena, camara)); const fx = new PasadaFx(capas, camara, factor); comp.addPass(fx); comp.addPass(new EffectPass(camara, lente, bloom, color));
  comp.addPass(new EffectPass(camara, alta ? new SMAAEffect({ preset: SMAAPreset.HIGH }) : new FXAAEffect()));
  const uL = lente.uniforms, uC = color.uniforms, p = new THREE.Vector3(), d = new THREE.Vector3(); let vel = 0, velObj = 0, imp = 0, des = 0; const autos: THREE.Object3D[] = []; let buscar = 0;
  return {
    render(dt) {
      vel += (velObj - vel) * Math.min(1, dt * 5); imp *= Math.exp(-dt * 5.5); uL.get('uVel')!.value = vel; uL.get('uImp')!.value = imp; des *= Math.exp(-dt * 3.4); uL.get('uDes')!.value = des; uL.get('uAsp')!.value = camara.aspect; uC.get('uDestello')!.value = imp * 0.12;
      { // elipses en pantalla de los autos: el desenfoque los esquiva
        buscar -= dt; if (buscar <= 0) { buscar = 1; autos.length = 0; for (const o of escena.children) if (o.name.startsWith('auto_')) autos.push(o); }
        const V = uL.get('uAuto')!.value as THREE.Vector4[], fy = camara.projectionMatrix.elements[5]; let n = 0; for (const o of autos) { if (n >= 8 || !o.visible) continue; p.copy(o.position); p.y += 0.65; d.copy(p).applyMatrix4(camara.matrixWorldInverse); const z = -d.z; if (z < 1.5 || z > 140) continue; p.project(camara); if (Math.abs(p.x) > 1.6) continue; const m = o.matrixWorld.elements, w = camara.matrixWorldInverse.elements, fr = Math.abs(m[8] * w[2] + m[10] * w[10]), an = 1.15 * fr + 2.5 * (1 - fr) + 0.5; V[n++].set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5, ((an * fy) / z / camara.aspect) * 0.5, ((1.05 * fy) / z) * 0.5); }
        uL.get('uNA')!.value = n; }
      const O = uL.get('uOnda')!.value as THREE.Vector4[], A = uL.get('uAncho')!.value as number[];
      for (let i = 0; i < 4; i++) { const o = capas.ondas[i], v = O[i]; if (!o || o.edad >= o.vida) { v.w = 0; continue; } const q = o.edad / o.vida, R = o.radio * (1 - (1 - q) ** 2.2); p.set(o.x, o.y, o.z); d.copy(p).applyMatrix4(camara.matrixWorldInverse); const z = -d.z; if (z < 1) { v.w = 0; continue; } p.project(camara); const e = camara.projectionMatrix.elements[5] / z / 2; v.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5, Math.min(2, R * e), o.fuerza * (1 - q) * Math.min(0.028, 3 * e)); A[i] = Math.max(0.015, Math.min(0.22, R * 0.3 * e)); }
      comp.render(dt);
    },
    tamano(w, h) { comp.setSize(w, h, false); }, velocidad(v) { const k = Math.min(1, Math.max(0, (v - 0.03) / 0.42)); velObj = k * (0.55 + 0.45 * v); /* arranca cerca de 135 km/h, franco desde 150 */ }, impacto(v) { imp = Math.max(imp, Math.min(1, v)); }, aturdir(v) { des = Math.max(des, Math.min(1, v)); }, exposicion(n) { uC.get('uExpo')!.value = n; }, liberar() { comp.dispose(); },
  };
}

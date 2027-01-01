// Escombros rígidos instanciados: vuelo balístico, rebote, giro y reposo. Semilla fija por detonador.
import * as THREE from 'three';
import { Azar } from './azar';

export const CASCOTE = 0, CHAPA = 1, VIDRIO = 2, LADRILLO = 3, LISTON = 4, GRAVA = 5;
const TIPOS = 6;
/** pedazo quebrado: caja subdividida con vértices corridos, esquinas voladas y caras planas */
export function geoTrozo(w: number, h: number, d: number, sem: number, seg = 2, rompe = 0.3) {
  const g0 = new THREE.BoxGeometry(1, 1, 1, seg, seg, seg), p = g0.attributes.position, a = new Azar(sem), m = new Map<string, [number, number, number]>();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`; let v = m.get(k); if (!v) { const e = +(Math.abs(x) > 0.49) + +(Math.abs(y) > 0.49) + +(Math.abs(z) > 0.49), f = 1 - (e > 1 ? a.r(0.02, rompe) * (e - 0.6) : a.r(-0.04, rompe * 0.45)); m.set(k, (v = [x * f + a.s() * rompe * 0.22, y * f + a.s() * rompe * 0.2, z * f + a.s() * rompe * 0.22])); } p.setXYZ(i, v[0] * w, v[1] * h, v[2] * d); }
  const g = g0.toNonIndexed(); g0.dispose(); g.computeVertexNormals(); return g;
}
/** pedazo de hormigón partido: caras grandes de quiebre y cantos comidos, no una pelota */
function geoCascote() { return geoTrozo(1.05, 0.68, 0.9, 5, 3, 0.36); }
function geoChapa() { const g = new THREE.PlaneGeometry(1, 0.8, 4, 3).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x + Math.sin(y * 7) * 0.05, y, Math.sin(x * 5 + y * 3) * 0.16 + x * x * 0.4); } g.computeVertexNormals(); return g; }
function geoVidrio() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.4, 0, 0.5, -0.25, 0, 0.1, 0.5, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); g.computeVertexNormals(); return g; }

/** hormigón, ladrillo y tierra quebrados: árido, manchas, poros y polvo pegado, con relieve. Sin esto de cerca son piedras de pocas caras y un solo color */
export function quebrado(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRoto;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
 vRoto = transformed * length(instanceMatrix[0].xyz) + instanceColor.rgb * 37.;
#else
 vRoto = transformed;
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRoto; float hR(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float nR(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hR(i), hR(i + vec3(1,0,0)), f.x), mix(hR(i + vec3(0,1,0)), hR(i + vec3(1,1,0)), f.x), f.y), mix(mix(hR(i + vec3(0,0,1)), hR(i + vec3(1,0,1)), f.x), mix(hR(i + vec3(0,1,1)), hR(i + vec3(1,1,1)), f.x), f.y), f.z); }
float altoR(vec3 p){ return nR(p * 3.1) * .6 + nR(p * 9.) * .28 + nR(p * 27.) * .12; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
 float rA = altoR(vRoto), rG = nR(vRoto * 34.); diffuseColor.rgb = (diffuseColor.rgb + .07) * (.95 + .95 * rA); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.8, .72, .63), smoothstep(.45, .7, nR(vRoto * 2.3 + 9.))); diffuseColor.rgb *= 1. - .25 * smoothstep(.72, .86, rG);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float d = dot(dx, r1), c = 1. - smoothstep(8., 40., length(vViewPosition)); normal = normalize(abs(d) * normal - sign(d) * (dFdx(rA) * r1 + dFdy(rA) * r2) * .1 * c); }`);
  }; m.customProgramCacheKey = () => 'quebrado'; return m;
}

export class Escombros {
  grupo = new THREE.Group(); private mallas: THREE.InstancedMesh[] = []; private cap: number[];
  private n = [0, 0, 0, 0, 0, 0]; private D: Float32Array[] = []; // por pieza: pos3 vel3 quat4 giro3 tam3 vida edad suelo humea quieto
  static P = 21; private q = new THREE.Quaternion(); private dq = new THREE.Quaternion(); private p = new THREE.Vector3(); private e = new THREE.Vector3(); private m = new THREE.Matrix4(); private c = new THREE.Color();
  /** se llama por cada pieza que vuela dejando estela */
  alHumear?: (x: number, y: number, z: number, vx: number, vy: number, vz: number, tam: number) => void;
  alPicar?: (tipo: number, x: number, y: number, z: number, v: number) => void;
  /** altura del piso que se suma al lanzar */
  piso = 0;
  /** agujeros abiertos por una SÚPER: devuelve el fondo en ese punto, o 0 si hay calle. Lo que cae ahí sigue hasta abajo */
  hoyo: ((x: number, z: number) => number) | null = null;
  private reloj = 0; materiales: THREE.Material[] = [];
  constructor(densidad: number, sombras: boolean) {
    this.cap = [220, 150, 200, 110, 80, 520].map((v) => Math.round(v * (0.25 + 0.75 * densidad)));
    const std = (o: THREE.MeshStandardMaterialParameters) => { const m = new THREE.MeshStandardMaterial(o); this.materiales.push(m); return m; };
    const G = [geoCascote(), geoChapa(), geoVidrio(), geoTrozo(1, 0.55, 0.7, 31, 2, 0.42), new THREE.BoxGeometry(0.12, 0.12, 1.6), new THREE.TetrahedronGeometry(0.6)];
    const M = [quebrado(std({ color: 0xffffff, roughness: 0.95 })), std({ color: 0xffffff, roughness: 0.42, metalness: 0.75, side: THREE.DoubleSide }), std({ color: 0xffffff, roughness: 0.06, metalness: 0.9, side: THREE.DoubleSide }), quebrado(std({ color: 0xffffff, roughness: 0.9 })), std({ color: 0xffffff, roughness: 0.7, metalness: 0.3 }), quebrado(std({ color: 0xffffff, roughness: 1 }))];
    for (let t = 0; t < TIPOS; t++) { const im = new THREE.InstancedMesh(G[t], M[t], this.cap[t]); im.frustumCulled = false; im.castShadow = sombras && (t === 0 || t === 1 || t === 3); im.receiveShadow = false; im.setColorAt(0, this.c.set(0xffffff)); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.visible = false; im.name = 'fx_escombro' + t; this.mallas.push(im); this.grupo.add(im); this.D.push(new Float32Array(this.cap[t] * Escombros.P)); }
  }
  /** techo del túnel sobre el piso local: ningún pedazo lo pasa */
  tope = Infinity;
  lanzar(tipo: number, az: Azar, x: number, y: number, z: number, vx: number, vy: number, vz: number, tam: number, color: number, vida = 9, humea = 0, suelo = 0) {
    if (this.tope < 1e3) vy = Math.min(vy, Math.sqrt(23 * Math.max(0.01, this.tope - y)));
    y += this.piso; suelo += this.piso; let i = this.n[tipo]; if (i >= this.cap[tipo]) { i = az.i(this.cap[tipo]); } else this.n[tipo]++;
    const d = this.D[tipo], o = i * Escombros.P; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = vx; d[o + 4] = vy; d[o + 5] = vz;
    this.q.set(az.s(), az.s(), az.s(), az.s()).normalize(); d[o + 6] = this.q.x; d[o + 7] = this.q.y; d[o + 8] = this.q.z; d[o + 9] = this.q.w; const g = tipo === VIDRIO ? 14 : 9; d[o + 10] = az.s() * g; d[o + 11] = az.s() * g; d[o + 12] = az.s() * g;
    d[o + 13] = tam * az.r(0.7, 1.3); d[o + 14] = tam * az.r(0.7, 1.3); d[o + 15] = tam * az.r(0.7, 1.3); d[o + 16] = vida * az.r(0.75, 1.25); d[o + 17] = 0; d[o + 18] = suelo; d[o + 19] = humea; d[o + 20] = 0;
    this.c.set(color).multiplyScalar(az.r(0.7, 1.15)); this.mallas[tipo].setColorAt(i, this.c); this.mallas[tipo].instanceColor!.needsUpdate = true;
  }
  actualizar(dt: number) {
    this.reloj += dt; const humo = this.reloj > 0.045; if (humo) this.reloj = 0; const P = Escombros.P;
    for (let t = 0; t < TIPOS; t++) {
      const d = this.D[t], im = this.mallas[t]; if (!this.n[t]) { if (im.visible) { im.visible = false; im.count = 0; } continue; } let vivos = 0;
      for (let i = 0; i < this.n[t]; i++) {
        const o = i * P; d[o + 17] += dt;
        if (d[o + 17] > d[o + 16] + 1) { const u = --this.n[t] * P; if (u !== o) { d.copyWithin(o, u, u + P); const col = im.instanceColor!.array as Float32Array; col.copyWithin(i * 3, (u / P) * 3, (u / P) * 3 + 3); im.instanceColor!.needsUpdate = true; } i--; continue; }
        if (!d[o + 20]) {
          const roce = t === VIDRIO || t === CHAPA ? 0.55 : t === GRAVA ? 0.3 : 0.08, k = Math.exp(-roce * dt); d[o + 3] *= k; d[o + 5] *= k; d[o + 4] = d[o + 4] * k - 12.5 * dt;
          d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt; const piso = d[o + 18] + d[o + 14] * (t === CASCOTE ? 0.3 : 0.1);
          if (d[o + 1] < piso && d[o + 18] === 0 && this.hoyo) { const f = this.hoyo(d[o], d[o + 2]); if (f < 0) { d[o + 18] = f; continue; } }
          if (d[o + 1] < piso) {
            const v = -d[o + 4]; if (v > 5) this.alPicar?.(t, d[o], d[o + 1], d[o + 2], v); d[o + 1] = piso;
            if (d[o + 18] < -2) d[o + 16] = d[o + 17] - 1; // cayó al agua
            if (v < 1.4) { d[o + 20] = 1; if (t !== CASCOTE && t !== GRAVA && t !== LADRILLO) { this.q.set(d[o + 6], d[o + 7], d[o + 8], d[o + 9]); this.e.set(0, 0, 1).applyQuaternion(this.q); const r = Math.atan2(this.e.x, this.e.z); if (t <= VIDRIO) this.q.setFromAxisAngle(this.e.set(1, 0, 0), -Math.PI / 2).premultiply(this.dq.setFromAxisAngle(this.p.set(0, 1, 0), r)); else this.q.setFromAxisAngle(this.p.set(0, 1, 0), r); d[o + 6] = this.q.x; d[o + 7] = this.q.y; d[o + 8] = this.q.z; d[o + 9] = this.q.w; } }
            else { d[o + 4] = v * (t === VIDRIO ? 0.18 : 0.34); d[o + 3] *= 0.62; d[o + 5] *= 0.62; d[o + 10] *= 0.6; d[o + 11] *= 0.6; d[o + 12] *= 0.6; }
          }
          this.q.set(d[o + 6], d[o + 7], d[o + 8], d[o + 9]); this.dq.set(d[o + 10] * dt * 0.5, d[o + 11] * dt * 0.5, d[o + 12] * dt * 0.5, 1).normalize(); if (!d[o + 20]) this.q.premultiply(this.dq).normalize(); d[o + 6] = this.q.x; d[o + 7] = this.q.y; d[o + 8] = this.q.z; d[o + 9] = this.q.w;
          if (humo && d[o + 19] > 0 && d[o + 17] < 2.4) this.alHumear?.(d[o], d[o + 1], d[o + 2], d[o + 3], d[o + 4], d[o + 5], d[o + 19]);
        } else this.q.set(d[o + 6], d[o + 7], d[o + 8], d[o + 9]);
        const f = Math.max(0.001, Math.min(1, d[o + 16] + 1 - d[o + 17])); im.setMatrixAt(i, this.m.compose(this.p.set(d[o], d[o + 1], d[o + 2]), this.q, this.e.set(d[o + 13] * f, d[o + 14] * f, d[o + 15] * f))); vivos++;
      }
      im.count = this.n[t]; im.visible = vivos > 0; im.instanceMatrix.needsUpdate = true;
    }
  }
  vaciar() { this.n.fill(0); for (const m of this.mallas) { m.count = 0; m.visible = false; } }
  liberar() { for (const m of this.mallas) { m.geometry.dispose(); m.dispose(); } for (const m of this.materiales) m.dispose(); }
}

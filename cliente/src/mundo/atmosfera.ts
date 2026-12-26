import * as THREE from 'three';
import type { Contexto, Horario } from '../nucleo/tipos';
import { nieblaColor, nieblaSol, nieblaTinte, type Uniformes } from './materiales';

export interface Clima {
  az: number; elev: number; // sol (rumbo hacia el sol y altura en grados)
  sol: [number, number, number]; fSol: number; // color e intensidad de la luz direccional
  cielo: number; tinte: [number, number, number]; calido: [number, number, number]; // ganancia y tinte del cielo; tinte cerca del sol
  niebla: [number, number, number]; densidad: number; resplandor: [number, number, number];
  amb: number; farol: number; ventana: number; humedad: number; exposicion: number; piso: [number, number, number]; saturacion: number;
}
export const CLIMAS: Record<Horario, Clima> = {
  atardecer: { az: -2.42, elev: 14.5, sol: [1, 0.56, 0.24], fSol: 8.4, cielo: 0.95, tinte: [0.9, 0.84, 0.92], calido: [2.15, 1.0, 0.4], niebla: [0.46, 0.31, 0.235], densidad: 0.00105, resplandor: [1.7, 0.78, 0.26], amb: 0.95, farol: 0.55, ventana: 0.2, humedad: 0.6, exposicion: 0.95, piso: [0.2, 0.13, 0.09], saturacion: 1.15 },
  amanecer: { az: 1.95, elev: 12, sol: [1, 0.66, 0.42], fSol: 5, cielo: 0.95, tinte: [1.0, 0.92, 0.96], calido: [1.7, 1.05, 0.68], niebla: [0.5, 0.42, 0.42], densidad: 0.0016, resplandor: [1.1, 0.62, 0.36], amb: 1.05, farol: 0.5, ventana: 0.22, humedad: 0.85, exposicion: 1.0, piso: [0.17, 0.14, 0.13], saturacion: 1.05 },
  dia: { az: 1.12, elev: 37, sol: [1, 0.87, 0.68], fSol: 7.2, cielo: 1.3, tinte: [0.95, 1.0, 1.08], calido: [1.2, 1.1, 0.95], niebla: [0.52, 0.62, 0.74], densidad: 0.00062, resplandor: [0.42, 0.32, 0.17], amb: 0.76, farol: 0, ventana: 0.03, humedad: 0.35, exposicion: 0.86, piso: [0.3, 0.26, 0.21], saturacion: 1.35 },
  noche: { az: -0.9, elev: 32, sol: [0.42, 0.55, 0.9], fSol: 1.0, cielo: 0.12, tinte: [0.5, 0.68, 1.15], calido: [0.7, 0.85, 1.2], niebla: [0.035, 0.036, 0.052], densidad: 0.0011, resplandor: [0.02, 0.025, 0.04], amb: 1.25, farol: 1, ventana: 0.42, humedad: 0.95, exposicion: 1.35, piso: [0.045, 0.035, 0.03], saturacion: 1.0 },
};
const PARS_CIELO = `uniform sampler2D tCielo; uniform vec4 uSol; uniform float uGiro,uCielo,uElevF,uSat; uniform vec3 uTinte,uCalido,uNiebla,uResp,uDisco; varying vec3 vDir;
vec3 cielo(vec3 d,float disco){ float el=asin(clamp(d.y,-1.,1.)); float s=max(dot(d,uSol.xyz),0.); vec2 u=vec2(atan(d.z,d.x)/6.2831853+uGiro,0.); float e2=max(el,0.); e2=e2<uSol.w?e2*uElevF:uSol.w*uElevF+(e2-uSol.w)*(1.5708-uSol.w*uElevF)/(1.5708-uSol.w); u.y=clamp((.5-e2/3.1415927)/.52,0.002,.955);
 vec3 c=pow(textureLod(tCielo,u,0.).rgb,vec3(2.2))*3.; float l=dot(c,vec3(.25,.65,.1)); c=mix(vec3(l),c,uSat); float cer=pow(s,3.)*.75+smoothstep(.45,0.,el)*.3; c*=mix(uTinte,uCalido,clamp(cer,0.,1.))*uCielo;
 vec3 h=uNiebla+uResp*(pow(s,5.)*.55+pow(s,40.)*.6); c=mix(c,h,exp(-max(el,0.)*11.)*.92); c+=uResp*(pow(s,220.)*1.4+pow(s,24.)*.22); c+=uDisco*disco*smoothstep(.99985,.99994,s); return c; }`;

export class Atmosfera {
  clima: Clima; dirSol = new THREE.Vector3(); luz: THREE.DirectionalLight; cielo: THREE.Mesh; uCielo: Record<string, THREE.IUniform>; entorno?: THREE.WebGLRenderTarget; mirada = new THREE.Vector3(); private dv = new THREE.Vector3(); private c = new THREE.Vector3(); private inv = new THREE.Matrix4(); private tam: number; private largo = 0;
  constructor(private ctx: Contexto, private U: Uniformes, horario: Horario, textura: THREE.Texture, meta: { u: number; elev: number }) {
    const k = (this.clima = CLIMAS[horario]), e = THREE.MathUtils.degToRad(k.elev); this.dirSol.set(Math.sin(k.az) * Math.cos(e), Math.sin(e), Math.cos(k.az) * Math.cos(e));
    nieblaColor.set(k.niebla); nieblaTinte.set(k.resplandor); nieblaSol[3] = 1; ctx.escena.fog = new THREE.FogExp2(new THREE.Color(...k.niebla).getHex(), k.densidad);
    U.uFarol.value = k.farol; U.uVentana.value = k.ventana; U.uHumedad.value = k.humedad; U.uSolC.value.setRGB(...k.sol).multiplyScalar(k.fSol);
    U.uAmbA.value.setRGB(...k.tinte).multiplyScalar(k.cielo * 0.36 * k.amb).lerp(new THREE.Color(...k.calido).multiplyScalar(k.cielo * 0.4), 0.3); U.uAmbB.value.setRGB(...k.piso).multiplyScalar(k.amb * 0.8);
    textura.colorSpace = THREE.NoColorSpace; textura.wrapS = THREE.RepeatWrapping; textura.generateMipmaps = false; textura.minFilter = THREE.LinearFilter; textura.flipY = false; textura.needsUpdate = true;
    const V = (a: number[]) => ({ value: new THREE.Vector3(...a) });
    this.uCielo = { tCielo: { value: textura }, uSol: { value: new THREE.Vector4(this.dirSol.x, this.dirSol.y, this.dirSol.z, e) }, uGiro: { value: meta.u - Math.atan2(this.dirSol.z, this.dirSol.x) / (Math.PI * 2) }, uElevF: { value: Math.min(1.2, meta.elev / k.elev) }, uCielo: { value: k.cielo }, uSat: { value: k.saturacion }, uTinte: V(k.tinte), uCalido: V(k.calido), uNiebla: V(k.niebla), uResp: V(k.resplandor), uDisco: V(k.sol.map((v) => v * (horario === 'noche' ? 1.5 : 40))) };
    this.cielo = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({ uniforms: this.uCielo, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
      fragmentShader: `${PARS_CIELO}\nvoid main(){ gl_FragColor=vec4(cielo(normalize(vDir),1.),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
    this.cielo.frustumCulled = false; this.cielo.renderOrder = 900; this.cielo.name = 'cielo';
    const L = (this.luz = new THREE.DirectionalLight(new THREE.Color(...k.sol), k.fSol)), q = ctx.calidad.sombras; this.tam = ctx.calidad.nivel === 'ultra' ? 95 : ctx.calidad.nivel === 'alto' ? 78 : 55;
    if (q) { L.castShadow = true; L.shadow.mapSize.set(q, q); const S = L.shadow.camera; S.left = S.bottom = -this.tam; S.right = S.top = this.tam; S.near = 1; S.far = 1000; L.shadow.bias = -0.00012; L.shadow.normalBias = 0.05; L.shadow.radius = 1.6; }
  }
  /** PMREM con el cielo, un piso y una franja de ciudad para que los autos reflejen algo más que cielo */
  crearEntorno() {
    const E = new THREE.Scene(), g = new THREE.PMREMGenerator(this.ctx.render), k = this.clima, c = this.cielo.clone(); c.material = (this.cielo.material as THREE.ShaderMaterial).clone(); (c.material as THREE.ShaderMaterial).uniforms = { ...this.uCielo, uDisco: { value: new THREE.Vector3() } }; E.add(c);
    const piso = new THREE.Mesh(new THREE.CircleGeometry(60, 32).rotateX(-Math.PI / 2).translate(0, -1.2, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(...k.piso), fog: false })); E.add(piso);
    const pos: number[] = [], col: number[] = [], sol = Math.atan2(this.dirSol.x, this.dirSol.z); let a = 0, s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    while (a < 6.28) { const d = 0.05 + r() * 0.16, h = 2 + r() * r() * 11, cara = Math.max(0, -Math.cos(a - sol)), b = 0.35 + 0.9 * cara, C = [k.niebla[0] * 0.3 + k.sol[0] * k.fSol * 0.035 * b, k.niebla[1] * 0.3 + k.sol[1] * k.fSol * 0.03 * b, k.niebla[2] * 0.3 + k.sol[2] * k.fSol * 0.03 * b]; if (r() > 0.14) { const x0 = Math.sin(a) * 40, z0 = Math.cos(a) * 40, x1 = Math.sin(a + d) * 40, z1 = Math.cos(a + d) * 40; pos.push(x0, -1.2, z0, x1, -1.2, z1, x1, h, z1, x0, -1.2, z0, x1, h, z1, x0, h, z0); for (let i = 0; i < 6; i++) col.push(...C); } a += d; }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); E.add(new THREE.Mesh(b, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })));
    if (k.farol > 0.9) { // de noche la chapa refleja la fila de faroles, las vidrieras y los carteles de la avenida (corre de norte a sur)
      const p2: number[] = [], c2: number[] = [], Q = (x: number, y: number, z: number, dx: number, dy: number, dz: number, C: number[]) => { const h = dx ? [dx, 0, 0] : [0, dy, 0], w = [0, 0, dz], P = (a: number, b: number) => p2.push(x + h[0] * a + w[0] * b, y + h[1] * a, z + w[2] * b); P(-1, -1); P(1, -1); P(1, 1); P(-1, -1); P(1, 1); P(-1, 1); for (let i = 0; i < 6; i++) c2.push(...C); };
      for (let z = -56; z <= 56; z += 14) for (const l of [-1, 1]) Q(l * 7.5, 7, z, 1.3, 0, 0.9, [26, 15.5, 6.5]);
      const V = [[2.6, 1.7, 0.85], [2.2, 0.35, 0.25], [0.35, 1.1, 2.1], [2.7, 2.1, 1.2], [0.4, 1.6, 0.8], [2.4, 1.1, 0.2]]; for (let z = -52; z < 52; z += 5.5) for (const l of [-1, 1]) if (r() < 0.8) { const C = V[Math.floor(r() * 6)]; Q(l * 13, 0.6, z, 0, 1.5, 2.3, [1.5, 0.95, 0.5]); Q(l * 12.9, 2.9, z, 0, 0.45, 2.3, C); }
      Q(0, -1.15, 0, 9, 0, 55, [0.06, 0.04, 0.022]);
      const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); n.setAttribute('color', new THREE.Float32BufferAttribute(c2, 3)); E.add(new THREE.Mesh(n, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }))); }
    const tm = this.ctx.render.toneMapping; this.ctx.render.toneMapping = THREE.NoToneMapping; this.entorno = g.fromScene(E, 0, 0.1, 100); this.ctx.render.toneMapping = tm; g.dispose(); piso.geometry.dispose(); b.dispose();
    this.ctx.escena.environment = this.entorno.texture; this.ctx.escena.environmentIntensity = k.amb;
  }
  /** Mapa de sombras lejanas: se dibuja una sola vez con todo lo estático (segunda cascada gratis) */
  hornearSombra(estaticos: THREE.Object3D[], lim: [number, number, number, number], n: number) {
    if (this.clima.fSol < 0.3 || !n) return; const { render: r } = this.ctx, rt = new THREE.WebGLRenderTarget(n, n, { depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); rt.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType);
    const cx = (lim[0] + lim[2]) / 2, cz = (lim[1] + lim[3]) / 2, cam = new THREE.OrthographicCamera(); cam.position.set(cx, 0, cz).addScaledVector(this.dirSol, 1500); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld();
    const v = new THREE.Vector3(), m = cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); let a = 1e9, b = -1e9, c = 1e9, d = -1e9, cerca = 100, lejos = 3000; for (const x of [lim[0], lim[2]]) for (const z of [lim[1], lim[3]]) for (const y of [0, 60]) { v.set(x, y, z).applyMatrix4(m); a = Math.min(a, v.x); b = Math.max(b, v.x); c = Math.min(c, v.y); d = Math.max(d, v.y); cerca = Math.min(cerca, -v.z - 60); lejos = Math.max(lejos, -v.z + 60); /* en un mapa grande las puntas quedaban fuera de alcance y salían enteras a la sombra */ }
    cam.left = a; cam.right = b; cam.bottom = c; cam.top = d; cam.near = cerca; cam.far = lejos; cam.updateProjectionMatrix();
    const E = new THREE.Scene(), padres = estaticos.map((o) => o.parent), mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }); for (const o of estaticos) E.add(o); E.overrideMaterial = mat; const prev = r.getRenderTarget(); r.setRenderTarget(rt); r.clear(); r.render(E, cam); r.setRenderTarget(prev); estaticos.forEach((o, i) => padres[i]?.add(o)); mat.dispose();
    this.U.tSombraL.value = rt.depthTexture; this.U.uSombraL.value = 1; (this.U.mSombraL.value as THREE.Matrix4).set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(m); this.rtS = rt;
    // el margen contra el piso que se sombrea solo va en metros: crece con lo que mide cada punto de la sombra, y el shader ya descuenta 0.0011
    const punto = Math.max(b - a, d - c) / n, alto = Math.max(0.2, this.dirSol.y), margen = Math.max(3.2, (punto * Math.sqrt(1 - alto * alto)) / alto); (this.U.mSombraL.value as THREE.Matrix4).elements[14] -= margen / (lejos - cerca) - 0.0011;
  }
  private rtS?: THREE.WebGLRenderTarget;
  actualizar(camara: THREE.Camera) {
    camara.updateMatrixWorld(); this.inv.copy(camara.matrixWorld).invert(); this.dv.copy(this.dirSol).transformDirection(this.inv); nieblaSol[0] = this.dv.x; nieblaSol[1] = this.dv.y; nieblaSol[2] = this.dv.z; this.U.uSolV.value.copy(this.dv);
    if (this.luz.castShadow) { // la caja de sombra va delante de la cámara y se mueve de a un texel para que no hierva
      camara.getWorldDirection(this.mirada); this.mirada.y = 0; this.mirada.normalize(); const p = (this.tam * 2) / this.luz.shadow.mapSize.x; this.c.copy(camara.position).addScaledVector(this.mirada, this.tam * 0.72); this.c.y = 0;
      const u = this.dirSol, rx = u.z, rz = -u.x, l = Math.hypot(rx, rz), dr = (this.c.x * rx + this.c.z * rz) / l, dd = (this.c.x * u.x + this.c.z * u.z) / l, ps = p / Math.max(0.15, u.y), a = Math.round(dr / p) * p - dr, b = Math.round(dd / ps) * ps - dd; this.c.x += (rx / l) * a + (u.x / l) * b; this.c.z += (rz / l) * a + (u.z / l) * b;
      this.luz.target.position.copy(this.c); this.luz.position.copy(this.c).addScaledVector(u, 600); this.luz.target.updateMatrixWorld(); this.luz.updateMatrixWorld();
    }
  }
  liberar() { this.entorno?.dispose(); this.rtS?.dispose(); (this.cielo.material as THREE.Material).dispose(); this.cielo.geometry.dispose(); this.luz.dispose(); (this.uCielo.tCielo.value as THREE.Texture).dispose(); this.ctx.escena.environment = null; this.ctx.escena.fog = null; }
}

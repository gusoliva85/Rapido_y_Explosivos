// Autos en pantalla: 4 llamadas de dibujo por auto (carrocería, vidrios, ruedas, sombra+luces) y una quinta de cerca (estela de llantas).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { AutoVisual, Contexto, DefAuto, EstadoAuto } from '../nucleo/tipos';
import { crearCalcos, LARGO_MAPA, type DatosAuto } from './calcos';

/** Ambiente común a todos los autos. noche 0..1 enciende faros y charcos de luz; reflejo: ciudad que corre sobre la pintura. */
export const ambienteAutos = { noche: { value: 0.25 }, reflejo: { value: 1 }, tiempo: { value: 0 }, /** 1 = garage: tres tubos largos en lugar de la calle */ taller: { value: 0 }, /** alto del cuadro en píxeles: las líneas finas nunca bajan de uno */ alto: { value: 1080 } };
export interface AutoVisualExtra extends AutoVisual { datos: DatosAuto; colorear(c: number): void; /** detalle fijo (0..2) o -1 = según distancia */ detalle: number; /** 0..1 suciedad */ polvo: number; quemado: boolean }

interface Modelo { datos: DatosAuto; cuerpo: THREE.BufferGeometry[]; vidrio: THREE.BufferGeometry[]; rueda: THREE.BufferGeometry[]; fx: THREE.BufferGeometry; disco: THREE.BufferGeometry }
const modelos = new Map<string, Promise<Modelo>>(), calcos = new Map<string, ReturnType<typeof crearCalcos>>(); let cargador: GLTFLoader | null = null;

function geometria(m: THREE.Mesh, E: number) { // enteros compactos -> atributos de three
  const o = m.geometry, g = new THREE.BufferGeometry(), p = o.getAttribute('_pos'), n = o.getAttribute('_nor'), N = p.count, P = new Float32Array(N * 3), Q = new Int8Array(N * 4); for (let i = 0; i < N; i++) { P[i * 3] = p.getX(i) * E; P[i * 3 + 1] = p.getY(i) * E; P[i * 3 + 2] = p.getZ(i) * E; Q[i * 4] = n.getX(i) * 127; Q[i * 4 + 1] = n.getY(i) * 127; Q[i * 4 + 2] = n.getZ(i) * 127; }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 4, true)); g.setAttribute('tono', o.getAttribute('color')); g.setAttribute('mat', o.getAttribute('_mat')); g.setIndex(o.index); g.computeBoundingSphere(); g.boundingSphere!.radius += 0.3; return g;
}
export function cargarModelo(def: DefAuto): Promise<Modelo> {
  let p = modelos.get(def.id); if (p) return p; cargador ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  p = cargador.loadAsync(def.modelo).then((g) => { const datos = g.scene.userData as DatosAuto, d = (g.scene.children.length ? g.scene : g.scene), ge = (k: string) => geometria(d.getObjectByName(k) as THREE.Mesh, datos.escala); return { datos, cuerpo: [0, 1, 2].map((i) => ge('cuerpo' + i)), vidrio: [0, 1, 2].map((i) => ge('vidrio' + i)), rueda: [0, 1].map((i) => ge('rueda' + i)), fx: geometriaFx(datos), disco: geometriaDisco(datos) }; });
  modelos.set(def.id, p); p.catch(() => modelos.delete(def.id)); return p;
}
export function liberarCacheAutos() { for (const p of modelos.values()) void p.then((m) => [...m.cuerpo, ...m.vidrio, ...m.rueda, m.fx, m.disco].forEach((g) => g.dispose())); modelos.clear(); for (const c of calcos.values()) c.textura.dispose(); calcos.clear(); }

// ---------- sombra de contacto, charcos de luz, halos y fogonazos: una sola malla con mezcla premultiplicada
function geometriaFx(d: DatosAuto) {
  const P: number[] = [], C: number[] = [], I: number[] = []; // centro, (dx, dy, tipo, intensidad)
  const cuad = (c: number[], w: number, h: number, tipo: number) => { const b = P.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(c[0], c[1], c[2]); C.push(x * w, y * h, tipo, 1); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const L = d.caja[2], larg = (L[1] - L[0]) / 2, an = d.x + 0.14; cuad([0, 0.025, (L[0] + L[1]) / 2], an * 1.42, larg * 1.18, 0); cuad([0, 0.03, L[1] + 9.5], 5, 9.8, 1); cuad([0, 0.03, L[0] - 1], 2.1, 2.1, 2);
  for (const f of d.luces.faros) cuad([f[0], f[1], f[2] + 0.06], 0.5, 0.5, 3); for (const f of d.luces.opticas) cuad([f[0], f[1], f[2] - 0.05], 0.46, 0.46, 4); for (const e of d.escapes) cuad([e[0], e[1] + 0.03, e[2] - 0.1], 0.42, 0.42, 5);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('esq', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 5), 16); return g;
}
function geometriaDisco(d: DatosAuto) { const g = new THREE.RingGeometry(d.radio * 0.12, d.radio * 0.7, 40, 1); g.rotateY(Math.PI / 2); g.translate(0.112, 0, 0); return g; }

const RUIDO = /* glsl */ `
float azar3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float ruido3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(azar3(i),azar3(i+vec3(1,0,0)),f.x),mix(azar3(i+vec3(0,1,0)),azar3(i+vec3(1,1,0)),f.x),f.y),mix(mix(azar3(i+vec3(0,0,1)),azar3(i+vec3(1,0,1)),f.x),mix(azar3(i+vec3(0,1,1)),azar3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
const V_CAB = /* glsl */ `attribute vec4 tono; attribute vec4 mat; varying vec4 vTono; varying vec4 vDat; varying vec3 vObj; varying vec3 vNo; varying vec3 vMun; varying float vFin; uniform float uAlto; uniform float uQuemado;${RUIDO}`;
const V_POS = /* glsl */ `#include <begin_vertex>
vTono=tono; vDat=vec4(floor(mat.x*15.+.5),mat.y,mat.z,floor(mat.w*15.+.5)); vObj=position; vNo=normal; vFin=1.; float finBias=0.;
if(vDat.x>7.5){ // línea fina: se ensancha hasta cubrir un píxel y pierde contraste en la misma medida
  vec4 c0=vec4(transformed,1.);
#ifdef USE_INSTANCING
  c0=instanceMatrix*c0;
#endif
  vec3 cv=(modelViewMatrix*c0).xyz; float px=length(cv)*2./(projectionMatrix[1][1]*uAlto), e=vDat.x<8.5?.0055:.005, f=dot(normalize(normalMatrix*normal),normalize(cv)), nec=min(vDat.x<8.5?.75*px/max(.3,sqrt(max(0.,1.-f*f))):.62*px,.04);
  if(nec>e){ transformed+=normal*(nec-e); vFin=e/nec; } finBias=px*1.5+.002; }
#ifdef ABOLLA
if(uQuemado>0.){ vec3 q=position*2.1; vec3 ej=position-vec3(0.,.42,clamp(position.z,-1.5,1.5)); transformed-=normalize(ej+1e-4)*uQuemado*(.17*ruido3(q)+.06*ruido3(q*3.)); transformed.y-=uQuemado*.06*smoothstep(.6,1.3,position.y); }
#endif
{ vec4 mp=vec4(transformed,1.);
#ifdef USE_INSTANCING
mp=instanceMatrix*mp;
#endif
vMun=(modelMatrix*mp).xyz; }`;
const F_CAB = /* glsl */ `varying vec4 vTono; varying vec4 vDat; varying vec3 vObj; varying vec3 vNo; varying vec3 vMun; varying float vFin;
uniform vec3 uColor1; uniform vec3 uColor2; uniform float uLuz[9]; uniform float uQuemado; uniform float uBrasa; uniform float uPolvo; uniform float uReflejo; uniform vec2 uPatente; uniform sampler2D uCalcos; uniform float uNoche; uniform float uCalle; uniform float uTaller; uniform float uAviso; uniform vec2 uMarco; uniform float uAvance;
float gPint; float gMugre;${RUIDO}
vec4 leerCalco(vec3 p, vec3 n){ // costados o techo según hacia dónde mira la chapa
  float m=${(1 / LARGO_MAPA).toFixed(6)}; vec2 a=vec2(p.x>0.?.5-p.z*m:.5+p.z*m, (p.x>0.?.28125:.5625)-clamp(p.y,.01,1.45)*m), b=vec2(.5+(p.z-sign(n.z)*smoothstep(.5,.85,abs(n.z))*max(0.,.72-p.y))*m,.75-clamp(p.x,-.96,.96)*m);
  vec4 A=texture2D(uCalcos,a), B=texture2D(uCalcos,b); return mix(B,A,smoothstep(-.06,.06,abs(n.x)*1.15-max(n.y,abs(n.z)*.9))); }`;
/** luces que pasan reflejadas: faroles a los costados y vidrieras (calle) o tubos del techo (taller). p y r en ejes del auto, z hacia adelante. */
const F_LUCES = /* glsl */ `
vec3 alAuto(vec3 v){ return vec3(v.x*uMarco.y-v.z*uMarco.x,v.y,v.x*uMarco.x+v.z*uMarco.y); }
vec3 lucesCalle(vec3 p, vec3 r){ vec3 s=vec3(0.);
  if(r.y>.04){ float t=(7.5-p.y)/r.y; vec2 h=p.xz+r.xz*t; h.y+=uAvance; float i=floor(h.y/24.+.5), lado=mod(i,2.)<.5?1.:-1.; vec2 d=vec2(h.x-lado*5.5,h.y-i*24.); s+=vec3(1.,.66,.34)*7.*exp(-d.x*d.x*.16-d.y*d.y*.05)*exp(-t*.018); }
  float ax=abs(r.x); if(ax>.06){ float g=sign(r.x), t=(10.-g*p.x)/ax, y=p.y+r.y*t, z=p.z+r.z*t+uAvance, w=1.1+t*.03, c=mod(floor(z/7.),48.), a=azar3(vec3(c,g*3.+7.,3.)), b=azar3(vec3(c,g*3.+7.,11.));
    vec3 col=b<.6?vec3(1.,.72,.42):b<.8?vec3(.45,.75,1.):vec3(1.,.3,.38); float v=step(.3,a)*(1.-smoothstep(3.-w,3.+w,abs(z-floor(z/7.)*7.-3.5)))*smoothstep(.2-w,.2+w,y)*(1.-smoothstep(3.6-w,3.6+w,y)); s+=mix(col,vec3(1.,.8,.6),.35)*(1.6+2.6*a*a)*v*exp(-t*.02);
    }
  return s; }
vec3 lucesTaller(vec3 p, vec3 r){ if(r.y<.03) return vec3(0.); float t=(3.3-p.y)/r.y; vec2 h=p.xz+r.xz*t; float w=.12+t*.05; vec3 s=vec3(0.); for(int i=0;i<3;i++){ float x=h.x-(float(i)-1.)*1.55; s+=(i==1?vec3(1.,.96,.9):i==0?vec3(.72,.88,1.):vec3(1.,.84,.66))*((1.-smoothstep(.13-w,.13+w,abs(x)))*7.+1.1*exp(-x*x*6.))*(1.-smoothstep(2.9,3.3,abs(h.y))); } return s; }
/** luz difusa que dejan los faroles al pasar, más el relleno de las vidrieras */
vec3 banoCalle(vec3 p, vec3 n){ vec3 s=vec3(1.,.74,.48)*.42*(abs(n.x)*.8+.2)+vec3(.45,.58,.95)*.4*(n.y*.5+.5); float z=p.z+uAvance, i=floor(z/24.); for(int k=0;k<2;k++){ float j=i+float(k); vec3 L=vec3(mod(j,2.)<.5?5.5:-5.5,7.2-p.y,j*24.-z); L.x-=p.x; float d=dot(L,L); s+=vec3(1.,.7,.4)*112.*max(0.,dot(n,L)/sqrt(d)*.75+.25)/(d+6.); } return s; }`;
const F_COLOR = /* glsl */ `#include <color_fragment>
{ float k=vDat.x; vec3 no=normalize(vNo); vec3 c=vTono.rgb; gPint=(k>.5&&k<2.5)?1.:0.; gMugre=0.;
if(gPint>.5){ c=k<1.5?uColor1:uColor2; vec4 q=leerCalco(vObj,no); c=c*(1.-q.a)+q.rgb; float ce=1.-smoothstep(3.,11.,length(vMun-cameraPosition)); c*=1.+ce*((azar3(floor(vObj*420.))-.5)*.16+(ruido3(vObj*vec3(3.,5.,2.4))-.5)*.05); }
else if(k<3.5&&k>2.5){ vec2 g=vObj.xy*vec2(46.,58.); g=vec2(g.x+g.y*.5,g.y-g.x*.5)*.62; vec2 f=abs(fract(g)-.5); float w=fwidth(g.x)+fwidth(g.y); float l=smoothstep(.36-w,.36+w,max(f.x,f.y)); c=mix(vec3(.002),vec3(.035),mix(l,.4,clamp(w*1.4,0.,1.))); }
else if(k<5.5&&k>4.5){ vec3 b=abs(no); vec2 g=(b.y>b.x&&b.y>b.z?vObj.xz:b.x>b.z?vObj.zy:vObj.xy)*150.; float t=mod(floor(g.x)+floor(g.y),2.); float w=clamp((fwidth(g.x)+fwidth(g.y))*.7,0.,1.); c=mix(mix(vec3(.006),vec3(.04),t),vec3(.018),w); }
else if(k>5.5&&k<6.5){ float s=no.z>0.?1.:-1.; vec2 g=vec2(.5+s*vObj.x/.4,.5-(vObj.y-(s>0.?uPatente.x:uPatente.y))/.13); c=texture2D(uCalcos,vec2(clamp(g.x,.01,.99)*.25,.9375+clamp(g.y,.02,.98)*.0625)).rgb; }
else if(k>7.5&&k<8.5){ vec3 g=normalize(cross(dFdx(vObj),dFdy(vObj))); g*=dot(g,vObj-vec3(0.,.5,clamp(vObj.z,-1.4,1.4)))<0.?-1.:1.; vec4 q=leerCalco(vObj,g); c=mix(uColor1*(1.-q.a)+q.rgb,vec3(.003),vFin*.95); }
// polvo: sube desde los zócalos y detrás de las ruedas
#ifdef ABOLLA
{ float n=ruido3(vObj*vec3(5.,9.,4.)),n2=ruido3(vObj*23.); float b=(1.-smoothstep(.12,.62,vObj.y+n*.22)); gMugre=clamp(uPolvo*(b*.75+.12*n2*n),0.,.85); c=mix(c,vec3(.115,.092,.066),gMugre*.85); }
#endif
if(uQuemado>0.){ float n=ruido3(vObj*7.),n2=ruido3(vObj*31.); vec3 q=mix(vec3(.006),mix(vec3(.05,.045,.042),vec3(.11,.045,.02),n2),smoothstep(.45,.8,n)); c=mix(c,q,uQuemado*(gPint>.5?.97:.85)); }
diffuseColor.rgb=c; }`;
const F_ESCAMAS = /* glsl */ `#include <normal_fragment_maps>
if(gPint>.5){ float d=length(vViewPosition); float f=(1.-smoothstep(2.,8.,d))*(1.-uQuemado)*(1.-gMugre); if(f>.01){ vec3 q=floor(vObj*600.); vec3 o=vObj*85.; normal=normalize(normal+((vec3(azar3(q),azar3(q+7.),azar3(q+13.))-.5)*.05+(vec3(ruido3(o),ruido3(o+9.),ruido3(o+17.))-.5)*.035)*f); } }
if(vDat.x>3.5&&vDat.x<4.5||vDat.x>6.5&&vDat.x<7.5){ vec3 q=vObj*260.; float f=(1.-smoothstep(2.,7.,length(vViewPosition))); normal=normalize(normal+(vec3(ruido3(q),ruido3(q+9.),ruido3(q+17.))-.5)*.28*f); }
if(vDat.x>7.5&&vDat.x<8.5){ normal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))); if(dot(normal,vViewPosition)<0.) normal=-normal; }`;
const F_AO = /* glsl */ `{ float ao=vTono.a; float a2=ao*ao; reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=mix(a2,1.,.12); reflectedLight.directDiffuse*=mix(ao,1.,.55); reflectedLight.directSpecular*=smoothstep(.1,.6,ao); if(gPint>.5) reflectedLight.directSpecular=min(reflectedLight.directSpecular*.7,vec3(1.8));
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect*=mix(a2,1.,.15); clearcoatSpecularDirect=min(clearcoatSpecularDirect*smoothstep(.1,.6,ao)*.5,vec3(2.2)); /* el sol brilla en la chapa, no encandila */
#endif
// faroles que barren la chapa, contorno que la despega del fondo y destello suave al reaparecer
vec3 nm=alAuto(inverseTransformDirection(normal,viewMatrix)); float fr=1.-clamp(dot(normal,geometryViewDir),0.,1.); float f3=fr*fr*fr; float vivo=1.-uQuemado;
if(uCalle>0.) reflectedLight.directDiffuse+=BRDF_Lambert(material.diffuseColor/(1.+1.1*dot(material.diffuseColor,vec3(.33))))*banoCalle(vObj,nm)*uCalle*uNoche*mix(ao,1.,.3)*(gl_FrontFacing?1.:.1);
float arriba=nm.y*.5+.5; reflectedLight.indirectSpecular+=(mix(vec3(.5,.47,.42)*.35,mix(vec3(.55,.3,.13),vec3(.3,.46,.85),arriba),uNoche)*f3*(gPint>.5?1.:.45)*.34*uCalle)*ao*vivo*(gl_FrontFacing?1.:0.);
reflectedLight.indirectSpecular+=vec3(.35,.8,1.)*uAviso*(f3*.4+fr*.03+.004);
}`;
/** la ciudad pasa reflejada: bandas claras y oscuras ancladas al mundo */
const F_REFLEJO = /* glsl */ `#include <lights_fragment_maps>
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
{ vec3 nr=
#ifdef USE_CLEARCOAT
geometryClearcoatNormal;
#else
geometryNormal;
#endif
vec3 r=inverseTransformDirection(reflect(-geometryViewDir,nr),viewMatrix); float h=1.-smoothstep(.02,.5,abs(r.y-.1)); vec2 q=vMun.xz+r.xz*(13./max(.25,length(r.xz))); float e=ruido3(vec3(q*.11,2.))*.65+ruido3(vec3(q*.42,5.))*.35; float k=mix(1.,.62+.62*smoothstep(.25,.75,e),h*uReflejo);
// horizonte marcado: piso oscuro, franja clara justo arriba
k*=mix(.55,1.,smoothstep(-.3,.15,r.y))*(1.+.22*exp(-pow((r.y-.1)*5.,2.))*uReflejo); radiance*=k;
vec3 rl=alAuto(r), luces=uTaller>.5?lucesTaller(vMun,r):uCalle*uNoche>.02?lucesCalle(vObj,rl)*uCalle*uNoche:vec3(0.); float liso=1.-smoothstep(.12,.6,material.roughness); radiance+=luces*liso*(gPint>.5?.12:.3);
#ifdef USE_CLEARCOAT
clearcoatRadiance=clearcoatRadiance*k+luces*mix(.7,.8,uTaller);
#endif
}
#endif`;

interface Uniformes { [k: string]: { value: unknown } }
function material(fisico: boolean, u: Uniformes, abolla: boolean) {
  const m = fisico ? new THREE.MeshPhysicalMaterial({ clearcoat: 0.9, clearcoatRoughness: 0.13 }) : new THREE.MeshStandardMaterial(); m.side = THREE.DoubleSide; m.metalness = 0; m.roughness = 1; if (abolla) m.defines = { ...m.defines, ABOLLA: '' };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + V_CAB).replace('#include <begin_vertex>', V_POS).replace('#include <project_vertex>', '#include <project_vertex>\nif(finBias>0.) gl_Position=projectionMatrix*vec4(mvPosition.xyz*(1.-finBias/length(mvPosition.xyz)),1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + F_CAB + F_LUCES).replace('#include <color_fragment>', F_COLOR).replace('#include <normal_fragment_maps>', F_ESCAMAS)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(mix(gPint>.5?clamp(vDat.y+.08,.38,.7)+.07*(ruido3(vObj*2.3)-.5):max(vDat.y,.12),.95,gMugre),.92,uQuemado*.95);`).replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vDat.z*(gPint>.5?.4:1.)*(1.-gMugre)*(1.-uQuemado*.8);')
      .replace('#include <emissivemap_fragment>', 'if(vDat.w>.5) totalEmissiveRadiance+=vTono.rgb*uLuz[int(vDat.w+.5)]*(1.-uQuemado); if(uBrasa>0.){ float n=ruido3(vObj*vec3(13.,17.,13.)); totalEmissiveRadiance+=vec3(3.2,.42,.04)*uBrasa*smoothstep(.7,.95,n)*ruido3(vObj*47.); }\n if(!gl_FrontFacing&&gPint>.5){ diffuseColor.rgb*=.04; }')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoatF0=vec3(.07); material.clearcoatRoughness=min(1.,material.clearcoatRoughness+.12*ruido3(vObj*3.1)+.3*gMugre); material.clearcoat*=(gPint>.5||(vDat.x>4.5&&vDat.x<5.5)?1.:0.)*(1.-uQuemado)*(1.-gMugre*.85)*(gl_FrontFacing?1.:0.);\n#endif').replace('#include <lights_fragment_maps>', F_REFLEJO).replace('#include <aomap_fragment>', F_AO); };
  m.customProgramCacheKey = () => 'auto' + (fisico ? 'F' : 'S') + (abolla ? 'A' : ''); return m;
}
function materialVidrio(u: Uniformes) {
  const m = new THREE.MeshStandardMaterial({ transparent: true, metalness: 0, roughness: 0.17, side: THREE.FrontSide, depthWrite: false }); m.envMapIntensity = 0.6;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + V_CAB).replace('#include <begin_vertex>', V_POS);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + F_CAB + F_LUCES).replace('#include <color_fragment>', `diffuseColor=vec4(vTono.rgb,vTono.a); gPint=0.; gMugre=0.; if(uQuemado>0.){ float n=ruido3(vObj*5.)+.3*ruido3(vObj*19.); if(n>.55) discard; diffuseColor=vec4(.01,.01,.01,.9); }`)
      .replace('#include <emissivemap_fragment>', 'if(vDat.w>.5) totalEmissiveRadiance+=vTono.rgb*uLuz[int(vDat.w+.5)]*.35*(1.-uQuemado);').replace('#include <lights_fragment_maps>', F_REFLEJO).replace('#include <opaque_fragment>', '{ vec3 es=min(reflectedLight.directSpecular*.4,vec3(1.4))+reflectedLight.indirectSpecular; float f=clamp(max(es.r,max(es.g,es.b)),0.,1.); float a=diffuseColor.a; diffuseColor.a=a+(1.-a)*f; outgoingLight=(outgoingLight-es)*a/max(diffuseColor.a,.001)+es/max(diffuseColor.a,.001); }\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'autoVidrio'; return m;
}
const matFx = (u: Uniformes) => new THREE.ShaderMaterial({
  uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  vertexShader: /* glsl */ `attribute vec4 esq; varying vec2 vU; varying float vT; varying float vI; uniform float uQuemado;
  void main(){ vT=esq.z; vI=1.; vec4 mv; if(vT<2.5){ vU=esq.xy; mv=modelViewMatrix*vec4(position+vec3(esq.x,0.,-esq.y),1.); if(vT<.5) vU=esq.xy; } else { mv=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*vec3(0.,0.,vT<3.5?1.:-1.)); vI=smoothstep(-.05,.55,dot(n,normalize(-mv.xyz))); float r=vT<4.5?.46:.42; if(vT<3.5) r=.5; vU=esq.xy/r; mv.xy+=esq.xy; mv.xyz+=normalize(-mv.xyz)*.12; } gl_Position=projectionMatrix*mv; }`,
  fragmentShader: /* glsl */ `varying vec2 vU; varying float vT; varying float vI; uniform vec2 uCaja; uniform float uSombra; uniform float uNoche; uniform float uFreno; uniform float uFaro; uniform float uFuego; uniform float uQuemado; uniform float uPropio; uniform float uTiempo;
  float tramado(){ return (fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.012; }
  float caja(vec2 p, vec2 b, float r, float s){ vec2 q=abs(p)-b+r; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r; return 1.-smoothstep(-s,s,d); }
  void main(){ vec4 c=vec4(0.);
    if(vT<.5){ float a=.55*caja(vU,uCaja*1.04,.3,.42)+.4*caja(vU,uCaja*.93,.2,.14); c=vec4(0.,0.,0.,a*uSombra); }
    else if(vT<1.5){ vec2 p=vU/vec2(5.,9.8); float z=(1.-p.y)*.5; float l=smoothstep(.0,.22,z)*pow(1.-z,1.6)*1.5; float x=abs(p.x)/(.2+.75*z); float h=exp(-pow(abs(x-.4)*2.2,2.))+.35*exp(-x*x*5.); c.rgb=vec3(1.,.93,.8)*h*l*uNoche*uNoche*uFaro*.27*uPropio*(1.-smoothstep(.6,1.,abs(p.x))); c.rgb*=1.+tramado()*8.; }
    else if(vT<2.5){ float r=length(vU/vec2(1.7,2.1)); float g=max(0.,exp(-r*r*4.5)-.0111); c.rgb=(vec3(1.,.06,.025)*(.022+.085*uFreno)*uNoche*uFaro+vec3(1.,.36,.08)*uFuego*(.1+.35*uNoche)*exp(-r*r*3.))*g; c.rgb=max(vec3(0.),c.rgb+c.rgb*tramado()*14.); }
    else { float r=length(vU); float g=pow(max(0.,1.-r),2.6), n=exp(-r*r*46.); if(vT<3.5) c.rgb=vec3(1.,.95,.86)*(g*.16+n*.8)*vI*(.03+uNoche*1.1*mix(.55,1.,uPropio))*uFaro; else if(vT<4.5) c.rgb=vec3(1.,.07,.03)*(g*.5+n*.35)*vI*(.02+.16*uNoche+.5*uFreno)*uFaro; else { vec2 q=vU; q.y-=.16*uFuego*(.5+.5*sin(uTiempo*61.)); float a=atan(q.y,q.x), o=.78+.13*sin(a*5.+uTiempo*47.)+.09*sin(a*9.-uTiempo*83.); float l=length(q)/max(.05,o*sqrt(uFuego)); c.rgb=(vec3(.5,.7,1.)*2.2*exp(-l*l*34.)+vec3(1.,.8,.35)*3.6*exp(-l*l*13.)+vec3(1.,.3,.04)*1.6*pow(max(0.,1.-l),1.6))*smoothstep(0.,.12,uFuego)*vI; } c.rgb*=1.-uQuemado; }
    gl_FragColor=c;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(0, 0, 0, 'YXZ'), V3 = new THREE.Vector3(), UNO = new THREE.Vector3(1, 1, 1);
const TOPES = [0.21, 0.35, 0.5, 0.66, 0.83, 1.04]; // las mismas marchas que oye el módulo de audio
const envAng = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export async function crearAutoVisual(ctx: Contexto, def: DefAuto, color: number, op: { jugador?: boolean } = {}): Promise<AutoVisualExtra> {
  const md = await cargarModelo(def), d = md.datos, q = ctx.calidad.nivel, fino = q === 'alto' || q === 'ultra', T = q === 'bajo' ? 512 : fino && op.jugador ? 2048 : 1024, ck = def.id + T; let cal = calcos.get(ck); if (!cal) calcos.set(ck, (cal = crearCalcos(def, d, T)));
  const luz = new Float32Array(9), u: Uniformes = { uColor1: { value: new THREE.Color(color) }, uColor2: { value: new THREE.Color(cal.pintura2) }, uLuz: { value: luz }, uQuemado: { value: 0 }, uBrasa: { value: 0 }, uPolvo: { value: 0.34 }, uReflejo: ambienteAutos.reflejo, uPatente: { value: new THREE.Vector2(...d.patentes) }, uCalcos: { value: cal.textura }, uNoche: ambienteAutos.noche, uCalle: { value: 1 }, uTaller: ambienteAutos.taller, uAlto: ambienteAutos.alto, uAviso: { value: 0 }, uMarco: { value: new THREE.Vector2(0, 1) }, uAvance: { value: Math.random() * 300 } };
  const uf: Uniformes = { uCaja: { value: new THREE.Vector2(d.x + 0.14, (d.caja[2][1] - d.caja[2][0]) / 2) }, uSombra: { value: 1 }, uNoche: ambienteAutos.noche, uFreno: { value: 0 }, uFaro: { value: 1 }, uFuego: { value: 0 }, uTiempo: { value: 0 }, uPropio: { value: op.jugador ? 1 : 0.4 }, uQuemado: u.uQuemado };
  const mC = material(fino, u, true), mR = material(false, u, false), mV = materialVidrio(u), mF = matFx(uf), mD = new THREE.MeshStandardMaterial({ color: 0x55585c, metalness: 0.9, roughness: 0.45, transparent: true, opacity: 0, depthWrite: false });
  const grupo = new THREE.Group(), caja = new THREE.Group(), cuerpo = new THREE.Mesh(md.cuerpo[0], mC), vidrio = new THREE.Mesh(md.vidrio[0], mV), ruedas = new THREE.InstancedMesh(md.rueda[0], mR, 4), fx = new THREE.Mesh(md.fx, mF), disco = new THREE.InstancedMesh(md.disco, mD, 4);
  grupo.name = 'auto_' + def.id; cuerpo.castShadow = ruedas.castShadow = ctx.calidad.sombras > 0; cuerpo.receiveShadow = ctx.calidad.sombras > 0; disco.instanceMatrix = ruedas.instanceMatrix; ruedas.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ruedas.frustumCulled = disco.frustumCulled = false; fx.renderOrder = 1; vidrio.renderOrder = 2; disco.visible = false;
  caja.add(cuerpo, vidrio); grupo.add(caja, ruedas, disco, fx); grupo.rotation.order = 'YXZ'; caja.rotation.order = 'YXZ'; ctx.escena.add(grupo);
  let giro = 0, dir = 0, sub = 0, sombra = 1, freno = 0, quemado = false, tQ = 0, fuego = 0, marcha = 0, aviso = 0, gasA = 0, t = Math.random() * 9, nivel = 0; const min = q === 'bajo' ? 1 : 0, hD = [0, 0, 0, 0], pos = [[d.x, d.zD], [-d.x, d.zD], [d.xT, d.zT], [-d.xT, d.zT]];
  const auto: AutoVisualExtra = {
    grupo, datos: d, detalle: -1, polvo: 0.34, get quemado() { return quemado; }, colorear(c) { (u.uColor1.value as THREE.Color).set(c); },
    actualizar(e: EstadoAuto, dt: number) {
      t += dt; ambienteAutos.alto.value = ctx.render.domElement.height; const v = Math.hypot(e.vx, e.vz), vf = e.vx * Math.sin(e.rumbo) + e.vz * Math.cos(e.rumbo);
      // el piso inclina todo el auto; la suspensión mueve sólo la carrocería (en el aire o destruido, todo junto)
      const enP = e.enPiso && e.destruido <= 0, piso = enP && Math.abs(vf) > 1 ? -Math.atan(e.vy / vf) : enP ? grupo.rotation.x : e.cabeceo, k = Math.min(1, dt * 18); grupo.position.set(e.x, e.y, e.z); grupo.rotation.y = e.rumbo;
      grupo.rotation.x += (piso - grupo.rotation.x) * (enP ? k : 1); grupo.rotation.z = enP ? grupo.rotation.z * (1 - k) : e.rolido; const sc = enP ? Math.max(-0.05, Math.min(0.06, e.cabeceo - grupo.rotation.x)) : 0, sr = enP ? 0.072 * Math.tanh(e.rolido / 0.072) : 0; /* tope: la rueda no se sale del guardabarros */ caja.rotation.x += (sc - caja.rotation.x) * Math.min(1, dt * 30); caja.rotation.z += (sr - caja.rotation.z) * Math.min(1, dt * 30);
      sub += ((enP ? 0 : 0.05) - sub) * k; caja.position.y = sub * 0.6 + (enP ? Math.sin(t * 31) * 0.0012 * Math.min(1, v / 40) : 0);
      // ruedas
      giro = (giro + (vf / d.radio) * dt) % (Math.PI * 2); const desliz = v > 6 ? envAng(Math.atan2(e.vx, e.vz) - e.rumbo) : 0, dr = e.derrapando, meta = -e.direccion * 0.42 * (1 - dr) + Math.max(-0.6, Math.min(0.6, desliz)) * dr; dir += (meta - dir) * Math.min(1, dt * 14);
      for (let i = 0; i < 4; i++) { const [x, z] = pos[i], h = enP ? Math.max(-0.05, Math.min(0.05, -caja.rotation.x * z * 0.0 + Math.sin(t * 23 + i * 2.1 + e.x) * 0.004 * Math.min(1, v / 30))) : -0.06; hD[i] += (h - hD[i]) * k; E3.set(x > 0 ? giro : -giro, (i < 2 ? dir : 0) + (x > 0 ? 0 : Math.PI), 0); M.compose(V3.set(x, d.radio + hD[i], z), Q.setFromEuler(E3), UNO); ruedas.setMatrixAt(i, M); } ruedas.instanceMatrix.needsUpdate = true;
      // detalle según distancia
      const dist = ctx.camara.position.distanceTo(grupo.position); nivel = auto.detalle >= 0 ? auto.detalle : dist < (nivel === 0 ? 15 : 13) ? 0 : dist < (nivel === 1 ? 52 : 46) ? 1 : 2; nivel = Math.max(min, nivel); if (cuerpo.geometry !== md.cuerpo[nivel]) { cuerpo.geometry = md.cuerpo[nivel]; vidrio.geometry = md.vidrio[nivel]; ruedas.geometry = md.rueda[nivel ? 1 : 0]; }
      const est = Math.min(1, Math.max(0, (Math.abs(vf) - 9) / 26)); disco.visible = est > 0.02 && nivel < 2 && !quemado; mD.opacity = est * 0.72;
      // luces
      freno += ((e.freno > 0.08 ? 1 : 0) - freno) * Math.min(1, dt * 22); const N = ambienteAutos.noche.value; luz[1] = 0.75 + (op.jugador ? 9 : 5) * N; luz[2] = 0.55 + 1.2 * N + freno * 7; luz[7] = freno * 6 + 0.12; luz[6] = 2.6 + 2 * N; luz[5] = 1.1 + 1.6 * N; luz[8] = 1.5 + 4 * N; const b = (t * 2.6) % 1, g1 = b < 0.5 && (b * 10) % 1 < 0.6 ? 1 : 0, g2 = b >= 0.5 && (b * 10) % 1 < 0.6 ? 1 : 0; luz[3] = 0.35 + g1 * 10; luz[4] = 0.35 + g2 * 10;
      // fogonazo al soltar el gas y en cada cambio hacia arriba
      if (gasA > 0.6 && e.aceleracion < 0.3 && v > 30) fuego = 1; const vr = v / def.velMax; if (marcha < 5 && vr > TOPES[marcha] * 0.96) { if (e.aceleracion > 0.6 && marcha > 0) fuego = 0.85; marcha++; } else if (marcha > 0 && vr < TOPES[marcha - 1] * 0.72) marcha--; gasA += (e.aceleracion - gasA) * Math.min(1, dt * 12); fuego = Math.max(0, fuego - dt * 4.2); uf.uTiempo.value = t % 60; uf.uFreno.value = freno; uf.uFuego.value = fuego * (0.6 + 0.4 * Math.sin(t * 90)) + (e.rebufo > 0.7 ? 0.12 : 0);
      sombra += ((enP ? 1 : 0.15) - sombra) * Math.min(1, dt * 7); uf.uSombra.value = sombra; fx.visible = dist < 140 && e.destruido <= 0 || quemado; uf.uFaro.value = quemado ? 0 : 1; u.uPolvo.value = auto.polvo;
      if (quemado) { tQ += dt; u.uQuemado.value = Math.min(1, tQ * 9); u.uBrasa.value = Math.max(0, 1.1 - tQ * 0.42) * (0.8 + 0.2 * Math.sin(t * 17)); }
      (u.uMarco.value as THREE.Vector2).set(Math.sin(e.rumbo), Math.cos(e.rumbo)); u.uAvance.value = ((((u.uAvance.value as number) + vf * dt) % 336) + 336) % 336; u.uCalle.value = 1 - ambienteAutos.taller.value;
      aviso += ((e.invulnerable > 0.15 && e.destruido <= 0 ? Math.min(1, e.invulnerable) * (0.62 + 0.38 * Math.sin(t * 9)) : 0) - aviso) * Math.min(1, dt * 12); u.uAviso.value = aviso;
    },
    destruir() { if (quemado) return; quemado = true; tQ = 0; }, reparar() { quemado = false; u.uQuemado.value = 0; u.uBrasa.value = 0; uf.uFaro.value = 1; },
    liberar() { grupo.removeFromParent(); ruedas.dispose(); for (const m of [mC, mR, mV, mF, mD]) m.dispose(); },
  };
  return auto;
}

/** Autos de tránsito o estacionados: una sola llamada por modelo y material, sin interior ni luces animadas. Devuelve las mallas ya agregadas a `padre`. */
export async function crearTransito(ctx: Contexto, def: DefAuto, puestos: { x: number; y?: number; z: number; rumbo: number; color?: number }[], padre: THREE.Object3D = ctx.escena) {
  const md = await cargarModelo(def), d = md.datos; let cal = calcos.get(def.id + 512); if (!cal) calcos.set(def.id + 512, (cal = crearCalcos(def, d, 512)));
  const u: Uniformes = { uColor1: { value: new THREE.Color(1, 1, 1) }, uColor2: { value: new THREE.Color(cal.pintura2) }, uLuz: { value: new Float32Array([0, 0.4, 0.3, 0.3, 0.3, 0.6, 0.6, 0.1, 0]) }, uQuemado: { value: 0 }, uBrasa: { value: 0 }, uPolvo: { value: 0.6 }, uReflejo: ambienteAutos.reflejo, uPatente: { value: new THREE.Vector2(...d.patentes) }, uCalcos: { value: cal.textura }, uNoche: ambienteAutos.noche, uCalle: { value: 0 }, uTaller: { value: 0 }, uAlto: ambienteAutos.alto, uAviso: { value: 0 }, uMarco: { value: new THREE.Vector2(0, 1) }, uAvance: { value: 0 } };
  const base = material(false, u, false), previo = base.onBeforeCompile; base.onBeforeCompile = (s, r) => { previo.call(base, s, r); s.fragmentShader = s.fragmentShader.replace('c=k<1.5?uColor1:uColor2;', 'c=k<1.5?vColor.rgb:uColor2;').replace('#include <color_fragment>', ''); }; base.customProgramCacheKey = () => 'autoTransito';
  const n = puestos.length, C = new THREE.InstancedMesh(md.cuerpo[2], base, n), V = new THREE.InstancedMesh(md.vidrio[2], new THREE.MeshStandardMaterial({ color: 0x07090b, roughness: 0.2 }), n), R = new THREE.InstancedMesh(md.rueda[1], base, n * 4), c = new THREE.Color(), A = new THREE.Matrix4();
  puestos.forEach((p, i) => { M.compose(V3.set(p.x, p.y ?? 0, p.z), Q.setFromEuler(E3.set(0, p.rumbo, 0)), UNO); C.setMatrixAt(i, M); V.setMatrixAt(i, M); C.setColorAt(i, c.set(p.color ?? def.colores[i % def.colores.length])); for (let k = 0; k < 4; k++) { const s = k % 2 ? -1 : 1; A.compose(V3.set(s * d.x, d.radio, k < 2 ? d.zD : d.zT), Q.setFromEuler(E3.set(0, s > 0 ? 0 : Math.PI, 0)), UNO).premultiply(M); R.setMatrixAt(i * 4 + k, A); R.setColorAt(i * 4 + k, c.set(0xffffff)); } });
  for (const m of [C, V, R]) { m.computeBoundingSphere(); padre.add(m); } C.castShadow = ctx.calidad.sombras > 0; return [C, V, R];
}

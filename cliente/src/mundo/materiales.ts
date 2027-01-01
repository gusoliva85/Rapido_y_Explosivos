import * as THREE from 'three';
import type { NivelCalidad } from '../nucleo/tipos';

// ---------- Niebla con perspectiva aérea para TODOS los materiales con fog (también autos y efectos) ----------
// Los uniformes son Float32Array: Three los pasa por referencia, así que se actualizan una sola vez por cuadro.
export const nieblaColor = new Float32Array(3), nieblaSol = new Float32Array(4), nieblaTinte = new Float32Array(3);
const UN = { nieblaColor: { value: nieblaColor }, nieblaSol: { value: nieblaSol }, nieblaTinte: { value: nieblaTinte } };
Object.assign(THREE.UniformsLib.fog, UN);
for (const k of Object.keys(THREE.ShaderLib)) { const u = (THREE.ShaderLib as Record<string, { uniforms: Record<string, unknown> }>)[k].uniforms; if (u.fogColor) Object.assign(u, UN); }
const CH = THREE.ShaderChunk as Record<string, string>;
CH.fog_pars_vertex = `#ifdef USE_FOG
varying float vFogDepth; varying vec3 vFogVista;
#endif`;
CH.fog_vertex = `#ifdef USE_FOG
vFogDepth = - mvPosition.z; vFogVista = mvPosition.xyz;
#endif`;
CH.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor; uniform vec3 nieblaColor; uniform vec4 nieblaSol; uniform vec3 nieblaTinte; varying float vFogDepth; varying vec3 vFogVista;
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear; uniform float fogFar;
#endif
vec3 colorNiebla(vec3 v){ float s=max(dot(normalize(v),nieblaSol.xyz),0.); vec3 c=dot(nieblaColor,vec3(1.))>0.?nieblaColor:fogColor; return c+nieblaTinte*(pow(s,5.)*.55+pow(s,40.)*.6); }
#endif`;
CH.fog_fragment = `#ifdef USE_FOG
#ifdef FOG_EXP2
float fogD=length(vFogVista)*fogDensity; float fogFactor=1.-exp(-fogD*(.35+.65*min(fogD,1.6)));
#else
float fogFactor=smoothstep(fogNear,fogFar,vFogDepth);
#endif
vec3 fogC=colorNiebla(vFogVista);
#ifdef TONE_MAPPING
fogC=toneMapping(fogC);
#endif
fogC=linearToOutputTexel(vec4(fogC,1.)).rgb;
#ifdef FOG_ADITIVA
fogC=vec3(0.);
#endif
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogC,fogFactor);
#endif`;

// ---------- Uniformes del mundo ----------
export interface Uniformes { [k: string]: THREE.IUniform }
export function crearUniformes(): Uniformes {
  return { tSup: { value: null }, tSupN: { value: null }, tFach: { value: null }, tFachN: { value: null }, tRuido: { value: null }, tPlano: { value: null }, tLuz: { value: null }, tLoc: { value: null }, tLocM: { value: null }, tInt: { value: null }, uPlano: { value: new THREE.Vector4() },
    tSombraL: { value: null }, mSombraL: { value: new THREE.Matrix4() }, uSombraL: { value: 0 }, uTiempo: { value: 0 }, uFarol: { value: 0 }, uVentana: { value: 0 }, uHumedad: { value: 0.5 }, uColFarol: { value: new THREE.Color(1, 0.62, 0.28) }, uSolV: { value: new THREE.Vector3() }, uSolC: { value: new THREE.Color() }, uAmbA: { value: new THREE.Color() }, uAmbB: { value: new THREE.Color() }, /** 1 si el circuito tiene el túnel del Bajo */ uTunel: { value: 0 }, /** 1 cuando la cúpula del Planetario ya rompió la orilla del lago */ uPlaRoto: { value: 0 } };
}
/** La orilla que se llevó puesta la cúpula del Planetario: el piso de antes se abre ahí, con borde irregular, y se ve el barro de abajo (`costanera/planetario_roto.ts` usa la misma forma) */
export const MORDIDA = { pars: `uniform float uPlaRoto; float segP(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }
bool mordido(vec2 w){ if(uPlaRoto<.5||w.x<-875.||w.x>-780.||w.y<190.||w.y>275.) return false; float d=min(min(segP(w,vec2(-833.,217.),vec2(-829.,222.)),segP(w,vec2(-829.,222.),vec2(-812.,238.))),segP(w,vec2(-812.,238.),vec2(-802.,248.))); return d+(texture2D(tRuido,w*.05).g-.5)*3.<9.3; }\n`, color: 'if(mordido(vMundo.xz)) discard;\n' };
export const CAPAS = ['asfalto', 'baldosa', 'adoquin', 'pasto', 'hormigon', 'ladrillo', 'revoque', 'paver', 'tierra', 'arena', 'piedrita', 'granito', 'laja', 'madera'];
async function arreglo(urls: string[], n: number, srgb: boolean, aniso: number) {
  const datos = new Uint8Array(n * n * 4 * urls.length), c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true })!;
  const imgs = urls.map(async (u) => { const r = await fetch(u); if (!r.ok) throw new Error('Falta ' + u); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); });
  for (let i = 0; i < urls.length; i++) { const b = await imgs[i]; g.drawImage(b, 0, 0, n, n); b.close(); datos.set(g.getImageData(0, 0, n, n).data, i * n * n * 4); }
  const t = new THREE.DataArrayTexture(datos, n, n, urls.length); t.format = THREE.RGBAFormat; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
export async function cargarTexturas(U: Uniformes, nivel: NivelCalidad, ren: THREE.WebGLRenderer) {
  const n = nivel === 'bajo' ? 256 : nivel === 'medio' ? 512 : 1024, an = Math.min(ren.capabilities.getMaxAnisotropy(), nivel === 'bajo' ? 2 : nivel === 'ultra' ? 8 : 4), B = '/texturas/mundo/', F = Array.from({ length: 13 }, (_, i) => i);
  [U.tSup.value, U.tSupN.value, U.tFach.value, U.tFachN.value] = await Promise.all([arreglo(CAPAS.map((c) => B + c + '_c.webp'), n, true, an), arreglo(CAPAS.map((c) => B + c + '_n.webp'), Math.min(512, n), false, an), arreglo(F.map((c) => B + `f${c}_c.webp`), n, true, an), arreglo(F.map((c) => B + `f${c}_n.webp`), Math.min(nivel === 'ultra' ? 1024 : 512, n), false, an)]);
  const ld = new THREE.TextureLoader(), sub = async (u: string, srgb: boolean) => { const t = await ld.loadAsync(B + u); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = false; t.anisotropy = an * 2; t.needsUpdate = true; return t; };
  [U.tLoc.value, U.tLocM.value, U.tInt.value] = await Promise.all([sub('locales_c.webp', true), sub('locales_m.webp', false), sub('interiores_c.webp', true)]);
  // ruido periódico de 4 octavas distintas en RGBA
  const m = 256, d = new Uint8Array(m * m * 4), h = (x: number, y: number, s: number) => { let q = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0; q = Math.imul(q ^ (q >>> 13), 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const r = (x: number, y: number, f: number, s: number) => { const u = (x / m) * f, v = (y / m) * f, X = Math.floor(u), Y = Math.floor(v), k = (t: number) => t * t * (3 - 2 * t), a = k(u - X), b = k(v - Y), w = (q: number) => q % f, l = (p: number, q: number, t: number) => p + (q - p) * t; return l(l(h(w(X), w(Y), s), h(w(X + 1), w(Y), s), a), l(h(w(X), w(Y + 1), s), h(w(X + 1), w(Y + 1), s), a), b); };
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const i = (y * m + x) * 4; for (let c = 0; c < 4; c++) { const f = [4, 8, 16, 64][c]; d[i + c] = 255 * (r(x, y, f, c) * 0.55 + r(x, y, f * 2, c + 9) * 0.3 + r(x, y, f * 4, c + 19) * 0.15); } }
  const t = new THREE.DataTexture(d, m, m); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; U.tRuido.value = t;
}

// ---------- Material base del mundo ----------
export const PARS = `precision highp sampler2DArray;
uniform sampler2DArray tSup,tSupN,tFach,tFachN; uniform sampler2D tRuido,tPlano,tLuz,tSombraL; uniform mat4 mSombraL; uniform vec4 uPlano; uniform float uTunel,uSombraL,uTiempo,uFarol,uVentana,uHumedad; uniform vec3 uColFarol,uSolV,uSolC,uAmbA,uAmbB;
varying vec3 vMundo; varying vec3 vNorM;
// adentro del túnel no llega el cielo: 0 afuera, 1 bien adentro
float enTunel(vec3 p){ if(uTunel<.5||p.y>-.7) return 0.; if(uTunel>1.5) return smoothstep(44.,16.,p.z)*smoothstep(-548.,-515.,p.z)*(1.-step(p.z,-196.)*smoothstep(-284.,-272.,p.x)); /* el cráter de Libertad está a cielo abierto */ return smoothstep(284.,312.,p.z)*(1.-step(-40.,p.x)*smoothstep(474.,446.,p.z)); }
float azg(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float sombraLejos(vec3 p){ if(uSombraL<.5) return 1.; vec3 c=(mSombraL*vec4(p,1.)).xyz; if(any(greaterThan(abs(c.xy-.5),vec2(.495)))) return 1.; vec2 t=1./vec2(textureSize(tSombraL,0)); float s=0.; vec2 f=fract(c.xy/t-.5); vec2 b=(floor(c.xy/t-.5)+.5)*t; float z=c.z-.0011;
 float a=step(z,texture2D(tSombraL,b).r),d=step(z,texture2D(tSombraL,b+vec2(t.x,0.)).r),e=step(z,texture2D(tSombraL,b+vec2(0.,t.y)).r),g=step(z,texture2D(tSombraL,b+t).r); return mix(mix(a,d,f.x),mix(e,g,f.x),f.y); }
vec3 luzFarol(vec3 p,vec3 n){ if(uFarol<.01) return vec3(0.); vec2 u=(p.xz-uPlano.xy)/uPlano.zw; float l=texture2D(tLuz,u).r; return uColFarol*l*uFarol*4.2*exp(-max(p.y,0.)*.2)*(.35+.65*max(n.y,.35)); }
vec3 brilloFarol(vec3 p,vec3 v){ if(uFarol<.01) return vec3(0.); vec2 h=normalize(v.xz+1e-5); float l=0.; for(int i=1;i<5;i++){ vec2 u=(p.xz+h*float(i)*float(i)*2.1-uPlano.xy)/uPlano.zw; float t=texture2D(tLuz,u).r; l+=t*t; } return uColFarol*l*uFarol; }
`;
interface Parche { atributos?: string; vertice?: string; pars?: string; color: string; /** def: rug, met, nMundo, emi, ocl */ clave: string; mundoInst?: boolean }
/** El fragmento `color` puede tocar: diffuseColor, rug, met, nM (normal en mundo), emi, ocl. */
export function materialMundo(U: Uniformes, p: Parche, base: THREE.MeshStandardMaterialParameters = {}, barato = false) {
  // barato: difuso puro con ambiente de dos colores (follaje, celulares)
  const m: THREE.Material = barato ? new THREE.MeshLambertMaterial(base as THREE.MeshLambertMaterialParameters) : new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, ...base });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vMundo; varying vec3 vNorM; uniform float uTiempo;\n${p.atributos ?? ''}`)
      .replace('#include <project_vertex>', `vec4 pM=vec4(transformed,1.); vec3 nM0=objectNormal;
#ifdef USE_INSTANCING
pM=instanceMatrix*pM; nM0=mat3(instanceMatrix)*nM0;
#endif
vMundo=(modelMatrix*pM).xyz; vNorM=mat3(modelMatrix)*nM0;\n${p.vertice ?? ''}\n#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}\n${p.pars ?? ''}`)
      .replace('#include <color_fragment>', `float rug=1.,met=0.,ocl=1.; vec3 emi=vec3(0.); vec3 nM=normalize(vNorM);\n${p.color}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rug,.04,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=met;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(nM,0.)).xyz);\n#ifdef DOUBLE_SIDED\nnormal*=faceDirection;\n#endif')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=emi+diffuseColor.rgb*(luzFarol(vMundo,nM)' + (barato ? '+mix(uAmbB,uAmbA,nM.y*.5+.5)*ocl' : '') + ');')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=ocl; reflectedLight.indirectSpecular*=ocl;' + (barato ? '' : ' { float tu=enTunel(vMundo); if(tu>0.){ vec3 lam=vec3(1.,.74,.45); reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,diffuseColor.rgb*lam*(.62+.3*abs(nM.y)),tu); vec3 es=reflectedLight.indirectSpecular; reflectedLight.indirectSpecular=mix(es,dot(es,vec3(.33))*lam*.32,tu); } }') + (p.clave.startsWith('fachada') ? ' /* vidrios: cielo suave sí, fogonazo de sol no */ reflectedLight.directSpecular=min(reflectedLight.directSpecular*.2,vec3(.3,.27,.22)); reflectedLight.indirectSpecular=min(reflectedLight.indirectSpecular,vec3(.75));' : '') + (p.clave === 'calzada' || p.clave === 'suelo' || p.clave === 'suelocostanera' || p.clave === 'calzada_pisos' ? ` /* piso mojado: el entorno nocturno tiene faroles y carteles pensados para la chapa; acá lo brillante entra al 38 %, casi sin color propio y con techo suave; el azul del cielo queda. El sol directo también tiene techo. */
 { float noP=smoothstep(.7,1.,uFarol); vec3 e=reflectedLight.indirectSpecular; float l=dot(e,vec3(.2126,.7152,.0722)); float br=smoothstep(.06,.5,l); vec3 q=mix(e*.9,mix(vec3(l)*vec3(1.34,.94,.5),e,.08)*.38,br); q/=1.+dot(q,vec3(.2126,.7152,.0722))*2.2; reflectedLight.indirectSpecular=mix(e,q,noP); vec3 d=reflectedLight.directSpecular; float ld=dot(d,vec3(.2126,.7152,.0722)); reflectedLight.directSpecular=d*.7/(1.+ld*mix(.9,2.,noP)); }` : ''))
      .replace('#include <lights_fragment_begin>', CH.lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (getShadow\( directionalShadowMap\[ i \].*?vDirectionalShadowCoord\[ i \] \)) : 1\.0;/, 'vec2 cS=abs(vDirectionalShadowCoord[ i ].xy/vDirectionalShadowCoord[ i ].w-.5); float fS=smoothstep(.44,.49,max(cS.x,cS.y)); float cerca=1.,lejos=1.; if(dot(directLight.direction,geometryNormal)>0.){ if(fS<1.) cerca=$1; if(fS>0.) lejos=sombraLejos(vMundo); } directLight.color*=mix(cerca,lejos,fS);').replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n#ifndef USE_SHADOWMAP\ndirectLight.color*=sombraLejos(vMundo);\n#endif'));
    if (!s.fragmentShader.includes('cS=abs')) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', CH.lights_fragment_begin);
  };
  m.customProgramCacheKey = () => 'mundo_' + p.clave + barato; return m;
}
/** Para lo que tiene que reconocerse de lejos: la bruma lo toca bastante menos */
export function menosNiebla<T extends THREE.Material>(m: T, k = 0.4): T {
  const antes = m.onBeforeCompile, clave = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { antes.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', CH.fog_fragment.replace('length(vFogVista)*fogDensity', `length(vFogVista)*fogDensity*${k.toFixed(2)}`)); }; m.customProgramCacheKey = () => clave + 'lejos'; return m;
}
/** detalle de superficie según aMat.w; se apaga a la distancia para no hervir */
const SILLARES = `if(vMat.w>.02&&vMat.w<.027&&pn.y<.6){ /* .024 sillares de piedra: bloques trabados, cada uno con su tono, junta hundida y chorreaduras del tiempo */ vec3 tS=normalize(vec3(pn.z,0.,-pn.x)+vec3(1e-5,0.,0.)); /* la normal de la cara, no la del relieve: si no, los bloques salen torcidos */ float us=dot(vMundo,tS); vec2 b=vec2(us/1.9,vMundo.y/.8),fw=vec2(length(fwS.xz)/1.9,fwS.y/.8); b.x+=.5*mod(floor(b.y),2.); vec2 c=floor(b),e=.5-abs(fract(b)-.5); float t=fract(sin(dot(c,vec2(12.98,78.23)))*43758.5),k=(1.-smoothstep(.25,.7,max(fw.x,fw.y)))*(vMat.w>.025?.4:1.); vec2 j=1.-smoothstep(vec2(.005,.012),vec2(.012,.03)+fw,e); diffuseColor.rgb*=mix(1.,(.8+.36*t)*(1.-.5*max(j.x,j.y)),k); float ch=texture2D(tRuido,vec2(us*.16,vMundo.y*.018)).g*.6+texture2D(tRuido,vec2(us*.031,vMundo.y*.03)).b*.4; diffuseColor.rgb*=mix(vec3(.6,.59,.57),vec3(1.12),smoothstep(.25,.68,ch)); }`;
const SUPERFICIE = `vec3 fwS=fwidth(vMundo); float fwA=fwidth(dot(vMundo,normalize(vec3(nM.z,0.,-nM.x)+vec3(1e-5,0.,0.))))*22.; /* radianes de acanaladura por punto de pantalla: pasado cierto paso hace muaré, y ahí se apaga */ float cod=floor(vMat.w*5.+.5); if(cod<.5&&vMat.w>.02){ /* .03 granito · .06 césped y hojas chicas · .07 seto recortado: dos capas de hojas con sombra entre ellas · .09 madera */ float ds=length(vViewPosition),k=1.-smoothstep(35.,120.,ds); vec3 tH=normalize(vec3(nM.z,0.,-nM.x)+vec3(1e-5,0.,0.)); bool gr=vMat.w<.045,se=!gr&&vMat.w<.075; vec3 q=gr?vec3(uvS*.42,11.):se?vec3(uvS*.62,3.):vec3(uvS*.38,13.); vec3 tx=texture(tSup,q).rgb,nn=texture(tSupN,q).rgb; float l=dot(tx,vec3(.35,.5,.15)); if(se){ float hu=texture2D(tRuido,uvS*1.7).a*.6+texture2D(tRuido,uvS*.55).b*.4; if(vMat.w>.066){ float kh=1.-smoothstep(14.,55.,ds),so=.3; vec2 ab=vec2(0.); for(int j=0;j<3;j++){ float fj=float(j); vec2 ph=uvS/(.1-.012*fj)+fj*vec2(7.3,3.1); ph+=(texture2D(tRuido,uvS*.9+fj*.3).rg-.5)*1.6; vec2 ch=floor(ph),fh=fract(ph)-.5; float hh=azg(ch+fj*5.7),ah=hh*6.2832,ca=cos(ah),sa=sin(ah); fh=vec2(ca*fh.x-sa*fh.y,sa*fh.x+ca*fh.y); float mh=1.-smoothstep(.4,.47,length(fh*vec2(1.,1.7+.5*hh))+abs(fh.x)*.12); float to=(.55+.3*fj+.75*azg(ch+2.3))*(1.-.35*(1.-smoothstep(.015,.05,abs(fh.y)))); so=mix(so,to,mh); ab=mix(ab,vec2(ca,sa)*(hh-.5),mh); } diffuseColor.rgb*=mix(.95,so,kh)*(.55+.9*hu); nM=normalize(nM+(tH*ab.x+vec3(0.,ab.y,0.))*1.1*kh); } else diffuseColor.rgb*=clamp(.35+l*2.6,.4,1.9)*(.45+1.1*hu); } else diffuseColor.rgb*=mix(1.,clamp(l*(gr?4.6:3.6),.3,1.8),gr?(vMat.w<.027?.3:.75):.9); float f=(se?1.6:.9)*k; if(pn.y<.6) nM=normalize(nM+(tH*(nn.x*2.-1.)+vec3(0.,nn.y*2.-1.,0.))*f); else nM=normalize(nM+vec3(nn.x*2.-1.,0.,1.-nn.y*2.)*f); }
${SILLARES}
if(cod>.5){ float ds=length(vViewPosition); vec3 tH=normalize(vec3(nM.z,0.,-nM.x)+vec3(1e-5,0.,0.));
if(cod<1.5){ if(pn.y<.6){ float ph=dot(vMundo,tH)*22.; float k=(1.-smoothstep(25.,75.,ds))*(1.-smoothstep(.7,1.9,fwA)); float sc=cos(ph); nM=normalize(nM+tH*sin(ph)*.75*k); diffuseColor.rgb*=mix(1.,.72+.34*smoothstep(-.7,.5,sc),k); float ox=smoothstep(.6,.72,r1.r*.55+r2.g*.25+chorro*.25); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.075,.03)*(.6+r2.b),ox*.85); rug=mix(rug,.9,ox); met*=1.-ox; } }
else if(cod<2.5||cod>3.5){ float cap=cod<2.5?4.:6.; vec3 q=vec3(uvS*(cod<2.5?.33:.4),cap); vec3 tx=texture(tSup,q).rgb; vec3 nn=texture(tSupN,q).rgb; float l=dot(tx,vec3(.4,.45,.15)); float pz=cod>4.5?.28:1.; diffuseColor.rgb*=mix(1.,clamp(l*(cod<2.5?3.1:2.),.35,1.7),pz); if(pn.y<.6) nM=normalize(nM+(tH*(nn.x*2.-1.)*.9+vec3(0.,nn.y*2.-1.,0.)*.9)*mix(1.,pz,.7)); else nM=normalize(nM+vec3(nn.x*2.-1.,0.,1.-nn.y*2.)*.9); }
else { float k=1.-smoothstep(12.,40.,ds); vec2 h=uvS*24.; diffuseColor.rgb*=mix(1.,.62+.5*step(.3,fract(h.x))*step(.3,fract(h.y)),k); float pl=texture2D(tRuido,vec2(uvS.x*.35,uvS.y*.08)).b-.5; nM=normalize(nM+tH*pl*1.3); } }
`;
/** Todo lo duro modelado por código + KayKit */
export function materialSolido(U: Uniformes, barato = false) {
  return materialMundo(U, { clave: 'solido', atributos: 'attribute vec4 aCol; attribute vec4 aMat; varying vec3 vCol; varying vec4 vMat;',
    vertice: `vCol=aCol.rgb*aCol.rgb;
#ifdef USE_INSTANCING_COLOR
vCol*=instanceColor;
#endif
vMat=aMat;`, pars: 'varying vec3 vCol; varying vec4 vMat;',
    color: `diffuseColor.rgb=vCol; vec3 pn=abs(nM); vec2 uvS=pn.y>.6?vMundo.xz:(pn.x>pn.z?vMundo.zy:vMundo.xy); vec4 r1=texture2D(tRuido,uvS*.11),r2=texture2D(tRuido,uvS*.9);
float mug=r1.g*.6+r2.b*.4; diffuseColor.rgb*=mix(1.,.62+.76*mug,step(vMat.b,.01)); float chorro=texture2D(tRuido,vec2(uvS.x*.7,uvS.y*.05)).b; if(pn.y<.6) diffuseColor.rgb*=.8+.4*chorro;
rug=clamp(vMat.r+(mug-.5)*.3*(1.-vMat.g*.5),.05,1.); met=vMat.g; ocl=mix(.6,1.,smoothstep(-.1,1.2,vMundo.y));
bool pie=vMat.w>.9; if(pie){ met=0.; diffuseColor.rgb*=.86+.28*texture2D(tRuido,vec2(uvS.x*.021,vMundo.y*.047)).g; if(vMat.g>.5&&pn.y<.5){ float j=fract(vMundo.y/.79),kj=1.-smoothstep(45.,130.,length(vViewPosition)); float js=1.-smoothstep(.07,.13,min(j,1.-j)*2.); diffuseColor.rgb*=1.-js*.5*kj; nM=normalize(nM+vec3(0.,(j<.5?-1.:1.)*js*.5*kj,0.)); } }
${barato ? 'vec3 fwS=fwidth(vMundo); ' + SILLARES + '\n' : SUPERFICIE}float e=pie?0.:vMat.b; if(pie) emi=vCol*uFarol*vMat.b*vec3(1.,.76,.48)*(.45+.75*exp(-mod(vMundo.y+.2,12.)*.22)); if(e>.75) emi=vCol*uColFarol*uFarol*9.*(e-.5); else if(e>.01) emi=vCol*e*7.;` }, {}, barato);
}

// Materiales de los pilotos: buzo dibujado por el sombreador sobre la posición en reposo (nítido a cualquier distancia), piel, pelo, ojos y casco.
import * as THREE from 'three';
import { COLORES, OJOS, PIELES, TINTES, type Aspecto } from './aspectos';

const cargador = new THREE.TextureLoader(), cache = new Map<string, THREE.Texture>();
/** las texturas quedan guardadas: pesan poco y se comparten entre todos los pilotos */
function tex(n: string, color = false) { let t = cache.get(n); if (!t) { t = cargador.load(`/texturas/pilotos/${n}.webp`); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (color) t.colorSpace = THREE.SRGBColorSpace; cache.set(n, t); } return t; }
export async function precargarTexturas() { const l = ['cara_m', 'cara_f', 'pelo_1', 'pelo_2', 'ojo'].map((n) => tex(n, true)).concat(['cara_m_n', 'cara_f_n', 'cara_m_r', 'cara_f_r', 'pelo_1_n', 'pelo_2_n'].map((n) => tex(n))); await Promise.all(l.map((t) => (t.image as HTMLImageElement | null)?.width ? 0 : new Promise<void>((ok) => { const r = () => ((t.image as HTMLImageElement | null)?.width ? ok() : setTimeout(r, 30)); r(); setTimeout(ok, 8000); }))); }

const RUIDO = /* glsl */ `
float az3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ru3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(az3(i),az3(i+vec3(1,0,0)),f.x),mix(az3(i+vec3(0,1,0)),az3(i+vec3(1,1,0)),f.x),f.y),mix(mix(az3(i+vec3(0,0,1)),az3(i+vec3(1,0,1)),f.x),mix(az3(i+vec3(0,1,1)),az3(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec2 hexid(vec2 p){ vec2 r=vec2(1.,1.732),h=r*.5,a=mod(p,r)-h,b=mod(p-h,r)-h; return floor((p-(dot(a,a)<dot(b,b)?a:b))*4.+.5); }
float hexa(vec2 p){ vec2 r=vec2(1.,1.732),h=r*.5,a=mod(p,r)-h,b=mod(p-h,r)-h; vec2 g=dot(a,a)<dot(b,b)?a:b; g=abs(g); return .5-max(dot(g,vec2(.5,.866)),g.x); }`;
/** calcomanías del buzo: pecho a la izquierda, espalda a la derecha. Marcas inventadas */
const calcos = new Map<string, THREE.Texture>();
function calco(apodo: string, claro: boolean, numero: number) {
  const k = `${apodo}|${claro}|${numero}`; const ya = calcos.get(k); if (ya) return ya; const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d')!, tinta = claro ? '#f4f1ea' : '#14161a', F = '"Sofia Sans Extra Condensed","Arial Narrow",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const T = (t: string, x: number, y: number, a: number, w: number, col = tinta, e = '900 italic') => { g.font = `${e} ${a}px ${F}`; g.fillStyle = col; g.fillText(t, x, y, w); }, placa = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 7); g.fill(); };
  g.shadowColor = claro ? 'rgba(10,12,16,.75)' : 'rgba(250,247,240,.75)'; g.shadowBlur = 9;
  // pecho: x de la imagen = izquierda de quien mira
  placa(146, 128, 124, 42, '#c5161f'); T('PAMPERA', 146, 131, 38, 110, '#fff'); placa(366, 128, 118, 42, '#101216'); T('El Rayo', 366, 131, 38, 100, '#f5c13a', 'italic 900'); T('FERNÉ 1890', 146, 184, 30, 112); T('YERBA PORÁ', 366, 184, 30, 112); T('CANAL 7 Y ½', 256, 300, 44, 260); g.fillStyle = tinta; g.fillRect(150, 326, 212, 5);
  g.shadowBlur = 0; T(apodo.toUpperCase(), 768, 128, 92, 400); T(String(numero), 768, 262, 210, 300); T('BUENOS AIRES', 768, 386, 44, 280);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; calcos.set(k, t); if (calcos.size > 24) { const [v, q] = calcos.entries().next().value!; q.dispose(); calcos.delete(v); } return t;
}
export interface Medidas { cuello: number[]; cabeza: number[]; tope: number; hombro: number[]; muneca: number; cadera: number; bota: number; guante: number; collar: number }

const DIBUJO = /* glsl */ `
uniform vec3 uA,uB,uC; uniform int uDis; uniform float uH,uW,uM,uZH,uYB; uniform sampler2D tCalco; uniform float uAn; uniform vec2 uCu;
varying vec3 vRep,vNr; varying float vZ; varying vec3 vBx,vBy;
float borde(float d,float w){ float f=fwidth(d)*.8+1e-5; return smoothstep(w+f,w-f,d); }
/* relieve en metros: pliegues donde la tela se dobla, costuras acolchadas y trama */
float relieve(vec3 p,float z){ float h=0.;
  if(z<.5){ float cin=exp(-pow((p.y-uW-.115)/.07,2.)), axila=smoothstep(.1,.19,abs(p.x))*smoothstep(uH-.2,uH-.02,p.y); h+=(ru3(p*vec3(11.,34.,11.)+3.)-.5)*(.006+.012*cin+.006*axila); h+=(ru3(p*vec3(26.,60.,26.)+vec3(0.,p.x*20.,0.))-.5)*.0028; }
  else if(z<1.5){ float x=abs(p.x),co=exp(-pow((x-(uM+.21)*.5)/.075,2.)),pu=smoothstep(uM-.16,uM-.07,x); h+=(ru3(vec3(p.x*38.,p.yz*13.)+7.)-.5)*(.0045+.012*co+.008*pu); h+=(ru3(vec3(p.x*80.,p.yz*30.))-.5)*.002; }
  else if(z<2.5){ float ro=exp(-pow((p.y-.53)/.09,2.)),to=smoothstep(.42,.27,p.y),in_=smoothstep(uW-.14,uW-.02,p.y); h+=(ru3(p*vec3(12.,36.,12.)+11.)-.5)*(.005+.011*ro+.013*to+.01*in_); h+=(ru3(p*vec3(30.,74.,30.))-.5)*.0022; }
  else if(z<3.5) h+=(ru3(p*vec3(70.,50.,50.))-.5)*.0016;
  else if(z<4.5) h+=(ru3(p*vec3(40.,60.,30.))-.5)*.002*smoothstep(.03,.08,p.y);
  return h; }`;
const COLOR = /* glsl */ `
vec3 P=vRep; float z=floor(vZ+.5); if(z==4.&&P.y>uYB) z=2.; if(z==3.&&abs(P.x)<uM-.05) z=1.; float ax=abs(P.x),fr=vNr.z,rug=.78,met=0.; vec3 A=uA,B=uB,C=uC,c=A; float costura=0.;
float lz=P.z-uZH; if(z<.5&&length(vec2(P.x,P.z-uCu.y))<.088&&P.y>uCu.x-.004-.03*smoothstep(-.02,.07,P.z)) discard; if(z<.5&&P.y>uCu.x+.012) discard; bool torso=z<.5,brazo=z>.5&&z<1.5,pierna=z>1.5&&z<2.5,guante=z>2.5&&z<3.5,bota=z>3.5&&z<4.5,cuello=z>4.5;
float yh=P.y-uH, giroP=atan(P.z+.035,ax-.112); /* pierna: 0 = costado de afuera */
if(uDis==0){ // clásico: costados y hombros en el segundo color, vivo entre los dos
  if(torso){ float d=.155-.05*smoothstep(uW+.05,uH,P.y)*0.-ax+abs(lz+.0)*.35; c=mix(A,B,borde(d,0.)); c=mix(c,C,borde(abs(d-.006),.004)); float ho=-(yh+.012+.0*ax); c=mix(c,B,borde(ho,0.)*step(.055,ax)); c=mix(c,C,borde(abs(ho-.006),.004)*step(.055,ax)); }
  if(brazo){ float d=abs(lz)-.02; c=mix(A,B,step(0.,vNr.y)*borde(d,0.)); c=mix(c,C,step(0.,vNr.y)*borde(abs(d-.004),.003)); }
  if(pierna){ float d=abs(giroP)-.62; c=mix(A,B,borde(d,0.)); c=mix(c,C,borde(abs(d-.08),.05)); } }
else if(uDis==1){ // banda cruzada, a la argentina
  if(torso){ float d=(P.x*sign(fr)+ (P.y-uW-.27)*.72)*.81; c=mix(A,B,borde(abs(d),.062)); c=mix(c,C,borde(abs(abs(d)-.07),.0045)); }
  if(brazo){ float d=abs(ax-(uM+.24)*.5+.07); c=mix(A,B,borde(d,.04)); c=mix(c,C,borde(abs(d-.047),.004)); }
  if(pierna){ float d=abs(P.y-.72+ax*.4); c=mix(A,B,borde(d,.05)); c=mix(c,C,borde(abs(d-.057),.0045)); } }
else if(uDis==2){ // flechas
  if(torso){ float d=P.y-uH+.2-ax*.85; float f=fract(d/.085); float en=step(-.17,d)*step(d,.085*1.); c=mix(A,B,en*borde(abs(f-.5),.27)); c=mix(c,B,step(.085,d)); c=mix(c,C,borde(abs(d-.09),.0045)); }
  if(brazo){ float d=ax-.27-abs(lz)*.9,f=fract(d/.07); c=mix(A,B,step(0.,d)*step(d,.21)*borde(abs(f-.5),.26)); c=mix(c,B,step(d,0.)); }
  if(pierna){ float d=.62-P.y-abs(P.z+.03)*.9,f=fract(d/.07); c=mix(A,B,step(0.,d)*step(d,.21)*borde(abs(f-.5),.26)); } }
else if(uDis==3){ // rayas de carrera de arriba abajo, corridas a un lado
  if(torso||pierna){ float d=abs(P.x-.095); c=mix(A,B,borde(d,.036)); c=mix(c,C,borde(abs(d-.049),.005)); }
  if(brazo){ float d=abs(lz); float ar=step(0.,vNr.y); c=mix(A,B,ar*borde(d,.016)*step(0.,P.x)); c=mix(c,B,step(P.x,0.)*borde(abs(ax-uM+.13),.03)); c=mix(c,C,step(P.x,0.)*borde(abs(abs(ax-uM+.13)-.036),.004)); } }
else if(uDis==4){ // mitades
  float l=step(0.,P.x); c=mix(A,B,l); if(torso) c=mix(c,C,borde(abs(P.x),.007)*step(fr,0.)); if(brazo) c=mix(mix(B,A,l),c,borde(ax-(uM+.21)*.5,0.)),c=mix(c,C,borde(abs(ax-(uM+.21)*.5),.005)); if(pierna) c=mix(c,mix(B,A,l),borde(P.y,.5)),c=mix(c,C,borde(abs(P.y-.5),.005)); }
else { // panal que se deshace
  vec2 q=brazo?vec2(P.x,lz*1.2):torso?vec2(P.x,P.y):vec2(P.z,P.y); vec2 u=q*26.; float hx=hexa(u); vec2 id=hexid(u); float g=torso?smoothstep(uW+.0,uH,P.y):brazo?smoothstep(uM,.2,ax):smoothstep(.75,.3,P.y);
  float r=az3(vec3(id,2.)); float m=smoothstep(.0,.08,hx)*step(r,g*1.05); c=mix(A,B,m); c=mix(c,C,borde(abs(g-.55),.012)*.0+step(.93,r)*m); if(torso) c=mix(c,C,borde(abs(.15-ax),.0045)); }
// partes comunes
if(torso){ // cierre, tapeta, cinturón y charreteras
  float fz=step(0.,fr); costura=max(costura,fz*borde(abs(ax-.017),.0012)); c=mix(c,c*.35,fz*borde(ax,.0035)); float di=step(.5,fract(P.y*190.)); c=mix(c,vec3(.55),fz*borde(ax,.0022)*di); met=mix(met,.8,fz*borde(ax,.0022)*di);
  float ci=abs(P.y-uW-.108); c=mix(c,mix(C,vec3(.03),.55),borde(ci,.021)); costura=max(costura,borde(abs(ci-.017),.0012)); float he=fz*borde(max(ax-.03,ci-.019),0.); c=mix(c,vec3(.5,.5,.52),he); met=mix(met,.9,he); rug=mix(rug,.35,he);
  
  vec2 uv=vec2((P.x*sign(fr))/uAn+.5,(P.y-uW-.13)/(uH+.05-uW-.13)); if(abs(fr)>.25&&uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){ vec4 k=texture2D(tCalco,vec2(uv.x*.5+(fr<0.?.5:0.),uv.y)); c=mix(c,k.rgb/max(k.a,.001),k.a*smoothstep(.25,.4,abs(fr))); } }
if(brazo){ float pu=ax-uM+.082; c=mix(c,C,smoothstep(-.001,.001,pu)*.9); costura=max(costura,borde(abs(abs(pu)-.004),.0011)); costura=max(costura,borde(abs(vNr.y+.95),.02)*.6); }
if(pierna){ costura=max(costura,borde(abs(abs(giroP)-.02),.012)*.7); float ro=max(abs(P.y-.55)-.075,abs(ax-.112)-.052); if(fr>.2){ c*=1.-.14*borde(ro,0.); costura=max(costura,borde(abs(ro),.0011)); costura=max(costura,borde(ro,0.)*borde(abs(fract(P.y*38.)-.5),.03)); } }
if(guante){ vec3 cu=mix(vec3(.028),B*.5,.12); c=vNr.y>-.15?mix(C,vec3(.03),.55):cu; float n=ax-uM; c=mix(c,A,step(.2,vNr.y)*borde(abs(n-.055),.024)*borde(abs(lz),.032)); float pu=n+.002; c=mix(c,A,borde(pu,-.012)); float ve=borde(abs(pu+.004),.011); c=mix(c,vec3(.05),ve); costura=max(costura,borde(abs(abs(pu+.004)-.0095),.001)); rug=.62; if(vNr.y<-.15) rug=.9; }
if(bota){ c=mix(vec3(.035),A,.0); c=mix(c,B,borde(abs(P.z+.075),.03)*step(.05,P.y)*.0); float su=P.y-.019; vec3 bl=C.g>.5?C:vec3(.86); c=mix(c,A,borde(abs(P.y-.075-(P.z+.03)*.25),.013)*step(P.z,.09)); c=mix(c,bl,borde(su,0.)); float ab=P.y-.2; c=mix(c,A,step(0.,ab)); costura=max(costura,borde(abs(ab),.0012)); costura=max(costura,borde(abs(P.z-.085),.001)*step(.025,P.y)); float co=step(.02,P.z)*step(P.z,.085)*step(.3,vNr.y); c=mix(c,vec3(.7),co*borde(abs(fract(P.z*70.)-.5),.16)*borde(abs(ax-.114),.02)); rug=mix(.42,.75,borde(su,0.)); }
if(cuello){ c=mix(A,C,step(uH+.0,P.y)*1.); costura=max(costura,0.); }
c=mix(c,c*.45+vec3(.03),costura*.75);
c*=.93+.14*ru3(P*vec3(420.));`;

/** el buzo entero (con guantes, botas y cuello) en una sola llamada de dibujo */
export function telaBuzo(a: Aspecto, M: Medidas, apodo: string, numero: number) {
  const [, A, B, C] = COLORES[a.buzo === 4 && a.colores === 1 ? 1 : a.colores], L = (h: number) => new THREE.Color(h), lum = (c: THREE.Color) => c.r * 0.3 + c.g * 0.6 + c.b * 0.1, cA = L(A), claro = lum(a.buzo === 1 || a.buzo === 2 ? L(B).lerp(cA, a.buzo === 1 ? 0.5 : 0.3) : cA) < 0.3;
  const u = { uA: { value: cA }, uB: { value: L(B) }, uC: { value: L(C) }, uDis: { value: a.buzo }, uH: { value: M.hombro[1] }, uW: { value: M.cadera }, uM: { value: M.muneca }, uZH: { value: M.hombro[2] }, uYB: { value: M.bota + 0.004 }, uCu: { value: new THREE.Vector2(M.cuello[1], M.cuello[2] + 0.012) }, uAn: { value: M.hombro[0] > 0.18 ? 0.42 : 0.35 }, tCalco: { value: calco(apodo, claro, numero) } };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0 }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float zona; varying vec3 vRep,vNr; varying float vZ; varying vec3 vBx,vBy;').replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>\nvRep=position; vNr=normal; vZ=zona;\n#ifdef USE_SKINNING\nvBx=normalMatrix*(skinMatrix*vec4(1.,0.,0.,0.)).xyz; vBy=normalMatrix*(skinMatrix*vec4(0.,1.,0.,0.)).xyz;\n#else\nvBx=normalMatrix*vec3(1.,0.,0.); vBy=normalMatrix*vec3(0.,1.,0.);\n#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${RUIDO}\n${DIBUJO}`).replace('#include <color_fragment>', `${COLOR}\ndiffuseColor.rgb=c;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rug;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=met;')
      .replace('#include <normal_fragment_maps>', `{ float e=.0022,h0=relieve(P,z); vec3 gr=vec3(relieve(P+vec3(e,0,0),z),relieve(P+vec3(0,e,0),z),relieve(P+vec3(0,0,e),z))-h0; gr/=e; gr*=1.15; vec3 X=normalize(vBx),Y=normalize(vBy),Z=cross(X,Y); vec3 gv=gr.x*X+gr.y*Y+gr.z*Z; gv-=normal*dot(gv,normal); normal=normalize(normal-gv); diffuseColor.rgb*=clamp(1.+h0*32.,.62,1.18); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat contra=pow(1.-saturate(dot(normal,normalize(vViewPosition))),4.); totalEmissiveRadiance+=diffuseColor.rgb*contra*.05;'); };
  m.customProgramCacheKey = () => 'piloto_buzo'; m.userData.u = u; return m;
}
/** sonrisa: las comisuras suben y se abren, los pómulos acompañan */
const BOCA = /* glsl */ `#include <begin_vertex>
{ float ax=abs(position.x), yb=position.y-(uTope-BOCA_Y), de=step(.03,position.z); float co=exp(-pow((ax-.026)/.011,2.)-pow(yb/.012,2.))*de, po=exp(-pow((ax-.036)/.016,2.)-pow((yb-.028)/.016,2.))*de, ce=exp(-pow(ax/.013,2.)-pow(yb/.01,2.))*de; transformed.y+=uRisa*(co*.0085+po*.003-ce*.001); transformed.x+=sign(position.x)*uRisa*co*.004; transformed.z+=uRisa*(po*.003-co*.002); }`.replace('BOCA_Y', '.176');
export function telaPiel(a: Aspecto, M: Medidas) {
  const c = `cara_${a.cuerpo}`, m = new THREE.MeshStandardMaterial({ map: tex(c, true), normalMap: tex(c + '_n'), roughnessMap: tex(c + '_r'), roughness: 1, metalness: 0 }), u = { uPiel: { value: new THREE.Color(PIELES[a.piel]) }, uRisa: { value: 0 }, uCapucha: { value: 0 }, uTope: { value: M.tope } }; m.normalScale.set(0.8, -0.8);
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uRisa,uTope;').replace('#include <begin_vertex>', BOCA); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uPiel; uniform float uCapucha;').replace('#include <map_fragment>', /* glsl */ `vec3 tx=texture2D(map,vMapUv).rgb; const vec3 M=vec3(.4,.185,.086); diffuseColor.rgb=uPiel*pow(tx/M,vec3(1.15)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03),uCapucha);`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(texture2D(roughnessMap,vRoughnessMapUv).g*.9+.02,.36,.85);')
    .replace('#include <lights_fragment_end>', /* la sangre debajo de la piel: la sombra tira a rojo */ '#include <lights_fragment_end>\nreflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,reflectedLight.directDiffuse*vec3(1.06,.99,.96)+diffuseColor.rgb*vec3(.035,.008,.004),.8);'); };
  m.customProgramCacheKey = () => 'piloto_piel'; m.userData.u = u; return m;
}
export function telaPelo(tipo: 1 | 2, tinte: number) {
  const m = new THREE.MeshStandardMaterial({ map: tex(`pelo_${tipo}`, true), normalMap: tex(`pelo_${tipo}_n`), roughness: 0.5, metalness: 0, side: THREE.DoubleSide }), u = { uTinte: { value: new THREE.Color(TINTES[tinte][1]) } }; m.normalScale.set(1, -1);
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTinte;').replace('#include <map_fragment>', /* glsl */ `float lt=dot(texture2D(map,vMapUv).rgb,vec3(.3,.6,.1)); diffuseColor.rgb=uTinte*clamp(lt/PELO_MEDIO,.35,2.2);`.replace('PELO_MEDIO', '.27')); };
  m.customProgramCacheKey = () => 'piloto_pelo' + tipo; m.userData.u = u; return m;
}
export function telaOjos(ojos: number) {
  const m = new THREE.MeshStandardMaterial({ map: tex('ojo', true), roughness: 0.08, metalness: 0 }), u = { uIris: { value: new THREE.Color(OJOS[ojos][1]) } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uIris;').replace('#include <map_fragment>', /* glsl */ `vec3 tx=texture2D(map,vMapUv).rgb; float mx=max(tx.r,max(tx.g,tx.b)),sa=(mx-min(tx.r,min(tx.g,tx.b)))/(mx+.001); diffuseColor.rgb=mix(tx*.82,uIris*(mx*5.),smoothstep(.45,.7,sa)*step(.02,mx));`); };
  m.customProgramCacheKey = () => 'piloto_ojos'; m.userData.u = u; return m;
}

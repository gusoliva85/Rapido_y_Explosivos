// Fotos de cómo queda un auto destruido: node herramientas/mirar-vuelco.mjs <prefijo> <motivo,costado,adelante> ... (motivo 1 explosión, 2 pared; empujón en m/s). Necesita el servidor de desarrollo en 5199.
import { chromium } from 'playwright-core'; import { homedir } from 'node:os'; import { join } from 'node:path';
const [pre,...casos]=process.argv.slice(2);
const nav=await chromium.launch({executablePath:join(homedir(),'.cache/ms-playwright/chromium-1259/chrome-linux64/chrome'),args:['--headless=new','--use-angle=gl-egl','--ignore-gpu-blocklist']}),reloj=setTimeout(()=>{console.error('LIMITE');nav.close()},100000);
try{const p=await nav.newPage({viewport:{width:900,height:506}});p.on('pageerror',e=>console.log('[excepcion]',String(e.stack||e).slice(0,500)));
await p.goto('http://localhost:5199/?correr&ia&circuito=puerto_madero_diques&horario=dia&calidad=medio&auto=naranju');await p.waitForFunction(()=>window.__listo===true,null,{timeout:80000});
await p.evaluate(()=>{const P=window.__juego.partida,cu=P.cuadro.bind(P);P.cuadro=()=>P.post.render(0);window.__av=(n)=>{for(let i=0;i<n;i++)cu(1/60)};window.__av(60*14)});
for(const c of casos){const [m,ix,iz,t]=c.split(',').map(Number);await p.evaluate(async([m,ix,iz])=>{const G=await import('/src/autos/fisica.ts');const P=window.__juego.partida,L=P.logica,j=L.jugador,e=j.e;for(let k=0;k<600&&(e.destruido>0||e.invulnerable>0||Math.hypot(e.vx,e.vz)<40);k++)window.__av(1);const s=Math.sin(e.rumbo),c=Math.cos(e.rumbo);/* ix al costado, iz adelante */G.destruirAuto(e,j.eventos,m,-c*ix+s*iz,m===1?11:7,s*ix+c*iz)},[m,ix,iz]);
let u=0;for(const q of[0.15,0.45,0.8,1.2,1.7,2.3]){await p.evaluate(n=>window.__av(n),Math.round((q-u)*60));u=q;await p.screenshot({path:`${pre}_${casos.indexOf(c)}_${q}.jpg`,quality:80})}}
}finally{clearTimeout(reloj);await nav.close().catch(()=>{})}

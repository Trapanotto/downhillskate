// Runs before everything else: starts every download at once and drives the loading bar. No three.js here, so nothing has to wait for it.
import M from'./manifest.js';import{gunzip}from'./unpack.js';
const WEB='document'in globalThis; // the node tools import the game code too, without a page
const Q=new URLSearchParams(WEB?location.search:''),$=i=>document.getElementById(i);
// phones and tablets get smaller textures, a lighter picture and touch controls
export const TOUCH=Q.has('touch')||WEB&&matchMedia('(hover:none) and (pointer:coarse)').matches;
// graphics built into the processor get the light version too, whatever the screen size
const weak=()=>{try{const g=document.createElement('canvas').getContext('webgl2');if(!g)return false;const x=g.getExtension('WEBGL_debug_renderer_info'),n=g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER)+'';g.getExtension('WEBGL_lose_context')?.loseContext();return/Mali|Adreno|PowerVR|Xclipse|SwiftShader|llvmpipe|Basic Render|Intel(?!.*Arc)|Radeon(\(TM\)|™)? (Vega \d+ )?Graphics|Radeon Vega \d+ Graphics|GeForce (MX|GT |[6-9]\d\dM?\b)/i.test(n)}catch{return false}};
let choice=9;if(WEB)try{choice=JSON.parse(localStorage.getItem('rawrun')||'{}').gfx??9}catch{}
export const LITE=!Q.has('full')&&(Q.has('lite')||TOUCH||WEB&&!(choice>=1&&choice<=3)&&(choice===0||weak()));export const D={lvl:1};
const want=Object.keys(M).filter(k=>LITE?!k.startsWith('tex/'):!k.startsWith('texm/')),total=want.reduce((a,k)=>a+M[k][0],0);
const got={};let dl=0,build=0,shown=-1,top=0,label='Loading the valley';
// one bar for both jobs: bytes received (two thirds) and building the scene (the rest)
export function draw(){const mb=x=>(x/1e6).toFixed(0);top=Math.max(top,Math.min(100,65*dl/total+.35*build));const p=Math.floor(top+1e-6);if(p!==shown){shown=p;$('lp').textContent=p;$('lb').style.transform=`scaleX(${p/100})`;$('load').setAttribute('aria-valuenow',p)}$('lt').textContent=dl<total?`Loading the valley, ${mb(dl)} of ${mb(total)} MB`:label}
export const stage=(t,b)=>{label=t;build=b;draw()};
const store=WEB&&isSecureContext&&'caches'in self&&!Q.has('nocache')?caches.open('ride-assets').catch(()=>null):Promise.resolve(null);
async function fetchOne(k){const[size,hash]=M[k],url=`public/${k}?v=${hash}`,c=await store;const hit=await c?.match(url).catch(()=>null);if(hit){const b=await hit.blob();if(b.size===size){dl+=size;draw();return b}}
 for(let t=0;;t++){let n=0;try{const r=await fetch(url);if(!r.ok)throw Error(r.status);const rd=r.body.getReader(),parts=[];for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;dl+=value.length;draw()}if(n!==size)throw Error('size');const b=new Blob(parts,{type:k.endsWith('avif')?'image/avif':k.endsWith('webp')?'image/webp':'application/octet-stream'});c?.put(url,new Response(b)).catch(()=>{});return b}catch(e){dl-=n;draw();if(t>=3){fail();throw e}await new Promise(q=>setTimeout(q,500*3**t))}}}
export function fail(m='The download was interrupted. Check your connection and reload the page.'){const e=$('le');if(e&&!e.textContent){e.textContent=m;$('lr').hidden=false}}
// the ground under the first frame needs these; browsers send them in this order
const rank=k=>/^data|^env/.test(k)?0:/^models/.test(k)?1:2;if(WEB)for(const k of want.sort((a,b)=>rank(a)-rank(b))){got[k]=fetchOne(k);got[k].catch(()=>{})}
export const blob=k=>got[k]??=fetchOne(k);export const bin=async k=>gunzip(await blob(k));export const json=async k=>JSON.parse(await(await blob(k)).text());
export const bitmap=async(k,o={})=>createImageBitmap(await blob(k),{colorSpaceConversion:'none',premultiplyAlpha:'none',...o});export const TEX=LITE?'texm/':'tex/';
// four stacked grey planes -> RGBA
export async function planes(k,w,h){const m=await bitmap(k),c=new OffscreenCanvas(w,h*4),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(m,0,0);const s=g.getImageData(0,0,w,h*4).data,a=new Uint8Array(w*h*4),n=w*h;for(let p=0;p<4;p++)for(let i=0;i<n;i++)a[i*4+p]=s[(p*n+i)*4];m.close();return a}
// drop cached files of older versions once this one is in
export const tidy=async()=>{const c=await store;if(!c)return;const ok=new Set(Object.keys(M).map(k=>new URL(`public/${k}?v=${M[k][1]}`,location.href).href));for(const r of await c.keys())if(!ok.has(r.url))c.delete(r)};

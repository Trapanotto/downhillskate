import fs from 'fs';import{Worker,isMainThread,workerData,parentPort}from'node:worker_threads';import{gn,fbm,ridged,clamp,lerp,sstep,keys,mulberry}from'../src/noise.js';
import{buildRoad,pos,bank,wallAt,WL,WR,FACE,HW}from'../src/road.js';
const OUT=new URL('../assets_src/raw/data/',import.meta.url);const T0=Date.now(),log=(...a)=>console.log(((Date.now()-T0)/1000).toFixed(1),...a);
const R=buildRoad();
// valley axis = heavily smoothed road, extended both ways
let ax=[];{const S=360;for(let s=0;s<R.N;s+=50){let X=0,Y=0,Z=0,W=0;for(let j=0;j<R.N;j+=10){const w=Math.exp(-(((j-s)/S)**2)/2);X+=R.x[j]*w;Y+=R.y[j]*w;Z+=R.z[j]*w;W+=w}ax.push([X/W,Y/W,Z/W,s])}}
{const ext=(a,b,turn,gr,dir)=>{let h=Math.atan2(b[0]-a[0],-(b[2]-a[2])),p=[...b];const o=[];for(let i=1;i<170;i++){h+=turn*(i<70?1:.2);p=[p[0]+Math.sin(h)*50,p[1]-gr*50*dir,p[2]-Math.cos(h)*50,p[3]+50*dir];o.push(p)}return o};
 const n=ax.length;ax=[...ext(ax[2],ax[0],.012,.045,-1).reverse(),...ax,...ext(ax[n-4],ax[n-1],.014,.008,1)]}
ax.forEach((p,i)=>{const a=ax[Math.max(0,i-1)],b=ax[Math.min(ax.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[2]-a[2]);p.tx=(b[0]-a[0])/l;p.tz=(b[2]-a[2])/l});
const DEP=[[-1500,35],[0,42],[900,70],[1700,120],[2600,190],[3500,185],[4300,120],[5000,60],[5600,14],[6000,2],[9000,1]],LF=[[0,230],[1500,260],[2600,260],[4000,330],[5400,230],[6000,120],[9000,200]],WF=[[0,140],[2000,60],[3000,50],[4200,320],[5500,650],[9000,900]];
function valley(x,z){let W=0,L=0,Y=0,U=0,md=1e18;for(const p of ax){const dx=x-p[0],dz=z-p[2],d2=dx*dx+dz*dz+400;if(d2<md)md=d2}
 for(const p of ax){const dx=x-p[0],dz=z-p[2],d2=dx*dx+dz*dz+400;if(d2>md*6)continue;const w=(md/d2)**4;W+=w;const lat=-p.tz*dx+p.tx*dz;L+=w*(lat>=0?1:-1);Y+=w*p[1];U+=w*p[3]}
 return[Math.sqrt(md)*clamp(L/W*1.0,-1,1),Y/W,U/W]}
function macro(x,z,full){const[L,y,u]=valley(x,z);let h=y;const D=keys(DEP,u),lf=keys(LF,u),wf=keys(WF,u);
 const wx=x+fbm(x/700+3,z/700,3)*420,wz=z+fbm(x/700,z/700+8,3)*420;const amp=sstep(350,2400,Math.abs(L)),big=ridged(wx/3600+4,wz/3600+7,5)-.42,mid=fbm(wx/800,wz/800,5);
 if(L>0){const t=clamp(L/2600);h+=880*t*t*(3-2*t)+.26*L*Math.exp(-L/700)+Math.max(0,L-2600)*.12}
 else{const a=-L;h-=D*sstep(0,1,a/lf);const r=a-lf-wf;if(r>0){const t=clamp(r/2300);h+=1000*t*t*(3-2*t)+.35*r*Math.exp(-r/500)+Math.max(0,r-2300)*.12}}
 h+=amp*(big*1250+mid*120)+sstep(90,600,Math.abs(L)-(L<0?lf+wf:0))*(mid*95+fbm(x/210,z/210,3)*30);return[h,L,u]}
// ---------- far grid + stream-power erosion
const FN=560,FC=36;let cx=0,cz=0;{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<R.N;i++){a=Math.min(a,R.x[i]);b=Math.max(b,R.x[i]);c=Math.min(c,R.z[i]);d=Math.max(d,R.z[i])}cx=(a+b)/2;cz=(c+d)/2;log('road bbox',a|0,b|0,c|0,d|0,'drop',R.y[R.N-1]|0)}
const fx0=cx-FN*FC/2,fz0=cz-FN*FC/2;let H=new Float64Array(FN*FN),Lm=new Float32Array(FN*FN),Um=new Float32Array(FN*FN);
if(isMainThread)for(let j=0;j<FN;j++)for(let i=0;i<FN;i++){const[h,L,u]=macro(fx0+i*FC,fz0+j*FC);const k=j*FN+i;H[k]=h;Lm[k]=L;Um[k]=u}
log('macro');
if(isMainThread){
var lock=new Float32Array(FN*FN);for(let k=0;k<FN*FN;k++){const L=Lm[k],lf=keys(LF,Um[k])+keys(WF,Um[k]);lock[k]=L>0?sstep(120,520,L):sstep(lf-20,lf+260,-L)}
{const n=FN*FN,rec=new Int32Array(n),A=new Float64Array(n),nb=[1,-1,FN,-FN,FN+1,FN-1,-FN+1,-FN-1],dl=[1,1,1,1,1.414,1.414,1.414,1.414];
 const idx=new Uint32Array(n);const jr=mulberry(5),jit=Float32Array.from({length:65536},()=>jr());
 for(let it=0;it<46;it++){for(let k=0;k<n;k++)idx[k]=k;const HH=H;idx.sort((a,b)=>HH[b]-HH[a]);A.fill(1);
  const dd=new Float32Array(n);
  for(let q=0;q<n;q++){const k=idx[q],i=k%FN,j=k/FN|0;rec[k]=k;if(!i||!j||i===FN-1||j===FN-1)continue;let bs=0;for(let m=0;m<8;m++){const s=(H[k]-H[k+nb[m]])/dl[m]*(.6+.8*jit[(k*8+m)&65535]);if(s>bs){bs=s;rec[k]=k+nb[m];dd[k]=dl[m]}}if(rec[k]!==k)A[rec[k]]+=A[k]}
  for(let q=n-1;q>=0;q--){const k=idx[q],r=rec[k];if(r===k)continue;const f=.017*lock[k]*Math.sqrt(A[k])/dd[k];H[k]=(H[k]+f*H[r])/(1+f)}
  // hillslope diffusion / talus
  if(it%2){const C=H.slice();for(let j=1;j<FN-1;j++)for(let i=1;i<FN-1;i++){const k=j*FN+i;const lap=(C[k-1]+C[k+1]+C[k-FN]+C[k+FN])/4-C[k];H[k]+=lap*.22*lock[k]}}}
 log('eroded')}
// broad shape, used to find crests and gullies
const broad=A=>{let a=A;for(let p=0;p<2;p++)for(const st of[1,FN]){const o=new Float64Array(FN*FN);for(let l=0;l<FN;l++){const b=st===1?l*FN:l;let s=0;const q=i=>a[b+clamp(i,0,FN-1)*st];for(let i=-7;i<=7;i++)s+=q(i);for(let i=0;i<FN;i++){o[b+i*st]=s/15;s+=q(i+8)-q(i-7)}}a=o}return a};
let Hb=broad(H);
// limestone bands high on the slopes
for(let k=0;k<FN*FN;k++){const x=fx0+(k%FN)*FC,z=fz0+(k/FN|0)*FC;const m=sstep(.05,.3,fbm(x/1700+9,z/1700,3))*sstep(500,1100,Math.abs(Lm[k]))*lock[k]*.6*(1-sstep(18,70,H[k]-Hb[k]));if(m>0){const b=165+45*gn(x/2600+4,z/2600),o=95*gn(x/900,z/900)+34*gn(x/260+3,z/260),t=(H[k]+o)/b,f=t-Math.floor(t);const st=f<.62?f*.55:lerp(.341,1,sstep(.62,.8,f));H[k]=lerp(H[k],(Math.floor(t)+st)*b-o,m*.85*sstep(-.25,.35,gn(x/420+Math.floor(t)*7.3,z/420)+gn(x/150,z/150+Math.floor(t)*3.1)*.5))}}
Hb=broad(H);for(let k=0;k<FN*FN;k++){const x=fx0+(k%FN)*FC,z=fz0+(k/FN|0)*FC,al=sstep(800,1700,Math.abs(Lm[k]))*lock[k];if(al<=0)continue;const d=H[k]-Hb[k],wx=x+fbm(x/300,z/300+4,2)*110,wz=z+fbm(x/300+7,z/300,2)*110;H[k]+=al*(clamp(d,-70,150)*.62+(ridged(wx/760,wz/760+3,4)-.45)*150*(.35+.65*sstep(-40,60,d)))}
}else H=workerData.H;
const cub=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
const farH=(x,z)=>{let u=clamp((x-fx0)/FC,1,FN-3.001),v=clamp((z-fz0)/FC,1,FN-3.001);const i=u|0,j=v|0,fu=u-i,fv=v-j,r=q=>{const k=(j+q)*FN+i;return cub(H[k-1],H[k],H[k+1],H[k+2],fu)};return cub(r(-1),r(0),r(1),r(2),fv)};
const bil=(A,x,z)=>{let u=clamp((x-fx0)/FC,0,FN-1.001),v=clamp((z-fz0)/FC,0,FN-1.001);const i=u|0,j=v|0,fu=u-i,fv=v-j,k=j*FN+i;return lerp(lerp(A[k],A[k+1],fu),lerp(A[k+FN],A[k+FN+1],fu),fv)};
// ---------- near height field
const M=520,NC=2;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<R.N;i++){x0=Math.min(x0,R.x[i]);x1=Math.max(x1,R.x[i]);z0=Math.min(z0,R.z[i]);z1=Math.max(z1,R.z[i])}
x0=Math.floor((x0-M)/64)*64;z0=Math.floor((z0-M)/64)*64;const NX=Math.ceil((x1+M-x0)/64)*32+1,NZ=Math.ceil((z1+M-z0)/64)*32+1;
const samp=[];for(let s=0;s<R.N;s+=3)samp.push({s,x:R.x[s],y:R.y[s],z:R.z[s],c:Math.cos(R.h[s]),n:Math.sin(R.h[s]),b:R.bank[s],r:R.y[s]-farH(R.x[s],R.z[s])});
const cell=64,hash=new Map();for(const p of samp){const k=Math.floor(p.x/cell)+','+Math.floor(p.z/cell);(hash.get(k)||hash.set(k,[]).get(k)).push(p)}
function nearS(x,z,r){const o=[],a=Math.floor((x-r)/cell),b=Math.floor((x+r)/cell),c=Math.floor((z-r)/cell),d=Math.floor((z+r)/cell);for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const q=hash.get(i+','+j);if(q)for(const p of q)o.push(p)}return o}
// returns [height, |d| to road, s, signed d]
function ground(x,z){let h=farH(x,z);const ps=nearS(x,z,330);const det=fbm(x/60,z/60,4)*2.6+fbm(x/14,z/14,2)*.28;
 if(!ps.length)return[h+det,999,0,999];let W=0,V=0,md=1e9,b=null;for(const p of ps){const d2=(x-p.x)**2+(z-p.z)**2;const w=1/(d2+30)**1.6;W+=w;V+=w*p.r;if(d2<md){md=d2;b=p}}
 md=Math.sqrt(md);h+=V/W*(1-sstep(90,330,md));let dn=sstep(10,60,md);h+=det*dn;
 let sd=(x-b.x)*b.c+(z-b.z)*b.n;
 if(md<70){let W2=0,V2=0;for(const p of ps){const d2=(x-p.x)**2+(z-p.z)**2;if(d2>Math.max(400,md*md*3))continue;const w=1/(d2+.5)**3.5;const lat=(x-p.x)*p.c+(z-p.z)*p.n,sg=lat<0?-1:1,dd=Math.sqrt(d2)*sg;W2+=w;V2+=w*(p.y-p.b*clamp(dd,-4,4)+bank(p.s,Math.abs(dd)<FACE?FACE*sg:dd))}
  h=lerp(V2/W2+fbm(x/9,z/9,2)*.22*sstep(6,14,md),h,sstep(12,70,md))}
 return[h,md,b.s,sd]}
log('near grid',NX,NZ);
const sab=isMainThread?new SharedArrayBuffer(NX*NZ*12):workerData.sab;const NH=new Float32Array(sab,0,NX*NZ),ND=new Float32Array(sab,NX*NZ*4,NX*NZ),NS=new Float32Array(sab,NX*NZ*8,NX*NZ);
if(!isMainThread){const{a,n}=workerData;for(let j=a;j<NZ;j+=n)for(let i=0;i<NX;i++){const g=ground(x0+i*NC,z0+j*NC),k=j*NX+i;NH[k]=g[0];ND[k]=g[3];NS[k]=g[2]}process.exit(0)}
{const n=12;await Promise.all(Array.from({length:n},(_,a)=>new Promise((r,x)=>{const w=new Worker(new URL(import.meta.url),{workerData:{H,sab,a,n},argv:[process.argv[2]]});w.on('exit',r);w.on('error',x)})))}
log('near done');
// ---------- land cover
const slope=(f,x,z,e)=>Math.hypot(f(x+e,z)-f(x-e,z),f(x,z+e)-f(x,z-e))/(2*e);
const nh=(x,z)=>{const u=clamp((x-x0)/NC,0,NX-1.001),v=clamp((z-z0)/NC,0,NZ-1.001),i=u|0,j=v|0,fu=u-i,fv=v-j,k=j*NX+i;return lerp(lerp(NH[k],NH[k+1],fu),lerp(NH[k+NX],NH[k+NX+1],fu),fv)};
const nq=(A,x,z)=>A[clamp(Math.round((z-z0)/NC),0,NZ-1)*NX+clamp(Math.round((x-x0)/NC),0,NX-1)];
const inNear=(x,z)=>x>x0+4&&z>z0+4&&x<x0+(NX-3)*NC&&z<z0+(NZ-3)*NC;
function forest(x,z){const L=bil(Lm,x,z),u=bil(Um,x,z);const sl=slope(farH,x,z,110);const n=fbm(x/420+3,z/420,4),n2=gn(x/90,z/90)*.5+gn(x/37,z/37)*.3;
 let f=(sl-.42)*1.7+n*2.3+n2*.6; if(L>0)f-=.25*sstep(3200,1200,u)+.1; else f+=.35;
 const fl=keys(LF,u)+keys(WF,u);if(L<0&&-L<fl+40&&-L>keys(LF,u)*.75)f-=1.5*sstep(4000,4600,u)+.5; // valley floor pasture
 const alt=farH(x,z)-bil(Um,x,z)*-.07;f-=sstep(1250,1750,alt)*1.2;f-=1.5*sstep(.10,.26,fbm(x/330+11,z/330+5,4))*sstep(350,800,Math.abs(L))*sstep(.95,.6,sl);
 let v=sstep(-.08,.14,f);
 if(inNear(x,z)){const d=nq(ND,x,z),s=nq(NS,x,z);if(Math.abs(d)<300){const w=keys(d>0?WR:WL,s);const e=w>=.7?1:w+n2*.6*(w>.1?1:0);const near=clamp(w>.7?sstep(-.75,-.35,n2)*1:sstep(.42,.5,e*.8));v=lerp(near,v,sstep(45,d>0?110:140,Math.abs(d)))}}
 return v}
const F=2;const CX=(NX-1)/F+1|0,CZ=(NZ-1)/F+1|0,CC=NC*F;
const Fo=new Float32Array(CX*CZ);for(let j=0;j<CZ;j++)for(let i=0;i<CX;i++)Fo[j*CX+i]=forest(x0+i*CC,z0+j*CC);
log('cover');
// canopy height field -> sky visibility
const can=new Float32Array(CX*CZ);for(let j=0;j<CZ;j++)for(let i=0;i<CX;i++){const k=j*CX+i,x=x0+i*CC,z=z0+j*CC,d=Math.abs(nq(ND,x,z));can[k]=nh(x,z)+(d<6?0:Fo[k]*17*sstep(5,12,d))}
const cover=new Uint8Array(CX*CZ*4);
for(let j=0;j<CZ;j++)for(let i=0;i<CX;i++){const k=j*CX+i,x=x0+i*CC,z=z0+j*CC,h=nh(x,z);let vis=0;for(let a=0;a<12;a++){const c=Math.cos(a*Math.PI/6),s=Math.sin(a*Math.PI/6);let t=0;for(const r of[5,9,15,24,38,60,95]){const ii=clamp(Math.round(i+c*r/CC),0,CX-1),jj=clamp(Math.round(j+s*r/CC),0,CZ-1);const e=(can[jj*CX+ii]-h-.8)/r;if(e>t)t=e}vis+=1/(1+t*t)}
 vis/=12;vis*=1-.35*Fo[k]*sstep(5,10,Math.abs(nq(ND,x,z)));const sl=slope(nh,x,z,4);const rock=sstep(1.15,1.5,sl+gn(x/20,z/20)*.25)*sstep(18,40,Math.abs(nq(ND,x,z)));
 cover[k*4]=Fo[k]*255;cover[k*4+1]=rock*255;cover[k*4+2]=clamp(.5+.5*fbm(x/170,z/170,3)*1.6)*255;cover[k*4+3]=vis*255}
log('skyvis');
const fcov=new Uint8Array(FN*2*FN*2*4),F2=FN*2;for(let j=0;j<F2;j++)for(let i=0;i<F2;i++){const x=fx0+i*FC/2,z=fz0+j*FC/2,k=(j*F2+i)*4,sl=slope(farH,x,z,22);fcov[k]=forest(x,z)*255*(1-sstep(1.5,1.9,sl)*.8);fcov[k+1]=sstep(1.3,1.75,sl+gn(x/90,z/90)*.35)*255;fcov[k+2]=clamp(.5+.8*fbm(x/600,z/600,4))*255;
 const e=70,lap=(farH(x+e,z)+farH(x-e,z)+farH(x,z+e)+farH(x,z-e))/4-farH(x,z);fcov[k+3]=clamp(.78-lap/55,.25,1)*255}
log('far cover');
// ---------- trees: x,y,z,scale,rot|type
const rnd=mulberry(77),tr=[];const add=(x,z,type,h,y)=>tr.push(x,y,z,h,rnd()*6.283,type);
const occ=new Map(),okd=(x,z,r)=>{const a=Math.floor(x/4),b=Math.floor(z/4);for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const q=occ.get((a+i)*100000+b+j);if(q)for(const p of q)if((p[0]-x)**2+(p[1]-z)**2<r*r)return false}const k=a*100000+b;(occ.get(k)||occ.set(k,[]).get(k)).push([x,z]);return true};
const kind=(x,z,s)=>{const c=.42+gn(x/160,z/160)*.55+gn(x/30,z/30)*.3;return rnd()<c?0:1+(rnd()*3|0)}; // 0 spruce 1 beech 2 maple 3 ash
// near ring, dense
for(let z=z0+6;z<z0+(NZ-4)*NC;z+=4.2)for(let x=x0+6;x<x0+(NX-4)*NC;x+=4.2){const px=x+(rnd()-.5)*4,pz=z+(rnd()-.5)*4,d=nq(ND,px,pz),a=Math.abs(d);const f=Fo[clamp(Math.round((pz-z0)/CC),0,CZ-1)*CX+clamp(Math.round((px-x0)/CC),0,CX-1)];
 const s=nq(NS,px,pz);const dens=a<60?1:a<200?.62:.42;if(rnd()>f*dens)continue;const[w,wh]=wallAt(s,d>0?1:-1);const lim=w?(FACE+(w.t==='cliff'?6:3.2)):6.8;if(a<lim)continue;
 const edge=a<14||f<.85;if(!okd(px,pz,a<60?3.3:4.2))continue;let t=kind(px,pz,s);if(edge&&rnd()<.45)t=1+(rnd()*3|0);let h=t===0?lerp(17,31,rnd()):lerp(12,23,rnd());if(edge)h*=.62+.3*rnd();if(w&&a<lim+4)h*=.6;
 const y=nh(px,pz);add(px,pz,t,h,y-.15)}
log('near trees',tr.length/6);
// lone meadow trees and hedge lines
for(let i=0;i<2600;i++){const x=x0+rnd()*(NX-2)*NC,z=z0+rnd()*(NZ-2)*NC,d=nq(ND,x,z);if(Math.abs(d)<13)continue;const k=clamp(Math.round((z-z0)/CC),0,CZ-1)*CX+clamp(Math.round((x-x0)/CC),0,CX-1);if(Fo[k]>.2)continue;const n=gn(x/75+20,z/75);if(rnd()>sstep(.18,.5,n)+.05)continue;if(!okd(x,z,5))continue;const s=nq(NS,x,z);if(s>5650&&Math.abs(d)<160&&rnd()<.6)continue;const t=rnd()<.25?0:1+(rnd()*3|0);add(x,z,t,t?lerp(7,16,rnd()):lerp(9,20,rnd()),nh(x,z)-.15)}
const nNear=tr.length/6;
// far ring: hillsides out to ~3.4 km from the road
{const G=9.5;const rs=samp.filter((_,i)=>i%40===0);for(let z=fz0+800;z<fz0+FN*FC-800;z+=G)for(let x=fx0+800;x<fx0+FN*FC-800;x+=G){if(inNear(x,z))continue;let md=1e18;for(const p of rs){const q=(x-p.x)**2+(z-p.z)**2;if(q<md)md=q}if(md>2900**2)continue;const dn=md<1300**2?1:.62;if(rnd()>dn)continue;const px=x+(rnd()-.5)*9,pz=z+(rnd()-.5)*9;const u=clamp((px-fx0)/FC*2,0,F2-1)|0,v=clamp((pz-fz0)/FC*2,0,F2-1)|0;if(rnd()*255>fcov[(v*F2+u)*4])continue;const c=.5+gn(px/200,pz/200)*.6;const t=rnd()<c?0:1+(rnd()*3|0);add(px,pz,t,(t?lerp(13,22,rnd()):lerp(17,30,rnd()))*(dn<1?1.2:1),farH(px,pz)-.4)}}
log('all trees',tr.length/6,'near',nNear);
const W=(n,a)=>fs.writeFileSync(new URL(n,OUT),Buffer.from(a.buffer,a.byteOffset,a.byteLength));
W('near_h.bin',NH);W('near_d.bin',Float32Array.from(ND,v=>v));W('far_h.bin',Float32Array.from(H));W('near_cover.bin',cover);W('far_cover.bin',fcov);W('trees.bin',Float32Array.from(tr));
fs.writeFileSync(new URL('world.json',OUT),JSON.stringify({x0,z0,NX,NZ,NC,CX,CZ,CC,fx0,fz0,FN,FC,F2,nNear,nTrees:tr.length/6}));
// debug map
const D=Buffer.alloc(NX*NZ*3);for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i,c=(Math.min(CZ-1,j>>1)*CX+Math.min(CX-1,i>>1))*4;const hx=(NH[Math.min(k+1,NX*NZ-1)]-NH[Math.max(0,k-1)])/4;let sh=clamp(.6-hx*.6,.1,1);const v=cover[c+3]/255,f=cover[c]/255;const rd=Math.abs(ND[k])<3.3;D[k*3]=rd?255:sh*v*lerp(150,40,f);D[k*3+1]=rd?255:sh*v*lerp(210,90,f);D[k*3+2]=rd?255:sh*v*lerp(90,50,f)}
fs.writeFileSync(process.argv[2]+'/map.ppm',Buffer.concat([Buffer.from(`P6 ${NX} ${NZ} 255\n`),D]));
const E=Buffer.alloc(F2*F2*3);for(let j=0;j<F2;j++)for(let i=0;i<F2;i++){const x=fx0+i*FC/2,z=fz0+j*FC/2,k=j*F2+i;const hx=(farH(x+18,z)-farH(x-18,z))/36+(farH(x,z+18)-farH(x,z-18))/36*.5;const sh=clamp(.55-hx*.5,.05,1),f=fcov[k*4]/255,r=fcov[k*4+1]/255;E[k*3]=sh*lerp(lerp(150,40,f),190,r);E[k*3+1]=sh*lerp(lerp(210,90,f),185,r);E[k*3+2]=sh*lerp(lerp(90,50,f),180,r)}
fs.writeFileSync(process.argv[2]+'/far.ppm',Buffer.concat([Buffer.from(`P6 ${F2} ${F2} 255\n`),E]));log('written');

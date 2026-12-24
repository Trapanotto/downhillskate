// The road: plan, profile and everything standing beside it. Used by tools/ and by the game.
import {gn,clamp,lerp,sstep,keys} from './noise.js';
export const HW=3.3;           // half width of asphalt
export const FACE=4.35;        // lateral position of right/left wall faces
// [length m, turn deg (+ = right), grade %]
const SEG=[[60,0,3],[140,-4,6],[160,10,7],[220,-8,8],[120,-22,8],[200,6,7],[110,30,7],[180,-5,8],[90,-35,7],[60,0,7],
[95,85,6],[130,-10,7],[80,-60,6],[260,5,8.5],[100,28,8],[160,-8,8],
[80,-70,6],[120,6,7],[70,62,6.5],[180,-12,8],[70,-58,6.5],[240,8,8.5],[90,40,7],[110,-15,7],
[300,-12,9],[120,20,7],[60,0,5.5],[78,-160,4.5],[110,18,6.5],[260,14,8],[60,0,6],[82,152,4.5],[150,-14,7],
[300,-10,8.5],[110,-30,8],[180,12,8],[90,34,7.5],[520,-4,9.5],[130,-25,7.5],[100,45,5.5],[160,-8,4],[90,-50,3],[200,6,1.5],[260,0,.6]];
export const FINISH=6150, START=26;
function smooth(a,r,it){let b=a;for(let k=0;k<it;k++){const c=new Float64Array(b.length);let s=0;const n=b.length;for(let i=-r;i<=r;i++)s+=b[clamp(i,0,n-1)];for(let i=0;i<n;i++){c[i]=s/(2*r+1);s+=b[clamp(i+r+1,0,n-1)]-b[clamp(i-r,0,n-1)]}b=c}return b}
export function buildRoad(){
 let N=1;for(const s of SEG)N+=s[0];
 let k=new Float64Array(N),g=new Float64Array(N),i=0;
 for(const[l,t,gr]of SEG)for(let j=0;j<l;j++,i++){k[i]=t*Math.PI/180/l;g[i]=gr/100}
 k[N-1]=0;g[N-1]=g[N-2];
 k=smooth(k,9,3);g=smooth(g,25,3);
 // faint irregularity: no real road is a perfect arc
 for(let i=0;i<N;i++){k[i]+=gn(i/70,3.3)*.0006*sstep(0,100,i);g[i]+=gn(i/55,9.1)*.006}
 const x=new Float64Array(N),y=new Float64Array(N),z=new Float64Array(N),h=new Float64Array(N),bank=new Float64Array(N);
 for(let i=1;i<N;i++){h[i]=h[i-1]+k[i-1];const m=(h[i]+h[i-1])/2;x[i]=x[i-1]+Math.sin(m);z[i]=z[i-1]-Math.cos(m);y[i]=y[i-1]-g[i-1]}
 const kb=smooth(k,8,2);for(let i=0;i<N;i++)bank[i]=clamp(kb[i]*2.2,-.055,.055); // superelevation: >0 = right side lower
 return{N,x,y,z,h,k,g,bank}}
export function at(R,s,o={}){s=clamp(s,0,R.N-1.001);const i=s|0,f=s-i;const j=i+1,{x,y,z,h,k,g,bank:b}=R;o.x=x[i]+(x[j]-x[i])*f;o.y=y[i]+(y[j]-y[i])*f;o.z=z[i]+(z[j]-z[i])*f;o.h=h[i]+(h[j]-h[i])*f;o.k=k[i]+(k[j]-k[i])*f;o.g=g[i]+(g[j]-g[i])*f;o.bank=b[i]+(b[j]-b[i])*f;return o}
export function pos(R,s,d,o={}){const a=at(R,s,o);o.px=a.x+Math.cos(a.h)*d;o.pz=a.z+Math.sin(a.h)*d;o.py=a.y-a.bank*d;return o}

// side: +1 right, -1 left. h: height. lean: metres leant back per metre
export const WALLS=[
 {t:'conc',side:1,s0:252,s1:335,h:1.25},{t:'conc',side:1,s0:392,s1:598,h:3.7,peak:1,lean:.08},{t:'slate',side:1,s0:640,s1:768,h:1.1},{t:'conc',side:1,s0:930,s1:1024,h:1.5},
 {t:'crib',side:1,s0:1332,s1:1462,h:5.2,lean:.45},{t:'slate',side:1,s0:1648,s1:1772,h:2.1,lean:.1},{t:'conc',side:1,s0:2012,s1:2156,h:3.1,lean:.08},
 {t:'slate',side:1,s0:2168,s1:2336,h:3.9,lean:.12},{t:'cliff',side:1,s0:2376,s1:2604,h:8.5},{t:'conc',side:1,s0:2588,s1:2696,h:1.3},{t:'cliff',side:1,s0:2682,s1:2936,h:11.5},
 {t:'conc',side:1,s0:2922,s1:3038,h:2.2,lean:.08},{t:'cliff',side:1,s0:3024,s1:3116,h:7},{t:'conc',side:1,s0:3104,s1:3292,h:1.7},{t:'conc',side:1,s0:3300,s1:3588,h:6.6,peak:1,lean:.12},
 {t:'conc',side:-1,s0:3790,s1:3910,h:1.6},{t:'cliff',side:-1,s0:3896,s1:4106,h:8.5},
 {t:'conc',side:1,s0:4398,s1:4650,h:5.6,peak:1,lean:.1},{t:'conc',side:1,s0:4686,s1:4806,h:1.35},{t:'cliff',side:1,s0:4946,s1:5030,h:6.5},
 {t:'conc',side:1,s0:5016,s1:5358,h:5.2,lean:.06},{t:'cliff',side:1,s0:5344,s1:5446,h:6.5},{t:'conc',side:1,s0:5432,s1:5586,h:3.8,lean:.06},{t:'cliff',side:1,s0:5572,s1:5668,h:5},
 {t:'slate',side:1,s0:5798,s1:5934,h:1.35}];
// top edge of a wall at s (0 outside)
export function wallH(w,s){if(s<w.s0||s>w.s1)return 0;const L=w.s1-w.s0,a=s-w.s0,b=w.s1-s;
 const r=w.t==='cliff'?16:w.t==='crib'?14:w.h>2?22:7;let e=Math.min(1,a/r,b/r);e=w.t==='cliff'?sstep(0,1,e):e;
 let h=w.h*(w.peak?.62+.38*Math.sin(Math.PI*clamp(a/L)):1);
 if(w.t==='cliff')h*=1+.3*gn(s/19,w.s0)+.12*gn(s/6,w.s0+5);
 return Math.max(w.t==='conc'||w.t==='slate'?.03:0,h*e)}
export function wallAt(s,side){for(const w of WALLS)if(w.side===side&&s>=w.s0&&s<=w.s1){const h=wallH(w,s);if(h>0)return[w,h]}return[null,0]}
// 0..1 where a concrete wall stands straight on the asphalt (no kerb, no grass)
export function apron(s,side){for(const w of WALLS)if(w.side===side&&w.t==='conc'&&s>=w.s0-1&&s<=w.s1+1)return sstep(1,9,Math.min(s-w.s0,w.s1-s));return 0}
export const RAILS=[{side:-1,s0:872,s1:985,dbl:0},{side:-1,s0:1296,s1:1500,dbl:0},{side:-1,s0:1580,s1:2020,dbl:0},{side:-1,s0:2130,s1:3574,dbl:1},
 {side:1,s0:3600,s1:4112,dbl:1},{side:-1,s0:4104,s1:5010,dbl:0},{side:-1,s0:5010,s1:5690,dbl:1},{side:1,s0:5676,s1:5760,dbl:0}];
export function railAt(s,side){for(const r of RAILS)if(r.side===side&&s>=r.s0&&s<=r.s1)return r;return null}
const SR=[[0,.14],[300,.24],[800,.3],[1290,.34],[1340,.55],[1460,.5],[1560,.34],[2050,.42],[2170,.72],[3110,.8],[3180,.52],[3580,.5],[3625,.0],[3690,-.38],[4100,-.36],[4170,.1],[4215,.52],[4940,.56],[5030,.75],[5560,.7],[5680,.3],[5800,.16],[6000,.05],[6500,.02]];
const SL=[[0,-.05],[500,-.1],[1200,-.16],[1330,-.4],[1500,-.35],[2100,-.4],[2180,-.62],[3100,-.6],[3560,-.5],[3620,-.05],[3690,.45],[4080,.5],[4130,.1],[4190,-.4],[4260,-.52],[4930,-.45],[5540,-.42],[5700,-.2],[5850,-.05],[6000,0],[6500,0]];
// ground height relative to road level at lateral distance d (|d|>=HW), without walls' vertical step in front of FACE
export function bank(s,d){const side=d>0?1:-1,a=Math.abs(d),[w,h]=wallAt(s,side);let sl=keys(side>0?SR:SL,s);
 if(a<FACE)return .06*(a>HW+.3?1:0);
 const e=a-FACE;let y;
 if(w){const lean=w.t==='cliff'?0:(w.lean||0)*h;y=h+Math.max(0,e-lean)*Math.max(sl,w.t==='conc'&&w.h<2?.3:.4)}
 else{y=.06+(sl<0?sl*Math.max(0,e-.9)*sstep(0,2.5,e):sl*e*sstep(-.5,3,e));}
 return y}
// near-road woodland 0..1
export const WL=[[0,.0],[840,.0],[880,.12],[1000,.05],[1270,.1],[1300,.75],[1470,.7],[1520,.15],[1900,.06],[2060,.3],[2150,1],[3105,1],[3170,.42],[3500,.5],[3590,.35],[3660,.25],[3800,.12],[4110,.2],[4160,.85],[4300,.6],[4390,.12],[4900,.2],[4960,1],[5560,1],[5660,.3],[5760,.05],[6500,.03]];
export const WR=[[0,.0],[1320,.02],[1350,.8],[1470,.75],[1520,.04],[2140,.1],[2180,.95],[3100,1],[3140,.15],[3280,.06],[3570,.08],[3610,1],[3760,.8],[3850,.55],[4100,.75],[4190,.35],[4240,.02],[4900,.05],[4950,.95],[5640,.95],[5700,.2],[6500,.05]];
// gravel lay-bys: s0, s1, side
export const BAYS=[[6,34,-1],[5976,6006,1],[6040,6066,-1],[6202,6230,1]];export const inBay=(s,sg)=>BAYS.some(b=>b[2]===sg&&s>b[0]-1.5&&s<b[1]+1.5);
export {keys};

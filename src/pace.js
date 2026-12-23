// The rider ahead. Same physics as you, their own head: picks a line, slides where it is needed, plays on the straights,
// goes hard when you are on their wheel and sits up to wait when you are not
import{Sim}from'./sim.js';import{at,HW,wallAt,apron,START,FINISH}from'./road.js';import{clamp,lerp,sstep,gn}from'./noise.js';
const G=9.81;
// what they get up to where the road asks for nothing: carve, wall = trail a hand along the concrete, check = quick slide for fun, look = glance back
export const PLAY=[['look',150,185],['carve',205,370],['wall',425,585],['check',612,660],['carve',690,850],['look',870,900],['wall',952,1012],['check',1075,1120],['carve',1500,1610],['look',1690,1720],['carve',1800,1950],['wall',2040,2140],['look',2290,2320],
 ['carve',2720,2900],['wall',3128,3275],['look',3310,3340],['wall',3380,3500],['carve',3960,4060],['look',4260,4290],['wall',4430,4600],['check',4640,4685],['carve',4700,4930],['wall',5050,5200],['check',5225,5270],['wall',5290,5345],['look',5360,5385],['wall',5450,5570],['carve',5610,5790],['check',5835,5880],['look',5930,5970],['carve',5985,6110]];
// racing line: wide before a bend, inside at its middle. Two versions, whole road and own lane only
export function buildLine(R){const N=R.N,a=new Float64Array(N),b=new Float64Array(N),box=(x,r,it)=>{for(let k=0;k<it;k++){const c=new Float64Array(N);let s=0;const q=i=>x[clamp(i,0,N-1)];for(let i=-r;i<=r;i++)s+=q(i);for(let i=0;i<N;i++){c[i]=s/(2*r+1);s+=q(i+r+1)-q(i-r)}x=c}return x};const near=box(R.k,9,2),far=box(R.k,42,2);
 for(let i=0;i<N;i++){const e=Math.tanh((near[i]*1.55-far[i]*1.05)*95);a[i]=.75+e*1.8;b[i]=1.55+e*.75}return{open:box(a,7,2),lane:box(b,7,2)}}
export class Lead{constructor(R){this.R=R;this.sim=new Sim(R);this.line=buildLine(R);this.a={};this.reset()}
 get st(){return this.sim.st}
 reset(s=START+6.5){this.sim.reset(7);this.sim.sched=[];const S=this.sim.st;S.s=s;S.d=1.75;this.gap=6.5;this.near=0;this.rode=0;this.look=0;this.arm=0;this.hand=0;this.td=1.75;this.wait=0;this.bt=0;this.chk=0;this.wave=0;this.t=0;this.play=null}
 // jump along with the player, for tests and restarts further down
 place(P,gap=9){this.reset(P.s+gap);const S=this.st;Object.assign(S,{mode:'ride',v:P.v,tuck:P.tuck,d:1.5});this.gap=gap}
 step(P,cars,h){const L=this.st,R=this.R;this.t+=h;const gap=this.gap=L.s-P.s;L.grace=9;const e=(k,x,r)=>{this[k]+=(x-this[k])*(1-Math.exp(-r*h))};
  if(L.mode==='ready'){e('look',P.mode==='ready'?.55+.45*Math.sin(this.t*.8):0,2.5);if(P.mode==='ready')return;this.go=(this.go||0)+h;if(this.go<.12)return;this.go=0;L.mode='ride'}
  const s=L.s,v=L.v,down=P.mode==='bail',done=P.mode==='end';if(P.mode==='ride'){this.rode+=h;if(gap>-3&&gap<7)this.near+=h}
  // how hard: 1 = you are breathing down their neck, waiting rises once you drop off
  const push=clamp((6-gap)/4),wait=this.wait=down?sstep(1.2,3.5,P.bail):sstep(9,38,gap);
  let need=99;const mg=lerp(.975,1.07,push);for(let q=0;q<80;q+=4){const k=Math.abs(at(R,s+q,this.a).k);need=Math.min(need,Math.sqrt(G*.9/Math.max(k,.0008)+12*q)*mg)}
  const free=need;if(wait>0)need=Math.min(need,lerp(40,Math.max(6.5,(down?0:P.v)-7),wait));
  // --- where to
  let car=null;for(const c of cars)if(c.s-s>-6&&c.s-s<165&&(!car||c.s<car.s))car=c;const l2=clamp(s+v*.45,0,R.N-1)|0;let td=car?this.line.lane[l2]:this.line.open[l2];const calm=free-v>3;let pl=null;for(const p of PLAY)if(s>=p[1]&&s<p[2]){pl=p;break}
  let hand=0,look=0,arm=0,slide=false;const u=pl?(s-pl[1])/(pl[2]-pl[1]):0;
  if(pl&&calm&&v>9){if(pl[0]==='carve'){const w=sstep(0,.12,u)*(1-sstep(.88,1,u));td=lerp(td,(car?1.7:.55)+(car?.75:1.75)*Math.sin((s-pl[1])/lerp(8,13.5,clamp(v/30))),w)}
   else if(pl[0]==='wall'&&wallAt(s+3,1)[0]){const w=sstep(0,.14,u)*(1-sstep(.86,1,u));td=lerp(td,HW-.5+.3*apron(s+6,1),w);hand=w*sstep(.55,.85,L.d/(HW-.5+.3*apron(s,1)))}
   else if(pl[0]==='check'&&!car){if(this.play!==pl&&v>15){this.chk=.95}}
   else if(pl[0]==='look')look=sstep(0,.2,u)*(1-sstep(.75,1,u))}
  this.play=pl;if(this.chk>0){this.chk-=h;slide=calm&&v>12;td=lerp(td,.9,.6)}
  if(gap>15&&!down)look=Math.max(look,sstep(-.2,.5,Math.sin(this.t*1.1)));if(down&&P.bail>.5)look=1;
  if(car&&car.s-s>45&&calm){arm=1}
  // you went past: tuck in behind, then come round on the free side
  if(gap<1.6&&gap>-9&&P.mode==='ride'){const side=P.d>.35?P.d-1.55:P.d+1.6;td=car?clamp(P.d>1.6?P.d-1.3:P.d+1.3,.45,2.9):clamp(side,-2.3,2.8)}
  if(L.mode==='end')td=2.6;
  this.td+=clamp(td-this.td,-2.4*h,2.4*h);
  // --- hands on the controls
  const ov=v-need,k=at(R,s+v*.3,this.a).k;const cap=1.05*G*(lerp(.80,.70,L.tuck)+.42*L.slide*(1-.5*L.ang*L.ang));let st=k*Math.max(v*v,9)/cap+(this.td-L.d)*.16-L.rel*3.1;if(ov>.8&&free-v<1&&v>9)this.sl=.12;if(this.sl>0){this.sl-=h;slide=true}if(L.ang>.6)slide=false;if(slide&&this.chk>0)st+=.25*(L.side||1);
  const I={steer:clamp(st,-1,1),tuck:ov<-1.2&&wait<.35&&!hand&&!(look>.6&&gap>15)&&!(pl&&pl[0]==='carve'&&v<27&&push<.4),brake:ov>.4&&!slide&&free-v>1,slide,push:!done||s<FINISH};
  if(s>FINISH-2&&L.mode==='ride')L.mode='end';this.sim.step(I,h);L.wob=Math.min(L.wob,.35);
  // the gap is nudged, never forced: a little extra pull when you are close, none in the bends
  if(L.mode==='ride'&&P.mode==='ride'){const lim=P.v+(gap<0?5:2.2);if(gap<4.5&&free-v>1&&v<lim)L.v+=h*2.8*clamp((4.5-gap)/2.5)*clamp(lim-v);if(gap>4.8&&v>P.v-.6&&!slide)L.v-=h*2.1*clamp((gap-4.8)/4.5)*clamp((v-P.v+.6)/2)}
  if(L.mode==='end'){if(this.stop===undefined)this.stop=0;const left=(P.mode==='end'?Math.min(FINISH+95,P.s+P.v*P.v/10+5.5):FINISH+95)-L.s;if(left>0)L.v=Math.max(Math.min(L.v,Math.sqrt(2*3.2*Math.max(0,left))),left>1?1.2:0);else L.v=0;e('wave',L.v<1.5&&gap<45?1:0,3);look=Math.max(look,L.v<4?.9:0)}
  L.ev.length=0;e('look',look,4.5);e('hand',hand,5);e('arm',arm*(L.slide<.1?1:0)*(L.mode==='ride'?1:0),5)}
 // air you save sitting behind them, 0..1
 draft(P){const L=this.st,g=L.s-P.s;if(L.mode!=='ride')return 0;return sstep(1,2.5,g)*(1-sstep(7,15,g))*(1-sstep(.45,1.25,Math.abs(L.d-P.d)))}
 // shoulders touch: costs speed and balance. Only a real ram puts you down. Returns 'bump', 'ram' or null
 touch(P,h){const L=this.st,g=L.s-P.s,dd=P.d-L.d;if(this.bt>0)this.bt-=h;if(P.mode!=='ride'||L.mode!=='ride'||Math.abs(g)>1.55||Math.abs(dd)>.62)return null;const dv=P.v-L.v;if(g>0&&dv>8.5&&!(P.grace>0))return'ram';const sg=Math.sign(dd)||1;P.d+=sg*1.7*h;L.d-=sg*.8*h;if(g>0&&dv>-.3)P.v-=Math.min(12*h,dv+.3);if(g<0&&dv<.3)L.v-=Math.min(12*h,.3-dv);if(this.bt>0)return null;this.bt=.7;P.wob=Math.min(.8,P.wob+.22+.03*Math.abs(dv));this.look=1;return'bump'}}

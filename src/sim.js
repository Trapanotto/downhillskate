// Rider dynamics in road space. s: metres down the road, d: lateral (+right), rel: heading relative to the road
import{at,HW,wallAt,railAt,apron,START,FINISH}from'./road.js';import{clamp,lerp,sstep,mulberry}from'./noise.js';import{planCrash}from'./crash.js';
const G=9.81;export const D0=()=>({s:START,d:1.55,v:0,rel:0,lean:0,slide:0,side:1,yaw:0,tuck:0,brake:0,wob:0,wph:0,push:-1,pushes:0,mode:'ready',t:0,top:0,falls:0,bail:0,latG:0,scr:0,air:0,ev:[],scrape:0,crouch:0,rl:6.5,clean:0,slides:0,ang:0,sT:0,dist:0});
export class Sim{constructor(R){this.R=R;this.a={};this.st=D0();this.cars=[];this.reset(1)}
 reset(seed=Date.now()){this.st=D0();this.rnd=mulberry(seed);this.cars=[];this.sched=[640,1180,1840,2300,2860,3230,4330,4800,5180].map(s=>s+(this.rnd()-.5)*160)}
 step(inp,dt){const S=this.st,R=this.R;S.t+=S.mode==='ride'||S.mode==='bail'?dt:0;const A=at(R,S.s,this.a);S.scrape=0;
  if(S.mode==='ready'){if(inp.push||inp.tuck){S.mode='ride';S.ev.push('go')}return}
  if(S.mode==='bail'){S.bail+=dt;S.v=Math.max(0,S.v-(S.bail<S.cp.t1?6.5:11.5)*dt);if(S.bail<.15)S.v*=Math.exp(-S.hit*dt);while(S.cp.k<S.cp.th.length&&S.bail>=S.cp.th[S.cp.k][0]){S.v*=1-.13*S.cp.th[S.cp.k][1];S.cp.k++;S.ev.push('thud')}for(const k of['lean','slide','tuck','brake','yaw'])S[k]*=Math.exp(-7*dt);S.latG*=Math.exp(-7*dt);S.rel*=1-2*dt;S.s+=S.v*dt;S.d=clamp(S.d+Math.sin(S.rel)*S.v*dt,-3.05,3.05);if(S.bail>S.cp.T){S.s=Math.max(START,S.bs-32);S.d=1.5;S.rel=0;S.v=clamp(S.bv*.55,5,13);S.mode='ride';S.bail=0;S.ang=S.sT=S.lean=S.slide=S.yaw=S.wob=S.latG=S.tuck=0;S.grace=2;S.ev.push('respawn');this.cars=this.cars.filter(c=>Math.abs(c.s-S.s)>160)}this.traffic(dt);return}
  const end=S.mode==='end';if(S.grace>0)S.grace-=dt;
  // --- body
  const ease=(k,t,r)=>{S[k]+=(t-S[k])*(1-Math.exp(-r*dt))};const sliding=inp.slide&&S.v>4&&!end;
  const tuck=inp.tuck&&S.v>5.5&&!inp.brake&&!sliding&&!end;ease('tuck',tuck?1:0,tuck?2.6:4.5);ease('brake',(inp.brake||end)&&!sliding?1:0,4.5);
  let want=clamp(inp.steer,-1,1)*(end?.4:1);let rate=S.slide>.3?5.2:lerp(5.6,3.0,clamp(S.v/30));if(want*S.lean<=0||Math.abs(want)<Math.abs(S.lean)*.5)rate=Math.max(rate,4.6);const l0=S.lean;ease('lean',want,rate);
  // --- push off
  if(S.v<6.2&&!end&&(inp.push||inp.tuck)&&S.push<0&&A.g>-.05){S.push=0;S.pushes++}
  let acc=0;if(S.push>=0){const p=S.push;if(p>.34&&p<.66)acc+=6.4*Math.max(.15,1-S.v/7.5);if(p<.36&&p+dt/.92>=.36)S.ev.push('foot');S.push+=dt/.92;if(S.push>=1)S.push=(S.v<5.6&&(inp.push||inp.tuck))?0:-1}
  // --- slide: which way the board is thrown follows the lean, or the road's own curve
  if(sliding&&!(S.sT>0)){if(S.slide<.3)S.side=Math.abs(want)>.12?Math.sign(want):Math.abs(A.k)>.002?Math.sign(A.k):(S.side||1);S.slides++;S.ev.push('slide')}
  const bite=clamp((S.v-3)/6);
  // the board keeps coming round while the wheels are loose: faster when you lean into it, slower when you steer out of it.
  // let go early and it hooks up clean; let go late and it snaps; never let go and it goes past sideways
  if(sliding){const w=want*S.side;S.sT+=dt;S.ang+=dt*clamp((S.v-5)/15,0,1.25)*(1+1.6*Math.max(0,S.ang-.6))*(w>=0?.12+.29*w:.12+1.25*w);S.ang=clamp(S.ang,0,S.v>7?1.01:.9);if(S.ang>=1&&!(S.grace>0)){this.crash('spin');return}}
  else if(S.sT>0){const q=(S.ang-.68)/.32;if(q>0&&S.v>7){if(q>.72&&S.v>13&&!(S.grace>0)){this.crash('high');return}S.wob=Math.min(1,S.wob+.38+.45*q);S.v*=.97-.06*q;S.ev.push('snap')}else if(S.sT>.4){S.wob*=.4;S.clean++;S.ev.push('clean')}S.rl=q>0?6.5:11;S.sT=0}
  else S.ang*=Math.exp(-3.5*dt);
  ease('slide',sliding?1:0,sliding?5.5:S.rl);if(S.slide<.02&&!sliding)S.slide=0;
  ease('yaw',S.slide*S.side*(.72+.36*Math.abs(S.lean)+.58*S.ang)*bite,9);
  // --- longitudinal
  const slope=A.g*Math.cos(S.rel);const c=lerp(lerp(.0021,.00096,S.tuck),.0044,S.brake);
  acc+=G*1.60*slope-.14-c*S.v*S.v-S.brake*(S.v>1?(S.v<9?2.9:1.25):0)-S.slide*bite*(5.2+1.6*Math.abs(S.lean)+2.6*S.ang);if(end)acc-=2.6;
  S.v=Math.max(0,S.v+acc*dt);if(S.v<.05&&S.mode==='ride'&&S.push<0&&!inp.push&&!inp.tuck)S.v=0;
  // --- lateral: lean sets lateral acceleration, grip caps it. The rider's hips follow the bend part of the way for you
  const grip=G*(lerp(.80,.70,S.tuck)+.42*S.slide*(1-.5*S.ang*S.ang)+A.bank*Math.sign(A.k||1)*Math.sign(S.lean||1)*.5);const v2=Math.max(S.v*S.v,9);
  const help=A.k*.60*(1-.25*S.slide);const gm=grip/v2;let kap=S.lean*Math.min(.155,1.05*gm)+help;const ex=Math.abs(kap)-gm,over=ex>0;kap=clamp(kap,-gm,gm);S.latG=kap*S.v*S.v/G;
  if(over)S.v-=Math.min(1.2,ex*v2*.12)*dt; // scrubbing wide
  // --- speed wobble
  const jerk=Math.abs(S.lean-l0)/dt;S.wob+=(Math.max(0,S.v-24)*.015*jerk*(1-.45*S.tuck)+Math.max(0,S.v-31)*.012*(1-S.tuck)*.6)*dt*1.0;S.wob*=Math.exp(-dt*(.55+.7*S.tuck+1.6*S.slide+.9*S.brake));S.wob=clamp(S.wob,0,1.15);S.wph+=dt*(31+S.v*.25);
  const wz=S.wob*S.wob*Math.sin(S.wph);kap+=wz*.010;
  if(S.wob>=1.1&&S.v>18){this.crash('wobble');return}
  const turn=kap*S.v;const fwd=S.v*Math.cos(S.rel)/(1-A.k*S.d);S.rel+=(turn-A.k*fwd)*dt;const quiet=1-clamp(Math.abs(want)*2.2);S.rel*=Math.exp(-dt*(.18+1.25*quiet));S.rel=clamp(S.rel,-.9,.9);
  S.s+=fwd*dt;S.dist+=S.v*dt;S.d+=S.v*Math.sin(S.rel)*dt;S.top=Math.max(S.top,S.v);
  // --- edges
  const sg=S.d>0?1:-1,lim=HW-.20+.55*apron(S.s,sg);const out=Math.abs(S.d)-lim;if(out>0){const vl=S.v*Math.sin(S.rel)*sg;const hard=railAt(S.s,sg)||wallAt(S.s,sg)[0]||sg>0;
   if(vl>3.0&&S.v>7&&!(S.grace>0)){this.crash(hard?'wall':'grass');return}
   if(hard||out>.35||S.grace>0){S.d=sg*lim;S.rel=-sg*Math.max(.012,Math.abs(S.rel)*.22);S.v*=1-clamp(.01+vl*.035,0,.12);S.wob=Math.min(.95,S.wob+.10+vl*.10);S.scrape=1;if(!(S.scT>0))S.ev.push('scrape');S.scT=.35}
   else{S.v-=S.v*.55*dt;S.wob=Math.min(1.12,S.wob+dt*1.1*(S.v>9));S.scrape=.6}}
  if(S.scT>0)S.scT-=dt;
  this.traffic(dt);for(const c of this.cars){const ds=Math.abs(c.s-S.s),dd=Math.abs(c.d-S.d);if(ds<2.55&&dd<1.22&&!(S.grace>0)){this.crash('car');return}if(!c.near&&c.s-S.s<14&&c.s>S.s){c.near=1;S.ev.push(dd<1.9?'close':'pass')}if(!c.horn&&c.s-S.s<75&&c.s-S.s>10&&S.d<-.35){c.horn=1;S.ev.push('horn')}}
  if(S.s>=FINISH&&S.mode==='ride'){S.mode='end';S.ev.push('finish')}
  if(S.mode==='end'&&S.s>FINISH+225)S.v=0}
 crash(why){const S=this.st;S.mode='bail';S.bail=0;S.bs=S.s;S.bv=S.v;S.why=why;S.falls++;S.push=-1;S.cp=planCrash(S.v,why);S.hit=why==='car'?7:why==='wall'?2.2:0;S.sT=0;S.cs=why==='car'?1:why==='spin'?S.side:why==='high'?-S.side:Math.abs(S.rel)>.01?Math.sign(S.rel):Math.sign(S.lean)||1;if(why==='car')S.d=Math.max(S.d,.6);S.ev.push('bail')}
 traffic(dt){const S=this.st;while(this.sched.length&&S.s>this.sched[0]){const s0=this.sched.shift();if(S.s-s0<60)this.cars.push({s:S.s+330,d:-1.72,v:13.5+this.rnd()*3,kind:this.rnd()*3|0,col:this.rnd()*5|0})}for(const c of this.cars){const k=Math.abs(at(this.R,c.s-14,this.b||={}).k);const vt=Math.min(15.5,Math.sqrt(3.4/Math.max(k,.004)));c.v+=clamp(vt-c.v,-4*dt,2*dt);c.s-=c.v*dt}this.cars=this.cars.filter(c=>c.s>S.s-60&&c.s>8)}}

// Keeps the picture fluid: watches real frame times and trades resolution and detail for speed, quickly on the way down,
// carefully on the way up. What a device settled on is remembered for the next visit.
import{LITE}from'./assets.js';
const KEY='rawrun_perf2',GOOD=19.5;
export class Pacer{constructor(set){this.set=set;this.last=LITE?1:4;this.min=LITE?.55:.6;this.tier=0;this.rs=1;this.a=[];this.sum=0;this.hold=1200;this.ok=0;this.up=0;this.was=null;this.noRes=false;let o=null;try{o=JSON.parse(localStorage.getItem(KEY))}catch{}if(o&&o.l===LITE){this.tier=Math.min(this.last,o.t|0);this.rs=Math.min(1,Math.max(this.min,+o.r||1))}}
 save(){try{localStorage.setItem(KEY,JSON.stringify({l:LITE,t:this.tier,r:+this.rs.toFixed(2)}))}catch{}}
 go(rs,tier){this.rs=Math.min(1,Math.max(this.min,Math.round(rs*20)/20));this.tier=Math.min(this.last,Math.max(0,tier));this.hold=700;this.ok=0;this.set(this.rs,this.tier);this.save()}
 // ms: time since the last picture. fixRes, fixTier: the player chose these by hand
 tick(ms,fixRes,fixTier){if(!(ms<1500)||fixRes&&fixTier)return;if(this.hold>0){this.hold-=ms;this.a.length=0;this.sum=0;return}this.a.push(ms);this.sum+=ms;if(this.sum<900||this.a.length<5)return;const s=this.a.sort((a,b)=>a-b),m=s[s.length*.6|0];this.a=[];this.sum=0;
  const canT=!fixTier&&this.tier<this.last,canR=!fixRes&&!this.noRes&&this.rs>this.min+.01;
  if(m>GOOD){if(this.trial){const t=this.trial;this.trial=null;this.up=9;return this.go(...t)}
   // fewer pixels did not help: the processor is the limit, so give the sharpness back and drop detail instead
   if(this.was&&m>this.was.m*.94&&canT){const r=this.was.rs;this.was=null;this.noRes=true;return this.go(r,this.tier+1)}
   if(canT&&!LITE)return this.go(Math.max(this.rs,.8),this.tier+(m>45?3:m>28?2:1));
   if(canR){this.was={m,rs:this.rs};return this.go(this.rs*Math.max(.7,Math.sqrt(16/m)),this.tier)}
   if(canT){this.was=null;return this.go(this.rs,this.tier+1)}return}
  this.was=null;this.trial=null;const slack=m<9.5;if(this.up<4&&(this.rs<1||this.tier>0)&&++this.ok>(slack?5:22)){this.up++;this.trial=[this.rs,this.tier];if(this.rs<1&&!fixRes)this.go(this.rs+.1,this.tier);else if(this.tier>0&&!fixTier)this.go(this.rs,this.tier-1)}}}

// Your best run: recorded ten times a second, kept in this browser, replayed as a pale rider on the same road
import*as THREE from'three';import{mat,U}from'./glsl.js';import{pos,at}from'./road.js';import{clamp,lerp,sstep,gn}from'./noise.js';
export const SPLITS=[1290,2600,3680,4900],VER=2;const HZ=10,NF=9,KEY='rawrun_ghost';
const b64=a=>{const u=new Uint8Array(a.buffer);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)},un=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Int32Array(u.buffer)};
// ---- one run being written down
export class Tape{constructor(){this.a=[];this.sp=[];this.n=0}
 add(S){if(S.mode==='ready')return;while(this.n<=S.t*HZ+1e-6&&this.n<HZ*900){this.a.push(Math.round(S.s*1000),Math.round(S.d*4000),Math.round(S.rel*8000),Math.round(S.yaw*8000),Math.round(S.lean*8000),Math.round(S.tuck*8000),Math.round(S.slide*8000),S.push<0?-1:Math.round(S.push*8000),S.mode==='bail'?1:0);this.n++}
  while(this.sp.length<SPLITS.length&&S.s>=SPLITS[this.sp.length]&&S.mode==='ride')this.sp.push(S.t)}
 save(t){try{localStorage.setItem(KEY,JSON.stringify({v:VER,t,sp:this.sp,d:b64(Int32Array.from(this.a))}))}catch{}return load()}}
export function load(){try{const g=JSON.parse(localStorage.getItem(KEY));if(!g||g.v!==VER||!(g.t>0)||g.sp.length!==SPLITS.length)return null;g.a=un(g.d);g.n=g.a.length/NF|0;return g.n>20?g:null}catch{return null}}
// smooth state at time t; false when there is nothing to show
const cr=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
export function sample(g,t,o){const x=t*HZ,i=Math.floor(x);if(i<0||i>=g.n-1)return false;const A=g.a,q=(k,f)=>A[clamp(k,0,g.n-1)*NF+f],f=x-i;const jump=q(i+1,0)<q(i,0)-8000,e=(k)=>{const b=q(i,k),c=q(i+1,k);if(jump)return b;let a=q(i-1,k),d=q(i+2,k);if(q(i,0)<q(i-1,0)-8000)a=b;if(q(i+2,0)<q(i+1,0)-8000)d=c;return cr(a,b,c,d,f)};
 o.s=e(0)/1000;o.d=e(1)/4000;o.rel=e(2)/8000;o.yaw=e(3)/8000;o.lean=e(4)/8000;o.tuck=e(5)/8000;o.slide=e(6)/8000;const p=q(i,7),p2=q(i+1,7);o.push=p<0||p2<p?-1:lerp(p,p2,f)/8000;let b=0;for(let k=-6;k<=3;k++)if(q(i+k,8))b=1;o.bail=b;o.v=jump?0:(q(i+1,0)-q(i,0))*HZ/1000;return true}
// ---- the rider, drawn by marching a soft skeleton inside a box
const NJ=14,V=THREE.Vector3;
export class Ghost{constructor(scene,cam){this.J=[...Array(NJ)].map(()=>new V());this.o={};this.r={};this.last=new V();this.vel=new V();this.op=0;
  const u={uJ:{value:this.J},uPM:{value:cam.projectionMatrix},uInv:{value:new THREE.Matrix4()},uYaw:{value:new THREE.Vector3()},uSide:{value:1}};
  this.m=mat({uniforms:u,vs:`out vec3 vL;void main(){vL=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fs:`uniform vec3 uJ[${NJ}],uYaw;uniform mat4 uPM,uInv;uniform mat4 modelMatrix;in vec3 vL;
   float cap(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r1,r2,h);}
   float smn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
   vec3 bd(vec3 p){float c=cos(uYaw.x),s=sin(uYaw.x);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);p.y-=.098;c=cos(uYaw.y);s=sin(uYaw.y);p.xy=vec2(c*p.x+s*p.y,-s*p.x+c*p.y);return p;}
   // x distance, y what it is: 0 trousers 1 shirt 2 skin 3 glove 4 helmet 5 shoe 6 deck 7 wheel
   vec2 u2(vec2 a,vec2 b){return a.x<b.x?a:b;}
   vec2 map(vec3 p){vec3 hp=(uJ[4]+uJ[5])*.5;float hipw=cap(p,uJ[4]+vec3(0.,0.,-.055),uJ[4]+vec3(0.,0.,.055),.118,.122);
    float lg=min(smn(cap(p,uJ[4]+vec3(.01,-.02,-.075),uJ[2],.098,.066),cap(p,uJ[2],uJ[0]+vec3(-.02,.05,0.),.064,.052),.05),smn(cap(p,uJ[4]+vec3(.01,-.02,.075),uJ[3],.098,.066),cap(p,uJ[3],uJ[1]+vec3(-.02,.05,0.),.064,.052),.05));lg=smn(lg,hipw,.07);
    float to=smn(cap(p,uJ[4]+vec3(0.,.07,0.),uJ[5],.118,.140),cap(p,uJ[7],uJ[8],.066,.066),.10);
    float sl=min(cap(p,uJ[7],mix(uJ[7],uJ[9],.72),.064,.066),cap(p,uJ[8],mix(uJ[8],uJ[10],.72),.064,.066));to=smn(to,sl,.05);
    float ar=min(smn(cap(p,uJ[7],uJ[9],.045,.041),cap(p,uJ[9],uJ[11],.041,.029),.02),smn(cap(p,uJ[8],uJ[10],.045,.041),cap(p,uJ[10],uJ[12],.041,.029),.02));
    float gl=min(cap(p,uJ[11],uJ[11]+normalize(uJ[11]-uJ[9])*.10,.041,.030),cap(p,uJ[12],uJ[12]+normalize(uJ[12]-uJ[10])*.10,.041,.030));
    vec3 h=p-uJ[6];float he=length(h*vec3(1.08,1.,.92))-.132;float ne=cap(p,uJ[5]+vec3(0.,.10,0.),uJ[6],.06,.062);float fc=length(h-vec3(.02,-.055,-.05))-.083;
    float sh=min(cap(p,uJ[0]+vec3(-.06,.0,.015),uJ[0]+vec3(.10,-.012,-.07),.046,.040),cap(p,uJ[1]+vec3(-.07,.0,0.),uJ[1]+vec3(.11,-.012,-.02),.046,.040));
    vec3 q=bd(p);vec3 e=abs(q)-vec3(.118*sqrt(max(.05,1.-pow(clamp(abs(q.z)/.49,0.,1.),6.))),.007,.47);float dk=length(max(e,0.))+min(max(e.x,max(e.y,e.z)),0.)-.004;
    vec3 w=vec3(abs(q.x)-.118,q.y+.062,abs(q.z)-.335);vec2 wd=vec2(length(w.yz)-.036,abs(w.x)-.026);float wh=min(max(wd.x,wd.y),0.)+length(max(wd,0.));
    vec2 r=vec2(lg,0.);r=u2(r,vec2(to,1.));r=u2(r,vec2(min(ar,min(ne,fc)),2.));r=u2(r,vec2(gl,3.));r=u2(r,vec2(he,4.));r=u2(r,vec2(sh,5.));r=u2(r,vec2(dk,6.));return u2(r,vec2(wh,7.));}
   void main(){vec3 ro=(uInv*vec4(uCam,1.)).xyz,rd=normalize(vL-ro);vec3 a=(vec3(-.95,-.03,-1.15)-ro)/rd,b=(vec3(.95,1.85,1.15)-ro)/rd;vec3 mn=min(a,b),mx=max(a,b);float t=max(max(mn.x,max(mn.y,mn.z)),0.),t1=min(mx.x,min(mx.y,mx.z));float px=.0006*length(vL-ro);vec2 d=vec2(1.);for(int i=0;i<56;i++){d=map(ro+rd*t);if(d.x<px||t>t1)break;t+=d.x*.9;}if(d.x>px*3.||t>t1)discard;
    vec3 p=ro+rd*t;vec2 e=vec2(.004,0.);vec3 n=normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));float ao=clamp(.35+.65*map(p+n*.12).x/.12,0.,1.)*mix(.6,1.,smoothstep(0.,.5,p.y));
    int k=int(d.y+.5);vec3 c=k==0?vec3(.075,.070,.065):k==1?vec3(.62,.63,.64):k==2?vec3(.40,.26,.20):k==3?vec3(.03):k==4?vec3(.045,.047,.05):k==5?vec3(.05,.05,.052):k==6?vec3(.07,.078,.088):vec3(.55,.03,.025);
    if(k<2){float f=fb(vec2(p.y*13.+p.x*5.,p.z*11.+p.x*7.))-.5;c*=1.+.35*f;n=normalize(n+vec3(f,f*.4,-f)*.35);}if(k==4)c=mix(c,vec3(.5),smoothstep(.012,.006,abs(p.x-uJ[6].x))*step(uJ[6].y,p.y)*.0);
    vec4 w=modelMatrix*vec4(p,1.);vec3 N=normalize(mat3(modelMatrix)*n);vec4 cp=uPM*(viewMatrix*w);gl_FragDepth=clamp(cp.z/cp.w*.5+.5,0.,1.);
    float rim=pow(1.-clamp(dot(n,-rd),0.,1.),2.5);O=vec4(fog(shade(c*1.15+.02,N,ao,.7,.3,w.xyz)+vec3(.10,.115,.125)*rim,w.xyz),3.);}`,
   extra:{transparent:true,depthWrite:true,side:1,blending:THREE.CustomBlending,blendSrc:THREE.ConstantAlphaFactor,blendDst:THREE.OneMinusConstantAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.ZeroFactor,blendAlpha:.7}});
  this.u=u;const g=new THREE.BoxGeometry(1.9,1.88,2.3);g.translate(0,.91,0);this.g=new THREE.Group();this.b=new THREE.Mesh(g,this.m);this.b.frustumCulled=false;this.b.renderOrder=20;this.g.add(this.b);
  const sg=new THREE.PlaneGeometry(1.7,1.9);sg.rotateX(-Math.PI/2);this.sm=mat({uniforms:{uA:{value:1}},vs:`out vec3 vL;void main(){vL=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fs:`uniform float uA;in vec3 vL;void main(){float d=length(max(abs(vL.xz)-vec2(.05,.34),0.));O=vec4(0.,0.,0.,uA*(.62*(1.-smoothstep(0.,.16,d))+.26*(1.-smoothstep(0.,.55,d))));}`,extra:{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}});
  this.sh=new THREE.Mesh(sg,this.sm);this.sh.position.y=.012;this.sh.renderOrder=19;this.g.add(this.sh);scene.add(this.g)}
 pose(S,t){const J=this.J,tk=clamp(S.tuck),sl=clamp(S.slide),le=clamp(S.lean,-1,1),sd=Math.sign(S.yaw)||1,sp=clamp(S.v/30);const w=[(1-tk)*(1-sl),tk*(1-sl),sl];const P=(i,a,b,c)=>J[i].set(a[0]*w[0]+b[0]*w[1]+c[0]*w[2],a[1]*w[0]+b[1]*w[1]+c[1]*w[2],a[2]*w[0]+b[2]*w[1]+c[2]*w[2]);const n=(f,k)=>gn(t*f,k)*.02*(.4+.6*sp);
  // feet ride on the turning board
  const y=-S.yaw,c=Math.cos(y),s=Math.sin(y),ft=(i,x,z,h)=>J[i].set(c*x+s*z,h,-s*x+c*z);ft(0,0,-.225,.150);ft(1,.0,lerp(.215,.13,tk),.150);
  P(4,[-.08,.86,.02],[-.17,.56,.10],[-.10+sd*.10,.50,.06]);P(5,[.02,1.20,-.05],[.0,.71,-.20],[.02+sd*.16,.78,-.16]);P(6,[.05,1.50,-.13],[.05,.86,-.47],[.06+sd*.16,1.02,-.32]);
  P(7,[.03,1.31,-.21],[-.09,.78,-.31],[-.10+sd*.13,.90,-.27]);P(8,[.0,1.30,.13],[.13,.77,-.17],[.14+sd*.17,.87,-.10]);
  const lo=[sd*.66,.06,-.40],le1=[sd*.46,.44,-.30],hi=[-sd*.62,1.12,-.30],hi1=[-sd*.32,.96,-.28];P(9,[-.10,1.10,-.42],[-.22,.62,-.06],sd<0?le1:hi1);P(10,[.16,1.06,.32],[.24,.60,.08],sd<0?hi1:le1);P(11,[-.16,1.02,-.66],[-.12,.68,.20],sd<0?lo:hi);P(12,[.26,1.00,.52],[.06,.68,.24],sd<0?hi:lo);
  if(S.push>=0){const p=S.push,k=p<.3?sstep(0,.3,p):p<.72?1:1-sstep(.72,1,p),q=sstep(.3,.68,p);J[1].lerp(new V(.28,.07+.12*(1-k)+.14*sstep(.62,.8,p)*k,lerp(-.22,.50,q)),k);J[4].y-=.06*k;J[5].x+=.05*k}
  for(const i of[5,6,7,8,9,10,11,12]){J[i].x+=n(1.1,i);J[i].y+=n(1.4,i+20)}
  // whole body falls into the turn about the wheels, hips lead
  const hang=le*(.30-.12*sl);for(let i=4;i<13;i++){const j=J[i],h=j.y;j.x+=Math.sin(hang)*h*(i===6?.85:1);j.y=h*Math.cos(hang)}
  const knee=(h,a,o,x)=>{const d=o.copy(a).sub(h),D=Math.min(d.length(),.86);d.normalize();const b=Math.sqrt(Math.max(.0016,.435*.435-D*D/4));const f=x.addScaledVector(d,-x.dot(d)).normalize();o.multiplyScalar(D/2).add(h).addScaledVector(f,b)};knee(J[4],J[0],J[2],new V(.8+.2*tk,.35,-.45));knee(J[4],J[1],J[3],new V(.9,.15,tk>.5?-.45:.25));
  this.u.uYaw.value.set(-y,-le*.15,0)}
 // returns true while it is on the road
 update(g,R,t,time,dt,cam,on){const o=this.o;const ok=on&&g&&sample(g,t,o);const G=this.g;if(!ok){this.op=0;G.visible=false;this.m.blendAlpha=0;this.vel.set(0,0,0);this.has=false;return false}
  const r=pos(R,o.s,o.d,this.r)||this.r,A=at(R,o.s,this.a||={});G.position.set(r.px,r.py,r.pz);G.rotation.set(-Math.atan(A.g),-(A.h+o.rel),-A.bank,'YXZ');G.updateMatrixWorld();this.u.uInv.value.copy(G.matrixWorld).invert();this.vel.set(Math.sin(A.h+o.rel)*o.v,-A.g*o.v,-Math.cos(A.h+o.rel)*o.v);
  const d=G.position.distanceTo(cam.position),tg=o.bail?0:sstep(4,9,d)*(1-sstep(330,420,d));this.op=this.has?this.op+(tg-this.op)*(1-Math.exp(-7*dt)):0;this.has=true;const a=this.op*.72;G.visible=a>.012;this.m.blendAlpha=a;this.sm.uniforms.uA.value=a;if(G.visible)this.pose(o,time);return true}}

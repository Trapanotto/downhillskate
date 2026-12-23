import * as THREE from 'three';import{U,mat,T}from'./glsl.js';import{GROUND,gu}from'./terrain.js';
import{pos,HW,FACE,WALLS,RAILS,wallH,wallAt,railAt,bank,apron,BAYS}from'./road.js';import{gn,fbm,clamp,lerp,sstep}from'./noise.js';
const CH=128;
// sweep a list of cross-section stations along the road. st(s) -> [[d,y,v,extra],...] (constant count)
export function sweep(R,s0,s1,ds,st,flip){const P=[],N=[],A=[],I=[];const rows=[];const o={};
 const n=Math.max(1,Math.round((s1-s0)/ds));for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n,q=st(s);const row=[];for(const p of q){pos(R,s,p[0],o);const dd=clamp(p[0],-4,4);row.push([o.px,p[4]!==undefined?p[4]:o.y-o.bank*dd+p[1],o.pz,s,p[0],p[2]??0,p[3]??0])}rows.push(row)}
 const m=rows[0].length;for(let i=0;i<=n;i++)for(let j=0;j<m;j++){const c=rows[i][j],a=rows[Math.max(0,i-1)][j],b=rows[Math.min(n,i+1)][j];let l=rows[i][Math.max(0,j-1)],r=rows[i][Math.min(m-1,j+1)];
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];const vx=r[0]-l[0],vy=r[1]-l[1],vz=r[2]-l[2];let nx=vy*uz-vz*uy,ny=vz*ux-vx*uz,nz=vx*uy-vy*ux;const L=Math.hypot(nx,ny,nz)||1,f=flip?1:-1;P.push(c[0],c[1],c[2]);N.push(f*nx/L,f*ny/L,f*nz/L);A.push(c[3],c[4],c[5],c[6])}
 for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+1,c=a+m,d=c+1;if(flip)I.push(a,b,c,b,d,c);else I.push(a,c,b,b,c,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('aS',new THREE.Float32BufferAttribute(A,4));g.setIndex(I);return g}
// hard-edged profile: duplicates interior stations so faces shade flat
const hard=q=>{const o=[];for(let i=0;i<q.length-1;i++)o.push(q[i],q[i+1]);return o};
export function sweepHard(R,s0,s1,ds,st,flip){const g=sweep(R,s0,s1,ds,s=>hard(st(s)),flip);const m=hard(st(s0)).length,ix=g.index.array,k=[];for(let q=0;q<ix.length;q+=3){const a=ix[q]%m,b=ix[q+1]%m,c=ix[q+2]%m,lo=Math.min(a,b,c);if(lo%2===0)k.push(ix[q],ix[q+1],ix[q+2])}g.setIndex(k);
 // recompute normals per face pair
 const p=g.attributes.position,n=g.attributes.normal,rows=p.count/m,f=flip?1:-1;for(let i=0;i<rows;i++)for(let j=0;j<m;j+=2){const a=i*m+j,b=a+1,u0=Math.max(0,i-1)*m+j,u1=Math.min(rows-1,i+1)*m+j;const ux=p.getX(u1)-p.getX(u0),uy=p.getY(u1)-p.getY(u0),uz=p.getZ(u1)-p.getZ(u0),vx=p.getX(b)-p.getX(a),vy=p.getY(b)-p.getY(a),vz=p.getZ(b)-p.getZ(a);let x=vy*uz-vz*uy,y=vz*ux-vx*uz,z=vx*uy-vy*ux;const L=Math.hypot(x,y,z)||1;n.setXYZ(a,f*x/L,f*y/L,f*z/L);n.setXYZ(b,f*x/L,f*y/L,f*z/L)}return g}
// blasted rock: beds of uneven thickness broken into blocks. Mesh rows follow the beds, so ledges stay crisp
const H1=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
function rockAt(w){const sd=w.s0,sg=w.side,th=[-.3];while(th[th.length-1]<w.h+3)th.push(th[th.length-1]+.32+1.05*H1(th.length,sd)**1.6);const K=th.length-1;
 const dep=(k,q)=>{const y=(th[k]+th[k+1])/2,bw=.9+2.7*H1(k,sd+1),x=q/bw+H1(k,sd+2)*9+gn(q/2.3,k*3.1)*.22,i=Math.floor(x),f=x-i,jo=.13*(1-sstep(0,.10/bw*1.6,Math.min(f,1-f)));
  return(gn(q/8.5+sd,y/4.2)*.95+gn(q/2.9+sd,y/2.4)*.26)*.72+(H1(k*7+3,i)-.5)*.50+(H1(k,sd+5)-.5)*.42-jo+(f-.5)*(H1(i,k)-.5)*.26};
 return q=>{const h=Math.max(.02,wallH(w,q)),dip=gn(q/13+sd,2)*.8+gn(q/4.1,sd)*.10,am=Math.min(1,h/3),o=[];const Y=y=>clamp(y+dip*sstep(-.3,1.2,y),-.3,h+.05);let pv=0;
  for(let k=0;k<K;k++){const y0=Y(th[k]),y1=Y(th[k+1]),D=dep(k,q),up=k<K-1?dep(k+1,q):D,hh=y1-y0;const pr=y=>sstep(-.1,.7,y)*sstep(0,1.1,h-y)*am;const rows=[[0,-.045],[.10,.0],[.5,.02+.05*gn(q*1.3,k*2.7)],[.90,.0],[1,-.05]];
   rows.forEach(([t,x],j)=>{const y=y0+hh*t,d=FACE+.45+y/Math.max(h,1)*1.05-(D+x)*pr(y)*(1.)-.55*(1-sstep(0,.9,y))*am*(.4+.6*(gn(q/1.7,sd)*.5+.5));const over=Math.max(0,up-D)*(t*t)*1.1+(t<.2?.10:0);o.push([sg*Math.max(4.0,d),y,y+.3,clamp(.86+D*.32-over,.22,1.1)])})}
  o.push([sg*(FACE+2.1),h+.12,h+.4,.9]);return o}}
const VS=`in vec4 aS;out vec3 vW,vN;out vec4 vS;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;vS=aS;gl_Position=projectionMatrix*(viewMatrix*w);}`;
export function buildRoadside(scene,R,W){const G=new THREE.Group();scene.add(G);const add=(g,m)=>{g.computeBoundingSphere();const o=new THREE.Mesh(g,m);G.add(o);return o};
 // per-metre wall heights texture for ambient occlusion on the road
 const wt=new Float32Array(R.N*4);for(let i=0;i<R.N;i++){let a=0,b=0;for(let k=-3;k<=3;k++){a+=wallAt(i+k,-1)[1];b+=wallAt(i+k,1)[1]}wt[i*4]=a/7;wt[i*4+1]=b/7;wt[i*4+2]=apron(i,-1);wt[i*4+3]=apron(i,1)}
 const WTX=128,wh=Math.ceil(R.N/WTX);const wd=new Float32Array(WTX*wh*4);wd.set(wt);const wtex=new THREE.DataTexture(wd,WTX,wh,THREE.RGBAFormat,THREE.FloatType);wtex.needsUpdate=true;
 const WALLAO=`uniform sampler2D uWalls;vec4 wallsAt(float s){int i=int(s);vec4 a=texelFetch(uWalls,ivec2(i%128,i/128),0),b=texelFetch(uWalls,ivec2((i+1)%128,(i+1)/128),0);return mix(a,b,fract(s));}
 float roadVis(float s,float d){vec4 w=wallsAt(s);float xl=max(.05,${FACE}+d),xr=max(.05,${FACE}-d);return 1.-.5*(1.-xl/sqrt(xl*xl+w.x*w.x))-.5*(1.-xr/sqrt(xr*xr+w.y*w.y));}`;
 const uw={uWalls:{value:wtex}};
 // ---------------- asphalt
 const roadM=mat({uniforms:{...uw,uA:{value:T('asphalt_04')},uAn:{value:T('asphalt_04','nr')},uDirt:{value:T('gravel_road')}},vs:VS,fs:WALLAO+`in vec3 vW,vN;in vec4 vS;uniform sampler2D uA,uAn,uDirt;
 float band(float x,float w,float a){return 1.-smoothstep(w-a,w+a,abs(x));}
 void main(){float s=vS.x,d=vS.y,dist=distance(vW,uCam);float fw=max(fwidth(d),.002),fs=max(fwidth(s),.002);vec2 uv=vec2(d,s);vec3 up=normalize(vN);vec3 T=normalize(cross(vec3(0,0,1),up)),B=cross(up,T);
  vec3 t=texture(uA,uv/2.6).rgb,t2=texture(uA,(uv.yx+3.1)/9.7).rgb;float l=dot(t,vec3(.333))/.158;float l2=dot(t2,vec3(.333))/.158;
  float n0=fb(vec2(d*.8,s*.06)),n1=fb(vec2(d*1.7+5.,s*.35)),n2=vn(vec2(d*3.,s*.012+9.));
  l=mix(l,1.,.35+.35*smoothstep(3.,14.,dist));vec3 c=vec3(.119,.1158,.107)*mix(1.,l,.62)*mix(1.,l2,.24)*(.82+.36*n0)*(.91+.18*n2);
  // polished wheel tracks, darker oil line between them
  float lane=abs(abs(d)-1.65);float wt=exp(-pow((lane-.78)/.30,2.));c*=1.+.085*wt;c*=1.-.075*exp(-pow(lane/.33,2.))*(.5+n1);
  float rough=.72-.10*wt;float seal=0.;
  // rectangular repairs
  float cell=floor(s/37.);float r1=h11(cell+.7);if(r1>.55){float a=37.*(cell+.15+.35*h11(cell+3.)),L=3.+14.*h11(cell+5.);float side=h11(cell+9.)>.5?1.:-1.;float x0=side*(.25+1.1*h11(cell+2.)),x1=side*(2.2+1.2*h11(cell+4.));float lo=min(x0,x1),hi=max(x0,x1);
   float e=min(min(s-a,a+L-s),min(d-lo,hi-d))+(vn(uv*2.3)-.5)*.10+(vn(uv*9.)-.5)*.03;float in_=smoothstep(-fw,fw,e);c=mix(c,c*vec3(.80,.81,.84)*(.95+.12*h11(cell+6.)),in_);seal=max(seal,(1.-smoothstep(.018,.03+fw,abs(e)))*.42*smoothstep(.3,.6,vn(uv*1.1+4.)));}
  // construction seam beside the centre line and wandering tar-sealed cracks
  float wob=(vn(vec2(s*.23,2.))-.5)*.16+(vn(vec2(s*1.3,7.))-.5)*.05;float on=smoothstep(.40,.56,vn(vec2(s*.009,4.)));
  seal=max(seal,band(d-.14-wob*.7,.017+.012*vn(vec2(s*.7,1.)),fw+.006)*on);
  float cr=smoothstep(.76,.82,vn(vec2(s*.017,31.)));float dc=d+.75-(fb(vec2(s*.16,12.))-.5)*2.6;seal=max(seal,band(dc+(vn(vec2(s*3.1,5.))-.5)*.09,.010+.026*vn(vec2(s*1.7,8.)),fw+.008)*cr*step(.35,vn(vec2(s*.4,77.))));
  float dc2=d-1.7-(fb(vec2(s*.11,52.))-.5)*2.2;seal=max(seal,band(dc2+(vn(vec2(s*2.7,6.))-.5)*.10,.008+.026*vn(vec2(s*1.9,18.)),fw+.008)*smoothstep(.82,.86,vn(vec2(s*.013,61.))));
  float tc=floor(s/23.),ts=s-23.*(tc+.2+.6*h11(tc+.3))-(fb(vec2(d*1.4,tc))-.5)*.9;if(h11(tc+8.)>.5)seal=max(seal,band(ts,.02,fs+.006)*step(h11(tc+1.)*-3.3,d)*.8);
  seal*=1.-smoothstep(45.,130.,dist)*.6;seal*=(.62+.38*vn(vec2(s*.9,d*3.)))*mix(1.,smoothstep(.22,.5,fb(uv*vec2(16.,5.))),.75);c=mix(c,vec3(.042,.041,.041),seal*.66);rough=mix(rough,.42,seal*.7);
  // hairline cracks near camera
  float hc=abs(vn(uv*2.1+vec2(0.,40.))-.5)+abs(vn(uv*5.3)-.5)*.35;c*=1.-.35*(1.-smoothstep(.004,.018+fw*2.,hc))*smoothstep(.55,.7,vn(uv*.21+9.))*(1.-smoothstep(6.,25.,dist));
  // centre dashes 3 m on, 6 m off, hand-worn thermoplastic
  float ph=mod(s-1.,9.);float e=min(min(ph,3.-ph),.075-abs(d+.01));float edge=(fb(uv*vec2(31.,17.))-.5)*.022;float aa=max(fw,fs*.6);float ln=smoothstep(-aa,aa,min(min(ph,3.-ph)*.9,.075-abs(d+.01))+edge);
  float village=smoothstep(5690.,5700.,s);float wear=smoothstep(.20,.42,fb(uv*vec2(9.,5.))*.75+l*.12+.12*h11(floor(s/9.)));
  float el=village*smoothstep(-fw,fw,.06-abs(abs(d)-3.12));ln=max(ln,el);
  float pm=ln*mix(wear,.88,smoothstep(12.,45.,dist));c=mix(c,vec3(.63,.63,.60)*(.86+.2*l*.5)*(.92+.12*n1),pm*.93);
  // iron: manholes and gully grates by the kerb
  float mc=floor(s/83.);vec2 mp=vec2(d-(h11(mc+.1)>.35?1.5:-1.7)-.5*(h11(mc+4.)-.5),s-83.*(mc+.2+.6*h11(mc+2.)));float mr=length(mp);if(h11(mc+6.)>.25&&mr<.62){float ring=smoothstep(.62,.60,mr);c=mix(c,vec3(.12,.115,.108)*(.8+.4*l),ring);float g=step(.32,mr)*0.;float pat=smoothstep(.35,.5,abs(fract(mp.x*9.)-.5))*smoothstep(.35,.5,abs(fract(mp.y*9.)-.5));float inn=smoothstep(.36,.34,mr);c=mix(c,vec3(.080,.072,.064)*(.75+.9*pat),inn);c*=1.-.6*band(mr-.36,.012,fw);rough=mix(rough,.45,inn);}
  float gc=floor(s/46.);vec2 gp=vec2(d-2.98,s-46.*(gc+.3+.4*h11(gc+12.)));if(h11(gc+15.)>.3&&abs(gp.x)<.20&&abs(gp.y)<.27){float bar=smoothstep(.22,.34,abs(fract(gp.y*11.)-.5));float fr=step(.165,abs(gp.x))+step(.235,abs(gp.y));c=mix(vec3(.012),vec3(.060,.050,.044),max(bar*.95,min(fr,1.)));}
  // silt, moss and litter collecting at the edges
  vec4 cv=coverAt(vW.xz);vec4 wa=wallsAt(s);float ap=d>0.?wa.w:wa.z;float ed=smoothstep(2.45,3.35,abs(d)-ap*.62+(n1-.5)*.9);vec3 dirt=desat(texture(uDirt,uv/1.7).rgb,.25)*vec3(.56,.55,.51);c=mix(c,mix(dirt,vec3(.05,.052,.024),cv.r*.5),ed*(.26+.20*cv.r));
  {vec2 lq=uv*vec2(8.5,7.5),li=floor(lq),lr=h22(li);vec2 lp=(fract(lq)-.5-(lr-.5)*.55)/vec2(8.5,7.5);float la=h21(li+7.)*6.283;lp=mat2(cos(la),-sin(la),sin(la),cos(la))*lp;float lh=h21(li+3.),lw=.026+.034*lr.x*lr.x,lu=lp.x/lw;float prof=max(0.,1.-lu*lu)*(1.+.50*lu)*(.92+.14*sin(lu*(9.+8.*lr.y)+lr.x*6.));float le=(abs(lp.y+lp.x*lp.x*5.*(lr.x-.5))-lw*(.34+.20*lr.y)*prof*(1.+.10*sin(lu*24.)))+max(0.,abs(lu)-1.)*lw;float rib=1.-smoothstep(.0008,.002+fw*.5,abs(lp.y+lp.x*lp.x*5.*(lr.x-.5)));
   float lit=(1.-smoothstep(-fw,fw,le))*step(.965-.22*cv.r-.22*(n1-.5),lh*smoothstep(1.3,3.3,abs(d)-ap*.5+n1*.9))*smoothstep(.12,.5,cv.r)*(1.-smoothstep(14.,34.,dist));vec3 lc=mix(vec3(.105,.062,.026),mix(vec3(.17,.125,.035),vec3(.055,.075,.018),lr.y),h21(li+13.));lc=desat(lc,.8)*(.55+.75*h21(li+21.));c*=1.-.35*(1.-smoothstep(0.,.012,le))*step(.001,lit+.0)*(1.-lit);c=mix(c,lc*(.82+.3*step(0.,lp.y))*(1.-.35*rib),lit*.9);}
  float damp=smoothstep(.60,.8,cv.r)*smoothstep(.5,.8,n0);c*=1.-.16*damp;
  vec3 n=nmap(uAn,uv/2.6,up,T,B,.55*(1.-smoothstep(4.,40.,dist)));float vis=roadVis(s,d)*mix(1.,cv.a,.72);
  float wn=1.-smoothstep(12.,60.,dist);rough=clamp(rough+(_mr-.928)*1.5*wn*(1.-pm)-.10*damp,.30,1.);rough=mix(rough,.80,pm*.7);{float m=dot(c,vec3(.333));c=desat(c,.72);c*=.89*pow(clamp(m/.082,.72,1.6),.55)*vec3(1.004,1.,.972);c=mix(vec3(dot(c,vec3(.333)))*vec3(1.05,1.,.90),c,smoothstep(.02,.055,m));c=max(c,vec3(.024,.023,.021));}O=fin(shade(c,n,vis,rough,.34*(1.-.5*ed),vW),vW,1.);}`});
 for(let s=0;s<R.N-1;s+=CH)add(sweep(R,s,Math.min(R.N-1,s+CH),1,()=>{const o=[];for(let j=0;j<=8;j++)o.push([-4.2+8.4*j/8,0]);return o},1),roadM);
 // ---------------- kerbs / plinths
 const conc=`uniform sampler2D uC,uCn;`;const uC={uC:{value:T('concrete_layers_02')},uCn:{value:T('concrete_layers_02','nr')}};
 const kerbM=mat({uniforms:{...uw,...uC},vs:VS,fs:WALLAO+conc+`in vec3 vW,vN;in vec4 vS;void main(){float s=vS.x,v=vS.z;vec2 q=vec2(s,v*1.1+sign(vS.y)*7.);float fd=1.-smoothstep(5.,22.,length(vW-cameraPosition));vec3 t=desat(texture(uC,q*.23+.31).rgb,.6);t=mix(vec3(dot(t,vec3(.333))),t,.5);t=mix(vec3(.20,.195,.18),t,.45);float gr=vn(q*95.)*.6+vn(q*210.+7.)*.4;t*=1.+(gr-.5)*.55*fd;t*=1.-.55*fd*smoothstep(.80,.88,vn(q*38.+3.))*smoothstep(.35,.7,fb(q*1.7));float L=1.0+.0*s,jo=(h21(vec2(floor(s/1.),sign(vS.y)))-.5)*.05;float j=(1.-smoothstep(.004,.010+fwidth(s),abs(fract(s/L)-.5+jo)*L))*(.35+.65*h21(vec2(floor(s/L),3.)));float n=fb(q*vec2(1.3,2.2));t*=.90+.20*h21(vec2(floor(s/L+.5),9.));
  vec3 c=t*vec3(1.12,1.09,1.02)*(.60+.55*n);c=mix(c,vec3(.052,.056,.028),smoothstep(.52,.8,fb(q*vec2(1.6,2.6)+3.))*.65);c*=1.-.6*j;c*=.62+.38*smoothstep(0.,.10,v);vec3 N=pmap(uCn,q*.23+.31,normalize(vN),vW,.9);vec4 cv=coverAt(vW.xz);
  O=fin(shade(c,N,roadVis(s,clamp(vS.y,-3.6,3.6))*mix(1.,cv.a,.72),_mr,.65,vW),vW,1.);}`});
 const kH=s=>.085+.02*gn(s/30,5);
 for(let s=0;s<R.N-1;s+=CH){const e=Math.min(R.N-1,s+CH);
  add(sweepHard(R,s,e,1.25,q=>{const h=s2k(q,1)*kH(q);const a=apron(q,1),x=a*.72,e=lerp(3.47,4.40,a),y=h+a*.10;return[[3.28+x,-.05,0],[3.30+x,y,.11],[3.33+x,y+.015,.14],[e,y+.015,.28],[e+.03,-.05,.4]]},1),kerbM)}
 function s2k(q,side){return side>0?1-sstep(24,30,q)*(1-sstep(58,64,q)):1}
 for(const r of RAILS){for(let s=r.s0;s<r.s1;s+=CH){const e=Math.min(r.s1,s+CH),sg=r.side;add(sweepHard(R,s,e,1.25,q=>{const k=Math.min(1,(q-r.s0)/3,(r.s1-q)/3)*.17+.01;const p=[[3.26,-.05,0],[3.29,k,.15],[3.32,k+.02,.18],[3.78,k+.02,.62],[3.81,-.2,.9]];return p.map(a=>[a[0]*sg,a[1],a[2]])},sg>0),kerbM)}}
 // ---------------- ground beside the road, welded to the walls
 const vergeM=mat({uniforms:{...gu(),...uw,uDirt:{value:roadM.uniforms.uDirt.value}},vs:VS,fs:WALLAO+GROUND+`const vec3 BAY[${BAYS.length}]=vec3[](${BAYS.map(b=>`vec3(${b[0]}.,${b[1]}.,${b[2]}.)`).join(',')});uniform sampler2D uDirt;in vec3 vW,vN;in vec4 vS;void main(){float s=vS.x,a=abs(vS.y),d=distance(vW,uCam);if(a<3.22+.15*fb(vec2(s*.8,vS.y>0.?1.:9.))+.015*vn(vec2(s*9.,3.)))discard;{vec4 wa=wallsAt(s);if(a<4.35&&(vS.y>0.?wa.w:wa.z)>.02)discard;}
  vec4 cv=coverAt(vW.xz);vec3 nn;float ao;vec3 n=normalize(vN);vec3 c=groundAlb(vW,n,vec4(cv.r*mix(.45,1.,smoothstep(4.6,7.,a)),smoothstep(.62,.38,n.y),cv.ba),d,nn,ao);float e=1.-smoothstep(3.35,4.6,a+(fb(vW.xz*1.3)-.5)*1.7);vec3 dt=texture(uDirt,vW.xz/1.9).rgb*vec3(.42,.39,.29);c=mix(c,mix(dt,c,.35)*(.75+.5*vn(vW.xz*7.)),e*.62);{float by=0.;for(int i=0;i<${BAYS.length};i++){vec3 b=BAY[i];if(sign(vS.y)==b.z)by=max(by,min(smoothstep(b.x-2.,b.x+2.,s+vn(vW.xz*.9)*2.),1.-smoothstep(b.y-2.,b.y+2.,s+vn(vW.xz*.9)*2.)));}by*=1.-smoothstep(7.2,8.2,a+fb(vW.xz*1.4)*1.2);vec3 gr=desat(texture(uDirt,vW.xz/2.1).rgb,.12)*vec3(.80,.80,.79)*(.7+.5*fb(vW.xz*.8));c=mix(c,gr,by);}
  float vis=mix(1.,cv.a,.8);if(vS.z>.5||a<${FACE})vis*=roadVis(s,sign(vS.y)*min(a,${FACE}-.12));if(vS.z>1.5){float q=smoothstep(3.75,4.75,a+(fb(vW.xz*2.1)-.5)*1.3);vec3 g=desat(texture(uDirt,vW.xz/1.5).rgb,.3)*vec3(.62,.56,.45)*(.6+.6*fb(vW.xz*3.));c=mix(c,g,q*.8);vis*=1.-.45*smoothstep(4.2,5.6,a);}n=nn;O=fin(shade(c,n,mix(.2,1.,vis)*.90*ao,_mr,.10,vW),vW,1.);O.a=1.;}`,extra:{polygonOffset:false}});
 for(const sg of[1,-1])for(let s=0;s<R.N-1;s+=CH){const e=Math.min(R.N-1,s+CH);
  add(sweep(R,s,e,1,q=>{const w=wallAt(q,sg),r=railAt(q,sg);const y0=.012;const l=[[3.2,y0],[3.5,.03+.05*(sg>0)],[3.85,.05],[FACE+(w[0]?(w[0].t==="cliff"?1.75:.45+(w[0].lean||0)*w[1]):.45),.05]];if(!w[0]){l[3][1]=bank(q,sg*(FACE+.45))-.03}const fl=w[0]?(w[0].t==='cliff'?2:1):0;return l.map(p=>[p[0]*sg,p[1],fl])},sg>0),vergeM);
  add(sweep(R,s,e,1,q=>{const[w,h]=wallAt(q,sg);const o={};const st=[-1,0,.5,1.1,2,3.2,4.9,7,9.7,12.6];const lean=w?(w.t==='cliff'?1.3:(w.lean||0)*h+.22):0;return st.map((a,i)=>{if(i===0){const d=FACE+.1+(w?(w.t==="cliff"?1.2:lean):0);pos(R,q,sg*d,o);return[sg*d,-.4,0,0,o.y-o.bank*sg*4-.4]}i--;const d=FACE+.1+(w?Math.max(a,lean+(i?a*.25:0)):a);let y=bank(q,sg*Math.max(FACE+.001,d))+(w?(i?-.05:-.35):0);const f=sstep(6.5,13.5,d);pos(R,q,sg*d,o);y+=fbm(o.px/9,o.pz/9,2)*.22*sstep(6,14,d);const yy=o.y-o.bank*sg*4+y,hy=W.h(o.px,o.pz);return[sg*d,y,0,0,lerp(yy,hy,f)]})},sg>0),vergeM)}
 // ---------------- retaining walls
 const wallFS=(body)=>WALLAO+conc+`uniform sampler2D uSt,uStn,uRk,uRkn,uMs;in vec3 vW,vN;in vec4 vS;void main(){float s=vS.x,v=vS.z,H=vS.w,d=distance(vW,uCam);vec3 N=normalize(vN);vec3 B=vec3(0,1,0),T=abs(N.y)>.985?vec3(1,0,0):normalize(cross(B,N));vec3 c,n=N;float ro=.85,sp=.35;vec2 uv=vec2(s,v);if(N.y>.6)uv.y=abs(vS.y)*1.3;`+body+`
  vec4 cv=coverAt(vW.xz);float base=.55+.45*smoothstep(0.,1.6,v);if(_mr>0.)ro=_mr;sp=.65;O=fin(shade(c,n,mix(1.,cv.a,.75)*base,ro,sp,vW),vW,1.);}`;
 const uS={uSt:{value:T('stacked_stone_wall')},uStn:{value:T('stacked_stone_wall','nr')},uRk:{value:T('cliff_side')},uRkn:{value:T('cliff_side','nr')},uMs:{value:T('rock_face_03')}};
 const top=`float tp=H-v;float mo=smoothstep(.45,.75,fb(vec2(s*.5,v*.9))+.35*exp(-tp*1.6)+.3*exp(-v*2.2)-.12);`;
 const M={conc:mat({uniforms:{...uw,...uC,...uS},vs:VS,side:2,fs:wallFS(`vec3 t=texture(uC,uv/vec2(4.1,3.6)).rgb,t2=texture(uC,uv.xy/vec2(13.,11.)+.37).rgb;c=mix(t,t2,.4);c=mix(vec3(dot(c,vec3(.33))),c,.6);c=mix(vec3(.19),c,.72)*vec3(1.62,1.54,1.38);float hs=clamp(H/3.4,.12,1.);${top}
   float pj=abs(fract(s/8.)-.5)*8.;float pj2=min(fract(s/8.),1.-fract(s/8.))*8.;c*=1.-.55*(1.-smoothstep(.012,.03+fwidth(s),pj2));c*=.90+.2*h11(floor(s/8.)+floor(v/2.4)*7.);float hj=min(fract(v/2.4),1.-fract(v/2.4))*2.4;c*=1.-.3*(1.-smoothstep(.008,.02+fwidth(v),hj));
   float dr=fb(vec2(s*2.6,v*.10+3.));float dr2=vn(vec2(s*7.,v*.2));c*=1.-hs*(.52*smoothstep(.46,.75,dr)*exp(-tp*.42)+.14*dr2*exp(-tp*.8));c*=.82+.30*fb(vec2(s*.12,v*.3));c=mix(c,vec3(.062,.066,.034),mo*.42*hs);c=mix(c,vec3(.40,.39,.36),smoothstep(.66,.78,fb(vec2(s*.8+9.,v*1.4)))*.22);
   if(N.y>.6)c*=.40+.3*fb(vec2(s*2.,3.));n=nmap(uCn,uv/vec2(4.1,3.6),N,T,B,.8);`)}),
  slate:mat({uniforms:{...uw,...uC,...uS},vs:VS,side:2,fs:wallFS(`vec3 t=texture(uSt,uv/vec2(4.4,1.9)).rgb;c=mix(desat(t,.10),vec3(.085),.22)*vec3(2.15,2.14,2.02);if(N.y>.6)c*=.35;${top}float k=fb(uv*vec2(.5,.8));c*=.62+.72*k;c=mix(c,vec3(.050,.066,.022),mo*.55);n=nmap(uStn,uv/vec2(4.4,1.9),N,T,B,1.0);_mr=max(_mr,.82);c*=.58+.60*smoothstep(.03,.18,dot(t,vec3(.4)));`)}),
  crib:mat({uniforms:{...uw,...uC,...uS},vs:VS,side:2,fs:wallFS(`vec2 g=vec2(s/1.5+.5*mod(floor(v/.55),2.),v/.55);vec2 f=fract(g);float b=step(.80,f.y);float st=step(abs(f.x-.5),.13);float so=max(b,st);vec3 t=texture(uC,uv/2.).rgb;c=mix(vec3(.030,.026,.017),t*vec3(1.05,1.03,.96),so);${top}c=mix(c,vec3(.05,.06,.025),mo*.5);n=nmap(uCn,uv/2.,N,T,B,so);ro=mix(.95,_mr,so);_mr=0.;`)}),
  cliff:mat({uniforms:{...uw,...uC,...uS},vs:VS,side:2,fs:wallFS(`vec2 q=vec2(s,vW.y);{vec3 fN=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(fN,uCam-vW)<0.)fN=-fN;N=normalize(mix(N,fN,.80*(1.-smoothstep(30.,90.,d))));n=N;}vec3 bw=pow(abs(N),vec3(4.));bw/=bw.x+bw.y+bw.z;vec3 P=vW/4.6,Q=vW/9.3+.4;vec3 t=texture(uRk,P.zy).rgb*bw.x+texture(uRk,P.xz).rgb*bw.y+texture(uRk,P.xy).rgb*bw.z,t2=texture(uMs,Q.zy).rgb*bw.x+texture(uMs,Q.xz).rgb*bw.y+texture(uMs,Q.xy).rgb*bw.z;t=desat(t,.12);t2=desat(t2,.15);float k=smoothstep(.35,.65,fb(q/6.));c=mix(t*1.5,t2*1.45,k)*vec3(1.,1.0,.96);float bed=vn(vec2(s*.12,vW.y*1.9+s*.16));c*=.55+.80*bed*.6+.35*fb(q*.6);
   c=mix(c,vec3(.36,.33,.27),smoothstep(.60,.8,fb(q*.23+5.))*.35);c*=1.-.45*smoothstep(.5,.8,fb(vec2(s*.9,vW.y*.12)));c*=.80+.36*vn(vec2(s*.07,vW.y*3.3+s*.04));float up=smoothstep(.35,.75,N.y+(fb(q*1.7)-.5)*.7);c=mix(c,vec3(.060,.078,.024)*(.5+.9*fb(q*7.)),up*.62*smoothstep(.35,.6,fb(q*2.3+4.)));c*=vS.w*vec3(.98,.94,.84);H=v+9.;ro=mix(.72,.92,smoothstep(.1,.5,up));n=normalize(N+((texture(uRkn,P.zy).xyz*2.-1.)*bw.x+(texture(uRkn,P.xy).xyz*2.-1.)*bw.z).x*T*.8+((texture(uRkn,P.zy).xyz*2.-1.)*bw.x+(texture(uRkn,P.xy).xyz*2.-1.)*bw.z).y*B*.8);`)})};
 for(const w of WALLS){const sg=w.side;for(let s=w.s0;s<w.s1;s+=CH){const e=Math.min(w.s1,s+CH);
  if(w.t==='cliff'){const g=sweep(R,s,e,.24,rockAt(w),sg>0);add(g,M.cliff)}
  else{const g=sweepHard(R,s,e,1,q=>{const h=wallH(w,q),l=(w.lean||0)*h;return[[sg*FACE,-.2,-.2,h],[sg*(FACE+l),h,h,h],[sg*(FACE+l+.32),h,h,h],[sg*(FACE+l+.34),h-.6,h-.6,h]]},sg>0);add(g,M[w.t]);
   }}
  if(w.t!=='cliff')for(const s of[w.s0,w.s1]){const h=wallH(w,s),l=(w.lean||0)*h;const o={},q=[[FACE,-.2],[FACE+.34,-.2],[FACE,h],[FACE+.34,h]].map(p=>{pos(R,s,p[0]*sg,o);return[o.px,o.y-o.bank*4*sg+p[1],o.pz,s,p[0]*sg,p[1],h]});const g=new THREE.BufferGeometry();const dir=(s===w.s0?-1:1);g.setAttribute('position',new THREE.Float32BufferAttribute(q.flatMap(p=>p.slice(0,3)),3));g.setAttribute('normal',new THREE.Float32BufferAttribute(q.flatMap(()=>[Math.sin(o.h)*dir,0,-Math.cos(o.h)*dir]),3));g.setAttribute('aS',new THREE.Float32BufferAttribute(q.flatMap(p=>[p[3]+p[4],p[4],p[5],p[6]]),4));g.setIndex([0,1,2,2,1,3]);add(g,M[w.t])}}
 // ---------------- guard rails
 const steel=mat({uniforms:uw,vs:VS,side:2,fs:WALLAO+`in vec3 vW,vN;in vec4 vS;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float s=vS.x,v=vS.z;float k=fb(vec2(s*.8,v*6.)),r=smoothstep(.62,.82,fb(vec2(s*.35,v*3.+4.)));vec3 c=vec3(.250,.246,.232)*(.60+.55*k);c*=1.-.45*smoothstep(.45,.8,fb(vec2(s*.55+3.,v*2.)));c=mix(c,vec3(.13,.085,.05),r*.35);float j=1.-smoothstep(.004,.012+fwidth(s),abs(fract(s/4.)-.5)*4.);c*=1.-.5*j;vec4 cv=coverAt(vW.xz);
  n=normalize(n+vec3(0.,.30,0.));n=bump(n,vW,vn(vec2(s*26.,v*60.))*.0012*(1.-smoothstep(4.,14.,distance(vW,uCam))),1.);float mt=(.34-r*.25)*(1.-.5*j);O=fin(shadeM(c*mix(1.,.62,mt),mix(vec3(.04),c*2.7,mt),n,mix(1.,cv.a,.6)*mix(1.,vS.w,.5),clamp(.58+.20*k+.2*r,.2,.95),vW),vW,1.);O.a=1.05;}`});
 const WP=[[.075,.445],[.02,.455],[0,.475],[0,.515],[.02,.535],[.062,.565],[.075,.59],[.075,.615],[.062,.64],[.02,.67],[0,.69],[0,.73],[.02,.75],[.075,.76]];
 for(const r of RAILS)for(let s=r.s0;s<r.s1;s+=CH){const e=Math.min(r.s1,s+CH),sg=r.side;const drop=q=>-1.0*(1-sstep(0,8,Math.min(q-r.s0,r.s1-q)));
  add(sweep(R,s,e,1,q=>WP.map(([o,y],i)=>[sg*(3.47+o),y+.12+drop(q),y,.50+.50*Math.pow(o/.075,.8)*(y>.6?1:.75)]),sg<0),steel);
  if(r.dbl)add(sweepHard(R,s,e,1,q=>[[3.52,1.055],[3.52,1.125],[3.58,1.125],[3.58,1.055],[3.52,1.055]].map(([d,y])=>[sg*d,y+drop(q)*1.6,y,1]),sg<0),steel)}
 {const g=new THREE.BoxGeometry(.055,1,.10);g.translate(0,.5,0);const n=g.attributes.position.count;g.setAttribute('aS',new THREE.Float32BufferAttribute(new Float32Array(n*4).fill(.8),4));const L=[];const o={};for(const r of RAILS)for(let s=r.s0+3;s<r.s1-2;s+=r.dbl?4:4)for(const _ of[0]){pos(R,s,r.side*3.62,o);const dr=-1.0*(1-sstep(0,8,Math.min(s-r.s0,r.s1-s)));L.push([o.px,o.py,o.pz,o.h,Math.max(.04,r.dbl?1.12+dr*1.6:.86+dr)])}
  const m=mat({vs:`in vec4 aS;out vec3 vW,vN;out vec4 vS;void main(){vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(instanceMatrix)*normal;vS=vec4(w.x+w.z,0.,position.y,.35+.6*position.y);gl_Position=projectionMatrix*(viewMatrix*w);}`,fs:steel.fragmentShader.split('layout(location=0) out vec4 O;\n').pop(),uniforms:uw});
  instChunks(G,g,m,L.map(p=>new THREE.Matrix4().compose(new THREE.Vector3(p[0],p[1],p[2]),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-p[3]),new THREE.Vector3(1,p[4],1))),160)}
 return{group:G,wtex,mats:{roadM,kerbM,vergeM,steel,...M},WALLAO,uw}}
// split instances into spatial chunks so they cull
export function instChunks(G,g,m,ms,size=200){const c=new Map(),v=new THREE.Vector3();for(const x of ms){v.setFromMatrixPosition(x);const k=Math.floor(v.x/size)+','+Math.floor(v.z/size);(c.get(k)||c.set(k,[]).get(k)).push(x)}for(const l of c.values()){const i=new THREE.InstancedMesh(g,m,l.length);l.forEach((x,j)=>i.setMatrixAt(j,x));i.computeBoundingSphere();G.add(i)}}

// The rider ahead, seen from outside. Board, shoes, gloves and arms are your own rider's models lit in world space;
// clothes and head are a soft body marched along the skeleton, so cloth creases and stretches with every pose
import*as THREE from'three';import{mat,U,T}from'./glsl.js';import{pos,at,FACE,FINISH}from'./road.js';import{clamp,lerp,sstep,gn}from'./noise.js';
const V=THREE.Vector3,v=(x,y,z)=>new V(x,y,z),NJ=14,ID='4.';
// a first-person material, relit for the road: same shader, world position for the eye, air in between
const world=(m,u)=>{const c=m.clone();for(const k in m.uniforms)c.uniforms[k]=m.uniforms[k];Object.assign(c.uniforms,U,u);if(m.uniforms.uFlex)c.uniforms.uFlex={value:0};c.fragmentShader=m.fragmentShader.replace(/O=vec4\(([\s\S]*),1\.\);\}\s*$/,`O=vec4(fog($1,vP),${ID}06);}`);return c};
export class Leader{constructor(scene,body,R){this.R=R;this.body=body;this.vel=v(0,0,0);this.G=new THREE.Group();scene.add(this.G);this.P={};this.o={};this.J=[...Array(NJ)].map(()=>new V());
  const u=this.u={uRot:{value:new THREE.Matrix3()},uVis:{value:1},uEyeB:U.uCam,uFeet:{value:[v(0,0,0),v(0,0,0)]},uBl:{value:new THREE.Vector2()}};const mm=new Map(),W=m=>{if(!mm.has(m))mm.set(m,world(m,u));return mm.get(m)};
  this.board=body.board.clone();this.board.traverse(o=>{if(o.isMesh)o.material=W(o.material)});this.wheels=this.board.children.slice(1,5);this.G.add(this.board);
  this.shoes=body.shoes.map(s=>{const o=s.clone();o.material=W(s.material);this.G.add(o);return o});this.gloves=body.gloves.map(s=>{const o=s.clone();o.material=world(s.material,u);this.G.add(o);return o});
  this.arms=[0,1].map(()=>{const t=body.mkTube(W(body.arms[0].o.material),20,22);body.scene.remove(t.o);this.G.add(t.o);return t});
  const su={uJ:{value:this.J},uXp:{value:v(1,0,0)},uXc:{value:v(1,0,0)},uHf:{value:v(0,0,-1)},uHu:{value:v(0,1,0)},uBow:{value:.05},uHem:{value:0},uTk:{value:0},uInv:{value:new THREE.Matrix4()},uPM:{value:null},uLo:{value:v(0,0,0)},uHi:{value:v(0,0,0)},uSp:{value:0},uVis:u.uVis,uDn:{value:T('denim_fabric','nr')}};this.su=su;
  this.m=mat({uniforms:su,side:1,vs:`out vec3 vL;uniform vec3 uLo,uHi;void main(){vL=mix(uLo,uHi,position+.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(vL,1.);}`,fs:`uniform vec3 uJ[${NJ}],uXp,uXc,uHf,uHu,uLo,uHi;uniform float uBow,uSp,uVis,uHem,uTk;uniform mat4 uPM,uInv;uniform mat4 modelMatrix;uniform sampler2D uDn;in vec3 vL;
   float smn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
   float cap(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r1,r2,h);}
   // trouser leg: creases gather behind the knee and stack up above the shoe
   float leg(vec3 p,vec3 a,vec3 b,float r1,float r2,float sd,float ank){vec3 q=p-a,d=b-a;float L=length(d);d/=L;float y=dot(q,d),h=clamp(y/L,0.,1.);vec3 w=q-d*h*L;float r=length(w),e=r-mix(r1,r2,h);if(e<.035&&r>.001){vec3 k=normalize(cross(d,vec3(.3,.1,1.)));vec2 c=vec2(dot(w,k),dot(w,cross(d,k)))/r;float st=ank*smoothstep(.55,.95,h),nk=exp(-pow((ank>.5?h:1.-h)/.22,2.));
     float f=(vn(vec2(c.x*1.7+c.y*.8+sd,y*17.+c.y*1.6+sd*3.))-.5)*(.013+.012*nk+.010*st)+(.5-abs(vn(vec2(c.x*1.3-c.y*1.2+sd*2.,y*21.+c.x*2.6+c.y*1.4))-.5)*2.)*(.007+.016*st+.012*nk)-.004+(vn(vec2(c.y*1.6+sd,y*9.-uTime*9.))-.5)*.010*uSp*(1.-nk);e-=f*smoothstep(.035,.012,e);}return e;}
   vec3 g_q;float g_h;
   float ell(vec2 p,vec2 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/max(b,1e-3);}
   // x: distance, y: 0 trousers 1 shirt 2 skin 4 helmet 5 hair 6 strap
   vec2 u2(vec2 a,vec2 b){return a.x<b.x?a:b;}
   vec2 map(vec3 p){vec3 P=uJ[4],D=uJ[5]-P;float L=length(D);D/=L;float y=dot(p-P,D),h=clamp(y/L,-.35,1.);
    vec3 Xp=normalize(uXp-D*dot(uXp,D)),Zp=cross(Xp,D);
    float lg=min(smn(leg(p,P-Xp*.088-D*.02,uJ[2],.102,.077,1.,0.),leg(p,uJ[2],uJ[0]+vec3(0.,.050,0.),.075,.058,2.,1.),.06),smn(leg(p,P+Xp*.088-D*.02,uJ[3],.102,.077,3.,0.),leg(p,uJ[3],uJ[1]+vec3(0.,.050,0.),.075,.058,4.,1.),.06));
    float hp=cap(p,P-Xp*.062+D*.03,P+Xp*.060+D*.03,.106,.106);hp=smn(hp,min(length(p-P+Xp*.056-Zp*.028+D*.022),length(p-P-Xp*.056-Zp*.028+D*.022))-.094,.12);lg=smn(lg,hp,.10);if(lg<.04){float g0=lg,x=dot(p-P,Xp),z=dot(p-P,Zp);lg+=.004*exp(-pow(x/.008,2.))*smoothstep(.02,.10,z)*smoothstep(.09,.0,y);lg-=(vn(vec2(x*16.+y*9.+3.,y*30.-abs(x)*20.))-.5)*.014*smoothstep(-.02,.06,z)+(vn(vec2(x*9.-y*14.+8.,y*11.+x*6.))-.5)*.016*smoothstep(-.02,.06,z);lg=mix(lg,g0,smoothstep(.012,.04,g0));}
    vec3 X=normalize(mix(uXp,uXc,clamp(h,0.,1.)));X=normalize(X-D*dot(X,D));vec3 Z=cross(X,D);float hc=clamp(h,0.,1.);vec3 q=p-P-D*(h*L)-Z*uBow*4.*hc*(1.-hc);vec2 s=vec2(dot(q,X),dot(q,Z));
    float hem=smoothstep(.45,-.25,h);vec2 rr=vec2(mix(.158,.178,smoothstep(0.,.6,h)),mix(.128,.122,smoothstep(0.,.6,h)))+hem*vec2(.018,.020);rr*=1.-.42*smoothstep(.78,1.05,y/L);
    float to=smn(ell(s,rr),max(max(lg-.016+.006*uTk,length(p-P-Zp*.03)-.235),-dot(p-P,Zp)-.165),.05);if(to<.05){vec2 c=normalize(s+1e-4);float w=y*uSp;
     float f1=vn(vec2(c.x*2.1+y*7.+4.,y*8.-c.y*1.5)),f2=vn(vec2(c.x*3.2-y*15.,c.y*2.+y*10.+8.)),f3=vn(vec2(c.x*4.6+y*19.+2.,y*17.-c.x*5.));float f=(f1-.5)*.034+(.5-abs(f2-.5)*2.)*.017+(.5-abs(f3-.5)*2.)*.009+(vn(vec2(c.x*2.3+3.,y*11.+uTime*(5.+9.*uSp)))-.5)*(.010+.034*hem)*uSp+(vn(vec2(c.x*6.,y*25.+uTime*17.*uSp+c.y*3.))-.5)*.011*uSp*(.35+hem);to-=f*smoothstep(1.02,.8,y/L)*smoothstep(.05,.02,to);}
    float cut=-(y-uHem-uTk*(.16*smoothstep(.105,-.06,dot(p-P,Zp)))+.022*(vn(vec2(s.x*14.,uTime*6.*uSp+s.y*9.))-.5)*(1.+2.*uSp));to=max(to,cut);to=max(to,y-L-.02);
    float sh=smn(cap(p,uJ[7],uJ[5]-D*.035,.066,.075),cap(p,uJ[5]-D*.035,uJ[8],.075,.066),.03);to=smn(to,sh,.085);
    for(int i=0;i<2;i++){vec3 a=uJ[7+i],b=uJ[9+i];vec3 d=b-a;float l=length(d);d/=l;float t=dot(p-a,d),k=clamp(t/l,0.,.72);vec3 w=p-a-d*k*l;float e=length(w)-mix(.066,.074,k/.72);if(e<.04)e-=(vn(vec2(dot(w,uHu)*30.+float(i)*5.,t*24.+uTime*8.*uSp))-.5)*.016*(1.+uSp*k)+.006*sin(t*70.+dot(w,uHf)*30.)*smoothstep(.2,.7,k);e=max(e,t-l*.68);to=smn(to,e,.045);}
    vec2 r=u2(vec2(lg,0.),vec2(to,1.));
    vec3 c=p-uJ[6],R_=cross(uHf,uHu);vec3 m=vec3(abs(dot(c,R_)),dot(c,uHu),dot(c,uHf));
    // helmet: a shell that comes low at the back, clear of the brow, with a rolled rim
    vec3 e=vec3(.118,.128,.143);vec3 hm=m-vec3(0.,.018,-.006);float k0=length(hm/e),k1=length(hm/(e*e));float hd=k0*(k0-1.)/k1;float rim=m.y+.040-.050*smoothstep(-.02,.11,m.z)+.010*smoothstep(.05,.0,abs(m.z+.01));float hl=max(hd,-rim);hl=smn(hl,max(abs(hd)-.0045,abs(rim)-.006),.004);r=u2(r,vec2(hl,4.));
    float fc=smn(length((m-vec3(0.,-.020,.008))/vec3(.90,1.12,1.04))-.092,length(m-vec3(0.,-.085,.055))-.045,.05);fc=smn(fc,length(m-vec3(0.,-.035,.112))-.014,.02);fc=min(fc,length((m-vec3(.083,-.045,-.004))*vec3(1.8,.9,1.2))-.028);
    float nk=cap(p,uJ[5]-D*.02+uHf*.01,uJ[6]-uHu*.045-uHf*.012,.060,.056);fc=smn(fc,nk,.03);r=u2(r,vec2(fc,2.));
    float hr=length((m-vec3(0.,-.028,-.028))/vec3(1.,1.15,1.))-.095;hr=max(hr,m.z-.012);hr-=(vn(vec2(m.x*160.,m.y*30.))-.5)*.006;r=u2(r,vec2(hr,5.));
    float st=max(abs(length(m.xy*vec2(1.,.80)-vec2(0.,-.018))-.094)-.003,abs(m.z-.018-.25*(m.y+.05))-.009);st=max(st,m.y+.03);r=u2(r,vec2(st,6.));return r;}
   void main(){vec3 ro=(uInv*vec4(uCam,1.)).xyz,rd=normalize(vL-ro);vec3 a=(uLo-ro)/rd,b=(uHi-ro)/rd;vec3 mn=min(a,b),mx=max(a,b);float t=max(max(mn.x,max(mn.y,mn.z)),0.),t1=min(mx.x,min(mx.y,mx.z));float px=.00045*length(vL-ro);
    // march, normal and occlusion share one loop: the body is written out once per call, and seven copies took half a minute to compile
    vec2 d=vec2(1.);vec3 p=ro+rd*t,q=p,n=vec3(0.),kk=vec3(1.,-1.,-1.);float ep=.002,ao=1.;int ph=0;for(int i=0;i<71;i++){vec2 h=map(q);
     if(ph==0){d=h;if(t>t1)break;if(h.x<px||i>=63){if(h.x>max(px*2.5,.004))break;p=q;ep=max(.0018,px*1.2);ph=1;q=p+kk*ep;}else{t+=max(h.x*.78,px*.5);q=ro+rd*t;}}
     else if(ph<5){n+=kk*h.x;ph++;if(ph==5){n=normalize(n);q=p+n*.10;}else{kk=ph==2?vec3(-1.,-1.,1.):ph==3?vec3(-1.,1.,-1.):vec3(1.);q=p+kk*ep;}}
     else if(ph==5){ao=clamp(.30+.70*h.x/.10,0.,1.);ph=6;q=p+n*.03;}else{ao=min(ao,clamp(.45+.55*h.x/.03,0.,1.));ph=7;break;}}
    if(ph<7)discard;ao*=mix(.62,1.,smoothstep(0.,.6,p.y));if(dot(n,-rd)<0.)n=normalize(n-rd*dot(n,rd)*1.02);
    int k=int(d.y+.5);vec3 P=uJ[4],D=normalize(uJ[5]-P);float y=dot(p-P,D);vec3 Xp=normalize(uXp-D*dot(uXp,D)),Zp=cross(Xp,D);float x=dot(p-P,Xp),z=dot(p-P,Zp);vec3 c;float rg=.9,sp=.35;vec3 R_=cross(uHf,uHu),m=vec3(dot(p-uJ[6],R_),dot(p-uJ[6],uHu),dot(p-uJ[6],uHf));
    if(k==0){vec2 q=vec2(x+z,y)*7.;vec3 tn=nr(texture(uDn,q).xyz);n=normalize(n+(Xp*tn.x+D*tn.y)*.35);c=vec3(.058,.053,.050)*(.80+.40*fb(p.xy*vec2(9.,11.)+p.z*8.));rg=.88;
      float bk=smoothstep(.06,.09,z);// seat: middle seam, yoke, pockets, belt
      float s1=abs(x)-.0010,s2=abs(y-.028-abs(x)*.22)-.0012;vec2 pk=abs(vec2(abs(x)-.088,y+.040+.010*(1.-smoothstep(.0,.045,abs(abs(x)-.088)))))-vec2(.046,.050);float s3=abs(max(pk.x,pk.y))-.0013;float aa=px*1.2;c*=1.-.42*bk*(1.-smoothstep(0.,.002+aa,min(min(s1,s2),s3)));c=mix(c,vec3(.15,.13,.105),bk*.35*(1.-smoothstep(0.,.0012+aa,abs(abs(max(pk.x,pk.y)+.005)-.0008))));
      if(y>.055&&length(p-P)<.215&&z>-.12){c=vec3(.028,.027,.027);rg=.6;if(y>.098)c=vec3(.33,.30,.27);}
      c*=1.+.8*pow(1.-clamp(dot(n,-rd),0.,1.),3.);}
    else if(k==1){float L=length(uJ[5]-P);vec3 Xc=normalize(uXc-D*dot(uXc,D)),Zc=cross(Xc,D);vec2 q=vec2(dot(p-P,Xc),y/L);float back=smoothstep(.03,.06,dot(p-P,Zc));c=vec3(.66,.665,.67)*(.965+.05*vn(p.xy*420.+p.z*390.));c*=1.-.07*smoothstep(.45,.75,fb(p.xy*7.+p.z*5.));
      // own print: rust block, a ridge line cut out of it
      vec2 w=vec2(q.x,(q.y-.70)*L);vec2 bx=abs(w)-vec2(.098,.052);float in_=max(bx.x,bx.y);float rg_=w.y+.012-.030*(1.-smoothstep(0.,.050,abs(w.x+.030)))-.021*(1.-smoothstep(0.,.042,abs(w.x-.034)));float pr=(1.-smoothstep(-.001,.001+px,in_))*smoothstep(-.001-px,.0015+px,abs(rg_)-.0042);pr*=.86+.14*smoothstep(.3,.5,fb(w*130.));c=mix(c,vec3(.27,.062,.026),pr*back);
      float hm=abs(y+.066)-.0008;c*=1.-.25*(1.-smoothstep(0.,.0016+px,hm));rg=.95;sp=.2;}
    else if(k==2){c=mix(vec3(.43,.285,.215),vec3(.36,.215,.160),fb(m.xy*40.)*.7);c=mix(c,vec3(.17,.12,.095),smoothstep(-.055,-.085,m.y)*step(.0,m.z)*.45*step(-.15,m.y));rg=.5;sp=.55;if(m.z>.045&&abs(m.y+.030-.012*m.z*8.*0.)<.021-.05*max(0.,.02-abs(m.x))){c=vec3(.012,.011,.010);rg=.10;sp=1.2;}}
    else if(k==4){c=vec3(.012,.0125,.0135);rg=.16;sp=1.;float bd=abs(abs(m.x)-.016)-.0065;float up=smoothstep(-.01,.01,m.y);c=mix(c,vec3(.34,.075,.028),(1.-smoothstep(0.,.0015+px,bd))*up);float rim=m.y+.040-.050*smoothstep(-.02,.11,m.z);if(rim<.007){c=vec3(.018);rg=.65;}rg=mix(rg,.45,.6*smoothstep(.62,.75,fb(m.xz*38.+m.y*20.)));}
    else if(k==5){c=vec3(.050,.031,.019)*(.6+.8*vn(vec2(m.x*300.,m.y*40.)));rg=.55;sp=.6;}else{c=vec3(.02);rg=.7;}
    vec4 w=modelMatrix*vec4(p,1.);vec3 N=normalize(mat3(modelMatrix)*n);vec4 cp=uPM*(viewMatrix*w);gl_FragDepth=clamp(cp.z/cp.w*.5+.5,0.,1.);
    vec3 r=shade(c,N,ao,rg,sp,w.xyz);r+=c*vec3(.155,.150,.142)*smoothstep(.2,-1.,N.y)*.5*ao;if(k==2)r+=c*vec3(.05,.018,.011);r*=uVis;if(!(r.x+r.y+r.z<30.))r=c;O=fin(r,w.xyz,${ID});}`});
  this.b=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),this.m);this.b.frustumCulled=false;this.G.add(this.b);
  // shade on the asphalt: board, hips, and the hand when it is down
  const sg=new THREE.PlaneGeometry(3.4,3.4);sg.rotateX(-Math.PI/2);this.sm=mat({uniforms:{uB:{value:v(0,0,0)},uH:{value:v(0,0,0)},uK:{value:v(0,9,0)}},vs:`out vec3 vL;void main(){vL=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fs:`uniform vec3 uB,uH,uK;in vec3 vL;void main(){vec2 p=vL.xz,q=p-uB.xy;float c=cos(uB.z),s=sin(uB.z);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);float d=length(max(abs(q)-vec2(.06,.40),0.));float a=.36*(1.-smoothstep(.0,.15,d))+.12*(1.-smoothstep(0.,.6,d));float hh=length((p-uH.xy)*vec2(1.,.9));a+=mix(.50,.13,smoothstep(.35,.9,uH.z))*(1.-smoothstep(0.,mix(.45,.95,smoothstep(.35,.9,uH.z)),hh));a+=.55*(1.-smoothstep(.02,.05+uK.y*1.6,length(p-uK.xz)))*(1.-smoothstep(.03,.28,uK.y));O=vec4(0.,0.,0.,min(a,.62));}`,extra:{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-8,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}});
  this.sh=new THREE.Mesh(sg,this.sm);this.sh.position.y=.012;this.sh.renderOrder=3;this.G.add(this.sh);this.G.traverse(o=>{if(o.isMesh)o.frustumCulled=false});this.G.visible=false}
 pose(L,B,t,dt){const Q=this.P,K=(k,x,r=8)=>Q[k]=Q[k]===undefined||dt<=0?x:Q[k]+(x-Q[k])*(1-Math.exp(-r*dt));const J=this.J,sp=clamp(L.v/30),n=(f,i,a=1)=>gn(t*f,i)*a*(.35+.65*sp);
  const tk=K('tk',L.tuck,5),sl=K('sl',L.slide,7),br=K('br',Math.max(L.brake,L.mode==='end'?.6:0),4),le=K('le',clamp(L.lean,-1,1),9),sd=K('sd',L.slide>.05?L.side:Math.sign(L.lean)||1,9),cr=K('cr',sstep(.18,.8,Math.abs(L.lean))*sstep(6,14,L.v)*(1-L.slide),5),rd=K('rd',L.mode==='ready'||L.v<.3&&L.mode==='end'?1:0,3),lk=K('lk',B.look,7),hd=K('hd',B.hand,7),ar=K('ar',B.arm,6),wv=K('wv',B.wave,4),hang=K('hg',-Math.atan(L.latG)*lerp(.78,.30,L.slide)*-1,8),wb=L.wob*L.wob*Math.sin(L.wph);
  // --- board
  const yaw=-L.yaw,roll=-(le*.17*(1-sl*.5)+wb*.06);this.board.rotation.set(0,yaw,roll,'YXZ');this.board.position.set(0,0,0);for(const w of this.wheels)w.rotation.x-=L.v*Math.cos(L.yaw)*dt/.0355;this.board.updateMatrix();const bm=this.board.matrix,bq=this.board.quaternion;
  const foot=(i,x,z,a,y=0)=>{const s=this.shoes[i];s.position.set(x,.1045+y,z).applyMatrix4(bm);s.quaternion.copy(bq).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0,a,0)));this.u.uFeet.value[i].set(x,z,-a);s.updateMatrix();return s};
  const up=Math.max(0,1-tk);foot(0,-.004,-.225,lerp(-.78,-.55,tk));let bx=.004,bz=lerp(.215,.115,tk),by=0,ba=lerp(-1.25,-.72,tk),kick=0;const pu=L.push;if(pu>=0){const p=pu,c=p<.30?sstep(0,.30,p):p<.72?1:1-sstep(.72,1,p),sw=p<.30?0:sstep(.30,.68,p);bx=lerp(bx,.27,c);bz=lerp(bz,lerp(-.24,.50,sw),c);by=c*(-.1045+.012+.16*Math.sin(Math.PI*clamp(p/.30))*(p<.3)+.20*Math.sin(Math.PI*clamp((p-.68)/.32))*(p>.68));ba=lerp(ba,-.05,c);kick=c}if(rd>.01){bx=lerp(bx,.30,rd);bz=lerp(bz,.10,rd);by=lerp(by,-.092,rd);ba=lerp(ba,-.75,rd)}foot(1,bx,bz,ba,by);if(kick>.05||rd>.3)this.u.uFeet.value[1].set(9,9,0);
  // ankles heel-up in a tuck: the back foot rolls onto its toes
  const A0=J[0].set(0,.085,.058).applyMatrix4(this.shoes[0].matrix),A1=J[1].set(0,.085,.058).applyMatrix4(this.shoes[1].matrix);
  // --- pelvis, neck, head and hands for each posture, blended
  const X=sl*(1-tk*.3),s1=sd>0?sstep(0,1,sd):0,s0=1-s1;
  const mk=(st,tu,sr,sL)=>{const o=v(...st);o.lerp(v(...tu),tk);const q=v(...sr).multiplyScalar(s1).add(v(...sL).multiplyScalar(s0));return o.lerp(q,X)};
  const P=mk([-.03,.905,.05],[-.005,.700,.205],[.27,.440,.12],[-.31,.420,.07]),N=mk([.05,1.350,-.16],[-.015,.905,-.285],[.50,.790,-.10],[-.40,.850,-.10]),H=mk([.075,1.515,-.255],[-.005,.965,-.475],[.545,.955,-.215],[-.36,1.035,-.20]);
  let hl=mk([-.40,.93,-.42],[-.075,.905,.085],[-.02,.36,-.33],[-.80,.075,-.12]),hr=mk([.44,.90,.18],[.080,.925,.125],[.93,.075,-.05],[.16,.98,-.52]);let pa=lerp(lerp(.72,.22,tk),lerp(.55,.75,s1),X),ca=lerp(lerp(.50,.06,tk),lerp(.30,.25,s1),X);
  // carving without sliding: sink, drop the inside hand
  if(cr>.01){const q=le>0?1:-1,c=cr*(1-tk*.55);P.add(v(q*.04*c,-.12*c*up,.06*c));N.add(v(q*.10*c,-.23*c*up,-.07*c));H.add(v(q*.11*c,-.23*c*up,-.10*c));const lo=v(q*.58,.34,-.12),hi=v(-q*.50,.92,-.10);if(q>0){hr.lerp(lo,c);hl.lerp(hi,c)}else{hl.lerp(lo,c);hr.lerp(hi,c)}}
  if(br>.01){const c=br*(1-X);N.y+=.05*c;hl.lerp(v(-.62,1.06,-.16),c*.8);hr.lerp(v(.62,1.04,.12),c*.8)}
  if(kick>.01){P.y-=.05*kick;P.x+=.03*kick;N.add(v(.05*kick,-.10*kick,-.10*kick));H.add(v(.05*kick,-.10*kick,-.13*kick));hl.lerp(v(-.36,.86,-.10-.30*Math.sin(pu*6.28)),kick);hr.lerp(v(.36,.86,.10+.30*Math.sin(pu*6.28)),kick)}
  if(rd>.01){P.lerp(v(.09,.905,.02),rd);N.lerp(v(.09,1.405,-.02),rd);H.lerp(v(.09,1.590,-.055),rd);hl.lerp(v(-.17,.83,-.08),rd);hr.lerp(v(.36,.83,.08),rd);pa=lerp(pa,.55,rd);ca=lerp(ca,.60,rd)}
  // looking back opens the chest; the arm that points out a car; the hand along the wall
  ca+=lk*.45;if(hd>.01){const wx=Math.min(.86,FACE-.05-L.d);hr.lerp(v(wx,.98+n(2.3,40,.10),.06+n(1.7,41,.08)),hd);N.x+=.05*hd;ca+=.12*hd}if(ar>.01)hl.lerp(v(-.70,N.y+.10,-.30),ar);if(wv>.01)hr.lerp(v(.42,N.y+.52+.03*Math.sin(t*6),.02),wv);
  const flo=(p,i,a)=>{p.x+=n(1.0,i,a);p.y+=n(1.4,i+20,a*.8);p.z+=n(.8,i+9,a*.6);return p};flo(P,1,.022);flo(N,1.4,.034);flo(H,1.8,.040);flo(hl,1.4,.045*(1-.5*tk));flo(hr,1.5,.045*(1-.5*tk));const bump=(gn(t*21,3)*.007+gn(t*37,8)*.004)*sp;P.y+=bump*.6;N.y+=bump;H.y+=bump*1.3;P.x+=wb*.03;N.x-=wb*.05;
  // everything above the deck falls into the turn; a planted hand stays planted
  const c=Math.cos(hang),s=Math.sin(hang),fall=p=>{const x=p.x,y=p.y;p.x=x*c+y*s;p.y=y*c-x*s;return p};const kl=hl.clone(),kr=hr.clone();for(const p of[P,N,H,hl,hr])fall(p);const dn=X*sstep(.5,1,X);(s1>.5?hr:hl).lerp(s1>.5?kr:kl,dn);hl.y=Math.max(hl.y,.055);hr.y=Math.max(hr.y,.055);
  // legs have a length: pull the hips in if a foot is out of reach
  for(const a of[A0,A1]){const d=P.clone().sub(a),l=d.length();if(l>.90)P.addScaledVector(d,(.90-l)/l)}
  J[4].copy(P);J[5].copy(N);J[6].copy(H);const ax=a=>v(Math.cos(a),0,Math.sin(a));const D=N.clone().sub(P).normalize(),orth=x=>x.addScaledVector(D,-x.dot(D)).normalize();const rl=(X*(s1-.5)*.7+hang*.5);const xp=orth(ax(pa).add(v(0,-rl*.35,0))),xc=orth(ax(ca).add(v(0,-rl*.5,0)));this.su.uXp.value.copy(xp);this.su.uXc.value.copy(xc);this.su.uBow.value=lerp(.035,.060,tk);this.su.uTk.value=tk*(1-X);this.su.uHem.value=lerp(lerp(-.085,-.022,tk),-.010,X);const Zc=xc.clone().cross(D);
  const S0=J[7].copy(N).addScaledVector(xc,-.172).addScaledVector(D,-.045),S1=J[8].copy(N).addScaledVector(xc,.172).addScaledVector(D,-.045);const re=lerp(.02,-.03,tk);S0.addScaledVector(Zc,re);S1.addScaledVector(Zc,re);
  // hands on the small of the back sit on the cloth, whatever the spine does
  const wk=tk*(1-X)*(1-ar)*(1-cr*.45);if(wk>.01){const mid=P.clone().lerp(N,.30);const ho=(h,x,y,k)=>h.lerp(mid.clone().addScaledVector(xc,x).addScaledVector(D,y).addScaledVector(Zc,.182),k*sstep(.3,.95,tk));ho(hl,-.060,.025,wk);ho(hr,.075,-.030,wk*(1-hd))}
  const ik=(a,b,l1,l2,po)=>{const d=b.clone().sub(a);let q=d.length();const M=(l1+l2)*.998;if(q>M){b.copy(a).addScaledVector(d,M/q);q=M}d.normalize();const x=(l1*l1-l2*l2+q*q)/(2*q),h=Math.sqrt(Math.max(0,l1*l1-x*x));const p=po.addScaledVector(d,-po.dot(d)).normalize();return a.clone().addScaledVector(d,x).addScaledVector(p,h)};
  const h0=P.clone().addScaledVector(xp,-.088),h1=P.clone().addScaledVector(xp,.088);J[2].copy(ik(h0,A0.clone(),.455,.440,v(.42,.35,-.85).lerp(s1>.5?v(.75,.45,-.35):v(.35,.9,-.5),X)));J[3].copy(ik(h1,A1.clone(),.455,.440,v(lerp(.62,.30,tk),.25,lerp(-.70,-.95,tk)).lerp(s1>.5?v(.9,.1,-.25):v(.5,.9,-.2),X).lerp(v(.3,.1,-1),kick)));
  // --- head
  const gaze=v(Math.sin(this.gz=K('gz',clamp(L.ks*11,-.7,.7)+lk*2.25,6)),lerp(-.02,.0,tk)-.12*lk,-Math.cos(this.gz)).normalize(),hu=v(0,1,0).addScaledVector(D,.35*(1-tk)).add(v(hang*.35,0,0));hu.addScaledVector(gaze,-hu.dot(gaze)).normalize();this.su.uHf.value.copy(gaze);this.su.uHu.value.copy(hu);
  // --- arms and gloves
  [[hl,S0,0],[hr,S1,1]].forEach(([h,a,i])=>{const q=i?1:-1;const po=v(q*lerp(.75,1.0,wk),lerp(-.55,.05,wk),lerp(.35,.25,wk));if(wk<.5&&X>.5)po.set(q*.4,.2,.8);const e=ik(a,h,.285,.262,po);J[9+i].copy(e);J[11+i].copy(h);const g=this.gloves[i],down=dn*((s1>.5)===!!i?1:0),f=h.clone().sub(e).normalize();const uz=v(q*.35,1,.05).lerp(v(0,1,0),down).lerp(v(q*.8,.35,-.2),hd*i).lerp(Zc.clone().negate(),wk);const fw=f.clone().lerp(v(f.x*.5,-.05,-.9).normalize(),down*.75).lerp(v(-q*.95,0,0).addScaledVector(D,-.42).normalize(),wk*.96).normalize();const z=fw.clone().negate(),x=uz.cross(z).normalize(),y=z.clone().cross(x);g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));g.position.copy(h);g.updateMatrix();g.material.uniforms.uFlex.value=lerp(lerp(-.30+.25*gn(t*.6,i*9),-.75,wk),-.15,down);const wr=v(0,.003,.088).applyMatrix4(g.matrix);
   this.body.fill(this.arms[i],a,e,wr,u=>lerp(.050,.0285,sstep(.1,1,u))*(1+.27*Math.exp(-(((u-.64)/.12)**2))),(u,an)=>.03*Math.cos(an*2)*u+.05*Math.exp(-(((u-.66)/.10)**2))*Math.cos(an+1.1)+.018*Math.sin(an*3+.6)*sstep(.55,.9,u),.10)});
  // tight box round everything the soft body can reach
  const lo=this.su.uLo.value.set(9,9,9),hi=this.su.uHi.value.set(-9,-9,-9);for(let i=0;i<9;i++){lo.min(J[i]);hi.max(J[i])}for(const i of[9,10]){const m=J[i-2].clone().lerp(J[i],.75);lo.min(m);hi.max(m)}lo.addScalar(-.235);hi.addScalar(.235);lo.y=Math.max(lo.y,.02);this.su.uSp.value=sp;
  this.sm.uniforms.uB.value.set(0,0,yaw);this.sm.uniforms.uH.value.set(P.x*.8,P.z*.8,P.y);const kh=s1>.5?hr:hl;this.sm.uniforms.uK.value.set(kh.x,kh.y-.03,kh.z)}
 // L: their state, B: their mind (glances, hands), vis: light reaching them
 update(L,B,t,dt,cam,vis,on){const G=this.G;if(!on){G.visible=false;this.vel.set(0,0,0);return}const o=this.o;pos(this.R,L.s,L.d,o);const A=at(this.R,L.s,this.a||={});G.position.set(o.px,o.py,o.pz);G.rotation.set(-Math.atan(A.g),-(A.h+L.rel),-A.bank,'YXZ');G.updateMatrix();const d=G.position.distanceTo(cam.position);G.visible=d<420;this.dist=d;
  this.vel.set(Math.sin(A.h+L.rel)*L.v,-A.g*L.v,-Math.cos(A.h+L.rel)*L.v);L.ks=at(this.R,L.s+Math.max(8,L.v*.8),this.b_||={}).k;this.u.uVis.value=this.vs=this.vs===undefined||dt<=0?vis:this.vs+(vis-this.vs)*(1-Math.exp(-5*dt));if(!G.visible)return;this.pose(L,B,t,dt);G.updateMatrixWorld(true);this.su.uInv.value.copy(G.matrixWorld).invert();this.su.uPM.value=cam.projectionMatrix}}

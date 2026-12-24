import * as THREE from 'three';import{U,mat,T}from'./glsl.js';import{bin,json,planes,LITE,D}from'./assets.js';import{grid,trees,stepD,stepH}from'./unpack.js';
// shared ground colour: used by terrain patches, verge strips and as root colour for grass
export const GROUND=/*glsl*/`
uniform sampler2D uG1,uG1n,uG2,uLeaf,uLeafn,uRock,uRockn,uFarC;uniform vec4 uFarB;
vec3 meadow(vec2 p,float tone,float d){ // fresh hay-meadow green with mowing and cattle-track variation
 float a=fb(p/38.),b=fb(p/9.+4.),c=vn(p/2.3);
 vec3 g=mix(vec3(.064,.112,.015),vec3(.118,.162,.027),smoothstep(.3,.75,a*.6+tone*.5));g=mix(g,vec3(.142,.158,.045),smoothstep(.56,.8,b)*.45);
 g*=vec3(.90,.945,1.12);g*=.80+.34*c*(1.-smoothstep(60.,240.,d))+.10*smoothstep(60.,240.,d);return g;}
vec3 groundAlb(vec3 wp,vec3 n,vec4 cov,float d,out vec3 nn,out float ao){vec2 p=wp.xz;nn=n;ao=1.;
 float near=1.-smoothstep(25.,140.,d);
 vec3 t1=texture(uG1,p/2.3).rgb,t2=texture(uG2,p/3.7).rgb;float l=dot(mix(t1,t2,.5),vec3(.33))/.085;
 vec3 g=meadow(p,cov.b,d)*mix(1.,clamp(l,.25,2.),.75*near+.12);
 // terracettes on steep pasture
 float st=smoothstep(.30,.62,1.-n.y*n.y);float tr=sin(wp.y*4.6+fb(p/7.)*9.);g*=1.-.20*st*smoothstep(.1,.95,tr)*(1.-smoothstep(90.,320.,d));
 // white umbellifer / daisy speckle at distance
 vec2 fc=floor(p*6.5),fo=h22(fc+3.);float fr0=.16+.20*fo.x;float fl=step(.955,h21(fc))*(1.-smoothstep(fr0*.6,fr0+.12,length(fract(p*6.5)-.32-.36*fo)))*smoothstep(.5,.72,vn(p/17.+9.))*(1.-smoothstep(28.,85.,d));
 float md=smoothstep(12.,45.,d)*(1.-smoothstep(170.,480.,d));float mt=vn(p*1.9)*.45+vn(p*4.3+3.)*.30+vn(p*vec2(.62,.7)+8.)*.25;g*=mix(1.,.58+.84*mt,md*.85);g=mix(g,g*vec3(1.42,1.16,1.25),smoothstep(.52,.74,fb(p/13.+20.))*.55);
 g=mix(g,mix(vec3(.46,.46,.40),vec3(.45,.34,.03),step(.55,vn(p/9.+30.))),fl*.55*smoothstep(8.,30.,d));
 vec3 lf=desat(texture(uLeaf,p/2.6).rgb,.75)*.62;lf=mix(lf,vec3(.045,.085,.014),smoothstep(.45,.7,fb(p/3.1))*.75);
 // from afar woodland is canopy, not floor
 float cv=fb(p/11.)*.55+fb(p/4.6)*.45;vec3 cano=mix(vec3(.007,.016,.006),vec3(.030,.052,.012),smoothstep(.28,.72,cv));cano=mix(cano,cano*vec3(.62,.80,.95),smoothstep(.4,.6,fb(p/160.)));
 vec3 wood=mix(lf,cano,smoothstep(70.,260.,d));
 float fr=smoothstep(350.,1100.,d);g=mix(g,desat(g,.80)*vec3(.98,1.02,1.10),fr*.85);
 float w=smoothstep(.35,.62,cov.r+(fb(p/5.)-.5)*.5+(fb(p/34.+2.)-.5)*.75*fr);g=mix(g,wood,w);
 float rk=smoothstep(.35,.65,cov.g+(fb(p/6.)-.5)*.6);
 if(rk>0.){vec2 q=abs(n.x)>abs(n.z)?vec2(wp.z,wp.y):vec2(wp.x,wp.y);vec3 r=desat(texture(uRock,q/11.).rgb,.12)*vec3(1.0,1.04,1.02);vec3 r2=desat(texture(uRock,q.yx/47.).rgb,.1)*vec3(1.,1.04,1.02);vec3 r3=desat(texture(uRock,q/210.+.3).rgb,.1);r=mix(mix(r,r2*1.2,.5),mix(r2,r3,.65)*1.2,smoothstep(150.,900.,d))*mix(.55,1.35,fb(vec2(q.x/24.,q.y/9.+fb(q/90.)*6.)));g=mix(g,r,rk);}
 // relief and roughness of whatever is underfoot, fading into the mips
 _mr=.86;if(near>0.){vec3 a=texture(uG1n,p/2.3).xyz,b=texture(uLeafn,p/2.6).xyz;vec2 m=mix(a.xy,b.xy,w)*2.-1.;float r=mix(.62+(a.z-.54)*.6,b.z,w);vec3 T=normalize(vec3(n.y,-n.x,0.)),B=cross(T,n);B=dot(B,vec3(0.,0.,1.))<0.?-B:B;if(rk>0.){vec2 q=abs(n.x)>abs(n.z)?vec2(wp.z,wp.y):vec2(wp.x,wp.y);vec3 c=texture(uRockn,q/11.).xyz;m=mix(m,c.xy*2.-1.,rk);r=mix(r,c.z,rk);}nn=normalize(n+(T*m.x+B*m.y)*mix(.38,.8,max(w,rk))*near);_mr=mix(.86,r,near);ao=1.-.16*near*clamp(dot(m,m)*1.4,0.,1.);}
 return g;}
`;
export const gu=()=>({uG1:{value:gT.a},uG1n:{value:gT.an},uG2:{value:gT.b},uLeaf:{value:gT.l},uLeafn:{value:gT.ln},uRock:{value:gT.r},uRockn:{value:gT.rn}});
const gT={};
export async function loadWorld(){const W=await json('data/world.json');
 const[nr,fh,tr,nc,fc]=await Promise.all([bin('data/near.z'),bin('data/far.z'),bin('data/trees.z'),planes('data/near_cover.webp',W.CX,W.CZ),planes('data/far_cover.webp',W.F2,W.F2)]);
 W.nd=grid(nr,0,W.NX,W.NZ,stepD);W.nh=grid(nr,W.NX*W.NZ*2,W.NX,W.NZ,(p,k)=>stepH(W.nd[k]));W.fh=grid(fh,0,W.FN,W.FN,()=>.1);W.nc=nc;W.fc=fc;W.trees=trees(tr);
 const rg=new Float32Array(W.NX*W.NZ*2);for(let i=0;i<W.NX*W.NZ;i++){rg[i*2]=W.nh[i];rg[i*2+1]=Math.min(60,Math.abs(W.nd[i]))}
 W.rg=rg;const D=(a,w,h,fmt,ty,mip)=>{const t=new THREE.DataTexture(a,w,h,fmt,ty);const L=LITE&&ty===THREE.FloatType?THREE.NearestFilter:THREE.LinearFilter;t.magFilter=L;t.minFilter=mip?THREE.LinearMipmapLinearFilter:L;t.generateMipmaps=!!mip;t.needsUpdate=true;t.anisotropy=mip?8:1;return t};
 U.uNear.value=D(rg,W.NX,W.NZ,THREE.RGFormat,THREE.FloatType);U.uFar.value=D(W.fh,W.FN,W.FN,THREE.RedFormat,THREE.FloatType);
 U.uCover.value=D(W.nc,W.CX,W.CZ,THREE.RGBAFormat,THREE.UnsignedByteType,1);U.uFarC.value=D(W.fc,W.F2,W.F2,THREE.RGBAFormat,THREE.UnsignedByteType,1);
 U.uNearB.value.set(W.x0,W.z0,(W.NX-1)*W.NC,(W.NZ-1)*W.NC);U.uFarB.value.set(W.fx0,W.fz0,(W.FN-1)*W.FC,(W.FN-1)*W.FC);
 W.h=(x,z)=>{let u=Math.min(W.NX-1.001,Math.max(0,(x-W.x0)/W.NC)),v=Math.min(W.NZ-1.001,Math.max(0,(z-W.z0)/W.NC));const i=u|0,j=v|0;u-=i;v-=j;const k=j*W.NX+i,a=W.nh;return(a[k]*(1-u)+a[k+1]*u)*(1-v)+(a[k+W.NX]*(1-u)+a[k+W.NX+1]*u)*v};
 W.d=(x,z)=>W.nd[Math.min(W.NZ-1,Math.max(0,Math.round((z-W.z0)/W.NC)))*W.NX+Math.min(W.NX-1,Math.max(0,Math.round((x-W.x0)/W.NC)))];
 W.cov=(x,z,c)=>W.nc[(Math.min(W.CZ-1,Math.max(0,Math.round((z-W.z0)/W.CC)))*W.CX+Math.min(W.CX-1,Math.max(0,Math.round((x-W.x0)/W.CC))))*4+c]/255;
 gT.a=T('Grass001');gT.an=T('Grass001','nr');gT.b=T('Grass004');gT.l=T('forest_leaves_03');gT.ln=T('forest_leaves_03','nr');gT.r=T('cliff_side');gT.rn=T('cliff_side','nr');
 return W}
export class Terrain{constructor(scene,W){this.W=W;const Q=LITE?24:32,g=new THREE.InstancedBufferGeometry(),v=[],ix=[];
  for(let j=0;j<=Q;j++)for(let i=0;i<=Q;i++)v.push(i,0,j);
  const id=(i,j)=>j*(Q+1)+i;for(let j=0;j<Q;j++)for(let i=0;i<Q;i++){ix.push(id(i,j),id(i,j+1),id(i+1,j),id(i+1,j),id(i,j+1),id(i+1,j+1))}
  // skirts
  const sk=(l)=>{const b=v.length/3;l.forEach(([i,j])=>v.push(i,1,j));for(let k=0;k<Q;k++){const a=id(...l[k]),c=id(...l[k+1]);ix.push(a,b+k,c,c,b+k,b+k+1,a,c,b+k,c,b+k+1,b+k)}};const r=[...Array(Q+1).keys()];sk(r.map(i=>[i,0]));sk(r.map(i=>[i,Q]));sk(r.map(i=>[0,i]));sk(r.map(i=>[Q,i]));
  g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);this.max=1400;this.inst=new THREE.InstancedBufferAttribute(new Float32Array(this.max*4),4);this.inst.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aP',this.inst);
  this.geo=g;this.mat=mat({uniforms:gu(),vs:`in vec4 aP;uniform sampler2D uNear,uFar;uniform vec4 uFarB;out vec3 vW;out float vNb;
  float fH(vec2 p){vec2 q=(p-uFarB.xy)/uFarB.zw*(vec2(textureSize(uFar,0))-1.);vec2 i=floor(q),f=q-i;f=f*f*(3.-2.*f)*.35+f*.65;return bl(uFar,(i+f+.5)/vec2(textureSize(uFar,0))).r;}
  float nb(vec2 p){vec2 q=(p-uNearB.xy);vec2 e=min(q,uNearB.zw-q);return smoothstep(10.,120.,min(e.x,e.y));}
  vec2 nH(vec2 p){vec2 s=vec2(textureSize(uNear,0));return bl(uNear,((p-uNearB.xy)/uNearB.zw*(s-1.)+.5)/s).rg;}
  void main(){float st=aP.z/${LITE?24:32}.;vec2 g=position.xz;vec2 p=aP.xy+g*st;float d=distance(vec3(p.x,uCam.y,p.y),uCam);float mo=clamp((d/aP.z-aP.w)/.7,0.,1.);
   g-=fract(g*.5)*2.*mo;p=aP.xy+g*st;float n=nb(p);float h=n<1.?fH(p):0.;if(n>0.){vec2 q=nH(p);h=mix(h,q.x,n);}
   h-=position.y*st*1.6;vW=vec3(p.x,h,p.y);vNb=n;gl_Position=projectionMatrix*(viewMatrix*vec4(vW,1.));}`,
  fs:GROUND+`uniform sampler2D uNear,uFar;in vec3 vW;in float vNb;
  float fhh(vec2 p){return bl(uFar,((p-uFarB.xy)/uFarB.zw*(vec2(textureSize(uFar,0))-1.)+.5)/vec2(textureSize(uFar,0))).r;}
  float nhh(vec2 p){vec2 s=vec2(textureSize(uNear,0));return bl(uNear,((p-uNearB.xy)/uNearB.zw*(s-1.)+.5)/s).r;}
  void main(){vec2 p=vW.xz;float d=distance(vW,uCam);if(vNb>.5){vec2 s=vec2(textureSize(uNear,0));if(bl(uNear,((p-uNearB.xy)/uNearB.zw*(s-1.)+.5)/s).g<13.2)discard;}vec3 n=vec3(0,1,0);vec4 cf=texture(uFarC,(p-uFarB.xy)/uFarB.zw),c=cf;
   if(vNb<1.){float e=24.;n=normalize(vec3(fhh(p-vec2(e,0))-fhh(p+vec2(e,0)),2.*e,fhh(p-vec2(0,e))-fhh(p+vec2(0,e))));}
   if(vNb>0.){float e=max(2.,d*.006);vec3 m=normalize(vec3(nhh(p-vec2(e,0))-nhh(p+vec2(e,0)),2.*e,nhh(p-vec2(0,e))-nhh(p+vec2(0,e))));n=normalize(mix(n,m,vNb));vec4 cn=coverAt(p);cn.a=mix(cn.a,cf.a,smoothstep(300.,900.,d));c=mix(cf,cn,vNb);}
   vec3 nn;float ao;vec3 a=groundAlb(vW,n,c,d,nn,ao);n=nn;c.a=mix(.22,1.,c.a);
   if(d>140.){float w=smoothstep(.35,.6,c.r)*smoothstep(140.,400.,d);float e=3.5;float h0=fb(p/11.)*.55+fb(p/4.6)*.45;vec2 g=vec2(fb((p+vec2(e,0))/11.),fb((p+vec2(0,e))/11.))-fb(p/11.);n=normalize(n+vec3(-g.x,0,-g.y)*5.*w);a*=mix(1.,.45+1.1*h0,w);}
   O=fin(shade(a,n,c.a*ao,_mr,.08,vW),vW,1.);O.a=1.;}`});
  this.mesh=new THREE.Mesh(g,this.mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=.5;scene.add(this.mesh);this.fr=new THREE.Frustum();this.m=new THREE.Matrix4();this.b=new THREE.Box3()}
 update(cam){const W=this.W,a=this.inst.array;let n=0;const L=[];this.m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);this.fr.setFromProjectionMatrix(this.m);const c=cam.position,A=D.lvl?LITE?1.15:1.7:.95,K=2*A-.8;
  const rec=(x,z,s)=>{const cx=Math.max(x,Math.min(c.x,x+s)),cz=Math.max(z,Math.min(c.z,z+s)),d=Math.hypot(cx-c.x,cz-c.z);
   this.b.min.set(x,-1400,z);this.b.max.set(x+s,2600,z+s);if(!this.fr.intersectsBox(this.b))return;
   if(s>64&&d<s*A){const h=s/2;rec(x,z,h);rec(x+h,z,h);rec(x,z+h,h);rec(x+h,z+h,h);return}
   if(n<this.max){L[n++]=[d,x,z,s]}};
  const S=4096,ox=W.x0-S*2,oz=W.z0-S*2;for(let j=0;j<6;j++)for(let i=0;i<6;i++){const x=ox+i*S,z=oz+j*S;if(x+S<W.fx0||z+S<W.fz0||x>W.fx0+W.FN*W.FC||z>W.fz0+W.FN*W.FC)continue;rec(x,z,S)}
  L.sort((p,q)=>p[0]-q[0]);for(let i=0;i<n;i++){a[i*4]=L[i][1];a[i*4+1]=L[i][2];a[i*4+2]=L[i][3];a[i*4+3]=K}
  this.geo.instanceCount=n;this.inst.needsUpdate=true;this.count=n}}

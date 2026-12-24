import * as THREE from 'three';import{SH,SUN,ENV}from'./envsh.js';import{bin,bitmap,TEX,LITE}from'./assets.js';
export const U={uTime:{value:0},uCam:{value:new THREE.Vector3()},uNear:{value:null},uNearB:{value:new THREE.Vector4()},uCover:{value:null},uFar:{value:null},uFarB:{value:new THREE.Vector4()},uFarC:{value:null},uEnv:{value:null},uWind:{value:1},uFr:{value:0},uAA:{value:1},uNs:{value:null}};
// lattice of random values for vn(); smoothed between the points by the sampler
{const n=512,a=new Uint8Array(n*n);let s=2463534242;for(let i=0;i<n*n;i++){s^=s<<13;s^=s>>>17;s^=s<<5;a[i]=s>>>24}const t=new THREE.DataTexture(a,n,n,THREE.RedFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;U.uNs.value=t}
export const COMMON=/*glsl*/`
precision highp float;precision highp sampler2DArray;
uniform float uTime;uniform vec3 uCam;uniform sampler2D uCover,uEnv,uNs;uniform vec4 uNearB;uniform float uWind,uFr,uAA;
float dith(vec2 c){vec2 p=c+5.588238*mod(uFr,16.);return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(uNs,(i+f+.5)/512.,0.).r;}
float fb(vec2 p){return ${LITE?'vn(p)*.62+vn(p*2.6+7.1)*.38':'vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3+1.3)*.08'};}
// float textures: many phones cannot filter them, so the light version blends the four texels itself
vec4 bl(sampler2D t,vec2 u){${LITE?'vec2 s=vec2(textureSize(t,0)),q=u*s-.5,f=fract(q);ivec2 a=ivec2(floor(q)),m=ivec2(s)-1;ivec2 b=min(a+1,m);a=max(a,ivec2(0));return mix(mix(texelFetch(t,a,0),texelFetch(t,ivec2(b.x,a.y),0),f.x),mix(texelFetch(t,ivec2(a.x,b.y),0),texelFetch(t,b,0),f.x),f.y);':'return textureLod(t,u,0.);'}}
// ---- image-based light: irradiance from the HDRI as spherical harmonics, reflections from its GGX-filtered mips
const vec3 SUN=vec3(${SUN.join(',')});
const vec3 SH[9]=vec3[9](${SH.map(v=>`vec3(${v.map(q=>q.toFixed(5)).join(',')})`).join(',')});
vec3 skyE(vec3 n){return max(SH[0]*.282095+.488603*(SH[1]*n.y+SH[2]*n.z+SH[3]*n.x)+1.092548*(SH[4]*n.x*n.y+SH[5]*n.y*n.z+SH[7]*n.x*n.z)+SH[6]*.315392*(3.*n.z*n.z-1.)+SH[8]*.546274*(n.x*n.x-n.y*n.y),vec3(0.));}
vec3 envR(vec3 r,float rough){return textureLod(uEnv,vec2(atan(r.z,r.x)*.15915+.5,acos(clamp(r.y,-1.,1.))*.31831),rough*${(ENV.n-1).toFixed(1)}).rgb;}
// ---- one microfacet model for every surface
float _g=0.,_gx=-1.,_mr=0.; // gloss handed to the reflection pass, override, last roughness read from a map
vec2 dfg(float nv,float ro){vec4 r=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float k=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;return vec2(-1.04,1.04)*k+r.zw;}
vec3 pbr(vec3 alb,vec3 F0,vec3 n,vec3 v,float ao,float ro){float nv=clamp(abs(dot(n,v)),.002,1.),a=ro*ro;vec2 k=dfg(nv,ro);vec3 F=F0*k.x+k.y*clamp(dot(F0,vec3(8.5)),0.,1.);F*=1.+F0*(1./max(k.x+k.y,.05)-1.);
 vec3 r=reflect(-v,n);r=normalize(mix(n,r,(1.-a)*(sqrt(1.-a)+a)));float so=clamp(pow(nv+ao,exp2(-16.*ro-1.))-1.+ao,0.,1.);
 vec3 mb=max(vec3(ao),((ao*(2.0404*alb-.3324)-4.7951*alb+.6417)*ao+2.7552*alb+.6903)*ao);return alb*(1.-F)*skyE(n)*mb+envR(r,ro)*F*so;}
// ---- air: Rayleigh and haze extinction per colour, haze thinning with height, lit by the same sky
vec3 fog(vec3 c,vec3 wp){vec3 q=wp-uCam;float d=length(q),h=clamp(q.y/950.,-1.1,6.),k=abs(h)<.01?1.:(1.-exp(-h))/h;const vec3 bR=vec3(5.2,9.8,17.5)*1e-6;float bM=6.8e-5*k*smoothstep(0.,900.,d);vec3 b=bR+bM;float mu=dot(q/max(d,.01),SUN);
 vec3 L=(bR*vec3(.55,.76,.92)*(.80+.25*mu*mu)+bM*vec3(.50,.585,.625)*(.94+.16*pow(max(mu,0.),3.)))/b;return mix(L,c,exp(-b*d));}
vec4 coverAt(vec2 xz){return texture(uCover,(xz-uNearB.xy)/uNearB.zw);}
vec3 desat(vec3 c,float k){return mix(vec3(dot(c,vec3(.3,.59,.11))),c,k);}
`;
// fragment only
export const FRAG=/*glsl*/`
float saa(vec3 n,float ro){vec3 x=dFdx(n),y=dFdy(n);float a=ro*ro;return sqrt(sqrt(min(1.,a*a+min(.18,.5*(dot(x,x)+dot(y,y))))));}
vec3 shade(vec3 alb,vec3 n,float ao,float rough,float spec,vec3 wp){float ro=saa(n,clamp(rough,.045,1.));_g=.2*(1.-ro);return pbr(alb,vec3(.04*clamp(spec*1.55,.04,1.25)),n,normalize(uCam-wp),ao,ro);}
vec3 shadeM(vec3 alb,vec3 F0,vec3 n,float ao,float rough,vec3 wp){float ro=saa(n,rough);_g=.2+.2*(1.-ro);return pbr(alb,F0,n,normalize(uCam-wp),ao,ro);}
vec4 fin(vec3 c,vec3 wp,float id){return vec4(fog(c,wp),id+(_gx>=0.?_gx:_g));}
// ---- normal maps carry roughness in blue
vec3 nr(vec3 t){vec2 m=t.xy*2.-1.;_mr=t.z;return vec3(m,sqrt(max(.04,1.-dot(m,m))));}
vec3 nmap(sampler2D t,vec2 uv,vec3 N,vec3 T,vec3 B,float k){vec3 m=nr(texture(t,uv).xyz);return normalize(N*m.z+(T*m.x+B*m.y)*k);}
vec3 pmap(sampler2D t,vec2 uv,vec3 N,vec3 P,float k){vec3 m=nr(texture(t,uv).xyz);vec3 px=dFdx(P),py=dFdy(P);vec2 ux=dFdx(uv),uy=dFdy(uv);vec3 a=cross(py,N),b=cross(N,px);vec3 T=a*ux.x+b*uy.x,B=a*ux.y+b*uy.y;float s=max(dot(T,T),dot(B,B));if(s<1e-20)return N;s=inversesqrt(s);return normalize(N*m.z+(T*m.x+B*m.y)*s*k);}
vec3 bump(vec3 N,vec3 P,float h,float k){vec3 px=dFdx(P),py=dFdy(P),a=cross(py,N),b=cross(N,px);float dt=dot(px,a);vec3 g=sign(dt)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(dt)*N-g*k);}
`;
export function mat(o){const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{...U,...(o.uniforms||{})},vertexShader:COMMON+(o.vs),fragmentShader:COMMON+FRAG+'layout(location=0) out vec4 O;\n'+o.fs,side:o.side??THREE.FrontSide,...(o.extra||{})});return m}
export function tex(url,srgb=true,o={}){const t=new THREE.Texture();t.flipY=false;const p=bitmap(url,{imageOrientation:'flipY'}).then(b=>{t.image=b;t.needsUpdate=true;t.onUpdate=()=>{b.close?.();t.onUpdate=null}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=LITE?4:16;if(srgb)t.colorSpace=THREE.SRGBColorSpace;Object.assign(t,o);(tex.all||=[]).push(p.then(()=>t));return t}
const TC={};export const T=(n,m='diff')=>TC[n+m]??=tex(`${TEX}${n}_${m}.avif`,m==='diff');
export async function loadEnv(){const b=await bin('env.z'),m=[];let o=0;for(let l=0;l<ENV.n;l++){const w=ENV.w>>l,h=ENV.h>>l;m.push({data:new Uint32Array(b,o,w*h),width:w,height:h});o+=w*h*4}const t=new THREE.DataTexture(m[0].data,ENV.w,ENV.h,THREE.RGBFormat,THREE.UnsignedInt5999Type);t.mipmaps=m;t.generateMipmaps=false;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.wrapS=THREE.RepeatWrapping;t.needsUpdate=true;U.uEnv.value=t}

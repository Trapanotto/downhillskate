import * as THREE from 'three';
export const U={uTime:{value:0},uCam:{value:new THREE.Vector3()},uNear:{value:null},uNearB:{value:new THREE.Vector4()},uCover:{value:null},uFar:{value:null},uFarB:{value:new THREE.Vector4()},uFarC:{value:null},uEnv:{value:null},uWind:{value:1},uSkyK:{value:1},uFr:{value:0}};
export const COMMON=/*glsl*/`
precision highp float;precision highp sampler2DArray;
uniform float uTime;uniform vec3 uCam;uniform sampler2D uCover,uEnv;uniform vec4 uNearB;uniform float uWind,uSkyK,uFr;
float dith(vec2 c){vec2 p=c+5.588238*mod(uFr,16.);return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3+1.3)*.08;}
// ---- overcast daylight. zenith ~3x horizon, soft bias toward a hidden sun
const vec3 SUN=vec3(-.42,.80,-.43);
vec3 skyE(vec3 n){float u=n.y*.5+.5;vec3 g=vec3(.135,.150,.100),h=vec3(.60,.64,.68),z=vec3(1.02,1.05,1.07);
 vec3 e=u<.5?mix(g,h,smoothstep(0.,1.,u*2.)):mix(h,z,smoothstep(0.,1.,u*2.-1.));return e+vec3(.20,.185,.155)*max(0.,dot(n,SUN)*.75+.25);}
vec3 envR(vec3 r,float rough){vec2 uv=vec2(atan(r.z,r.x)*.15915+.5,acos(clamp(r.y,-1.,1.))*.31831);vec3 s=textureLod(uEnv,uv,rough*7.).rgb*uSkyK;float sl=dot(s,vec3(.3,.59,.11));s=mix(vec3(sl),s,.45)*vec3(1.,1.005,1.01);return mix(vec3(.16,.18,.13),s,smoothstep(-.12,.10+rough*.2,r.y));}
const vec3 FOGC=vec3(.30,.425,.53);
vec3 fog(vec3 c,vec3 wp){vec3 v=wp-uCam;float d=length(v);float low=clamp(.5-(wp.y-uCam.y)/900.,.15,1.);float f=1.-exp(-pow(d/7000.,1.38)*(.65+.7*low));
 vec3 fc=mix(FOGC,vec3(.50,.625,.735),smoothstep(3000.,12000.,d));return mix(c,fc,f*.90);}
vec4 coverAt(vec2 xz){return texture(uCover,(xz-uNearB.xy)/uNearB.zw);}
vec3 shade(vec3 alb,vec3 n,float ao,float rough,float spec,vec3 wp){vec3 v=normalize(uCam-wp);float nv=clamp(dot(n,v),0.,1.);
 float F=.04+max(0.,1.-rough*1.02-.0)*.96*pow(clamp(1.-nv,0.,1.),5.);vec3 c=alb*skyE(n)*ao;c+=envR(reflect(-v,n),rough)*F*spec*ao;return c;}
vec3 nmap(sampler2D t,vec2 uv,vec3 N,vec3 T,vec3 B,float k){vec3 m=texture(t,uv).xyz*2.-1.;return normalize(N*max(.2,m.z)+(T*m.x+B*m.y)*k);}
vec3 desat(vec3 c,float k){return mix(vec3(dot(c,vec3(.3,.59,.11))),c,k);}
`;
export function mat(o){const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{...U,...(o.uniforms||{})},vertexShader:COMMON+(o.vs),fragmentShader:COMMON+'layout(location=0) out vec4 O;\n'+o.fs,side:o.side??THREE.FrontSide,...(o.extra||{})});return m}
export function tex(url,srgb=true,o={}){const t=new THREE.TextureLoader(tex.mgr).load(url);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=16;if(srgb)t.colorSpace=THREE.SRGBColorSpace;Object.assign(t,o);(tex.all||=[]).push(t);return t}
tex.mgr=new THREE.LoadingManager();
export const T=(n,m='diff')=>tex(`public/tex/${n}_${m}.jpg`,m==='diff');

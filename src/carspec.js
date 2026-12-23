// where glass, lamps, trims and gaps sit on each body; evaluated per pixel so every edge stays sharp (same outlines as tools/build-models.mjs)
const n=v=>(+v).toFixed(4),ss='smoothstep';
const lin=k=>k.slice(1).reduceRight((a,q,i)=>`(z<${n(q[0])}?mix(${n(k[i][1])},${n(q[1])},clamp((z-(${n(k[i][0])}))/${n(q[0]-k[i][0])},0.,1.)):${a})`,n(k[k.length-1][1]));
const pl=k=>k.slice(1).reduceRight((a,q,i)=>`(z<${n(q[0])}?mix(${n(k[i][1])},${n(q[1])},smoothstep(${n(k[i][0])},${n(q[0])},z)):${a})`,n(k[k.length-1][1]));
const P=[[-2.3,.80],[-2.0,.90],[-1.5,.985],[0,1],[1.5,.985],[2.1,.92],[2.35,.84]];
export const SPEC=[
{L:4.55,W:.915,H:1.68,clear:.24,tum:.17,wz:[-1.36,1.33],wr:.36,plan:P,belt:'.99+.035*smoothstep(-1.,2.,z)',top:[[-2.4,.80],[-2.25,.90],[-2.0,1.0],[-1.05,1.10],[-.98,1.12],[-.28,1.60],[.1,1.67],[.9,1.68],[1.7,1.60],[2.0,1.45],[2.18,1.08],[2.3,.95],[2.4,.7]],ws:[-.25,-1.02],rs:[1.72,2.2],sg:[-.72,1.86],pil:[-.07,.98],shut:[-.93,.02,1.04],head:'y>.70&&y<.86&&x>.45&&x<.86',tail:'y>.82&&y<1.10&&x>.58',gr:'(x<.42&&y>.62&&y<.86)||(x<.62&&y>.30&&y<.50)'},
{L:4.7,W:.90,H:1.46,clear:.2,tum:.19,wz:[-1.38,1.36],wr:.325,plan:P,belt:'.90+.04*smoothstep(-1.,2.,z)',top:[[-2.4,.66],[-2.28,.76],[-2.0,.86],[-1.0,.97],[-.92,.99],[-.05,1.40],[.35,1.455],[1.0,1.45],[1.75,1.37],[2.02,1.22],[2.22,.98],[2.34,.88],[2.42,.6]],ws:[0,-.98],rs:[1.74,2.25],sg:[-.62,1.9],pil:[.12,1.05],shut:[-.86,.18,1.08],head:'y>.58&&y<.73&&x>.42&&x<.86',tail:'y>.74&&y<.98&&x>.55',gr:'(x<.40&&y>.54&&y<.74)||(x<.62&&y>.26&&y<.42)'},
{L:3.95,W:.86,H:1.45,clear:.2,tum:.18,wz:[-1.22,1.22],wr:.31,plan:P.map(([a,b])=>[a*.87,b]),belt:'.91+.05*smoothstep(-1.,1.6,z)',top:[[-2.05,.64],[-1.92,.76],[-1.7,.88],[-1.0,.99],[-.92,1.01],[-.15,1.40],[.2,1.45],[.7,1.44],[1.35,1.34],[1.62,1.2],[1.84,.98],[1.95,.86],[2.0,.6]],ws:[-.1,-.98],rs:[1.36,1.86],sg:[-.66,1.42],pil:[.22],shut:[-.86,.36],head:'y>.60&&y<.80&&x>.45&&x<.80',tail:'y>.80&&y<1.12&&x>.56',gr:'(x<.38&&y>.56&&y<.66)||(x<.55&&y>.26&&y<.44)'}];
export const carGL=o=>`
float beltZ(float z){return ${o.belt};}float topZ(float z){return ${lin(o.top)};}float planZ(float z){return ${pl(o.plan)};}
// 1 glass, 2 pillar, m widens the outline (rubber seal)
int glassAt(vec3 p,float m){float x=abs(p.x),y=p.y,z=p.z,bt=beltZ(z);if(y<bt-m)return 0;float t=topZ(z);bool w=(z<${n(o.ws[0])}+m&&z>${n(o.ws[1])}-m)||(z>${n(o.rs[0])}-m&&z<${n(o.rs[1])}+m);
 float ex=planZ(z)*${n(o.W)}-${n(o.tum)}*smoothstep(bt,${n(o.H)},y)-.10+m;if(w&&x<ex&&y<${n(o.H-.055)}+m)return 1;
 if(z>${n(o.sg[0])}-m&&z<${n(o.sg[1])}+m&&y<min(${n(o.H-.115)},t-.085)+m&&x>.5){${o.pil.map(k=>`if(abs(z-(${n(k)})-(y-bt)*.10)<.035-m)return 2;`).join('')}return 1;}return 0;}
int partAt(vec3 p){float x=abs(p.x),y=p.y,z=p.z;int g=glassAt(p,0.);if(g>0)return g;if(glassAt(p,.016)>0)return 2;if(z<${n(-o.L/2+.42)}&&(${o.head}))return 3;if(z>${n(o.L/2-.36)}&&(${o.tail}))return 4;if(z<${n(-o.L/2+.25)}&&(${o.gr}))return 5;
 float a=min(length(vec2(y-${n(o.wr)},z-(${n(o.wz[0])}))),length(vec2(y-${n(o.wr)},z-(${n(o.wz[1])}))))-${n(o.wr+.045)};if(y<${n(o.clear+.13)}||(a<.035&&x>.5&&y<.8))return 2;return 0;}
// panel gaps and door handles, 0..1 darkness
float gapAt(vec3 p,float fw){float x=abs(p.x),y=p.y,z=p.z,d=9.;if(x>.5&&y<beltZ(z)&&y>.42){${o.shut.map(k=>`d=min(d,abs(z-(${n(k)})));`).join('')}}
 if(abs(z)>${n(o.L/2-.62)})d=min(d,abs(y-.52));if(z<${n(o.ws[1]-.08)}&&z>${n(-o.L/2+.3)}&&y>.7)d=min(d,abs(x-planZ(z)*${n(o.W-.13)}));if(z>${n(o.L/2-.5)}&&y>.52&&y<beltZ(z)+.3)d=min(d,abs(x-${n(o.W-.19)}));
 return (1.-smoothstep(.003,.003+max(fw,.003),d))*min(1.,.006/max(fw,.006)+.15);}
float knobAt(vec3 p){float d=9.;${o.shut.slice(1).map(k=>`d=min(d,length(max(abs(vec2(p.z-(${n(k-.13)}),p.y-beltZ(p.z)+.085))-vec2(.075,.004),0.))-.012);`).join('')}return abs(p.x)>.5?d:9.;}
// what is seen through a pane: seats, then the far windows with daylight behind them
float inside(vec3 p,vec3 d){vec3 q=d+vec3(1e-4);vec3 lo=vec3(${n(-o.W+.16)},.4,${n(o.ws[1]+.1)}),hi=vec3(${n(o.W-.16)},${n(o.H-.09)},${n(o.rs[1]-.06)});vec3 t=max((lo-p)/q,(hi-p)/q);float e=min(t.x,min(t.y,t.z));
 for(int i=0;i<2;i++){float zs=i==0?.22:${n(o.L>4?1.08:.92)};float s=(zs-p.z)/q.z;if(s>0.&&s<e){vec3 h=p+q*s;float x=abs(abs(h.x)-.37),y=h.y-beltZ(zs);if((x<.21&&y<.02)||(length(max(vec2(x,abs(y-.12))-vec2(.07,.045),0.))<.04))return 0.;}}
 vec3 h=p+q*e;h.y=h.y;if(e==t.y||h.y<beltZ(h.z)+.02)return 0.;if(e==t.x)h.x=sign(h.x)*.7;return glassAt(h,0.)==1?1.:0.;}
`;

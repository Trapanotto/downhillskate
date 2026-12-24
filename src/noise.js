// deterministic value/gradient noise shared by the world builder and the game
export function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const P=new Uint8Array(512);{const r=mulberry(1234);const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=r()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)P[i]=p[i&255]}
const GX=new Float64Array(16),GY=new Float64Array(16);for(let i=0;i<16;i++){GX[i]=Math.cos(i*Math.PI/8);GY[i]=Math.sin(i*Math.PI/8)}
export function gn(x,y){const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,a=X&255,b=Y&255;
 const u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10);
 const A=P[a],B=P[a+1&255],b1=b+1&255,p=P[A+b]&15,q=P[B+b]&15,r=P[A+b1]&15,s=P[B+b1]&15,gx=fx-1,gy=fy-1;
 const n0=(GX[p]*fx+GY[p]*fy)*(1-u)+(GX[q]*gx+GY[q]*fy)*u,n1=(GX[r]*fx+GY[r]*gy)*(1-u)+(GX[s]*gx+GY[s]*gy)*u;return (n0*(1-v)+n1*v)*1.5}
export function fbm(x,y,o=4,l=2.03,g=.5){let s=0,a=1,n=0;for(let i=0;i<o;i++){s+=a*gn(x+i*17.3,y-i*9.1);n+=a;a*=g;x*=l;y*=l}return s/n}
export function ridged(x,y,o=4){let s=0,a=1,n=0,w=1;for(let i=0;i<o;i++){let v=1-Math.abs(gn(x+i*31.7,y+i*11.3));v*=v;s+=a*v*w;w=Math.min(1,v*1.6);n+=a;a*=.5;x*=2.07;y*=2.07}return s/n}
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export function keys(k,s){if(s<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(s<k[i][0]){const t=(s-k[i-1][0])/(k[i][0]-k[i-1][0]);return lerp(k[i-1][1],k[i][1],t*t*(3-2*t))}return k[k.length-1][1]}

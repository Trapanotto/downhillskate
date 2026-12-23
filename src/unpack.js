// compact asset formats, written by tools/pack.mjs: predicted, quantised, split into byte planes, gzipped
export const gunzip=async b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
const zz=v=>(v>>>1)^-(v&1);
// two byte planes of zigzag residuals
const rd=(b,o,n)=>{const lo=new Uint8Array(b,o,n),hi=new Uint8Array(b,o+n,n);return i=>zz(lo[i]|hi[i]<<8)};
const rd3=(b,o,n)=>{const p=new Uint8Array(b,o,n),q=new Uint8Array(b,o+n,n),r=new Uint8Array(b,o+2*n,n);return i=>zz(p[i]|q[i]<<8|r[i]<<16)};
export const stepD=p=>Math.abs(p)<44?.02:.25,stepH=d=>Math.abs(d)<72?.01:.06;
// grids are predicted from their left, upper and upper-left neighbours; heights are finest near the road
export function grid(b,o,w,h,step){const r=rd(b,o,w*h),a=new Float32Array(w*h);for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){const p=j?i?a[k-1]+a[k-w]-a[k-w-1]:a[k-w]:i?a[k-1]:0;a[k]=p+r(k)*step(p,k)}return a}
export function trees(b){const[n,m]=new Uint32Array(b,0,2),a=new Float32Array(n*6);let o=8;const c=[];for(let k=0;k<3;k++){c.push(rd3(b,o,n));o+=3*n}const hh=new Uint8Array(b,o,n),ro=new Uint8Array(b,o+n,n),ty=new Uint8Array(b,o+2*n,n);let x=0,y=0,z=0;for(let i=0;i<n;i++){x+=c[0](i);y+=c[1](i);z+=c[2](i);const j=i*6;a[j]=x*.05;a[j+1]=y*.05;a[j+2]=z*.05;a[j+3]=hh[i]*.16;a[j+4]=ro[i]*(Math.PI/128);a[j+5]=ty[i]}return a}
export function mesh(b){const[v,n]=new Uint32Array(b,0,2),q=new Float32Array(b,8,10);let o=48;const get=(m)=>{const r=rd(b,o,m);o+=2*m;const a=new Int32Array(m);let p=0;for(let i=0;i<m;i++)a[i]=p+=r(i);return a};
 const P=new Float32Array(v*3),N=new Float32Array(v*3),A=new Float32Array(v*2);for(let c=0;c<3;c++){const a=get(v);for(let i=0;i<v;i++)P[i*3+c]=q[c]+a[i]*q[3+c]}
 const ox=get(v),oy=get(v);for(let i=0;i<v;i++){let x=ox[i]/2047,y=oy[i]/2047,z=1-Math.abs(x)-Math.abs(y);if(z<0){const t=x;x=(1-Math.abs(y))*(x<0?-1:1);y=(1-Math.abs(t))*(y<0?-1:1)}const l=1/Math.hypot(x,y,z);N[i*3]=x*l;N[i*3+1]=y*l;N[i*3+2]=z*l}
 for(let c=0;c<2;c++){const a=get(v);for(let i=0;i<v;i++)A[i*2+c]=q[6+c]+a[i]*q[8+c]}
 const I=new Uint32Array(n),r=rd3(b,o,n);let p=0;for(let i=0;i<n;i++)I[i]=p+=r(i);return{P,N,A,I}}

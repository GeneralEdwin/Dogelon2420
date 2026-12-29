// All PBR surface sets are synthesised at load: albedo, normal and packed AO/roughness/metalness.
import * as THREE from 'three';
import {RNG,noise,fbm,ridged,clamp,smooth,hash,TAU} from '../core/util.js';
let aniso=8;export const setAniso=a=>aniso=a;
export function tex(data,size,srgb=false,h=size){const t=data instanceof HTMLCanvasElement?new THREE.CanvasTexture(data):new THREE.DataTexture(data,size,h);
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.anisotropy=aniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;}
export function normalFrom(H,n,str,wrap=true){const o=new Uint8Array(n*n*4);const g=(x,y)=>wrap?H[((y+n)%n)*n+(x+n)%n]:H[clamp(y,0,n-1)*n+clamp(x,0,n-1)];
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4){const dx=(g(x-1,y)-g(x+1,y))*str,dy=(g(x,y-1)-g(x,y+1))*str,l=1/Math.hypot(dx,dy,1);o[i]=(dx*l*.5+.5)*255;o[i+1]=(dy*l*.5+.5)*255;o[i+2]=(l*.5+.5)*255;o[i+3]=255;}return tex(o,n);}
function set(n,fn,str,ht){const H=new Float32Array(n*n),A=new Uint8Array(n*n*4),R=new Uint8Array(n*n*4);const o={h:0,r:1,g:1,b:1,ao:1,ro:.5,me:0};
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){fn(x/n,y/n,o,x,y);H[i]=o.h;const j=i*4;A[j]=clamp(o.r)*255;A[j+1]=clamp(o.g)*255;A[j+2]=clamp(o.b)*255;A[j+3]=255;R[j]=clamp(o.ao)*255;R[j+1]=clamp(o.ro)*255;R[j+2]=clamp(o.me)*255;R[j+3]=255;}
 if(ht)heightAlpha(A,H);return{map:tex(A,n,true),normal:normalFrom(H,n,str),orm:ht?null:tex(R,n)};}
function heightAlpha(A,H){let lo=1e9,hi=-1e9;for(const h of H){if(h<lo)lo=h;if(h>hi)hi=h;}for(let i=0;i<H.length;i++)A[i*4+3]=(H[i]-lo)/(hi-lo)*255;}
// desert pavement: thousands of individual wind-sorted stones pressed into fine dust (one tile = 5.6 m)
export function gravelSet(n=1024){const r=RNG(77),H=new Float32Array(n*n),C=new Float32Array(n*n*3),A=new Uint8Array(n*n*4);
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const u=x/n,v=y/n,w=fbm(u*5,v*5,5,5),g=hash(x,y);H[i]=w*5+g*.55;const k=.60+w*.16+(g-.5)*.13;C[i*3]=k*1.08;C[i*3+1]=k*.80;C[i*3+2]=k*.60;}
 const pal=[[.52,.42,.35],[.46,.38,.34],[.62,.46,.35],[.70,.57,.45],[.40,.34,.31],[.58,.42,.32]];
 for(let q=0;q<7800;q++){const R=1.6+Math.pow(r(),5.5)*34,cx=r()*n,cy=r()*n;if(R<9&&noise(cx/n*6,cy/n*6,6)<r.r(-.7,.35))continue;const a=r()*TAU,ca=Math.cos(a),sa=Math.sin(a),el=r.r(.6,1),p1=r()*TAU,p2=r()*TAU,c=pal[r.i(0,5)],t=r.r(.8,1.15),fx=r.r(-.35,.35),fy=r.r(-.35,.35),fl=r.r(.45,.9),B=Math.ceil(R*1.25);
  const base=H[(Math.floor(cy)%n)*n+Math.floor(cx)%n];for(let j=-B;j<=B;j++)for(let i=-B;i<=B;i++){const X=(i*ca+j*sa)/R,Y=(-i*sa+j*ca)/(R*el);let d=X*X+Y*Y;if(d>1.5)continue;if(R>4){const an=Math.atan2(Y,X);d*=1+.22*Math.sin(an*3+p1)+.14*Math.sin(an*5+p2);}
    const I=((Math.floor(cy)+j+n)%n)*n+(Math.floor(cx)+i+n)%n;if(d>=1){if(d<1.35){const s=1-(1.35-d)*.4;C[I*3]*=s;C[I*3+1]*=s;C[I*3+2]*=s;}continue;}
    const h=base+R*.62*Math.min(Math.sqrt(1-d),fl+X*fx+Y*fy)+noise((cx+i)*.35,(cy+j)*.35)*Math.min(1.2,R*.12);if(h<H[I])continue;H[I]=h;const du=smooth(.5,.95,Math.sqrt(1-d))*.42*(.5+noise((cx+i)*.12,(cy+j)*.12)),k=t*(.9+.2*hash(I,3));C[I*3]=(c[0]*(1-du)+.66*du)*k;C[I*3+1]=(c[1]*(1-du)+.48*du)*k;C[I*3+2]=(c[2]*(1-du)+.36*du)*k;}}
 for(let i=0;i<n*n;i++){A[i*4]=clamp(C[i*3])*255;A[i*4+1]=clamp(C[i*3+1])*255;A[i*4+2]=clamp(C[i*3+2])*255;}heightAlpha(A,H);return{map:tex(A,n,true),normal:normalFrom(H,n,.42)};}
// exposed bedrock: pale layered slabs split by polygonal cracks, dust lying in the joints (one tile = 15 m)
export function bedrockSet(n=1024){const vor=(x,y,p,sd)=>{const X=Math.floor(x),Y=Math.floor(y);let a=9,b=9,id=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const cx=((X+i)%p+p)%p,cy=((Y+j)%p+p)%p,dx=X+i+.15+hash(cx+sd,cy)*.7-x,dy=Y+j+.15+hash(cx,cy+sd+50)*.7-y,d=Math.sqrt(dx*dx+dy*dy);if(d<a){b=a;a=d;id=cx*31+cy;}else if(d<b)b=d;}return[b-a,id];};
 return set(n,(u,v,o,x,y)=>{const w=fbm(u*4,v*4,4,4),w2=fbm(u*16+3,v*16,4,16),[e,id]=vor(u*6+w*.55,v*6+w2*.25+w*.3,6,3),[e2]=vor(u*19+w2*.5,v*19+w*.6,19,9),q=hash(id,8),lay=noise(u*2+w,v*38+w*5+q*4,0);
  const c=smooth(.0,.13,e+w2*.05),c2=.55+.45*smooth(.01,.07,e2);let h=(.45+q*.45+w2*.22+lay*.07)*c*c2;const sand=.47+w*.6,cov=smooth(-.05,.1,sand-h);const k=.60+q*.12+lay*.07+w2*.14+(hash(x,y)-.5)*.06-(1-c2)*.16;o.h=Math.max(h,sand)*5.5+(hash(x,y)-.5)*.2;
  o.r=(k*1.06)*(1-cov)+.64*cov;o.g=(k*.86)*(1-cov)+.47*cov;o.b=(k*.70)*(1-cov)+.35*cov;},2.4,1);}
// recursive panel layout -> per pixel edge distance + panel id
function panels(n,seed,min,depth){const r=RNG(seed),D=new Float32Array(n*n).fill(9),I=new Float32Array(n*n);
 const split=(x,y,w,h,d)=>{if(d>0&&(w>min*2||h>min*2)&&!(d<depth-2&&r()<.18)){if(w>h?true:false){const k=Math.round(w*r.r(.3,.7)/8)*8;split(x,y,k,h,d-1);split(x+k,y,w-k,h,d-1);}else{const k=Math.round(h*r.r(.3,.7)/8)*8;split(x,y,w,k,d-1);split(x,y+k,w,h-k,d-1);}return;}
  const id=r();for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){D[j*n+i]=Math.min(i-x,x+w-1-i,j-y,y+h-1-j);I[j*n+i]=id;}};split(0,0,n,n,depth);return{D,I};}
export function metalSet(n=512,seed=1){const{D,I}=panels(n,seed,46,7);
 return set(n,(u,v,o,x,y)=>{const i=y*n+x,d=D[i],id=I[i];const w=fbm(u*8,v*8,5,8),st=fbm(u*64,v*4,3,0),sc=noise(u*160,v*14,0);
  const seam=smooth(0,2.4,d);const rv=(d>4&&d<9&&((x%22)<4)&&((y%22)<22)&&(d<7.5))||(d>4&&d<7.5&&(y%22)<4);
  o.h=seam*.5+(id>.72?.5*smooth(3,6,d):0)+(rv?.5:0)+w*.12;
  const dirt=clamp(.5+w*1.15);const k=.80+(id-.5)*.13+w*.07-(1-seam)*.2+st*.045;o.r=k;o.g=k*.985;o.b=k*.965;
  if(dirt>.62){const t=(dirt-.62);o.r-=t*.10;o.g-=t*.2;o.b-=t*.3;}
  o.ao=.72+.28*smooth(0,7,d);o.ro=clamp(.36+id*.14+dirt*.2+sc*.05+(1-seam)*.3);o.me=clamp(.95-smooth(.6,.85,dirt)*.3);},2.2);}
export function concreteSet(n=512){return set(n,(u,v,o)=>{const w=fbm(u*6,v*6,6,6),p=Math.pow(clamp(noise(u*90,v*90,90)),3);const gx=Math.abs((u*4)%1-.5),gy=Math.abs((v*4)%1-.5);const seam=smooth(.5,.488,gx)*smooth(.5,.488,gy);
 o.h=w*.5-p*2+seam*1.2;const k=.6+w*.13-p*.12-(1-seam)*.16;o.r=k*1.06;o.g=k*.93;o.b=k*.84;o.ao=.6+.4*seam;o.ro=.86+w*.1;o.me=0;},1.6);}
// fractured basalt: overlapping tilted break planes at three scales, weathered by noise and faint bedding
export function rockSet(n=1024){const chip=(x,y,p,sd)=>{const X=Math.floor(x),Y=Math.floor(y);let m=-9;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const cx=((X+i)%p+p)%p,cy=((Y+j)%p+p)%p,a=hash(cx+sd,cy),b=hash(cx,cy+sd+31),c=hash(cx+sd*3,cy+7),d=hash(cx+11,cy+sd*5);const dx=x-X-i-.15-a*.7,dy=y-Y-j-.15-b*.7;const h=(c-.5)*.7+dx*(a-.5)*1.7+dy*(d-.5)*1.7-Math.max(Math.abs(dx),Math.abs(dy))*.55;if(h>m)m=h;}return m;};
 return set(n,(u,v,o,x,y)=>{const w=fbm(u*4,v*4,5,4),w2=fbm(u*22+5,v*22,4,22);const a=chip(u*5+w*.4,v*5+w*.3,5,1),b=chip(u*13+w*.6,v*13+w2*.2,13,2),c=chip(u*34+w2*.4,v*34,34,3),bed=noise(u*2+w*.6,v*26+w*3,0);
  o.h=a*3.4+b*1.3+c*.42+w2*.5+bed*.18;const g=hash(x,y)-.5,k=.47+w*.17+a*.16+b*.12+w2*.10+bed*.035+g*.05;o.r=k*1.12;o.g=k*.86;o.b=k*.72;o.ao=clamp(.62+a*.35+b*.45);o.ro=.88-b*.12;o.me=0;},2.6);}
export function sandSet(n=1024){return set(n,(u,v,o)=>{const w=fbm(u*4,v*4,4,4),w2=fbm(u*9+4,v*9,3,9);const ph=(v*26+w*2.6+w2*.7)*TAU;const rip=Math.pow(.5+.5*Math.sin(ph),1.6)*smooth(-.35,.25,w2+w*.6);
 const g=hash(Math.floor(u*n),Math.floor(v*n));const peb=Math.pow(clamp(noise(u*70,v*70,70)*1.2),5);
 o.h=rip*2.8+w*2+g*.2+peb*3;const k=.62+w*.14+rip*.09+(g-.5)*.09-peb*.3;o.r=k*1.06;o.g=k*.79;o.b=k*.60;o.ao=.75+rip*.25;o.ro=.93-peb*.2;o.me=0;},1.3,1);}
export function noiseTex(n=256){const D=new Uint8Array(n*n*4);for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4){const u=x/n,v=y/n;D[i]=clamp(.5+fbm(u*4,v*4,6,4)*.95)*255;D[i+1]=clamp(ridged(u*5,v*5,5,5)*1.1)*255;D[i+2]=clamp(.5+fbm(u*14+5,v*14,4,14)*.95)*255;D[i+3]=hash(x,y)*255;}return tex(D,n);}
// Skyscraper cladding with individually lit windows; b picks warm/cool mix.
export function facadeSet(seed,cols,rows,lit,pal){const n=1024,r=RNG(seed),c=document.createElement('canvas'),e=document.createElement('canvas'),m=document.createElement('canvas');for(const q of[c,e,m])q.width=q.height=n;
 const a=c.getContext('2d'),b=e.getContext('2d'),o=m.getContext('2d');a.fillStyle='#6d7077';a.fillRect(0,0,n,n);b.fillStyle='#000';b.fillRect(0,0,n,n);o.fillStyle='rgb(255,110,190)';o.fillRect(0,0,n,n);
 const cw=n/cols,ch=n/rows;for(let y=0;y<rows;y++){const band=r()<.12,rowLit=r.r(.35,1.5);let run=0,col='#fff',br=0;for(let x=0;x<cols;x++){const px=x*cw+cw*.12,py=y*ch+ch*.2,w=cw*.76,h=ch*.58;
  if(band){a.fillStyle='#3b3e45';a.fillRect(x*cw,py,cw,h);continue;}
  a.fillStyle=`hsl(${210+r()*20},22%,${8+r()*9}%)`;a.fillRect(px,py,w,h);o.fillStyle='rgb(255,26,210)';o.fillRect(px,py,w,h);
  if(run<=0){run=r.i(1,5);br=r()<lit*rowLit?r.r(.3,1):0;col=r.pick(pal);}run--;
  if(br>0){b.globalAlpha=br*r.r(.75,1);b.fillStyle=col;b.fillRect(px,py,w,h);b.globalAlpha=br*.35;b.fillStyle='#000';b.fillRect(px,py+h*r.r(.55,.9),w*r(),h*.3);b.globalAlpha=1;}}
  a.fillStyle='rgba(20,22,28,.55)';a.fillRect(0,y*ch,n,ch*.07);}
 for(let i=0;i<=cols;i+=4){a.fillStyle='#8f9299';a.fillRect(i*cw-3,0,6,n);}
 return{map:tex(c,n,true),emis:tex(e,n,true),orm:tex(m,n)};}
export function hazardTex(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#d99a1c';g.fillRect(0,0,256,256);g.fillStyle='#17171a';for(let i=-4;i<8;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64+32,0);g.lineTo(i*64+288,256);g.lineTo(i*64+256,256);g.fill();}
 const r=RNG(9);for(let i=0;i<500;i++){g.fillStyle=`rgba(90,55,40,${r()*.35})`;g.fillRect(r()*256,r()*256,r()*14,r()*3);}return tex(c,256,true);}
export function glowTex(){const n=128,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.12,'rgba(255,255,255,.65)');q.addColorStop(.35,'rgba(255,255,255,.16)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,n,n);return tex(c,n);}

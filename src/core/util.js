export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const TAU=Math.PI*2;
export function RNG(seed){let a=seed>>>0;const f=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
 f.r=(a,b)=>a+(b-a)*f();f.i=(a,b)=>Math.floor(f.r(a,b+1));f.pick=a=>a[Math.floor(f()*a.length)];f.chance=p=>f()<p;return f;}
export const hash=(a,b=0)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
// ---- gradient noise, optionally tileable
const P=new Uint8Array(512),G=new Float32Array(512);{const r=RNG(2420);const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[p[i],p[j]]=[p[j],p[i]];}for(let i=0;i<512;i++)P[i]=p[i&255];for(let i=0;i<256;i++){const a=i/256*TAU;G[i*2]=Math.cos(a);G[i*2+1]=Math.sin(a);}}
const fade=t=>t*t*t*(t*(t*6-15)+10);
export function noise(x,y,per=0){let X=Math.floor(x),Y=Math.floor(y);const fx=x-X,fy=y-Y;let X1=X+1,Y1=Y+1;if(per){X=((X%per)+per)%per;X1=((X1%per)+per)%per;Y=((Y%per)+per)%per;Y1=((Y1%per)+per)%per;}
 X&=255;X1&=255;Y&=255;Y1&=255;const u=fade(fx),v=fade(fy);
 const g=(h,a,b)=>G[h*2]*a+G[h*2+1]*b;
 const a=g(P[P[X]+Y],fx,fy),b=g(P[P[X1]+Y],fx-1,fy),c=g(P[P[X]+Y1],fx,fy-1),d=g(P[P[X1]+Y1],fx-1,fy-1);
 return (a+(b-a)*u+((c+(d-c)*u)-(a+(b-a)*u))*v)*1.5;}
export function fbm(x,y,o=5,per=0,gain=.5){let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*noise(x*f+i*17,y*f+i*31,per?per*f:0);a*=gain;f*=2;}return s;}
export function ridged(x,y,o=5,per=0){let s=0,a=.5,f=1,w=1;for(let i=0;i<o;i++){let n=1-Math.abs(noise(x*f+i*13,y*f+i*7,per?per*f:0));n*=n;s+=a*n*w;w=clamp(n*1.4);a*=.5;f*=2;}return s;}

import * as THREE from 'three';
import face from '../assets/face.png?inline';
import {loadImg} from './dogelon.js';
import {clamp,smooth,TAU,hash,fbm} from '../core/util.js';
import {tex,normalFrom} from '../render/textures.js';
// Turns the supplied face art into a struck relief: domed silhouette, engraved features, legend ring.
export async function makeCoin(){const n=1024,img=await loadImg(face);const cv=()=>{const c=document.createElement('canvas');c.width=c.height=n;return c.getContext('2d',{willReadFrequently:true});};
 const S=n*.66,o=(n-S)/2;const read=(blur,mode)=>{const g=cv();g.filter=blur?`blur(${blur}px)`:'none';g.imageSmoothingQuality='high';if(mode){g.fillStyle='#fff';g.fillRect(0,0,n,n);}g.drawImage(img,o,o-n*.015,S,S);return g.getImageData(0,0,n,n).data;};
 const A=read(2),Ab=read(26),L=read(2.2,1),Lb=read(9,1);
 const t=cv();t.fillStyle='#000';t.fillRect(0,0,n,n);t.fillStyle='#fff';t.font='700 62px "Saira Condensed", sans-serif';t.textAlign='center';t.textBaseline='middle';const ring=(s,a0,dir)=>{const chars=[...s],st=.083;chars.forEach((c,i)=>{const a=a0+dir*(i-(chars.length-1)/2)*st;t.save();t.translate(n/2+Math.cos(a)*n*.408,n/2+Math.sin(a)*n*.408);t.rotate(a+dir*Math.PI/2);t.fillText(c,0,0);t.restore();});};ring('DOGELON MARS',-Math.PI/2,1);ring('· 2420 ·',Math.PI/2,-1);t.filter='blur(1.5px)';t.drawImage(t.canvas,0,0);const Tx=t.getImageData(0,0,n,n).data;
 const H=new Float32Array(n*n),C=new Uint8Array(n*n*4),R=new Uint8Array(n*n*4);const lum=(D,i)=>(D[i]*.3+D[i+1]*.59+D[i+2]*.11)/255;
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const j=i*4,r=Math.hypot(x-n/2,y-n/2)/(n/2),a=A[j+3]/255,ab=Ab[j+3]/255,l=lum(L,j),lb=lum(Lb,j);const T1=Tx[j]/255;const rim=smooth(.905,.93,r)*smooth(1.0,.97,r),bead=Math.pow(clamp(Math.cos(Math.atan2(y-n/2,x-n/2)*96)*.5+.5),2)*smooth(.86,.875,r)*smooth(.9,.885,r);
  const field=(1-a)*smooth(.9,.8,r);const dome=a*(.35+.65*smooth(.4,1,ab));const eng=a*(1-l);H[i]=dome*15+a*(lb*9+l*7)+T1*9+rim*12+bead*6+field*fbm(x/60,y/60,3)*.5+hash(x,y)*.12;
  const dk=clamp(eng*1.05);const ao=1-dk*.78,q=.9+T1*.12+rim*.1;C[j]=255*clamp(q*ao);C[j+1]=218*clamp(q*ao*(1-dk*.12));C[j+2]=126*clamp(q*ao*(1-dk*.4));C[j+3]=255;R[j]=255;R[j+1]=255*clamp(.2+dk*.42+(1-a)*.05+hash(x,y)*.04+(1-T1)*(1-a)*.06);R[j+2]=255;R[j+3]=255;}
 const map=tex(C,n,true),orm=tex(R,n),nor=normalFrom(H,n,.62,false);for(const q of[map,orm,nor])q.wrapS=q.wrapT=THREE.ClampToEdgeWrapping;
 const mat=new THREE.MeshPhysicalMaterial({color:0xfff6e0,map,normalMap:nor,normalScale:new THREE.Vector2(1.25,1.25),roughnessMap:orm,metalnessMap:orm,roughness:1,metalness:1,envMapIntensity:2.1,emissive:0xffc23a,emissiveIntensity:.16,emissiveMap:map});
 // geometry: domed faces with raised rim and reeded edge
 const P=[],N=[],U=[],I=[];const W=.14;const prof=[[0,W*.72],[.3,W*.7],[.6,W*.66],[.82,W*.62],[.9,W*.66],[.93,W],[.975,W],[1,W*.8]];const SG=72;for(const s of[1,-1]){const b=P.length/3;prof.forEach(([r,h])=>{for(let k=0;k<=SG;k++){const a=k/SG*TAU,x=Math.cos(a)*r,y=Math.sin(a)*r;P.push(x,y,s*h);N.push(0,0,s);U.push(.5+s*x/2,.5-y/2);}});for(let j=0;j<prof.length-1;j++)for(let k=0;k<SG;k++){const p=b+j*(SG+1)+k,q=p+SG+1;s>0?I.push(p,q,p+1,p+1,q,q+1):I.push(p,p+1,q,p+1,q+1,q);}}
 const RD=144,b=P.length/3;for(let k=0;k<=RD;k++)for(const s of[1,-1]){const a=k/RD*TAU,r=1.0-(k%2)*.022,d=a+(k%2?.5:-.5)*.8;P.push(Math.cos(a)*r,Math.sin(a)*r,s*W*.8);N.push(Math.cos(d),Math.sin(d),0);U.push(.5,.012);}for(let k=0;k<RD;k++){const p=b+k*2;I.push(p,p+1,p+2,p+2,p+1,p+3);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return{g,mat};}

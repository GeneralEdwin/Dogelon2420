import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {damp,noise,clamp,lerp,smooth} from '../core/util.js';
import glb from '../assets/dogelon.glb?inline';
import cC from '../assets/cloth_color.jpg?inline';import cR from '../assets/cloth_rough.jpg?inline';import bC from '../assets/body_color.jpg?inline';import bR from '../assets/body_rough.jpg?inline';
export const loadImg=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u;});
const bytes=u=>{const s=atob(u.slice(u.indexOf(',')+1)),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b.buffer;};
const tx=async(u,srgb)=>{const t=new THREE.Texture(await loadImg(u));t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;};
// riding pose, solved so thighs, shins and feet rest against the hull without entering it
export const SEAT={tx:-.35,ty:-.3,tz:1.1,lx:.1,lz:-.5,fx:.12,fz:-.28};
export const WAVE={face:.75,eo:1,ey:-.6,ef:.25,fo:.42,ff:.15,sw:.3,lag:.22,sp:6.6,tw:.5,yaw:.3};export const HOLD={in:.12,dip:.18,roll:.15,back:.05,up:.13,ax:-.8,ay:.6,az:0,ex:1,ey:-.7,ez:.5};const DS=d=>d.g.scale.x;
export class Dogelon{
 static async load(){const d=new Dogelon();const[g,a,c,e,f]=await Promise.all([new Promise((ok,no)=>new GLTFLoader().parse(bytes(glb),'',ok,no)),tx(cC,1),tx(cR),tx(bC,1),tx(bR)]);d.init(g.scene,{a,c,e,f});return d;}
 init(root,t){this.g=new THREE.Group();this.g.add(root);this.root=root;this.B={};this.fur={value:0};
  const mats={cloth:new THREE.MeshPhysicalMaterial({map:t.a,color:new THREE.Color(.95,1.15,1.7),roughnessMap:t.c,roughness:.95,side:2,shadowSide:1}),
   body:new THREE.MeshStandardMaterial({map:t.e,roughness:.78,side:2,shadowSide:1}),eye:new THREE.MeshPhysicalMaterial({color:0x020203,roughness:.04,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.8}),
   hair:new THREE.MeshPhysicalMaterial({color:new THREE.Color(.13,.045,.012),roughness:.42,sheen:.5,sheenColor:new THREE.Color(.5,.25,.1),sheenRoughness:.4,side:2}),glint:new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,1.6,1.6)})};
  // scalp under the hair is painted hair-coloured, so partings never flash yellow skin
  mats.body.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute float _hm;varying float vH,vB;').replace('#include <begin_vertex>','#include <begin_vertex>\nvH=_hm;vB=position.y;');q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying float vH,vB;').replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.026,.008),smoothstep(.38,.8,vH));\nif(!gl_FrontFacing&&vB>.995)diffuseColor.rgb=vec3(.115,.014,.013);/* the head is hollow: seen through the open mouth its inside is the palate */');};
  this.jk={c:{value:[0,1].map(()=>new THREE.Vector4(0,-9,0,.01))},t:{value:0},k:{value:1},l:{value:0}};
  // the airstream gets under the jacket: tails lift and stream backwards, ripples run from waist to hem
  mats.cloth.onBeforeCompile=q=>{Object.assign(q.uniforms,{jt:this.jk.t,jk:this.jk.k,jl:this.jk.l,jc:this.jk.c});q.vertexShader=q.vertexShader.replace('#include <common>',`#include <common>
uniform float jt,jk,jl;uniform vec4 jc[2];
vec3 flut(vec3 p){float h=smoothstep(.86,.52,p.y)*(1.-smoothstep(.22,.29,abs(p.x))*step(.72,p.y));float bk=smoothstep(.10,-.09,p.z),sd=smoothstep(.07,.17,abs(p.x));float h2=h*h;
 float a=sin(p.y*24.+jt*12.5+p.x*9.),b=sin(p.y*37.+jt*19.3-p.x*21.+1.7),c=sin(jt*7.1+p.x*11.);
 float o=h2*bk*(.135+.055*jl+.026*c+.026*a+.013*b+.035*smoothstep(.13,.04,abs(p.x)));float w=h2*sd*(.030+.017*a+.010*b);
 return jk*vec3(sign(p.x)*w,o*.62,-o-h2*sd*(1.-bk)*(.018+.008*b));}`).replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
{vec3 d0=flut(position),dx=(flut(position+vec3(.006,0.,0.))-d0)/.006,dy=(flut(position+vec3(0.,.006,0.))-d0)/.006,dz=(flut(position+vec3(0.,0.,.006))-d0)/.006;objectNormal=normalize(objectNormal-.8*vec3(dot(dx,objectNormal),dot(dy,objectNormal),dot(dz,objectNormal)));}`).replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=flut(position);').replace('#include <skinning_vertex>',`#include <skinning_vertex>
// the cloth drapes over the tail instead of passing through it
if(position.z<-.02&&position.y<.78)for(int i=0;i<2;i++){vec4 c=jc[i];float q=length(transformed.xz-c.xz)/c.w;float top=c.y+c.w*(1.-.62*q*q);if(q<1.35&&transformed.y>c.y-c.w*1.6)transformed.y=max(transformed.y,top);}`);};
  // every lock bends from its root: the airstream presses it back and gusts run through the hair from front to neck
  this.hr={t:{value:0},k:{value:1},v:{value:new THREE.Vector3()}};
  mats.hair.onBeforeCompile=q=>{Object.assign(q.uniforms,{ht:this.hr.t,hk:this.hr.k,hv:this.hr.v});q.vertexShader=q.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aLock;attribute vec4 aSkin;uniform float ht,hk;uniform vec3 hv;
vec3 sway(){float f=aLock.w,ph=aSkin.w;vec3 n=aSkin.xyz,a=normalize(aLock.xyz);
 float g=.55+.45*sin(ht*2.3+position.z*9.+ph*.35)*sin(ht*1.37+ph*.21);
 float w1=sin(ht*7.4+position.z*16.+ph-f*1.5),w2=sin(ht*11.9+position.z*23.+ph*2.3-f*2.2);
 vec3 side=normalize(cross(n,a)+1e-4);
 vec3 d=vec3(0.,.02,-.30)*g+side*(.15*w1+.07*w2)*(.55+.6*g)+n*(.10*g+.05*w2)+hv;
 d-=a*dot(d,a)*.85;d-=n*min(0.,dot(d,n)); /* locks swing, they do not stretch or enter the skin */
 return d*hk*.85;}`).replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
vec3 hd=sway();{vec3 a=normalize(aLock.xyz);objectNormal=normalize(objectNormal+1.6*aLock.w*(hd*dot(a,objectNormal)-a*dot(hd,objectNormal)));}`).replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=hd*length(aLock.xyz)*aLock.w*aLock.w;');};
  this.mats=mats;let body;root.traverse(o=>{if(o.isBone)this.B[o.name]=o;if(o.isSkinnedMesh){o.material=mats[o.material.name];o.castShadow=true;o.receiveShadow=o.material!==mats.glint;o.frustumCulled=false;if(o.material===mats.body)body=o;if(o.material===mats.cloth)this.cloth=o;if(o.material===mats.hair)this.hair=o;}});this.comb(this.hair,body);this.plain(t.a);this.tailor(this.cloth);this.tuck(this.cloth);for(let i=0;i<4&&this.mend(this.cloth);i++);this.ease(this.cloth);this.bare(body);this.chin(body,t.e);
  {const g=new THREE.SphereGeometry(1,24,16);g.scale(.036,.011,.042);const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0xc4545c,roughness:.45}));m.position.set(0,-.044,.084);m.rotation.x=.12;this.B.jaw.add(m);
   // closed throat behind the lips, so nothing behind or below the head shows through the mouth
   const S=body.skeleton,h=this.B.head,t=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),new THREE.MeshStandardMaterial({color:new THREE.Color(.13,.016,.015),roughness:.7,envMapIntensity:.4,side:1}));t.scale.set(.088,.056,.080);t.position.set(0,1.036,.122).applyMatrix4(S.boneInverses[S.bones.indexOf(h)]);h.add(t);this.throat=t;}
  {const S=body.skeleton;this.tailC=[['tail1',0,.572,-.162,.080],['tail2',.022,.618,-.180,.097]].map(([n,x,y,z,r])=>({b:this.B[n],p:new THREE.Vector3(x,y,z).applyMatrix4(S.boneInverses[S.bones.indexOf(this.B[n])]),r}));}
  this.addFur(body,t.e);this.bodyMesh=body;this.target={};this.t=0;this.blink=2;this.bl=0;this.look=0;this.lookT=0;this.wave=0;this.mode='ride';}
 // the supplied jacket has an open vent, partly weighted to the tail and to two separate flaps: sew it shut and hang it from the hips
 // the scan left a torn, dangling scrap under the chin: press it flat against the jaw and cover the tear with a patch in the colour of the skin around it
 chin(m,map){const g=m.geometry,p=g.attributes.position,N=g.attributes.normal,uv=g.attributes.uv,v=new THREE.Vector3();let q=0,best=9;const J=g.attributes.skinIndex,W=g.attributes.skinWeight,jw=m.skeleton.bones.indexOf(this.B.jaw),wt=i=>{let s=0;for(let k=0;k<4;k++)if(J.getComponent(i,k)==jw)s+=W.getComponent(i,k);return s;};
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y<1.02&&y>.9&&z>.1){const d=Math.hypot(x-.034,y-.9825,z-.167);if(d<best){best=d;q=i;}}
   if(Math.abs(x)<.04&&z>.10&&z<.186&&y<1&&wt(i)>.7){const m=.969+Math.max(0,z-.148)*.55;if(y<m){p.setY(i,m);v.set(x*2,-.9,.42).normalize();N.setXYZ(i,v.x,v.y,v.z);}}}
  const S=m.skeleton,G=new THREE.SphereGeometry(1,28,16),u=G.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,uv.getX(q),uv.getY(q));
  const c=new THREE.Mesh(G,new THREE.MeshStandardMaterial({map,roughness:.78}));c.scale.set(.040,.006,.036);c.position.set(0,.9815,.151).applyMatrix4(S.boneInverses[S.bones.indexOf(this.B.jaw)]);c.rotation.x=-.42;c.receiveShadow=true;this.B.jaw.add(c);}
 // finds the separate locks in the hair mesh and gives each vertex its lock's direction and length, how far it is from the root, and the way out of the skin
 comb(m,body){const g=m.geometry,p=g.attributes.position,ix=g.index,n=p.count,id=new Map(),par=new Int32Array(n);for(let i=0;i<n;i++){const k=Math.round(p.getX(i)*2e4)+','+Math.round(p.getY(i)*2e4)+','+Math.round(p.getZ(i)*2e4);let j=id.get(k);if(j===undefined)id.set(k,j=i);par[i]=j;}
  const f=i=>{while(par[i]!=i)i=par[i]=par[par[i]];return i;};for(let t=0;t<ix.count;t+=3){const a=f(ix.getX(t));par[f(ix.getX(t+1))]=a;par[f(ix.getX(t+2))]=f(a);}
  // coarse scalp: averaged points and normals of the head without the ears
  const P=body.geometry.attributes.position,N=body.geometry.attributes.normal,J=body.geometry.attributes.skinIndex,W=body.geometry.attributes.skinWeight,nm=body.skeleton.bones.map(b=>b.name),cell=new Map();
  for(let i=0;i<P.count;i++){const y=P.getY(i);if(y<1||Math.abs(P.getX(i))>.3)continue;let e=0;for(let k=0;k<4;k++)if(/^ear/.test(nm[J.getComponent(i,k)]))e+=W.getComponent(i,k);if(e>.3)continue;const k=[P.getX(i),y,P.getZ(i)].map(v=>Math.round(v/.022)).join();const c=cell.get(k)||cell.set(k,[0,0,0,0,0,0,0]).get(k);c[0]+=P.getX(i);c[1]+=y;c[2]+=P.getZ(i);c[3]+=N.getX(i);c[4]+=N.getY(i);c[5]+=N.getZ(i);c[6]++;}
  const S=[...cell.values()].map(c=>{const l=Math.hypot(c[3],c[4],c[5])||1;return[c[0]/c[6],c[1]/c[6],c[2]/c[6],c[3]/l,c[4]/l,c[5]/l];}),flat=new Float32Array(S.flat()),near=new Float32Array(n*4);
  for(let i=0;i<n;i++){const o=id.get(Math.round(p.getX(i)*2e4)+','+Math.round(p.getY(i)*2e4)+','+Math.round(p.getZ(i)*2e4));if(o!=i){for(let k=0;k<4;k++)near[i*4+k]=near[o*4+k];continue;}const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let b=9,q=0;for(let j=0;j<flat.length;j+=6){const a=flat[j]-x,c=flat[j+1]-y,d=flat[j+2]-z,e=a*a+c*c+d*d;if(e<b){b=e;q=j;}}near[i*4]=flat[q+3];near[i*4+1]=flat[q+4];near[i*4+2]=flat[q+5];near[i*4+3]=Math.max(0,(x-flat[q])*flat[q+3]+(y-flat[q+1])*flat[q+4]+(z-flat[q+2])*flat[q+5]);}
  const C=new Map();for(let i=0;i<n;i++){const c=f(i);(C.get(c)||C.set(c,[]).get(c)).push(i);}const L=new Float32Array(n*4),K=new Float32Array(n*4);let no=0;this.locks=C.size;
  for(const v of C.values()){no++;const ph=(no*2.399)%6.283;if(v.length>5000){/* the underlying mass: only its outer shell and fringe give a little */for(const i of v){const x=p.getX(i),y=p.getY(i);L.set([0,-.16,-.03,.62*Math.max(smooth(.015,.07,near[i*4+3]),smooth(1.14,1.02,y))],i*4);K.set([near[i*4],near[i*4+1],near[i*4+2],x*14],i*4);}continue;}
   const m0=[0,0,0];for(const i of v){m0[0]+=p.getX(i);m0[1]+=p.getY(i);m0[2]+=p.getZ(i);}m0.forEach((_,k)=>m0[k]/=v.length);const c=[0,0,0,0,0,0];for(const i of v){const x=p.getX(i)-m0[0],y=p.getY(i)-m0[1],z=p.getZ(i)-m0[2];c[0]+=x*x;c[1]+=x*y;c[2]+=x*z;c[3]+=y*y;c[4]+=y*z;c[5]+=z*z;}
   let a=[.5,.7,.6];for(let k=0;k<30;k++){a=[c[0]*a[0]+c[1]*a[1]+c[2]*a[2],c[1]*a[0]+c[3]*a[1]+c[4]*a[2],c[2]*a[0]+c[4]*a[1]+c[5]*a[2]];const l=Math.hypot(...a)||1;a=a.map(q=>q/l);}
   const pr=i=>(p.getX(i)-m0[0])*a[0]+(p.getY(i)-m0[1])*a[1]+(p.getZ(i)-m0[2])*a[2];let lo=9,hi=-9;for(const i of v){const q=pr(i);if(q<lo)lo=q;if(q>hi)hi=q;}const len=hi-lo;
   // the tip is the end that stands off the skin or hangs lower
   const s=[0,0],w=[0,0];for(const i of v){const q=(pr(i)-lo)/len,e=q<.1?0:q>.9?1:-1;if(e<0)continue;s[e]+=near[i*4+3]*3-p.getY(i);w[e]++;}const flip=s[0]/w[0]>s[1]/w[1],sg=flip?-1:1;
   for(const i of v){let q=(pr(i)-lo)/len;if(flip)q=1-q;L.set([a[0]*sg*len,a[1]*sg*len,a[2]*sg*len,smooth(.04,1,q)*.55+q*.45],i*4);K.set([near[i*4],near[i*4+1],near[i*4+2],ph],i*4);}}
  g.setAttribute('aLock',new THREE.BufferAttribute(L,4));g.setAttribute('aSkin',new THREE.BufferAttribute(K,4));}
 // the model has pinholes in the cloth, two on top of each shoulder, where the fur shines through: sew every small hole shut in the colour around it
 mend(m){const g=m.geometry,p=g.attributes.position,I=Array.from(g.index.array),key=new Map(),w=[],E=new Map(),nx=new Map(),add=[];
  for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e4)).join();if(!key.has(k))key.set(k,i);w.push(key.get(k));}
  for(let t=0;t<I.length;t+=3)for(let e=0;e<3;e++){const a=w[I[t+e]],b=w[I[t+(e+1)%3]],q=b+'_'+a,k=a+'_'+b;if(a==b)continue;if(E.get(q)>0)E.set(q,E.get(q)-1);else E.set(k,(E.get(k)||0)+1);}
  for(const[k,c]of E)if(c>0){const[a,b]=k.split('_').map(Number);nx.has(a)?nx.get(a).push(b):nx.set(a,[b]);}
  let holes=0;while(nx.size){const s0=nx.keys().next().value,l=[];let a=s0,shut=false;while(nx.has(a)){const n=nx.get(a);l.push(a);const b=n.pop();if(!n.length)nx.delete(a);a=b;if(a==s0){shut=true;break;}}
   if(!shut||l.length<3||l.length>14)continue;const v=l.map(i=>new THREE.Vector3().fromBufferAttribute(p,i));if(v.some(a=>v.some(b=>a.distanceTo(b)>.05)))continue;
   holes++;const at=p.count+add.length;for(const i of l)add.push([i,l[0]]);for(let k=1;k<l.length-1;k++)I.push(at,at+k+1,at+k);}
  if(!holes)return 0;for(const n in g.attributes){const o=g.attributes[n].isInterleavedBufferAttribute?g.attributes[n].clone():g.attributes[n],z=o.itemSize,A=new o.array.constructor((p.count+add.length)*z);A.set(o.array.subarray(0,p.count*z));add.forEach(([i,c],k)=>{const q=n=='uv'?c:i;for(let j=0;j<z;j++)A[(p.count+k)*z+j]=o.array[q*z+j];});g.setAttribute(n,new THREE.BufferAttribute(A,z,o.normalized));}
  g.setIndex(I);return holes;}
 // the jacket's texture has thin pale seam lines; a raised arm stretches the one on the shoulder into a white streak, so paint them over
 plain(t){const i=t.image,W=i.width,H=i.height,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);const k=W/1024;
  for(const[a,b,w,h]of[[712,284,90,250],[728,194,134,30],[226,920,290,104]]){const X=a*k|0,Y=b*k|0,w1=Math.min(W-X,w*k|0),h1=Math.min(H-Y,h*k|0),d=x.getImageData(X,Y,w1,h1),q=d.data,o=q.slice(),pale=(u,v)=>u>=0&&v>=0&&u<w1&&v<h1&&o[(v*w1+u)*4]>125;
   for(let v=0;v<h1;v++)for(let u=0;u<w1;u++){const n=(v*w1+u)*4;if(o[n]>125||pale(u-3,v)||pale(u+3,v)||pale(u,v-3)||pale(u,v+3))continue;q[n]=56;q[n+1]=70;q[n+2]=97;}x.putImageData(d,X,Y);}
  x.fillStyle='rgb(56,70,97)';x.fillRect(832*k,726*k,36*k,36*k); /* shirt colour spilling over the seam under the arm */
  t.image=c;t.needsUpdate=true;}
 // where sleeve meets jacket the bone weights jump from one point to the next, which tears the cloth open when the arm goes up: let them flow into each other
 ease(m){const g=m.geometry,p=g.attributes.position,J=g.attributes.skinIndex,W=g.attributes.skinWeight,R=.04,cell=new Map(),ids=[],key=(a,b,c)=>a*1e6+b*1e3+c,C=(i,j)=>Math.floor((p.getComponent(i,j)+1)/R);
  for(let i=0;i<p.count;i++){const a=Math.abs(p.getX(i)),y=p.getY(i);if(a<.08||a>.34||y<.78)continue;const k=key(C(i,0),C(i,1),C(i,2));cell.has(k)?cell.get(k).push(i):cell.set(k,[i]);if(a>.12&&a<.30&&y>.82)ids.push(i);}
  for(let pass=0;pass<2;pass++){const out=new Map(),memo=new Map();for(const i of ids){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),mk=x.toFixed(4)+y.toFixed(4)+z.toFixed(4);let e=memo.get(mk);if(!e){const sum=new Map();let tot=0;const a=C(i,0),b=C(i,1),c=C(i,2);
    for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(let w=-1;w<2;w++)for(const n of cell.get(key(a+u,b+v,c+w))||[]){const d2=(p.getX(n)-x)**2+(p.getY(n)-y)**2+(p.getZ(n)-z)**2;if(d2>R*R)continue;const f=(1-d2/(R*R))**2;tot+=f;for(let j=0;j<4;j++){const q=W.getComponent(n,j);if(q>0){const b=J.getComponent(n,j);sum.set(b,(sum.get(b)||0)+q*f);}}}
    const X=Math.abs(x),k=smooth(.12,.15,X)*smooth(.30,.26,X)*smooth(.82,.87,y);for(const[b,q]of sum)sum.set(b,q/tot*k);for(let j=0;j<4;j++){const b=J.getComponent(i,j),q=W.getComponent(i,j);if(q>0)sum.set(b,(sum.get(b)||0)+q*(1-k));}
    e=[...sum].sort((a,b)=>b[1]-a[1]).slice(0,4);const l=e.reduce((s,q)=>s+q[1],0);e.forEach(q=>q[1]/=l);memo.set(mk,e);}out.set(i,e);}
   for(const[i,e]of out)for(let j=0;j<4;j++){J.setComponent(i,j,e[j]?e[j][0]:0);W.setComponent(i,j,e[j]?e[j][1]:0);}}
  J.needsUpdate=W.needsUpdate=true;}
 // skin that is always under the jacket is left out, so no fur can ever show through it
 bare(m){const g=m.geometry,p=g.attributes.position,J=g.attributes.skinIndex,W=g.attributes.skinWeight,N=m.skeleton.bones.map(b=>b.name),I=g.index.array,o=[],
  hid=i=>{const a=Math.abs(p.getX(i)),y=p.getY(i);if(a<(y<.93?.10:.14)||a>.38||y<.76||y>.96)return false;for(let j=0;j<4;j++)if(W.getComponent(i,j)>.02&&/^(head|jaw|ear|neck|hair|eye|lid|brow|smile)/.test(N[J.getComponent(i,j)]))return false;return true;};
  for(let t=0;t<I.length;t+=3)if(!(hid(I[t])&&hid(I[t+1])&&hid(I[t+2])))o.push(I[t],I[t+1],I[t+2]);g.setIndex(o);}
 // the shirt is the pale part of the cloth texture: tuck it in where the jacket covers it, so it never pokes through
 tuck(m){const g=m.geometry,p=g.attributes.position,u=g.attributes.uv,i0=m.material.map.image,c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i0,0,0,256,256);const d=x.getImageData(0,0,256,256).data;
  for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),a=Math.abs(X);if(a<.04||a>.27||Y<.5||Y>.96)continue;const q=((u.getY(i)*256&255)*256+(u.getX(i)*256&255))*4;if(d[q]<130)continue;const l=Math.hypot(X,Z)||1,lo=lerp(.042,.072,smooth(.8,.88,Y)),k=.024*smooth(lo,lo+.026,a)*smooth(.27,.21,a)*smooth(.96,.92,Y);p.setXYZ(i,X-X/l*k,Y,Z-Z/l*k);}}
 tailor(m){const g=m.geometry,p=g.attributes.position,J=g.attributes.skinIndex,W=g.attributes.skinWeight,N=m.skeleton.bones.map(b=>b.name),hip=N.indexOf('hips'),sp=N.indexOf('spine1');
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.abs(x);if(z>-.02||y>.8)continue;const e=.115;if(a<e&&y<.73){const c=Math.max((.685-y)*.35+.004,.016*smooth(.73,.70,y));p.setX(i,Math.sign(x)*Math.max(0,a-c)*e/(e-c));}
   const own=smooth(.012,.10,a)*(1-smooth(.74,.8,y))+smooth(.74,.8,y),w={};let s=0;for(let k=0;k<4;k++){const b=J.getComponent(i,k),q=W.getComponent(i,k),n=N[b];if(!q)continue;const to=/^tail/.test(n)?hip:b,keep=/^flap/.test(n)?smooth(.02,.15,a):1;w[to]=(w[to]||0)+q*keep*own;w[hip]=(w[hip]||0)+q*(1-keep)*own;}
   const h=1-smooth(.54,.70,y);w[hip]=(w[hip]||0)+h*(1-own);w[sp]=(w[sp]||0)+(1-h)*(1-own);const t=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,4);for(const q of t)s+=q[1];for(let k=0;k<4;k++){J.setComponent(i,k,t[k]?+t[k][0]:0);W.setComponent(i,k,t[k]?t[k][1]/s:0);}}}
 addFur(m,map){const N=16,s=m.geometry,g=new THREE.InstancedBufferGeometry();for(const k in s.attributes)g.setAttribute(k,s.attributes[k]);g.index=s.index;const id=new Float32Array(N);for(let i=0;i<N;i++)id[i]=(i+1)/N;g.setAttribute('shell',new THREE.InstancedBufferAttribute(id,1));
  const P=s.attributes.position,J=s.attributes.skinIndex,W=s.attributes.skinWeight,n=P.count,len=new Float32Array(n),names=m.skeleton.bones.map(b=>b.name);
  for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);let l=.021;let bad=0;for(let k=0;k<4;k++)if(/brow|lid|eye|smile/.test(names[J.getComponent(i,k)]))bad+=W.getComponent(i,k);l*=1-clamp(bad*1.5);
   const dn=Math.hypot(x,y-1.10,z-.245);l*=smooth(.035,.075,dn);const dm=Math.hypot(x*.55,y-1.04,(z-.23)*.8);l*=smooth(.018,.06,dm);if(y<.13)l*=.5;if(Math.abs(x)>.43)l*=.55;if(z>.1&&y>1.05&&y<1.22&&Math.abs(Math.abs(x)-.107)<.075)l*=.35;const cov=smooth(.5,.56,y)*smooth(1.0,.975,y)*smooth(.43,.39,Math.abs(x))*(z<-.13&&y<.68?0:1);l*=1-cov;const HM=s.attributes._hm;if(HM)l*=1-smooth(.3,.75,HM.getX(i));if(cov>.02){const N=s.attributes.normal,k=.016*cov;P.setXYZ(i,x-N.getX(i)*k,y-N.getY(i)*k,z-N.getZ(i)*k);}len[i]=l;}
  g.setAttribute('furLen',new THREE.BufferAttribute(len,1));g.instanceCount=N;this.furMax=N;
  const mat=new THREE.MeshStandardMaterial({map,roughness:.72,alphaToCoverage:false});this.wind={value:new THREE.Vector3()};
  mat.onBeforeCompile=q=>{q.uniforms.wind=this.wind;q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute float shell,furLen;uniform vec3 wind;varying float vS,vL;').replace('#include <begin_vertex>','#include <begin_vertex>\nvS=shell;vL=furLen;transformed+=normalize(normal+vec3(0.,-.35,0.)*shell+wind*shell*shell)*furLen*shell;');
   q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying float vS,vL;float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}').replace('#include <map_fragment>',`#include <map_fragment>
    if(vL<.0015)discard; vec2 fu=vMapUv*300.; float fw=smoothstep(.22,.75,max(length(dFdx(fu)),length(dFdy(fu)))); vec2 ip=floor(fu); vec2 o=vec2(hh(ip),hh(ip+7.3))*.5+.25; float r=length(fract(fu)-o); float hgt=.35+.65*hh(ip+3.1); float th=1.-vS/hgt; if(vS>mix(hgt,.72,fw)||r>mix(.62*sqrt(max(th,0.)),1.,fw*step(vS,.72)))discard;
    diffuseColor.rgb*=mix(.62,1.1,vS)*mix(.9+.2*hh(ip+1.7),1.,fw);`);};
  const o=this.furMesh=new THREE.SkinnedMesh(g,mat);o.bind(m.skeleton,m.bindMatrix);o.frustumCulled=false;o.receiveShadow=true;m.parent.add(o);o.position.copy(m.position);o.quaternion.copy(m.quaternion);o.scale.copy(m.scale);}
 setFur(n){this.furMesh.visible=n>0;this.furMesh.geometry.instanceCount=Math.max(1,n);const a=this.furMesh.geometry.attributes.shell;for(let i=0;i<n;i++)a.array[i]=(i+1)/n;a.needsUpdate=true;}
 pose(b,x=0,y=0,z=0,k=14){const o=this.B[b];if(!o)return;const e=o.userData.e??=[0,0,0];const d=this.dt;e[0]=damp(e[0],x,k,d);e[1]=damp(e[1],y,k,d);e[2]=damp(e[2],z,k,d);o.rotation.set(e[0],e[1],e[2]);}
 // s: {vy, thrust, speed, gforce}
 update(dt,s){if(this.was!=this.mode&&this.mode=='ride'){/* sit down at once: no drifting through the hull */this.was=this.mode;for(let i=0;i<3;i++)this.update(1,s);}this.was=this.mode;this.dt=dt;this.t+=dt;const t=this.t,P=(...a)=>this.pose(...a),n=(f,o)=>noise(t*f,o*9.7);
  const w=s.wind??1,th=s.thrust||0,vy=clamp((s.vy||0)/14,-1,1);
  this.blink-=dt;if(this.blink<0){this.blink=2+Math.random()*3.5;this.bl=1;}this.bl=Math.max(0,this.bl-dt*7);const bl=Math.sin(Math.min(1,this.bl)*Math.PI);
  let lid=bl,brow=0,jaw=0,smile=1;
  if(this.mode=='ride'){
   this.lookT-=dt;if(this.lookT<0){this.lookT=2.6+Math.random()*3.4;this.look=this.look<.5?1:0;}const lk=s.look??this.look;
   const jol=th*.5+n(3,1)*.25*w;
   this.wave=damp(this.wave,s.wave||0,s.wave<this.wave?3.2:4.2,dt);const wv=this.wave,tn=-WAVE.yaw*.5*wv;/* the chest turns a little towards the one he waves at */
   P('hips',.02+vy*.05,0,n(1.7,2)*.05);P('spine1',.16+th*.12-vy*.05,0,n(1.5,3)*.05,8);P('spine2',.08+th*.05,tn,n(1.9,4)*.05,8);P('spine3',-.02+vy*-.06,tn,0,8);
   const fwd=s.fwd?.25:1;/* in flight he keeps his eyes on the route */P('neck',-.04-vy*.1,lk*-.24,0,6);P('head',-.12-vy*.16+n(2.3,5)*.05,lk*-.62+n(.8,6)*.1*fwd,n(1.1,7)*.07*fwd,6);
   for(const[S,x]of[['L',1],['R',-1]]){const A=SEAT;P('thigh'+S,A.tx+n(2.2,8)*.012,x*A.ty,x*(A.tz+vy*.012));P('leg'+S,A.lx+jol*.05,0,x*(A.lz+n(2.1,x+9)*.012));P('foot'+S,A.fx+vy*.08,x*.3,x*A.fz);P('toes'+S,-.1,0,0);P('flapLow'+S,-.3+n(5,x+41)*.14*w,0,x*(.38+n(6,x+43)*.12*w));P('flap'+S,-.04+n(5,x+45)*.07*w,0,x*(.17+n(6,x+47)*.05*w));P('coatLow'+S,-.5+n(6,x+11)*.12*w,n(5,x+21)*.1*w,x*(.2+n(5.5,x+31)*.12*w));P('coat'+S,-.06+n(7,x)*.09*w,x*n(6,x+13)*.08*w,0);
    P('earA'+S,-.16*w+n(5,x+3)*.12*w-vy*.18,0,x*(.05+vy*.1));P('earB'+S,-.22*w+n(7,x+5)*.2*w-vy*.2,0,0);}
   // arms at rest; hold() then lays both palms on the handle (the right one lets go only to wave in the menu)
   P('shoulderL',0,0,-.03);P('armL',-.62-vy*.1,-.55,-.62,9);P('forearmL',-.42,-.5,-.28,9);P('handL',.1,-.2,-.3);P('fingerL',0,0,-.25);
   P('shoulderR',0,0,wv*-.24,9);P('armR',-.62+wv*.17-vy*.1*(1-wv),.55-wv*.3,.62-wv*1.64,9);P('forearmR',-.42+wv*.12,.5-wv*.5,.28-wv*(.9+Math.sin(t*9)*.34),14);P('handR',.1*(1-wv),.2*(1-wv),.3*(1-wv)-wv*Math.sin(t*9-.8)*.3);P('fingerR',0,0,.3*(1-wv));
   brow=th*.09;jaw=th*.16;lid=Math.max(lid,.12+th*-.1);}
  else if(this.mode=='fall'){const f=t*7.5;P('hips',0,0,0);P('spine1',-.15+Math.sin(f*.7)*.12,0,Math.sin(f*.5)*.18);P('spine2',-.1,0,Math.sin(f*.6)*.12);P('spine3',-.08,0,0);P('neck',.05,0,0);P('head',.1+Math.sin(f*.8)*.12,Math.sin(f*.45)*.4,0);
   for(const[S,x,q]of[['L',1,0],['R',-1,2.1]]){P('arm'+S,Math.sin(f+q)*.9,Math.cos(f+q)*.5*x,x*(.75+Math.cos(f*1.1+q)*.7));P('forearm'+S,-.3+Math.sin(f*1.3+q)*.4,0,x*(.4+Math.sin(f+q)*.4));P('hand'+S,0,0,x*Math.sin(f*1.4+q)*.4);P('finger'+S,0,0,x*.2);P('thigh'+S,-.45+Math.sin(f+q)*.75,0,x*.35);P('leg'+S,.75+Math.cos(f+q)*.5,0,0);P('foot'+S,.4,0,0);
    P('earA'+S,-.5+Math.sin(f*2+q)*.2,0,x*.25);P('earB'+S,-.4,0,0);P('coat'+S,-.5+Math.sin(f*2)*.15,0,x*.1);P('coatLow'+S,-.6,0,x*.2);P('flap'+S,.1,0,x*.5);P('flapLow'+S,0,0,x*.6);}
   lid=-.45;brow=.24;jaw=.42;smile=-1;}
  else{ // down: flat on his back, dazed
   P('hips',0,0,0,9);P('spine1',-.05,0,0,9);P('spine2',0,0,.05,9);P('spine3',0,0,0,9);P('neck',0,0,0,9);P('head',.12,-.55+Math.sin(t*1.6)*.06,.12,7);
   for(const[S,x]of[['L',1],['R',-1]]){P('arm'+S,-.15,0,x*(.25+(x>0?.35:0)),9);P('forearm'+S,-.05,0,x*.35,9);P('hand'+S,0,0,0);P('thigh'+S,-.06-(x>0?.28:0),0,x*.3,9);P('leg'+S,.12+(x>0?.4:0),0,0,9);P('foot'+S,.35,0,x*.35,9);P('earA'+S,-.1,0,x*.35);P('earB'+S,-.1,0,0);P('coat'+S,0,0,0);P('coatLow'+S,-.05,0,0);P('flap'+S,0,0,x*.2);P('flapLow'+S,0,0,0);}
   lid=.72+Math.sin(t*1.3)*.1;brow=.05;jaw=.12;smile=-.4;}
  for(const[S,x]of[['L',1],['R',-1]]){P('lidT'+S,lid*.62,0,0,40);P('lidB'+S,-Math.max(0,lid)*.3,0,0,40);P('smile'+S,0,0,0);const b=this.B['smile'+S];b.userData.p??=b.position.clone();b.position.y=b.userData.p.y+smile*.008;const w2=this.B['brow'+S];w2.userData.p??=w2.position.clone();w2.position.y=damp(w2.position.y,w2.userData.p.y+brow*.12,10,dt);P('brow'+S,0,0,x*(this.mode=='fall'?-.3:.05));}
  P('jaw',jaw,0,0,10);
  const hw=(this.mode=='fall'?1.3:this.mode=='down'?.05:.55+th*.35)*w;let i=0;for(const b in this.B)if(b.startsWith('hair')){i++;const front=/^hair(|00[123])$/.test(b);P(b,front?-hw*.2+n(6+i*.3,i)*.14*hw-vy*.08*w:n(6+i*.3,i)*.035*hw,n(4,i+20)*(front?.1:.03)*hw,n(5,i+40)*(front?.08:.025)*hw,18);}
  P('tail1',-.15+vy*.2-(this.mode=='ride'?.42:0),Math.sin(t*(5+th*6))*.32,0);P('tail2',-.2,Math.sin(t*(5+th*6)-.9)*.42,0);
  this.jk.t.value+=dt*(.75+.45*th+(s.fwd?.25:0));this.jk.k.value=damp(this.jk.k.value,(this.mode=='down'?0:1)*w,5,dt);this.jk.l.value=damp(this.jk.l.value,th*.7+Math.max(0,-vy)*.5+n(1.3,60)*.35+.3,5,dt);
  {const m=this.cloth;m.updateWorldMatrix(true,false);const I=(this.im??=new THREE.Matrix4()).copy(m.matrixWorld).invert(),v=this.tv??=new THREE.Vector3();this.tailC.forEach((c,i)=>{c.b.updateWorldMatrix(true,false);v.copy(c.p).applyMatrix4(c.b.matrixWorld).applyMatrix4(I);this.jk.c.value[i].set(v.x,v.y,v.z,c.r);});}
  {/* the hair lags behind the head and swings past it: a damped spring driven by climbing, diving and turning */const h=this.hs??=[0,0,0,0],d=Math.min(dt,.033),hx=-this.B.head.rotation.y*.5-this.B.head.rotation.z*.6,ty=-vy*.30*w-th*.03,tx=(hx-(this.hx??hx))/Math.max(d,.004)*-.10;this.hx=hx;
   h[1]+=((ty-h[0])*150-h[1]*9)*d;h[0]+=h[1]*d;h[3]+=((clamp(tx,-.25,.25)-h[2])*150-h[3]*9)*d;h[2]+=h[3]*d;this.hr.v.value.set(clamp(h[2],-.3,.3),clamp(h[0],-.4,.4),-.08*th*w);
   this.hr.t.value+=dt*(.8+.45*th)*(this.mode=='fall'?1.3:1);this.hr.k.value=damp(this.hr.k.value,(this.mode=='down'?.06:this.mode=='fall'?1.25:.85+.25*th)*(.25+.75*w),5,dt);}
  this.wind.value.set(n(8,50)*.5,-vy*.6,-.9*w);
  if(this.mode=='ride'&&this.grips){this.hold('L',1,this.grips[0],0);this.hold('R',-1,this.grips[1],smooth(0,1,this.wave));}}
 // two-bone arm solve in the rocket's own frame: the palm stays on the grip however the body sways
 hold(S,x,grip,wv){const w=1,B=this.B,A=B['arm'+S],F=B['forearm'+S],H=B['hand'+S],s=x>0?-1:1,ref=this.g.parent;
  ref.updateWorldMatrix(true,false);const v=()=>new THREE.Vector3(),inv=ref.matrixWorld.clone().invert(),rq=ref.getWorldQuaternion(new THREE.Quaternion());
  const at=o=>{o.updateWorldMatrix(true,false);return v().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv);};
  // orientation whose bone axis (+x left, -x right) runs along d with the back of the arm towards u
  const basis=(d,u)=>{const X=d.clone().normalize().multiplyScalar(x),Y=u.clone().addScaledVector(X,-u.dot(X)).normalize();return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,v().crossVectors(X,Y)));};
  const set=(o,q)=>{const p=o.parent.getWorldQuaternion(new THREE.Quaternion());const l=p.invert().multiply(rq).multiply(q);o.quaternion.slerp(l,w);o.updateWorldMatrix(false,false);};
  const aim=(o,k,d,u)=>{const q=basis(d,u),c=k.position.clone().applyQuaternion(q).normalize();set(o,q.premultiply(new THREE.Quaternion().setFromUnitVectors(c,d.clone().normalize())));};
  const G=HOLD,f=v().set(-s*G.in,-G.dip,-1).normalize(),up=v().set(s*G.roll,1,-G.dip),W=at(grip).addScaledVector(f,-G.back);W.y+=G.up;const pole=v().set(s*G.ex,G.ey,G.ez);
  const P=at(A),arm=v().set(-s*G.ax,G.ay,G.az);
  const la=F.position.length()*DS(this),lb=H.position.length()*DS(this);
  if(wv>0){/* a real wave: elbow out, forearm up and swinging from the elbow, hand in line with it and trailing a little. Upper arm, forearm and hand share one hinge axis, so nothing twists */
   const e=WAVE,q=Math.sin(this.t*e.sp),q2=Math.sin(this.t*e.sp-.7),c=Math.cos(e.face),n=Math.sin(e.face),out=v().set(s*c,0,n),fw=v().set(s*n,0,-c),y=v().set(0,1,0);
   const mix=(o,u,w)=>v().addScaledVector(out,o).addScaledVector(y,u).addScaledVector(fw,w).normalize(),dE=mix(e.eo,e.ey+q*.03,e.ef),dF=mix(e.fo+q*e.sw,1,e.ff),back=fw.clone().negate();
   const lift=Math.sin(wv*Math.PI)*.1;W.lerp(P.clone().addScaledVector(dE,la).addScaledVector(dF,lb),wv).addScaledVector(fw,lift);
   f.lerp(mix(e.fo+q*e.sw+(q2-q)*e.lag,1,e.ff),wv).normalize();up.lerp(back,wv);arm.normalize().lerp(back,wv*e.tw);pole.lerp(dE,wv);}
  const a=la,b=lb,D=W.clone().sub(P),L=clamp(D.length(),Math.abs(a-b)+.01,(a+b)*.995);D.normalize();
  const ca=(a*a+L*L-b*b)/(2*a*L);pole.addScaledVector(D,-pole.dot(D)).normalize();
  const E=P.clone().addScaledVector(D,a*ca).addScaledVector(pole,a*Math.sqrt(Math.max(0,1-ca*ca))),T=P.clone().addScaledVector(D,L);
  aim(A,F,E.clone().sub(P),arm);aim(F,H,T.sub(at(F)),up);set(H,basis(f,up));}
}

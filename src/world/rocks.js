// Loose rock field: thousands of angular, dust-capped stones scattered per chunk with GPU instancing.
import * as THREE from 'three';
import {mergeVertices,toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Builder} from './builder.js';
import {RNG,noise,fbm,hash,smooth} from '../core/util.js';
import {height,RAILX,ROADX} from './terrain.js';
import {M,fadeRock} from '../render/materials.js';
const L=130;
// a ball cut by random planes gives the flat facets and hard edges of wind-worn basalt
export function stone(seed,det){const r=RNG(seed*77+5);let g=new THREE.IcosahedronGeometry(1,det);g.deleteAttribute('uv');g.deleteAttribute('normal');g=mergeVertices(g,1e-3);
 const pl=[];for(let i=0;i<13;i++){const z=r.r(-.8,1),a=r()*6.283,s=Math.sqrt(1-z*z);pl.push([s*Math.cos(a),z,s*Math.sin(a),r.r(.5,.86)]);}const p=g.attributes.position,sx=r.r(.85,1.25),sy=r.r(.5,.8),sz=r.r(.75,1.1);
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);for(const q of pl){const d=x*q[0]+y*q[1]+z*q[2]-q[3];if(d>0){x-=q[0]*d*.93;y-=q[1]*d*.93;z-=q[2]*d*.93;}}const k=1+fbm(x*2.3+seed,y*2.3+z*1.9,3)*.16;p.setXYZ(i,x*k*sx,y*k*sy,z*k*sz);}
 g=toCreasedNormals(g,.5);const n=g.attributes.normal,q=g.attributes.position,vc=new Float32Array(n.count*3);for(let i=0;i<n.count;i++){const up=smooth(.35,.95,n.getY(i))*(.6+.4*noise(q.getX(i)*3,q.getZ(i)*3+seed)),lo=smooth(.05,-.35,q.getY(i)),d=Math.min(1,up*.8+lo*.7);vc[i*3]=1+d*.75;vc[i*3+1]=1+d*.42;vc[i*3+2]=1+d*.2;}
 g.userData.vc=vc;const B=new Builder();B.add(g,'boulder');return B.build().children[0].geometry;}
export class Rocks{
 constructor(scene){this.scene=scene;this.geo=[1,2,3].map(i=>stone(i,7)).concat([4,5,6].map(i=>stone(i,2)));this.cap=[34,34,34,420,420,420];this.chunks=new Map();this.free=[];this.seed=1;this.o=new THREE.Object3D();this.c=new THREE.Color();}
 make(){const G=new THREE.Group();G.userData.m=this.geo.map((g,i)=>{const m=new THREE.InstancedMesh(g,M.boulder,this.cap[i]);m.setColorAt(0,this.c.set(1,1,1));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;G.add(m);return m;});this.scene.add(G);return G;}
 fill(ci){const G=this.free.pop()||this.make(),r=RNG(Math.floor(hash(ci*3+11,this.seed)*1e9)),n=[0,0,0,0,0,0],o=this.o;G.visible=true;G.userData.sz=null;G.userData.list=[];
  const put=(x,s,sz)=>{const ax=Math.abs(x);if(sz>.3&&ax<4+sz*1.5)return;if(Math.abs(x-ROADX)<11.5+sz*1.4)return;if(sz>.7&&Math.abs(x-RAILX)<9+sz*1.5)return;const k=(sz>.75?0:3)+r.i(0,2);if(n[k]>=this.cap[k])return;const y=height(x,s);
   o.position.set(x,y+sz*.12,-(s-ci*L));o.rotation.set(r.r(-.25,.25),r()*6.283,r.r(-.25,.25));o.scale.setScalar(sz);o.updateMatrix();const m=G.userData.m[k];m.setMatrixAt(n[k],o.matrix);const t=r.r(.72,1.12);m.setColorAt(n[k],this.c.setRGB(t,t*r.r(.9,1),t*r.r(.82,1)));G.userData.list.push([x,s,sz,k,n[k]]);n[k]++;};
  const small=[];for(let i=0;i<1700;i++){const x=(r()<.5?-1:1)*Math.pow(r(),1.45)*165,s=(ci+r())*L;if(noise(x*.03+5,s*.03)+noise(x*.11,s*.11+3)*.5<r.r(-.75,.4))continue;small.push([x,s,.1+Math.pow(r(),3.2)*.62]);}small.sort((a,b)=>b[2]-a[2]);for(const q of small)put(...q); // biggest first, so far chunks can draw just the visible head of the list
  for(let i=0;i<46;i++)put((r()<.5?-1:1)*(6+Math.pow(r(),1.2)*170),(ci+r())*L,.8+Math.pow(r(),2.6)*3.6);
  for(let i=0;i<6;i++){const m=G.userData.m[i];m.userData.n=n[i];m.count=n[i];m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}this.chunks.set(ci,G);}
 update(dist,back,ahead,all){const c0=Math.floor((dist-Math.min(back,700))/L),c1=Math.floor((dist+Math.min(ahead,700))/L);for(const[c,G]of this.chunks)if(c<c0||c>c1){G.visible=false;this.free.push(G);this.chunks.delete(c);}
  for(let c=c0;c<=c1;c++)if(!this.chunks.has(c)){this.fill(c);if(!all)break;}for(const[c,G]of this.chunks){const z0=G.position.z=dist-c*L,d=Math.max(0,z0-L>0?z0-L:-z0)-30;/* nearest camera distance, with margin */
   if(!G.userData.sz||G.userData.ci!==c){G.userData.ci=c;const S=G.userData.sz=[0,1,2,3,4,5].map(()=>[]);for(const q of G.userData.list)S[q[3]].push(q[2]);}
   for(let i=0;i<6;i++){const m=G.userData.m[i];if(i<3){m.castShadow=d<230;continue;}m.castShadow=d<110;const lim=d<55?0:d/fadeRock.value,S=G.userData.sz[i];let k=S.length;while(k>0&&S[k-1]<lim)k--;m.count=k;m.visible=k>0;}}}
 // hide every stone for which test(x,s,size) is true (restored when the world is rebuilt)
 clear(test){const z=new THREE.Matrix4().makeScale(0,0,0);for(const G of this.chunks.values()){for(const[x,s,sz,k,i]of G.userData.list)if(test(x,s,sz)){G.userData.m[k].setMatrixAt(i,z);G.userData.m[k].instanceMatrix.needsUpdate=true;}}}
 reset(seed){this.seed=seed;for(const G of this.chunks.values())G.userData.sz=null;for(const G of this.chunks.values()){G.visible=false;this.free.push(G);}this.chunks.clear();}
}

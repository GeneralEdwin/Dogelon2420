// Gates: a lower and an upper structure around a gap. Each prefab is modelled around y=0 at its lip,
// so a gate is just two prefabs placed at the gap edges, and colliders are exact side profiles (z,y).
import * as THREE from 'three';
import {Builder} from '../world/builder.js';
import {crag} from '../world/crags.js';
import {RNG,TAU,clamp,lerp,smooth} from '../core/util.js';
import {ZLEN} from '../world/terrain.js';
import {M,MG} from '../render/materials.js';
const D=46; // structure reach away from the gap
const lip=(B,s,w,d,c='cyan')=>{ // guidance lights around the opening
 for(const z of[-d/2,d/2])B.box(c,0,s*.22,z,w,.16,.12);for(const x of[-w/2,w/2]){B.box(c,x,s*.22,0,.12,.16,d);B.sph('white',x,s*.5,d/2,.16,{ws:8,hs:6});}};
const hover=(B,y,w=15,d=11)=>{ // antigrav carrier that justifies a hanging structure
 B.box('hull',-3,y+2.2,0,w+4,4.4,d,{r:1.1,seg:2});B.box('dark',-3,y,0,w+2,1.2,d-2,{r:.4});for(const x of[-w/2-3,w/2-3])for(const z of[-d/2+1,d/2-1]){B.cyl('dark',x,y-1.4,z,2,1.6,3.2,20);B.cyl('cyan',x,y-1.7,z,1.6,1.6,.4,18);}B.box('white',-3,y+2.6,d/2+.05,w*.6,.5,.2);B.box('hazard',-3,y+.9,d/2-.2,w,.6,.6);};
const decal=(B,r,y)=>B.add(new THREE.CylinderGeometry(r+.025,r+.025,2.5,24,1,true,-.72,1.44*1.16),'decal',{y,uv:null});
// grated service platform with kick plate and hand rails
const deck=(B,y,r0,r1)=>{const g=new THREE.RingGeometry(r0,r1,48,1);g.rotateX(-Math.PI/2);const u=g.clone();u.rotateX(Math.PI);B.add(g,'dark',{y:y+.06});B.add(u,'dark',{y:y-.06});B.tor('hazard',0,y,0,r1,.11,{ts:64,rs:6});for(const h of[.55,1.1])B.tor('steel',0,y+h,0,r1-.05,.035,{ts:64,rs:5});for(let k=0;k<20;k++){const a=k*TAU/20,c=Math.cos(a)*(r1-.05),s=Math.sin(a)*(r1-.05);B.beam('steel',[c,y,s],[c,y+1.12,s],.035);if(k%2)B.beam('dark',[c,y-.05,s],[Math.cos(a)*r0,y-1.1,Math.sin(a)*r0],.07);}};
const ladder=(B,y0,y1,r,a)=>{const x=Math.sin(a),z=Math.cos(a),tx=z,tz=-x,R=r+.42;for(const s of[-.24,.24])B.beam('steel',[x*R+tx*s,y0,z*R+tz*s],[x*R+tx*s,y1,z*R+tz*s],.035);for(let y=y0;y<y1;y+=.42)B.beam('steel',[x*R-tx*.24,y,z*R-tz*.24],[x*R+tx*.24,y,z*R+tz*.24],.022,{seg:5});for(let y=y0+2.2;y<y1;y+=1.3)B.push(x*(R+.36),y,z*(R+.36)).tor('hazard',0,0,0,.4,.025,{ts:18,rs:5}).pop();};
const K={
 comm:{zones:[0,2,4],hz:2.0,lo(B){lip(B,-1,5,4);B.box('hull',0,-.7,0,5,1.2,4,{r:.2});B.truss('steel',0,0,2,2.9,-1.3,-D,13,.13,{col:0xe9e4dc});B.cyl('dark',0,-D,0,.7,.6,D-1.5,14);B.dish(-3.1,-7,1.5,3,.9,-.6);B.dish(-3.5,-15,-1,4,1.1,-2);B.dish(2.3,-20,1.8,2.2,1.2,1.1);for(const y of[-5,-12,-19,-26])B.sph('red',2.2,y,2.2,.2,{ws:8,hs:6});for(let i=0;i<4;i++)B.box('paint',(i%2?1:-1)*1.9,-9-i*5,-1,1.2,2.4,1.6,{r:.15,col:0xcfc6ba});},
  hi(B){lip(B,1,5,4);B.box('hull',0,.7,0,5,1.2,4,{r:.2});B.truss('steel',0,0,2,2.6,1.3,26,7,.13,{col:0xe9e4dc});B.cyl('dark',0,1.4,0,.7,.7,25,14);B.dish(-3,9,1.4,2.7,1.2,-.6);B.dish(2.2,16,1.6,2,1.4,1);for(const y of[5,12,19])B.sph('red',2.1,y,2.1,.2,{ws:8,hs:6});hover(B,27);}},
 reactor:{zones:[1,3,4],hz:2.5,lo(B,c='cyan'){B.lathe('hull',[[3,-D],[3,-12],[2.4,-8],[2.5,-3],[1.9,-1],[1.2,0],[.05,0]],36);for(const y of[-2.2,-6,-10,-15,-21,-28]){B.tor('dark',0,y,0,y>-9?2.65:3.1,.42,{ts:40,rs:10});B.tor(c,0,y,0,y>-9?3.05:3.5,.09,{ts:40,rs:5});}for(let k=0;k<6;k++){const a=k*TAU/6;B.pipe('hull',[[Math.cos(a)*3.3,-D,Math.sin(a)*3.3],[Math.cos(a)*3.3,-14,Math.sin(a)*3.3],[Math.cos(a)*2.6,-9,Math.sin(a)*2.6]],.2,{n:12,col:0xc77a3a});}B.cyl(c,0,-.05,0,.9,.6,.22,20);B.tor(c,0,-.5,0,1.75,.12,{ts:32,rs:6});},
  hi(B){B.push(0,0,0,0,[1,-1,1]);K.reactor.lo(B,'violet');B.pop();}},
 // propellant depot: a liquid-oxygen tower below, a full tank being lifted onto it above
 depot:{zones:[1,3,4],hz:3.4,lo(B){const r=3;lip(B,-1,4.2,4.2);B.lathe('tank',[[r,-17],[r,-1.9],[2.86,-1.25],[2.45,-.72],[1.75,-.36],[.9,-.2],[.02,-.16]],56);B.cyl('dark',0,-.3,0,1.05,1.05,.3,28);for(let k=0;k<14;k++){const a=k*TAU/14;B.cyl('steel',Math.cos(a)*.9,-.02,Math.sin(a)*.9,.06,.06,.1,6);}
   for(const y of[-2.1,-9.4,-16.6]){B.tor('steel',0,y,0,r+.04,.13,{ts:64,rs:8});}decal(B,r,-5.6);
   deck(B,-9.7,r,4.5);deck(B,-17.2,r-.1,4.9);ladder(B,-17,-1.6,r,.72);
   B.lathe('inox',[[r-.2,-31],[r-.2,-18.2],[r-.5,-17.3]],48);for(const y of[-20,-24.5,-29])B.tor('dark',0,y,0,r-.12,.16,{ts:56});
   for(const[a,q,c]of[[-.75,.24,0xc9cdd2],[-1.05,.17,0xb5642f],[-1.3,.12,0xe0dcd2]]){const f=R=>[Math.sin(a)*R,Math.cos(a)*R];const[x,z]=f(r+.62),[x2,z2]=f(r-.35);B.pipe('hull',[[x,-D,z],[x,-26,z],[x,-14,z],[x,-3.4,z],[x*.93,-2.3,z*.93],[x2,-1.05,z2]],q,{n:40,seg:12,col:c,t:.3});for(const y of[-5,-12,-19,-27]){B.cyl('steel',x,y,z,q*1.75,q*1.75,.2,16);B.beam('dark',[x,y+.4,z],[Math.sin(a)*r,y+.4,Math.cos(a)*r],.07);}}
   {const x=-Math.sin(.75)*(r+.62),z=Math.cos(.75)*(r+.62);B.sph('dark',x,-7.4,z,.46,{ws:16});B.beam('dark',[x,-7.4,z],[x-.3,-7.4,z+.75],.07);B.push(x-.33,-7.4,z+.8,-.4);B.tor('red',0,0,0,.34,.035,{rx:0,ts:24});B.pop();}
   B.truss('steel',0,0,3,4.6,-31,-D,4,.2);B.cyl('conc',0,-D,0,1.6,1.6,D-31,24);},
  hi(B){const r=3;lip(B,1,4.2,4.2,'amber');B.lathe('inox',[[.02,.42],[.9,.46],[1.75,.62],[2.45,.98],[2.86,1.5],[r,2.15],[r,11.4],[2.86,12.1],[2.45,12.6],[1.75,12.95],[.02,13.15]],56);
   B.cyl('dark',0,.1,0,.62,.8,.5,28);B.tor('steel',0,.35,0,.85,.09,{ts:32});for(let k=0;k<4;k++){const a=k*TAU/4+.5;B.pipe('hull',[[Math.cos(a)*.7,.42,Math.sin(a)*.7],[Math.cos(a)*1.6,.32,Math.sin(a)*1.6],[Math.cos(a)*2.7,.95,Math.sin(a)*2.7],[Math.cos(a)*3.22,2.3,Math.sin(a)*3.22],[Math.cos(a)*3.22,4,Math.sin(a)*3.22]],.11,{n:28,seg:10,col:k%2?0xb5642f:0xd8d4cc});}
   for(const y of[2.4,7,11.2])B.tor('dark',0,y,0,r+.06,.17,{ts:64,rs:8});decal(B,r,5);
   // lifting cradle: four legs, base ring and shackles
   for(let k=0;k<4;k++){const a=k*TAU/4+TAU/8,c=Math.cos(a),s=Math.sin(a);B.beam('hazard',[c*3.34,2,s*3.34],[c*3.34,13.4,s*3.34],.17,{sq:1});B.sph('dark',c*3.34,13.6,s*3.34,.32,{ws:12});B.beam('steel',[c*3.34,13.6,s*3.34],[c*2.2,19.4,s*2.2],.09,{seg:8});B.box('white',c*3.52,2.1,s*3.52,.22,.3,.22);}
   B.tor('hazard',0,2.1,0,3.36,.16,{ts:64});B.tor('hazard',0,13.3,0,3.36,.16,{ts:64});B.cyl('dark',0,13.1,0,.8,.8,.7,20);B.box('dark',0,19.7,0,4.6,.7,4.6,{r:.2});B.cyl('dark',0,20,0,.7,.7,2.2,18);hover(B,22,13,10);}},
 rock:{zones:[0,0],hz:2.9,lo(B){B.add(crag({r:9,h:D,seed:4,tp:.33,curve:1.35,bed:3.1,cols:12,crown:.0015,cap:.006}),'cliff',{y:-D});},
  hi(B){B.add(crag({r:7.6,h:31,seed:11,tp:.40,curve:1.2,bed:2.9,cols:12,crown:.002,cap:.008}),'cliff',{y:31,rx:Math.PI});for(const x of[-5,5])for(const z of[-4,4])B.beam('steel',[x*.92,23,z*.92],[x,33,z],.16);B.tor('hull',-.2,23,0,6.7,.42,{ts:56,rs:10});B.tor('hazard',-.2,23.6,0,6.65,.2,{ts:56});hover(B,33,13,10);}},
 sat:{zones:[0,2,4],hz:2.6,lo(B){lip(B,-1,4.4,5,'amber');B.push(0,0,0);B.cyl('hull',0,-9,0,2.3,2.3,8.6,30);for(const y of[-1.4,-4.4,-8])B.tor('dark',0,y,0,2.33,.16,{ts:36});B.box('dark',0,-.35,0,4.2,.6,4.8,{r:.2});B.cyl('dark',0,-12,0,1.5,2.2,3,24);B.truss('steel',0,0,1.6,2.8,-12,-D,9,.15);B.push(-7,-6,0,0,1,.12,.1);B.box('solar',0,0,0,8,.16,4.4);for(let i=0;i<5;i++)B.box('hull',-4+i*2,0,0,.09,.24,4.5);B.pop();B.dish(-2.6,-16,1.6,2.6,1,-.5);for(let i=0;i<5;i++)B.sph('amber',2.35,-2.4-i*1.6,1,.13,{ws:6,hs:5});B.pop();},
  hi(B){lip(B,1,4.4,5,'red');B.box('dark',0,.4,0,4.2,.7,4.8,{r:.2});B.cyl('paint',0,.8,0,2.2,2.2,11,30,{col:0xe7e2da});for(const y of[2.4,6.4,11])B.tor('dark',0,y,0,2.24,.18,{ts:36});B.sph('hull',0,14.5,0,3.4,{ws:28});B.cyl('hull',0,17,0,1.9,1.9,14,26);for(const[s,b]of[[-1,.5],[1,-.1]]){B.beam('hull',[s*2,9,0],[s*4.4,9,0],.24);if(s<0)for(let k=0;k<3;k++){B.push(-7.2-k*6,9-k*k*.5,0,0,1,b*.4*k,-.1*k);B.box('solar',0,0,0,5.6,.14,5.4);for(let i=0;i<5;i++)B.box('hull',-2.6+i*1.3,0,0,.07,.2,5.5);B.pop();}else{B.push(5.2,8.6,0,.3,1,.3,-.7);B.box('solar',0,0,0,2.6,.14,4.6);B.pop();}}B.dish(-1.5,22,2,3.2,.7,-.4);hover(B,31,11,9);}},
 industry:{zones:[3,3,1],hz:2.9,lo(B){lip(B,-1,5.4,5.4,'amber');B.cyl('conc',0,-D,0,3.6,2.5,D-1,32,{col:0xc9ab95});B.cyl('dark',0,-1.4,0,2.75,2.75,1.3,32);for(const y of[-4,-9,-16,-24])B.tor('hazard',0,y,0,2.62+(-y)*.024,.3,{ts:32});for(let k=0;k<3;k++)B.pipe('hull',[[2.9+k*.1,-D,1.6-k*1.6],[2.9+k*.1,-7-k*3,1.6-k*1.6],[1.6,-5-k*3,1.2-k*1.2]],.3,{n:16,col:[0xc77a3a,0xbfc3c8,0x9e4a2c][k]});B.cyl('dark',0,-12,0,4.2,4.2,.3,24);for(let k=0;k<14;k++){const a=k*TAU/14;B.cyl('hazard',Math.cos(a)*4.1,-11.7,Math.sin(a)*4.1,.05,.05,1,5);}B.tor('hazard',0,-10.7,0,4.1,.06,{ts:32,rs:5});},
  hi(B){lip(B,1,5.4,5.4,'red');// ice-drill power head: geared chuck, finned motor, hydraulic rams
   B.lathe('inox',[[.05,.32],[1.5,.34],[2.35,.7],[2.62,1.25],[2.62,1.9]],48);B.tor('hazard',0,1.35,0,2.62,.17,{ts:56});for(let k=0;k<16;k++){const a=k*TAU/16;B.cyl('steel',Math.cos(a)*1.95,.36,Math.sin(a)*1.95,.11,.11,.16,6);}
   B.cyl('tank',0,1.9,0,2.3,2.3,5.4,48,{col:0xd9862e});for(let k=0;k<9;k++)B.tor('dark',0,2.5+k*.34,0,2.36,.085,{ts:56,rs:6});B.tor('steel',0,1.95,0,2.4,.13,{ts:56});B.tor('steel',0,7.3,0,2.4,.13,{ts:56});B.lathe('tank',[[2.3,7.3],[1.9,7.95],[1.1,8.3],[.8,8.4]],48,{col:0xd9862e});B.cyl('inox',0,8.3,0,.75,.75,8,28);
   for(const k of[0,1,2,3]){const a=k*TAU/4+TAU/8,c=Math.cos(a),q=Math.sin(a);B.cyl('steel',c*2.75,5.4,q*2.75,.17,.17,10.6,16);B.cyl('dark',c*2.75,3,q*2.75,.34,.34,4.2,18);B.box('dark',c*2.6,2.7,q*2.6,.8,.5,.8,{r:.1});}
   for(const x of[-.55,.55])B.pipe('dark',[[x,8,2.1],[x*1.6,10,2.9],[x*1.8,13,2.7],[x*2,16,2.2]],.1,{n:24,seg:8});B.box('hull',0,17,0,5.6,3,5.4,{r:.4});for(const x of[-1.9,1.9])for(const z of[-1.9,1.9])B.beam('dark',[x,18,z],[x,29,z],.16);B.box('hazard',-10,30.5,0,38,3,5);B.truss('steel',-25,0,2.6,3.4,29,-34,11,.24);B.box('facade',-6,33.6,0,7,4,5);for(let i=0;i<6;i++)B.box('white',-24+i*7,28.9,0,1.8,.2,.8);}},
 ring:{zones:[1,2,2,4],hz:2.2,ring:1,lo(B){B.cyl('conc',0,-D,0,2.6,1.7,D-3.6,24);B.box('dark',0,-3.6,0,4,1.4,4.4,{r:.3});B.tor('cyan',0,-5.4,0,2.1,.1,{ts:32,rs:5});},
  hi(B){B.box('dark',0,3.6,0,4,1.4,4.4,{r:.3});B.truss('steel',0,0,1.4,1.8,4.4,25,6,.16);B.cyl('dark',0,4,0,.55,.55,22,12);B.sph('red',0,12,2,.25);hover(B,26,12,9);}},
};
function ringMesh(R){const B=new Builder();B.tor('hull',0,0,0,R+1.3,1.15,{rx:0,ts:96,rs:18});for(let k=0;k<12;k++){const a=k*TAU/12+.13;B.push(Math.cos(a)*(R+1.3),Math.sin(a)*(R+1.3),0,0,1,0,a);B.box('dark',.1,0,0,2.7,1.5,2.9,{r:.25});B.box(k%3?'cyan':'amber',-1.28,0,0,.12,.9,1.5);B.pop();}for(const z of[-1,1])B.tor('cyan',0,0,z*.98,R+.5,.13,{rx:0,ts:96,rs:5});return B.build({cast:true});}
const gate=G=>{G.traverse(m=>{if(m.isMesh&&MG[m.material.name])m.material=MG[m.material.name];});return G;};
// side profile of what is really there: for each slice along the route, how far the mesh reaches toward the gap
const PZ=14,PB=.25,PN=2*PZ/PB,PW=.85;
function profile(root,up){const h=new Float32Array(PN).fill(up?-1e3:1e3);root.updateMatrixWorld(true);const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3();
 root.traverse(m=>{if(!m.isMesh||m.material.transparent)return;const p=m.geometry.attributes.position,ix=m.geometry.index,n=ix?ix.count:p.count;for(let t=0;t<n;t+=3){const k=j=>ix?ix.getX(t+j):t+j;A.fromBufferAttribute(p,k(0)).applyMatrix4(m.matrixWorld);B.fromBufferAttribute(p,k(1)).applyMatrix4(m.matrixWorld);C.fromBufferAttribute(p,k(2)).applyMatrix4(m.matrixWorld);
  if(Math.min(A.x,B.x,C.x)>PW||Math.max(A.x,B.x,C.x)<-PW||Math.min(Math.abs(A.y),Math.abs(B.y),Math.abs(C.y))>34)continue;const N=Math.min(60,Math.max(1,Math.ceil(Math.max(A.distanceTo(B),B.distanceTo(C),C.distanceTo(A))/.22)));
  for(let i=0;i<=N;i++)for(let j=0;j<=N-i;j++){const u=i/N,v=j/N,w=1-u-v,x=A.x*w+B.x*u+C.x*v;if(x>PW||x<-PW)continue;const q=Math.floor((A.z*w+B.z*u+C.z*v+PZ)/PB);if(q<0||q>=PN)continue;const y=A.y*w+B.y*u+C.y*v;h[q]=up?Math.max(h[q],y):Math.min(h[q],y);}}});return h;}
export class Obstacles{
 constructor(scene){this.scene=scene;this.pre={};this.prof={};this.pool={};this.on=[];this.mark=new Markers(scene);}
 build(k){const mk=f=>{const B=new Builder();f(B);return gate(B.build({cast:true}));};this.pre[k]={lo:mk(K[k].lo),hi:mk(K[k].hi)};this.prof[k]={lo:profile(this.pre[k].lo,true),hi:profile(this.pre[k].hi,false)};if(K[k].ring)this.pre[k].ring=gate(ringMesh(5));}
 static kinds=Object.keys(K);
 get(k,p){const id=k+p;const o=(this.pool[id]??=[]).pop()||this.pre[k][p].clone();o.userData.id=id;this.scene.add(o);return o;}
 reset(seed){for(const g of this.on)this.free(g);this.on=[];this.r=RNG(seed);this.next=92;this.i=0;this.lastS=undefined;this.lastY=15;this.lastK='';}
 free(g){for(const o of g.o){this.scene.remove(o);this.pool[o.userData.id].push(o);}}
 // difficulty eases in over the first ~40 gates
 spawn(coins){const r=this.r,i=this.i++,h=smooth(0,42,i),s=this.next;const z=Math.floor(s/ZLEN)%5;const opts=Object.keys(K).filter(k=>K[k].zones.includes(z)&&k!=this.lastK);const k=r.pick(opts.flatMap(o=>K[o].zones.filter(q=>q==z).map(()=>o)));this.lastK=k;
  const gap=lerp(12.8,9.1,h)+(k=='depot'?.8:0)+r.r(-.3,.5);const sp=lerp(23,35,smooth(0,60,i)),T=(s-(this.lastS??s-60)-K[k].hz*2-6)/sp;const max=Math.min(lerp(6.5,11,h),Math.max(3,T*7.2));let y=clamp(this.lastY+r.r(-max,max),6+gap/2,27-gap/2);if(Math.abs(y-this.lastY)<2.5)y=clamp(y+(y>15?-4:4),6+gap/2,27-gap/2);if(i==0)y=14;
  const mv=i>16&&r()<lerp(0,.45,smooth(16,60,i))?{a:r.r(1.4,3),w:r.r(.8,1.35),p:r()*6}:null;const lo=this.get(k,'lo'),hi=this.get(k,'hi');const o=[lo,hi];let ring;if(K[k].ring){ring=this.get(k,'ring');ring.scale.set(gap/10,gap/10,1);o.push(ring);}
  const g={s,k,y,y0:y,gap,mv,o,lo,hi,ring,hz:K[k].hz,passed:false,i};this.on.push(g);
  if(coins)coins.add(s,y,g); // one coin per gate, in the middle of the gap
  this.lastY=y;this.lastS=s;this.next=s+lerp(42,52,smooth(0,60,i))+r.r(-2,3);}
 update(dist,time,coins){while(this.next<dist+(this.view||1500))this.spawn(coins);for(let i=this.on.length-1;i>=0;i--){const g=this.on[i];if(g.s<dist-46){this.free(g);this.on.splice(i,1);continue;}if(g.mv)g.y=g.y0+Math.sin(time*g.mv.w+g.mv.p)*g.mv.a;const z=dist-g.s;g.lo.position.set(0,g.y-g.gap/2,z);g.hi.position.set(0,g.y+g.gap/2,z);if(g.ring){g.ring.position.set(0,g.y,z);g.ring.rotation.z=time*.35;}}this.mark.update(this.on,dist,time);}
 // circles: [{z,y,r}] hull samples relative to dist
 hit(dist,C){for(const g of this.on){const dz=dist-g.s;if(Math.abs(dz)>PZ+4)continue;for(const c of C){const z=c.z-dz;const top=g.y+g.gap/2,bot=g.y-g.gap/2;if(g.ring){const R=g.gap/2;const e=Math.max(0,Math.abs(z)-1.45);if(e<c.r&&Math.abs(c.y-g.y)>R-Math.sqrt(c.r*c.r-e*e))return{g,y:c.y};}
   const n0=Math.max(0,Math.floor((z-c.r+PZ)/PB)),n1=Math.min(PN-1,Math.floor((z+c.r+PZ)/PB)),lo=this.prof[g.k].lo,hi=this.prof[g.k].hi;for(let i=n0;i<=n1;i++){const e=Math.max(0,Math.abs((i+.5)*PB-PZ-z)-PB/2);if(e>=c.r)continue;const lim=Math.sqrt(c.r*c.r-e*e);if(c.y+lim>top+hi[i]+.04||c.y-lim<bot+lo[i]-.04)return{g,y:c.y};}}}return null;}
}
// Guidance light: every opening is outlined, brightest on the gate you must fly through next.
class Markers{
 constructor(scene){const mk=(g,m,n)=>{const q=new THREE.InstancedMesh(g,m,n);q.frustumCulled=false;q.count=0;scene.add(q);return q;};this.N=3;const c=new THREE.Color(1,1,1);
  this.bar=mk(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({fog:false}),this.N*6);this.bar.setColorAt(0,c);
  this.fill=mk(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 u;varying vec3 c;void main(){u=uv;c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;varying vec3 c;void main(){float a=pow(clamp(1.-u.y,0.,1.),2.2)*smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x);gl_FragColor=vec4(c*a,1.);}'}),this.N*2);this.fill.setColorAt(0,c);this.fill.renderOrder=7;this.o=new THREE.Object3D();this.c=c;}
 update(on,dist,time){let b=0,f=0,rank=0;const o=this.o,c=this.c;for(const g of on){const d=g.s-dist;if(d<-1||rank>=this.N)continue;const lv=[1,.5,.22][rank++]*smooth(-1,7,d);if(g.ring||g.y<-100||g.lo.position.y<-300)continue;
   const W=3.7,z=-d+g.hz+.25,t=Math.max(.13,d*.0026),H=g.gap/2;c.setRGB(.30*lv,1.75*lv,1.9*lv);const bar=(x,y,w,h)=>{o.position.set(x,y,z);o.scale.set(w,h,t);o.rotation.set(0,0,0);o.updateMatrix();this.bar.setMatrixAt(b,o.matrix);this.bar.setColorAt(b++,c);};
   for(const s of[1,-1]){bar(0,g.y+s*(H-t/2),W*2,t);for(const x of[-1,1])bar(x*(W-t/2),g.y+s*(H-.95),t,1.9);}
   c.multiplyScalar(.20);for(const s of[1,-1]){o.position.set(0,g.y+s*(H-.9),z);o.scale.set(W*2,1.8,1);o.rotation.set(0,0,s>0?Math.PI:0);o.updateMatrix();this.fill.setMatrixAt(f,o.matrix);this.fill.setColorAt(f++,c);}}
  this.bar.count=b;this.fill.count=f;for(const m of[this.bar,this.fill]){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}}
}
export class Coins{
 constructor(scene,geo,mat){this.N=64;this.m=new THREE.InstancedMesh(geo,mat,this.N);this.m.castShadow=true;this.m.frustumCulled=false;scene.add(this.m);this.on=[];this.fly=[];this.o=new THREE.Object3D();}
 reset(){this.on=[];this.fly=[];}
 add(s,y,g){if(this.on.length<this.N-8)this.on.push({s,y,g,p:s*.06});}
 update(dist,dt,time,py,got){let n=0;const o=this.o;for(let i=this.on.length-1;i>=0;i--){const c=this.on[i],z=dist-c.s;if(z>26){this.on.splice(i,1);continue;}const y=(c.g?c.g.y:c.y)+Math.sin(time*2+c.p)*.16;if(got&&Math.abs(z)<3.2&&Math.abs(y-py)<2.9){this.on.splice(i,1);this.fly.push({x:0,y,z,t:0});got(y,z);continue;}
   o.position.set(0,y,z);o.rotation.set(0,.5+Math.sin(time*1.5+c.p)*.95+time*.9,.0);o.scale.setScalar(1.02);o.updateMatrix();if(n<this.N)this.m.setMatrixAt(n++,o.matrix);}
  for(let i=this.fly.length-1;i>=0;i--){const c=this.fly[i];c.t+=dt*2.3;if(c.t>=1){this.fly.splice(i,1);continue;}o.position.set(c.x+c.t*.6,lerp(c.y,py+3.4,Math.min(1,c.t*1.5)),c.z*(1-c.t));o.rotation.set(0,c.t*22,0);const s=(1+Math.sin(Math.min(1,c.t*1.6)*Math.PI)*.2)*(1-smooth(.6,1,c.t));o.scale.setScalar(Math.max(.001,s));o.updateMatrix();if(n<this.N)this.m.setMatrixAt(n++,o.matrix);}
  this.m.count=n;this.m.instanceMatrix.needsUpdate=true;}
}

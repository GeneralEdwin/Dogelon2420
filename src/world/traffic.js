// Highway and maglev traffic. Cars follow the Intelligent Driver Model: every driver keeps a braking distance to
// whoever is ahead, slower trucks hold the outer lane, and overtaking needs a real gap in the lane next door.
import * as THREE from 'three';
import {mergeVertices,toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Builder} from './builder.js';
import {clamp,smooth} from '../core/util.js';
import {RAILX,ROADX,ROADY} from './terrain.js';
const PI=Math.PI;
// ---- models, nose toward -z, wheels on y=0
const body=(B,mat,out,w,{bev=.12,y0=.9,tum=0,taper=0,cr=.55,col=0xffffff}={})=>{const s=new THREE.Shape();out(s);let g=new THREE.ExtrudeGeometry(s,{depth:w-2*bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:2,curveSegments:6});g.translate(0,0,-(w-2*bev)/2);g.rotateY(-PI/2);g.deleteAttribute('uv');g.deleteAttribute('normal');
 const p=g.attributes.position;g.computeBoundingBox();const l=g.boundingBox.max.z;for(let i=0;i<p.count;i++){const y=p.getY(i),z=p.getZ(i);p.setX(i,p.getX(i)*(1-tum*Math.max(0,y-y0))*(1-taper*smooth(.55,1,Math.abs(z)/l)));}g=toCreasedNormals(mergeVertices(g,1e-3),cr);B.add(g,mat,{col});};
const under=(s,l,y,W,r)=>{s.moveTo(l,y);for(const z of[...W].sort((a,b)=>b-a)){s.lineTo(z+r,y);s.absarc(z,y,r,0,PI,false);}s.lineTo(-l,y);};
const wheels=(B,W,x,r,w=.26)=>{for(const z of W)for(const s of[-1,1]){B.cyl('dark',s*x,0,z,r,r,w,14,{rz:PI/2,y:r,col:0x55565a});B.cyl('steel',s*(x+w*.5),0,z,r*.62,r*.62,.03,12,{rz:PI/2,y:r,col:0x6d7076});}};
const bar=(B,m,x,y,z,w,ry=0)=>{const r=m=='lampw'?.08:.05;B.cyl(m,x,0,z,r,r,w,10,{rz:PI/2,ry,y});};
const V2=a=>a.map(p=>new THREE.Vector2(p[0],p[1]));
const TYPES=[
 {len:4.7,w:2,h:.46,make(B){const W=[-1.45,1.42];body(B,'car',s=>{under(s,2.33,.24,W,.42);s.splineThru(V2([[-2.36,.42],[-2.2,.62],[-1.3,.84],[-.4,.93],[.9,.96],[1.9,.93],[2.33,.8]]));s.lineTo(2.33,.24);},1.98,{taper:.12,y0:.5,tum:.12});body(B,'carglass',s=>{s.moveTo(1.95,.88);s.lineTo(-1.35,.8);s.splineThru(V2([[-.55,1.12],[.15,1.24],[.8,1.2],[1.95,.88]]));},1.6,{y0:.85,tum:.5,bev:.1});wheels(B,W,.86,.36);bar(B,'lampw',0,.6,-2.2,1.5);bar(B,'lampr',0,.84,2.27,1.72);}},
 {len:4.9,w:2.05,h:.46,make(B){const W=[-1.5,1.5];body(B,'car',s=>{under(s,2.42,.28,W,.45);s.splineThru(V2([[-2.45,.55],[-2.32,.84],[-1.5,1.0],[-.6,1.06],[1.6,1.08],[2.4,1.02]]));s.lineTo(2.42,.28);},2.04,{taper:.1,y0:.6,tum:.1});body(B,'carglass',s=>{s.moveTo(2.32,1.0);s.lineTo(-1.35,.96);s.splineThru(V2([[-.6,1.45],[.1,1.63],[1.2,1.64],[2.05,1.45],[2.32,1.0]]));},1.76,{y0:1,tum:.34,bev:.12});B.box('car',0,1.63,.75,1.12,.06,1.5,{r:.03});wheels(B,W,.89,.39);for(const s of[-1,1])bar(B,'lampw',s*.62,.76,-2.35,.5,s*-.12);bar(B,'lampr',0,1.0,2.36,1.8);}},
 {len:5.5,w:2.15,h:.5,make(B){const W=[-1.75,1.75];body(B,'car',s=>{under(s,2.7,.28,W,.45);s.splineThru(V2([[-2.72,.6],[-2.6,1.1],[-2.1,1.75],[-1.3,2.12],[0,2.24],[1.8,2.22],[2.55,2.05],[2.7,1.5]]));s.lineTo(2.7,.28);},2.12,{taper:.08,y0:1,tum:.09,bev:.2});B.box('carglass',0,1.55,.35,2.06,.62,3.5,{r:.12});B.push(0,1.5,-2.31,0,1,.64);B.box('carglass',0,0,0,1.66,1,.12,{r:.05});B.pop();wheels(B,W,.93,.4);bar(B,'lampw',0,.86,-2.66,1.5);bar(B,'lampr',0,1.25,2.68,1.7);}},
 ...[0,1,2].map(kind=>({len:kind==1?15.4:17.2,w:2.75,h:.75,truck:1,make(B){const L=kind==1?15.4:17.2,f=-L/2,W=[f+1.35,f+4.6,L/2-1.2,L/2-2.5,L/2-3.8];
  B.push(0,0,f);body(B,'car',s=>{s.moveTo(5.1,.42);s.lineTo(.1,.42);s.splineThru(V2([[.06,.95],[.28,1.5],[1.05,2.55],[1.9,3.35],[2.9,3.72],[4.2,3.8],[5.1,3.8]]));s.lineTo(5.1,.42);},2.62,{y0:1.4,tum:.045,taper:.05,bev:.25});B.push(0,2.36,.86,0,1,.66);B.box('carglass',0,0,0,2.2,1.5,.2,{r:.08});B.pop();for(const s of[-1,1]){B.box('carglass',s*1.23,2.3,2.15,.12,.85,1.3,{r:.05});bar(B,'lampw',s*.82,.98,.1,.7,s*-.25);}bar(B,'lampw',0,3.62,2.3,1.5);B.pop();
  B.box('dark',0,.72,f+4.8,2.1,.5,2.6);const a=f+5.45,b=L/2,c=(a+b)/2,l=b-a;
  if(kind==0){B.box('paint',0,2.42,c,2.62,2.95,l,{r:.14,seg:2});for(const s of[-1,1]){B.box('dark',s*1.27,.62,c+.3,.08,.72,l*.62);B.cyl('lampc',s*1.325,0,c,.035,.035,l-1,8,{rx:PI/2,y:1.12});}}
  else if(kind==1){B.push(0,2.25,c,0,1,PI/2);B.cyl('steel',0,-l/2+.7,0,1.28,1.28,l-1.4,32);B.sph('steel',0,l/2-.7,0,1.28,{sy:.52,ws:28,hs:14});B.sph('steel',0,-l/2+.7,0,1.28,{sy:.52,ws:28,hs:14});for(let k=0;k<4;k++)B.tor('dark',0,-l/2+1.3+k*(l-2.6)/3,0,1.29,.05,{ts:32,rs:5});B.pop();B.box('dark',0,.86,c,1.9,.24,l);B.box('hazard',0,1.05,b-.1,2.4,.3,.1);}
  else{B.box('dark',0,.95,c,2.5,.28,l);const q=(l-.3)/2;for(const s of[-1,1]){B.box('paint',0,2.42,c+s*(q/2+.06),2.5,2.62,q-.05,{r:.06});for(let k=0;k<8;k++)for(const e of[-1,1])B.box('dark',e*1.26,2.42,c+s*(q/2+.06)-q*.42+k*q*.12,.03,2.2,.1);}}
  wheels(B,W,1.13,.52,.38);for(const s of[-1,1])bar(B,'lampr',s*.95,1.02,L/2+.02,.6);bar(B,'lampr',0,kind==1?1.02:3.72,L/2+.01,1);}})),
];
const CARC=['#e9e6df','#cfd3d6','#23262b','#8d1f17','#1d3f66','#c96a1c','#5d6166','#e0b23c','#2c5b52','#f4f2ee','#7a2f1c'],BOXC=['#ece7de','#b8452a','#3d6f86','#d6cbb9','#c98a2e','#e4e6e8','#5b6b5a'];
// right-hand traffic; x of lane centres relative to the road axis
const LANES=[{x:6.35,d:1,v:[23,28],truck:.5},{x:2.6,d:1,v:[31,39],truck:.05},{x:-2.6,d:-1,v:[31,38],truck:.05},{x:-6.35,d:-1,v:[23,28],truck:.5}];
const R=(a,b)=>a+Math.random()*(b-a);
export class Traffic{
 constructor(scene,P){this.all=[];const CAP=34;this.T=TYPES.map(t=>{const B=new Builder();t.make(B);B.push(0,.05,-t.len/2-7.2);const g=new THREE.PlaneGeometry(t.w*2.3,14);g.rotateX(-PI/2);B.add(g,'pool',{uv:null});B.pop();const G=B.build({cast:true});const ms=G.children.map(c=>{const m=new THREE.InstancedMesh(c.geometry,c.material,CAP);m.castShadow=c.castShadow&&c.material.name!='pool';m.receiveShadow=c.receiveShadow;m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(['car','paint'].includes(c.material.name)){m.setColorAt(0,new THREE.Color(1,1,1));m.instanceColor.setUsage(THREE.DynamicDrawUsage);}if(c.material.name=='pool')m.renderOrder=2;scene.add(m);return m;});return{...t,ms,n:0,cap:CAP};});
  this.m=new THREE.Matrix4();this.z=new THREE.Matrix4();this.trains=[];for(const d of[1,-1])for(let i=0;i<2;i++){const m=P.train[0].clone();m.traverse(o=>o.frustumCulled=true);scene.add(m);this.trains.push({m,d,s:d*i*1050+(d>0?180:640)});}this.dist=0;this.reset();}
 reset(){this.all.length=0;this.fresh=true;}
 car(i,q,v){const L=LANES[i],tk=Math.random()<L.truck,t=tk?3+Math.floor(R(0,3)):Math.floor(R(0,3));if(this.all.reduce((a,c)=>a+(c.t==t),0)>=this.T[t].cap)return null;const T=this.T[t],v0=T.truck?R(22,25.5):R(...L.v);const c={t,len:T.len,truck:T.truck,lane:i,from:-1,q,v:v??v0,v0,x:L.x,a:0,p:0,th:R(0,.8),c1:new THREE.Color(CARC[Math.floor(R(0,CARC.length))]),c2:new THREE.Color(BOXC[Math.floor(R(0,BOXC.length))]),hw:R(1.1,1.7),grow:1};this.all.push(c);return c;}
 lane(i){return this.all.filter(c=>c.lane==i||c.from==i).sort((a,b)=>a.q-b.q);}
 static idm(c,lead,gap){const v0=c.v0;let a=1.6*(1-Math.pow(c.v/v0,4));if(lead){const s=3.2+c.v*c.hw+c.v*(c.v-lead.v)/(2*Math.sqrt(1.6*2.4));a-=1.6*Math.pow(Math.max(s,2)/Math.max(gap,.4),2);}return clamp(a,-7.5,1.6);}
 static gap(a,b){return b.q-a.q-(a.len+b.len)/2;}
 step(dt,lo,hi,sp){const G=Traffic.gap,I=Traffic.idm;const ls=LANES.map((_,i)=>this.lane(i));for(const c of this.all)c.a=9;
  for(const l of ls)for(let k=0;k<l.length;k++){const c=l[k],n=l[k+1];c.a=Math.min(c.a,I(c,n,n?G(c,n):1e3));}
  // overtake on the inside lane, move back out when it is clear
  for(const c of this.all){c.th-=dt;if(c.from>=0||c.th>0)continue;c.th=R(.6,1.4);const o=[1,0,3,2][c.lane],inner=o==1||o==2;if(c.truck&&inner&&Math.random()<.8)continue;const l=this.lane(o);let n=null,b=null;for(const q of l){if(q.q>=c.q){n=q;break;}b=q;}
   const gn=n?G(c,n):1e3,gb=b?G(b,c):1e3;if(gn<7+c.v*.5||gb<7+Math.max(0,b?b.v-c.v:0)*3.2+c.v*.35)continue;const an=I(c,n,gn),ab=b?I(b,c,gb):0;if(ab<-1.6)continue;if(inner?(an-c.a>.45&&c.v<c.v0*.95):(an>-.05&&gn>60&&Math.random()<.35)){c.from=c.lane;c.lane=o;c.p=0;}}
  for(const c of this.all){c.v=Math.max(0,c.v+c.a*dt);c.q+=c.v*dt;if(c.from>=0){c.p+=dt/3.4;const a=LANES[c.from].x,b=LANES[c.lane].x,f=clamp(c.p),e=f*f*(3-2*f);c.x=a+(b-a)*e;c.dx=(b-a)*6*f*(1-f)/3.4;if(c.p>=1){c.from=-1;c.dx=0;}}else c.x=LANES[c.lane].x;}
  // hard guarantee: bumpers never overlap
  for(let i=0;i<4;i++){const l=this.lane(i);for(let k=l.length-2;k>=0;k--){const g=G(l[k],l[k+1]);if(g<1.5){l[k].q-=1.5-g;l[k].v=Math.min(l[k].v,l[k+1].v);}}}
  // vehicles enter and leave only at the far ends of the window
  for(let k=this.all.length-1;k>=0;k--){const c=this.all[k],s=c.q*LANES[c.lane].d;if(s<lo-12||s>hi+12)this.all.splice(k,1);}
  LANES.forEach((L,i)=>{const l=this.lane(i);L.need??=R(25,60);const a=L.d>0?lo:-hi,b=L.d>0?hi:-lo; // travel coordinate: enters at a, leaves at b
   const f=l[0],e=l[l.length-1];const roll=()=>L.need=Math.random()<.55?R(24,48):R(60,130);if(!f||f.q-f.len/2-a>L.need+9){const c=this.car(i,a);if(c){const rel=L.d>0?c.v0-sp:99;if(rel<1)this.all.pop();else{if(f)c.v=Math.min(c.v0,f.v+3);roll();}}}
   if(L.d>0&&e&&b-e.q-e.len/2>L.need+9){const c=this.car(i,b);if(c){if(c.v0>sp-1)this.all.pop();else roll();}}});}
 seed(lo,hi){LANES.forEach((L,i)=>{let s=lo+R(0,30);while(s<hi){const c=this.car(i,0);if(!c)break;s+=c.len/2;c.q=s*L.d;c.v=Math.min(c.v0,L.v[0]+2);s+=c.len/2+(Math.random()<.55?R(24,48):R(55,120));}});}
 update(dist,dt,behind){const lo=dist-(behind?950:170),hi=dist+(behind?170:950);const sp=dt>0?clamp((dist-this.dist)/dt,0,60):30;if(Math.abs(dist-this.dist)>60||this.fresh){this.fresh=false;this.all.length=0;this.seed(lo,hi);}this.dist=dist;
  for(let t=dt;t>1e-5;t-=1/30)this.step(Math.min(t,1/30),lo,hi,sp);
  for(const T of this.T)T.n=0;const e=this.m.elements,z=this.z;for(const c of this.all){const T=this.T[c.t],k=T.n;if(k>=T.cap)continue;T.n++;const d=LANES[c.lane].d,s=c.q*d,Z=dist-s,X=ROADX+c.x;const yaw=(d>0?0:PI)-Math.atan2((c.dx||0)*1,Math.max(8,c.v))*d,g=smooth(970,880,Math.abs(Z)),C=Math.cos(yaw)*g,S=Math.sin(yaw)*g;e[0]=C;e[1]=0;e[2]=-S;e[3]=0;e[4]=0;e[5]=g;e[6]=0;e[7]=0;e[8]=S;e[9]=0;e[10]=C;e[11]=0;e[12]=X;e[13]=ROADY;e[14]=Z;e[15]=1;
   for(const m of T.ms){const nm=m.material.name;if(nm=='pool'&&Math.abs(Z)>330)m.setMatrixAt(k,z.makeScale(0,0,0));else m.setMatrixAt(k,this.m);if(m.instanceColor)m.setColorAt(k,nm=='car'?c.c1:c.c2);}}
  for(const T of this.T)for(const m of T.ms){m.count=T.n;m.visible=T.n>0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
  // maglevs: one direction per track, all at the same speed and a kilometre apart, so they can never meet
  const a=behind?-1700:-420,W=2100;for(const t of this.trains){t.s+=t.d*82*dt;t.s=dist+a+(((t.s-dist-a)%W)+W)%W;const x=RAILX+t.d*3.7;t.m.position.set(x,15.35,dist-t.s);t.m.visible=true;}}
}

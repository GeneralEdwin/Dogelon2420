// Layered sandstone buttes: hard ledges over recessed soft beds, vertical joint sets splitting the
// walls into columns, a broken crown, and a talus apron with fallen blocks.
import * as THREE from 'three';
import {toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Builder} from './builder.js';
import {stone} from './rocks.js';
import {RNG,TAU,clamp,lerp,smooth,fbm,noise} from '../core/util.js';
import {M} from '../render/materials.js';
function finish(P,A,I){let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(A,3));g.setIndex(I);g=toCreasedNormals(g,.62);g.userData.vc=g.attributes.color.array;return g;}
const grid=(nu,nv,I)=>{for(let j=0;j<nv-1;j++)for(let i=0;i<nu-1;i++){const a=j*nu+i,b=a+nu;I.push(a,b,a+1,a+1,b,b+1);}};
export function crag({r=14,h=50,seed=1,tp=.72,curve=1.2,bed=4,cols=17,crown=.14,ex=1,ez=1,lean=0,per=6,cap=.028}={}){const R=RNG(seed*131+7);
 const pl=[];const np=R.i(6,8);for(let k=0;k<np;k++)pl.push([(k+R.r(-.3,.3))/np*TAU,R.r(.74,1)]);
 // beds, each with its own set-back and slightly shifted joint planes
 const L=[];for(let y=0,hard=true;y<h;hard=!hard){const t=bed*(hard?.35+Math.pow(R(),1.7)*3.1:R.r(.12,.6));L.push({a:y,b:Math.min(h,y+t),hard,o:hard?R.r(-.02,.03):-R.r(.012,.085),j:pl.map(()=>R.r(-.05,.05))});y+=t;}
 const C=[];{let s=0;const w=Array.from({length:cols},()=>R.r(.45,1.6));const S=w.reduce((a,b)=>a+b);for(const q of w){C.push({a:s/S*TAU,b:(s+q)/S*TAU,o:R.r(-.055,.05),top:h*(1-Math.pow(R(),1.6)*crown),d:R.r(.35,1.2)});s+=q;}}
 const U=[];C.forEach((c,j)=>{for(const f of[0,.07,.2,.4,.62,.82,.93])U.push([lerp(c.a,c.b,f),j,Math.min(f,1-f)]);});U.push([TAU,0,0]);const nu=U.length;
 const V=[];for(const[i,l]of L.entries()){const n=Math.max(1,Math.round((l.b-l.a)/1.5));for(let k=0;k<=n;k++)V.push([lerp(l.a,l.b,k/n),i,Math.min(k,n-k)==0]);}
 const P=[],A=[],I=[];let last;const taper=y=>tp+(1-tp)*Math.pow(1-y/h,curve);
 for(const[y,li,edge]of V){const l=L[li],yy=(l.a+l.b)*.5,k=taper(lerp(y,yy,.6));last=[];for(const[th,ci,e]of U){const c=C[ci%cols];const Y=Math.min(y,c.top);let m=1.22;pl.forEach((q,n)=>{const cs=Math.cos(th-q[0]);if(cs>.2)m=Math.min(m,(q[1]+l.j[n])/cs);});
   const u=th/TAU*per*4,n1=fbm(u,Y*.09+seed*3,4,per*4)-0,n2=noise(u*4,Y*.55+seed,per*16);const joint=e==0?1:e<.08?.18:0;const hs=noise(ci*3.7+.5,li*2.3+seed+.5),split=hs*.05-(hs<-.22?.10:0);/* some blocks have already fallen out */
   let q=k*(m*(1+l.o+c.o+split)+n1*.17)*r-joint*c.d*.075*r*(l.hard?1:.5)+n2*r*.018-(edge&&l.hard?.012*r:0);if(l.hard&&!edge)q+=noise(u*2,Y*1.7,per*8)*.012*r;
   const dx=lean*Y;P.push(Math.cos(th)*q*ex+dx,Y,Math.sin(th)*q*ez);const ao=clamp(1+(l.hard?0:l.o*2.6)-joint*.5+(l.hard&&y-l.a<.8&&li?-.18:0),.32,1);A.push(ao,ao,ao);last.push([q,Y,th]);}}
 const top=last;for(const f of[.86,.62,.34,0])for(const[q,Y,th]of top){const z=lerp(h*(1-crown*.32),Y,smooth(.25,1,f))+noise(Math.cos(th)*f*3+seed,Math.sin(th)*f*3)*cap*h*(f<1?1:0);P.push(Math.cos(th)*q*f*ex+lean*h,z,Math.sin(th)*q*f*ez);A.push(1,1,1);}
 grid(nu,V.length+4,I);return finish(P,A,I);}
// loose debris at the angle of repose, thrown out in fans below the joints
// distance from the middle of the group to its outer wall in direction th
const wall=(T,th)=>{const c=Math.cos(th),s=Math.sin(th);let m=3;for(const[x,z,o]of T){const a=(c/(o.ex||1))**2+(s/(o.ez||1))**2,b=(x*c/(o.ex||1)**2+z*s/(o.ez||1)**2),d=(x/(o.ex||1))**2+(z/(o.ez||1))**2-o.r*o.r,q=b*b-a*d;if(q>0)m=Math.max(m,(b+Math.sqrt(q))/a);}return m;};
const apron=(T,h,seed)=>{const W=[];for(let i=0;i<96;i++){let a=0;for(let k=-4;k<5;k++)a+=wall(T,(i+k)/96*TAU);W.push(a/9);}const rim=u=>{u=((u%1)+1)%1*96;const a=Math.floor(u);return lerp(W[a%96],W[(a+1)%96],u-a);};
 // q: 0 at the wall, 1 at the toe
 return(th,q)=>{const u=((th/TAU%1)+1)%1*24,fan=noise(u*.5,seed,12)*.6+fbm(u,seed+3,3,24)*.5,w=rim(th/TAU);return[w*.84+q*h*(1.75+fan*.8),h*(1+fan*.55)*Math.pow(1-q,1.25)-q*q*7+fbm(u*2,q*7+seed,3,48)*1.6*(1-q*.4)];};};
// loose debris at the angle of repose, thrown out in fans below the joints
function talus(ap){const P=[],A=[],I=[],nu=97,nv=15;for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const th=TAU-i/(nu-1)*TAU,[R,y]=ap(th,j/(nv-1));P.push(Math.cos(th)*R,y,Math.sin(th)*R);A.push(.93,.93,.93);}grid(nu,nv,I);return finish(P,A,I);}
let blocks;
const block=(B,i,o)=>{blocks??=[31,32,33,34].map(s=>stone(s,2));const g=blocks[i%4].clone();g.userData={vc:blocks[i%4].attributes.color.array};B.add(g,'cliff',o);};
const FORMS=[ // towers: [x,z,options]
 {t:[[0,0,{r:13,h:62,tp:.62,bed:4.6,cols:17}],[-13,5,{r:7.5,h:38,tp:.66,bed:3.8,cols:12,crown:.25}],[12,-6,{r:6.4,h:27,tp:.7,bed:3.3,cols:11,crown:.3}]],a:11},
 {t:[[0,0,{r:19,h:34,tp:.86,bed:4.2,cols:25,crown:.08,ex:1.15,ez:.85}],[-17,-7,{r:6,h:22,tp:.6,bed:3,cols:10,crown:.3}]],a:9.5},
 {t:[[-8,0,{r:8.4,h:55,tp:.5,bed:4,cols:13,crown:.2,lean:.02}],[7,3,{r:9.4,h:43,tp:.58,bed:4.4,cols:14,crown:.2,lean:-.015}],[1,-10,{r:6,h:29,tp:.55,bed:3.2,cols:10,crown:.35}]],a:10},
 {t:[[0,0,{r:11,h:46,tp:.7,bed:3.6,cols:16,crown:.12,ex:1.7,ez:.62}],[15,1,{r:5.5,h:33,tp:.6,bed:3.4,cols:10,crown:.3}]],a:9.5}];
export function formation(i){const f=FORMS[i%FORMS.length],B=new Builder(),R=RNG(i*17+3);f.t.forEach(([x,z,o],k)=>B.add(crag({...o,seed:i*9+k+2}),'cliff',{x,y:0,z}));const ap=apron(f.t,f.a,i*5+2);B.add(talus(ap),'scree',{y:5});
 for(let k=0;k<40;k++){const th=R()*TAU,[q,y]=ap(th,.12+Math.pow(R(),.8)*.85),s=.45+Math.pow(R(),3)*3.2;block(B,k,{x:Math.cos(th)*q,y:5+y+s*.1,z:Math.sin(th)*q,sx:s,sy:s,sz:s,ry:R()*TAU,rx:R.r(-.4,.4)});}
 return B.build({cast:true});}

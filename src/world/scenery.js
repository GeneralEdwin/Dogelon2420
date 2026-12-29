import {fadeAll} from '../render/materials.js';
import * as THREE from 'three';
import {RNG,clamp,lerp,noise,TAU,hash,smooth} from '../core/util.js';
import {height,ZLEN,RAILX,ROADX} from './terrain.js';
import {Rocks} from './rocks.js';import {Traffic} from './traffic.js';
import {M,TX,winLevel} from '../render/materials.js';
const L=130,AHEAD=12;
// kind, chance per chunk, x range (negative = the side the camera looks at), extra lift
const R=(k,p,x0,x1,o={})=>({k,p,x0,x1,...o});
const LAY=[ // both sides of the route; buildings only ever appear inside domes
 [R('spire',.75,-55,-140),R('spire',.75,55,140),R('spire',.6,-180,-420,{s:[1.4,2.6]}),R('spire',.5,180,420,{s:[1.4,2.4]}),R('dome',.3,-330,-520),R('dome',.25,300,480),R('port',.22,-120,-190)],
 [R('dome',.85,-150,-190),R('dome',.85,150,190),R('mega',.45,-440,-600),R('mega',.4,440,600),R('port',.4,-95,-130),R('port',.3,110,150),R('dome',.4,-360,-480),R('dome',.4,360,480)],
 [R('spire',.35,-55,-120,{s:[.5,.8]}),R('spire',.35,55,120,{s:[.5,.8]}),R('dome',.2,-240,-420),R('dome',.2,240,420),R('port',.25,110,170)],
 [R('forge',.8,-150,-190),R('forge',.7,150,190),R('port',.55,-110,-170),R('port',.45,110,170),R('mine',.4,-90,-140),R('mine',.35,95,150),R('forge',.5,-350,-480),R('forge',.5,350,480)],
 [R('mega',.8,-225,-250),R('mega',.8,225,250),R('dome',.7,-150,-190),R('dome',.7,150,190),R('port',.45,-95,-140),R('port',.45,100,150),R('mega',.55,-560,-720),R('mega',.55,560,720)],
];
const RAD={dome:100,mega:182,port:48,forge:98,mine:62,spire:40,rocks:34};
const LEFT=54,RIGHT=53; // nothing solid may stand inside the rail or road corridor
export class Scenery{
 constructor(scene,P){this.scene=scene;this.P=P;this.pool={};this.chunks=new Map();this.seed=1;this.back=300;this.ahead=1560;
  this.rocks=new Rocks(scene);this.traffic=new Traffic(scene,P);
  // rail and road are one repeating 65 m section, drawn as a single instanced strip that slides along
  this.strip=new THREE.Group();const n=36,m4=new THREE.Matrix4();for(const[k,x]of[['rail',RAILX],['road',ROADX]])for(const c of P[k][0].children){const m=new THREE.InstancedMesh(c.geometry,c.material,n);for(let i=0;i<n;i++)m.setMatrixAt(i,m4.makeTranslation(x,0,-i*65));m.castShadow=c.castShadow;m.receiveShadow=c.receiveShadow;m.renderOrder=c.renderOrder;m.frustumCulled=false;this.strip.add(m);}scene.add(this.strip);}
 get(k,i){const id=k+i;const a=this.pool[id]??=[];const o=a.pop()||this.P[k][i].clone();o.userData.id=id;o.visible=true;this.scene.add(o);return o;}
 free(c){for(const o of c.items){o.visible=false;this.scene.remove(o);this.pool[o.userData.id].push(o);}}
 fill(ci){const r=RNG(Math.floor(hash(ci+7,this.seed)*1e9)),items=[],put=[];const s0=ci*L;const zf=Math.max(0,s0)/ZLEN;let zi=Math.floor(zf);if(zf-zi>.82&&r()<.6)zi++;const z=zi%5;
  const prev=[...(this.chunks.get(ci-1)?.put||[]),...(this.chunks.get(ci-2)?.put||[]),...(this.chunks.get(ci-3)?.put||[])];
  for(const q of LAY[z]){if(r()>q.p)continue;const v=r.i(0,this.P[q.k].length-1),sc=q.s?r.r(...q.s):r.r(.94,1.08),rad=RAD[q.k]*sc;
   const fp=this.P.foot[q.k][v]*sc;for(let t=0;t<12;t++){let x=r.r(q.x0,q.x1);const s=s0+r()*L,sg=Math.sign(x);x=sg*Math.max(Math.abs(x),fp+(sg<0?LEFT:RIGHT));
    if([...prev,...put].some(p=>Math.hypot(p.x-x,p.s-s)<Math.max((p.r+rad)*.92,p.f+fp+3)))continue;const big=q.k=='dome'||q.k=='mega'||q.k=='forge';let gy=-99;if(big){/* highest ground anywhere under the dome: hills must stay below its floor, never come up through the glass */let lo=99;const stp=fp/9;for(let i=-9;i<10;i++)for(let j=-9;j<10;j++){if(i*i+j*j>84)continue;const h=height(x+i*stp,s+j*stp);gy=Math.max(gy,h);lo=Math.min(lo,h);}if(gy-lo>75)continue;
    if([...prev,...put].some(p=>p.b&&Math.hypot(p.x-x,p.s-s)<p.f+fp+3+.32*Math.max(p.f,fp)*Math.min(1,Math.abs(p.y-gy)/90)))continue;}const o=this.get(q.k,v);const y=big?gy-.5:q.k=='spire'?height(x,s)-6:Math.max(height(x,s),height(x+rad*.6,s),height(x-rad*.6,s))+1;
    o.position.set(x,y,0);o.scale.setScalar(sc);o.rotation.y=q.k=='mine'||q.k=='factory'?r.r(-.5,.5):r()*TAU;o.userData.s=s;items.push(o);put.push({x,s,r:rad,f:fp,b:big,y:gy});break;}}
  this.chunks.set(ci,{items,put});}
 update(dist,dt,time,all){const c0=Math.floor((dist-this.back)/L),AH=Math.ceil((this.ahead+this.back)/L);for(const[c,v]of this.chunks)if(c<c0||c>=c0+AH+2){this.free(v);this.chunks.delete(c);}
  this.strip.position.z=dist-c0*L;const sn=Math.min(36,Math.ceil((dist-c0*L+Math.min(this.ahead,fadeAll.value+260))/65)+1);for(const m of this.strip.children)m.count=sn;
  let b=0;for(let c=c0;c<c0+AH+1;c++)if(!this.chunks.has(c)){this.fill(c);if(!all&&++b>0)break;}
  for(const v of this.chunks.values())for(const o of v.items){const u=o.userData;o.position.z=dist-u.s;o.visible=Math.hypot(o.position.x,o.position.z)<fadeAll.value+260;}
  this.ports=[];for(const v of this.chunks.values())for(const o of v.items)if(o.userData.id.startsWith('port'))this.ports.push(o);
  this.rocks.update(dist,this.back,this.ahead,all);this.traffic.update(dist,dt,this.back>this.ahead);}
 reset(seed){this.seed=seed;for(const v of this.chunks.values())this.free(v);this.chunks.clear();this.rocks.reset(seed);this.traffic.reset();}
}
// ---- airborne traffic: instanced lanes for the crowd, a few full-detail hero ships
export class Dust{
 constructor(scene){const n=2600,p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=Math.random();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
  this.u={t:{value:0},dist:{value:0},c:{value:new THREE.Color()},k:{value:1},px:{value:1},v:{value:0}};
  this.m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:this.u,vertexShader:'uniform float t,dist,px;varying float a;void main(){vec3 B=vec3(90.,46.,120.);vec3 p=position*B;p.x=mod(p.x+t*3.+sin(t*.7+position.z*20.)*1.5,B.x)-55.;p.y=mod(p.y+sin(t+position.x*30.)*.8,B.y)-1.;p.z=mod(p.z+dist,B.z)-105.;vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;float s=px*.05*(.5+position.x)/max(.1,-q.z);gl_PointSize=clamp(s,1.,9.);a=smoothstep(1.5,8.,-q.z)*min(1.,s)*(.35+.65*position.y);}',fragmentShader:'uniform vec3 c;uniform float k;varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(c*1.25,smoothstep(.5,.1,r)*a*k);}'}));this.m.frustumCulled=false;this.m.renderOrder=6;scene.add(this.m);
  const sm=this.sm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,uniforms:{nz:{value:TX.noise},t:this.u.t,dist:this.u.dist,c:this.u.c,k:{value:0}},vertexShader:'attribute float id;varying vec2 u;varying float i,d;void main(){u=uv;i=id;vec4 p=viewMatrix*modelMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'uniform sampler2D nz;uniform float t,dist,k;uniform vec3 c;varying vec2 u;varying float i,d;void main(){vec2 q=vec2(u.x*2.2+t*.035*(1.+i*.12)+i*.37,u.y*.55-t*.008+i*.21);float n=texture2D(nz,q).r*.6+texture2D(nz,q*2.7+t*.02).r*.4;float a=smoothstep(.4,.74,n)*smoothstep(0.,.12,u.y)*smoothstep(1.,.35,u.y)*smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x);gl_FragColor=vec4(c*(.75+.6*n),a*k*.42*smoothstep(20.,60.,d));}'});
  const gs=[];const b=new THREE.BufferGeometry();const P=[],U=[],I=[],D=[];for(let i=0;i<7;i++){const z=-46-i*46,w=230+i*70,h=34+i*12,o=P.length/3;P.push(-w*.75,-3,z,w*.5,-3,z-30,w*.5,h,z-30,-w*.75,h,z);U.push(0,0,1,0,1,1,0,1);D.push(i,i,i,i);I.push(o,o+1,o+2,o,o+2,o+3);}b.setAttribute('position',new THREE.Float32BufferAttribute(P,3));b.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));b.setAttribute('id',new THREE.Float32BufferAttribute(D,1));b.setIndex(I);this.sheets=new THREE.Mesh(b,sm);this.sheets.frustumCulled=false;this.sheets.renderOrder=5;scene.add(this.sheets);
  const dg=new THREE.CylinderGeometry(13,2.2,90,28,30,true);this.dm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,uniforms:{nz:{value:TX.noise},t:this.u.t,c:this.u.c,k:{value:0}},vertexShader:'uniform float t;varying vec2 u;varying vec3 n,v;void main(){u=uv;vec3 p=position;float h=uv.y;p.x+=sin(h*4.+t*1.3)*5.*h;p.z+=cos(h*3.+t)*5.*h;vec4 q=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}',fragmentShader:'uniform sampler2D nz;uniform float t,k;uniform vec3 c;varying vec2 u;varying vec3 n,v;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),1.4);float q=texture2D(nz,vec2(u.x*2.-t*.55,u.y*1.4-t*.12+u.x)).r;gl_FragColor=vec4(c*1.1,f*smoothstep(.32,.7,q)*smoothstep(1.,.3,u.y)*k*.6);}'});
  this.dev=[0,1,2].map(i=>{const m=new THREE.Mesh(dg,this.dm);m.scale.setScalar(.8+i*.45);m.userData={x:[-95,-210,-330][i],s:260+i*420};m.renderOrder=4;scene.add(m);return m;});}
 update(dist,time,at,dt){this.u.t.value=time;this.u.dist.value=dist;this.u.c.value.copy(at.u.hor.value).lerp(new THREE.Color('#d98a54'),.3);this.u.k.value=lerp(.5,1,at.state.storm)*(1-at.state.night*.5);this.u.px.value=innerHeight;this.sm.uniforms.k.value=at.state.storm*.9;this.sheets.visible=at.state.storm>.02;
  const z=dist/ZLEN%5,k=Math.max(smooth(1.1,.8,z),smooth(1.9,2.1,z)*smooth(3.1,2.9,z));this.dm.uniforms.k.value=k;for(const m of this.dev){m.visible=k>.01;if(m.userData.s<dist-120)m.userData.s=dist+900;const x=m.userData.x+Math.sin(time*.13+m.userData.s)*30;m.position.set(x,height(x,m.userData.s)+42*m.scale.x,dist-m.userData.s);}}
}

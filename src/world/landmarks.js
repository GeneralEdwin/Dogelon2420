import * as THREE from 'three';
import {fbm,ridged,noise,smooth,clamp,lerp,TAU} from '../core/util.js';
import {TX} from '../render/materials.js';
function rockMat(scale,strata){const m=new THREE.MeshStandardMaterial({roughness:.95,metalness:0,envMapIntensity:.7});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{rC:{value:TX.rock.map},rN:{value:TX.rock.normal},nz:{value:TX.noise}});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wP,wN;').replace('#include <begin_vertex>','#include <begin_vertex>\nwP=position;wN=normal;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D rC,rN,nz;varying vec3 wP,wN;').replace('#include <map_fragment>',`vec3 N0=normalize(wN);float k1=${scale.toFixed(6)};
  vec3 rk=texture2D(rC,wP.xz*k1).rgb*.55+texture2D(rC,wP.xz*k1*5.3).rgb*.45; vec4 n=texture2D(nz,wP.xz*k1*.7); float st=smoothstep(.08,.35,1.-N0.y);
  float ban=.5+.5*sin(wP.y*${strata.toFixed(4)}+n.r*6.); vec3 dust=vec3(.52,.25,.14)*mix(.72,1.25,n.r); vec3 cl=rk*vec3(1.,.62,.48)*mix(.6,1.05,ban);
  diffuseColor.rgb=mix(dust,cl,st*.85+.15);`).replace('#include <normal_fragment_maps>',`{vec2 a=texture2D(rN,wP.xz*k1).xy*2.-1.,b=texture2D(rN,wP.xz*k1*5.3).xy*2.-1.;normal=normalize(normal+mat3(viewMatrix)*vec3(a.x+b.x,0.,-(a.y+b.y))*.6);}`);};return m;}
export class Landmarks{
 constructor(scene){
  // --- Olympus Mons: shield profile, basal escarpment, nested calderas, lava channels
  const A=420,R=150,g=new THREE.BufferGeometry(),P=new Float32Array((A+1)*(R+1)*3),I=[];const RAD=5200,HGT=1500;let k=0;
  const hf=(x,z)=>{const r=Math.hypot(x,z),a=Math.atan2(z,x);const ed=1+.07*fbm(Math.cos(a)*2.2+4,Math.sin(a)*2.2,4);const q=r/ed;
   let h=q<.86?.13+.87*Math.pow(1-q/.86,1.18):.13*smooth(.905,.86,q);
   const flow=ridged(Math.cos(a)*7+q*1.3,Math.sin(a)*7+q*1.3,4);h+=(flow-.45)*.045*smooth(.1,.3,q)*smooth(.93,.7,q);
   h+=fbm(x*9,z*9,5)*.03*smooth(.05,.2,q)*smooth(1.1,.8,q);
   const gul=ridged(Math.cos(a)*22,Math.sin(a)*22,3);h-=gul*.05*smooth(.8,.87,q)*smooth(.93,.88,q);
   const c=(cx,cz,cr,d)=>{const u=Math.hypot(x-cx,z-cz)/cr;return u<1.25?-d*smooth(1.04,.9,u):0;};
   h+=c(.0,.03,.13,.085)+c(.045,-.01,.062,.04)+c(-.05,.05,.05,.035);
   return h;};
  for(let j=0;j<=R;j++){const r=Math.pow(j/R,.9)*1.12;for(let i=0;i<=A;i++){const a=i/A*TAU,x=Math.cos(a)*r,z=Math.sin(a)*r;P[k++]=x*RAD;P[k++]=hf(x,z)*HGT-(r>1?(r-1)*600:0);P[k++]=z*RAD;}}
  for(let j=0;j<R;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+A+1;I.push(a,a+1,b,b,a+1,b+1);}
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
  this.oly=new THREE.Mesh(g,rockMat(.0011,.045));this.oly.frustumCulled=false;scene.add(this.oly);
  // orographic ice cloud hugging the summit
  const cm=this.cm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,uniforms:{nz:{value:TX.noise},t:{value:0},c:{value:new THREE.Color()}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform sampler2D nz;uniform float t;uniform vec3 c;varying vec2 u;void main(){float r=length(u);float n=texture2D(nz,u*.55+vec2(t*.002,0.)).r*.6+texture2D(nz,u*1.7-vec2(t*.004,.2)).r*.4;float a=smoothstep(.44,.72,n)*smoothstep(1.,.55,r)*smoothstep(.12,.34,r);gl_FragColor=vec4(c,a*.6);}'});
  this.cloud=new THREE.Mesh(new THREE.PlaneGeometry(6200,6200),cm);this.cloud.rotation.x=-Math.PI/2;this.cloud.renderOrder=1;scene.add(this.cloud);
  // --- horizon ranges
  const mk=(r0,r1,hmax,seed,N)=>{const W=640,D=26,p=new Float32Array((W+1)*(D+1)*3),ix=[];let q=0;for(let j=0;j<=D;j++)for(let i=0;i<=W;i++){const a=i/W*TAU,t=j/D,r=lerp(r0,r1,t);const cx=Math.cos(a),cz=Math.sin(a);const env=Math.sin(Math.PI*Math.pow(t,.8));const big=clamp(.35+fbm(cx*2+seed,cz*2,3)*1.3,.06,1);
    const m=ridged(cx*N+seed,cz*N+t*1.7,6);p[q++]=cx*r;p[q++]=-30+env*big*hmax*(m*1.25)+fbm(cx*40,cz*40+t*5,3)*30*env;p[q++]=cz*r;}
   for(let j=0;j<D;j++)for(let i=0;i<W;i++){const a=j*(W+1)+i,b=a+W+1;ix.push(a,a+1,b,b,a+1,b+1);}const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.BufferAttribute(p,3));e.setIndex(ix);e.computeVertexNormals();const n=e.attributes.normal;let up=0;for(let i=0;i<200;i++)up+=n.getY(i*37);if(up<0){ix.reverse();e.setIndex(ix);e.computeVertexNormals();}const o=new THREE.Mesh(e,rockMat(.003,.06));o.frustumCulled=false;scene.add(o);return o;};
  this.r1=mk(1750,2900,330,3,7);this.r2=mk(3000,4700,560,11,5);
  const n=g.attributes.normal;if(n.getY(A*20)<0){I.reverse();g.setIndex(I);g.computeVertexNormals();}}
 update(cam,dist,near,time,hor,az=-.36){ // near 0..1 : how strongly Olympus dominates
  const D=lerp(9000,6300,near),a=az;this.oly.position.set(cam.x+Math.sin(a)*D,-70,cam.z-Math.cos(a)*D);this.oly.scale.set(1,lerp(.95,1.6,near),1);this.oly.rotation.y=.6+dist*.000012;
  this.cloud.position.set(this.oly.position.x,this.oly.scale.y*1180,this.oly.position.z);this.cm.uniforms.t.value=time;this.cm.uniforms.c.value.copy(hor).lerp(new THREE.Color(1,.95,.92),.45);
  for(const[r,k]of[[this.r1,.00009],[this.r2,.00004]]){r.position.set(cam.x,0,cam.z);r.rotation.y=-dist*k;}}
}

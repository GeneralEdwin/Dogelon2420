// Starships that lift off and land vertically, with a lit exhaust plume and a standing smoke column.
import * as THREE from 'three';
import {RNG,clamp,lerp,smooth} from '../core/util.js';
import {Pool} from '../game/particles.js';
import {TX} from '../render/materials.js';
const T=82,PUFF=34;
export class Launches{
 constructor(scene,ship){const r=RNG(31);this.t=0;const mk=()=>{const m=ship.clone();scene.add(m);return m;};
  const pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:2,uniforms:{t:{value:0},nz:{value:TX.noise}},vertexShader:'varying vec2 u;varying vec3 n,v;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
   fragmentShader:'uniform sampler2D nz;uniform float t;varying vec2 u;varying vec3 n,v;void main(){float d=1.-u.y;float f=pow(clamp(abs(dot(normalize(n),normalize(v))),0.,1.),1.6);float q=texture2D(nz,vec2(u.x*2.,d*1.2-t*2.4)).r*.7+.5;vec3 c=mix(vec3(5.,3.6,2.2),vec3(2.6,.75,.14),smoothstep(0.,.55,d));gl_FragColor=vec4(c*f*q*clamp(1.-d,0.,1.)*smoothstep(1.,.75,d),1.);}'});this.pm=pm;
  const pg=new THREE.CylinderGeometry(3.6,7.5,58,28,10,true);pg.translate(0,-31,0);
  this.L=Array.from({length:7},()=>{const m=mk(),f=new THREE.Mesh(pg,pm);f.renderOrder=6;m.add(f);m.visible=false;return{m,f,ph:Array.from({length:PUFF},()=>[r()*6.28,r(),r()])};});
  this.sm=new Pool(scene,this.L.length*PUFF,1);this.sm.m.renderOrder=5;this.sm.u.fl.value=-200;}
 // one cycle: ignition and climb, away, then a propulsive landing back on the same pad
 alt(q){return q<38?Math.pow(Math.max(0,q-2.5),2)*1.35:Math.pow(Math.max(0,69-q),2)*1.55;}
 update(dist,dt,time,at,den,ports){for(const o of this.L)if(o.p&&!ports.includes(o.p)){o.p=null;o.m.visible=false;}for(const p of ports){if(this.L.some(o=>o.p===p))continue;const o=this.L.find(o=>!o.p);if(!o)break;o.p=p;const eta=(p.userData.s-dist-330)/27;o.t0=this.t+(eta>0?eta:-((p.userData.s*7.3)%80))-1.5;}
 this.t+=dt;this.pm.uniforms.t.value=time;const a=this.sm.a,b=this.sm.b,c=this.sm.c;let k=0;const u=this.sm.u;u.amb.value.copy(at.hemi.color).multiplyScalar(at.hemi.intensity*1.5).addScalar(.06);u.sun.value.copy(at.sun.color).multiplyScalar(at.sun.intensity*.36);const fc=at.u.hor.value;
  for(const o of this.L){if(!o.p)continue;const P=o.p,rel=dist-P.userData.s>-1e9?P.userData.s-dist:0;o.x=P.position.x;o.gy=P.position.y+4.2*P.scale.y;o.k=P.scale.y;const q=((this.t-o.t0)%T+T)%T,h=this.alt(q),up=q<38,burn=up?q>.4:q>53&&q<69.3;o.m.visible=h<1500;o.m.position.set(o.x,o.gy+3.4*o.k+h,-rel);o.m.scale.setScalar(o.k);o.f.visible=burn;const fl=.97+.03*Math.sin(time*9+o.x);o.f.scale.set(fl,clamp(.35+h/90,.35,1.25)*fl,fl);
   // smoke: puff i was left behind at time ti and has been expanding since
   const d0=Math.hypot(o.x,rel),fog=1-Math.exp(-den*d0*1.1);for(let i=0;i<PUFF;i++){const e=o.ph[i];let ti,y,age;if(up){ti=.4+Math.pow(i/PUFF,1.25)*20;}else{ti=54+i/PUFF*15.3;}y=this.alt(ti);age=q-ti;const life=up?17:12.5;if(age<0||age>life)continue;const f=age/life,gr=y<30?1-y/30:0,s=(5+age*2.1*(1-f*.35)+gr*age*2.6*(1-f*.4))*o.k;const j=k*4;
     a[j]=o.x+Math.cos(e[0])*(e[1]*4+gr*age*7*(1-f*.5))+age*1.1;a[j+1]=o.gy+Math.max(s*.35,y-3-s*.2+gr*e[2]*age*1.4);a[j+2]=-rel+Math.sin(e[0])*(e[1]*4+gr*age*7*(1-f*.5));a[j+3]=s;b[j]=f;b[j+1]=age<1.6?(1.6-age)*.8:0;b[j+2]=e[0]+age*.05;b[j+3]=e[1]*10;
     const w=.72+e[2]*.12;c[j]=lerp(w,fc.r*1.1,fog);c[j+1]=lerp(w*.93,fc.g*1.1,fog);c[j+2]=lerp(w*.87,fc.b*1.1,fog);c[j+3]=.62*Math.min(1,age*2.2)*Math.pow(1-f,1.2)*(1-fog*.75);k++;}}
  this.sm.commit(k);}
}

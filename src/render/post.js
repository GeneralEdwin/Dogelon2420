import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {SMAAPass} from 'three/examples/jsm/postprocessing/SMAAPass.js';
import {N8AOPass} from 'n8ao';
import {M,MG} from './materials.js';
const Grade={uniforms:{tDiffuse:{value:null},t:{value:0},exp:{value:1},tint:{value:new THREE.Vector3(1,1,1)},blur:{value:0},ctr:{value:new THREE.Vector2(.62,.52)},ca:{value:0},flash:{value:0},sat:{value:.95},asp:{value:1.7}},
 vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float t,exp,blur,ca,flash,sat,asp;uniform vec3 tint;uniform vec2 ctr;varying vec2 u;
 vec3 aces(vec3 x){mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);mat3 b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(b*x,0.,1.);}
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}
 void main(){vec2 d=u-ctr;float r=length(d*vec2(asp,1.));vec3 c=vec3(0.);
  if(blur>.002){float amt=blur*smoothstep(.45,1.25,r)*.055;float j=h(u*917.);for(int i=0;i<9;i++){float k=(float(i)+j)/9.;c+=min(texture2D(tDiffuse,u-d*amt*k).rgb,vec3(30.));}c/=9.;}else c=min(texture2D(tDiffuse,u).rgb,vec3(60.));
  vec2 q=(u-.5)*dot(u-.5,u-.5)*ca*8.;c.r=mix(c.r,texture2D(tDiffuse,u+q).r,.85);c.b=mix(c.b,texture2D(tDiffuse,u-q).b,.85);
  c*=exp*tint;c+=flash*vec3(1.,.72,.45);c=aces(c*1.15);
  float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),.22);c+=vec3(-.012,.002,.018)*(1.-smoothstep(0.,.45,l));
  float v=length((u-.5)*vec2(1.05,1.));c*=mix(1.,.62,smoothstep(.38,.86,v));
  c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(vec3(.0031308),c));c+=(h(u*vec2(1931.,1097.))-.5)*.007;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`};
export class Post{
 constructor(r,scene,cam){this.r=r;this.scene=scene;this.cam=cam;this.q=-1;}
 quality(q,w,h){this.q=q;this.c?.dispose();this.ao=null;const rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:q>=2?0:q?4:0});const c=this.c=new EffectComposer(this.r,rt);
  if(q>=2){const a=this.ao=new N8AOPass(this.scene,this.cam,w,h);a.configuration.aoRadius=3.2;a.configuration.distanceFalloff=1.2;a.configuration.intensity=2.4;a.configuration.halfRes=true;a.beautyRenderTarget.samples=4;a.configuration.gammaCorrection=false;a.configuration.color=new THREE.Color(.05,.018,.01);a.setQualityMode('Medium');c.addPass(a);}else c.addPass(new RenderPass(this.scene,this.cam));
  this.bloom=new UnrealBloomPass(new THREE.Vector2(w/2,h/2),.22,.55,1.7);{const h=this.bloom.materialHighPassFilter;h.fragmentShader=h.fragmentShader.replace('65504.0','7.0');if(!h.fragmentShader.includes('7.0'))console.warn('bloom guard not applied');}c.addPass(this.bloom);this.g=new ShaderPass(Grade);c.addPass(this.g);for(const m of[M.leaf,M.truss,MG.truss,M.pole]){m.alphaToCoverage=q>=1;m.needsUpdate=true;}if(q>=2)c.addPass(new SMAAPass());this.u=this.g.uniforms;}
 size(w,h,pr){this.c.setPixelRatio(pr);this.c.setSize(w,h);this.u.asp.value=w/h;}
 render(dt){this.c.render(dt);}
}

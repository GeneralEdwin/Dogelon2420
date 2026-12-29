import * as THREE from 'three';
import {lerp} from '../core/util.js';
export const SUN=new THREE.Vector3(.74,.42,-.38).normalize();
const V=v=>`vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`;
// Height-stratified dust haze replacing three's flat fog in every material.
const C=THREE.ShaderChunk;
C.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vFogView;\n#endif';
C.fog_vertex='#ifdef USE_FOG\nvFogView = mvPosition.xyz;\n#endif';
C.fog_pars_fragment=`#ifdef USE_FOG
uniform vec3 fogColor; uniform float fogDensity; varying vec3 vFogView;
float hazeAmount(out vec3 rd){ vec3 fv=vFogView*mat3(viewMatrix); float d=length(fv); rd=fv/max(d,1e-4);
 float t=rd.y*.011*d; float integ=abs(t)>1e-3?(1.-exp(-clamp(t,-8.,60.)))/t:1.;
 return 1.-exp(-fogDensity*d*(integ*exp(-.011*max(cameraPosition.y,0.))+.05)); }
vec3 hazeColor(vec3 rd){ float s=max(dot(rd,${V(SUN)}),0.); return fogColor*(1.+.55*pow(s,3.)+1.1*pow(s,14.)); }
#endif`;
C.fog_fragment='#ifdef USE_FOG\n{ vec3 frd; float ff=hazeAmount(frd); gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeColor(frd),ff); }\n#endif';

// three's default PCF rotates its samples with screen-space noise, which crawls while the world scrolls past. Fixed 4x4 grid instead, fading out at the map border.
{const c=C.shadowmap_pars_fragment,i=c.indexOf('float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;'),e=') * 0.2;',j=c.indexOf(e,i);if(i<0||j<0)console.warn('shadow filter not applied');else C.shadowmap_pars_fragment=c.slice(0,i)+'shadow=0.;for(int a=0;a<4;a++)for(int b=0;b<4;b++)shadow+=texture(shadowMap,vec3(shadowCoord.xy+(vec2(float(a),float(b))-1.5)*texelSize*1.7,shadowCoord.z));shadow*=.0625;vec2 eb=abs(shadowCoord.xy-.5);shadow=mix(shadow,1.,smoothstep(.43,.5,max(eb.x,eb.y)));'+c.slice(j+e.length);}
const AX=new THREE.Vector3(0,1,0).cross(SUN).normalize(),AY=SUN.clone().cross(AX);
const Z=(name,o)=>({name,...o});
export const ZONES=[
 Z('THE MARTIAN WILDERNESS',{sub:'Arcadia Planitia',top:'#6d5648',hor:'#d3a47c',den:.00135,sun:'#ffeed8',si:4.9,amb:.62,night:0,win:.8,exp:1.0,tint:[1.03,1,.95],storm:.12}),
 Z('THE COLONY',{sub:'New Elysium biodomes',top:'#40405f',hor:'#d99a76',den:.0012,sun:'#ffd9b4',si:4.3,amb:.6,night:.25,win:1.9,exp:1.02,tint:[1.04,.99,1],storm:.05}),
 Z('OLYMPUS MONS',{sub:'21,900 m above the plains',top:'#4c5470',hor:'#d4a88f',den:.00055,sun:'#fff0dc',si:5.2,amb:.7,night:.08,win:1,exp:1.0,tint:[1.02,1,1],storm:.03}),
 Z('THE INDUSTRIAL SECTOR',{sub:'Tharsis foundries',top:'#52301f',hor:'#b9703f',den:.0022,sun:'#ffb87e',si:3.6,amb:.6,night:.15,win:2.2,exp:1.04,tint:[1.08,.98,.88],storm:.5}),
 Z('THE ADVANCED CIVILIZATION',{sub:'Nova Arcadia, capital of Mars',top:'#070a18',hor:'#55304c',den:.00115,sun:'#a8b4ff',si:1.7,amb:.95,night:1,win:3.4,exp:1.16,tint:[.97,1,1.08],storm:0}),
];
const A=new THREE.Color(),B=new THREE.Color();
const skyFrag=`uniform vec3 top,hor,sunC; uniform float night,time,storm; uniform sampler2D nz; varying vec3 vD;
float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void main(){ vec3 d=normalize(vD); float h=max(d.y,0.); float s=max(dot(d,${V(SUN)}),0.);
 float g=exp(-h*5.2); vec3 c=mix(top,hor,g*.93+.07*exp(-h*30.));
 vec3 hz=hor*(1.+.55*pow(s,3.)+1.1*pow(s,14.)); c=mix(c,hz,exp(-h*13.));
 c+=sunC*(pow(s,40.)*.35+pow(s,350.)*1.4)*(1.-night*.7);
 c+=vec3(.25,.42,.75)*pow(s,24.)*.4*(1.-night*.8); // Mars' blue solar aureole
 c+=sunC*smoothstep(.99962,.9998,s)*42.*(1.-night*.82)*(1.-storm*.8);
 vec2 q=d.xz/(d.y+.16); float cl=texture2D(nz,q*.055+vec2(time*.0006,0.)).r*.65+texture2D(nz,q*vec2(.21,.13)-vec2(time*.001,0.)).r*.35;
 float cd=smoothstep(.5,.78,cl)*smoothstep(.02,.22,d.y)*.42; c=mix(c,hor*1.25+sunC*.12*pow(s,3.),cd*(1.-night*.6));
 vec3 sp=d*210.; vec3 ip=floor(sp); float r=h1(ip); vec3 f=fract(sp)-.5; float st=smoothstep(.34,.0,length(f))*step(.986,r)*(.4+.6*fract(r*713.));
 float mw=texture2D(nz,vec2(d.x*.8+d.y,d.z*.7-d.y*.6)).r; float band=exp(-pow(dot(d,normalize(vec3(.4,.55,.5)))*3.4,2.));
 c+=night*smoothstep(.03,.3,d.y)*(st*vec3(1.1,1.15,1.35)*2.2+band*(mw*mw)*vec3(.13,.11,.2)*.9);
 gl_FragColor=vec4(c,1.); }`;
export class Atmosphere{
 constructor(scene,renderer,noise){this.scene=scene;this.r=renderer;
  this.u={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunC:{value:new THREE.Color()},night:{value:0},time:{value:0},storm:{value:0},nz:{value:noise}};
  this.sky=new THREE.Mesh(new THREE.SphereGeometry(12500,48,24),new THREE.ShaderMaterial({uniforms:this.u,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p;}',fragmentShader:skyFrag,side:THREE.BackSide,depthWrite:false}));
  this.sky.frustumCulled=false;this.sky.renderOrder=-10;scene.add(this.sky);
  scene.fog=new THREE.FogExp2(0,.001);
  const L=this.sun=new THREE.DirectionalLight(0xffffff,4);L.castShadow=true;L.shadow.mapSize.set(2048,2048);Object.assign(L.shadow.camera,{left:-75,right:75,top:62,bottom:-62,near:10,far:420});L.shadow.bias=-.0004;L.shadow.normalBias=.06;L.shadow.radius=3;scene.add(L,L.target);
  this.hemi=new THREE.HemisphereLight(0xffffff,0x7a3a20,.5);scene.add(this.hemi);
  // sky bounce from behind the camera: keeps the shaded faces you fly toward readable
  this.fill=new THREE.DirectionalLight(0xffffff,.6);this.fill.position.set(-.55,.45,.8);scene.add(this.fill);
  // moons
  const mm=new THREE.MeshStandardMaterial({color:0x9a8a80,roughness:1,fog:false,emissive:0x1a1512});this.moons=[[230,-.52,.46,-.72,3],[95,.12,.62,-.78,5]].map(([s,x,y,z,sd])=>{const g=new THREE.IcosahedronGeometry(s,5),p=g.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=v.clone().normalize();const k=1+.12*Math.sin(n.x*3+sd)*Math.cos(n.y*2.4)+.05*Math.sin(n.z*9+sd)*Math.sin(n.x*8);p.setXYZ(i,v.x*k*1.15,v.y*k*.86,v.z*k);}g.computeVertexNormals();const m=new THREE.Mesh(g,mm);m.position.set(x,y,z).normalize().multiplyScalar(11000);scene.add(m);return m;});
  this.pm=new THREE.PMREMGenerator(renderer);this.envScene=new THREE.Scene();this.envSky=new THREE.Mesh(new THREE.SphereGeometry(50,32,16),this.sky.material);this.envScene.add(this.envSky);
  this.ground=new THREE.Mesh(new THREE.CircleGeometry(49,32),new THREE.MeshBasicMaterial({color:0x6a3018}));this.ground.rotation.x=-Math.PI/2;this.ground.position.y=-1.2;this.envScene.add(this.ground);
  this.cards=[[18,.5,-30,'#9fe8ff',20,1.2],[-30,8,-20,'#ffd2a0',7,9],[0,30,18,'#ffffff',26,5]].map(([x,y,z,c,w,h])=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:c,side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);this.envScene.add(m);return m;});
  this.win={value:1};this.state={};this.envT=0;this.lastEnv=-9;}
 // z: fractional zone index (integer part = zone, fraction = blend to next)
 set(z,time,force){const n=ZONES.length,i=Math.floor(z)%n,f=z-Math.floor(z),a=ZONES[i],b=ZONES[(i+1)%n],s=this.state;
  for(const k of['den','si','amb','night','win','exp','storm'])s[k]=lerp(a[k],b[k],f);s.tint=a.tint.map((v,j)=>lerp(v,b.tint[j],f));
  this.u.top.value.set(a.top).lerp(B.set(b.top),f);this.u.hor.value.set(a.hor).lerp(B.set(b.hor),f);A.set(a.sun).lerp(B.set(b.sun),f);
  this.u.sunC.value.copy(A);this.u.night.value=s.night;this.u.time.value=time;this.u.storm.value=s.storm;
  this.scene.fog.color.copy(this.u.hor.value);this.scene.fog.density=s.den;this.sun.color.copy(A);this.sun.intensity=s.si;
  this.hemi.color.copy(this.u.hor.value).lerp(this.u.top.value,.35);this.hemi.groundColor.setRGB(.30,.15,.09).multiplyScalar(1-.6*s.night);this.hemi.intensity=s.amb*1.1;this.win.value=s.win;this.fill.color.copy(this.u.hor.value).lerp(B.set('#ffffff'),.35);this.fill.intensity=lerp(.95,.75,s.night);
  if(this.baking)return;if(!this.zoneEnv)this.bakeAll();const zz=z%n;const jump=force||Math.abs(zz-this.lastEnv)>.05;this.moved=jump?0:zz!=this.lastEnv?this.lods:Math.max(0,(this.moved||0)-1);this.lastEnv=zz;if(jump||(this.moved&&(f>0||this.f0>0)))this.blend(i,(i+1)%n,f,jump);this.f0=f;/* one roughness level per frame in flight */}
 // the reflection/ambient map of every zone is baked once at load; in flight they are only cross-faded on the GPU
 bakeAll(){this.baking=true;const n=ZONES.length;this.zoneEnv=ZONES.map((_,i)=>{this.set(i,0);return this.bake();});this.mix=this.bake();const m=this.mix;
  // the maps are prefiltered cubes: every mip holds one roughness level, so all levels have to be cross-faded
  this.lods=m.texture.mipmaps.length||Math.log2(m.width)+1;this.lod=0;this.cc=new THREE.CubeCamera(1,10,m);
  this.q=new THREE.Mesh(new THREE.BoxGeometry(5,5,5),new THREE.ShaderMaterial({side:THREE.BackSide,blending:THREE.NoBlending,depthTest:false,depthWrite:false,uniforms:{a:{value:null},b:{value:null},f:{value:0},l:{value:0}},vertexShader:THREE.ShaderChunk.cube_vert,fragmentShader:'varying vec3 vWorldDirection;uniform samplerCube a,b;uniform float f,l;void main(){gl_FragColor=vec4(mix(textureLod(a,vWorldDirection,l).rgb,textureLod(b,vWorldDirection,l).rgb,f),1.);}'}));this.scene.environment=m.texture;this.scene.environmentIntensity=.85;this.baking=false;}
 blend(i,j,f,all=true){const u=this.q.material.uniforms,m=this.mix;u.a.value=this.zoneEnv[i].texture;u.b.value=this.zoneEnv[j].texture;u.f.value=f;
  for(let k=all?this.lods:1;k>0;k--){const l=this.lod=(this.lod+1)%this.lods,n=m.width>>l;u.l.value=l;this.cc.renderTarget=m;this.cc.activeMipmapLevel=l;m.viewport.set(0,0,n,n);this.cc.update(this.r,this.q);m.viewport.set(0,0,m.width,m.height);}}
 bake(){this.ground.material.color.copy(this.u.hor.value).multiply(B.setRGB(.5,.33,.25));const k=this.state.night;this.cards[0].material.color.set('#7fdcff').multiplyScalar(.4+k*3);this.cards[1].material.color.set('#ffc890').multiplyScalar(2.4-k);this.cards[2].material.color.copy(this.u.hor.value).multiplyScalar(1.5);
  return this.pm.fromScene(this.envScene,.015,.1,100);}
 follow(cam,focus,dist=0){this.sky.position.copy(cam.position);for(const m of this.moons){m.position.normalize();}this.moons[0].position.set(-.52,.46,-.72).multiplyScalar(11000);this.moons[1].position.set(.12,.62,-.78).normalize().multiplyScalar(11000);
  // move the shadow frustum only in whole texels relative to the ground, so shadow edges never crawl
  const T=this.sun.target.position.set(focus.x-18,0,focus.z-42-dist),ms=this.sun.shadow.mapSize.x;for(const[ax,w]of[[AX,150/ms],[AY,124/ms]]){const d=T.dot(ax);T.addScaledVector(ax,Math.round(d/w)*w-d);}T.z+=dist;this.sun.position.copy(this.sun.target.position).addScaledVector(SUN,210);}
}

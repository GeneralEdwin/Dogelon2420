// The personal rocket, rebuilt from the supplied artwork: heat-tinted red/gold nose, riveted
// silver-teal hull, blue ring bands, bolted porthole, swept bronze-red fins, beacon antenna.
import * as THREE from 'three';
import {RNG,TAU,damp,clamp,lerp,fbm} from '../core/util.js';
import {TX} from '../render/materials.js';
import * as T from '../render/textures.js';
import {Builder} from '../world/builder.js';
function paint(kind){const W=1024,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),r=RNG(kind=='nose'?4:7);
 if(kind=='nose'){const l=g.createLinearGradient(0,H,0,0);[[0,'#8a3320'],[.12,'#c03a1f'],[.42,'#cf4a22'],[.62,'#b8603a'],[.82,'#b49a86'],[1,'#cfc4ba']].forEach(s=>l.addColorStop(...s));g.fillStyle=l;g.fillRect(0,0,W,H);
  g.globalCompositeOperation='source-over';g.filter='blur(16px)';for(let k=0;k<4;k++){const x=k*256;for(const[dx,w,col,a]of[[30,58,'#f7c23c',.95],[74,26,'#ffe28a',.7],[-10,40,'#e8862a',.8],[132,60,'#5a6a34',.55],[186,46,'#3d2a20',.5],[104,24,'#e6502a',.8]]){g.globalAlpha=a;g.fillStyle=col;g.beginPath();g.ellipse(x+dx,H*.62,w/2,H*(.2+r()*.12),.1,0,7);g.fill();}}g.filter='none';g.globalAlpha=1;}
 else{const l=g.createLinearGradient(0,0,0,H);[[0,'#8b2a1a'],[.4,'#b5452a'],[.75,'#c97a4a'],[1,'#d8b08a']].forEach(s=>l.addColorStop(...s));g.fillStyle=l;g.fillRect(0,0,W,H);}
 for(let i=0;i<260;i++){g.globalAlpha=r()*.1;g.strokeStyle=r()<.5?'#fff':'#200';g.lineWidth=r()*1.6;const x=r()*W,y=r()*H;g.beginPath();g.moveTo(x,y);g.lineTo(x+r.r(-8,8),y+r.r(30,190));g.stroke();}
 const im=g.getImageData(0,0,W,H),d=im.data;for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i+=4){const n=1+fbm(x/90,y/160,4)*.22;d[i]*=n;d[i+1]*=n;d[i+2]*=n;}g.putImageData(im,0,0);g.globalAlpha=1;
 if(kind=='nose')for(const y of[.0,.34,.68]){g.fillStyle='rgba(20,8,4,.6)';g.fillRect(0,H*(1-y)-3,W,4);}
 const t=T.tex(c,W,true);t.flipY=true;return t;}
export const SLIM=.76; // hull girth relative to its length
export class Rocket{
 constructor(){const G=this.g=new THREE.Group(),A=this.axis=new THREE.Group();A.rotation.x=-Math.PI/2;A.scale.set(SLIM,1,SLIM);G.add(A);this.parts={};
  const metal=new THREE.MeshPhysicalMaterial({color:0xcfe6e6,map:TX.metal.map,normalMap:TX.metal.normal,normalScale:new THREE.Vector2(.5,.5),roughnessMap:TX.metal.orm,metalnessMap:TX.metal.orm,roughness:.62,metalness:1,clearcoat:.45,clearcoatRoughness:.18,envMapIntensity:1.5});
  const nose=new THREE.MeshPhysicalMaterial({map:paint('nose'),metalness:.72,roughness:.26,clearcoat:1,clearcoatRoughness:.07,envMapIntensity:1.45});
  const fin=new THREE.MeshPhysicalMaterial({map:paint('fin'),metalness:.7,roughness:.32,clearcoat:.8,clearcoatRoughness:.12,envMapIntensity:1.4,side:2});
  const blue=new THREE.MeshPhysicalMaterial({color:0x2470c4,metalness:.75,roughness:.28,clearcoat:.8,clearcoatRoughness:.1,envMapIntensity:1.6});
  const chrome=new THREE.MeshStandardMaterial({color:0xd8dde2,metalness:1,roughness:.17,envMapIntensity:1.6});const dark=new THREE.MeshStandardMaterial({color:0x33363c,metalness:.95,roughness:.42,envMapIntensity:1.3});
  const leather=new THREE.MeshPhysicalMaterial({color:0x3a1e12,roughness:.55,clearcoat:.25});const gold=new THREE.MeshStandardMaterial({color:0xe0a63a,metalness:1,roughness:.25,envMapIntensity:1.5});
  const P=n=>{const g=new THREE.Group();A.add(g);this.parts[n]=g;return g;};
  const add=(p,geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=m.receiveShadow=true;p.add(m);return m;};
  const lat=(pts,seg=96)=>new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p=>new THREE.Vector2(...p))).getPoints(pts.length*7),seg);
  const uvS=(g,a,b)=>{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*a,u.getY(i)*b);return g;};
  // nose
  const N=P('nose');add(N,lat([[1.0,.55],[1.02,.85],[.985,1.3],[.88,1.85],[.7,2.4],[.46,2.95],[.22,3.4],[.075,3.68],[.05,3.74]]),nose);
  add(N,new THREE.TorusGeometry(1.012,.045,12,96),chrome,0,.58,0,Math.PI/2);add(N,new THREE.CylinderGeometry(.03,.075,.35,16),chrome,0,3.86);add(N,new THREE.CylinderGeometry(.014,.024,.75,10),chrome,0,4.4);for(const y of[4.05,4.2,4.32])add(N,new THREE.TorusGeometry(.036,.013,8,20),gold,0,y,0,Math.PI/2);
  this.beacon=add(N,new THREE.SphereGeometry(.075,20,14),new THREE.MeshBasicMaterial({color:new THREE.Color(9,3.4,.8)}),0,4.83);this.beacon.castShadow=false;
  // body
  const F=P('front');const bp=[[.99,.56],[1.0,.2],[.985,-.35],[.95,-.9]].reverse();add(F,uvS(lat(bp),3,.9),metal);const K=P('tail');add(K,uvS(lat([[.95,-.9],[.9,-1.45],[.81,-2.05],[.7,-2.55]].reverse()),3,.9),metal);
  for(const[p,y,r]of[[F,.32,1.0],[F,-.88,.952],[K,-1.12,.932],[K,-2.3,.762]]){add(p,new THREE.CylinderGeometry(r+.022,r+.018,.16,96),blue,0,y);for(const s of[-.09,.09])add(p,new THREE.TorusGeometry(r+.024,.012,8,96),chrome,0,y+s,0,Math.PI/2);}
  const rg=new THREE.SphereGeometry(.026,10,8);const riv=(p,y,r,n)=>{const m=new THREE.InstancedMesh(rg,chrome,n),o=new THREE.Object3D();for(let i=0;i<n;i++){const a=i/n*TAU;o.position.set(Math.cos(a)*r,y,Math.sin(a)*r);o.updateMatrix();m.setMatrixAt(i,o.matrix);}m.castShadow=true;p.add(m);};
  riv(N,.72,1.022,30);riv(F,.12,1.004,30);riv(F,-.7,.968,30);riv(K,-1.32,.92,28);riv(K,-2.12,.8,26);riv(N,1.38,.972,24);
  // portholes, both flanks
  for(const s of[1,-1]){const H=new THREE.Group();H.position.set(s*.955,-.28,-.27);H.rotation.set(0,s*Math.PI/2,0);H.scale.set(.8/SLIM,.8,1);F.add(H);const f=lat([[.33,.12],[.36,.15],[.44,.14],[.5,.08],[.52,-.06]].reverse(),64);add(H,f,blue,0,0,0,Math.PI/2);add(H,new THREE.TorusGeometry(.335,.035,14,64),chrome,0,0,.12);
   for(let i=0;i<10;i++){const a=i/10*TAU;add(H,new THREE.CylinderGeometry(.03,.034,.04,6),gold,Math.cos(a)*.428,Math.sin(a)*.428,.16,Math.PI/2);}
   add(H,new THREE.SphereGeometry(.62,40,20,0,TAU,0,.56),new THREE.MeshPhysicalMaterial({color:0x0a1a3a,roughness:.03,metalness:.2,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:3,emissive:0x1c5b9a,emissiveIntensity:.55}),0,0,-.4,Math.PI/2);
   // service details
   add(F,new THREE.BoxGeometry(.05,.34,.24),dark,s*.88,.06,.44,0,0,0);for(let k=0;k<4;k++)add(K,new THREE.BoxGeometry(.03,.05,.32),dark,s*(.9-.012*k),-1.5-k*.1,-.06);
   const pc=new THREE.CatmullRomCurve3([[.86,-.95,-.5],[.93,-1.1,-.55],[.86,-1.6,-.5],[.74,-2.15,-.42],[.56,-2.6,-.3]].map(p=>new THREE.Vector3(p[0]*s,p[1],p[2])));add(K,new THREE.TubeGeometry(pc,40,.045,10),gold);const pd=pc.clone();pd.points=pc.points.map(p=>new THREE.Vector3(p.x*.93,p.y,p.z-.13));add(K,new THREE.TubeGeometry(pd,40,.03,10),chrome);}
  // belly tank + greebles
  add(F,new THREE.CapsuleGeometry(.17,1.1,8,20),chrome,0,-.3,-1.04);for(const y of[-.65,.05])add(F,new THREE.TorusGeometry(.18,.025,8,28),dark,0,y,-1.04,Math.PI/2);for(let i=0;i<5;i++)add(K,new THREE.BoxGeometry(.2,.1,.1),i%2?dark:gold,.0,-1.35-i*.17,-.9+i*.035);
  // saddle on the dorsal side (local +z = up)
  const sd=new THREE.SphereGeometry(.5,36,20);add(F,sd,leather,0,-.42,.93).scale.set(.95,1.25,.56);add(F,new THREE.TorusGeometry(.5,.03,10,48),gold,0,-.42,.93).scale.set(.96,1.26,.6);
  const hb=new THREE.CatmullRomCurve3([[-.4,.3,.9],[-.44,.27,1.14],[-.4,.21,1.31],[-.2,.19,1.37],[0,.19,1.38],[.2,.19,1.37],[.4,.21,1.31],[.44,.27,1.14],[.4,.3,.9]].map(p=>new THREE.Vector3(...p)));add(F,new THREE.TubeGeometry(hb,72,.034,14),chrome);
  // leather grips; Dogelon's palms rest on these two points
  this.grips=[-1,1].map(s=>{const c=new THREE.CatmullRomCurve3([.13,.24,.36].map(x=>new THREE.Vector3(s*x,.19+Math.max(0,x-.2)*.07,1.377-Math.max(0,x-.12)**2*.7)));add(F,new THREE.TubeGeometry(c,16,.05,14),leather);for(const p of[c.getPoint(0),c.getPoint(1)])add(F,new THREE.SphereGeometry(.056,14,10),gold,p.x,p.y,p.z);const o=new THREE.Object3D();o.position.copy(c.getPoint(.5));F.add(o);return o;});
  // fins
  const sh=new THREE.Shape();sh.moveTo(0,.62);sh.bezierCurveTo(.5,.42,.98,-.05,1.12,-.95);sh.bezierCurveTo(1.14,-1.2,1.0,-1.28,.92,-1.12);sh.bezierCurveTo(.72,-.72,.4,-.62,0,-.66);sh.closePath();
  const fg=new THREE.ExtrudeGeometry(sh,{depth:.07,bevelEnabled:true,bevelThickness:.045,bevelSize:.05,bevelSegments:4,curveSegments:28});fg.translate(0,0,-.035);const u=fg.attributes.uv,fp=fg.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,fp.getX(i)/1.3,(fp.getY(i)+1.3)/2);
  [[-18,'finR'],[198,'finL'],[270,'finB'],[90,'finT',.7]].forEach(([a,n,k=1])=>{const p=P(n);const s=new THREE.Group();s.rotation.y=-a*Math.PI/180+Math.PI;s.rotation.y=-a*Math.PI/180;p.add(s);const o=new THREE.Group();o.position.set(k<1?.72:.74,k<1?-2.0:-1.85,0);o.scale.setScalar(k);s.add(o);add(o,fg,fin);add(o,new THREE.CapsuleGeometry(.075,1.15,6,14),blue,.03,-.02,0,0,0,-.14);for(let i=0;i<4;i++)for(const z of[-.085,.085])add(o,rg,chrome,.16,.3-i*.25,z);add(o,new THREE.SphereGeometry(.05,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(...(n=='finR'?[.4,6,1.2]:[7,.6,.4]))}),1.1,-1.2,0);});
  // engine
  const E=P('engine');add(E,new THREE.CylinderGeometry(.68,.6,.2,64),dark,0,-2.62);add(E,new THREE.TorusGeometry(.62,.05,12,64),chrome,0,-2.72,0,Math.PI/2);
  const nz=[[.6,-3.5],[.585,-3.35],[.5,-3.05],[.36,-2.82],[.33,-2.7]];add(E,lat(nz,72),new THREE.MeshStandardMaterial({color:0x8a7a78,metalness:1,roughness:.3,envMapIntensity:1.5,normalMap:TX.metal.normal}));
  this.hot=new THREE.MeshBasicMaterial({color:new THREE.Color(3,1.3,.5),side:THREE.BackSide});add(E,lat(nz.map(p=>[p[0]*.94,p[1]]),48),this.hot).castShadow=false;for(let i=0;i<7;i++)add(E,new THREE.TorusGeometry(.345+i*.035,.012,6,48),dark,0,-2.8-i*.09,0,Math.PI/2);
  for(let i=0;i<8;i++){const a=i/8*TAU;add(E,new THREE.CylinderGeometry(.03,.03,.5,8),i%2?gold:chrome,Math.cos(a)*.47,-2.85,Math.sin(a)*.47,Math.sin(a)*.25,0,-Math.cos(a)*.25);}
  this.home={};for(const k in this.parts)this.home[k]=this.parts[k];
  this.flames();}
 flames(){const f=this.flame=new THREE.Group();f.position.y=-3.42;this.axis.add(f);const mk=(r,l,seg,o)=>{const g=new THREE.CylinderGeometry(r,r*.02,1,40,24,true);g.translate(0,-.5,0);const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:2,uniforms:{t:{value:0},k:{value:1},nz:{value:TX.noise},a:{value:new THREE.Color(...o.a)},b:{value:new THREE.Color(...o.b)},p:{value:o.p},d:{value:o.d||0}},
   vertexShader:'uniform float t;varying vec2 u;varying vec3 n,v;void main(){u=vec2(uv.x,1.-uv.y);vec3 p=position;float w=1.+.55*sin(u.y*3.14)*(1.-u.y);p.xz*=w;p.xz+=vec2(sin(t*31.+u.y*9.),cos(t*27.+u.y*8.))*.05*u.y;vec4 q=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}',
   fragmentShader:'uniform sampler2D nz;uniform float t,k,p,d;uniform vec3 a,b;varying vec2 u;varying vec3 n,v;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),p);float q=texture2D(nz,vec2(u.x*2.,u.y*1.1-t*2.6)).r*.6+texture2D(nz,vec2(u.x*5.,u.y*2.6-t*4.4)).g*.5;float e=smoothstep(u.y*.95-.18,u.y*.95+.3,q);float s=1.+d*pow(.5+.5*cos(u.y*34.),6.)*(1.-u.y);gl_FragColor=vec4(mix(a,b,smoothstep(0.,.75,u.y))*f*e*(1.-u.y*u.y)*k*s,1.);}'});const M=new THREE.Mesh(g,m);M.scale.set(1,l,1);M.userData.l=l;M.renderOrder=7;f.add(M);return M;};
  this.fl=[mk(.62,4.2,0,{a:[1.5,.55,.13],b:[1.5,.24,.04],p:1.5}),mk(.44,2.9,0,{a:[1.15,.5,.15],b:[1.5,.42,.07],p:1.3}),mk(.27,1.9,0,{a:[.9,1.25,2.2],b:[1.5,.85,.4],p:1.1,d:1.6})];
  const gm=new THREE.SpriteMaterial({map:TX.glow,color:new THREE.Color(.42,.17,.055),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});this.glow=new THREE.Sprite(gm);this.glow.position.y=-.35;f.add(this.glow);
  this.bg=new THREE.Sprite(gm.clone());this.bg.material.color.setRGB(2,.8,.2);this.bg.position.y=4.83;this.bg.scale.setScalar(.9);this.parts.nose.add(this.bg);
  this.light=new THREE.PointLight(0xff8a3a,30,26,1.8);this.light.position.set(0,-4.62,.3);this.axis.add(this.light);/* never hidden with the flame: a changing number of lights makes every material recompile */this.key=new THREE.PointLight(0xfff0dd,60,16,1.7);this.key.position.set(5.2,3.6,3.2);this.g.add(this.key);this.k=.4;}
 update(dt,time,th,on=1){this.k=damp(this.k,(.42+th*.78)*on,th>this.k?16:7,dt);const k=this.k,fk=.97+.018*Math.sin(time*23)+.012*Math.sin(time*37);for(const m of this.fl){m.material.uniforms.t.value=time;m.material.uniforms.k.value=(.5+k*.55)*on;m.scale.set(.8+k*.3,m.userData.l*(.32+k*.95)*fk,.8+k*.3);}
  this.glow.scale.setScalar((1.5+k*2.0)*fk*on+.001);this.light.intensity=(14+k*60)*fk*on;this.hot.color.setRGB(1.1+k*1.1,.34+k*.5,.1+k*.22).multiplyScalar(on);const b=.45+.55*Math.pow(.5+.5*Math.sin(time*2.1),2);this.beacon.material.color.setRGB(3*b+1.4,1.1*b+.5,.3*b+.1);this.bg.scale.setScalar(.3+b*.85);}
}

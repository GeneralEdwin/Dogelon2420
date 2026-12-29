// Kit-bash builder: accumulates primitives per material and merges them to one mesh each.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {M} from '../render/materials.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);const mt=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),c=new THREE.Color();
export class Builder{
 constructor(){this.b={};this.stack=[new THREE.Matrix4()];}
 push(x=0,y=0,z=0,ry=0,s=1,rx=0,rz=0){const m=new THREE.Matrix4().compose(V(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),typeof s=='number'?V(s,s,s):V(...s));this.stack.push(this.top().clone().multiply(m));return this;}
 pop(){this.stack.pop();return this;}top(){return this.stack[this.stack.length-1];}
 add(g,mat,{x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,col=0xffffff,uv='box',m}={}){
  const vc=g.userData.vc;g=g.index?g.toNonIndexed():g;for(const k in g.attributes)if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
  mt.compose(V(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),V(sx,sy,sz));if(m)mt.copy(m);g.applyMatrix4(mt);
  const sc=M[mat]?.userData.uv||10,P=g.attributes.position,n=P.count;
  if(uv=='box'){const U=new Float32Array(n*2),a=V(),b=V(),d=V();for(let i=0;i<n;i+=3){a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1).sub(a);d.fromBufferAttribute(P,i+2).sub(a);b.cross(d);const X=Math.abs(b.x),Y=Math.abs(b.y),Z=Math.abs(b.z);for(let j=i;j<i+3;j++){const x=P.getX(j),y=P.getY(j),z=P.getZ(j);if(Y>X&&Y>Z){U[j*2]=x/sc;U[j*2+1]=z/sc;}else if(X>Z){U[j*2]=z/sc;U[j*2+1]=y/sc;}else{U[j*2]=x/sc;U[j*2+1]=y/sc;}}}g.setAttribute('uv',new THREE.BufferAttribute(U,2));}
  else if(Array.isArray(uv)){const U=g.attributes.uv;for(let i=0;i<n;i++)U.setXY(i,U.getX(i)*Math.max(1,Math.round(uv[0]/sc)),U.getY(i)*uv[1]/sc);}
  c.set(col);const C=new Float32Array(n*3);for(let i=0;i<n;i++){C[i*3]=vc?vc[i*3]*c.r:c.r;C[i*3+1]=vc?vc[i*3+1]*c.g:c.g;C[i*3+2]=vc?vc[i*3+2]*c.b:c.b;}g.setAttribute('color',new THREE.BufferAttribute(C,3));
  g.applyMatrix4(this.top());(this.b[mat]??=[]).push(g);return this;}
 box(mat,x,y,z,w,h,d,o={}){return this.add(o.r?new RoundedBoxGeometry(w,h,d,o.seg||1,o.r):new THREE.BoxGeometry(w,h,d),mat,{x,y,z,...o});}
 // base at y
 cyl(mat,x,y,z,r0,r1,h,seg=20,o={}){return this.add(new THREE.CylinderGeometry(r1,r0,h,seg,o.hs||1,!!o.open),mat,{x,y:y+h/2,z,uv:[Math.PI*(r0+r1),h],...o});}
 tor(mat,x,y,z,R,r,o={}){return this.add(new THREE.TorusGeometry(R,r,o.rs||8,o.ts||40,o.arc||Math.PI*2),mat,{x,y,z,rx:Math.PI/2,uv:[R*6,r*6],...o});}
 sph(mat,x,y,z,r,o={}){return this.add(new THREE.SphereGeometry(r,o.ws||20,o.hs||14,0,Math.PI*2,0,o.th||Math.PI),mat,{x,y,z,uv:[r*6,r*3],...o});}
 beam(mat,a,b,r=.15,o={}){a=V(...a);b=V(...b);const d=b.clone().sub(a),l=d.length();const m=new THREE.Matrix4().compose(a.add(b).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(UP,d.normalize()),V(1,1,1));
  return this.add(o.sq?new THREE.BoxGeometry(r*2,l,r*2):new THREE.CylinderGeometry(r,r,l,o.seg||6),mat,{m,uv:o.sq?'box':[r*6,l],col:o.col});}
 pipe(mat,pts,r,o={}){return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),false,'catmullrom',o.t??.12),o.n||pts.length*8,r,o.seg||8),mat,{uv:[r*6,20],...o});}
 lathe(mat,prof,seg=32,o={}){return this.add(new THREE.LatheGeometry(prof.map(p=>new THREE.Vector2(p[0],p[1])),seg),mat,{uv:[Math.max(...prof.map(p=>p[0]))*6,Math.abs(prof.at(-1)[1]-prof[0][1])],...o});}
 // square truss from y0 to y1
 truss(mat,x,z,w0,w1,y0,y1,n,r=.16,o={}){if(mat=='steel')mat='truss';const C=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let i=0;i<n;i++){const a=y0+(y1-y0)*i/n,b=y0+(y1-y0)*(i+1)/n,wa=w0+(w1-w0)*i/n,wb=w0+(w1-w0)*(i+1)/n;for(let k=0;k<4;k++){const p=C[k],s=C[(k+1)%4];this.beam(mat,[x+p[0]*wa,a,z+p[1]*wa],[x+p[0]*wb,b,z+p[1]*wb],r*1.5,{sq:1,...o});
   this.beam(mat,[x+p[0]*wb,b,z+p[1]*wb],[x+s[0]*wb,b,z+s[1]*wb],r,o);this.beam(mat,i%2?[x+p[0]*wa,a,z+p[1]*wa]:[x+s[0]*wa,a,z+s[1]*wa],i%2?[x+s[0]*wb,b,z+s[1]*wb]:[x+p[0]*wb,b,z+p[1]*wb],r*.8,o);}}return this;}
 dish(x,y,z,r,rx,ry,o={}){this.push(x,y,z,ry,1,rx);const p=[];for(let i=0;i<=10;i++){const t=i/10;p.push([t*r,t*t*r*.38]);}for(let i=10;i>=0;i--){const t=i/10;p.push([t*r*.99,t*t*r*.38-.06*r]);}this.lathe('paint',p,28,{col:o.col||0xe8e2d8});for(let k=0;k<3;k++){const a=k*2.094;this.beam('dark',[Math.cos(a)*r*.8,r*.25,Math.sin(a)*r*.8],[0,r*.8,0],r*.018);}this.cyl('dark',0,r*.72,0,r*.07,r*.05,r*.16,10);this.sph(o.glow||'red',0,r*.92,0,r*.03,{ws:8,hs:6});return this.pop();}
 rockGeo(r,seed,det=4,sq=1){const g=new THREE.IcosahedronGeometry(r,det);return g;}
 build({cast=false,recv=true}={}){const G=new THREE.Group();for(const k in this.b){const g=mergeGeometries(this.b[k],false);const m=new THREE.Mesh(g,M[k]);const s=!['glass','beam','shade','fall','decal'].includes(k)&&!(M[k].isMeshBasicMaterial);m.castShadow=cast&&s;m.receiveShadow=recv&&s;if(k=='glass')m.renderOrder=3;if(k=='shade')m.renderOrder=1;if(k=='lattice'){m.renderOrder=2;m.receiveShadow=m.castShadow=false;}if(k=='beam')m.renderOrder=4;G.add(m);}
  this.b={};return G;}
}
export {V};

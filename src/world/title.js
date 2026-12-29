// The huge year in the menu. It stands in the scene behind Dogelon, yet stays fixed on screen, exactly where the loading screen drew it.
import * as THREE from 'three';
const EM=400,W=2048,H=640;
export class Title{
 constructor(scene){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.font=`${EM}px Michroma`;x.letterSpacing=-EM*.05+'px';x.textAlign='center';const m=x.measureText('2420'),y=(H+m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
  const g=x.createLinearGradient(0,H*.25,0,H*.78);g.addColorStop(0,'#ffe2a0');g.addColorStop(.45,'#ffb93c');g.addColorStop(1,'#f07a1c');x.save();x.shadowColor='rgba(38,10,3,.75)';x.shadowBlur=46;x.shadowOffsetY=8;x.fillStyle=g;x.fillText('2420',W/2-EM*.025,y);x.restore();x.fillStyle=g;x.fillText('2420',W/2-EM*.025,y);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  this.m=new THREE.Mesh(new THREE.PlaneGeometry(W/EM,H/EM),new THREE.MeshBasicMaterial({map:t,color:new THREE.Color().setScalar(1.7),transparent:true,depthWrite:false,fog:false}));this.m.frustumCulled=false;this.m.renderOrder=50;this.m.visible=false;scene.add(this.m);this.o=0;}
 /** same numbers as h1 em in style.css */
 update(cam,on,px,py,dt){this.o+=((on?1:0)-this.o)*(1-Math.exp(-(on?4:9)*dt));const m=this.m;m.visible=this.o>.01;if(!m.visible)return;m.material.opacity=this.o;
  const w=innerWidth,h=innerHeight,D=19,k=2*D*Math.tan(cam.fov*Math.PI/360)/h,tall=w<h,em=Math.min(w*.27,h*.37),cy=h*(tall?.21:.27);
  m.quaternion.copy(cam.quaternion);m.position.set(-px*Math.min(h*.012,w*.008)*k,(h/2-cy+py*h*.008)*k,-D).applyQuaternion(cam.quaternion).add(cam.position);m.scale.setScalar(em*k);}}

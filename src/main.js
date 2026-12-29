import './style.css';
import * as THREE from 'three';
import {clamp,lerp,damp,smooth,noise,TAU} from './core/util.js';
import {setAniso} from './render/textures.js';
import {buildMaterials,TX,M,winLevel} from './render/materials.js';
import {Atmosphere,ZONES} from './render/atmosphere.js';
import {Post} from './render/post.js';
import {Terrain,height,ZLEN,zoneAt} from './world/terrain.js';
import {Landmarks} from './world/landmarks.js';
import {buildPrefabs} from './world/prefabs.js';
import {Scenery,Dust} from './world/scenery.js';
import {Launches} from './world/launch.js';
import {Title} from './world/title.js';
import {initBoard} from './game/board.js';
import {clock,fadeAll,fadeRock,pxSize} from './render/materials.js';
import {Dogelon,SEAT,HOLD,WAVE} from './hero/dogelon.js';import {Rocket} from './hero/rocket.js';import {makeCoin} from './hero/coin.js';
import {FX,rnd,rdir} from './game/particles.js';import {Obstacles,Coins} from './game/obstacles.js';import {Sound} from './game/audio.js';
import faceUrl from './assets/face.png?inline';
const $=i=>document.getElementById(i);// HUD emblem: the supplied face art, whole, on a struck gold coin; drawn large so it stays sharp on every screen
{const im=new Image();im.onload=()=>{const n=256,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),h=n/2,disc=(r,a,b,X=.5)=>{const g=x.createLinearGradient(h-r*X,h-r,h+r*X,h+r);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.beginPath();x.arc(h,h,r,0,7);x.fill();};
 disc(126,'#fff0b8','#8a4d0c');disc(119,'#f6bd45','#d98a1c');disc(108,'#9a5c10','#fff0b0');disc(103,'#ffdf7e','#d08a16');const g=x.createRadialGradient(h,h*.72,6,h,h,103);g.addColorStop(0,'rgba(255,246,196,.9)');g.addColorStop(1,'rgba(255,214,96,0)');x.fillStyle=g;x.beginPath();x.arc(h,h,103,0,7);x.fill();
 x.imageSmoothingQuality='high';x.shadowColor='rgba(30,8,2,.6)';x.shadowBlur=10;x.shadowOffsetY=4;x.drawImage(im,h-86,h-90,172,172);const u=c.toDataURL();document.documentElement.style.setProperty('--coin',`url(${u})`);document.querySelector('link[rel=icon]').href=u;};im.src=faceUrl;}
const store={get(k,d){try{return JSON.parse(localStorage.getItem('dm2420.'+k))??d;}catch{return d;}},set(k,v){try{localStorage.setItem('dm2420.'+k,JSON.stringify(v));}catch{}}};
const save={best:store.get('best',0),coins:store.get('coins',0),last:store.get('last',0),sfx:store.get('sfx',.8),mus:store.get('mus',.55),mute:store.get('mute',false),q:store.get('q','auto')};
const canvas=$('c');const R=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;R.info.autoReset=false;setAniso(Math.min(8,R.capabilities.getMaxAnisotropy()));
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,1,1,15000);const snd=new Sound();snd.sfx=save.sfx;snd.mus=save.mus;snd.muted=save.mute;
const touch=matchMedia('(pointer:coarse)').matches;
const G={state:'load',dist:0,time:0,y:15,vy:0,speed:23,hold:false,score:0,coins:0,ts:1,shake:0,zone:-1,auto:false,near:0,az:-.36,seed:1};
let title,at,ter,land,scn,trf,dust,dog,rk,obs,coins,fx,post,hero,seat;
const S=1.0,DOG=2.05;
let n=0;const step=m=>{n++;$('lt').textContent=m;$('bar').firstChild.style.width=Math.min(100,n/28*100)+'%';};
const tick=()=>new Promise(r=>setTimeout(r));
async function init(){
 await refresh();period(rafs);
 await Promise.allSettled([document.fonts.load('700 40px "Saira Condensed"'),document.fonts.load('40px Michroma')]);
 await buildMaterials(step);title=new Title(scene);at=new Atmosphere(scene,R,TX.noise);
 step('Sculpting Olympus Mons');await tick();ter=new Terrain(scene);land=new Landmarks(scene);
 const P=await buildPrefabs(step);scn=new Scenery(scene,P);trf=new Launches(scene,P.ship);dust=new Dust(scene);fx=new FX(scene);
 step('Minting coins');await tick();const c=await makeCoin();coins=new Coins(scene,c.g,c.mat);
 step('Waking Dogelon');await tick();dog=await Dogelon.load();rk=new Rocket();hero=new THREE.Group();scene.add(hero);hero.add(rk.g);seat=new THREE.Group();seat.position.set(0,1.02,.40);rk.g.add(seat);mount();
 obs=new Obstacles(scene);for(const k of Obstacles.kinds){step('Assembling obstacles');await tick();obs.build(k);}
 post=new Post(R,scene,cam);setQuality(save.q=='auto'?(touch?1:2):+save.q);
 step('Igniting engines');await tick();scn.update(0,0,0,true);obs.reset(1);obs.update(0,0);warm();home(true);update(.016);await rehearse();calibrate();$('load').classList.add('off');if(!document.hidden)snd.start();setTimeout(()=>$('load').remove(),1300);last=performance.now();requestAnimationFrame(frame);}
function mount(){seat.add(dog.g);dog.g.rotation.set(0,Math.PI,0);dog.g.scale.setScalar(DOG);dog.g.position.set(0,-.545*DOG,0);dog.mode='ride';dog.grips=rk.grips;}
// compile every shader and upload every prefab up front, so nothing hitches mid-flight
function warm(){at.set(0,0,true);const put=[];let x=0;for(const k in obs.pre)for(const p in obs.pre[k]){const o=obs.pre[k][p];o.position.set(x++*2-20,10,-60);scene.add(o);put.push(o);}for(const k in scn.P)if(k!='foot')for(const o of [scn.P[k]].flat()){o.position.set(-60,0,-300);scene.add(o);put.push(o);}cam.position.set(9,16,13);cam.lookAt(-5,12,-60);for(const o of put)o.traverse(m=>m.frustumCulled=false);fx.explode(0,10,-20);fx.update(.02,0,cam,at);ter.update(0,true);at.follow(cam,{x:0,z:0});post.render(.016);for(const o of put){scene.remove(o);o.traverse(m=>m.frustumCulled=true);}fx.clear();}
// fly through every zone and crash once behind the loading screen, so the real thing never has to build anything
async function rehearse(){const go=n=>{for(let i=0;i<n;i++){update(1/60);post.render(.016);}};for(let z=0;z<5;z++){step('Charting the route');await tick();G.state='play';G.god=true;G.y=15;G.vy=0;G.ready=true;G.zone=z;world(ZLEN*(z+.45),z+3);go(2);}G.god=false;step('Safety briefing');await tick();crash();go(3);G.ct=.3;go(2);fx.impact(0,G.y,0);go(1);home(true);camP=null;update(.016);}
// ---- quality
let Q=2,pr=1;function setQuality(q){Q=q;fadeRock.value=[150,230,380,480][q];fadeAll.value=[700,1000,1500,1500][q];if(obs)obs.view=fadeAll.value;const cap=[1,1,1.5,2][q];pr=Math.min(devicePixelRatio,cap);post.quality(q,innerWidth,innerHeight);const sz=[1024,2048,2048,4096][q];if(at.sun.shadow.mapSize.x!=sz){at.sun.shadow.mapSize.set(sz,sz);at.sun.shadow.map?.dispose();at.sun.shadow.map=null;}dog.setFur([0,7,12,16][q]);resize();}
function resize(){const w=innerWidth,h=innerHeight;R.setPixelRatio(pr);R.setSize(w,h,false);post.size(w,h,pr);cam.aspect=w/h;cam.updateProjectionMatrix();}
addEventListener('resize',()=>post&&resize());
// Pick sharpness and effects once, before the first flight, by timing real frames. Nothing heavy is ever rebuilt mid-flight.
// The picture is then shown at a steady fraction of the display's own rate: an even 72 fps looks smoother than one that flips between 144 and 72.
let T=1/60,div=1,load=10;const SLOWEST=.0172;const need=()=>Math.max(1,Math.ceil(load*1.2/1000/T-.02));const fits=()=>need()*T<=SLOWEST;
const refresh=()=>new Promise(ok=>{const d=[];let l=0;const f=t=>{if(l)d.push(t-l);l=t;if(d.length<24)requestAnimationFrame(f);else ok();};requestAnimationFrame(f);setTimeout(ok,900);rafs=d;});let rafs=[];
function period(d){if(d.length<12)return;const m=[...d].sort((a,b)=>a-b)[d.length>>2],g=d.filter(x=>Math.abs(x-m)<m*.15),q=g.reduce((a,b)=>a+b,0)/g.length/1000;if(q>.003&&q<.021)T=q;}
function cost(){const gl=R.getContext(),px=new Uint8Array(4);let b=1e9;for(let i=0;i<6;i++){const t=performance.now();R.info.reset();post.render(.016);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(i>1)b=Math.min(b,performance.now()-t);}return b;}
function calibrate(){load=cost();if(save.q=='auto')for(let i=0;i<8&&!fits();i++){if(pr>1.01){pr=Math.max(1,pr-.25);resize();}else if(Q>0)setQuality(Q-1);else{pr=.85;resize();load=cost();break;}load=cost();}calW=innerWidth*innerHeight;pace();}
let calW=0;const pace=()=>{div=Math.max(1,Math.min(need(),Math.floor(SLOWEST/T)));};
// count frames that arrive late; settle on a calmer rhythm first, and only touch the picture itself between flights
let late=0,seen=0,want=0;function adapt(real){if(document.hidden||real>.2){late=seen=0;return;}seen++;if(real>T*(div+.5))late++;if(seen<150)return;const r=late/seen;late=seen=0;if(r<.05)return;if(T*(div+1)<=SLOWEST){div++;load=Math.max(load,T*(div-1)*1000/1.2+.3);}else if(r>.25)want=1;}
const settle=()=>{if(want&&save.q=='auto'){want=0;if(pr>1){pr=Math.max(1,pr-.25);resize();}else if(Q>0)setQuality(Q-1);else if(pr>.86){pr=.85;resize();}}want=0;};
// ---- flow
const lb=initBoard($,store);
const show=(...ids)=>{for(const i of['menu','hud','over','set','board'])$(i).hidden=!ids.includes(i);};
function world(d,seed){const mn=d>0&&G.state=='menu';scn.back=ter.back=mn?1560:300;scn.ahead=ter.ahead=mn?330:1560;G.dist=d;scn.reset(seed);ter.reset();ter.update(d,true);scn.update(d,0,G.time,true);obs.reset(seed);coins.reset();fx.clear();at.set(zoneAt(d),G.time,true);G.zone=-1;}
function restore(){for(const k in rk.parts){const p=rk.parts[k];rk.axis.add(p);p.position.set(0,0,0);p.rotation.set(0,0,0);p.scale.set(1,1,1);p.visible=true;}rk.axis.add(rk.flame);rk.flame.position.set(0,-3.42,0);rk.flame.visible=true;hero.rotation.set(0,0,0);rk.on=1;mount();G.deb=[];}
function wipe(f){$('wipe').classList.add('on');setTimeout(()=>{f();setTimeout(()=>$('wipe').classList.remove('on'),70);},290);}
function home(now){const f=()=>{restore();G.state='menu';world(ZLEN*1.18,Math.random()*1e9|0);G.near=1;G.az=-1.42;G.y=17;G.vy=0;G.ts=1;G.speed=15;G.shake=0;$('bars').classList.remove('on');snd.calm();snd.hot=false;snd.scene(true);G.launch=0;$('menu').classList.remove('go');$('mbest').textContent=save.best;$('mbw').hidden=!save.best;show('menu');};now?f():wipe(f);}
function play(){if(G.busy||G.state=='over'&&performance.now()-G.overAt<700)return;if(G.state=='menu'){snd.start();if(!lb.ready(play))return;}G.busy=true;lb.start();snd.start();snd.ui();const go=()=>wipe(()=>{G.busy=false;G.launch=0;settle();if(innerWidth*innerHeight>calW*1.1)calibrate();restore();G.seed=Math.random()*1e9|0;world(0,G.seed);Object.assign(G,{state:'play',y:13,vy:0,score:0,coins:0,ts:1,speed:23,az:-.2,near:.25,hold:false,ready:true,shake:0,combo:0,ct:0,cy:13});camP=null;snd.calm();if(snd.menu){snd.scene(false);G.th=.15;}snd.hot=true;$('bars').classList.remove('on');$('score').textContent=0;$('hcoin').textContent=0;$('hint').style.opacity=1;show('hud');});if(G.state=='menu'){/* the words fade, the engine lights and he pulls away */G.launch=1;$('menu').classList.add('go');snd.launch();setTimeout(go,480);}else go();}
function press(){if(G.state=='play'&&!G.paused){if(G.ready){G.ready=false;$('hint').style.opacity=0;}G.hold=true;G.vy=Math.max(G.vy*.45,0)+7.4;snd.boost();for(let i=0;i<5;i++)fx.trail(0,G.y,3.4,1,.03);}else if(G.state=='crash'&&G.ct>1.6)G.skip=true;}
function pause(p){if(p&&G.state!='play')return;G.paused=p;G.hold=false;snd.pause(p);if(p)openSet(true);else{$('set').hidden=true;}}
function openSet(g){$('set').hidden=false;$('sett').textContent=g?'Paused':'Settings';$('sclose').textContent=g?'Resume':'Done';$('srestart').hidden=$('shome').hidden=!g;$('vs').value=save.sfx;$('vm').value=save.mus;$('q').value=save.q;$('mute').textContent=save.mute?'Off':'On';}
const UIK='button,input,select,label,#set,#board';
addEventListener('pointermove',e=>{if(e.pointerType=='mouse'){G.px=e.clientX/innerWidth*2-1;G.py=e.clientY/innerHeight*2-1;}});addEventListener('pointerdown',e=>{if(e.target.closest?.(UIK))return;if(e.button)return;e.preventDefault();press();});addEventListener('pointerup',()=>G.hold=false);addEventListener('pointercancel',()=>G.hold=false);addEventListener('blur',()=>{G.hold=false;});// browsers allow sound only after the first click, tap or key: the menu theme starts there, or at once where that is allowed
for(const e of['pointerdown','pointerup','click','keydown'])addEventListener(e,()=>{if(G.state=='menu'&&!document.hidden&&(!snd.x||snd.x.state!='running'))snd.start();},{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(snd.x&&!G.paused)document.hidden?snd.x.suspend():snd.x.resume();if(document.hidden&&G.state=='play'&&!G.auto&&!G.ready)pause(true);});addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(!$('board').hidden){if(e.code=='Escape')lb.close();return;}if(e.target.matches?.('input[type=text]'))return;if(e.code=='Space'||e.code=='ArrowUp'||e.code=='KeyW'){if(e.target.matches?.('input,select'))return;if(G.state=='play'&&!G.paused||G.state=='crash'){e.preventDefault();if(!e.repeat)press();}else if(!e.repeat&&!e.target.matches?.('button')&&$('set').hidden){e.preventDefault();if(G.state=='menu'||G.state=='over')play();}}
 else if((e.code=='Enter'&&!e.target.matches?.('button,select,input'))&&(G.state=='over'||G.state=='menu')&&$('set').hidden)play();else if(e.code=='KeyR'&&(G.state=='over'||G.state=='play')){if(G.paused)pause(false);play();}else if(e.code=='Escape'||e.code=='KeyP'){if(G.state=='play')pause(!G.paused);else $('set').hidden=true;}else if(e.code=='KeyM')mute();});
addEventListener('keyup',e=>{if(['Space','ArrowUp','KeyW'].includes(e.code))G.hold=false;});
const mute=()=>{save.mute=!save.mute;store.set('mute',save.mute);snd.mute(save.mute);$('mute').textContent=save.mute?'Off':'On';};
$('pilot').onsubmit=e=>{e.preventDefault();play();};$('again').onclick=play;$('home').onclick=()=>home();$('mset').onclick=()=>{snd.start();openSet(false);};$('pause').onclick=e=>{e.currentTarget.blur();pause(true);};$('sclose').onclick=()=>{G.paused?pause(false):$('set').hidden=true;};$('srestart').onclick=()=>{pause(false);play();};$('shome').onclick=()=>{pause(false);home();};$('mute').onclick=mute;
$('vs').oninput=$('vm').oninput=()=>{save.sfx=+$('vs').value;save.mus=+$('vm').value;store.set('sfx',save.sfx);store.set('mus',save.mus);snd.vol(save.sfx,save.mus);};$('q').onchange=()=>{save.q=$('q').value;store.set('q',save.q);setQuality(save.q=='auto'?(touch?1:2):+save.q);calibrate();};
// ---- crash
const CIRC=[[-3.35,0,.3],[-2.4,0,.52],[-1.2,0,.69],[0,0,.72],[1.3,0,.66],[2.6,0,.57],[.25,1.26,.5],[.27,2.08,.66],[.25,2.45,.44]];
function hull(){const p=hero.rotation.x,c=Math.cos(p),s=Math.sin(p);return CIRC.map(([z,y,r])=>({z:z*c+y*s,y:G.y+y*c-z*s,r}));}
function crash(){G.state='crash';G.crashAt=G.dist;G.ct=0;G.skip=false;G.hold=false;G.landed=false;$('bars').classList.add('on');$('hud').hidden=true;snd.crash();snd.fall();snd.hot=false;G.shake=1.5;post.u.flash.value=.55;
 fx.explode(0,G.y,-1);G.ex2=false;
 rk.on=0;rk.flame.visible=false;hero.updateMatrixWorld(true);G.deb=[];const c0=new THREE.Vector3(0,G.y,0);
 for(const k in rk.parts){const p=rk.parts[k];scene.attach(p);const ctr=new THREE.Box3().setFromObject(p).getCenter(new THREE.Vector3());const piv=new THREE.Group();piv.position.copy(ctr);scene.add(piv);piv.attach(p);const d=ctr.clone().sub(c0).normalize(),r=rdir();G.deb.push({o:piv,p,v:new THREE.Vector3(d.x*7+r[0]*7+1,d.y*5+rnd(5,14),d.z*4+r[2]*4-9),w:new THREE.Vector3(...rdir()).multiplyScalar(rnd(3,10)),e:rnd(0,.05),rest:0});}
 for(let i=0;i<26;i++){const m=new THREE.Mesh(shard[i%3],i%4?M.hull:M.dark);m.castShadow=true;m.scale.setScalar(rnd(.4,1.5));const d=rdir();m.position.set(d[0],G.y+d[1],d[2]);scene.add(m);G.deb.push({o:m,sh:1,v:new THREE.Vector3(d[0]*rnd(5,19),d[1]*12+rnd(3,12),d[2]*rnd(5,17)-7),w:new THREE.Vector3(...rdir()).multiplyScalar(14),e:0,rest:0});}
 // Dogelon is blown clear toward the camera side; launch speed is solved so every fall lasts long enough to watch
 const b=G.body=new THREE.Group();const wp=new THREE.Vector3();dog.B.spine2.getWorldPosition(wp);b.position.copy(wp);scene.add(b);b.add(dog.g);dog.g.rotation.set(0,0,0);dog.g.position.set(0,-.75*DOG,0);dog.mode='fall';b.rotation.set(0,Math.PI*.72,0);
 const gy=height(5,G.dist+4);const T=2.75,g=11;G.bv=new THREE.Vector3(1.9,(.5*g*T*T-(wp.y-gy))/T,-1.2);G.bg=g;G.bw=new THREE.Vector3(3.1,.8,1.7);G.scr=G.speed*.2;clearLanding(T);}
const shard=[new THREE.BoxGeometry(.5,.06,.35),new THREE.CylinderGeometry(.05,.05,.7,8),new THREE.TetrahedronGeometry(.24)];for(const g of shard){const n=g.attributes.position.count;g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(.8),3));}
// keep the landing spot, and the camera's view of it, free of boulders
function clearLanding(T){let s0=G.dist+G.scr/1.5*(1-Math.exp(-1.5*T))-(G.body.position.z-1.2*T),x0=G.body.position.x+1.9*T;for(const g of obs.on){const d=s0-g.s;if(Math.abs(d)<10){const sh=(d<0?-10:10)-d;s0+=sh;G.bv.z-=sh/T;break;}}G.land=[x0,s0];scn.rocks.clear((x,s,r)=>{const dx=x-x0,dz=s0-s,t=clamp((dx*6.2+dz*5.6)/70,0,1.25);return Math.hypot(dx-t*6.2,dz-t*5.6)<2.2+r*1.4;});}
function clean(){for(const d of G.deb||[])if(d.sh)scene.remove(d.o);else if(d.p){scene.remove(d.o);}if(G.body){scene.remove(G.body);G.body=null;}}
function crashStep(dt,real){G.ct+=real;const c=G.ct;/* the blast itself runs at full speed; only then does time slow down to watch it */G.ts=G.landed?1:Math.max(1-.78*smooth(.13,.26,c),lerp(.22,1,smooth(.55,1.2,c)));if(!G.ex2&&c>.2){G.ex2=true;fx.explode(-.8,G.y+.6,1.6,.55);}if(G.skip)G.ts=2.6;
 const scroll=G.scr*dt;G.scr*=Math.exp(-1.5*dt);G.dist+=scroll;
 for(const d of G.deb){const o=d.o;if(!d.rest){d.v.y-=12*dt;o.position.addScaledVector(d.v,dt);o.rotation.x+=d.w.x*dt;o.rotation.y+=d.w.y*dt;o.rotation.z+=d.w.z*dt;const h=height(o.position.x,G.dist-o.position.z)+(d.sh?.1:.55);if(o.position.y<h){o.position.y=h;if(Math.abs(d.v.y)>4){fx.groundDust(o.position.x,h-.3,o.position.z,1);}d.v.y*=-.32;d.v.x*=.55;d.v.z*=.55;d.w.multiplyScalar(.45);if(Math.abs(d.v.y)<.7)d.rest=1;}}
  if(G.landed)for(const f of[0,.5,1]){const dx=o.position.x-lerp(G.body.position.x,cam.position.x,f),dz=o.position.z-lerp(G.body.position.z,cam.position.z,f),r=Math.hypot(dx,dz)||.01,R=d.sh?1.9:4.6;if(r<R&&o.position.y<G.body.position.y+2){const k=Math.min(R-r,7*dt)/r;o.position.x+=dx*k;o.position.z+=dz*k;}}
  // wreckage never crosses the line between the camera and Dogelon
  if(!G.landed&&c>.15){const A=G.body.position,B=cam.position,v=d.q??=new THREE.Vector3(),ab=B.clone().sub(A),t=clamp(o.position.clone().sub(A).dot(ab)/ab.lengthSq(),.1,1);v.copy(A).addScaledVector(ab,t).sub(o.position).negate();const r=v.length()||.01,R=d.sh?1.5:4;if(r<R)o.position.addScaledVector(v,Math.min(R-r,real*13)/r);}
  o.position.z+=scroll;if(!d.sh){d.e+=dt;const k=Math.max(0,1-c/6);while(d.e>.035){d.e-=.035;if(!d.rest||Math.random()<.3)fx.smoke.add({x:o.position.x,y:o.position.y,z:o.position.z,vx:rnd(-.6,.6),vy:rnd(.6,2.2),vz:rnd(-.6,.6),s:rnd(.35,.7),gs:rnd(1,2),l:rnd(1.2,2.4),r:.14,gr:.115,bl:.1,a:.5*k+.1,heat:k*1.2,fade:.75});if(!d.rest&&Math.random()<k*.6)fx.fire.add({x:o.position.x,y:o.position.y,z:o.position.z,vy:1,s:rnd(.35,.75),gs:.8,l:rnd(.25,.55),fade:.5});}}}
 const b=G.body;if(!G.landed){G.bv.y-=G.bg*dt;b.position.addScaledVector(G.bv,dt);b.position.z+=0;const near=clamp((b.position.y-height(b.position.x,G.dist-b.position.z))/7);b.rotation.x+=G.bw.x*dt*lerp(.25,1,near);b.rotation.y+=G.bw.y*dt;b.rotation.z+=G.bw.z*dt*lerp(.2,1,near);const h=height(b.position.x,G.dist-b.position.z)+.34;if(b.position.y<=h&&G.bv.y<0){b.position.y=h;G.landed=true;G.lt=0;fx.floor=h-.3;fx.impact(b.position.x,h-.3,b.position.z);snd.thud();G.shake=.8;dog.mode='down';G.scr=0;G.q0=b.quaternion.clone();G.q1=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,0,2.3,'YXZ'));}}
 else{G.lt+=dt;b.quaternion.copy(G.q0).slerp(G.q1,smooth(0,.28,G.lt));const h=height(b.position.x,G.dist-b.position.z)+.30;b.position.y=h+Math.abs(Math.sin(Math.min(1,G.lt/.42)*Math.PI))*.55*(G.lt<.42?1:0);if(G.lt>1.15&&G.state=='crash')over();}}
function over(){G.state='over';G.overAt=performance.now();save.last=G.score;save.coins+=G.coins;const nb=G.score>save.best;if(nb)save.best=G.score;store.set('last',save.last);store.set('coins',save.coins);store.set('best',save.best);$('over').classList.toggle('best',nb&&G.score>0);$('ocap').textContent=nb&&G.score>0?'New best score':G.score==1?'gate cleared':'gates cleared';$('where').textContent='Dogelon came down in '+['the Martian Wilderness','the Colony','the shadow of Olympus Mons','the Industrial Sector','the Advanced Civilization'][Math.floor(G.dist/ZLEN)%5]+'.';$('oscore').textContent=G.score;$('obest').textContent=save.best;$('odist').textContent=(G.dist/100).toFixed(1)+' km';$('ocoin').textContent=G.coins;snd.calm();show('over');lb.finish(G.score,Math.floor(G.crashAt),G.coins);$('again').focus({preventScroll:true});}
// ---- camera
let camP=null;const camL=new THREE.Vector3(),tp=new THREE.Vector3(),tl=new THREE.Vector3();
// menu: step back along the line of sight until the whole rocket is in view, from the tip of the nose to the exhaust, whatever the shape of the screen
const NOSE=-4.17,TAIL=3.85;
function fitRocket(a,fov,mid){const dx=tp.x,dy=tp.y-tl.y,dz=(tp.z-.25)*lerp(1,.6,mid),l=Math.hypot(dx,dy,dz),h=Math.hypot(dx,dz),t=.95*Math.tan(fov*Math.PI/360)*a;
 const need=(p,z)=>Math.abs((p-z)*dx/h)/t+(p-z)*dz/l;let lo=-3,hi=1;for(let i=0;i<14;i++){const z=(lo+hi)/2;need(NOSE,z)>need(TAIL,z)?hi=z:lo=z;}
 const z=lerp(.15,lo,mid),s=Math.max(1,need(NOSE,z)/l,need(TAIL,z)/l);tl.z=z;tp.set(dx*s,tl.y+dy*s,z+dz*s);tl.y-=(s-1)*2*mid;}
function camera(dt){const a=cam.aspect,tall=clamp((1.35-a)/.9);let k=7,fov=50;
 if(G.state=='menu'){const t=G.time*.11;const w=smooth(.6,1.5,a);G.mx=damp(G.mx||0,G.launch?0:G.px||0,2.5,dt);G.my=damp(G.my||0,G.launch?0:G.py||0,2.5,dt);tp.set(9.4+Math.sin(t)*.7,G.y+.9+Math.sin(t*1.3)*.5-G.my*.5,-5.2+Math.cos(t*.8)*1.2-G.mx*.9);fov=lerp(58,39,w);tl.set(0,G.y+lerp(.15,.5,w),0);fitRocket(a,fov,lerp(1,0,smooth(1,1.5,a)));if(G.launch){tl.z-=2.2;fov+=7;}k=3;}
 else if(G.state=='play'){// chase camera: dead centre behind the pilot, threaded through each gap so a gate never blocks the view
  G.cy=damp(G.cy??G.y,G.y,7,dt);const sp=clamp((G.speed-23)/14),cz=lerp(12.4,13.6,tall)+sp*.5;let cy=G.cy+lerp(4.3,4.7,tall);
  for(const g of obs.on){const d=Math.max(0,Math.abs(G.dist-g.s-cz)-g.hz-.8);if(d>14)continue;const m=d*.55;cy=clamp(cy,g.y-g.gap/2+1.1-m,g.y+g.gap/2-1.1+m);}
  tp.set(hero.position.x*.4,cy,cz);tl.set(0,lerp(G.cy,cy,.35)-.1,-14);fov=lerp(56,68,tall)+sp*4;k=16;}
 else{const b=G.body.position,c=G.ct;const f=smooth(.7,1.7,c),l=G.landed?smooth(0,1.6,G.lt):0;const an=.75+c*.07;tp.set(lerp(2.5,b.x+Math.sin(an)*7.2,f),lerp(G.y+3,b.y+lerp(4.2,2.5,l),f),lerp(10,b.z+Math.cos(an)*7.6,f));tl.set(lerp(0,b.x,f),lerp(G.y,b.y-lerp(1.4,-.5,l)*f,f),lerp(-2,b.z,f));if(G.state=='over'){const q=2.9*(1-tall),y=tall*1.9;tl.x-=Math.cos(an)*q;tl.z+=Math.sin(an)*q;tl.y+=y;}const h=height(tp.x,G.dist-tp.z)+1.4;tp.y=Math.max(tp.y,h);fov=lerp(50,46,f);k=lerp(9,6,f);}
 if(!camP){camP=tp.clone();camL.copy(tl);cam.fov=fov;}else{camP.lerp(tp,1-Math.exp(-k*dt));camL.lerp(tl,1-Math.exp(-k*dt));cam.fov=damp(cam.fov,fov,5,dt);}
 G.shake*=Math.exp(-2.3*dt);const s=G.shake>.004?G.shake:0,t=performance.now()*.001;cam.position.copy(camP);cam.position.x+=noise(t*13,1)*s;cam.position.y+=noise(t*14,7)*s;cam.position.z+=noise(t*12,3)*s;cam.lookAt(camL);cam.rotateZ(noise(t*9,11)*s*.035+(G.state=='play'?G.vy*-.0012:0));cam.updateProjectionMatrix();cam.updateMatrixWorld();title.update(cam,G.state=='menu'&&!G.launch,G.mx||0,G.my||0,dt);pxSize.value=2*Math.tan(cam.fov*Math.PI/360)/(innerHeight*pr);}
// ---- simulation
function autopilot(){const g=obs.on.find(g=>g.s>G.dist-7.5)||{y:14,gap:11,s:G.dist+30};const g2=obs.on.find(q=>q.s>g.s);let ty=g.y-1.05;const d=g.s-G.dist;if(d<-5.5&&g2)ty=g2.y-1.05;ty=clamp(ty,3.4,27);const w=(G.vy>0?G.y+G.vy*G.vy/60:G.y+G.vy*.05)<ty-.5;if(w&&!G.hold&&G.vy<3)press();G.hold=w;}
function sim(dt){
 G.speed=lerp(23,35,smooth(0,60,G.score));if(G.auto)autopilot();const th=G.hold?1:0;G.th=damp(G.th||0,th,12,dt);
 if(G.ready){G.y=13+Math.sin(G.time*2.2)*.35;G.vy=Math.cos(G.time*2.2)*.7;if(G.dist>58)G.ready=false;}else{G.vy+=(G.hold?34:-30)*dt;G.vy=clamp(G.vy,-17.5,11.2);G.y+=G.vy*dt;if(G.y>29.5){G.y=29.5;G.vy=Math.min(G.vy,0);}}
 G.dist+=G.speed*dt;hero.rotation.x=damp(hero.rotation.x,clamp(G.vy*.034,-.5,.4),9,dt);hero.position.y=G.y;
 obs.update(G.dist,G.time,coins);const C=hull();const gy=height(0,G.dist);fx.floor=gy;
 for(const g of obs.on)if(!g.passed&&g.s<G.dist-g.hz-2.4){g.passed=true;G.score++;$('score').textContent=G.score;const e=$('score');e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');snd.gate();}
 if(G.y<gy+5)if(Math.random()<dt*46*(1-(G.y-gy)/5)*1.6)fx.groundDust(0,gy,rnd(-1,4),1-(G.y-gy)/6);
 const h=obs.hit(G.dist,C)||C.some(c=>c.y-c.r*.8<height(0,G.dist-c.z));if(h&&!G.god){G.why=h===true?{k:'ground',y:G.y}:{k:h.g.k,i:h.g.i,dy:+(G.y-h.g.y).toFixed(2),gap:+h.g.gap.toFixed(1),dz:+(G.dist-h.g.s).toFixed(1),vy:+G.vy.toFixed(1),mv:!!h.g.mv,hitY:+(h.y-h.g.y).toFixed(1)};crash();}}
let boot=0;
function update(real){
 const dt=Math.min(real,.05)*G.ts;G.time+=dt;let scroll=0;const d0=G.dist;
 if(G.state=='play'){const n=Math.ceil(dt/.0085);for(let i=0;i<n&&G.state=='play';i++)sim(dt/n);}
 else if(G.state=='menu'){G.sp2=damp(G.sp2||15,G.launch?60:15,G.launch?3:20,dt);G.dist+=G.sp2*dt;if(G.dist>ZLEN*2.05){G.dist=G.dist;if(G.dist>ZLEN*2.05&&!G.lp){G.lp=1;wipe(()=>{G.lp=0;if(G.state=='menu')world(ZLEN*1.18,Math.random()*1e9|0);});}}G.y=17+Math.sin(G.time*.8)*.5;G.vy=Math.cos(G.time*.8)*.9;G.th=G.launch?damp(G.th,1,9,dt):.25+.2*Math.sin(G.time*.7);hero.position.y=G.y;hero.rotation.set(G.vy*.03,0,Math.sin(G.time*.6)*.05);}
 else if(G.state=='crash'||G.state=='over'){crashStep(dt,Math.min(real,.05));}
 scroll=G.dist-d0;const ride=G.state=='play'||G.state=='menu';
 if(ride){hero.rotation.z=damp(hero.rotation.z,noise(G.time*1.3,4)*.09,5,dt);hero.position.x=noise(G.time*.9,8)*.12;const p=hero.rotation.x;fx.trail(0,G.y-Math.sin(p)*4.6,4.6*Math.cos(p),G.th,dt);}
 const z=G.state=='menu'?1.35:zoneAt(G.dist);at.set(z,G.time);const zi=z%5;winLevel.value=at.win.value;clock.value=G.time;G.near=damp(G.near,G.state=='menu'?.55:smooth(1.2,2.1,zi)*smooth(3.4,2.9,zi)*.85+.15,.8,dt);
 if(G.state=='play'){const zz=Math.floor(G.dist/ZLEN);if(zz!=G.zone){if(G.dist>4){G.zone=zz;const q=ZONES[zz%5],e=$('zone');e.children[0].textContent=q.sub;e.children[1].textContent=q.name;e.classList.remove('on');void e.offsetWidth;e.classList.add('on');if(zz)snd.zone();}}$('hdist').textContent=(G.dist/100).toFixed(1);}
 ter.update(G.dist);scn.update(G.dist,dt,G.time);if(G.state!='play')obs.update(G.dist,G.time,coins),G.state=='menu'&&(obs.on.forEach(g=>g.o.forEach(o=>o.position.y=-500)),obs.mark.bar.visible=obs.mark.fill.visible=false);
 trf.update(G.dist,dt,G.time,at,at.state.den,scn.ports);
 coins.m.visible=G.state!='menu';coins.update(G.dist,dt,G.time,G.y+.5,G.state=='play'?(y,z)=>{G.coins++;$('hcoin').textContent=G.coins;const e=$('hc');e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');fx.coin(0,y,z);G.combo=G.time-G.lc<1.3?G.combo+1:0;G.lc=G.time;snd.coin(G.combo);}:null);
 dog.update(dt,{vy:G.vy,thrust:ride?G.th:0,wave:G.state=='menu'&&!G.launch?smooth(.1,.6,Math.sin(G.time*.55)):0,fwd:G.state=='play',look:G.state=='menu'?.75:0,wind:G.state=='over'?.15:1});
 rk.update(dt,G.time,G.th||0,rk.on??1);camera(Math.min(real,.05));fx.update(dt,scroll,cam,at);
 land.update(cam.position,G.dist,G.near,G.time,at.u.hor.value,G.az);dust.update(G.dist,G.time,at,dt);M.pool.color.set(0xffe9c8).multiplyScalar(.10+at.state.night*.75);at.follow(cam,{x:0,z:G.state=='crash'||G.state=='over'?18:0},G.dist);
 const u=post.u;u.t.value=G.time%17;u.exp.value=at.state.exp;u.tint.value.set(...at.state.tint);u.flash.value*=Math.exp(-7*real);u.blur.value=damp(u.blur.value,G.state=='crash'&&G.ct<1.2?1.1:0,6,real);
 snd.fly(G.launch?Math.min(G.th,.35):G.th||0,G.state=='over'?.15:clamp(G.speed/35),smooth(.7,1.1,zi)*smooth(2.3,1.9,zi)+smooth(2.9,3.2,zi),ride?1:0);}
const _restore=restore;restore=function(){clean();_restore();};
// Motion advances in whole display refreshes, which is what the eye sees; the tiny difference to the clock is paid back slowly.
let last=0,raf=0,debt=0,raw=[];function frame(now){requestAnimationFrame(frame);if(raf){raw.push(now-raf);if(raw.length>=90){const t=T;period(raw);if(Math.abs(T-t)>t*.08)pace();raw=[];}}raf=now;if(now-last<(div-.5)*T*1000)return;
 let real=Math.min((now-last)/1000,.25);last=now;const k=Math.round(real/T);if(k>0&&k<5){debt+=real-k*T;const pay=Math.max(-.0006,Math.min(.0006,debt*.05));debt-=pay;real=k*T+pay;if(Math.abs(debt)>.03)debt=0;}else debt=0;if(G.manual||G.paused)return;update(real);R.info.reset();post.render(real);adapt(real);}
if(import.meta.env.DEV||import.meta.env.MODE=='test')window.__dm={HOLD,WAVE,snd,scn:()=>scn,ter:()=>ter,get pace(){return{T,div,load,want,late,seen}},frame,SEAT,seat:()=>seat,G,cam,scene,R,play,home,press,crash,update,obs:()=>obs,dog:()=>dog,rk:()=>rk,post:()=>post,at:()=>at,setQuality,world,get pr(){return pr},get Q(){return Q},draw(){R.info.reset();post.render(.016);},jump(d,s=5){world(d,s);obs.next=d+60;obs.lastY=G.y=14;obs.lastS=d;G.vy=0;G.ready=false;camP=null;obs.i=8;},run(t,dt=1/60){for(let i=0;i<t/dt;i++)update(dt);}};
init().catch(e=>{console.error(e);$('lt').textContent='Could not start: '+e.message;});

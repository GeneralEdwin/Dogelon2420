// Streaming heightfield. s = metres along the route (world z = travelled - s).
import * as THREE from 'three';
import {noise,fbm,ridged,smooth,clamp,lerp,hash} from '../core/util.js';
import {TX} from '../render/materials.js';
export const ZLEN=620;
// transport corridor: one continuous twin-track viaduct on the left, one four-lane highway on the right
export const RAILX=-44,ROADX=40,ROADY=2.5;
//        dune  cliffs  craters
const AMP=[[1.0,1.0,1],[.32,.3,.35],[1.0,.62,.8],[.35,.45,.4],[.28,.25,.2]];
export const zoneAt=s=>{const z=Math.max(s,0)/ZLEN;const i=Math.floor(z),f=z-i;return i+smooth(.8,1,f);};
const amp=(s,k)=>{const z=Math.max(0,s)/ZLEN,i=Math.floor(z),f=smooth(.72,1.1,z-i),g=smooth(-.28,.1,z-i);const a=AMP[(i+4)%5][k],b=AMP[i%5][k],c=AMP[(i+1)%5][k];return i==0&&z<.1?b:lerp(lerp(a,b,g),c,f);};
export function height(x,s){let h=wild(x,s);const a=Math.abs(x-ROADX),b=Math.abs(x-RAILX);if(a<36)h=lerp(ROADY-.75+noise(x*.13,s*.16+9)*.16-smooth(10,14,a)*.5,h,smooth(12.5,36,a));if(b<30){const e=h-5.2;if(e>0)h-=e*e/(e+2)*(1-smooth(11,30,b));}return h;}
function wild(x,s){
 const ax=Math.abs(x),near=smooth(6,70,ax),far=smooth(110,420,ax-70*noise(s*.004,3)*1.5);
 const d=amp(s,0),c=amp(s,1),k=amp(s,2);
 let h=(fbm(x*.011,s*.011,3)*13*near+noise(x*.045+4,s*.045)*1.5*(.35+near)+noise(x*.13,s*.16+9)*.35)*(.35+.65*d);
 // wind-sculpted dune crests
 const w=fbm(x*.004,s*.004,2)*3;const du=1-Math.abs(((x*.018+s*.007+w)%1+1)%1*2-1);h+=Math.pow(du,1.8)*7.5*near*d*(1-far*.7);
 // mesas and canyon walls
 const m=ridged(x*.0021+7,s*.0021,5);const terr=smooth(.42,.6,m+fbm(x*.012,s*.012,3)*.13);
 h+=far*c*(terr*95+smooth(.55,.85,m)*85+m*18);
 // impact craters
 if(k>.05&&ax>45){const cs=170,X=Math.floor(x/cs),S=Math.floor(s/cs);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const hx=hash(X+i,S+j);if(hx>.42)continue;const r=22+hash(X+i+91,S+j)*52,cx=(X+i+.5+(hash(X+i,S+j+77)-.5)*.6)*cs,sy=(S+j+.5+(hash(X+i+5,S+j+7)-.5)*.6)*cs;if(Math.abs(cx)<r+34)continue;const q=Math.hypot(x-cx,s-sy)/r;if(q<1.7){const rim=Math.exp(-Math.pow((q-1)*4.2,2))*r*.13,bowl=q<1?-(1-q*q)*r*.24:0;h+=(rim+bowl)*k*(1+.25*noise(x*.2,s*.2));}}}
 return h;}
const L=130,NZ=64,NX=160,Z_=0;
const xs=[];for(let i=0;i<=NX;i++){const u=i/NX;const t=u*2-1.0;/* biased to the visible left side */xs.push(t<0?-(26*-t*1.2+1750*Math.pow(-t,3.1)):(26*t*1.2+1750*Math.pow(t,3.1)));}
export class Terrain{
 constructor(scene){this.scene=scene;const t=TX;
  this.mat=new THREE.MeshStandardMaterial({roughness:1,metalness:0,envMapIntensity:.8});
  this.mat.onBeforeCompile=s=>{Object.assign(s.uniforms,{sC:{value:t.sand.map},sN:{value:t.sand.normal},rC:{value:t.rock.map},rN:{value:t.rock.normal},nz:{value:t.noise}});
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 ws;varying vec3 wP;varying vec3 wN;').replace('#include <begin_vertex>','#include <begin_vertex>\nwP=vec3(ws.x,position.y,ws.y);wN=normal;');
   Object.assign(s.uniforms,{gC:{value:t.gravel.map},gN:{value:t.gravel.normal},bC:{value:t.bed.map},bN:{value:t.bed.normal}});
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D sC,sN,rC,rN,gC,gN,bC,bN,nz;varying vec3 wP;varying vec3 wN;vec3 gPn;float gRo;').replace('#include <map_fragment>',`
    vec3 N0=normalize(wN);float vd=length(vViewPosition);vec2 p=wP.xz;const mat2 R1=mat2(.829,.559,-.559,.829);vec2 pr=R1*p;const vec2 SD=vec2(.89,.456);
    vec4 n1=texture2D(nz,p*.0037),n2=texture2D(nz,p*.021),n3=texture2D(nz,vec2(p.x*.0062+p.y*.0021,p.y*.0013)+.4);float slope=1.-N0.y;float ne=1.-smoothstep(45.,150.,vd),mid=1.-smoothstep(120.,620.,vd);
    // wind-rippled sand, two rotated layers so no tile ever repeats
    float tb=smoothstep(.4,.6,n2.b);vec4 s1=texture2D(sC,p*.082),s2=texture2D(sC,pr*.057+.37),s3=texture2D(sC,p.yx*.0135+.3);vec4 sa=mix(s1,s2,tb);sa.rgb=mix(sa.rgb,s3.rgb,smoothstep(25.,170.,vd)*.6+.15);
    vec2 a1=texture2D(sN,p*.082).xy*2.-1.,a2=(texture2D(sN,pr*.057+.37).xy*2.-1.)*R1,a3=texture2D(sN,p.yx*.0135+.3).yx*2.-1.;vec2 dS=mix(a1,a2,tb)*.62*mid+a3*.5;
    // desert pavement
    float tg=smoothstep(.35,.65,n2.r);vec4 g1=texture2D(gC,p*.178),g2=texture2D(gC,pr*.121+.6),g3=texture2D(gC,p*.031);vec4 gv=mix(g1,g2,tg);gv.rgb=mix(gv.rgb,g3.rgb,smoothstep(18.,110.,vd)*.65+.12);
    vec2 dG=mix(texture2D(gN,p*.178).xy*2.-1.,(texture2D(gN,pr*.121+.6).xy*2.-1.)*R1,tg)*1.05*mid+(texture2D(gN,p*.031).xy*2.-1.)*.4;
    // bedrock slabs
    vec4 bd=texture2D(bC,pr*.066);vec2 dB=(texture2D(bN,pr*.066).xy*2.-1.)*R1*1.05*mix(.35,1.,mid);bd.rgb=mix(bd.rgb,texture2D(bC,p*.017+.2).rgb,.35);
    // cliffs
    vec3 bw=pow(abs(N0),vec3(4.));bw/=bw.x+bw.y+bw.z;float rs=.034;vec3 rk=texture2D(rC,wP.zy*rs).rgb*bw.x+texture2D(rC,p*rs).rgb*bw.y+texture2D(rC,wP.xy*rs).rgb*bw.z;vec3 rk2=texture2D(rC,wP.zy*.006).rgb*bw.x+texture2D(rC,p*.006).rgb*bw.y+texture2D(rC,wP.xy*.006).rgb*bw.z;rk=mix(rk,rk2,.45)*1.12;
    float str=.5+.5*sin(wP.y*.42+n2.r*7.+n1.r*9.);rk*=mix(.78,1.2,str*smoothstep(.2,.5,slope));
    vec2 rY=texture2D(rN,p*rs).xy*2.-1.,rX=texture2D(rN,wP.zy*rs).xy*2.-1.,rZ=texture2D(rN,wP.xy*rs).xy*2.-1.,qY=texture2D(rN,p*.006).xy*2.-1.,qX=texture2D(rN,wP.zy*.006).xy*2.-1.,qZ=texture2D(rN,wP.xy*.006).xy*2.-1.;
    vec3 dR=(vec3(0.,rX.y+qX.y,rX.x+qX.x)*bw.x+vec3(rY.x+qY.x,0.,rY.y+qY.y)*bw.y+vec3(rZ.x+qZ.x,rZ.y+qZ.y,0.)*bw.z)*1.05;
    // height blend: sand settles between the stones and in the cracks instead of cross-fading
    vec4 w=vec4(.52+sa.a*.22,smoothstep(.36,.66,n1.g*.55+n2.g*.5)*.85+gv.a*.36,smoothstep(.60,.76,n1.b*.62+n2.r*.42)*1.02+bd.a*.34-.06,smoothstep(.11,.34,slope+(n2.g-.5)*.16+(n1.r-.5)*.14)*1.9);
    float mx=max(max(w.x,w.y),max(w.z,w.w));w=max(w-mx+.17,0.);w/=w.x+w.y+w.z+w.w;
    // stones and slab edges throw their own short shadows
    float sh=0.;if(vd<150.){float h0=mix(g1.a,g2.a,tg);float hs=max(mix(texture2D(gC,(p+SD*.07)*.178).a,texture2D(gC,R1*(p+SD*.07)*.121+.6).a,tg)-h0-.10,mix(texture2D(gC,(p+SD*.16)*.178).a,texture2D(gC,R1*(p+SD*.16)*.121+.6).a,tg)-h0-.22);
     float hb=max(texture2D(bC,R1*(p+SD*.12)*.066).a-bd.a-.09,texture2D(bC,R1*(p+SD*.3)*.066).a-bd.a-.2);sh=(clamp(hs*3.4,0.,1.)*w.y+clamp(hb*4.,0.,1.)*w.z)*ne;}
    float cav=mix(1.,.66+.5*sa.a,mid*.5)*w.x+mix(1.,.74+.6*gv.a,mid)*w.y+mix(1.,.72+.38*bd.a,mid)*w.z+w.w;
    vec3 cs=sa.rgb*vec3(.86,.70,.58),cg=gv.rgb*vec3(.84,.74,.66),cb=bd.rgb*vec3(.98,.84,.72),cr=rk*vec3(.94,.76,.65);
    // dark basaltic sand streaked out by the prevailing wind, bright airfall dust elsewhere
    float dk=smoothstep(.50,.68,n3.r+(n2.r-.5)*.22);cs*=mix(vec3(1.),vec3(.50,.52,.56),dk*.8);cg*=mix(vec3(1.),vec3(.72,.74,.78),dk*.6);
    vec3 c=(cs*w.x+cg*w.y+cb*w.z+cr*w.w)*mix(vec3(.80,.74,.70),vec3(1.16,1.10,1.02),n1.r)*(.9+.2*n2.b)*cav;diffuseColor.rgb=c*(1.-sh*.55);
    gPn=vec3(dS.x*w.x+dG.x*w.y+dB.x*w.z,0.,dS.y*w.x+dG.y*w.y+dB.y*w.z)+dR*w.w;gRo=.95*w.x+.9*w.y+.84*w.z+.88*w.w;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRo;')
    .replace('#include <normal_fragment_maps>','{vec3 pn=gPn;pn.z*=-1.;/* s runs opposite to world z */normal=normalize(normal+mat3(viewMatrix)*pn);}');};
  this.back=300;this.ahead=1560;this.chunks=[];this.on=[];}
 make(){const g=new THREE.BufferGeometry(),n=(NX+1)*(NZ+1);for(const[k,s]of[['position',3],['normal',3],['ws',2]])g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(n*s),s));const I=new Uint16Array(NX*NZ*6);let i=0;for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++){const a=z*(NX+1)+x,b=a+NX+1;I.set([a,a+1,b,b,a+1,b+1],i);i+=6;}g.setIndex(new THREE.BufferAttribute(I,1));const m=new THREE.Mesh(g,this.mat);m.receiveShadow=true;m.frustumCulled=false;this.scene.add(m);return m;}
 // chunks are built a few rows per frame, far beyond the haze, so flying never waits for terrain
 begin(m,ci){m.userData.ci=ci;m.userData.row=0;m.userData.E??=new Float32Array((NZ+3)*(NX+1));m.visible=false;}
 work(m,rows){const u=m.userData,ci=u.ci,g=m.geometry,E=u.E,s0=ci*L,dz=L/NZ,w=NX+1;for(;rows>0&&u.row<NZ+3;rows--,u.row++){const s=s0+(u.row-1)*dz,r=u.row*w;for(let x=0;x<w;x++)E[r+x]=height(xs[x],s);}if(u.row<NZ+3)return;
  const P=g.attributes.position.array,N=g.attributes.normal.array,W=g.attributes.ws.array;let k=0;for(let z=0;z<=NZ;z++)for(let x=0;x<w;x++,k++){const r=(z+1)*w+x,h=E[r];P[k*3]=xs[x];P[k*3+1]=h;P[k*3+2]=-z*dz;W[k*2]=xs[x];W[k*2+1]=s0+z*dz;const a=Math.max(0,x-1),b=Math.min(NX,x+1);const gx=(E[(z+1)*w+b]-E[(z+1)*w+a])/(xs[b]-xs[a]),gz=-(E[r+w]-E[r-w])/(2*dz);const l=1/Math.hypot(gx,1,gz);N[k*3]=-gx*l;N[k*3+1]=l;N[k*3+2]=-gz*l;}
  for(const a in g.attributes)g.attributes[a].needsUpdate=true;u.row=-1;}
 update(dist,all){const c0=Math.floor((dist-this.back)/L),AHEAD=Math.ceil((this.ahead+90+this.back)/L);for(const m of this.chunks)if(m.userData.ci<c0||m.userData.ci>=c0+AHEAD)m.userData.ci=-1e9;
  for(let c=c0;c<c0+AHEAD;c++){if(this.chunks.some(m=>m.userData.ci===c))continue;let m=this.chunks.find(m=>m.userData.ci===-1e9);if(!m){m=this.make();this.chunks.push(m);}this.begin(m,c);if(!all)break;}
  let q=all?1e9:3;for(const m of this.chunks)if(m.userData.ci!==-1e9&&m.userData.row>=0){this.work(m,q);if(!all)break;}
  for(const m of this.chunks){m.visible=m.userData.ci!==-1e9&&m.userData.row<0;m.position.z=dist-m.userData.ci*L;}}
 reset(){for(const m of this.chunks)m.userData.ci=-1e9;}
}

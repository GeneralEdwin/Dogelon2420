// Turns the supplied 1.27M-triangle rig into a light, posable GLB. Skeleton is rebuilt with
// identity-oriented bones at the original pivots, so poses are plain model-space rotations.
import {Document,NodeIO} from '@gltf-transform/core';
import {weldPrimitive,simplifyPrimitive,quantize} from '@gltf-transform/functions';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptSimplifier as S} from 'meshoptimizer';
import sharp from 'sharp';
await S.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const src=await io.read('assets-src/dogelon.glb');const r=src.getRoot();
const J=r.listSkins()[0].listJoints();
const B={hips:['',0,.631,-.009],tail1:['hips',0,.566,-.136],tail2:['tail1',0,.595,-.191],
 spine1:['hips',0,.631,-.009],spine2:['spine1',0,.749,0],spine3:['spine2',0,.869,.01],neck:['spine3',0,.972,.018],head:['neck',0,1.009,.021],jaw:['head',0,1.063,.077]};
for(const [s,x] of [['L',1],['R',-1]]){Object.assign(B,{
 ['shoulder'+s]:['spine3',.033*x,.897,-.013],['arm'+s]:['shoulder'+s,.183*x,.878,-.013],['forearm'+s]:['arm'+s,.282*x,.833,-.016],['hand'+s]:['forearm'+s,.447*x,.761,.017],
 ['thumb'+s]:['hand'+s,.474*x,.741,.05],['finger'+s]:['hand'+s,.482*x,.753,.017],
 ['thigh'+s]:['hips',.097*x,.515,-.003],['leg'+s]:['thigh'+s,.097*x,.291,.037],['foot'+s]:['leg'+s,.101*x,.091,.004],['toes'+s]:['foot'+s,.102*x,.043,.074],
 ['coat'+s]:['spine3',.099*x,.927,.094],['coatLow'+s]:['spine1',.075*x,.70,.13],['flap'+s]:['spine2',.164*x,.775,0],['flapLow'+s]:['hips',.164*x,.69,0],
 ['earA'+s]:['head',.118*x,1.327,-.016],['earB'+s]:['earA'+s,.124*x,1.373,-.005],
 ['eye'+s]:['head',.107*x,1.163,.138],['lidT'+s]:['head',.107*x,1.163,.138],['lidB'+s]:['head',.107*x,1.163,.138],
 ['brow'+s]:['head',.107*x,1.225,.14],['smile'+s]:['head',.084*x,1.053,.213]});}
const H={'':[.071,1.319,.099],'001':[.036,1.34,.091],'002':[.021,1.323,.11],'003':[.053,1.318,.11],'004':[-.073,1.334,-.139],'005':[-.14,1.333,-.163],'006':[-.196,1.263,-.022],'007':[-.197,1.269,-.079],'008':[.162,1.336,-.083],'009':[.192,1.335,-.12],'010':[.023,1.366,-.095]};
for(const k in H)B['hair'+k]=['head',...H[k]];
const names=Object.keys(B);
const map=n=>{let m=n.match(/\.(l|r)$/);const s=m?(m[1]=='l'?'L':'R'):'';const b=n.replace(/\.(l|r|x)$/,'');
 if(m=b.match(/^bbones_0(\d)(?:_dupli_(\d+))?$/)){if(!s)return 'hair'+(m[2]||'');if(m[2])return (m[1]=='1'?'flap':'flapLow')+s;return (m[1]=='1'?'coat':'coatLow')+s;}
 const t=[[/^root/,'hips'],[/^c_tail_00/,'tail1'],[/^c_tail_01/,'tail2'],[/^spine_01/,'spine1'],[/^spine_02/,'spine2'],[/^spine_03/,'spine3'],[/^neck/,'neck'],[/^(jawbone|c_lips_bot|c_chin)/,'jaw'],[/^c_lips_corner/,'smile'+s],
 [/^c_eyelid_top/,'lidT'+s],[/^c_eyelid_bot/,'lidB'+s],[/^c_eyelid_corner/,'head'],[/^c_eye(_offset|_ref_track)?$/,'eye'+s],[/^c_eyebrow/,'brow'+s],[/^c_ear_01/,'earA'+s],[/^c_ear_02/,'earB'+s],
 [/^shoulder/,'shoulder'+s],[/^(c_arm_twist|arm_stretch)/,'arm'+s],[/^forearm/,'forearm'+s],[/^hand/,'hand'+s],[/thumb/,'thumb'+s],[/index/,'finger'+s],[/^thigh/,'thigh'+s],[/^leg/,'leg'+s],[/^foot/,'foot'+s],[/^toes/,'toes'+s]];
 for(const [q,v] of t)if(q.test(b))return v;return 'head';};
const jm=J.map(n=>names.indexOf(map(n.getName())));
const target={'Body':34000,'Brows':2600,'Coat':15000,'Shirt':6000,'Hair Strand.001':20000,'Hair Strand.002':6000,'short_hair':28000,'short_hair.001':4000,'short_hair.002':38000,'short_hair.013':18000,'Arm Buttons':900,'Shirt Buttons':500,'Pockets':600,'Nose':600,'Eyes':900,'Sphere':120,'Sphere.001':120};
const eyeOf={'Sphere':'eyeL','Sphere.001':'eyeR'};
const out=new Document(),buf=out.createBuffer(),scene=out.createScene();
const nodes={};for(const n of names){const [p,...q]=B[n];const o=out.createNode(n);const pp=p?B[p].slice(1):[0,0,0];o.setTranslation(q.map((v,i)=>v-pp[i]));(p?nodes[p]:scene).addChild(o);nodes[n]=o;}
const ibm=new Float32Array(names.length*16);names.forEach((n,i)=>{const [,x,y,z]=B[n];ibm.set([1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1],i*16)});
const skin=out.createSkin('dogelon').setInverseBindMatrices(out.createAccessor().setType('MAT4').setArray(ibm).setBuffer(buf));names.forEach(n=>skin.addJoint(nodes[n]));skin.setSkeleton(nodes.hips);
const matKey=m=>({'Cloths':'cloth','Material.001':'body','Material.002':'eye','Material':'glint'}[m]||'hair');
const mats={};const groups={};let before=0;
for(const n of r.listNodes()){const m=n.getMesh();if(!m)continue;for(const p of m.listPrimitives()){
 for(const s of p.listSemantics())if(/COLOR|TANGENT/.test(s))p.setAttribute(s,null);
 // remap + merge weights
 const ja=p.getAttribute('JOINTS_0').clone(),wa=p.getAttribute('WEIGHTS_0').clone(),c=ja.getCount();const nj=new Uint8Array(c*4),nw=new Float32Array(c*4),a=[],b=[];
 for(let i=0;i<c;i++){ja.getElement(i,a);wa.getElement(i,b);const w={};for(let k=0;k<4;k++)if(b[k]>0){const t=eyeOf[n.getName()]?names.indexOf(eyeOf[n.getName()]):jm[a[k]];w[t]=(w[t]||0)+b[k];}
  const e=Object.entries(w).sort((x,y)=>y[1]-x[1]);const sum=e.reduce((s,x)=>s+x[1],0)||1;e.forEach(([k,v],q)=>{nj[i*4+q]=+k;nw[i*4+q]=v/sum});}
 p.setAttribute('JOINTS_0',ja.setArray(nj));p.setAttribute('WEIGHTS_0',wa.setArray(nw));
 const t0=p.getIndices().getCount()/3;before+=t0;weldPrimitive(p);
 const ratio=Math.min(1,target[n.getName()]/t0);if(ratio<1)simplifyPrimitive(p,{simplifier:S,ratio,error:/air/.test(n.getName())?.004:.02});
 const k=matKey(p.getMaterial().getName());const g=groups[k]??={POSITION:[],NORMAL:[],TEXCOORD_0:[],JOINTS_0:[],WEIGHTS_0:[],idx:[],n:0};
 const im=new Map();const ind=p.getIndices();const at=Object.keys(g).filter(s=>/[A-Z]/.test(s)).map(s=>[g[s],p.getAttribute(s)]);
 for(let i=0;i<ind.getCount();i++){const v=ind.getScalar(i);let q=im.get(v);if(q===undefined){q=g.n++;im.set(v,q);for(const [dst,acc] of at){acc.getElement(v,a);for(let z=0;z<acc.getElementSize();z++)dst.push(a[z]);}}g.idx.push(q);}
 console.log(n.getName(),t0,'->',ind.getCount()/3);
}}
// Lift every hair vertex clear of the skin, and mark the scalp under it so fur never pokes through
{const b=groups.body,h=groups.hair,C=.03,key=(x,y,z)=>Math.floor(x/C)+','+Math.floor(y/C)+','+Math.floor(z/C);
 const grid=P=>{const m=new Map();for(let i=0;i<P.length/3;i++){if(P[i*3+1]<.95)continue;const k=key(P[i*3],P[i*3+1],P[i*3+2]);(m.get(k)??m.set(k,[]).get(k)).push(i);}return m;};
 const near=(m,P,x,y,z,n=1)=>{const o=[],X=Math.floor(x/C),Y=Math.floor(y/C),Z=Math.floor(z/C);for(let a=-n;a<=n;a++)for(let q=-n;q<=n;q++)for(let c=-n;c<=n;c++)for(const i of m.get((X+a)+','+(Y+q)+','+(Z+c))||[]){o.push([Math.hypot(P[i*3]-x,P[i*3+1]-y,P[i*3+2]-z),i]);}return o.sort((p,q)=>p[0]-q[0]);};
 const gb=grid(b.POSITION);let mv=0;for(let i=0;i<h.n;i++){const p=h.POSITION.slice(i*3,i*3+3);const c=near(gb,b.POSITION,...p,1).slice(0,5);if(!c.length)continue;let d=0,w=0,n=[0,0,0];for(const[r,j]of c){const k=1/(r+.002);const N=b.NORMAL.slice(j*3,j*3+3);d+=k*N.reduce((s,v,q)=>s+v*(p[q]-b.POSITION[j*3+q]),0);n=n.map((v,q)=>v+N[q]*k);w+=k;}d/=w;const l=Math.hypot(...n)||1;if(d<.016&&d>-.07){const t=.007+.009*Math.exp((d-.016)/.009);for(let q=0;q<3;q++)h.POSITION[i*3+q]+=n[q]/l*(t-d);mv++;}}
 const gh=grid(h.POSITION);b.HM=new Float32Array(b.n);let hm=0;for(let i=0;i<b.n;i++){const y=b.POSITION[i*3+1];if(y<.98)continue;const c=near(gh,h.POSITION,b.POSITION[i*3],y,b.POSITION[i*3+2],1)[0];if(!c)continue;const v=Math.min(1,Math.max(0,(.027-c[0])/.012));b.HM[i]=v;if(v>.5)hm++;}
 // relax the mask over the surface so the hairline is a smooth curve (seam twins share a slot)
 {const id=new Map(),own=new Int32Array(b.n);for(let i=0;i<b.n;i++){const k=b.POSITION.slice(i*3,i*3+3).map(v=>v.toFixed(5)).join();own[i]=id.get(k)??(id.set(k,i),i);}const V=new Float32Array(b.n);for(let i=0;i<b.n;i++)V[own[i]]=Math.max(V[own[i]],b.HM[i]);for(let q=0;q<9;q++){const s=new Float32Array(b.n),w=new Float32Array(b.n);for(let t=0;t<b.idx.length;t+=3)for(let e=0;e<3;e++){const u=own[b.idx[t+e]],v=own[b.idx[t+(e+1)%3]];s[u]+=V[v];w[u]++;s[v]+=V[u];w[v]++;}for(let i=0;i<b.n;i++)if(w[i])V[i]=V[i]*.4+s[i]/w[i]*.6;}for(let i=0;i<b.n;i++)b.HM[i]=V[own[i]];}
 console.log('hair lifted',mv,'/',h.n,'scalp',hm);}
let tot=0;const T={POSITION:['VEC3',Float32Array],NORMAL:['VEC3',Float32Array],TEXCOORD_0:['VEC2',Float32Array],JOINTS_0:['VEC4',Uint8Array],WEIGHTS_0:['VEC4',Float32Array]};
for(const k in groups){const g=groups[k];const p=out.createPrimitive().setMaterial(mats[k]??=out.createMaterial(k));for(const s in T)p.setAttribute(s,out.createAccessor().setType(T[s][0]).setArray(new T[s][1](g[s])).setBuffer(buf));if(g.HM)p.setAttribute('_HM',out.createAccessor().setType('SCALAR').setArray(g.HM).setBuffer(buf));p.setIndices(out.createAccessor().setType('SCALAR').setArray(new Uint32Array(g.idx)).setBuffer(buf));tot+=g.idx.length/3;
 scene.addChild(out.createNode('mesh_'+k).setMesh(out.createMesh(k).addPrimitive(p)).setSkin(skin));}
await out.transform(quantize({quantizePosition:16,quantizeTexcoord:14,quantizeWeight:8,quantizationVolume:'scene',pattern:/^(NORMAL|TEXCOORD_0|WEIGHTS_0)$/}));
await io.write('src/assets/dogelon.glb',out);console.log('triangles',before,'->',tot);
const tx=n=>'assets-src/tex_'+n+'.png';
await Promise.all([[tx('Cloths_Base_color'),'cloth_color',1024],[tx('Cloths_Roughness'),'cloth_rough',512],[tx('Body_Base_color'),'body_color',2048],[tx('Body_Roughness'),'body_rough',512]].map(([a,b,s])=>sharp(a).removeAlpha().resize(s).jpeg({quality:88}).toFile(`src/assets/${b}.jpg`)));

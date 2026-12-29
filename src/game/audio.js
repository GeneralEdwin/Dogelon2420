// Everything is synthesised live with WebAudio: engine, wind, city hum, explosion, score.
import {clamp,lerp} from '../core/util.js';
// The menu theme: a bright retro space adventure at 112 beats a minute. Its chords, a bass that bounces in octaves and a hook on a 3-3-2 rhythm.
const BPM=112,CH=[[41,57,60,64],[43,59,62,67],[40,59,62,67],[45,60,64,67],[41,57,60,64],[43,59,62,67],[48,60,64,67],[43,59,62,65]];
// Per bar: [midi, start, length] in sixteenths.
const HOOK=[[[76,0,3],[79,3,3],[81,6,4],[79,10,2],[76,12,4]],[[74,0,3],[76,3,3],[79,6,6],[74,12,4]],[[71,0,3],[74,3,3],[76,6,8]],[[72,0,3],[71,3,3],[69,6,4],[72,10,2],[74,12,4]],
 [[76,0,3],[79,3,3],[81,6,4],[84,10,6]],[[83,0,3],[79,3,3],[74,6,6],[79,12,4]],[[79,0,3],[76,3,3],[72,6,8]],[[74,4,2],[76,6,2],[77,8,4],[74,12,4]]];
// the answer: long notes over a half-empty bar, before the hook returns
const LONG=[[[72,0,12],[76,12,4]],[[74,0,16]],[[71,0,12],[74,12,4]],[[72,0,16]],[[76,0,12],[77,12,4]],[[79,0,16]],[[76,0,8],[72,8,8]],[[74,0,16]]];
export class Sound{
 constructor(){this.sfx=.8;this.mus=.55;this.on=false;this.menu=true;}
 start(){if(this.x){if(this.x.state!='running')this.x.resume();return;}const X=this.x=new (window.AudioContext||window.webkitAudioContext)();
  const comp=X.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=5;comp.connect(X.destination);this.out=X.createGain();this.out.gain.value=this.muted?0:.9;this.out.connect(comp);
  this.S=X.createGain();this.S.gain.value=this.sfx;this.S.connect(this.out);this.Mu=X.createGain();this.Mu.gain.value=this.mus;this.mf=X.createBiquadFilter();this.mf.type='lowpass';this.mf.frequency.value=16000;this.Mu.connect(this.mf);this.mf.connect(this.out);
  // engine and wind have their own level: low in the menu, and never at full strength at once
  this.En=X.createGain();this.En.gain.value=0;this.En.gain.setTargetAtTime(this.menu?.2:1,X.currentTime,.8);this.En.connect(this.S);
  this.Mn=X.createGain();this.Mn.gain.value=0;this.Mn.gain.setTargetAtTime(this.menu?1.2:0,X.currentTime,.7);this.Mn.connect(this.Mu);
  const dl=this.dl=X.createDelay(1),fb=X.createGain(),df=X.createBiquadFilter();dl.delayTime.value=60/BPM*.75;fb.gain.value=.36;df.type='lowpass';df.frequency.value=2300;this.pu=X.createGain();this.pu.connect(this.Mn);dl.connect(df);df.connect(fb);fb.connect(dl);df.connect(this.Mn);
  const n=X.sampleRate*3,b=this.nb=X.createBuffer(1,n,X.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const br=this.bb=X.createBuffer(1,n,X.sampleRate),e=br.getChannelData(0);let l=0;for(let i=0;i<n;i++){l=(l+.02*(Math.random()*2-1))/1.02;e[i]=l*3.5*Math.min(1,(n-i)/2000,i/2000);}
  const ir=X.createBuffer(2,X.sampleRate*3.2,X.sampleRate);for(let c=0;c<2;c++){const q=ir.getChannelData(c);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/q.length,2.8);}this.rv=X.createConvolver();this.rv.buffer=ir;const rg=X.createGain();rg.gain.value=.4;this.rv.connect(rg);this.rs=X.createGain();this.rs.gain.value=.45;this.rs.connect(this.rv);rg.connect(this.out);this.mr=X.createGain();this.mr.gain.value=this.mus/.55;this.mr.connect(this.rs);
  const loop=(buf,type,f,q,g)=>{const s=X.createBufferSource();s.buffer=buf;s.loop=true;const F=X.createBiquadFilter();F.type=type;F.frequency.value=f;F.Q.value=q;const G=X.createGain();G.gain.value=g;s.connect(F);F.connect(G);G.connect(this.En);s.start(0,Math.random()*2);return{F,G,s};};
  this.eng=loop(br,'lowpass',240,.8,0);this.jet=loop(b,'bandpass',900,.6,0);this.wind=loop(b,'bandpass',500,1.1,0);this.city=loop(br,'bandpass',190,1.4,0);
  this.o1=X.createOscillator();this.o1.type='sawtooth';this.o1.frequency.value=46;this.o2=X.createOscillator();this.o2.type='triangle';this.o2.frequency.value=69;const of=X.createBiquadFilter();of.type='lowpass';of.frequency.value=170;this.og=X.createGain();this.og.gain.value=0;this.o1.connect(of);this.o2.connect(of);of.connect(this.og);this.og.connect(this.En);this.o1.start();this.o2.start();
  this.step=0;this.nt=X.currentTime+.1;this.tm=setInterval(()=>this.music(),60);}
 mute(m){this.muted=m;if(this.x)this.out.gain.setTargetAtTime(m?0:.9,this.x.currentTime,.03);}
 vol(s,m){this.sfx=s;this.mus=m;if(this.x){this.S.gain.setTargetAtTime(s,this.x.currentTime,.05);this.Mu.gain.setTargetAtTime(m,this.x.currentTime,.05);this.mr.gain.setTargetAtTime(m/.55,this.x.currentTime,.05);}}
 pause(p){if(this.x)p?this.x.suspend():this.x.resume();}
 fly(th,sp,civ,alive){if(!this.x)return;const t=this.x.currentTime,a=(p,v,k=.06)=>p.setTargetAtTime(v,t,k);a(this.eng.G.gain,alive*(.34+th*.4));a(this.eng.F.frequency,190+th*520);a(this.jet.G.gain,alive*(.015+th*.085));a(this.jet.F.frequency,700+th*1500);a(this.wind.G.gain,.02+sp*.045,.2);a(this.wind.F.frequency,380+sp*420+Math.sin(t*.7)*110,.2);a(this.city.G.gain,civ*.3,.6);a(this.og.gain,alive*(.05+th*.1));a(this.o1.frequency,44+th*26,.09);a(this.o2.frequency,66+th*42,.09);}
 nz(buf,dur,type,f0,f1,g,q=.7,dly=0,rev=.5,pan=0){const X=this.x,t=X.currentTime+dly,s=X.createBufferSource();s.buffer=buf;s.loop=true;const F=X.createBiquadFilter();F.type=type;F.Q.value=q;F.frequency.setValueAtTime(f0,t);F.frequency.exponentialRampToValueAtTime(f1,t+dur);const G=X.createGain();G.gain.setValueAtTime(0.0001,t);G.gain.linearRampToValueAtTime(g,t+.006);G.gain.exponentialRampToValueAtTime(.0008,t+dur);const p=X.createStereoPanner();p.pan.value=pan;s.connect(F);F.connect(G);G.connect(p);p.connect(this.S);if(rev){const r=X.createGain();r.gain.value=rev;p.connect(r);r.connect(this.rs);}s.start(t,Math.random()*2);s.stop(t+dur+.05);}
 tone(f0,f1,dur,g,type='sine',dly=0,rev=.4,dst){const X=this.x,t=X.currentTime+dly,o=X.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);const G=X.createGain();G.gain.setValueAtTime(.0001,t);G.gain.linearRampToValueAtTime(g*this.sfxScale(),t+.005);G.gain.exponentialRampToValueAtTime(.0005,t+dur);o.connect(G);G.connect(dst||this.S);if(rev){const r=X.createGain();r.gain.value=rev;G.connect(r);r.connect(this.rs);}o.start(t);o.stop(t+dur+.05);}
 sfxScale(){return 1;}
 level(p,v,k){if(!this.x)return;const t=this.x.currentTime;p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.setTargetAtTime(v,t,k);}
 /** menu on: the theme starts from the top. menu off: the flight music starts on its own first bar */
 scene(menu){if(menu!=this.menu){this.step=0;if(this.x)this.nt=this.x.currentTime+.12;}this.hush=false;this.menu=menu;if(!this.x)return;this.level(this.En.gain,menu?.2:1,menu?.3:1.1);this.level(this.Mn.gain,menu?1.2:0,menu?.5:.4);}
 /** pulling away from the menu: a soft breath of air, no blast */
 launch(){if(!this.x)return;this.hush=true;this.level(this.En.gain,.34,.5);this.level(this.Mn.gain,0,.45);const X=this.x,t=X.currentTime,s=X.createBufferSource(),F=X.createBiquadFilter(),G=X.createGain();s.buffer=this.nb;F.type='bandpass';F.Q.value=.8;F.frequency.setValueAtTime(320,t);F.frequency.exponentialRampToValueAtTime(1300,t+.9);G.gain.setValueAtTime(.0001,t);G.gain.linearRampToValueAtTime(.045,t+.5);G.gain.exponentialRampToValueAtTime(.0006,t+1.5);s.connect(F);F.connect(G);G.connect(this.S);const r=X.createGain();r.gain.value=.5;G.connect(r);r.connect(this.rs);s.start(t);s.stop(t+1.55);}
 boost(){if(!this.x)return;this.nz(this.nb,.28,'bandpass',500,1900,.11,.8,0,.1);this.tone(95,58,.2,.16,'sine',0,0);}
 coin(k=0){if(!this.x)return;const p=[1,1.122,1.26,1.498,1.682,2][k%6];for(const[f,g,d]of[[1318,.13,.5],[1976,.1,.7],[2637*1.003,.06,.9],[3951,.03,.5]])this.tone(f*p,f*p*.998,d,g,'sine',f>1400?.055:0,.6);}
 gate(){if(!this.x)return;this.nz(this.nb,.38,'bandpass',1300,260,.1,1,0,.3,.3);this.tone(523,784,.13,.035,'triangle',0,.5);}
 zone(){if(!this.x)return;for(const[f,d]of[[220,0],[330,.12],[440,.24],[660,.36]])this.tone(f,f*1.001,1.5,.07,'triangle',d,1);this.nz(this.nb,1.3,'bandpass',300,2600,.05,1,0,.8);}
 crash(){if(!this.x)return;this.tone(150,24,1.6,.45,'sine',0,.2);this.tone(82,20,2.2,.32,'triangle',.02,.2);this.nz(this.nb,.13,'highpass',2600,900,.3,.7,0,.5);this.nz(this.nb,1.5,'lowpass',5200,110,.5,.6,.01,.9);this.nz(this.bb,3.2,'lowpass',900,50,.75,.5,.03,.8);for(let i=0;i<17;i++){const d=.3+Math.random()*2.1;this.tone(500+Math.random()*2600,300+Math.random()*900,.1+Math.random()*.22,.025*(1-d/3),'square',d,.7);this.nz(this.nb,.09,'bandpass',1500+Math.random()*3500,800,.05*(1-d/3),4,d,.6,Math.random()*2-1);}
  this.mf.frequency.setTargetAtTime(320,this.x.currentTime,.08);}
 fall(){if(!this.x)return;this.nz(this.nb,2.2,'bandpass',500,2100,.16,1.6,.4,.3);}
 thud(){if(!this.x)return;this.tone(120,30,.5,.95,'sine',0,.2);this.nz(this.bb,.7,'lowpass',700,80,1.5,.6,0,.4);this.nz(this.nb,.9,'lowpass',1800,200,.24,.5,.04,.4);}
 calm(){if(this.x)this.mf.frequency.setTargetAtTime(16000,this.x.currentTime,.5);}
 ui(){if(this.x)this.tone(740,1110,.09,.06,'triangle',0,.3);}
 note(f,t,d,g,type,cut,rev=.6,det=0,dst=this.Mu,echo=0){const X=this.x,o=X.createOscillator(),F=X.createBiquadFilter(),G=X.createGain();o.type=type;o.frequency.value=f;o.detune.value=det;F.type='lowpass';F.frequency.setValueAtTime(cut,t);F.frequency.exponentialRampToValueAtTime(Math.max(80,cut*.35),t+d);G.gain.setValueAtTime(.0001,t);G.gain.linearRampToValueAtTime(g,t+Math.min(.5*d,d>1?.7:.012));G.gain.exponentialRampToValueAtTime(.0006,t+d);o.connect(F);F.connect(G);G.connect(dst);const r=X.createGain();r.gain.value=rev;G.connect(r);r.connect(this.mr);if(echo){const e=X.createGain();e.gain.value=echo;G.connect(e);e.connect(this.dl);}o.start(t);o.stop(t+d+.05);}
 // the lead: a round, slightly breathy voice that sings, with vibrato only once a note has settled
 sing(f,t,d,g){const X=this.x,G=X.createGain(),F=X.createBiquadFilter(),v=X.createOscillator(),va=X.createGain();F.type='lowpass';F.frequency.setValueAtTime(1100,t);F.frequency.linearRampToValueAtTime(2600,t+Math.min(.25,d*.5));F.frequency.linearRampToValueAtTime(1300,t+d+.3);G.gain.setValueAtTime(.0001,t);G.gain.linearRampToValueAtTime(g,t+.05);G.gain.setTargetAtTime(g*.72,t+.08,.25);G.gain.setTargetAtTime(.0001,t+d*.96,.09);
  v.frequency.value=5.2;va.gain.setValueAtTime(0,t);va.gain.setValueAtTime(0,t+.28);va.gain.linearRampToValueAtTime(f*.0075,t+.75);v.connect(va);v.start(t);v.stop(t+d+.6);
  for(const[k,type,q,det]of[[1,'triangle',1,-3],[1,'sawtooth',.2,4],[2,'sine',.16,0]]){const o=X.createOscillator(),a=X.createGain();o.type=type;o.detune.value=det;o.frequency.setValueAtTime(f*k*.985,t);o.frequency.linearRampToValueAtTime(f*k,t+.06);a.gain.value=q;va.connect(o.frequency);o.connect(a);a.connect(F);o.start(t);o.stop(t+d+.6);}
  F.connect(G);G.connect(this.Mn);const r=X.createGain(),e=X.createGain();r.gain.value=.55;e.gain.value=.4;G.connect(r);r.connect(this.mr);G.connect(e);e.connect(this.dl);}
 hit(t,type){const X=this.x,G=X.createGain();if(type=='kick'){const o=X.createOscillator();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(44,t+.11);G.gain.setValueAtTime(.0001,t);G.gain.linearRampToValueAtTime(.26,t+.004);G.gain.exponentialRampToValueAtTime(.0008,t+.26);o.connect(G);G.connect(this.Mn);o.start(t);o.stop(t+.28);return;}
  const clap=type=='clap',b=X.createBufferSource(),F=X.createBiquadFilter(),d=clap?.17:type=='open'?.16:.045;b.buffer=this.nb;F.type=clap?'bandpass':'highpass';F.frequency.value=clap?1700:8200;F.Q.value=.8;G.gain.setValueAtTime(.0001,t);G.gain.linearRampToValueAtTime(clap?.11:.028,t+.003);G.gain.exponentialRampToValueAtTime(.0006,t+d);b.connect(F);F.connect(G);G.connect(this.Mn);if(clap){const r=X.createGain();r.gain.value=.5;G.connect(r);r.connect(this.mr);}b.start(t,Math.random()*2);b.stop(t+d+.02);}
 theme(s,t,sp,hz){const bar=Math.floor(s/16),q=s%16,k=bar%8,c=CH[k],round=Math.floor(bar/8)%4,calm=round==2,M=this.Mn,P=this.pu;
  // the chords breathe with the beat
  if(q%4==0){P.gain.setValueAtTime(calm?.8:.42,t);P.gain.linearRampToValueAtTime(1,t+sp*3);}
  if(q==0)for(const m of c.slice(1))for(const d of[-9,9])this.note(hz(m),t,sp*16.5,.026,'sawtooth',calm?1100:1700,.7,d,P);
  // bass: low, then its octave
  if(calm?q==0||q==10:q%2==0)this.note(hz(c[0]-(q%4==2&&!calm?0:12)),t,sp*(calm?6:1.7),calm?.15:.12,'triangle',calm?320:700,.04,0,M);
  if(!calm&&q%2==0)this.note(hz(c[0]-(q%4==2?0:12)),t,sp*1.5,.03,'sawtooth',520,.02,0,M);
  // a sparkling run of sixteenths, softer while the hook sings
  const up=[1,2,3,2],n=up[q%4];if(calm||q%2==0||round==3)this.note(hz(c[n]+12),t,.16,calm?.026:.017,'square',calm?1500+k*220:2100,.6,0,M,.45);
  if(calm){for(const[m,a,l]of LONG[k])if(a==q)this.sing(hz(m),t,l*sp,.062);}
  else for(const[m,a,l]of HOOK[k])if(a==q){const d=Math.min(.7,l*sp*1.25);this.note(hz(m),t,d,.075,'sawtooth',3400,.45,-5,M,.35);this.note(hz(m),t,d,.05,'square',2600,.3,6,M);this.note(hz(m+12),t,d*.8,.022,'sine',9000,.8,0,M,.3);
   if(round==3)this.note(hz(m-12),t,d,.035,'sawtooth',1900,.3,0,M);}
  if(!calm){if(q%4==0)this.hit(t,'kick');if(q%8==4)this.hit(t,'clap');if(q%4==2)this.hit(t,'open');else if(q%2==1&&round)this.hit(t,'hat');}
  else{if(q==0)this.hit(t,'kick');if(k==7&&q>=8&&q%2==0||k==7&&q>=12)this.hit(t,'clap');}}
 music(){const X=this.x;if(X.state!='running'||this.muted||this.mus<.01){this.nt=Math.max(this.nt,X.currentTime+.05);return;}if(this.nt<X.currentTime-.5)this.nt=X.currentTime+.05;const sp=60/104/4;const ch=[[45,57,60,64],[41,53,57,60],[48,55,60,64],[43,55,59,62],[45,57,60,67],[50,57,62,65],[41,53,57,64],[40,52,56,59]];const hz=m=>440*Math.pow(2,(m-69)/12);
  while(this.nt<X.currentTime+.18){const s=this.step++,t=this.nt,bar=Math.floor(s/16),c=ch[bar%8],q=s%16,hot=this.hot?1:.0;
   if(this.menu){const m=60/BPM/4;if(!this.hush)this.theme(s,t,m,hz);this.nt+=m;continue;}
   if(q==0){for(const m of c.slice(1))for(const d of[-7,7])this.note(hz(m),t,sp*17,.032,'sawtooth',900+(bar%8)*90,.9,d);this.note(hz(c[0]-12),t,sp*15,.16,'triangle',320,.1);}
   if(bar%8>1||hot){const ar=[1,2,3,2,1,3,2,3];if(q%2==0)this.note(hz(c[ar[(q/2+bar)%8]]+12+(q==14?12:0)),t,.24,.042,'sawtooth',1500+Math.sin(bar)*600,.8);}
   if(hot){if(q%4==2||q%8==7)this.note(hz(c[0]-12),t,.16,.13,'sawtooth',420,.0);if(q%8==0){const o=X.createOscillator(),G=X.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(38,t+.16);G.gain.setValueAtTime(.42,t);G.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(G);G.connect(this.Mu);o.start(t);o.stop(t+.32);}
    if(q%4==2){const b=X.createBufferSource(),F=X.createBiquadFilter(),G=X.createGain();b.buffer=this.nb;F.type='highpass';F.frequency.value=7500;G.gain.setValueAtTime(.05,t);G.gain.exponentialRampToValueAtTime(.0008,t+.05);b.connect(F);F.connect(G);G.connect(this.Mu);b.start(t,Math.random());b.stop(t+.06);}}
   if(q==4&&bar%4==3)this.note(hz(c[3]+24),t,2.4,.035,'sine',4000,1);this.nt+=sp;}}
}

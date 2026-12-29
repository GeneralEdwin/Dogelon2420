// World leaderboard: talks to server/worker.js and fills the board and the game-over form.
const LIVE='https://dogelon-mars-2420.dogelonmars69420.workers.dev';
const API=location.protocol.startsWith('http')&&!location.hostname.endsWith('github.io')?'':LIVE;
const MSG={bad_name:'Use 2 to 14 letters or numbers.',name_taken:'That name is taken. Try another.',slow_down:'Too many tries. Wait a minute.',rejected:'This flight could not be verified.',offline:'The leaderboard cannot be reached right now.'};
export function initBoard($,store){let key=store.get('key',null);if(!key){key=crypto.randomUUID?.()??[...crypto.getRandomValues(new Uint8Array(20))].map(b=>b.toString(16).padStart(2,'0')).join('');store.set('key',key);}
 let name=store.get('name',''),run=null,flight=null;
 const call=async(path,body)=>{let r,j;try{r=await fetch(API+'/api/'+path,{method:body?'POST':'GET',headers:{'x-player':key,...(body?{'content-type':'application/json'}:{})},body:body&&JSON.stringify(body),signal:AbortSignal.timeout(9000)});j=await r.json();}catch{throw'offline';}if(!r.ok)throw j.error in MSG?j.error:'offline';return j;};
 const say=(t,bad)=>{$('rank').textContent=t;$('rank').classList.toggle('bad',!!bad);};
 const keep=n=>{name=n;store.set('name',n);$('mname').value=n;};$('mname').value=name;
 const ask=(t,bad)=>{$('mmsg').textContent=t;$('mmsg').classList.toggle('bad',!!bad);};let asking=false;$('mname').oninput=()=>ask('');
 // Every flight needs a pilot name. A new name is checked with the server first; if that cannot be reached, the flight goes ahead.
 function ready(go){const f=$('mname'),n=f.value.normalize('NFKC').replace(/\s+/g,' ').trim();if(asking)return false;if(name&&n==name){f.blur();ask('');return true;}
  if(!/^[\p{L}\p{N} _.-]{2,14}$/u.test(n)||!/[\p{L}\p{N}]/u.test(n)){ask(n?MSG.bad_name:'Enter a pilot name to start flying.',true);f.focus();return false;}
  asking=true;ask('Checking name');(async()=>{let bad;try{await call('name',{name:n});}catch(e){if(e=='bad_name'||e=='name_taken')bad=e;}asking=false;if(bad){ask(bad=='bad_name'?'Please choose another name.':MSG[bad],true);f.focus();return;}keep(n);go();})();return false;}
 async function post(n){const f=flight;if(!f)return;$('post').hidden=true;say('Posting your score');try{const id=await f.run;if(f!==flight)return;const{me}=await call('score',{run:id,name:n,score:f.score,dist:f.dist,coins:f.coins});keep(me.name);if(f!==flight)return;flight=null;
   say(f.score>=me.best?`World rank ${me.rank}, flying as ${me.name}`:`Your best of ${me.best} holds world rank ${me.rank}`);}
  catch(e){if(f!==flight)return;const again=e=='bad_name'||e=='name_taken'||e=='offline'||e=='slow_down';$('post').hidden=!again;say(MSG[e]??MSG.offline,true);}}
 const row=(p,i)=>{const li=document.createElement('li');if(p.you)li.className='you';for(const[t,v]of[['i',i],['span',p.name],['small',(p.dist/100).toFixed(1)+' km'],['b',p.best]]){const e=document.createElement(t);e.textContent=v;li.append(e);}return li;};
 async function load(){const l=$('blist'),m=$('bmsg');m.textContent='Loading';l.replaceChildren();$('rename').hidden=true;try{const d=await call('top');l.replaceChildren(...d.top.map((p,i)=>row(p,i+1)));if(d.me&&!d.top.some(p=>p.you)){const r=row({...d.me,you:true},d.me.rank);r.classList.add('gap');l.append(r);}
   m.textContent=d.top.length?`${d.players} ${d.players==1?'pilot':'pilots'} ranked by best flight`:'No flights posted yet. Yours could be the first.';if(d.me){$('rename').hidden=false;$('rname').value=d.me.name;}l.querySelector('.you')?.scrollIntoView({block:'nearest'});}catch(e){m.textContent=MSG[e]??MSG.offline;}}
 const open=()=>{$('board').hidden=false;$('bclose').focus({preventScroll:true});load();},close=()=>{$('board').hidden=true;};
 $('post').onsubmit=e=>{e.preventDefault();$('pname').blur();post($('pname').value);};
 $('rename').onsubmit=async e=>{e.preventDefault();$('rname').blur();try{const{me}=await call('name',{name:$('rname').value});if(me)keep(me.name);load();}catch(x){$('bmsg').textContent=MSG[x]??MSG.offline;}};
 $('mboard').onclick=$('oboard').onclick=open;$('bclose').onclick=close;
 return{open,close,ready,
  start(){flight=null;run=call('run',{}).then(j=>j.run);run.catch(()=>{});},
  finish(score,dist,coins){say('');$('post').hidden=true;if(score<1||!run)return;flight={run,score,dist,coins};run=null;$('pname').value=name;if(name)post(name);else{$('post').hidden=false;say('Add your name to join the world leaderboard.');}}};}

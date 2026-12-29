// Leaderboard API. The game itself is served as static assets by the same Worker.
import {cleanName,plausible,MAX_AGE} from './rules.js';
const CORS={'access-control-allow-origin':'*','access-control-allow-headers':'content-type,x-player','access-control-allow-methods':'GET,POST,OPTIONS','access-control-max-age':'86400'};
const json=(o,status=200)=>Response.json(o,{status,headers:{...CORS,'cache-control':'no-store'}});
const hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const player=async r=>{const k=r.headers.get('x-player');return k&&/^[\w-]{20,64}$/.test(k)?hash(k):null;};
const me=async(db,id)=>{const p=id&&await db.prepare('SELECT name,best,dist,coins,at FROM players WHERE id=?').bind(id).first();if(!p)return null;
 const r=await db.prepare('SELECT COUNT(*) n FROM players WHERE best>?1 OR (best=?1 AND (dist>?2 OR (dist=?2 AND at<?3)))').bind(p.best,p.dist,p.at).first();return{name:p.name,best:p.best,dist:p.dist,rank:r.n+1};};
const taken=(db,name,id)=>db.prepare('SELECT 1 FROM players WHERE name_key=? AND id<>?').bind(name.toLowerCase(),id).first();
async function api(req,env,path){const db=env.DB,now=Date.now();
 if(req.method=='OPTIONS')return new Response(null,{status:204,headers:CORS});
 if(req.method=='GET'&&path=='top'){const id=await player(req);const[t,c]=await db.batch([db.prepare('SELECT id,name,best,dist FROM players ORDER BY best DESC,dist DESC,at ASC LIMIT 50'),db.prepare('SELECT COUNT(*) n FROM players')]);
  return json({top:t.results.map(p=>({name:p.name,best:p.best,dist:p.dist,you:p.id===id})),players:c.results[0].n,me:await me(db,id)});}
 if(req.method!='POST')return json({error:'not_found'},404);
 if(!(await env.LIMIT.limit({key:(req.headers.get('cf-connecting-ip')||'local')+path})).success)return json({error:'slow_down'},429);
 if(path=='run'){const run=crypto.randomUUID();await db.prepare('INSERT INTO runs(id,started) VALUES(?,?)').bind(run,now).run();return json({run});}
 const id=await player(req);if(!id)return json({error:'bad_request'},400);
 const text=await req.text();if(text.length>1000)return json({error:'bad_request'},400);let b;try{b=JSON.parse(text);}catch{}if(!b||typeof b!='object')return json({error:'bad_request'},400);
 const name=cleanName(b.name);if(!name)return json({error:'bad_name'},422);if(await taken(db,name,id))return json({error:'name_taken'},409);
 try{
  if(path=='name'){await db.prepare('UPDATE players SET name=?,name_key=? WHERE id=?').bind(name,name.toLowerCase(),id).run();return json({me:await me(db,id)});}
  if(path=='score'){const run=typeof b.run=='string'&&await db.prepare('SELECT started FROM runs WHERE id=? AND used=0').bind(b.run).first();
   if(!run||!plausible(b,(now-run.started)/1000))return json({error:'rejected'},422);
   const u=await db.prepare('UPDATE runs SET used=1 WHERE id=? AND used=0').bind(b.run).run();if(!u.meta.changes)return json({error:'rejected'},422);
   await db.prepare(`INSERT INTO players(id,name,name_key,best,dist,coins,at) VALUES(?1,?2,?3,?4,?5,?6,?7)
    ON CONFLICT(id) DO UPDATE SET name=?2,name_key=?3,
     dist=CASE WHEN ?4>best OR (?4=best AND ?5>dist) THEN ?5 ELSE dist END,coins=CASE WHEN ?4>best THEN ?6 ELSE coins END,
     at=CASE WHEN ?4>best OR (?4=best AND ?5>dist) THEN ?7 ELSE at END,best=MAX(best,?4)`).bind(id,name,name.toLowerCase(),b.score,b.dist,b.coins,now).run();
   return json({me:await me(db,id)});}
 }catch(e){if(/UNIQUE/.test(e.message))return json({error:'name_taken'},409);throw e;}
 return json({error:'not_found'},404);}
export default{
 async fetch(req,env){const u=new URL(req.url);if(!u.pathname.startsWith('/api/'))return env.ASSETS.fetch(req);
  try{return await api(req,env,u.pathname.slice(5));}catch(e){console.error(e);return json({error:'server'},500);}},
 // nightly: forget flights that can no longer be posted
 async scheduled(_,env){await env.DB.prepare('DELETE FROM runs WHERE started<?').bind(Date.now()-MAX_AGE).run();}};

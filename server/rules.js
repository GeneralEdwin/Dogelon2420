// What a real flight can look like. Mirrors spawn() in src/game/obstacles.js and the speed curve in src/main.js.
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
export const MAX_AGE=6*3600e3;
/** shortest possible flight time in seconds for a score and distance */
export function minTime(score,dist){let t=0,d=0;for(let i=0;d<dist;i++){const step=Math.min(dist-d,i?39.5:90);t+=step/(23+12*smooth(0,60,Math.min(i,score)));d+=step;}return t;}
export function plausible({score,dist,coins},elapsed){
 if(![score,dist,coins].every(Number.isInteger)||score<1||score>5000||coins<0||coins>score+1)return false;
 if(dist<90+39.5*(score-1)||dist>120+56*score)return false; // gates are 40 to 55 m apart
 return elapsed>=minTime(score,dist)*.96&&elapsed<=MAX_AGE/1000;
}
const BAD=/n[i1]gg|f[a4]gg?[o0]t|h[i1]tl[e3]r|r[e3]t[a4]rd|k[i1]k[e3]\b|ch[i1]nk\b|tr[a4]nny|c[u]nt|f[u]ck|p[o0]rn|r[a4]p[i1]st|n[a4]z[i1]/i;
export function cleanName(v){if(typeof v!='string')return null;const n=v.normalize('NFKC').replace(/\s+/g,' ').trim();return/^[\p{L}\p{N} _.-]{2,14}$/u.test(n)&&/[\p{L}\p{N}]/u.test(n)&&!BAD.test(n.replace(/[ _.-]/g,''))?n:null;}

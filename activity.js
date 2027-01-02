// Pure logic for solve tracking, editorial usage and screen time. No DOM, no chrome APIs.
const Act=(()=>{
const DAY=864e5,STARTED_MS=3*60000,SESSION_MS=DAY;
const CATS={problem:'Problem solving',contest:'Contests',problemset:'Problemset browsing',editorial:'Editorial reading',standings:'Standings',profile:'Profile and statistics',other:'Other'};
const METHODS={clean:'No editorial detected',editorial:'Solved after opening editorial',after:'Editorial opened after solving',unknown:'Unknown'};
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const keyOf=p=>p.contestId+'/'+p.index;
const timerKey=k=>'p:'+k.replace('/','');
const url=k=>{const [c,i]=k.split('/');return `https://codeforces.com/${c>=100000?'gym':'contest'}/${c}/problem/${i}`};

// Solving time at the moment of the Accepted submission. null means "not known": never guessed.
function duration(t,at){
 if(!t||!Number.isFinite(t.since)||t.since>at)return null;
 const ms=(t.acc||0)+(t.running?Math.max(0,at-t.start):0);
 if(t.limit&&ms>=t.limit)return null; // the fixed timer ran out, so the real time is longer than it shows
 return ms>=1000?Math.round(ms):null;
}
function classify(r){
 if(!r?.acceptedAt)return '';
 if(r.editorialAt)return r.editorialAt<r.acceptedAt?'editorial':'after';
 return r.tracked?'clean':'unknown';
}
// Editorials cover a whole contest, so a visit marks every problem of it that is being worked on or was just solved.
function editorial(solves,visits,contests,at){
 const ids=[...new Set(contests.map(Number).filter(Boolean))];if(!ids.length)return {solves,visits};
 const v={...visits},s={...solves};
 for(const c of ids)v[c]=Math.min(v[c]||at,at);
 for(const [k,r] of Object.entries(s)){
  if(!ids.includes(+k.split('/')[0]))continue;
  const live=at-(r.lastActiveAt||r.sessionStartedAt||r.firstOpenedAt||0)<SESSION_MS||at-(r.acceptedAt||0)<SESSION_MS;
  if(live&&!r.editorialAt)s[k]={...r,editorialAt:at,editorialInSession:!r.acceptedAt};
 }
 return {solves:s,visits:v};
}
// a problem page was opened
function open(solves,visits,key,meta,timer,now){
 const old=obj(solves[key]),r={...old};
 for(const [k,v] of Object.entries(meta||{}))if(v!=null&&v!==''&&!(Array.isArray(v)&&!v.length))r[k]=v;
 r.url=url(key);r.firstOpenedAt||=now;r.lastActiveAt=now;
 if(!r.acceptedAt){
  r.sessionStartedAt=timer?.since||r.sessionStartedAt||now;r.tracked=true;
  const seen=visits?.[key.split('/')[0]];
  if(seen&&!r.editorialAt){r.editorialAt=seen;r.editorialInSession=false}
 }
 return {...solves,[key]:r};
}
const stopped=(t,at)=>({...t,running:false,acc:(t.acc||0)+(t.running?Math.max(0,at-t.start):0),solved:true,auto:false});
// what the status box shows, whether or not the problem is saved
function statusOf(key,saved,solves,cache){
 const v=saved?.[key],r=solves?.[key];
 if(v?.solvedAt||v?.status==='completed'||r?.acceptedAt||cache?.solved?.[key])return 'completed';
 return v?.startedAt||v?.status==='practicing'||cache?.tried?.[key]||r&&((r.activeMs||0)>=STARTED_MS||r.editorialAt)?'practicing':'todo';
}
// merge new submissions (any order) into the per-handle cache and the solve log
function applySubmissions({cache,solves,timers},subs,now){
 const c={lastId:0,since:now,...cache,solved:{...cache?.solved},tried:{...cache?.tried}},log={...solves},patches={};
 let pending=Infinity,max=c.lastId;
 for(const s of [...subs].sort((a,b)=>a.creationTimeSeconds-b.creationTimeSeconds||a.id-b.id)){
  if(!s.problem?.contestId)continue;
  const k=keyOf(s.problem),at=s.creationTimeSeconds*1000;
  if(!s.verdict||s.verdict==='TESTING'){pending=Math.min(pending,s.id);continue}
  max=Math.max(max,s.id);c.tried[k]=Math.min(c.tried[k]||at,at);
  // any Accepted made after the stopwatch started stops it, even when the problem was solved before
  const t=timers?.[timerKey(k)];
  if(s.verdict==='OK'&&t&&!t.solved&&at>=t.since&&!patches[timerKey(k)])patches[timerKey(k)]=stopped(t,at);
  if(s.verdict!=='OK')continue;
  const first=!c.solved[k];if(first||at<c.solved[k][0])c.solved[k]=[at,s.id];
  const r=log[k];
  // a newer Accepted on a problem solved before counts again, so it shows up in Solved
  if(r?.submissionId===s.id||r?.acceptedAt>=at)continue;
  const timed=t&&!t.solved&&at>=t.since;
  const live=timed||r?.firstOpenedAt&&at>=r.firstOpenedAt-60000||at>=c.since;
  const legacy=first&&!live&&t?.solved&&t.acc>0; // timed by the previous version
  if(!live&&!legacy)continue;
  const ms=legacy?Math.round(t.acc):duration(t,at);
  log[k]={...r,contestId:s.problem.contestId,index:s.problem.index,name:s.problem.name||r?.name,url:url(k),
   rating:s.problem.rating||r?.rating,tags:s.problem.tags?.length?s.problem.tags:r?.tags,
   sessionStartedAt:t?.since&&t.since<=at?t.since:r?.sessionStartedAt,acceptedAt:at,submissionId:s.id,durationMs:ms,
   tracked:!!(r?.tracked&&r.firstOpenedAt<=at+60000),
   ...(r?.editorialAt?{editorialInSession:r.editorialAt<at}:{})};
 }
 // stay behind anything still being judged, so it is read again
 c.lastId=Math.max(c.lastId,Math.min(max,pending-1));
 return {cache:c,solves:log,timers:patches};
}
// status follows activity: copy what happened onto library records, never touching their collection
function reconcile(saved,cache,solves){
 let out=saved;
 for(const [k,v] of Object.entries(obj(saved))){
  if(!v||typeof v!=='object')continue;
  const r=solves?.[k],patch={},ac=r?.acceptedAt||cache?.solved?.[k]?.[0];
  if(ac&&(!v.solvedAt||r?.acceptedAt>v.solvedAt)){patch.solvedAt=ac;if(!v.solvedAt&&v.queued&&!v.due)patch.due=ac+7*DAY}
  const started=cache?.tried?.[k]||(r&&((r.activeMs||0)>=STARTED_MS||r.editorialAt)?r.lastActiveAt||r.editorialAt:0);
  if(started&&!v.startedAt)patch.startedAt=started;
  if(Object.keys(patch).length){if(out===saved)out={...saved};out[k]={...v,...patch}}
 }
 return out;
}

/* ---------- screen time ---------- */
const dayKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const midnight=(t,add=0)=>{const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()+add);return d.getTime()};
// Add [from,to] to the log, skipping whatever another tab already reported, and splitting at local midnight.
function addTime(screen,last,from,to,cat){
 let a=Math.max(from,last||0);
 if(!(to>a))return {screen,last:last||0,ms:0};
 const out={...screen},ms=to-a;
 while(a<to){
  const end=Math.min(to,midnight(a,1)),k=dayKey(a),c=CATS[cat]?cat:'other';
  out[k]={...out[k],[c]:(out[k]?.[c]||0)+end-a};a=end;
 }
 return {screen:out,last:to,ms};
}
const total=d=>Object.values(obj(d)).reduce((a,b)=>a+b,0);
function summary(screen,now=Date.now()){
 const at=n=>total(screen?.[dayKey(midnight(now,-n))]),dow=(new Date(now).getDay()+6)%7,m=dayKey(now).slice(0,7);
 const days=Object.entries(obj(screen)).map(([date,d])=>({date,ms:total(d)})).filter(d=>d.ms>0).sort((a,b)=>a.date<b.date?-1:1);
 const sum=l=>l.reduce((a,d)=>a+d.ms,0);
 return {today:at(0),yesterday:at(1),week:Array.from({length:dow+1},(_,i)=>at(i)).reduce((a,b)=>a+b,0),
  month:sum(days.filter(d=>d.date.startsWith(m))),average:days.length?sum(days)/days.length:0,
  longest:days.reduce((a,d)=>d.ms>(a?.ms||0)?d:a,null),days};
}
// chart buckets, oldest first
function series(screen,unit,count,now=Date.now()){
 const out=[],get=t=>total(screen?.[dayKey(t)]);
 for(let i=count-1;i>=0;i--){
  if(unit==='day'){const t=midnight(now,-i);out.push({start:t,ms:get(t)})}
  else if(unit==='week'){const s=midnight(now,-((new Date(now).getDay()+6)%7)-7*i);let ms=0;for(let j=0;j<7;j++)ms+=get(midnight(s,j));out.push({start:s,ms})}
  else{const d=new Date(now);d.setHours(0,0,0,0);d.setDate(1);d.setMonth(d.getMonth()-i);const p=dayKey(d.getTime()).slice(0,7);
   out.push({start:d.getTime(),ms:Object.entries(obj(screen)).filter(([k])=>k.startsWith(p)).reduce((a,[,v])=>a+total(v),0)})}
 }
 return out;
}
function category(path,search=''){
 if(/^\/(contest\/\d+\/(problem|submit)|problemset\/(problem|submit)|gym\/\d+\/(problem|submit))/.test(path))return 'problem';
 if(/\/standings/.test(path))return 'standings';
 if(/^\/problemset/.test(path))return 'problemset';
 if(/^\/(profile|submissions|ratings)\b/.test(path))return 'profile';
 if(/^\/(contests?|gym|gyms|contestRegistration)\b/.test(path))return 'contest';
 return 'other';
}

/* ---------- solving statistics ---------- */
function stats(list){
 const solved=list.filter(r=>r.acceptedAt),timed=solved.filter(r=>r.durationMs>0).sort((a,b)=>a.durationMs-b.durationMs);
 const sum=timed.reduce((a,r)=>a+r.durationMs,0),m=solved.map(classify);
 return {solved:solved.length,timed:timed.length,totalMs:sum,averageMs:timed.length?sum/timed.length:0,fastest:timed[0]||null,slowest:timed.at(-1)||null,
  editorial:m.filter(x=>x==='editorial').length,clean:m.filter(x=>x==='clean').length};
}
function span(ms){
 if(ms==null)return 'Unknown';
 const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s/60)%60;
 return h?`${h}h ${m}m`:m?`${m}m ${s%60}s`:`${s}s`;
}
return {DAY,STARTED_MS,CATS,METHODS,keyOf,timerKey,url,duration,classify,editorial,open,applySubmissions,stopped,statusOf,reconcile,dayKey,addTime,total,summary,series,category,stats,span};
})();
if(typeof module!=='undefined')module.exports=Act;

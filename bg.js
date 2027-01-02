importScripts('shared.js','activity.js','library.js');
const note=(id,title,message)=>chrome.notifications.create(id,{type:'basic',iconUrl:'icons/128.png',title,message});
const json=async(u,o)=>(await fetch(u,o)).json();
const sources={
 CF:async()=>(await json('https://codeforces.com/api/contest.list?gym=false')).result.map(c=>({id:'cf'+c.id,site:'CF',kind:c.type,name:c.name,start:c.startTimeSeconds*1000,dur:c.durationSeconds*1000,url:'https://codeforces.com/contest'+(c.phase==='BEFORE'?'s':'/'+c.id)})),
 AC:async()=>U.atcoder(await(await fetch('https://atcoder.jp/contests/?lang=en')).text()),
 LC:async()=>(await json('https://leetcode.com/graphql',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:'{allContests{title titleSlug startTime duration}}'})})).data.allContests.map(c=>({id:'lc'+c.titleSlug,site:'LC',name:c.title,start:c.startTime*1000,dur:c.duration*1000,url:'https://leetcode.com/contest/'+c.titleSlug})),
 CC:async()=>{const j=await json('https://www.codechef.com/api/list/contests/all');return [...j.present_contests,...j.future_contests].map(c=>({id:'cc'+c.contest_code,site:'CC',name:c.contest_name,start:Date.parse(c.contest_start_date_iso),dur:c.contest_duration*60000,url:'https://www.codechef.com/'+c.contest_code}))}
};
async function beep(){
 if((await U.get('settings',U.defaults)).sound===false)return;
 try{await chrome.offscreen.createDocument({url:'sound.html',reasons:['AUDIO_PLAYBACK'],justification:'Timer sound'});setTimeout(()=>chrome.offscreen.closeDocument(),2000)}catch{}
}
async function refresh(){
 U.problems().catch(()=>{});
 const old=(await U.get('contests2',{})).list||[],failed=[];
 const parts=await Promise.all(Object.entries(sources).map(async([site,f])=>{
  try{return await f()}catch{failed.push(site);return old.filter(c=>c.site===site)}}));
 const list=parts.flat().filter(c=>c.start+c.dur>Date.now()-2*86400000).sort((a,b)=>a.start-b.start);
 await U.set('error',failed.length?`Couldn’t update ${failed.join(', ')}. Showing saved rounds.`:'');
 await U.set('contests2',{list,at:Date.now()});
}
async function schedule(){
 const {list=[]}=await U.get('contests2',{}),times=await U.get('times',[60]),muted=await U.get('muted',[]),s=await U.get('settings',U.defaults);
 for(const a of await chrome.alarms.getAll())if(a.name.startsWith('r|'))await chrome.alarms.clear(a.name);
 if(!s.notify)return;
 for(const a of U.plan(list,times,muted,await U.get('per',{})))await chrome.alarms.create(a.name,{when:a.when});
}
async function timerAlarms(){
 await chrome.alarms.clear('end');for(const a of await chrome.alarms.getAll())if(a.name.startsWith('warn'))await chrome.alarms.clear(a.name);
 const t=await U.get('timer');
 if(!t||!t.running||!t.duration)return;
 const end=Date.now()+t.duration-U.elapsed(t);
 chrome.alarms.create('end',{when:end});
 for(const m of U.milestones((await U.get('settings',U.defaults)).warn??5))if(end-m*60000>Date.now())chrome.alarms.create('warn|'+m,{when:end-m*60000});
}
chrome.alarms.onAlarm.addListener(async a=>{
 if(a.name==='refresh')return refresh();
 if(a.name==='sync'){
  if(!Object.values(await U.get('solves',{})).some(r=>!r.acceptedAt&&Date.now()-(r.lastActiveAt||0)<Act.DAY))return;
  return handlers.sync({}).catch(()=>{});
 }
 if(a.name.startsWith('warn')){await beep();return note('warn','Timer ending soon',a.name.split('|')[1]+' minutes left.')}
 if(a.name==='end'){
  const t=await U.get('timer');if(!t)return;
  await U.set('timer',{...t,running:false,acc:t.duration});
  await beep();return note('end','Time’s up','Your focus timer finished.');
 }
 const [,id]=a.name.split('|');
 const c=(await U.get('contests2',{})).list?.find(c=>c.id===id);
 const s=await U.get('settings',U.defaults);
 const left=c&&c.start-Date.now();
 if(s.notify&&left>0)note(a.name,c.name,`Starts in ${Math.ceil(left/60000)} min`);
});
chrome.notifications.onClicked.addListener(id=>{if(id.startsWith('r|'))U.get('contests2',{}).then(d=>{const c=d.list?.find(c=>c.id===id.split('|')[1]);if(c)chrome.tabs.create({url:c.url})})});
chrome.storage.onChanged.addListener(ch=>{if(ch.times||ch.muted||ch.per||ch.settings||ch.contests2)schedule();if(ch.timer)timerAlarms()});

/* ---------- activity tracking and the single writer for shared data ---------- */
let chain=Promise.resolve();
const locked=f=>{const p=chain.then(f);chain=p.catch(()=>{});return p};
const LIB_OPS=['save','move','update','remove','restore','schedule','revisited','unqueue','merge','dropCollection'];
const subsKey=h=>'subs:'+h.toLowerCase();
const read=keys=>chrome.storage.local.get(keys);
const changed=(a,b)=>JSON.stringify(a)!==JSON.stringify(b);
// apply what is known about submissions and activity to the library
async function settle(saved){
 const me=await U.get('me'),d=await read(['solves',...(me?[subsKey(me)]:[])]);
 return Act.reconcile(saved,me?d[subsKey(me)]:null,d.solves);
}
async function writeSaved(f){
 const saved=await U.get('saved',{}),next=await settle(f(saved));
 if(next!==saved)await U.set('saved',next);
 return next;
}
const running={};
function sync(handle,force){
 const k=subsKey(handle);
 // a forced check must not settle for one that started before it was asked for
 if(force&&running[k])return running[k].catch(()=>{}).then(()=>sync(handle,force));
 return running[k]||=(async()=>{
  const cache=await U.get(k),log=await U.get('solves',{});
  // poll often only while there is something open and unsolved
  const live=Object.values(log).some(r=>!r.acceptedAt&&Date.now()-(r.lastActiveAt||0)<Act.DAY)
   ||Object.entries(await chrome.storage.local.get(null)).some(([k,t])=>k.startsWith('p:')&&t?.running&&!t.solved);
  if(!force&&cache&&Date.now()-cache.at<(live?15000:600000))return false;
  const q='user.status?handle='+encodeURIComponent(handle);let subs=[];
  if(!cache)subs=await U.api(q);
  else for(let from=1,n=20;;from+=n,n=200){
   const page=await U.api(q+`&from=${from}&count=${n}`);subs.push(...page);
   if(page.length<n||page.at(-1).id<=cache.lastId)break;
  }
  await locked(async()=>{
   const now=Date.now(),solves=await U.get('solves',{}),old=await U.get(k),all=await chrome.storage.local.get(null);
   const r=Act.applySubmissions({cache:old,solves,timers:all},subs.filter(s=>!old||s.id>old.lastId),now);
   const out={[k]:{...r.cache,at:now},...r.timers};
   if(changed(r.solves,solves))out.solves=r.solves;
   await chrome.storage.local.set(out);
   await writeSaved(s=>s);
  });
  return true;
 })().finally(()=>delete running[k]);
}
const handlers={
 lib:({op,args=[]})=>locked(()=>{
  if(!LIB_OPS.includes(op))throw Error('Unknown library action.');
  return writeSaved(s=>Lib[op](s,...args));
 }),
 open:({key,meta,handle})=>locked(async()=>{
  if(handle)await U.set('me',handle);
  const solves=await U.get('solves',{}),visits=await U.get('visits',{}),timer=await U.get(Act.timerKey(key));
  await U.set('solves',Act.open(solves,visits,key,meta,timer,Date.now()));
  await writeSaved(s=>s);
 }),
 // a stretch of focused, active time on one tab
 tick:({from,to,cat,key})=>locked(async()=>{
  const now=Date.now(),end=Math.min(to,now);
  if(!(end-from<=120000))return; // a longer gap means sleep or a stalled tab, not use
  const d=await read(['screen','screenLast','solves']),r=Act.addTime(d.screen||{},d.screenLast,from,end,cat);
  if(!r.ms)return;
  const out={screen:r.screen,screenLast:r.last};
  const p=key&&d.solves?.[key];
  if(p){out.solves={...d.solves,[key]:{...p,activeMs:(p.activeMs||0)+r.ms,lastActiveAt:end}}}
  await chrome.storage.local.set(out);
  if(p&&(p.activeMs||0)<Act.STARTED_MS&&out.solves[key].activeMs>=Act.STARTED_MS)await writeSaved(s=>s);
 }),
 editorial:({contests,blog})=>locked(async()=>{
  const d=await read(['solves','visits','editorials']),ids=[...new Set([...(contests||[]),...(d.editorials?.[blog]||[])].map(Number).filter(Boolean))];
  const r=Act.editorial(d.solves||{},d.visits||{},ids,Date.now());
  const out={solves:r.solves,visits:r.visits};
  if(blog&&ids.length)out.editorials={...d.editorials,[blog]:ids};
  await chrome.storage.local.set(out);
  await writeSaved(s=>s);
 }),
 // remember which blog entry belongs to which contest, without counting a visit
 editorialLink:({blog,contest})=>locked(async()=>{
  const map=await U.get('editorials',{}),ids=map[blog]||[];
  if(!ids.includes(contest))await U.set('editorials',{...map,[blog]:[...ids,contest]});
 }),
 // a problem page saw its own Accepted: record it at once, without waiting for the history sync
 accepted:({handle,submission})=>locked(async()=>{
  if(!handle||submission?.verdict!=='OK')return;
  await U.set('me',handle);
  const k=subsKey(handle),old=await U.get(k),solves=await U.get('solves',{}),all=await chrome.storage.local.get(null);
  const r=Act.applySubmissions({cache:old,solves,timers:all},[submission],Date.now());
  // the sync position stays where it was, so nothing older is skipped
  await chrome.storage.local.set({[k]:{...r.cache,lastId:old?.lastId||0,at:old?.at||0},solves:r.solves,...r.timers});
  await writeSaved(s=>s);
 }),
 sync:async({handle,force})=>{
  if(handle)await U.set('me',handle);
  const h=handle||await U.get('me')||await U.get('handle');
  return h?sync(h,force):false;
 }
};
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 const f=handlers[msg?.type];if(!f||sender.id!==chrome.runtime.id)return;
 Promise.resolve(f(msg)).then(result=>reply({ok:true,result}),e=>reply({ok:false,error:e.message}));
 return true;
});
// Time with the browser closed is not solving time: pause running problem timers at the last moment we saw activity.
async function pauseAfterRestart(){
 const all=await chrome.storage.local.get(null),out={};
 for(const [k,r] of Object.entries(all.solves||{})){
  const key=Act.timerKey(k),t=all[key];
  if(t?.running&&!r.acceptedAt&&r.lastActiveAt)out[key]={...U.pause(t,Math.max(t.start,r.lastActiveAt)),auto:true};
 }
 if(Object.keys(out).length)await chrome.storage.local.set(out);
}
function boot(){chrome.alarms.create('refresh',{periodInMinutes:30});chrome.alarms.create('sync',{periodInMinutes:5});refresh();timerAlarms()}
chrome.runtime.onInstalled.addListener(boot);
chrome.runtime.onStartup.addListener(()=>{pauseAfterRestart();boot()});

importScripts('shared.js');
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
function boot(){chrome.alarms.create('refresh',{periodInMinutes:30});refresh();timerAlarms()}
chrome.runtime.onInstalled.addListener(boot);chrome.runtime.onStartup.addListener(boot);

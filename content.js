(async()=>{
const root=document.documentElement;
const system=matchMedia('(prefers-color-scheme: dark)');let theme;
const paint=()=>(root.classList.toggle('up-amoled',theme==='amoled'),root.classList.toggle('up-dark',theme==='dark'||theme==='amoled'||theme==='system'&&system.matches));
U.get('theme','light').then(v=>{theme=v;paint()});system.addEventListener('change',paint);
chrome.storage.onChanged.addListener(c=>{if(c.theme){theme=c.theme.newValue;paint()}});
const onProblem=/\/problem\//.test(location.pathname);if(onProblem)root.classList.add('up-r','up-t');
const apply=s=>{if(!onProblem)return;root.classList.toggle('up-r',s.hideRatings);root.classList.toggle('up-t',s.hideTags)};
const settings=await U.get('settings',U.defaults);apply(settings);
chrome.storage.onChanged.addListener(c=>{if(c.settings)apply(c.settings.newValue)});
if(document.readyState==='loading')await new Promise(r=>document.addEventListener('DOMContentLoaded',r));
const el=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
const btn=(l,f)=>{const b=el('button',l);b.type='button';b.onclick=f;return b};
const card=title=>{const c=el('div','','up-card'),body=el('div');c.append(el('h4',title),body);return [c,body]};
const side=document.querySelector('#sidebar'),page=document.querySelector('#pageContent');
const m=location.pathname.match(/^\/(?:contest\/(\d+)\/problem|problemset\/problem\/(\d+)|gym\/(\d+)\/problem)\/(\w+)/);
const profile=location.pathname.match(/^\/profile\/([^/]+)/);
if(profile&&page&&settings.profileStats!==false)analytics(decodeURIComponent(profile[1]));
let scout;

const rankColor=r=>r<1200?'#808080':r<1400?'#008000':r<1600?'#03a89e':r<1900?'#0000ff':r<2100?'#aa00aa':r<2400?'#ff8c00':'#ff0000';
const hue=t=>[...t].reduce((a,c)=>(a*31+c.charCodeAt(0))%360,7);
if(side&&m){
 const [c,body]=card('Tags and rating');scout=c;
 const spans=[...document.querySelectorAll('span.tag-box')];
 spans[0]?.closest('.sidebox')?.classList.add('up-native');
 const pm=location.pathname.match(/(\d+)\/(?:problem\/)?(\w+)\/?$/);
 const title=document.querySelector('.problem-statement .title')?.textContent.replace(/^\w+\.\s*/,'').trim();
 let pending;
 const lookup=()=>pending||=U.problems().then(list=>{const id=+pm[1];return list.find(p=>p[0]===id&&p[1]===pm[2])||list.find(p=>p[2]===title&&Math.abs(p[0]-id)<=1)}).catch(e=>{pending=null;throw e});
 for(const [name,isR] of [['rating',true],['tags',false]]){
  let vals=spans.filter(s=>(s.title==='Difficulty')===isR).map(s=>s.textContent.trim().replace('*','')),out=el('div','','up-chips');
  const make=()=>vals.map((v,i)=>{const hidden=isR?'Rating':'Tag '+(i+1),x=btn(hidden,()=>show(x.textContent===hidden));
   const show=on=>{x.textContent=on?v:hidden;const col=isR?rankColor(+v):`hsl(${hue(v)} 65% ${root.classList.contains('up-dark')?68:35}%)`;x.style.cssText=on?`color:${col};border-color:${col};background:var(--up-card)!important`:''};
   x.show=show;x.hidden=isR;return x});
  let chips=make(),open=false;
  const all=btn('Get '+name,()=>{
   if(!chips.length)return load();
   open=!open;all.textContent=(open?'Hide ':'Get ')+name;chips.forEach(x=>{x.show(open);x.hidden=isR&&!open})});
  // fetched as soon as the problem opens, so the button reveals it at once
  const load=async()=>{all.disabled=true;const info=document.createElement('span');out.replaceChildren(info);U.tell(info,`Loading ${name}…`,'loading');
   try{const p=await lookup();vals=p?(isR?(p[3]?[String(p[3])]:[]):p[4]):[];chips=make();out.replaceChildren(...chips);
    if(!chips.length){U.tell(info,isR?'Not rated yet':'No tags listed');out.replaceChildren(info)}
    all.disabled=!chips.length}
   catch{all.disabled=false;U.tell(info,`Could not load ${name}. Try again.`,'error');out.replaceChildren(info)}};
  out.append(...chips);if(!chips.length)load();
  body.append(all,out);
 }
}
async function analytics(handle){
 const [c,wait]=card('Statistics');page.append(c);const info=document.createElement('span');wait.append(info);U.tell(info,'Loading submissions…','loading');
 let subs;
 try{const j=await(await fetch('/api/user.status?handle='+encodeURIComponent(handle))).json();if(j.status!=='OK')throw 0;subs=j.result}
 catch{U.tell(info,'Could not load. Reload the page.','error');return}
 c.remove();
 charts(subs,title=>{const [c,b]=card(title);page.append(c);return b});
}
if(!m&&settings.dates!==false&&document.querySelector('table.problems')){
 try{
  const d={map:await U.contests()};
  for(const tr of document.querySelectorAll('table.problems:not(.up-pick) tr')){
   if(tr.querySelector('.up-date'))continue;
   const a=tr.querySelector('a[href*="/problem/"]'),id=a?.getAttribute('href').match(/(?:problemset\/problem|contest)\/(\d+)/)?.[1],c=d.map[id];
   const after=tr.cells[1];if(!after)continue;
   const head=after.tagName==='TH',cell=el(head?'th':'td',head?'Date':'','up-date');after.after(cell);
   if(!head){cell.textContent='—';cell.title='Date not available'}
   if(c?.[0]){cell.textContent=new Date(c[0]*1000).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});cell.title=`${c[1]} (contest ${id})`}
  }
 }catch{}
}
if(!m)return;
const solveKey=(m[1]||m[2]||m[3])+'/'+m[4];
const opened=async()=>{
 const name=document.querySelector('.problem-statement .title')?.textContent.replace(/^\w+\.\s*/,'').trim()||'';
 const rating=+document.querySelector('span.tag-box[title="Difficulty"]')?.textContent.replace(/\D/g,'')||undefined;
 const tags=[...document.querySelectorAll('span.tag-box:not([title="Difficulty"])')].map(s=>s.textContent.trim());
 const handle=document.querySelector('#header a[href^="/profile/"]')?.textContent.trim();
 await U.send({type:'open',key:solveKey,handle,meta:{contestId:+(m[1]||m[2]||m[3]),index:m[4],name,rating,tags}}).catch(()=>{});
};
const cid=+(m[1]||m[2]||m[3]),idx=m[4],key=`p:${cid}${idx}`;
const handle=document.querySelector('#header a[href^="/profile/"]')?.textContent.trim();

/* ---------- Accepted: stop the stopwatch and mark the problem Completed ---------- */
let reported=0,checking=false;
async function check(force){
 if(!handle||checking||!chrome.runtime?.id||document.hidden&&!force)return;
 checking=true;
 try{
  const mine=(await U.recent(handle)).filter(s=>s.verdict==='OK'&&s.problem.contestId===cid&&s.problem.index.toUpperCase()===idx.toUpperCase());
  if(mine.length){
   let timer=await U.get(key);
   // the first Accepted since the stopwatch started; otherwise the newest one, which still means Completed
   const hit=[...mine].reverse().find(s=>timer&&!timer.solved&&s.creationTimeSeconds*1000>=timer.since-5000)||mine[0];
   const at=hit.creationTimeSeconds*1000,stops=timer&&!timer.solved&&at>=timer.since-5000;
   if(stops||hit.id!==reported){
    const submission={...hit,creationTimeSeconds:stops?Math.max(hit.creationTimeSeconds,Math.ceil(timer.since/1000)):hit.creationTimeSeconds};
    await U.send({type:'accepted',handle,submission}).then(()=>reported=hit.id,()=>{});
    // the stopwatch stops even if the background worker could not be reached
    timer=await U.get(key);
    if(stops&&timer&&!timer.solved)await U.set(key,Act.stopped(timer,Math.max(at,timer.since)));
   }
  }
 }catch{} // offline or rate limited: the next round tries again
 checking=false;
}
const watch=()=>{
 check();setInterval(check,10000);
 document.addEventListener('visibilitychange',()=>check());
};
if(settings.problemTimer===false){await opened();watch();return}
const fresh=(limit=0,running=true)=>({acc:0,running,start:Date.now(),since:Date.now(),limit,solved:false});
let t=await U.get(key);if(!t){t=fresh();t.start+=(settings.delay||0)*60000}
else if(t.auto&&!t.solved)t={...U.start(t),auto:false}; // paused only because the browser was closed
await U.set(key,t);await opened();
const [box,bar]=card('Problem timer');
const time=el('b','','up-time'),state=el('div');
const save=v=>{t=v;U.set(key,t);draw()};
const toggle=btn('',()=>save(t.running?U.pause(t):U.start(t)));
const custom=Object.assign(el('input'),{type:'number',min:1,max:600,placeholder:'Min',ariaLabel:'Custom minutes'});custom.style.width='60px';
custom.onchange=()=>{if(+custom.value>0)save(fresh(custom.value*60000))};
const modes=el('div');modes.append(...[0,15,30,45,60].map(n=>btn(n?n+'m':'Stopwatch',()=>save(fresh(n*60000)))),custom);
bar.append(time,state,toggle,btn('Reset',()=>save(fresh(t.limit,false))),modes);
// directly under the save card; if that loads later, it prepends itself above this one
const saveCard=side?.querySelector(':scope>.up-bookmark');
if(saveCard)saveCard.after(box);else(side||page||document.body).prepend(box);
if(scout)side.append(scout);
function draw(){
 const x=U.elapsed(t),over=t.limit&&x>=t.limit;
 if(over&&t.running)return save({...U.pause(t),acc:t.limit});
 time.textContent=U.fmt(t.limit?Math.ceil((t.limit-x)/1000)*1000:x);
 toggle.textContent=t.running?'Pause':x?'Resume':'Start';toggle.hidden=t.solved||!!over;
 state.textContent=t.solved?`Accepted in ${U.fmt(x)}`:over?'Time’s up':(t.limit?'Fixed time':'Stopwatch')+(handle?'':', log in to auto-stop');
}
draw();setInterval(draw,1000);
chrome.storage.onChanged.addListener(c=>{if(c[key]){t=c[key].newValue||fresh(0,false);draw()}});
watch();
})();

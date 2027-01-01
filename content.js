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
  const load=async()=>{all.disabled=true;
   try{const p=await lookup();vals=p?(isR?(p[3]?[String(p[3])]:[]):p[4]):[];chips=make();out.replaceChildren(...chips);
    if(!chips.length)out.textContent=isR?'Codeforces has not rated this problem.':'Codeforces lists no tags for this problem.';
    all.disabled=!chips.length}
   catch{all.disabled=false}};
  out.append(...chips);if(!chips.length)load();
  body.append(all,out);
 }
}
async function analytics(handle){
 const [c,wait]=card('Statistics');page.append(c);wait.textContent='Loading submissions…';
 let subs;
 try{const j=await(await fetch('/api/user.status?handle='+encodeURIComponent(handle))).json();if(j.status!=='OK')throw 0;subs=j.result}
 catch{wait.textContent='Couldn’t load submissions. Reload the page to try again.';return}
 c.remove();
 charts(subs,title=>{const [c,b]=card(title);page.append(c);return b});
}
if(!m&&settings.dates!==false&&document.querySelector('table.problems')){
 try{
  let d=await U.get('dates');
  if(!d||Date.now()-d.at>86400000){const j=await(await fetch('/api/contest.list?gym=false')).json();
   d={at:Date.now(),map:Object.fromEntries(j.result.map(c=>[c.id,[c.startTimeSeconds,c.name]]))};await U.set('dates',d)}
  for(const tr of document.querySelectorAll('table.problems tr')){
   const a=tr.querySelector('a[href*="/problem/"]'),id=a?.getAttribute('href').match(/(?:problemset\/problem|contest)\/(\d+)/)?.[1],c=d.map[id];
   const after=tr.cells[1];if(!after)continue;
   const head=after.tagName==='TH',cell=el(head?'th':'td',head?'Date':'','up-date');after.after(cell);
   if(!head){cell.textContent='—';cell.title='Date not available'}
   if(c?.[0]){cell.textContent=new Date(c[0]*1000).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});cell.title=`${c[1]} (contest ${id})`}
  }
 }catch{}
}
if(!m)return;
if(settings.problemTimer===false)return;
const cid=+(m[1]||m[2]||m[3]),idx=m[4],key=`p:${cid}${idx}`;
const handle=document.querySelector('#header a[href^="/profile/"]')?.textContent.trim();
const fresh=(limit=0,running=true)=>({acc:0,running,start:Date.now(),since:Date.now(),limit,solved:false});
let t=await U.get(key);if(!t){t=fresh();t.start+=(settings.delay||0)*60000}await U.set(key,t);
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
async function check(){
 if(!handle||!t.running||document.hidden)return;
 try{const j=await(await fetch(`/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=10`)).json();
  if(j.status==='OK'&&U.accepted(j.result,cid,idx,t.since))save({...U.pause(t),solved:true});
 }catch{}
}
check();setInterval(check,20000);
})();

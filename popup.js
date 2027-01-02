const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s);
const fresh=m=>({duration:m*60000,acc:0,running:false,start:0});
let timer,contests=[],times=[],muted=[],per={},site='All',lastCountdown=25*60000,loaded=false;
const opened=new Set();
const FULL={CF:'Codeforces',AC:'AtCoder',LC:'LeetCode',CC:'CodeChef'};
function tab(id){$$('main').forEach(m=>m.hidden=m.id!==id);$$('nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===id));document.body.scrollTop=0}
function el(tag,text,props={}){return Object.assign(document.createElement(tag),{textContent:text,...props})}
const HOSTS={CF:'codeforces.com',AC:'atcoder.jp',LC:'leetcode.com',CC:'www.codechef.com'};
// each site's own icon; if it can't load, the text label stays on its own
function logo(site){const i=el('img','',{className:'logo',src:`https://${HOSTS[site]}/favicon.ico`,alt:''});i.onerror=()=>i.remove();return i}
function render(){
 const names={All:'All',CF:'CF',AC:'AC',LC:'LC',CC:'CC',Ended:'Ended'};
 $('#sites').replaceChildren(...Object.keys(names).map(n=>{const b=el('button',names[n],{type:'button',className:'chip',onclick:()=>{site=n;render()}});b.setAttribute('aria-pressed',n===site);if(HOSTS[n]){b.prepend(logo(n));b.title=FULL[n]}return b}));
 const shown=contests.filter(c=>{const over=c.start+c.dur<=Date.now();return site==='Ended'?over:!over&&(site==='All'||c.site===site)});
 shown.sort((a,b)=>site==='Ended'?b.start-a.start:a.start-b.start);
 const featured=site==='Ended'?null:shown.find(c=>c.start>Date.now())||shown[0];
 let last;
 const card=c=>{
  const big=c===featured,li=el('li','',{className:'card contest '+c.site+(big?' next':'')}),top=el('div','',{className:'top'});
  const badge=el('span',FULL[c.site],{className:'badge'});badge.prepend(logo(c.site));
  top.append(badge,el('span','',{className:'status'}));
  const cd=el('b','',{className:'cd'});cd.dataset.id=c.id;
  const when=el('div','',{className:'when'});
  when.append(upIcon('calendar',{size:12}),new Date(c.start).toLocaleString([],{weekday:'short',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}),upIcon('timer',{size:12}),length(c.dur));
  const l=el('label','',{className:'remind'});l.append(upIcon('bell',{size:13}),el('span','Remind me'));
  const i=el('input','',{type:'checkbox',className:'sw',checked:!muted.includes(c.id),ariaLabel:'Remind me for '+c.name});i.setAttribute('role','switch');
  i.onchange=()=>{muted=i.checked?muted.filter(x=>x!==c.id):[...muted,c.id];U.set('muted',muted);render()};l.append(i);
  li.append(top,el('a',c.name,{href:c.url,target:'_blank',className:'name'}),cd,when);
  if(c.start>Date.now()){
   li.append(l);
   if(!muted.includes(c.id)){
    const d=el('details','',{open:opened.has(c.id)}),row=el('div','',{className:'row'});d.append(el('summary','Reminder times for this round'),row);
    d.ontoggle=()=>d.open?opened.add(c.id):opened.delete(c.id);
    const draw=()=>row.replaceChildren(...[1440,60,30,15,5].map(m=>{const on=(per[c.id]||times).includes(m),b=el('button',m===1440?'24 h':m===60?'1 h':m+' m',{type:'button',className:'chip'});b.setAttribute('aria-pressed',on);
     b.onclick=()=>{const now=per[c.id]||times;per[c.id]=on?now.filter(x=>x!==m):[...now,m];U.set('per',per);draw()};return b}));
    draw();li.append(d)}
  }
  return li;
 };
 const rows=[];
 if(featured)rows.push(el('li','Next contest',{className:'group'}),card(featured));
 for(const c of shown){
  if(c===featured)continue;
  const g=site==='Ended'?'':day(c.start);if(g!==last&&g)rows.push(el('li',g,{className:'group'}));last=g;rows.push(card(c));
 }
 if(!shown.length){const li=el('li','',{className:'empty'});li.append(upIcon('inbox',{size:30}),el('b',site==='Ended'?'No rounds ended in the last two days.':'No upcoming rounds loaded.'));rows.push(li)}
 $('#list').replaceChildren(...rows);
 tick();
}
const length=ms=>{const m=Math.round(ms/60000);return m>=1440?Math.round(m/144)/10+' days':m>=60?Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':''):m+' min'};
function day(t){
 const d=Math.round((new Date(t).setHours(0,0,0,0)-new Date().setHours(0,0,0,0))/864e5);
 return d<=0?'Today':d===1?'Tomorrow':d<7?'This week':'Later';
}
function chips(){
 $('#chips').replaceChildren(...[[1440,'1 day'],[720,'12 h'],[300,'5 h'],[120,'2 h'],[60,'1 h'],[30,'30 m'],[10,'10 m'],[5,'5 m']].map(([m,l])=>{
  const b=el('button',l,{type:'button',className:'chip'});b.setAttribute('aria-pressed',times.includes(m));
  b.onclick=()=>{const n=times.includes(m)?times.filter(x=>x!==m):[...times,m];if(n.length){times=n;U.set('times',n);chips()}};
  return b}));
}
function tick(){
 const now=Date.now();
 $$('.cd').forEach(n=>{const c=contests.find(c=>c.id===n.dataset.id);if(!c)return;const s=c.start,e=s+c.dur,li=n.closest('li');
  const state=now>=e?'ended':now>=s?'live':s-now<36e5?'soon':'upcoming';li.dataset.state=state;
  li.querySelector('.status').textContent={ended:'Ended',live:'Running',soon:'Starting soon',upcoming:'Upcoming'}[state];
  n.textContent=state==='ended'?'Finished':state==='live'?U.fmt(e-now)+' left':'in '+U.fmt(s-now)});
 if(!timer)return;
 const x=U.elapsed(timer),d=timer.duration,done=d&&x>=d;
 $('#time').textContent=U.fmt(d?Math.ceil((d-x)/1000)*1000:x);
 $('#ring').style.strokeDashoffset=d?Math.min(100,x/d*100):0;
 const st=done?'done':timer.running?'run':x?'pause':'idle';$('#t').dataset.state=st;
 $('#state').textContent=done?'Time’s up':st==='run'?(d&&d-x<=3e5?'Almost there':'Running'):st==='pause'?'Paused':d?'Ready':'Stopwatch';
 if(d)lastCountdown=d;
 $$('[data-min]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.min*6e4===d));
 $('#modeDown').setAttribute('aria-pressed',!!d);$('#modeUp').setAttribute('aria-pressed',!d);$('#presets').hidden=!d;
 const label=done?'Restart':timer.running?'Pause':x?'Resume':'Start';
 if($('#toggle').dataset.label!==label){$('#toggle').dataset.label=label;$('#toggle').replaceChildren(upIcon(timer.running&&!done?'pause':'play',{fill:true,size:13}),label)}
}
const save=t=>{timer=t;U.set('timer',t);tick()};
(async()=>{
 $$('[data-icon]').forEach(n=>n.prepend(upIcon(n.dataset.icon)));
 $('#reset').prepend(upIcon('reset',{size:13}));
 const paint=v=>document.documentElement.dataset.theme=v;
 paint(await U.get('theme','light'));
 $$('nav button').forEach(b=>b.onclick=()=>tab(b.dataset.tab));
 tab('c');
 timer=await U.get('timer',fresh(25));times=await U.get('times',[60]);per=await U.get('per',{});muted=await U.get('muted',[]);chips();
 const cached=await U.get('contests2');contests=cached?.list||[];loaded=!!cached;
 $('#err').textContent=await U.get('error','');
 const s=await U.get('settings',U.defaults);
 for(const k in U.defaults){if(!$('#'+k))continue;const i=$('#'+k),f=i.type==='checkbox'?'checked':'value';i[f]=s[k]??U.defaults[k];i.onchange=()=>{s[k]=i.type==='number'?Math.max(0,+i.value||0):i[f];U.set('settings',s)}}
 // two frames: the saved state is painted first, then transitions come back for real clicks
 requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.remove('booting')));
 $('#theme').value=await U.get('theme','light');$('#theme').onchange=e=>{paint(e.target.value);U.set('theme',e.target.value)};
 $('#ver').textContent=chrome.runtime.getManifest().version;
 $('#defaults').onclick=async()=>{if(await confirmDialog('Reset settings?','Settings, theme and reminder choices go back to their defaults. Your library is not touched.','Reset')){await chrome.storage.local.remove(['settings','times','muted','per','theme','country']);location.reload()}};
 $('#clear').onclick=async()=>{if(await confirmDialog('Clear cached data?','Removes problem timers and cached statistics. Your library, notes and collections stay.','Clear')){await chrome.storage.local.remove(Object.keys(await chrome.storage.local.get(null)).filter(k=>/^(p:|a:|u2?:|subs:|groups:|ps$|dates$)/.test(k)));toast('Cached data cleared')}};
 $$('[data-min]').forEach(b=>b.onclick=()=>save(fresh(+b.dataset.min)));
 $('#custom').onchange=e=>{if(+e.target.value>0)save(fresh(Math.min(600,+e.target.value)));e.target.value=''};
 const mode=async minutes=>{if(!!timer.duration===!!minutes)return;if(timer.running&&!await confirmDialog('Switch mode?','The running timer will be reset.','Switch'))return;save(fresh(minutes))};
 $('#modeDown').onclick=()=>mode(lastCountdown/60000);$('#modeUp').onclick=()=>mode(0);
 $('#toggle').onclick=()=>save(timer.duration&&U.elapsed(timer)>=timer.duration?U.start(fresh(timer.duration/60000)):timer.running?U.pause(timer):U.start(timer));
 $('#reset').onclick=()=>save(fresh(timer.duration/60000));
 if(loaded)render();setTimeout(()=>{if(!loaded){loaded=true;render()}},4000);tick();setInterval(tick,500);
 chrome.storage.onChanged.addListener(c=>{if(c.contests2){contests=c.contests2.newValue?.list||[];loaded=true;render()}
  if(c.error)$('#err').textContent=c.error.newValue||'';
  if(c.timer&&c.timer.newValue){timer=c.timer.newValue;tick()}
  if(c.theme)paint(c.theme.newValue||'light');});
})();

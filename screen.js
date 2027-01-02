// Popup: Codeforces Activity tab. Numbers come from Act.summary / Act.series.
(()=>{
const $=s=>document.querySelector(s);
let data={},solves={},unit='day';
const UNITS={day:{label:'Daily',count:14,text:t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'}),tick:t=>new Date(t).getDate()},
 week:{label:'Weekly',count:8,text:t=>'Week of '+new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'}),tick:t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'numeric'})},
 month:{label:'Monthly',count:12,text:t=>new Date(t).toLocaleDateString('en-GB',{month:'long',year:'numeric'}),tick:t=>new Date(t).toLocaleDateString('en-GB',{month:'narrow'})}};
const dur=ms=>{const m=Math.round(ms/60000);return ms&&!m?'<1m':m>=60?Math.floor(m/60)+'h '+m%60+'m':m+'m'};
// today is shown to the second, so it visibly moves
const clock=ms=>{const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s/60)%60;return (h?h+'h ':'')+(h||m?m+'m ':'')+s%60+'s'};
const day=k=>new Date(k+'T00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'});

function draw(){
 const s=Act.summary(data);
 const tile=(label,text,hint)=>h('div',{class:'tile',title:hint||null},h('b',{},text),h('span',{},label));
 $('#aTiles').replaceChildren(tile('Yesterday',dur(s.yesterday)),tile('This week',dur(s.week),'Since Monday'),tile('This month',dur(s.month)),
  tile('Daily average',dur(s.average),'Average over days with any activity'),tile('Longest day',s.longest?dur(s.longest.ms):'0m',s.longest?day(s.longest.date):''));
 $('#aToday').textContent=clock(s.today);

 const today=data[Act.dayKey(Date.now())]||{},rows=Object.entries(Act.CATS).map(([k,l])=>[l,today[k]||0]).filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1]);
 $('#aBreak').replaceChildren(...(rows.length?rows.map(([l,ms])=>h('li',{},h('span',{},l),h('em',{},dur(ms)),h('i',{style:`width:${Math.max(2,ms/s.today*100)}%`})))
  :[h('li',{class:'hint'},'Nothing recorded today.')]));

 const u=UNITS[unit],points=Act.series(data,unit,u.count),max=Math.max(...points.map(p=>p.ms),1);
 const read=p=>$('#aRead').textContent=`${u.text(p.start)}: ${dur(p.ms)}`;
 $('#aPeak').textContent=max>1?'Peak '+dur(max):'';
 $('#aChart').replaceChildren(...points.map(p=>h('button',{type:'button','aria-label':`${u.text(p.start)}: ${dur(p.ms)}`,onmouseenter:()=>read(p),onfocus:()=>read(p)},h('i',{style:`height:${p.ms?Math.max(3,p.ms/max*100):0}%`}),h('small',{},String(u.tick(p.start))))));
 read(points.at(-1));
 document.querySelectorAll('#aUnit button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.unit===unit));

 editorials(tile);

 $('#aHistory').replaceChildren(...(s.days.length?s.days.slice().reverse().slice(0,60).map(d=>h('li',{},h('span',{},day(d.date)),h('em',{},dur(d.ms))))
  :[h('li',{class:'hint'},'History appears after you spend time on Codeforces.')]));
}
// time spent reading editorials, and the problems they were opened for
function editorials(tile){
 const spent=n=>Array.from({length:n},(_,i)=>{const d=new Date();d.setDate(d.getDate()-i);return data[Act.dayKey(d.getTime())]?.editorial||0}).reduce((a,b)=>a+b,0);
 const list=Object.entries(solves).filter(([,r])=>r.editorialAt).sort((a,b)=>b[1].editorialAt-a[1].editorialAt);
 $('#aEdTiles').replaceChildren(tile('Read today',dur(spent(1))),tile('Last 7 days',dur(spent(7))),tile('Problems',String(list.length),'Problems whose editorial you opened'));
 const how=r=>!r.acceptedAt?'Not solved yet':r.editorialAt<r.acceptedAt?'Before solving':'After solving';
 $('#aEditorials').replaceChildren(...(list.length?list.slice(0,10).map(([k,r])=>h('li',{},h('a',{href:Act.url(k),target:'_blank'},k.replace('/','')+(r.name?' · '+r.name:'')),
   h('em',{},how(r)+' · '+UNITS.day.text(r.editorialAt))))
  :[h('li',{class:'hint'},'Editorials you open are listed here.')]));
}
$('#aUnit').replaceChildren(...Object.entries(UNITS).map(([k,u])=>h('button',{type:'button','data-unit':k,onclick:()=>{unit=k;draw()}},u.label)));
Promise.all([U.get('screen',{}),U.get('solves',{})]).then(([a,b])=>{data=a;solves=b;draw()});

/* ---------- counting while this popup is open ---------- */
// The popup takes focus from the page, so the page stops counting. If a Codeforces tab is what you are looking at
// behind it, the popup carries on, and says so.
const live=(text,on=false)=>{$('#aLive').textContent=text;$('#aLive').classList.toggle('on',on)};
let from=Date.now();
async function beat(){
 const now=Date.now(),since=from;from=now;
 if((await U.get('settings',U.defaults)).screenTime===false)return live('Screen time is turned off in Settings.');
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
 let url;try{url=new URL(tab.url)}catch{}
 if(url?.hostname!=='codeforces.com')return live('Paused: the current tab is not Codeforces.');
 // a tab left open from before an install or update has no working page script
 const alive=await chrome.tabs.sendMessage(tab.id,{type:'ping'}).then(r=>!!r?.ok,()=>false);
 if(!alive)return live('Reload the Codeforces tab: it was opened before Upsolve was installed or updated, so nothing is tracked there.');
 const m=url.pathname.match(/^\/(?:contest\/(\d+)\/problem|problemset\/problem\/(\d+)|gym\/(\d+)\/problem)\/(\w+)/);
 await U.send({type:'tick',from:since,to:now,cat:Act.category(url.pathname),key:m?(m[1]||m[2]||m[3])+'/'+m[4]:''}).catch(()=>{});
 live('Counting now',true);
}
beat();setInterval(beat,1000);
chrome.storage.onChanged.addListener(c=>{if(c.screen)data=c.screen.newValue||{};if(c.solves)solves=c.solves.newValue||{};if(c.screen||c.solves)draw()});
})();

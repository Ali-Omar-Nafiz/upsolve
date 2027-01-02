// Save control on problem pages. It lives in a shadow root, so Codeforces styles and ours never touch.
(async()=>{
const m=location.pathname.match(/^\/(?:contest\/(\d+)\/problem|problemset\/problem\/(\d+)|gym\/(\d+)\/problem)\/(\w+)/);
const me=()=>{const h=document.querySelector('#header a[href^="/profile/"]')?.textContent.trim();if(h)U.get('handle').then(v=>v||U.set('handle',h))};
if(document.readyState==='loading')await new Promise(r=>document.addEventListener('DOMContentLoaded',r));
me();if(!m)return;
const side=document.querySelector('#sidebar')||document.querySelector('#pageContent');if(!side)return;
const contestId=m[1]||m[2]||m[3],key=contestId+'/'+m[4],id=contestId+m[4];
const name=document.querySelector('.problem-statement .title')?.textContent.replace(/^\w+\.\s*/,'').trim()||'';
const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids.filter(Boolean));return n};
const button=(cls,label,onclick,...kids)=>{const b=el('button',{type:'button',className:cls,onclick},...kids);b.setAttribute('aria-label',label);b.title=label;return b};
const select=(label,list,value)=>{const s=el('select',{},...list.map(([v,l])=>new Option(l,v)));s.setAttribute('aria-label',label);s.value=value;return s};

const CSS=`
:host{--bg:#fff;--up:#f3f5fb;--fg:#1a2033;--mute:#626c86;--line:#dbe0ec;--a:#4a5fe0;--a-fg:#fff;--bad:#c22f45;display:block;position:relative;z-index:30;margin:0 0 1em;font:13px/1.4 Inter,system-ui,sans-serif;color:var(--fg);text-align:left}
:host-context(html.up-dark){--bg:#171b27;--up:#212636;--fg:#eef0f7;--mute:#98a1ba;--line:#2a3042;--a:#8194ff;--a-fg:#0b0e18;--bad:#ff7b8b;color-scheme:dark}
:host-context(html.up-amoled){--bg:#000;--up:#141823;--line:#1f2432}
*{box-sizing:border-box}[hidden]{display:none!important}
.card,.pop{background:var(--bg);border:1px solid var(--line);border-radius:12px;box-shadow:0 2px 10px #10152214}
.card{padding:10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
button,select,textarea,input{font:inherit;color:inherit;background:var(--up);border:1px solid var(--line);border-radius:8px;padding:6px 9px}
button{cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;transition:border-color .15s,filter .15s}
button:hover{border-color:var(--a)}:focus-visible{outline:2px solid var(--a);outline-offset:1px}
.primary{background:var(--a);border-color:var(--a);color:var(--a-fg);font-weight:600}.primary:hover{filter:brightness(1.1)}
.main{flex:1}.split{display:flex;flex:1;gap:1px}.split .main{border-radius:8px 0 0 8px}.split .more{border-radius:0 8px 8px 0;padding:6px 8px}
.state{flex:1;min-width:0;display:flex;align-items:center;gap:8px}.state>.ic{color:var(--a)}.state b{display:block}.state small{display:block;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.state>div{min-width:0}
.icon{padding:6px;background:none;border-color:transparent;color:var(--mute)}.icon:hover{background:var(--up);color:var(--fg)}.icon.bad:hover{color:var(--bad)}
.menu,.pop{position:absolute;right:0;top:calc(100% + 6px);width:max(100%,270px);animation:in .15s ease-out}
.menu{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:4px;box-shadow:0 10px 30px #0004;max-height:260px;overflow:auto}
.menu p{margin:4px 8px;font-size:11px;color:var(--mute)}.menu button{width:100%;justify-content:flex-start;border-color:transparent;background:none}.menu button:hover{background:var(--up)}
.pop{padding:12px;box-shadow:0 14px 40px #0005;max-height:min(70vh,520px);overflow-y:auto;display:flex;flex-direction:column;gap:8px}
.head{display:flex;align-items:flex-start;gap:8px}.head div{flex:1;min-width:0}.head small{color:var(--mute);font:11px ui-monospace,monospace}.head b{display:block;overflow-wrap:anywhere}
.two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.field{display:flex;flex-direction:column;gap:8px;font-size:11px;font-weight:600;color:var(--mute);min-width:0}
.top{width:100%;display:flex;align-items:flex-start;gap:8px}
.badge{--c:#2563d9;flex:none;display:inline-flex;align-items:center;gap:8px;margin-left:auto;padding:2px 6px;border-radius:6px;font-size:9px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--c);background:color-mix(in srgb,var(--c) 13%,transparent);border:1px solid color-mix(in srgb,var(--c) 45%,transparent)}
.badge::before{content:"";width:5px;height:5px;border-radius:50%;background:var(--c)}
.badge.s-practicing{--c:#a86400}.badge.s-completed{--c:#087f4d}
:host-context(html.up-dark) .badge{--c:#7fb0ff}:host-context(html.up-dark) .badge.s-practicing{--c:#ffbe4d}:host-context(html.up-dark) .badge.s-completed{--c:#3ddc8c}
label{display:flex;flex-direction:column;gap:8px;font-size:11px;font-weight:600;color:var(--mute);min-width:0}label>*{font-size:13px;font-weight:400;color:var(--fg);width:100%}
textarea{resize:vertical;min-height:50px}
details summary{cursor:pointer;font-size:12px;color:var(--mute)}details[open]{display:flex;flex-direction:column;gap:8px}details label{margin-top:8px}
.foot{display:flex;align-items:center;gap:8px;position:sticky;bottom:-12px;margin:0 -12px -12px;padding:8px 12px 12px;background:var(--bg);flex:none}.pop>*{flex-shrink:0}.foot>span:first-child{flex:1;font-size:11px;color:var(--mute)}.foot button{min-width:84px}
.note{width:100%;display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--mute)}.note button{border:0;background:none;color:var(--a);font-weight:600;padding:0 4px}
@keyframes in{from{opacity:0;transform:translateY(-4px)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`+U.statusCSS;

const host=el('div',{className:'up-bookmark'}),root=host.attachShadow({mode:'open'});
const card=el('div',{className:'card'}),layer=el('div');
root.append(el('style',{textContent:CSS}),card,layer);
// keep Codeforces keyboard shortcuts away from our fields
root.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')close(true)});
side.prepend(host);if(side.id==='sidebar')U.arrange(side);

let saved=await U.get('saved',{}),cfg=await U.get('collections',{}),removed=false,flush=()=>{};
let solves=await U.get('solves',{}),handle=await U.get('me'),cache=handle?await U.get('subs:'+handle.toLowerCase()):null;
const statusNow=()=>Act.statusOf(key,saved,solves,cache);
const badge=()=>{const s=statusNow(),b=el('span',{className:'badge s-'+s,textContent:Lib.STATUSES[s],title:'Status is set automatically from your activity'});b.setAttribute('role','status');return b};
const rec=()=>saved?.[key]||{},cols=()=>Lib.collections(cfg);
let chain=Promise.resolve();
const note=el('span');
const WORDS={save:'Saved',remove:'Removed',restore:'Restored',move:'Moved',schedule:'Revisit updated'};
const edit=(op,...args)=>{const run=async()=>{
  try{saved=await U.lib(op,...args)}catch(e){U.tell(note,'Not saved. Try again.','error');throw e}
  draw();if(WORDS[op])U.tell(note,WORDS[op],'ok',2500)};
 const p=chain.then(run);chain=p.catch(()=>{});return p};
// rating and tags come from the cached problemset; they are stored, not shown here
async function info(){
 const meta=Lib.metaMap(await U.get('ps')).get(key);
 return {name:name||meta?.name,...(meta?.rating?{rating:meta.rating}:{}),...(meta?.tags?.length?{tags:meta.tags}:{})};
}
const saveProblem=async extra=>{const i=await info();removed=false;await edit('save',key,{...(rec().name?{}:{name:i.name}),rating:i.rating,tags:i.tags,...extra})};

function close(refocus){
 if(!layer.firstChild)return;flush();flush=()=>{};layer.replaceChildren();
 card.querySelector('[aria-expanded]')?.setAttribute('aria-expanded','false');
 if(refocus)card.querySelector('.main,.edit')?.focus();
}
document.addEventListener('pointerdown',e=>{if(!e.composedPath().includes(host))close()});
addEventListener('pagehide',()=>flush());

function quickMenu(e){
 const open=layer.querySelector('.menu');close();if(open)return;
 e.currentTarget.setAttribute('aria-expanded','true');
 layer.append(el('div',{className:'menu'},el('p',{textContent:'Quick save to'}),...[{id:'',name:'No collection',icon:'bookmark'},...cols()].map(c=>button('','Save to '+c.name,async()=>{close();await saveProblem({collectionId:c.id})},upIcon(c.icon,{size:14}),c.name))));
 layer.querySelector('button').focus();
}
function popover(){
 if(layer.querySelector('.pop'))return close();
 close();
 const v=rec(),isSaved=!!v.marked,p=Lib.view(key,{name,...v},cols(),new Map());
 const collection=select('Collection',[['','None'],...cols().map(c=>[c.id,c.name])],p.collection);
 const area=(field,placeholder)=>el('textarea',{value:v[field]||'',placeholder,rows:2});
 const fields={note:area('note','Key idea (optional)'),mistake:area('mistake','What tripped you up'),nextAction:area('nextAction','What to try next time')};
 const due=select('Revisit',[['keep',p.due?'Keep: '+new Date(p.due).toLocaleDateString('en-GB',{day:'numeric',month:'short'}):'Not scheduled'],...(p.due?[['0','Cancel revisit']]:[]),['1','Tomorrow'],['3','After 3 days'],['7','After 7 days'],['14','After 14 days'],['date','Custom date…']],'keep');
 const date=el('input',{type:'date',hidden:true});date.setAttribute('aria-label','Custom revisit date');
 const dueValue=()=>due.value==='keep'?undefined:due.value==='date'?Lib.fromDateInput(date.value)??undefined:+due.value?Lib.inDays(+due.value):null;
 const state=el('span');state.setAttribute('role','status');
 const label=(text,control)=>el('label',{},el('span',{textContent:text}),control);
 const more=el('details',{open:!!(v.mistake||v.nextAction)},el('summary',{textContent:'Mistake, next action, revisit'}),label('Mistake / observation',fields.mistake),label('Next action',fields.nextAction),label('Revisit',due),date);
 let primary;
 if(isSaved){
  // already saved: every change is kept as you make it
  const saver=Lib.autosaver(patch=>edit('update',key,patch),s=>U.tell(state,...{saving:['Saving…','loading'],saved:['Saved','ok'],error:['Not saved','error']}[s]));
  for(const [k,t] of Object.entries(fields)){t.oninput=()=>saver.push({[k]:t.value});t.onblur=()=>saver.flush()}
  flush=()=>saver.flush();
  collection.onchange=()=>edit('move',[key],collection.value);
  const schedule=()=>{const t=dueValue();if(t!==undefined)edit('schedule',key,t)};
  due.onchange=()=>{date.hidden=due.value!=='date';schedule()};date.onchange=schedule;
  primary=button('primary','Done',()=>close(true),'Done');
 }else{
  due.onchange=()=>{date.hidden=due.value!=='date'};
  primary=button('primary','Save problem',async()=>{
   const t=dueValue(),extra={collectionId:collection.value};
   for(const [k,f] of Object.entries(fields))if(f.value!==(v[k]||''))extra[k]=f.value;
   if(t)extra.due=t;
   primary.disabled=true;U.tell(state,'Saving…','loading');
   try{await saveProblem(extra);close(true)}catch{U.tell(state,'Not saved. Try again.','error');primary.disabled=false}
  },'Save');
 }
 const pop=el('div',{className:'pop'},
  el('div',{className:'head'},el('div',{},el('small',{textContent:id}),el('b',{textContent:name||v.name||id})),badge(),button('icon','Close',()=>close(true),upIcon('x',{size:14}))),
  label('Collection',collection),
  label('Key idea',fields.note),more,el('div',{className:'foot'},el('span',{},state),primary));
 pop.setAttribute('role','dialog');pop.setAttribute('aria-label',(isSaved?'Edit ':'Save ')+id);
 layer.append(pop);card.querySelector('[aria-expanded]')?.setAttribute('aria-expanded','true');
 primary.focus({preventScroll:true});
}
function draw(){
 const v=rec(),top=(title,sub,icon)=>el('div',{className:'top'},el('div',{className:'state'},upIcon(icon,{fill:v.marked,size:20}),el('div',{},el('b',{textContent:title}),el('small',{textContent:sub}))),badge());
 if(v.marked){
  const c=cols().find(x=>x.id===Lib.collectionOf(v,cols()));
  card.replaceChildren(top('Saved',c?.name||'No collection','bookmark'),
   button('main edit','Edit saved problem',popover,upIcon('pencil'),'Edit'),
   button('icon bad','Remove bookmark',async()=>{close();removed=true;await edit('remove',[key])},upIcon('trash')));
 }else{
  const main=button('primary main','Save this problem',popover,upIcon('bookmark'),'Save Problem');
  const more=button('primary more','Quick save to a collection',quickMenu,upIcon('chevron',{size:14}));more.setAttribute('aria-expanded','false');
  card.replaceChildren(top(id,'Not saved','bookmark'),el('div',{className:'split'},main,more));
  if(removed)card.append(el('div',{className:'note'},el('span',{textContent:'Bookmark removed'}),button('','Undo removal',async()=>{removed=false;await edit('restore',[key])},'Undo')));
 }
 card.append(note);
}
draw();
chrome.storage.onChanged.addListener(async c=>{
 if(c.saved)saved=c.saved.newValue||{};if(c.collections)cfg=c.collections.newValue||{};if(c.solves)solves=c.solves.newValue||{};
 if(c.me){handle=c.me.newValue;cache=handle?await U.get('subs:'+handle.toLowerCase()):null}
 const k=handle&&'subs:'+handle.toLowerCase();if(k&&c[k])cache=c[k].newValue;
 if(c.saved||c.collections||c.solves||c.me||k&&c[k])draw();
});
})();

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
.card{padding:10px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
button,select,textarea,input{font:inherit;color:inherit;background:var(--up);border:1px solid var(--line);border-radius:8px;padding:6px 9px}
button{cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:border-color .15s,filter .15s}
button:hover{border-color:var(--a)}:focus-visible{outline:2px solid var(--a);outline-offset:1px}
.primary{background:var(--a);border-color:var(--a);color:var(--a-fg);font-weight:600}.primary:hover{filter:brightness(1.1)}
.main{flex:1}.split{display:flex;flex:1;gap:1px}.split .main{border-radius:8px 0 0 8px}.split .more{border-radius:0 8px 8px 0;padding:6px 8px}
.state{flex:1;min-width:0;display:flex;align-items:center;gap:8px}.state>.ic{color:var(--a)}.state b{display:block}.state small{display:block;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.state>div{min-width:0}
.icon{padding:6px;background:none;border-color:transparent;color:var(--mute)}.icon:hover{background:var(--up);color:var(--fg)}.icon.bad:hover{color:var(--bad)}
.menu,.pop{position:absolute;right:0;top:calc(100% + 6px);width:max(100%,270px);animation:in .15s ease-out}
.menu{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:4px;box-shadow:0 10px 30px #0004;max-height:260px;overflow:auto}
.menu p{margin:4px 8px;font-size:11px;color:var(--mute)}.menu button{width:100%;justify-content:flex-start;border-color:transparent;background:none}.menu button:hover{background:var(--up)}
.pop{padding:12px;box-shadow:0 14px 40px #0005;max-height:min(70vh,520px);overflow-y:auto;display:flex;flex-direction:column;gap:9px}
.head{display:flex;align-items:flex-start;gap:8px}.head div{flex:1;min-width:0}.head small{color:var(--mute);font:11px ui-monospace,monospace}.head b{display:block;overflow-wrap:anywhere}
.two{display:grid;grid-template-columns:1fr 1fr;gap:7px}
label{display:flex;flex-direction:column;gap:3px;font-size:11px;font-weight:600;color:var(--mute);min-width:0}label>*{font-size:13px;font-weight:400;color:var(--fg);width:100%}
textarea{resize:vertical;min-height:50px}
details summary{cursor:pointer;font-size:12px;color:var(--mute)}details[open]{display:flex;flex-direction:column;gap:8px}details label{margin-top:8px}
.foot{display:flex;align-items:center;gap:8px;position:sticky;bottom:-12px;margin:0 -12px -12px;padding:8px 12px 12px;background:var(--bg);flex:none}.pop>*{flex-shrink:0}.foot span{flex:1;font-size:11px;color:var(--mute)}.foot button{min-width:84px}
.note{width:100%;display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--mute)}.note button{border:0;background:none;color:var(--a);font-weight:600;padding:0 4px}
@keyframes in{from{opacity:0;transform:translateY(-4px)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;

const host=el('div',{className:'up-bookmark'}),root=host.attachShadow({mode:'open'});
const card=el('div',{className:'card'}),layer=el('div');
root.append(el('style',{textContent:CSS}),card,layer);
// keep Codeforces keyboard shortcuts away from our fields
root.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')close(true)});
side.prepend(host);

let saved=await U.get('saved',{}),cfg=await U.get('collections',{}),removed=false,flush=()=>{};
const rec=()=>saved?.[key]||{},cols=()=>Lib.collections(cfg);
let chain=Promise.resolve();
const edit=f=>{const run=async()=>{const s=await U.get('saved',{}),next=f(s);if(next!==s)await U.set('saved',next);saved=next;draw()};
 const p=chain.then(run);chain=p.catch(()=>{});return p};
// rating and tags come from the cached problemset; they are stored, not shown here
async function info(){
 const meta=Lib.metaMap(await U.get('ps')).get(key);
 return {name:name||meta?.name,...(meta?.rating?{rating:meta.rating}:{}),...(meta?.tags?.length?{tags:meta.tags}:{})};
}
const saveProblem=async extra=>{const i=await info();removed=false;await edit(s=>Lib.save(s,key,{...(s[key]?.name?{}:{name:i.name}),rating:i.rating,tags:i.tags,...extra}))};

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
 layer.append(el('div',{className:'menu'},el('p',{textContent:'Quick save to'}),...cols().map(c=>button('','Save to '+c.name,async()=>{close();await saveProblem({collectionId:c.id})},upIcon(c.icon,{size:14}),c.name))));
 layer.querySelector('button').focus();
}
function popover(){
 if(layer.querySelector('.pop'))return close();
 close();
 const v=rec(),isSaved=!!v.marked,p=Lib.view(key,{name,...v},cols(),new Map());
 const collection=select('Collection',cols().map(c=>[c.id,c.name]),isSaved||v.collectionId?p.collection:'tosolve');
 const status=select('Solving status',Object.entries(Lib.STATUSES),p.status);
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
  const saver=Lib.autosaver(patch=>edit(s=>Lib.update(s,key,patch)),s=>state.textContent={saving:'Saving…',saved:'Saved',error:'Not saved'}[s]);
  for(const [k,t] of Object.entries(fields)){t.oninput=()=>saver.push({[k]:t.value});t.onblur=()=>saver.flush()}
  flush=()=>saver.flush();
  collection.onchange=async()=>{await edit(s=>Lib.move(s,[key],collection.value));status.value=Lib.status(rec())};
  status.onchange=async()=>{await edit(s=>Lib.setStatus(s,[key],status.value));collection.value=Lib.collectionOf(rec(),cols())};
  const schedule=()=>{const t=dueValue();if(t!==undefined)edit(s=>Lib.schedule(s,key,t))};
  due.onchange=()=>{date.hidden=due.value!=='date';schedule()};date.onchange=schedule;
  primary=button('primary','Done',()=>close(true),'Done');
 }else{
  // status follows the three matching collections until you choose one yourself
  let chosen=false;
  status.onchange=()=>{chosen=true};
  collection.onchange=()=>{const s={tosolve:'todo',practicing:'practicing',completed:'completed'}[collection.value];if(s&&!chosen)status.value=s};
  due.onchange=()=>{date.hidden=due.value!=='date'};
  primary=button('primary','Save problem',async()=>{
   const t=dueValue(),extra={collectionId:collection.value};
   if(chosen||status.value!==Lib.status(rec()))extra.status=status.value;
   for(const [k,f] of Object.entries(fields))if(f.value!==(v[k]||''))extra[k]=f.value;
   if(t)extra.due=t;
   primary.disabled=true;
   try{await saveProblem(extra);close(true)}catch{state.textContent='Could not save. Try again.';primary.disabled=false}
  },'Save');
 }
 const pop=el('div',{className:'pop'},
  el('div',{className:'head'},el('div',{},el('small',{textContent:id}),el('b',{textContent:name||v.name||id})),button('icon','Close',()=>close(true),upIcon('x',{size:14}))),
  el('div',{className:'two'},label('Collection',collection),label('Status',status)),
  label('Key idea',fields.note),more,el('div',{className:'foot'},state,primary));
 pop.setAttribute('role','dialog');pop.setAttribute('aria-label',(isSaved?'Edit ':'Save ')+id);
 layer.append(pop);card.querySelector('[aria-expanded]')?.setAttribute('aria-expanded','true');
 primary.focus({preventScroll:true});
}
function draw(){
 const v=rec();
 if(v.marked){
  const c=cols().find(x=>x.id===Lib.collectionOf(v,cols()));
  card.replaceChildren(
   el('div',{className:'state'},upIcon('bookmark',{fill:true,size:20}),el('div',{},el('b',{textContent:'Saved'}),el('small',{textContent:c.name+' · '+Lib.STATUSES[Lib.status(v)]}))),
   button('icon edit','Edit saved problem',popover,upIcon('pencil')),
   button('icon bad','Remove bookmark',async()=>{close();removed=true;await edit(s=>Lib.remove(s,[key]))},upIcon('trash')));
 }else{
  const main=button('primary main','Save this problem',popover,upIcon('bookmark'),'Save Problem');
  const more=button('primary more','Quick save to a collection',quickMenu,upIcon('chevron',{size:14}));more.setAttribute('aria-expanded','false');
  card.replaceChildren(el('div',{className:'split'},main,more));
  if(removed)card.append(el('div',{className:'note'},el('span',{textContent:'Bookmark removed'}),button('','Undo removal',async()=>{removed=false;await edit(s=>Lib.restore(s,[key]))},'Undo')));
 }
}
draw();
chrome.storage.onChanged.addListener(c=>{if(c.saved)saved=c.saved.newValue||{};if(c.collections)cfg=c.collections.newValue||{};if(c.saved||c.collections)draw()});
})();

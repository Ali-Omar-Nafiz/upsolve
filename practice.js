// Practice tab: Overview, Library, Revisit, Upsolve queue and Suggestions.
(()=>{
const state={panel:'overview',q:'',collection:'',status:'',tag:'',min:'',max:'',revisit:'',editorial:'',days:'',solvedSort:'solved',solvedShow:'',solvedDays:'',solvedLimit:60,sort:'recent',view:'list',filtersOpen:false,selecting:false,limit:60};
const picked=new Set(),revealed=new Set();
let data={saved:{},cfg:{},cols:Lib.collections(),items:[],study:null,goal:10,settings:U.defaults,solves:{}},meta=new Map();
const panels={overview:'Overview',library:'Library',solved:'Solved',revisit:'Revisit',queue:'Queue',suggest:'Suggested'};
const dateText=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',...(new Date(t).getFullYear()===new Date().getFullYear()?{}:{year:'numeric'})});
const colOf=id=>data.cols.find(c=>c.id===id)||{id:'',name:'No collection',color:'slate',icon:'bookmark'};
const colChoices=()=>[['','No collection'],...data.cols.map(c=>[c.id,c.name])];
const RANGES=[['','Any time'],['1','Today'],['7','Last 7 days'],['30','Last 30 days'],['365','Last year']];
const editorialText=(r,at)=>{
 if(!r?.editorialAt)return '';
 if(at&&r.editorialAt>=at)return 'Editorial opened after solving';
 const after=r.sessionStartedAt&&r.editorialAt>=r.sessionStartedAt?' after '+Act.span(r.editorialAt-r.sessionStartedAt):'';
 return 'Editorial opened'+after+(at?' (before solving)':'');
};
// solving time, date and editorial use for one solved problem
function solveLine(key,solvedAt){
 const r=data.solves[key],at=r?.acceptedAt||solvedAt;
 if(!at)return r?.editorialAt?h('div',{class:'line solve'},h('span',{},editorialText(r))):null;
 const method=Act.classify(r||{acceptedAt:at});
 return h('div',{class:'line solve'},
  h('span',{title:'Solving time'},upIcon('timer',{size:11}),r?.durationMs?Act.span(r.durationMs):'Time unknown'),
  h('span',{title:'Solved '+new Date(at).toLocaleString()},upIcon('check',{size:11}),dateText(at)),
  h('span',{class:'m-'+method,title:editorialText(r,at)||null},upIcon('book',{size:11}),Act.METHODS[method]));
}
const colTag=id=>{const c=colOf(id);return h('span',{class:'col-tag tone-'+c.color},upIcon(c.icon,{size:11}),c.name)};
const revisitText=p=>p.revisit==='overdue'?'Overdue since '+dateText(p.due):p.revisit==='today'?'Revisit today':'Revisit '+dateText(p.due);
const revisitTag=p=>p.revisit==='none'?null:h('span',{class:'pill rv-'+p.revisit},upIcon('calendar',{size:11}),revisitText(p));
const ratingTag=r=>r?h('span',{class:'rating r-'+(r<1200?'gray':r<1400?'green':r<1600?'cyan':r<1900?'blue':r<2100?'violet':r<2400?'orange':'red')},String(r)):h('span',{class:'rating none',title:'No rating available'},'—');
const title=p=>h('a',{class:'title',href:p.url,target:'_blank',title:p.name},p.name);
const empty=(icon,head,text,action)=>h('div',{class:'empty'},upIcon(icon,{size:30}),h('b',{},head),h('p',{},text),action);

// spoiler control: tags of unsolved problems stay behind a click when "Hide problem tags" is on
function tagList(p,max=3){
 if(!p.tags.length)return null;
 if(data.settings.hideTags!==false&&p.status!=='completed'&&!revealed.has(p.key))
  return h('button',{type:'button',class:'tag reveal',onclick:e=>{revealed.add(p.key);e.target.replaceWith(tagList(p,max))}},`Show ${p.tags.length} tag${p.tags.length>1?'s':''}`);
 return h('span',{class:'tags'},p.tags.slice(0,max).map(t=>h('span',{class:'tag'},t)),p.tags.length>max?h('span',{class:'tag',title:p.tags.slice(max).join(', ')},'+'+(p.tags.length-max)):null);
}

async function load(){
 const [saved,cfg,st,goal,ps,settings,solves]=await Promise.all([U.get('saved',{}),U.get('collections',{}),U.get('study'),U.get('goal',10),U.get('ps'),U.get('settings',U.defaults),U.get('solves',{})]);
 meta=Lib.metaMap(ps);
 data={saved,cfg,study:st,goal,settings,solves,cols:Lib.collections(cfg),items:Lib.all(saved,cfg,meta,undefined,solves)};
 for(const k of picked)if(!saved[k]?.marked)picked.delete(k);
 if(state.collection&&!data.cols.some(c=>c.id===state.collection))state.collection='';
 draw();
}

/* ---------- actions ---------- */
const edit=(op,args,message,undo)=>store.edit(op,...args).then(()=>message&&toast(message,{undo}));
const removeMarks=keys=>edit('remove',[keys],keys.length>1?`${keys.length} bookmarks removed`:'Bookmark removed',()=>store.edit('restore',keys));
const scheduleChoices=()=>[['Tomorrow',1],['3 days',3],['7 days',7],['14 days',14]];
function schedulePicker(current,choose){
 const date=h('input',{type:'date','aria-label':'Custom revisit date',min:new Date(Lib.inDays(0)-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10)});
 date.onchange=()=>{const t=Lib.fromDateInput(date.value);if(t)choose(t)};
 return h('div',{class:'schedule'},scheduleChoices().map(([l,n])=>h('button',{type:'button',class:'chip','aria-pressed':current===Lib.inDays(n),onclick:()=>choose(Lib.inDays(n))},l)),date);
}

// full editor: collection, status, notes (autosaved) and revisit. Redraws behind it do not disturb typing.
function editor(key){
 const v=data.saved[key];if(!v)return;
 let p=Lib.view(key,v,data.cols,meta);
 const saveState=h('span',{class:'save-state',role:'status'});
 const saver=Lib.autosaver(patch=>store.edit('update',key,patch),s=>saveState.textContent={saving:'Saving…',saved:'Saved',error:'Not saved'}[s]);
 const field=(name,label,placeholder,value)=>{
  const t=h('textarea',{rows:2,placeholder,value,oninput:()=>saver.push({[name]:t.value}),onblur:()=>saver.flush()});
  return h('label',{class:'field'},h('span',{},label),t);
 };
 const collection=h('select',{'aria-label':'Collection'},options(colChoices(),p.collection));
 const status=h('span',{class:'pill st-'+p.status,title:'Set automatically from your activity'},Lib.STATUSES[p.status]);
 const solved=h('select',{'aria-label':'How you solved it'},options([['','Not recorded'],...Object.entries(Lib.SOLVE_TYPES)],p.solveType));
 const sync=s=>{p=Lib.view(key,s[key],data.cols,meta,undefined,data.solves[key]);collection.value=p.collection;drawRevisit()};
 collection.onchange=()=>(p.marked?store.edit('move',[key],collection.value):store.edit('save',key,{collectionId:collection.value})).then(sync);
 solved.onchange=()=>store.edit('update',key,{solveType:solved.value||null});
 const box=h('div');
 const drawRevisit=()=>box.replaceChildren(
  h('p',{class:'hint'},p.due?revisitText(p):'No revisit scheduled.'),
  schedulePicker(p.due,t=>store.edit('schedule',key,t).then(sync)),
  p.due?h('button',{type:'button',class:'link',onclick:()=>store.edit('schedule',key,null).then(sync)},'Cancel revisit'):'',
  p.history.length?h('p',{class:'hint'},'Revisited '+p.history.slice(-3).reverse().map(x=>dateText(x.at)+(Lib.SOLVE_TYPES[x.result]?' ('+Lib.SOLVE_TYPES[x.result].toLowerCase()+')':'')).join(', ')):'');
 drawRevisit();
 const flush=()=>saver.flush();
 addEventListener('pagehide',flush);
 const d=modal(p.id+' · '+p.name,[
  h('div',{class:'two'},h('div',{class:'field'},h('span',{},'Status (automatic)'),status),h('label',{class:'field'},h('span',{},'Collection'),collection)),
  solveLine(key,p.solvedAt),
  field('note','Key idea','The insight that cracks it',p.note),
  field('mistake','Mistake / observation','What tripped you up',p.mistake),
  field('nextAction','Next action','What to try next time',p.nextAction),
  h('div',{class:'field'},h('span',{},'Revisit'),box),
  h('label',{class:'field'},h('span',{},'How you solved it (optional)'),solved)
 ],[saveState,h('a',{class:'btn',href:p.url,target:'_blank'},upIcon('open'),'Open'),h('button',{type:'button',class:'primary',onclick:()=>d.close()},'Done')],()=>{removeEventListener('pagehide',flush);flush()});
}

function markRevisited(p){
 let result='',next=null;
 const group=(list,get,set)=>{const row=h('div',{class:'schedule'});const paint=()=>row.replaceChildren(...list.map(([l,v])=>h('button',{type:'button',class:'chip','aria-pressed':get()===v,onclick:()=>{set(v);paint()}},l)));paint();return row};
 const d=modal('Revisited '+p.id,[
  h('div',{class:'field'},h('span',{},'How did it go? (optional)'),group([['Independently','solo'],['With hints','hints'],['After editorial','editorial']],()=>result,v=>result=result===v?'':v)),
  h('div',{class:'field'},h('span',{},'Try it again'),group([['No','' ],...scheduleChoices()],()=>next??'',v=>next=v||null))
 ],[h('button',{type:'button',onclick:()=>d.close()},'Cancel'),h('button',{type:'button',class:'primary',onclick:()=>{d.close();edit('revisited',[p.key,{result,next:next&&Lib.inDays(next)}],next?`Next revisit ${dateText(Lib.inDays(next))}`:'Marked as revisited')}},'Save')]);
}

function collectionForm(c){
 let color=c?.color||'blue',icon=c?.icon||'folder';
 const name=h('input',{value:c?.name||'',maxlength:40,placeholder:'e.g. Dynamic Programming','aria-label':'Collection name',disabled:c?.builtin});
 const error=h('p',{class:'error',role:'alert'});
 const swatches=(list,get,set,make)=>{const row=h('div',{class:'swatches'});const paint=()=>row.replaceChildren(...list.map(x=>make(x,get()===x,()=>{set(x);paint()})));paint();return row};
 const submit=async()=>{
  try{
   const cfg=await U.get('collections',{});
   await U.set('collections',c?Lib.editCollection(cfg,c.id,{...(c.builtin?{}:{name:name.value}),color,icon}):Lib.addCollection(cfg,{name:name.value,color,icon}));
   d.close();toast(c?'Collection updated':'Collection created');
  }catch(e){error.textContent=e.message}
 };
 name.onkeydown=e=>{if(e.key==='Enter')submit()};
 const d=modal(c?'Edit collection':'New collection',[
  h('label',{class:'field'},h('span',{},c?.builtin?'Name (default collections keep their name)':'Name'),name),
  h('div',{class:'field'},h('span',{},'Color'),swatches(Lib.COLORS,()=>color,v=>color=v,(x,on,click)=>h('button',{type:'button',class:'swatch tone-'+x,'aria-pressed':on,'aria-label':x,title:x,onclick:click}))),
  h('div',{class:'field'},h('span',{},'Icon'),swatches(Lib.ICON_CHOICES,()=>icon,v=>icon=v,(x,on,click)=>h('button',{type:'button',class:'icon-btn','aria-pressed':on,'aria-label':x,title:x,onclick:click},upIcon(x)))),
  error
 ],[h('button',{type:'button',onclick:()=>d.close()},'Cancel'),h('button',{type:'button',class:'primary',onclick:submit},c?'Save':'Create')]);
}
function deleteForm(c){
 const n=data.items.filter(p=>data.saved[p.key].collectionId===c.id).length;
 const to=h('select',{'aria-label':'Move problems to'},options(colChoices().filter(x=>x[0]!==c.id),''));
 const d=modal(`Delete “${c.name}”?`,[h('p',{},n?`Its ${n} problem${n>1?'s':''} will be moved, not deleted.`:'This collection is empty.'),n?h('label',{class:'field'},h('span',{},'Move problems to'),to):null],
 [h('button',{type:'button',onclick:()=>d.close()},'Cancel'),h('button',{type:'button',class:'danger',onclick:async()=>{
  const cfg=await U.get('collections',{}),next=Lib.deleteCollection(cfg,{},c.id,to.value).cfg;
  await store.edit('dropCollection',c.id,to.value);
  await U.set('collections',next);d.close();toast('Collection deleted')}},'Delete collection')]);
}
function manageCollections(){
 const list=h('ul',{class:'manage'});
 const paint=()=>list.replaceChildren(...data.cols.map(c=>h('li',{},colTag(c.id),h('span',{class:'grow'}),
  iconBtn('pencil','Edit '+c.name,()=>{d.close();collectionForm(c)}),c.builtin?h('span',{class:'icon-gap'}):iconBtn('trash','Delete '+c.name,()=>{d.close();deleteForm(c)}))));
 paint();
 const d=modal('Collections',list,[h('button',{type:'button',class:'primary',onclick:()=>{d.close();collectionForm()}},upIcon('plus'),'New collection')]);
}

/* ---------- panels ---------- */
function overview(){
 const c=Lib.counts(data.items),st=data.study,week=st?.week||0,pct=Math.min(100,Math.round(week/data.goal*100));
 const stat=(n,l,onclick,tone)=>h('button',{type:'button',class:'stat'+(tone?' '+tone:''),onclick},h('b',{},String(n)),h('span',{},l));
 const recent=data.items.filter(p=>p.marked&&p.savedAt).sort((a,b)=>b.savedAt-a.savedAt).slice(0,3);
 document.querySelector('#stats').replaceChildren(
  stat(c.total,'Saved',()=>showLibrary({})),stat(c.todo,'To solve',()=>showLibrary({status:'todo'})),stat(c.practicing,'Practicing',()=>showLibrary({status:'practicing'})),
  stat(c.completed,'Completed',()=>showLibrary({status:'completed'})),stat(c.due,'Due',()=>go('revisit'),c.due?'alert':''));
 document.querySelector('#week').textContent=st?`${week} of ${data.goal} solved this week`:'Enter your handle and refresh to track progress.';
 document.querySelector('#streak').replaceChildren(...(st?[upIcon('flame',{size:14}),`${st.streak}-day streak`]:[]));
 const meter=document.querySelector('#meter');meter.setAttribute('aria-valuenow',week);meter.setAttribute('aria-valuemax',data.goal);meter.firstElementChild.style.width=pct+'%';
 const goal=document.querySelector('#goal');if(document.activeElement!==goal)goal.value=data.goal;
 document.querySelector('#recent').replaceChildren(...(recent.length?recent.map(p=>h('li',{class:'mini'},h('span',{class:'pid'},p.id),title(p),ratingTag(p.rating))):[h('li',{class:'hint'},'Problems you save from now on show up here.')]));
}

const filtersActive=()=>['collection','status','tag','min','max','revisit','editorial','days'].filter(k=>state[k]).length;
function showLibrary(f){Object.assign(state,{q:'',collection:'',status:'',tag:'',min:'',max:'',revisit:'',editorial:'',days:'',limit:60},f);document.querySelector('#search').value='';go('library')}
function visible(){return Lib.filter(data.items.filter(p=>p.marked),state,data.cols)}

function library(){
 const marked=data.items.filter(p=>p.marked),c=Lib.counts(data.items),list=visible();
 // collection rail
 const chip=(id,label,n,icon,tone)=>h('button',{type:'button',class:'rail-chip'+(tone?' tone-'+tone:''),'aria-pressed':state.collection===id,onclick:()=>{state.collection=id;state.limit=60;draw()}},icon?upIcon(icon,{size:12}):null,label,h('em',{},String(n)));
 const rail=document.querySelector('#rail'),x=rail.scrollLeft;
 rail.replaceChildren(chip('','All Problems',marked.length),...data.cols.map(col=>chip(col.id,col.name,c.by[col.id]||0,col.icon,col.color)),
  h('button',{type:'button',class:'rail-chip add',onclick:()=>collectionForm()},upIcon('plus',{size:12}),'New'));
 rail.scrollLeft=x;
 // toolbar state
 document.querySelector('#filterCount').textContent=filtersActive()||'';
 document.querySelector('#filterBtn').setAttribute('aria-expanded',state.filtersOpen);
 document.querySelector('#filters').hidden=!state.filtersOpen;
 const fill=(id,list,value)=>{const s=document.querySelector(id);if(document.activeElement!==s)s.replaceChildren(...options(list,value))};
 fill('#fCollection',[['','Any collection'],...data.cols.map(x=>[x.id,x.name])],state.collection);
 fill('#fStatus',[['','Any status'],...Object.entries(Lib.STATUSES),['unsolved','Unsolved']],state.status);
 fill('#fEditorial',[['','Any editorial use'],['opened','Editorial opened'],['none','No editorial detected']],state.editorial);
 fill('#fDays',[['','Solved: any time'],...RANGES.slice(1).map(([v,l])=>[v,'Solved: '+l.toLowerCase()])],state.days);
 const tags=[...new Set(marked.flatMap(p=>p.tags))].sort();
 fill('#fTag',[['','Any tag'],...tags.map(t=>[t,t])],state.tag);
 fill('#fRevisit',[['','Any revisit'],['due','Due now'],['overdue','Overdue'],['upcoming','Scheduled'],['none','Not scheduled']],state.revisit);
 for(const [id,k] of [['#fMin','min'],['#fMax','max']]){const i=document.querySelector(id);if(document.activeElement!==i)i.value=state[k]}
 for(const [id,v] of [['#viewList','list'],['#viewGrid','grid']])document.querySelector(id).setAttribute('aria-pressed',state.view===v);
 document.querySelector('#selectBtn').setAttribute('aria-pressed',state.selecting);
 bulkBar(list);
 document.querySelector('#count').textContent=marked.length?`${list.length} of ${marked.length} problem${marked.length>1?'s':''}`:'';
 const ul=document.querySelector('#marks');ul.className='problems '+state.view;
 if(!marked.length)return ul.replaceChildren(h('li',{class:'plain'},empty('bookmark','Your library is empty','Open a Codeforces problem and press Save Problem.')));
 if(!list.length)return ul.replaceChildren(h('li',{class:'plain'},empty('search','No matches','Try a different search or clear the filters.',h('button',{type:'button',onclick:()=>showLibrary({})},'Clear filters'))));
 ul.replaceChildren(...list.slice(0,state.limit).map(row));
 if(list.length>state.limit)ul.append(h('li',{class:'plain'},h('button',{type:'button',class:'wide',onclick:()=>{state.limit+=60;draw()}},`Show more (${list.length-state.limit})`)));
}
function row(p){
 const box=h('input',{type:'checkbox',class:'check',checked:picked.has(p.key),'aria-label':'Select '+p.name,onchange:()=>{box.checked?picked.add(p.key):picked.delete(p.key);li.classList.toggle('picked',box.checked);bulkBar(visible())}});
 const li=h('li',{class:'problem tone-'+colOf(p.collection).color+(picked.has(p.key)?' picked':'')+(p.revisit==='overdue'?' late':''),'data-key':p.key},
  state.selecting?box:null,
  h('div',{class:'main'},
   h('div',{class:'line'},h('span',{class:'pid'},p.id),title(p),ratingTag(p.rating)),
   h('div',{class:'line meta'},p.collection?colTag(p.collection):'',h('span',{class:'pill st-'+p.status},Lib.STATUSES[p.status]),revisitTag(p),
    p.hasNote?h('span',{class:'has-note',title:[p.note,p.mistake,p.nextAction].filter(Boolean).join('\n'),'aria-label':'Has a note'},upIcon('note',{size:12})):null,
    p.savedAt?h('span',{class:'when',title:'Saved '+new Date(p.savedAt).toLocaleString()},dateText(p.savedAt)):null),
   solveLine(p.key,p.solvedAt),
   tagList(p)),
  h('div',{class:'actions'},iconBtn('pencil','Edit notes and details',()=>editor(p.key)),iconBtn('open','Open on Codeforces',()=>chrome.tabs.create({url:p.url})),iconBtn('trash','Remove bookmark',()=>removeMarks([p.key]),'quiet-danger')));
 return li;
}
function bulkBar(list){
 const bar=document.querySelector('#bulk');bar.hidden=!state.selecting;if(!state.selecting)return;
 const keys=[...picked],none=!keys.length;
 const move=h('select',{'aria-label':'Move selected to collection',disabled:none},h('option',{value:'-'},'Move to…'),options(colChoices(),'-'));
 move.onchange=()=>{const id=move.value;if(id!=='-')edit('move',[keys,id],`${keys.length} moved to ${colOf(id).name}`)};
 const shown=list.map(p=>p.key),everything=shown.length>0&&shown.every(k=>picked.has(k));
 bar.replaceChildren(
  h('b',{},`${keys.length} selected`),
  h('button',{type:'button',class:'link',onclick:()=>{shown.forEach(k=>everything?picked.delete(k):picked.add(k));draw()}},everything?'Deselect all':'Select all'),
  h('button',{type:'button',class:'link',disabled:none,onclick:()=>{picked.clear();draw()}},'Clear selection'),
  h('div',{class:'bulk-actions'},move,
   h('button',{type:'button',class:'danger',disabled:none,onclick:async()=>{
    if(await confirmDialog(`Remove ${keys.length} bookmark${keys.length>1?'s':''}?`,'Your notes are kept and come back if you save a problem again.','Remove')){picked.clear();removeMarks(keys)}}},upIcon('trash'),'Remove')));
}

function revisit(){
 const due=data.items.filter(p=>p.due).sort((a,b)=>a.due-b.due);
 const section=(head,list)=>list.length?[h('h2',{},head,h('em',{},String(list.length))),h('ul',{class:'problems list'},list.map(p=>h('li',{class:'problem'+(p.revisit==='overdue'?' late':'')},
  h('div',{class:'main'},h('div',{class:'line'},h('span',{class:'pid'},p.id),title(p),ratingTag(p.rating)),h('div',{class:'line meta'},revisitTag(p),p.solveType?h('span',{class:'pill'},Lib.SOLVE_TYPES[p.solveType]):null),
   p.nextAction?h('p',{class:'next-action'},'Next: '+p.nextAction):null),
  h('div',{class:'actions'},iconBtn('check','Mark revisited',()=>markRevisited(p),'go'),iconBtn('pencil','Edit or reschedule',()=>editor(p.key))))))]:[];
 const today=due.filter(p=>p.revisit==='today'),late=due.filter(p=>p.revisit==='overdue'),later=due.filter(p=>p.revisit==='upcoming');
 document.querySelector('#revisit').replaceChildren(...(due.length?[...section('Overdue',late),...section('Revisit today',today),...section('Coming up',later)]
  :[empty('calendar','Nothing to revisit','Schedule another attempt from any saved problem.')]));
 if(due.length&&!late.length&&!today.length)document.querySelector('#revisit').prepend(h('p',{class:'hint'},'Nothing due today.'));
}

function queue(){
 const list=data.items.filter(p=>p.queued).sort((a,b)=>(a.status==='completed')-(b.status==='completed'));
 document.querySelector('#queue').replaceChildren(...(list.length?list.map(p=>h('li',{class:'problem'},
  h('div',{class:'main'},h('div',{class:'line'},h('span',{class:'pid'},p.id),title(p),ratingTag(p.rating)),
   h('div',{class:'line meta'},h('span',{class:'pill st-'+p.status},p.solvedAt?'Solved '+dateText(p.solvedAt):Lib.STATUSES[p.status]),p.savedAt?h('span',{class:'when'},'Saved '+dateText(p.savedAt)):null,revisitTag(p))),
  h('div',{class:'actions'},
   p.marked?iconBtn('pencil','Edit saved problem',()=>editor(p.key)):iconBtn('bookmark','Save to library',()=>edit('save',[p.key,{name:p.name,rating:p.rating,tags:p.tags,collectionId:'upsolve'}],'Saved to library')),
   iconBtn('open','Open on Codeforces',()=>chrome.tabs.create({url:p.url})),
   iconBtn('x','Remove from queue',()=>edit('unqueue',[p.key],'Removed from queue'),'quiet-danger'))))
  :[h('li',{class:'plain'},empty('inbox','Nothing to upsolve','Unsolved problems from your recent rounds land here after a refresh.'))]));
}

function suggestions(){
 const list=data.study?.suggest||[];
 document.querySelector('#weak').replaceChildren(...(list.length?list.map(s=>{
  const p=Lib.view(s.k,{name:s.name,rating:s.rating},data.cols,meta),isSaved=!!data.saved[s.k]?.marked;
  return h('li',{class:'problem'},h('div',{class:'main'},h('div',{class:'line'},h('span',{class:'pid'},p.id),title(p),ratingTag(p.rating)),h('div',{class:'line meta'},h('span',{class:'tag'},s.tag))),
   h('div',{class:'actions'},h('button',{type:'button',class:'icon-btn'+(isSaved?' on':''),disabled:isSaved,title:isSaved?'Saved':'Bookmark','aria-label':isSaved?'Saved':'Bookmark '+p.name,
     onclick:()=>edit('save',[s.k,{name:s.name,rating:s.rating,tags:meta.get(s.k)?.tags}],'Saved to library')},upIcon('bookmark',{fill:isSaved})),
    iconBtn('open','Open on Codeforces',()=>chrome.tabs.create({url:p.url}))))})
  :[h('li',{class:'plain'},empty('target','No suggestions yet','Refresh with your handle on the Overview to find weak topics.'))]));
}

/* ---------- solve history: every recorded solve, bookmarked or not ---------- */
function solved(){
 const fill=(id,list,value)=>{const n=document.querySelector(id);if(document.activeElement!==n)n.replaceChildren(...options(list,value))};
 fill('#sRange',RANGES,state.solvedDays);
 fill('#sShow',[['','Completed'],['opened','Editorial opened'],['none','No editorial detected'],['unsolved','Unsolved']],state.solvedShow);
 fill('#sSort',[['solved','Recently solved'],['fastest','Fastest solved'],['slowest','Slowest solved'],['high','Highest rated'],['low','Lowest rated'],['saved','Recently saved']],state.solvedSort);
 const since=state.solvedDays?Lib.inDays(1-state.solvedDays):0;
 const all=Object.entries(data.solves).map(([key,r])=>({key,...r,savedAt:data.saved[key]?.savedAt,saved:!!data.saved[key]?.marked}));
 const done=all.filter(r=>r.acceptedAt>=since&&r.acceptedAt);
 const t=Act.stats(done),tile=(label,text,hint)=>h('div',{class:'tile',title:hint||null},h('b',{},text),h('span',{},label));
 const time=r=>r?Act.span(r.durationMs):'—';
 document.querySelector('#sTiles').replaceChildren(tile('Solved',String(t.solved)),tile('Average time',t.timed?Act.span(t.averageMs):'—',`From ${t.timed} timed solves`),tile('Total time',t.timed?Act.span(t.totalMs):'—'),
  tile('Fastest',time(t.fastest),t.fastest?.name),tile('Slowest',time(t.slowest),t.slowest?.name),tile('With editorial',String(t.editorial),'Editorial opened before solving'),tile('No editorial detected',String(t.clean),'Detection covers Codeforces pages in this browser only'));
 const unsolved=state.solvedShow==='unsolved';
 let list=unsolved?all.filter(r=>!r.acceptedAt&&!data.saved[r.key]?.solvedAt):done;
 if(state.solvedShow==='opened')list=list.filter(r=>r.editorialAt);
 if(state.solvedShow==='none')list=list.filter(r=>Act.classify(r)==='clean');
 const by=(k,dir)=>(a,b)=>a[k]==null?b[k]==null?0:1:b[k]==null?-1:(a[k]-b[k])*dir;
 list.sort({solved:by(unsolved?'lastActiveAt':'acceptedAt',-1),fastest:by('durationMs',1),slowest:by('durationMs',-1),high:by('rating',-1),low:by('rating',1),saved:by('savedAt',-1)}[state.solvedSort]);
 const ul=document.querySelector('#sList');
 ul.replaceChildren(...list.slice(0,state.solvedLimit).map(r=>{
  const p=Lib.view(r.key,{name:r.name,rating:r.rating,tags:r.tags},data.cols,meta),v=data.saved[r.key],status=r.acceptedAt?'completed':v?Lib.status(v):'todo';
  return h('li',{class:'problem'},h('div',{class:'main'},h('div',{class:'line'},h('span',{class:'pid'},p.id),title(p),ratingTag(p.rating)),
   h('div',{class:'line meta'},h('span',{class:'pill st-'+status},Lib.STATUSES[status]),v?.marked&&v.collectionId?colTag(Lib.collectionOf(v,data.cols)):null),
   solveLine(r.key),r.acceptedAt&&r.editorialAt?h('div',{class:'line solve'},h('span',{},editorialText(r,r.acceptedAt))):null),
   h('div',{class:'actions'},r.saved?iconBtn('pencil','Edit notes and details',()=>editor(r.key)):iconBtn('bookmark','Save to library',()=>edit('save',[r.key,{name:p.name,rating:p.rating,tags:p.tags}],'Saved to library')),iconBtn('open','Open on Codeforces',()=>chrome.tabs.create({url:p.url}))));
 }));
 if(!list.length)ul.append(h('li',{class:'plain'},empty('timer','Nothing here yet','Solve a problem with Upsolve running and it is recorded automatically.')));
 if(list.length>state.solvedLimit)ul.append(h('li',{class:'plain'},h('button',{type:'button',class:'wide',onclick:()=>{state.solvedLimit+=60;draw()}},`Show more (${list.length-state.solvedLimit})`)));
}

const renderers={overview,library,solved,revisit,queue,suggest:suggestions};
function draw(){
 const c=Lib.counts(data.items);
 document.querySelectorAll('#subnav button').forEach(b=>{b.setAttribute('aria-selected',b.dataset.panel===state.panel);if(b.dataset.panel==='revisit')b.dataset.badge=c.due||''});
 document.querySelectorAll('.panel').forEach(p=>p.hidden=p.id!=='panel-'+state.panel);
 renderers[state.panel]();
}
const go=panel=>{state.panel=panel;document.body.scrollTop=0;draw()};

/* ---------- sync with Codeforces (same algorithm as before) ---------- */
let busy=false;
async function refresh(){
 const $h=document.querySelector('#handle'),msg=document.querySelector('#msg'),btn=document.querySelector('#sync'),name=$h.value.trim();
 if(!name)return U.tell(msg,'Enter your handle','error');
 if(busy)return;busy=true;btn.disabled=true;btn.classList.add('spin');U.tell(msg,'Refreshing…','loading');
 document.querySelector('#panel-overview').classList.add('loading');
 try{
  await U.set('handle',name);
  const q=encodeURIComponent(name),[user]=await U.api('user.info?handles='+q),subs=await U.api('user.status?handle='+q),probs=await U.problems();
  const saved=await U.get('saved',{}),r=study(subs,probs,user.rating,saved),stats=r.stats,patches={};
  for(const [k,v] of Object.entries(r.saved))for(const [f,x] of Object.entries(v||{}))if(JSON.stringify(x)!==JSON.stringify(saved[k]?.[f]))(patches[k]??={})[f]=x;
  await store.edit('merge',patches);
  await U.set('study',stats);U.tell(msg,'Updated','ok',3000);
 }catch(e){U.tell(msg,e.message,'error')}
 busy=false;btn.disabled=false;btn.classList.remove('spin');document.querySelector('#panel-overview').classList.remove('loading');
}

/* ---------- wiring ---------- */
const $=s=>document.querySelector(s);
$('#subnav').replaceChildren(...Object.entries(panels).map(([id,label])=>h('button',{type:'button',role:'tab','data-panel':id,onclick:()=>go(id)},label)));
$('#search').oninput=e=>{state.q=e.target.value;state.limit=60;library()};
$('#filterBtn').onclick=()=>{state.filtersOpen=!state.filtersOpen;library()};
for(const [id,k] of [['#fCollection','collection'],['#fStatus','status'],['#fTag','tag'],['#fRevisit','revisit'],['#fEditorial','editorial'],['#fDays','days'],['#fMin','min'],['#fMax','max']])
 $(id).oninput=e=>{state[k]=e.target.value;state.limit=60;library()};
for(const [id,k] of [['#sRange','solvedDays'],['#sShow','solvedShow'],['#sSort','solvedSort']])$(id).onchange=e=>{state[k]=e.target.value;state.solvedLimit=60;solved()};
$('#fReset').onclick=()=>showLibrary({});
$('#sort').onchange=e=>{state.sort=e.target.value;U.set('libSort',state.sort);library()};
for(const [id,v] of [['#viewList','list'],['#viewGrid','grid']])$(id).onclick=()=>{state.view=v;U.set('libView',v);library()};
$('#selectBtn').onclick=()=>{state.selecting=!state.selecting;picked.clear();library()};
$('#manageBtn').onclick=manageCollections;
$('#sync').onclick=refresh;
$('#handle').onkeydown=e=>{if(e.key==='Enter')refresh()};
$('#goal').onchange=async e=>{await U.set('goal',Math.max(1,+e.target.value||10));load()};

const KEEP=/^(saved|solves|visits|editorials|screen|me|collections|libView|libSort|goal|handle|settings|theme|times|muted|per|timer|p:.+)$/;
$('#export').onclick=async()=>{const d=Object.fromEntries(Object.entries(await chrome.storage.local.get(null)).filter(([k])=>KEEP.test(k)));
 h('a',{href:URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'})),download:'upsolve-backup.json'}).click();toast('Backup exported')};
// a file picker can close the popup, so restoring happens in a tab
$('#import').onclick=()=>location.hash==='#restore'?$('#file').click():chrome.tabs.create({url:'popup.html#restore'});
$('#file').onchange=async e=>{
 try{const d=JSON.parse(await e.target.files[0].text()),ok=Object.fromEntries(Object.entries(d).filter(([k])=>KEEP.test(k)));
  if(!Object.keys(ok).length)throw 0;await chrome.storage.local.set(ok);location.hash='';location.reload()}
 catch{toast('That file is not an Upsolve backup',{tone:'error'})}
 e.target.value=''};

chrome.storage.onChanged.addListener(c=>{if(c.saved||c.study||c.collections||c.settings||c.goal||c.ps||c.solves)load()});
(async()=>{
 state.view=await U.get('libView','list');state.sort=await U.get('libSort','recent');$('#sort').value=state.sort;
 const name=await U.get('handle','');$('#handle').value=name;await load();
 U.send({type:'sync'}).catch(()=>{});
 // the full refresh downloads every submission, so it runs at most every six hours
 if(name){const s=await U.get('study');if(!s||Date.now()-s.at>216e5)refresh()}
 if(location.hash==='#restore')setTimeout(()=>tab('s'),100);
})();
})();

// Problem Library data layer. Pure functions over `saved` (keyed "contestId/index") and `collections`.
// Records are never rewritten just to be read: missing fields are derived here.
// Mutators return the SAME object when nothing changes, so callers can skip the storage write.
const Lib=(()=>{
const DAY=864e5;
const DEFAULTS=[
 {id:'tosolve',name:'To Solve',color:'blue',icon:'target'},
 {id:'practicing',name:'Practicing',color:'amber',icon:'zap'},
 {id:'upsolve',name:'Upsolve',color:'violet',icon:'layers'},
 {id:'important',name:'Important',color:'rose',icon:'star'},
 {id:'completed',name:'Completed',color:'green',icon:'check'}];
const COLORS=['blue','violet','rose','amber','green','teal','slate'];
const ICON_CHOICES=['folder','target','zap','layers','star','check','code','book','trophy','flame'];
const STATUSES={todo:'To solve',practicing:'Practicing',completed:'Completed'};
const SOLVE_TYPES={solo:'Solved independently',hints:'Solved with hints',editorial:'Solved after editorial'};
// status and these three collections follow each other; Upsolve, Important and custom ones stay put
const FLOW={todo:'tosolve',practicing:'practicing',completed:'completed'};
// the FLOW collections only repeat the status, so pickers offer the others; '' means none
const inFlow=id=>Object.values(FLOW).includes(id);
const lists=cols=>cols.filter(c=>!inFlow(c.id));
const listOf=id=>inFlow(id)?'':id;
const idFor=(list,s)=>list||FLOW[s];
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const num=v=>{const n=typeof v==='string'&&v.trim()?Number(v):v;return Number.isFinite(n)&&n>0?n:null};
const str=v=>typeof v==='string'?v:'';

function collections(cfg){
 const look=obj(cfg?.look)?cfg.look:{},custom=Array.isArray(cfg?.custom)?cfg.custom:[],seen=new Set(DEFAULTS.map(c=>c.id));
 const tidy=c=>({...c,color:COLORS.includes(c.color)?c.color:'slate',icon:ICON_CHOICES.includes(c.icon)?c.icon:'folder'});
 return [...DEFAULTS.map(c=>tidy({...c,color:look[c.id]?.color||c.color,icon:look[c.id]?.icon||c.icon,builtin:true})),
  ...custom.filter(c=>obj(c)&&str(c.id)&&str(c.name).trim()&&!seen.has(c.id)&&seen.add(c.id)).map(c=>tidy({id:c.id,name:c.name,color:c.color,icon:c.icon,builtin:false}))];
}
function status(v){
 const chosen=STATUSES[v.status]?v.status:null;
 // an Accepted verdict that arrived after the user last picked a status wins
 if(num(v.solvedAt)&&(!chosen||v.solvedAt>(num(v.statusAt)||0)))return 'completed';
 return chosen||'todo';
}
function collectionOf(v,cols){
 const s=status(v);
 let id=cols.some(c=>c.id===v.collectionId)?v.collectionId:null;
 if(!id)return s==='completed'?'completed':v.queued?'upsolve':FLOW[s];
 if(Object.values(FLOW).includes(id)&&num(v.solvedAt)&&v.solvedAt>(num(v.statusAt)||0))return 'completed';
 return id;
}
const startOfDay=t=>new Date(t).setHours(0,0,0,0);
function inDays(n,now=Date.now()){const d=new Date(startOfDay(now));d.setDate(d.getDate()+n);return d.getTime()}
function fromDateInput(s){const t=/^\d{4}-\d\d-\d\d$/.test(s)?new Date(s+'T00:00').getTime():NaN;return Number.isFinite(t)?t:null}
function revisitState(due,now=Date.now()){
 if(!num(due))return 'none';
 const a=startOfDay(due),b=startOfDay(now);return a<b?'overdue':a===b?'today':'upcoming';
}
const url=k=>{const [c,i]=k.split('/');return c>=100000?`https://codeforces.com/gym/${c}/problem/${i}`:`https://codeforces.com/contest/${c}/problem/${i}`};
// `ps` is the cached problemset: [contestId,index,name,rating,tags]
const metaMap=ps=>new Map((ps?.list||[]).map(p=>[p[0]+'/'+p[1],{name:p[2],rating:p[3],tags:p[4]}]));

function view(key,v,cols,meta,now=Date.now()){
 const m=meta?.get(key),tags=Array.isArray(v.tags)&&v.tags.length?v.tags:Array.isArray(m?.tags)?m.tags:[];
 return {key,id:key.replace('/',''),url:url(key),name:str(v.name)||m?.name||'Untitled problem',rating:num(v.rating)||num(m?.rating),
  tags:tags.filter(t=>typeof t==='string'),collection:collectionOf(v,cols),status:status(v),savedAt:num(v.savedAt),solvedAt:num(v.solvedAt),
  due:num(v.due),revisit:revisitState(v.due,now),note:str(v.note),mistake:str(v.mistake),nextAction:str(v.nextAction),
  hasNote:!!(str(v.note)+str(v.mistake)+str(v.nextAction)).trim(),queued:!!v.queued,marked:!!v.marked,solveType:SOLVE_TYPES[v.solveType]?v.solveType:'',
  history:Array.isArray(v.revisitHistory)?v.revisitHistory.filter(obj):[]};
}
const records=saved=>obj(saved)?Object.entries(saved).filter(([k,v])=>/^\d+\/\w+$/.test(k)&&obj(v)):[];
function all(saved,cfg,meta,now){const cols=collections(cfg);return records(saved).map(([k,v])=>view(k,v,cols,meta,now))}

function filter(items,f={},cols=collections()){
 const q=str(f.q).trim().toLowerCase(),name=id=>cols.find(c=>c.id===id)?.name||'';
 const out=items.filter(p=>
  (!q||[p.id,p.key,p.name,name(p.collection),...p.tags].some(x=>x.toLowerCase().includes(q)))&&
  (!f.collection||p.collection===f.collection)&&
  (!f.status||p.status===f.status)&&
  (!f.tag||p.tags.includes(f.tag))&&
  (!num(f.min)||p.rating>=+f.min)&&
  (!num(f.max)||(p.rating&&p.rating<=+f.max))&&
  (!f.revisit||(f.revisit==='due'?['today','overdue'].includes(p.revisit):p.revisit===f.revisit)));
 // unknown dates and ratings always go last, whichever way the list is ordered
 const by=(k,dir)=>(a,b)=>a[k]==null?b[k]==null?0:1:b[k]==null?-1:(a[k]-b[k])*dir;
 const sorts={recent:by('savedAt',-1),oldest:by('savedAt',1),ratingUp:by('rating',1),ratingDown:by('rating',-1),title:(a,b)=>a.name.localeCompare(b.name)};
 return out.sort(sorts[f.sort]||sorts.recent);
}
function counts(items){
 const c={total:0,todo:0,practicing:0,completed:0,due:0,by:{}};
 for(const p of items){
  if(p.due&&(p.revisit==='today'||p.revisit==='overdue'))c.due++;
  if(!p.marked)continue;
  c.total++;c[p.status]++;c.by[p.collection]=(c.by[p.collection]||0)+1;
 }
 return c;
}

// apply a patch to one record; a null or undefined value deletes the field
function update(saved,key,patch,now=Date.now()){
 const old=obj(saved?.[key])?saved[key]:{},next={...old};let changed=false;
 for(const [k,v] of Object.entries(patch)){
  if(v==null){if(k in next){delete next[k];changed=true}}
  else if(JSON.stringify(next[k])!==JSON.stringify(v)){next[k]=v;changed=true}
 }
 if(!changed)return saved;
 next.updatedAt=now;return {...saved,[key]:next};
}
const each=(saved,keys,f)=>keys.reduce((s,k)=>obj(s?.[k])?f(s,k):s,saved);
// bookmark a problem (or edit an existing bookmark); the key makes duplicates impossible
function save(saved,key,info={},now=Date.now()){
 const old=obj(saved?.[key])?saved[key]:{},{collectionId,status:wanted,...rest}=info;
 const patch={marked:true};
 for(const [k,v] of Object.entries(rest))if(v!=null&&v!=='')patch[k]=v;
 if(!old.marked&&!old.savedAt)patch.savedAt=now;
 let next=update(saved,key,patch,now);
 if(wanted&&STATUSES[wanted]&&wanted!==status(next[key]))next=setStatus(next,[key],wanted,now);
 if(collectionId)next=move(next,[key],collectionId,now);
 return next;
}
// moving to To Solve / Practicing / Completed also sets the matching status
function move(saved,keys,id,now=Date.now()){
 const s=Object.keys(FLOW).find(x=>FLOW[x]===id),cols=[...DEFAULTS,{id}];
 return each(saved,keys,(all,k)=>{
  const v=all[k],patch={};
  if(v.collectionId!==id&&!(v.collectionId==null&&collectionOf(v,cols)===id))patch.collectionId=id;
  if(s&&status(v)!==s){patch.status=s;patch.statusAt=now;patch.collectionId=id}
  return update(all,k,patch,now);
 });
}
function setStatus(saved,keys,s,now=Date.now()){
 if(!STATUSES[s])return saved;
 return each(saved,keys,(all,k)=>{
  const v=all[k];if(status(v)===s)return all;
  const patch={status:s,statusAt:now};
  if(v.collectionId&&Object.values(FLOW).includes(v.collectionId))patch.collectionId=FLOW[s];
  return update(all,k,patch,now);
 });
}
// un-bookmarking keeps notes, queue and revisit data, so saving again restores them
const remove=(saved,keys,now)=>each(saved,keys,(s,k)=>s[k].marked?update(s,k,{marked:false},now):s);
const restore=(saved,keys,now)=>each(saved,keys,(s,k)=>update(s,k,{marked:true},now));
const schedule=(saved,key,due,now)=>update(saved,key,{due:num(due)},now);
function revisited(saved,key,{result,next}={},now=Date.now()){
 if(!obj(saved?.[key]))return saved;
 const entry={at:now,...(SOLVE_TYPES[result]?{result}:{})};
 return update(saved,key,{due:num(next),revisitHistory:[...(saved[key].revisitHistory||[]),entry].slice(-50),...(SOLVE_TYPES[result]?{solveType:result}:{})},now);
}
// `unqueued` stops the next sync from putting a removed problem back in the queue
const unqueue=(saved,key,now)=>obj(saved?.[key])?update(saved,key,{queued:false,unqueued:true,...(saved[key].marked?{}:{due:null})},now):saved;

const plain=cfg=>({custom:Array.isArray(cfg?.custom)?cfg.custom:[],look:obj(cfg?.look)?cfg.look:{}});
function checkName(cfg,name,except){
 const n=str(name).trim().replace(/\s+/g,' ');
 if(!n)throw Error('Enter a collection name.');
 if(n.length>40)throw Error('Use 40 characters or fewer.');
 if(collections(cfg).some(c=>c.id!==except&&c.name.toLowerCase()===n.toLowerCase()))throw Error('A collection with that name already exists.');
 return n;
}
function addCollection(cfg,{name,color,icon},id='c'+Date.now().toString(36)){
 const c=plain(cfg);return {...c,custom:[...c.custom,{id,name:checkName(cfg,name),color:color||'slate',icon:icon||'folder'}]};
}
function editCollection(cfg,id,{name,color,icon}){
 const c=plain(cfg),look={...(color?{color}:{}),...(icon?{icon}:{})};
 if(DEFAULTS.some(d=>d.id===id))return {...c,look:{...c.look,[id]:{...c.look[id],...look}}};
 const renamed=name===undefined?{}:{name:checkName(cfg,name,id)};
 return {...c,custom:c.custom.map(x=>x.id===id?{...x,...renamed,...look}:x)};
}
// deleting a collection moves its problems elsewhere; it never deletes them
function deleteCollection(cfg,saved,id,to='tosolve',now=Date.now()){
 if(DEFAULTS.some(d=>d.id===id))throw Error('Default collections cannot be deleted.');
 const c=plain(cfg),next={...c,custom:c.custom.filter(x=>x.id!==id)};
 const target=to!==id&&collections(next).some(x=>x.id===to)?to:'tosolve';
 // only the collection changes: deleting one must not alter any solving status
 const keys=records(saved).filter(([,v])=>v.collectionId===id).map(([k])=>k);
 return {cfg:next,saved:each(saved,keys,(all,k)=>update(all,k,{collectionId:target},now))};
}
// debounced writer for note fields: one write after typing pauses, and on flush()
function autosaver(write,onState=()=>{},ms=600){
 let patch=null,timer,chain=Promise.resolve();
 const flush=()=>{
  clearTimeout(timer);if(!patch)return chain;
  const p=patch;patch=null;
  return chain=chain.then(()=>write(p)).then(()=>{if(!patch)onState('saved')},()=>{patch={...p,...patch};onState('error')});
 };
 return {push(p){patch={...patch,...p};onState('saving');clearTimeout(timer);timer=setTimeout(flush,ms)},flush};
}
return {DAY,DEFAULTS,COLORS,ICON_CHOICES,STATUSES,SOLVE_TYPES,collections,lists,listOf,idFor,status,collectionOf,inDays,fromDateInput,revisitState,url,metaMap,view,all,filter,counts,
 update,save,move,setStatus,remove,restore,schedule,revisited,unqueue,addCollection,editCollection,deleteCollection,autosaver};
})();
if(typeof module!=='undefined')module.exports=Lib;

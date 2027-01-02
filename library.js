// Problem Library data layer. Pure functions over `saved` (keyed "contestId/index") and `collections`.
// Records are never rewritten just to be read: missing fields are derived here.
// Mutators return the SAME object when nothing changes, so callers can skip the storage write.
const Lib=(()=>{
const DAY=864e5;
const DEFAULTS=[
 {id:'upsolve',name:'Upsolve',color:'violet',icon:'layers'},
 {id:'important',name:'Important',color:'rose',icon:'star'}];
const COLORS=['blue','violet','rose','amber','green','teal','slate'];
const ICON_CHOICES=['folder','target','zap','layers','star','check','code','book','trophy','flame'];
// Status is set by what the user does (see activity.js), never picked by hand, and is independent of collections.
const STATUSES={todo:'To solve',practicing:'Practicing',completed:'Completed'};
const SOLVE_TYPES={solo:'Solved independently',hints:'Solved with hints',editorial:'Solved after editorial'};
// names the older status collections used, still reserved so a custom collection cannot shadow a status
const RESERVED=['to solve','practicing','completed'];
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const num=v=>{const n=typeof v==='string'&&v.trim()?Number(v):v;return Number.isFinite(n)&&n>0?n:null};
const str=v=>typeof v==='string'?v:'';

function collections(cfg){
 const look=obj(cfg?.look)?cfg.look:{},custom=Array.isArray(cfg?.custom)?cfg.custom:[],seen=new Set(DEFAULTS.map(c=>c.id));
 const tidy=c=>({...c,color:COLORS.includes(c.color)?c.color:'slate',icon:ICON_CHOICES.includes(c.icon)?c.icon:'folder'});
 return [...DEFAULTS.map(c=>tidy({...c,color:look[c.id]?.color||c.color,icon:look[c.id]?.icon||c.icon,builtin:true})),
  ...custom.filter(c=>obj(c)&&str(c.id)&&str(c.name).trim()&&!seen.has(c.id)&&seen.add(c.id)).map(c=>tidy({id:c.id,name:c.name,color:c.color,icon:c.icon,builtin:false}))];
}
// `status: 'completed' | 'practicing'` can only come from records saved by older versions; it is still honoured
function status(v){
 if(num(v.solvedAt)||v.status==='completed')return 'completed';
 return num(v.startedAt)||v.status==='practicing'?'practicing':'todo';
}
// '' means no collection
function collectionOf(v,cols){
 if(cols.some(c=>c.id===v.collectionId))return v.collectionId;
 return v.queued&&v.collectionId!==''?'upsolve':'';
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

// `solve` is this problem's entry in the solve log, if there is one
function view(key,v,cols,meta,now=Date.now(),solve){
 const m=meta?.get(key),tags=Array.isArray(v.tags)&&v.tags.length?v.tags:Array.isArray(m?.tags)?m.tags:[];
 return {key,id:key.replace('/',''),url:url(key),name:str(v.name)||m?.name||'Untitled problem',rating:num(v.rating)||num(m?.rating),
  tags:tags.filter(t=>typeof t==='string'),collection:collectionOf(v,cols),status:status(v),savedAt:num(v.savedAt),solvedAt:num(v.solvedAt),
  due:num(v.due),revisit:revisitState(v.due,now),note:str(v.note),mistake:str(v.mistake),nextAction:str(v.nextAction),
  hasNote:!!(str(v.note)+str(v.mistake)+str(v.nextAction)).trim(),queued:!!v.queued,marked:!!v.marked,solveType:SOLVE_TYPES[v.solveType]?v.solveType:'',
  history:Array.isArray(v.revisitHistory)?v.revisitHistory.filter(obj):[],
  durationMs:num(solve?.durationMs),acceptedAt:num(solve?.acceptedAt)||num(v.solvedAt),
  editorialAt:num(solve?.editorialAt),method:typeof Act!=='undefined'?Act.classify(solve||{acceptedAt:num(v.solvedAt)}):''};
}
const records=saved=>obj(saved)?Object.entries(saved).filter(([k,v])=>/^\d+\/\w+$/.test(k)&&obj(v)):[];
function all(saved,cfg,meta,now,solves){const cols=collections(cfg);return records(saved).map(([k,v])=>view(k,v,cols,meta,now,solves?.[k]))}

function filter(items,f={},cols=collections()){
 const q=str(f.q).trim().toLowerCase(),name=id=>cols.find(c=>c.id===id)?.name||'';
 const out=items.filter(p=>
  (!q||[p.id,p.key,p.name,name(p.collection),STATUSES[p.status]||'',...p.tags].some(x=>x.toLowerCase().includes(q)))&&
  (!f.collection||p.collection===f.collection)&&
  (!f.status||(f.status==='unsolved'?p.status!=='completed':p.status===f.status))&&
  (!f.editorial||(f.editorial==='opened'?!!p.editorialAt:p.method==='clean'))&&
  (!num(f.days)||(p.acceptedAt&&p.acceptedAt>=inDays(1-f.days)))&&
  (!f.tag||p.tags.includes(f.tag))&&
  (!num(f.min)||p.rating>=+f.min)&&
  (!num(f.max)||(p.rating&&p.rating<=+f.max))&&
  (!f.revisit||(f.revisit==='due'?['today','overdue'].includes(p.revisit):p.revisit===f.revisit)));
 // unknown dates and ratings always go last, whichever way the list is ordered
 const by=(k,dir)=>(a,b)=>a[k]==null?b[k]==null?0:1:b[k]==null?-1:(a[k]-b[k])*dir;
 const sorts={recent:by('savedAt',-1),oldest:by('savedAt',1),ratingUp:by('rating',1),ratingDown:by('rating',-1),title:(a,b)=>a.name.localeCompare(b.name),
  solved:by('acceptedAt',-1),fastest:by('durationMs',1),slowest:by('durationMs',-1)};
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
 const old=obj(saved?.[key])?saved[key]:{},{collectionId,...rest}=info;
 delete rest.status;
 const patch={marked:true};
 for(const [k,v] of Object.entries(rest))if(v!=null&&v!=='')patch[k]=v;
 if(typeof collectionId==='string')patch.collectionId=collectionId;
 if(!old.marked&&!old.savedAt)patch.savedAt=now;
 return update(saved,key,patch,now);
}
// changes membership only: solving status is never affected
const move=(saved,keys,id,now=Date.now())=>each(saved,keys,(all,k)=>update(all,k,{collectionId:id},now));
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
 if(RESERVED.includes(n.toLowerCase())||collections(cfg).some(c=>c.id!==except&&c.name.toLowerCase()===n.toLowerCase()))throw Error('A collection with that name already exists.');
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
function dropCollection(saved,id,to='',now=Date.now()){
 const keys=records(saved).filter(([,v])=>v.collectionId===id).map(([k])=>k);
 return each(saved,keys,(all,k)=>update(all,k,{collectionId:to},now));
}
function deleteCollection(cfg,saved,id,to='',now=Date.now()){
 if(DEFAULTS.some(d=>d.id===id))throw Error('Default collections cannot be deleted.');
 const c=plain(cfg),next={...c,custom:c.custom.filter(x=>x.id!==id)};
 const target=to!==id&&collections(next).some(x=>x.id===to)?to:'';
 return {cfg:next,saved:dropCollection(saved,id,target,now)};
}
// patches from a Codeforces refresh: {key: {field: value}}
const merge=(saved,patches,now)=>Object.entries(patches||{}).reduce((s,[k,p])=>update(s,k,p,now),saved);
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
return {DAY,DEFAULTS,COLORS,ICON_CHOICES,STATUSES,SOLVE_TYPES,collections,status,collectionOf,inDays,fromDateInput,revisitState,url,metaMap,view,all,filter,counts,
 update,save,move,remove,restore,schedule,revisited,unqueue,merge,dropCollection,addCollection,editCollection,deleteCollection,autosaver};
})();
if(typeof module!=='undefined')module.exports=Lib;

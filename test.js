const a=require('assert'),U=require('./shared.js');
let t={acc:0,running:false,start:0};
t=U.start(t,1000);a.equal(U.elapsed(t,6000),5000);
t=U.pause(t,6000);a.equal(U.elapsed(t,99000),5000);
a.equal(U.fmt(90061000),'1d 01:01:01');
const s=[{verdict:'OK',creationTimeSeconds:10,problem:{contestId:1,index:'A'}}];
a.equal(U.accepted(s,1,'A',9000),true);a.equal(U.accepted(s,1,'A',11000),false);
console.log('tests passed');
const p={contestId:1,index:'A',name:'x',rating:800,tags:['dp']};
const d=U.stats([{verdict:'OK',problem:p},{verdict:'OK',problem:p},{verdict:'WRONG_ANSWER',problem:{...p,index:'B'}}]);
a.deepEqual([d.solved,d.ac,d.unsolved,d.avg,d.tags.dp],[1,2,1,800,1]);console.log('stats passed');
const h='<div id="contest-table-upcoming"><tbody><tr><td><time class="x">2027-01-02 21:00:00+0900</time></td><td><a href="/contests/abc1">ABC 1</a></td><td class="text-center">01:40</td></tr></tbody></div>';
const [c]=U.atcoder(h);a.equal(c.start,Date.parse('2027-01-02T12:00:00Z'));a.equal(c.dur,6000000);console.log('atcoder passed');
const q=U.predict([{rank:1,rating:1500},{rank:2,rating:1500},{rank:3,rating:1500}]);a.ok(q[0]>0&&q[2]<0&&q[0]>q[1]);
const big=Array.from({length:30000},(_,i)=>({rank:i+1,rating:800+(i*7919)%2600}));console.time('predict30k');U.predict(big);console.timeEnd('predict30k');
a.equal(typeof q.perf,"function");a.ok(q.perf(0)>q.perf(1)&&q.perf(1)>q.perf(2));console.time('perf30k');U.predict(big);console.timeEnd('perf30k');
a.equal(U.elapsed({acc:0,running:true,start:5000},1000),0);console.log('delay passed');
const pl=U.plan([{id:'a',start:7200000},{id:'b',start:7200000}],[60],['b'],{a:[30,180]},0);
a.deepEqual(pl,[{name:'r|a|30',when:5400000}]);a.deepEqual(U.milestones('10, 5,x,5'),[10,5]);console.log('reminders passed');
a.equal(U.division('Codeforces Round 5 (Div. 2)'),'Div 2');a.equal(U.division('Round (Div. 1 + Div. 2)'),'Div 1 + 2');console.log('division passed');
const study=require('./study.js'),now=Date.now(),sub=(i,v,ago)=>({verdict:v,creationTimeSeconds:(now-ago)/1000,author:{participantType:'CONTESTANT'},problem:{contestId:5,index:i,tags:['dp']}});
const probs=[[5,'A','a',800,['dp']],[5,'B','b',900,['dp']]];
const r1=study([sub('A','OK',864e5)],probs,0,{},now);a.ok(r1.saved['5/B'].queued&&!r1.saved['5/A']);a.equal(r1.stats.streak,1);
const r2=study([sub('A','OK',864e5),sub('B','OK',36e5)],probs,0,r1.saved,now);a.ok(r2.saved['5/B'].due>now);console.log('practice passed');

// ---- Problem Library ----
{
const Lib=require('./library.js');
const T=new Date(2027,0,1,13).getTime();
const legacy={'4/A':{name:'Watermelon',rating:800,marked:true,note:'even > 2'},'5/B':{name:'Old queued',queued:true},'6/C':{name:'Done',marked:true,queued:true,solvedAt:T-Lib.DAY*8,due:T-Lib.DAY},'bad':null,'7/A':'junk'};
const snapshot=JSON.stringify(legacy);
let items=Lib.all(legacy,{},new Map(),T);
a.deepEqual(items.map(p=>[p.key,p.collection,p.status]),[['4/A','','todo'],['5/B','upsolve','todo'],['6/C','upsolve','completed']]);
a.equal(items[0].note,'even > 2');a.equal(items[0].savedAt,null);a.equal(items[2].revisit,'overdue');a.equal(JSON.stringify(legacy),snapshot);
a.deepEqual(Lib.all(null,null),[]);a.deepEqual(Lib.all({'1/A':{marked:true,rating:'x',tags:'dp',due:'soon',revisitHistory:5,collectionId:'gone'}},{custom:'no'})[0].tags,[]);
// save, save again, remove, restore
let s=Lib.save(legacy,'8/A',{name:'New',rating:1200},T);a.equal(s['8/A'].savedAt,T);
a.equal(Lib.save(s,'8/A',{name:'New',rating:1200},T+5),s);a.equal(Object.keys(s).filter(k=>k==='8/A').length,1);
s=Lib.remove(s,['4/A'],T);a.equal(s['4/A'].marked,false);a.equal(s['4/A'].note,'even > 2');a.equal(Lib.restore(s,['4/A'],T)['4/A'].marked,true);
a.equal(Lib.update(s,'8/A',{name:'New'}),s);
// collections
let cfg=Lib.addCollection({},{name:'  Graph   Theory ',color:'teal'},'g');a.equal(cfg.custom[0].name,'Graph Theory');
a.throws(()=>Lib.addCollection(cfg,{name:'graph theory'}));a.throws(()=>Lib.addCollection(cfg,{name:' '}));a.throws(()=>Lib.addCollection(cfg,{name:'To Solve'}));
cfg=Lib.editCollection(cfg,'g',{name:'Graphs',icon:'code'});a.equal(cfg.custom[0].name,'Graphs');
cfg=Lib.editCollection(cfg,'important',{color:'teal'});a.equal(Lib.collections(cfg).find(c=>c.id==='important').color,'teal');
// changing a collection never changes the status, and solving never changes the collection
s=Lib.move(s,['8/A','4/A'],'g',T);a.equal(s['8/A'].collectionId,'g');a.equal(Lib.status(s['8/A']),'todo');
s=Lib.update(s,'8/A',{solvedAt:T},T);a.equal(Lib.status(s['8/A']),'completed');a.equal(Lib.collectionOf(s['8/A'],Lib.collections(cfg)),'g');
const del=Lib.deleteCollection(cfg,s,'g','important',T);a.equal(del.saved['8/A'].collectionId,'important');a.equal(Lib.status(del.saved['8/A']),'completed');a.equal(del.cfg.custom.length,0);
a.throws(()=>Lib.deleteCollection(cfg,s,'upsolve'));
a.deepEqual(Lib.collections().map(c=>c.id),['upsolve','important']);
// records written by 1.5: status collections become "no collection", manual statuses are kept
const old=(v)=>Lib.view('1/A',{marked:true,...v},Lib.collections(),new Map(),T);
a.deepEqual([old({collectionId:'completed',status:'completed'}).status,old({collectionId:'completed',status:'completed'}).collection],['completed','']);
a.deepEqual([old({collectionId:'practicing',status:'practicing'}).status,old({}).status],['practicing','todo']);
a.equal(old({status:'todo',statusAt:T+2,solvedAt:T+1}).status,'completed');
a.equal(Lib.status(Lib.save({}, '1/A',{status:'completed'},T)['1/A']),'todo'); // status cannot be set by hand
// search, filter, sort
const lib=Lib.all({'1/A':{marked:true,name:'Zeta',rating:1600,tags:['dp'],savedAt:10},'2/B':{marked:true,name:'Alpha',rating:900,tags:['graphs'],savedAt:20},'3/C':{marked:true,name:'Mid'}},{},new Map(),T);
const ids=f=>Lib.filter(lib,f).map(p=>p.id).join();
a.equal(ids({}),'2B,1A,3C');a.equal(ids({sort:'oldest'}),'1A,2B,3C');a.equal(ids({sort:'ratingUp'}),'2B,1A,3C');a.equal(ids({sort:'ratingDown'}),'1A,2B,3C');a.equal(ids({sort:'title'}),'2B,3C,1A');
a.equal(ids({q:'1a'}),'1A');a.equal(ids({q:'alph'}),'2B');a.equal(ids({q:'graphs'}),'2B');a.equal(ids({q:'to solve'}),'2B,1A,3C');
a.equal(ids({min:'1000'}),'1A');a.equal(ids({max:'1000'}),'2B');a.equal(ids({tag:'dp'}),'1A');a.equal(ids({status:'completed'}),'');
// revisit
a.equal(Lib.revisitState(Lib.inDays(0,T),T),'today');a.equal(Lib.revisitState(Lib.inDays(1,T),T),'upcoming');
let rv=Lib.schedule({'1/A':{marked:true}},'1/A',Lib.inDays(3,T),T);a.equal(new Date(rv['1/A'].due).getDate(),4);
rv=Lib.revisited(rv,'1/A',{result:'hints',next:Lib.inDays(7,T)},T);a.equal(rv['1/A'].solveType,'hints');a.equal(rv['1/A'].revisitHistory.length,1);
rv=Lib.revisited(rv,'1/A',{},T);a.ok(!('due' in rv['1/A']));a.equal(Lib.fromDateInput('nope'),null);
// removing from the queue survives the next sync
const gone=Lib.unqueue(r1.saved,'5/B');a.ok(!study([sub('A','OK',864e5)],probs,0,gone,now).saved['5/B'].queued);
console.log('library passed');
}

// ---- autosave and background alarms ----
(async()=>{
 const Lib=require('./library.js');
 const writes=[],states=[],sv=Lib.autosaver(async p=>writes.push(p),x=>states.push(x),20);
 sv.push({note:'a'});sv.push({note:'ab'});sv.push({mistake:'m'});
 await new Promise(r=>setTimeout(r,60));a.deepEqual(writes,[{note:'ab',mistake:'m'}]);a.equal(states.at(-1),'saved');
 console.log('autosave passed');

 const vm=require('vm'),fs=require('fs'),sent=[],data={contests2:{list:[{id:'cf1',name:'Round 1',start:Date.now()+36e5}]},timer:{duration:6e4},settings:{notify:true,sound:false}};
 let onAlarm;const noop={addListener(){}};
 const ctx={console,Date,setTimeout,clearTimeout,fetch:async()=>{throw 0},module:undefined,importScripts(){},
  chrome:{storage:{local:{get:async q=>{if(typeof q==='string')return {[q]:data[q]};const [k,d]=Object.entries(q)[0];return d===undefined?{}:{[k]:data[k]??d}},set:async()=>{}},onChanged:noop},
   notifications:{create:(id,o)=>sent.push(o.title),onClicked:noop},alarms:{onAlarm:{addListener:f=>onAlarm=f}},runtime:{onInstalled:noop,onStartup:noop,onMessage:noop},offscreen:{}}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+"/shared.js","utf8")+fs.readFileSync(__dirname+'/bg.js','utf8').replace(/importScripts\([^)]*\);/,''),ctx);
 for(const name of ['r|cf1|60','end','warn|5'])await onAlarm({name});
 a.deepEqual(sent,['Round 1','Time’s up','Timer ending soon']);console.log('alarms passed');
})().catch(e=>{console.error(e);process.exit(1)});

// ---- solve time, editorial use, screen time ----
{
const Act=require('./activity.js'),Lib=require('./library.js'),Pset=require('./problemset.js');
const T=new Date(2027,0,2,12).getTime(),MIN=6e4;
const sub=(id,at,verdict='OK',key='1900/A')=>({id,creationTimeSeconds:at/1000,verdict,problem:{contestId:+key.split('/')[0],index:key.split('/')[1],name:'X',rating:1400,tags:['dp']}});
const timer={acc:0,running:true,start:T,since:T,limit:0,solved:false};
const opened=(meta={})=>Act.open({},{},'1900/A',meta,timer,T).valueOf();
const apply=(solves,subs,t=timer,cache={lastId:0,since:T-MIN})=>Act.applySubmissions({cache,solves,timers:{'p:1900A':t}},subs,T+99*MIN);
// normal Accepted: time is measured to the submission, not to when it was noticed
let r=apply(opened({name:'X'}),[sub(1,T+42*MIN+18000)]);
a.equal(r.solves['1900/A'].durationMs,42*MIN+18000);a.equal(r.solves['1900/A'].submissionId,1);a.equal(r.timers['p:1900A'].solved,true);a.equal(r.timers['p:1900A'].running,false);
a.equal(Act.classify(r.solves['1900/A']),'clean');
// a later Accepted changes nothing
const again=Act.applySubmissions({cache:r.cache,solves:r.solves,timers:{}},[sub(2,T+90*MIN)],T+91*MIN);a.equal(again.solves['1900/A'].acceptedAt,T+90*MIN);a.equal(again.solves['1900/A'].submissionId,2);
// page refresh keeps the first opened time
a.equal(Act.open(opened(),{},'1900/A',{},timer,T+5*MIN)['1900/A'].firstOpenedAt,T);
// paused timer: only the accumulated time counts
a.equal(Act.duration({acc:10*MIN,running:false,start:T,since:T},T+60*MIN),10*MIN);
// missing, reset-after-the-fact or expired timers give no invented duration
a.equal(Act.duration(undefined,T),null);a.equal(Act.duration({...timer,since:T+MIN},T),null);a.equal(Act.duration({...timer,limit:15*MIN},T+20*MIN),null);
r=apply({},[sub(3,T+5*MIN)],null,{lastId:0,since:T});a.equal(r.solves['1900/A'].durationMs,null);a.equal(Act.classify(r.solves['1900/A']),'unknown');
// old Accepted submissions are remembered as solved, not recorded as new solves
r=apply({},[sub(4,T-90*864e5)],null,{lastId:0,since:T});a.ok(r.cache.solved['1900/A']&&!r.solves['1900/A']);
r=apply(opened(),[sub(4,T-90*864e5)]);a.ok(!r.solves['1900/A'].acceptedAt);
// a submission still being judged is read again later
r=apply(opened(),[sub(5,T+MIN,'TESTING'),sub(6,T+2*MIN,'WRONG_ANSWER','1900/B')]);a.equal(r.cache.lastId,4);a.ok(r.cache.tried['1900/B']);
// solving keeps the collection and updates status
let saved={'1900/A':{marked:true,collectionId:'important'}};
r=apply(opened(),[sub(7,T+MIN)]);saved=Act.reconcile(saved,r.cache,r.solves);
a.equal(Lib.status(saved['1900/A']),'completed');a.equal(saved['1900/A'].collectionId,'important');a.equal(Act.reconcile(saved,r.cache,r.solves),saved);
a.equal(Lib.status(Act.reconcile({'1900/B':{marked:true}},{tried:{'1900/B':T}},{})['1900/B']),'practicing');
a.equal(Lib.status(Act.reconcile({'1900/A':{marked:true}},null,{'1900/A':{activeMs:4*MIN,lastActiveAt:T}})['1900/A']),'practicing');

// editorial: before solving, after solving, never, repeated visits
let e=Act.editorial(opened(),{},[1900],T+48*MIN);a.equal(e.solves['1900/A'].editorialAt,T+48*MIN);
const twice=Act.editorial(e.solves,e.visits,[1900],T+50*MIN);a.equal(twice.solves['1900/A'].editorialAt,T+48*MIN);a.equal(twice.visits[1900],T+48*MIN);
r=apply(e.solves,[sub(8,T+72*MIN)]);a.equal(Act.classify(r.solves['1900/A']),'editorial');a.equal(r.solves['1900/A'].editorialInSession,true);
r=apply(opened(),[sub(9,T+MIN)]);a.equal(Act.classify(Act.editorial(r.solves,{},[1900],T+2*MIN).solves['1900/A']),'after');
a.equal(Act.editorial(opened(),{},[42],T).solves['1900/A'].editorialAt,undefined);
a.equal(Act.open({},{1900:T-MIN},'1900/C',{},null,T)['1900/C'].editorialInSession,false);

// screen time: overlapping tabs counted once, midnight split, totals
let sc=Act.addTime({},0,T,T+MIN,'problem');
const dup=Act.addTime(sc.screen,sc.last,T,T+MIN,'problem');a.equal(dup.ms,0);
const over=Act.addTime(sc.screen,sc.last,T+30000,T+90000,'standings');a.equal(over.ms,30000);a.equal(Act.total(over.screen['2027-01-02']),90000);
const night=new Date(2027,0,2,23,59).getTime(),split=Act.addTime({},0,night,night+3*MIN,'editorial').screen;
a.deepEqual([split['2027-01-02'].editorial,split['2027-01-03'].editorial],[MIN,2*MIN]);
const sm=Act.summary(split,night+3*MIN);a.deepEqual([sm.today,sm.yesterday,sm.week,sm.month,sm.average,sm.longest.date],[2*MIN,MIN,3*MIN,3*MIN,1.5*MIN,'2027-01-03']);
a.equal(Act.series(split,'day',14,night+3*MIN).at(-1).ms,2*MIN);a.equal(Act.series(split,'week',8,night+3*MIN).at(-1).ms,3*MIN);a.equal(Act.series(split,'month',12,night+3*MIN).at(-1).ms,3*MIN);
a.deepEqual(['/contest/1/problem/A','/contest/1/standings','/problemset','/profile/x','/contests','/blog/entry/1'].map(p=>Act.category(p)),['problem','standings','problemset','profile','contest','other']);

// statistics use only recorded data
const st=Act.stats([{acceptedAt:T,durationMs:2*MIN,tracked:true},{acceptedAt:T,durationMs:4*MIN,tracked:true,editorialAt:T-1},{acceptedAt:T,durationMs:null},{}]);
a.deepEqual([st.solved,st.timed,st.averageMs,st.totalMs,st.editorial,st.clean],[3,2,3*MIN,6*MIN,1,1]);
const lib=Lib.filter([{acceptedAt:Date.now(),durationMs:5,status:'completed',tags:[],name:'a',key:'a',id:'a'},{acceptedAt:null,durationMs:null,status:'todo',tags:[],name:'b',key:'b',id:'b'}],{status:'unsolved'},[]);a.deepEqual(lib.map(p=>p.id),['b']);

// division filter
const list=[[10,'A','Same',800,[]],[11,'C','Same',800,[]],[11,'D','Other',900,[]]],cs={10:[1,'R (Div. 2)'],11:[2,'R (Div. 1)']};
const solved=Pset.solvedSet(list,['11/C']);a.ok(solved(list[0])&&solved(list[1])&&!solved(list[2]));
const pick=o=>Pset.pick(list,cs,{division:'Div 2',...o},solved,U.division).map(x=>x.p[1]);
a.deepEqual(pick({}),['A']);a.deepEqual(pick({hideSolved:true}),[]);a.deepEqual(pick({hideSolved:false,letters:['B']}),[]);
console.log('tracking passed');
}

// ---- service worker: single writer, sync, ticks, restart ----
(async()=>{
 const vm=require('vm'),fs=require('fs');
 const data={};let onMessage,onStartup,calls=0,fail=false,submissions=[];
 const noop={addListener(){}},clone=v=>v===undefined?v:JSON.parse(JSON.stringify(v));
 const local={get:async q=>{
   if(q===null)return clone(data);
   if(typeof q==='string')return q in data?{[q]:clone(data[q])}:{};
   if(Array.isArray(q))return Object.fromEntries(q.filter(k=>k in data).map(k=>[k,clone(data[k])]));
   return Object.fromEntries(Object.entries(q).flatMap(([k,d])=>k in data?[[k,clone(data[k])]]:d===undefined?[]:[[k,d]]))},
  set:async o=>Object.assign(data,clone(o))};
 const ctx={console,Date,setTimeout:f=>setTimeout(f,0),clearTimeout,fetch:async()=>{calls++;if(fail)throw 0;return {json:async()=>({status:'OK',result:submissions})}},module:undefined,importScripts(){},
  chrome:{storage:{local,onChanged:noop},notifications:{create(){},onClicked:noop},alarms:{onAlarm:noop,create(){},getAll:async()=>[],clear:async()=>{}},
   runtime:{id:'x',onInstalled:noop,onStartup:{addListener:f=>onStartup=f},onMessage:{addListener:f=>onMessage=f}},offscreen:{}}};
 vm.createContext(ctx);
 vm.runInContext(['shared.js','activity.js','library.js','bg.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8').replace(/importScripts\([^)]*\);/,'').replace(/if\(typeof module[^\n]*/,'')).join('\n'),ctx);
 const send=msg=>new Promise((ok,no)=>onMessage(msg,{id:'x'},r=>r.ok?ok(r.result):no(Error(r.error))));
 // concurrent writes from several tabs are all kept, and duplicates are impossible
 await Promise.all([['1/A'],['2/B'],['1/A']].map(([k])=>send({type:'lib',op:'save',args:[k,{name:k}]})));
 a.deepEqual(Object.keys(data.saved),['1/A','2/B']);
 await a.rejects(send({type:'lib',op:'constructor',args:[]}));
 // first sync sets a baseline; an API failure loses nothing
 await send({type:'sync',handle:'Me'});a.ok(data['subs:me']);
 await send({type:'open',key:'1/A',handle:'Me',meta:{name:'One'}});
 data['p:1A']={acc:0,running:true,start:Date.now()-60000,since:Date.now()-60000,limit:0,solved:false};
 data.solves['1/A'].firstOpenedAt-=60000;
 submissions=[{id:10,creationTimeSeconds:Math.floor(Date.now()/1000),verdict:'OK',problem:{contestId:1,index:'A',name:'One'}}];
 fail=true;await a.rejects(send({type:'sync',force:true}));a.ok(!data.solves['1/A'].acceptedAt);
 fail=false;await send({type:'sync',force:true});
 a.ok(data.solves['1/A'].durationMs>=55000);a.equal(data['p:1A'].solved,true);a.ok(data.saved['1/A'].solvedAt);
 const first=clone(data.solves['1/A']);await send({type:'sync',force:true});a.deepEqual(data.solves['1/A'],first);
 const before=calls;await send({type:'sync'});a.equal(calls,before); // throttled
 // two tabs report the same minute
 const now=Date.now();await Promise.all([1,2].map(()=>send({type:'tick',from:now-15000,to:now,cat:'problem',key:'1/A'})));
 a.equal(Object.values(data.screen).reduce((s,d)=>s+d.problem,0),15000);
 await send({type:'tick',from:now-36e5,to:now,cat:'problem'});a.equal(Object.values(data.screen).reduce((s,d)=>s+d.problem,0),15000);
 // browser restart: a running timer stops at the last sign of activity
 await send({type:'open',key:'2/B',meta:{}});
 data.solves['2/B'].lastActiveAt=now-36e5;data['p:2B']={acc:0,running:true,start:now-72e5,since:now-72e5};
 onStartup();await new Promise(r=>setTimeout(r,50));
 a.deepEqual([data['p:2B'].running,data['p:2B'].acc,data['p:2B'].auto],[false,36e5,true]);
 console.log('background passed');
})().catch(e=>{console.error(e);process.exit(1)});

// status box and re-solving
{
 const a=require('node:assert/strict'),Act=require('./activity.js');
 const T=Date.parse('2027-01-02T10:00:00Z'),sub=(id,at,verdict='OK')=>({id,creationTimeSeconds:at/1000,verdict,problem:{contestId:1,index:'A'}});
 // solved long ago, practised again: the stopwatch must stop, the first solve record stays
 const old={'1/A':{acceptedAt:T-1e9,submissionId:1}},timer={acc:0,running:true,start:T,since:T,limit:0,solved:false};
 const r=Act.applySubmissions({cache:{lastId:1,since:T-2e9,solved:{'1/A':[T-1e9,1]}},solves:old,timers:{'p:1A':timer}},[sub(9,T+90000)],T+100000);
 a.deepEqual(r.timers['p:1A'],{...timer,running:false,acc:90000,solved:true,auto:false});
 a.equal(r.solves['1/A'].submissionId,9);a.equal(r.solves['1/A'].durationMs,90000);
 // solved before Upsolve ever recorded it: the new Accepted is still listed
 const back=Act.applySubmissions({cache:{lastId:1,since:T-2e9,solved:{'1/A':[T-1e9,1]}},solves:{},timers:{'p:1A':timer}},[sub(9,T+90000)],T+100000);
 a.equal(back.solves['1/A'].acceptedAt,T+90000);
 // a submission from before the stopwatch started does not stop it
 a.deepEqual(Act.applySubmissions({cache:null,solves:{},timers:{'p:1A':timer}},[sub(2,T-5000)],T).timers,{});
 a.equal(Act.statusOf('1/A',{},{},null),'todo');
 a.equal(Act.statusOf('1/A',{},{},{tried:{'1/A':T}}),'practicing');
 a.equal(Act.statusOf('1/A',{},{'1/A':{activeMs:Act.STARTED_MS}},null),'practicing');
 a.equal(Act.statusOf('1/A',{},{},{solved:{'1/A':[T,1]}}),'completed');
 a.equal(Act.statusOf('1/A',{'1/A':{solvedAt:T}},{},null),'completed');
 console.log('status passed');
}

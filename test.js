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
a.deepEqual(items.map(p=>[p.key,p.collection,p.status]),[['4/A','tosolve','todo'],['5/B','upsolve','todo'],['6/C','completed','completed']]);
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
s=Lib.move(s,['8/A','4/A'],'g',T);a.equal(s['8/A'].collectionId,'g');
s=Lib.setStatus(s,['8/A'],'completed',T);a.equal(s['8/A'].collectionId,'g');
const del=Lib.deleteCollection(cfg,s,'g','important',T);a.equal(del.saved['8/A'].collectionId,'important');a.equal(Lib.status(del.saved['8/A']),'completed');a.equal(del.cfg.custom.length,0);
a.throws(()=>Lib.deleteCollection(cfg,s,'tosolve'));
// status and the matching collections stay in step
let st=Lib.move({'1/A':{marked:true}},['1/A'],'practicing',T);a.equal(Lib.status(st['1/A']),'practicing');
st=Lib.setStatus(st,['1/A'],'completed',T+1);a.equal(Lib.collectionOf(st['1/A'],Lib.collections()),'completed');
st=Lib.move(st,['1/A'],'tosolve',T+2);a.equal(Lib.status(st['1/A']),'todo');
// pickers offer only the collections that do not repeat the status
a.deepEqual(Lib.lists(Lib.collections()).map(c=>c.id),['upsolve','important']);
a.equal(Lib.listOf('practicing'),'');a.equal(Lib.idFor('', 'completed'),'completed');a.equal(Lib.idFor('upsolve','todo'),'upsolve');
// a later Accepted verdict beats an earlier manual status
a.equal(Lib.status({status:'todo',statusAt:T,solvedAt:T+1}),'completed');a.equal(Lib.status({status:'todo',statusAt:T+2,solvedAt:T+1}),'todo');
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
   notifications:{create:(id,o)=>sent.push(o.title),onClicked:noop},alarms:{onAlarm:{addListener:f=>onAlarm=f}},runtime:{onInstalled:noop,onStartup:noop},offscreen:{}}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+'/shared.js','utf8')+fs.readFileSync(__dirname+'/bg.js','utf8').replace("importScripts('shared.js');",''),ctx);
 for(const name of ['r|cf1|60','end','warn|5'])await onAlarm({name});
 a.deepEqual(sent,['Round 1','Time’s up','Timer ending soon']);console.log('alarms passed');
})().catch(e=>{console.error(e);process.exit(1)});

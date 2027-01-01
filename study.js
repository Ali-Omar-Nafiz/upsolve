// pure practice logic; `saved` is keyed "contestId/index"
function study(subs,probs,rating,saved,now=Date.now()){
 const DAY=864e5,key=p=>p.contestId+'/'+p.index,done=new Map(),tried=new Map(),round=new Set();
 for(const s of [...subs].sort((a,b)=>a.creationTimeSeconds-b.creationTimeSeconds)){
  const k=key(s.problem),at=s.creationTimeSeconds*1000;tried.set(k,s.problem);
  if(s.verdict==='OK'&&!done.has(k))done.set(k,at);
  if(['CONTESTANT','VIRTUAL','OUT_OF_COMPETITION'].includes(s.author?.participantType)&&now-at<30*DAY&&now-at>5*36e5)round.add(s.problem.contestId);
 }
 const out={...saved};
 for(const [c,i,name,r] of probs){const k=c+'/'+i;if(round.has(c)&&!done.has(k)&&!out[k]?.queued&&!out[k]?.unqueued)out[k]={...out[k],name,rating:r,queued:true}}
 for(const [k,v] of Object.entries(out))if(v?.queued&&done.has(k)&&!v.solvedAt)out[k]={...v,solvedAt:done.get(k),due:done.get(k)+7*DAY};
 const days=new Set([...done.values()].map(t=>new Date(t).toDateString())),d=new Date(now);let streak=0;
 if(!days.has(d.toDateString()))d.setDate(d.getDate()-1);
 while(days.has(d.toDateString())){streak++;d.setDate(d.getDate()-1)}
 const mon=new Date(now);mon.setHours(0,0,0,0);mon.setDate(mon.getDate()-(mon.getDay()+6)%7);
 const week=[...done.values()].filter(t=>t>=mon.getTime()).length;
 const tags={};for(const [k,p] of tried)for(const t of p.tags||[]){const x=tags[t]??={n:0,ok:0};x.n++;if(done.has(k))x.ok++}
 const weak=Object.entries(tags).filter(([t,x])=>x.n>=3&&t!=='*special').sort((a,b)=>a[1].ok/a[1].n-b[1].ok/b[1].n||a[1].ok-b[1].ok).slice(0,3).map(x=>x[0]);
 const low=rating?Math.round(rating/100)*100+100:800,used=new Set();
 const suggest=weak.flatMap(tag=>probs.filter(([c,i,,r,t])=>r>=low&&r<=low+200&&t.includes(tag)&&!tried.has(c+'/'+i)&&!used.has(c+'/'+i))
  .sort(()=>Math.random()-.5).slice(0,2).map(([c,i,name,r])=>(used.add(c+'/'+i),{k:c+'/'+i,name,rating:r,tag})));
 return {saved:out,stats:{week,streak,suggest,at:now}};
}
if(typeof module!=='undefined')module.exports=study;

const U={
 defaults:{hideRatings:true,hideTags:true,notify:true,problemTimer:true,profileStats:true,dates:true,standingsTools:true,divisions:true,compare:true,sound:true,delay:0,warn:5},
 elapsed:(t,now=Date.now())=>t?t.acc+(t.running?Math.max(0,now-t.start):0):0,
 start:(t,now=Date.now())=>t.running?t:{...t,running:true,start:now},
 pause:(t,now=Date.now())=>({...t,acc:U.elapsed(t,now),running:false}),
 fmt(ms){const s=Math.max(0,Math.floor(ms/1000)),d=Math.floor(s/86400),p=n=>String(n).padStart(2,'0');return (d?d+'d ':'')+p(Math.floor(s/3600)%24)+':'+p(Math.floor(s/60)%60)+':'+p(s%60)},
 accepted:(subs,cid,idx,since)=>subs.some(s=>s.verdict==='OK'&&s.problem.contestId===cid&&s.problem.index===idx&&s.creationTimeSeconds*1000>=since),
 stats(subs){
  const solved=new Map(),tried=new Set(),ratings={},tags={};let ac=0;
  for(const s of subs){const k=(s.problem.contestId||'')+s.problem.index+s.problem.name;tried.add(k);if(s.verdict==='OK'){ac++;solved.set(k,s.problem)}}
  for(const p of solved.values()){if(p.rating)ratings[p.rating]=(ratings[p.rating]||0)+1;for(const t of p.tags||[])tags[t]=(tags[t]||0)+1}
  const rs=Object.keys(ratings).map(Number),n=rs.reduce((a,r)=>a+ratings[r],0);
  return {solved:solved.size,ac,unsolved:tried.size-solved.size,max:n?Math.max(...rs):0,avg:n?Math.round(rs.reduce((a,r)=>a+r*ratings[r],0)/n):0,ratings,tags};
 },
 predict(rows){
  const n=rows.length,count=new Map(),cache=new Map();
  for(const u of rows)count.set(u.rating,(count.get(u.rating)||0)+1);
  const p=(a,b)=>1/(1+10**((a-b)/400));
  const seed=r=>{if(!cache.has(r)){let s=0;for(const [v,c] of count)s+=c*p(r,v);cache.set(r,s)}return cache.get(r)};
  const d=rows.map(u=>{const m=Math.sqrt(u.rank*(1+seed(u.rating)-.5));let lo=1,hi=8000;
   while(hi-lo>1){const mid=(lo+hi)>>1;if(1+seed(mid)-p(mid,u.rating)<m)hi=mid;else lo=mid}
   return Math.trunc((lo-u.rating)/2)});
  const inc=Math.trunc(-d.reduce((a,x)=>a+x,0)/n)-1;for(let i=0;i<n;i++)d[i]+=inc;
  const top=rows.map((u,i)=>i).sort((a,b)=>rows[b].rating-rows[a].rating).slice(0,Math.min(n,4*Math.round(Math.sqrt(n))));
  const inc2=Math.min(Math.max(Math.trunc(-top.reduce((a,i)=>a+d[i],0)/top.length),-10),0);
  const out=d.map(x=>x+inc2);
  const memo=new Map();out.perf=i=>{if(memo.has(i))return memo.get(i);const u=rows[i];let lo=1,hi=6000;
   while(hi-lo>1){const r=(lo+hi)>>1,m=Math.sqrt(u.rank*(1+seed(r)-p(r,u.rating)));let a=1,b=8000;
    while(b-a>1){const mid=(a+b)>>1;if(1+seed(mid)-p(mid,u.rating)<m)b=mid;else a=mid}
    if(Math.trunc((a-r)/2)+inc+inc2<=0)hi=r;else lo=r}
   memo.set(i,hi);return hi};
  return out;
 },
 plan(list,times,muted,per,now=Date.now()){
  return list.filter(c=>!muted.includes(c.id)).flatMap(c=>(per[c.id]||times).map(m=>({name:`r|${c.id}|${m}`,when:c.start-m*60000}))).filter(a=>a.when>now);
 },
 milestones:v=>[...new Set(String(v??'').split(',').map(Number).filter(m=>m>0))],
 division(name){
  if(/Div\.?\s*1\s*\+\s*(Div\.?\s*)?2/i.test(name))return 'Div 1 + 2';
  if(/Educational/i.test(name))return 'Educational';
  const m=name.match(/Div\.?\s*([1-4])/i);return m?'Div '+m[1]:'Other';
 },
 atcoder(html){
  const body=html.split('id="contest-table-upcoming"')[1]?.split('</tbody>')[0]||'';
  return body.split('<tr>').slice(1).flatMap(r=>{
   const t=r.match(/<time[^>]*>([^<]+)</),l=r.match(/href="\/contests\/([^"]+)"[^>]*>([^<]+)</),d=r.match(/>(\d+):(\d\d)</);
   return t&&l&&d?[{id:'ac'+l[1],site:'AC',name:l[2],start:Date.parse(t[1].replace(' ','T').replace(/(\d\d)(\d\d)$/,'$1:$2')),dur:(d[1]*60+ +d[2])*60000,url:'https://atcoder.jp/contests/'+l[1]}]:[]});
 },
 last:0,queue:Promise.resolve(),
 api(q,gap=2000){
  const run=async()=>{for(let tries=0;;tries++){
   await new Promise(r=>setTimeout(r,Math.max(0,U.last+gap*(tries+1)-Date.now())));U.last=Date.now();
   let j;try{j=await(await fetch('https://codeforces.com/api/'+q,{credentials:'omit'})).json()}catch{if(tries<2)continue;throw Error('Codeforces sent no data. It may be busy or limiting the API; try again in a minute.')}
   if(j.status==='OK')return j.result;
   if(/limit/i.test(j.comment)&&tries<2)continue;
   throw Error(j.comment)}};
  const p=U.queue.then(run);U.queue=p.catch(()=>{});return p;
 },
 async problems(){
  let d=await U.get('ps');
  if(!d||Date.now()-d.at>86400000){const r=await U.api('problemset.problems');d={at:Date.now(),list:r.problems.map(p=>[p.contestId,p.index,p.name,p.rating,p.tags])};await U.set('ps',d)}
  return d.list;
 },
 // Chrome drops {key: undefined} from a defaults object, so ask by name when there is no default
 async get(k,d){return (await chrome.storage.local.get(d===undefined?k:{[k]:d}))[k]},
 set:(k,v)=>chrome.storage.local.set({[k]:v})
};
if(typeof module!=='undefined')module.exports=U;

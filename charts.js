function charts(subs,box){
const el=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
 const key=p=>`${p.contestId??''}-${p.index}`,solved=new Map(),tried=new Map(),days=new Map(),byDay={};
 for(const s of [...subs].reverse()){const k=key(s.problem);
  if(s.verdict!=='OK'){tried.set(k,s.problem);continue}
  if(solved.has(k))continue;solved.set(k,s.problem);
  const day=new Date(s.creationTimeSeconds*1000).toDateString();(byDay[day]??=[]).push(s.problem);days.set(day,Math.max(days.get(day)||0,s.problem.rating||1))}
 const color=r=>r<1200?'#c4c4c4':r<1400?'#77dd77':r<1600?'#77ddbb':r<1900?'#aaaaff':r<2100?'#ff88ff':r<2400?'#ffcc88':'#ff6666';
 const svg=(tag,attrs,tip)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const k in attrs)n.setAttribute(k,attrs[k]);if(tip){const t=svg('title',{});t.textContent=tip;n.append(t)}return n};
 const link=p=>{const a=el('a',`${p.contestId??''}${p.index}`);a.title=p.name;if(p.contestId)a.href=p.contestId>=100000?`/gym/${p.contestId}/problem/${p.index}`:`/contest/${p.contestId}/problem/${p.index}`;return a};
 const info=U.stats(subs);box('Summary').append(el('p',`Solved: ${info.solved} · Accepted submissions: ${info.ac} · Unsolved: ${info.unsolved} · Highest rating: ${info.max||'none'} · Average rating: ${info.avg||'none'}`));
 const heat=box('Rating-based heatmap'),picked=el('div','','up-list'),map=svg('svg',{viewBox:'0 0 742 100'}),d=new Date();d.setDate(d.getDate()-364-d.getDay());
 for(let i=0;d<=new Date();i++,d.setDate(d.getDate()+1)){const r=days.get(d.toDateString());
  const day=d.toDateString(),cellBox=svg('rect',{cursor:'pointer',tabindex:0,x:Math.floor(i/7)*14,y:(i%7)*14,width:12,height:12,rx:2,fill:r?color(r):'#ebedf0'},d.toDateString()+(r>1?`, hardest ${r}`:''));
  cellBox.onclick=()=>{const l=byDay[day]||[];picked.replaceChildren(el('p',`${l.length} solved on ${day}`),...l.map(p=>{const a=link(p);a.textContent+=` ${p.name}${p.rating?` (${p.rating})`:''}`;a.style.display='block';return a}))};
  cellBox.onkeydown=e=>{if(e.key==='Enter')cellBox.onclick()};map.append(cellBox)}
 heat.append(map,picked);
 const all=[...solved.values()],counts={};for(const p of all)if(p.rating)counts[p.rating]=(counts[p.rating]||0)+1;
 const bars=box('Problem ratings'),rs=Object.keys(counts),top=Math.max(1,...Object.values(counts)),w=Math.max(600,rs.length*34);
 const chart=svg('svg',{viewBox:`0 0 ${w} 240`}),list=el('div','','up-list');
 rs.forEach((r,i)=>{const h=counts[r]/top*190,x=i*w/rs.length,bw=w/rs.length*.75;
  const bar=svg('rect',{x,y:215-h,width:bw,height:h,fill:color(+r),cursor:'pointer'},`${r}: ${counts[r]}`);
  bar.onclick=()=>list.replaceChildren(el('p',`${counts[r]} solved at ${r}`),...all.filter(p=>p.rating==r).map(link));
  const n=svg('text',{x:x+bw/2,y:210-h,'text-anchor':'middle'}),l=svg('text',{x:x+bw/2,y:232,'text-anchor':'middle'});n.textContent=counts[r];l.textContent=r;
  chart.append(bar,n,l)});
 bars.append(chart,list);
 const t={};for(const p of all)for(const g of p.tags||[])t[g]=(t[g]||0)+1;
 const tags=Object.entries(t).sort((a,b)=>b[1]-a[1]),sum=tags.reduce((a,x)=>a+x[1],0);
 const wrap=el('div','','up-donut'),ring=el('i'),legend=el('ul');let at=0;
 ring.style.background=`conic-gradient(${tags.map(([,n],i)=>{const h=(10+i*330/tags.length)%360,a=at;at+=n/sum*100;const li=el('li',''),sw=el('i');sw.style.background=`hsl(${h} 85% 70%)`;li.append(sw,`${tags[i][0]}: ${n}`);legend.append(li);return `hsl(${h} 85% 70%) ${a}% ${at}%`}).join()})`;
 wrap.append(ring,legend);box('Tags solved').append(wrap);
 const un=[...tried].filter(([k])=>!solved.has(k)).map(x=>x[1]),u=el('div','','up-list');u.append(...un.map(link));
 box('Unsolved problems').append(el('p','Count: '+un.length),u);
}

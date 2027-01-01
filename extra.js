(async()=>{
const set=await U.get('settings',U.defaults),side=document.querySelector('#sidebar'),page=document.querySelector('#pageContent');
const el=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
const btn=(text,f)=>{const b=el('button',text,'up-btn');b.type='button';b.onclick=f;return b};
const card=title=>{const c=el('div','','up-card'),body=el('div');c.append(el('h4',title),body);return [c,body]};
const table=(head,rows)=>{const t=el('table','','standings up-table');for(const [i,r] of [head,...rows].entries()){const tr=el('tr');for(const v of r){const c=el(i?'td':'th');c.append(v);tr.append(c)}t.append(tr)}return t};
const path=location.pathname;

const native=document.querySelector('table.problems');
if(set.divisions!==false&&side&&native&&/^\/problemset(\/page\/\d+)?\/?$/.test(path)){
 const [box,body]=card('Pick by division'),out=el('div'),div=el('select'),sort=el('select'),letters=el('div','','up-chips'),on=new Set();
 for(const d of ['Div 1','Div 2','Div 3','Div 4','Div 1 + 2','Educational','Other'])div.append(new Option(d,d));
 for(const s of ['Newest','Oldest','Easiest','Hardest'])sort.append(new Option(s,s));
 div.ariaLabel='Division';sort.ariaLabel='Sort';
 for(const l of 'ABCDEFGH'){const b=btn(l,()=>{on.has(l)?on.delete(l):on.add(l);b.setAttribute('aria-pressed',on.has(l))});b.setAttribute('aria-pressed',false);letters.append(b)}
 const home=native.closest('.datatable')||native;home.before(out);
 let list=[],shown=100;
 const draw=()=>{
  const rows=list.slice(0,shown).map(p=>{const a=el('a',p.name);a.href=`/contest/${p.contestId}/problem/${p.index}`;
   return [p.contestId+p.index,a,new Date(p.date*1000).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}),set.hideRatings?'Hidden':p.rating||'—']});
  out.replaceChildren(el('p',`${list.length} problems`),table(['#','Name','Date','Rating'],rows));
  if(list.length>shown)out.append(btn('Show more',()=>{shown+=100;draw()}));
 };
 const show=btn('Show problems',async()=>{
  show.disabled=true;out.textContent='Loading problems…';
  try{
   const contests=new Map((await U.api('contest.list?gym=false')).map(c=>[c.id,c]));
   const all=(await U.api('problemset.problems')).problems;
   list=all.flatMap(p=>{const c=contests.get(p.contestId);return c&&U.division(c.name)===div.value&&(!on.size||on.has(p.index[0]))?[{...p,date:c.startTimeSeconds}]:[]});
   const by={Newest:(a,b)=>b.date-a.date,Oldest:(a,b)=>a.date-b.date,Easiest:(a,b)=>(a.rating||9999)-(b.rating||9999),Hardest:(a,b)=>(b.rating||0)-(a.rating||0)};
   list.sort(by[sort.value]);shown=100;home.hidden=true;draw();
  }catch(e){out.textContent=e.message}
  show.disabled=false;
 });
 body.append(div,sort,letters,show,btn('Clear',()=>{out.replaceChildren();home.hidden=false}));
 const filter=[...side.children].find(c=>/Filter Problems/i.test(c.textContent));filter?filter.after(box):side.prepend(box);
}

if(set.compare!==false)document.documentElement.dataset.upCompare='on';
})();

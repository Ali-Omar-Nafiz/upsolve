(async()=>{
const set=await U.get('settings',U.defaults),side=document.querySelector('#sidebar');
const el=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
const btn=(text,f)=>{const b=el('button',text,'up-btn');b.type='button';b.onclick=f;return b};
if(set.compare!==false)document.documentElement.dataset.upCompare='on';

const native=document.querySelector('table.problems');
if(set.divisions===false||!side||!native||!/^\/problemset(\/page\/\d+)?\/?$/.test(location.pathname))return;

/* ---------- Codeforces' own checkboxes ---------- */
const labelOf=i=>{
 const own=i.labels?.[0]?.textContent||'',near=i.parentElement?.querySelectorAll('input[type=checkbox]').length===1?i.parentElement.textContent:'';
 return [own,near,i.nextSibling?.textContent||'',i.name,i.id,i.className,i.form?.querySelector('input[name=action]')?.value||''].join(' ');
};
const HIDE=/hide[\s_-]*solved|(скры(ть|вать)) реш/i,TAGS=/tags? (for )?unsolved|show[\s_-]*(unsolved[\s_-]*)?tags|теги .*нереш/i;
const box=re=>[...document.querySelectorAll('input[type=checkbox]')].find(i=>re.test(labelOf(i)));
const hideSolved=()=>!!box(HIDE)?.checked;
const showTags=()=>box(TAGS)?.checked??true;

const handle=document.querySelector('#header a[href^="/profile/"]')?.textContent.trim();
const PAGE=100,STATE='up-division';
const [card,body]=[el('div','','up-card'),el('div')];card.append(el('h4','Pick by division'),body);
const div=el('select'),sort=el('select'),letters=el('div','','up-chips'),on=new Set(),note=el('span');
for(const d of ['Div 1','Div 2','Div 3','Div 4','Div 1 + 2','Educational','Other'])div.append(new Option(d,d));
for(const s of ['Newest','Oldest','Easiest','Hardest'])sort.append(new Option(s,s));
div.ariaLabel='Division';sort.ariaLabel='Sort';
const press=(b,v)=>b.setAttribute('aria-pressed',v);
for(const l of 'ABCDEFGH'){const b=btn(l,()=>{on.has(l)?on.delete(l):on.add(l);press(b,on.has(l))});b.dataset.letter=l;press(b,false);letters.append(b)}

let list=null,contests,cache,page=0,table,pager;
const home=native.closest('.datatable')||native;
const nativePager=[...document.querySelectorAll('#pageContent .pagination')];
const icon=native.querySelector('a[href*="/status/"] img');
const remember=()=>{try{list?sessionStorage.setItem(STATE,JSON.stringify({division:div.value,sort:sort.value,letters:[...on],page})):sessionStorage.removeItem(STATE)}catch{}};

// the same table, classes and cells as the native problemset, so Codeforces' stylesheet does the work
function build(){
 if(table)return;
 table=el('table','','problems up-pick');
 pager=el('div','','pagination up-pager');
 native.after(table);home.after(pager);
}
function header(){
 const tr=native.rows[0].cloneNode(true);
 tr.querySelectorAll('.up-date').forEach(c=>c.remove());
 // native sort links would reload the unfiltered archive
 tr.querySelectorAll('a').forEach(a=>a.replaceWith(...a.childNodes));
 if(set.dates!==false&&tr.cells[1])tr.cells[1].after(el('th','Date','top up-date'));
 return tr;
}
const link=(href,text,cls='')=>{const a=el('a',text,cls);a.href=href;return a};
function row({p,date},i,isSolved){
 const [c,idx,name,rating,tags=[],count]=p,key=c+'/'+idx,solved=isSolved(p),tried=!solved&&!!cache?.tried?.[key];
 const tr=el('tr','',solved?'accepted-problem':tried?'rejected-problem':'');
 const shade=i%2===0?' dark':'',last=i===pageRows().length-1?' bottom':'';
 const cell=(cls,...kids)=>{const td=el('td','',cls+shade+last);td.append(...kids);tr.append(td);return td};
 const id=cell('id left',link(`/problemset/problem/${c}/${idx}`,c+idx));
 const main=el('div'),aside=el('div');main.style.float='left';aside.style.cssText='float:right;font-size:1.1rem;padding-top:1px;text-align:right';
 main.append(link(`/problemset/problem/${c}/${idx}`,name));
 if(solved||showTags())tags.forEach((t,n)=>{if(n)aside.append(', ');aside.append(link('/problemset?tags='+encodeURIComponent(t),t,'notice'))});
 cell('',main,aside);
 if(set.dates!==false){const d=cell('up-date');d.textContent=new Date(date*1000).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}
 const act=cell('act');if(solved)act.append(el('span','✓','verdict-accepted'));else if(tried)act.append(el('span','✗','verdict-rejected'));
 if(solved)act.title='Solved';else if(tried)act.title='Attempted';
 const r=cell('');r.style.fontSize='1.1rem';
 if(set.hideRatings&&!solved)r.append(el('span','Hidden','up-note'));else if(rating){const s=el('span',String(rating),'ProblemRating');s.title='Difficulty';r.append(s)}
 const s=cell('right');s.style.fontSize='1.1rem';
 if(count!=null){const a=link(`/problemset/status/${c}/problem/${idx}`,'');a.title='Participants solved the problem';if(icon)a.append(icon.cloneNode(),'\u00a0');a.append('x'+count);s.append(a)}
 return tr;
}
let rows=[];
const pageRows=()=>rows.slice(page*PAGE,(page+1)*PAGE);
function message(text){
 build();const tr=el('tr'),td=el('td',text,'dark left right bottom');td.colSpan=header().cells.length;tr.append(td);
 table.replaceChildren(header(),tr);pager.replaceChildren();
}
function paginate(){
 const pages=Math.ceil(rows.length/PAGE),ul=el('ul');
 const go=n=>{page=n;draw();home.scrollIntoView()};
 const near=[...new Set([0,page-2,page-1,page,page+1,page+2,pages-1])].filter(n=>n>=0&&n<pages).sort((a,b)=>a-b);
 const item=(text,n,active)=>{const li=el('li'),s=el('span','','page-index'+(active?' active':'')),a=link('#',text);a.onclick=e=>{e.preventDefault();go(n)};s.append(a);li.append(s);ul.append(li)};
 if(page>0)item('←',page-1);
 let prev=-1;for(const n of near){if(n-prev>1)ul.append(el('li','…'));item(String(n+1),n,n===page);prev=n}
 if(page<pages-1)item('→',page+1);
 pager.replaceChildren(...(pages>1?[ul]:[]));
}
async function draw(){
 if(!list)return;
 cache=handle?await U.get('subs:'+handle.toLowerCase()):null;
 const solvedKeys=Object.keys(cache?.solved||{});
 // whatever Codeforces itself marks as accepted on this page counts too
 for(const a of native.querySelectorAll('tr.accepted-problem td.id a')){const m=a.getAttribute('href').match(/(\d+)\/(?:problem\/)?(\w+)$/);if(m)solvedKeys.push(m[1]+'/'+m[2])}
 const isSolved=Pset.solvedSet(list,solvedKeys);
 rows=Pset.pick(list,contests,{division:div.value,sort:sort.value,letters:[...on],hideSolved:hideSolved()},isSolved,U.division);
 page=Math.min(page,Math.max(0,Math.ceil(rows.length/PAGE)-1));
 U.tell(note,`${rows.length} problems${hideSolved()?', solved hidden':''}`,'ok');
 if(!rows.length)message('No problems match these filters.');
 else{build();table.replaceChildren(header(),...pageRows().map((r,i)=>row(r,i,isSolved)));paginate()}
 native.hidden=true;nativePager.forEach(p=>p.hidden=true);
 remember();
}
async function load(){
 show.disabled=true;build();native.hidden=true;nativePager.forEach(p=>p.hidden=true);message('Loading problems…');U.tell(note,'Loading problems…','loading');
 try{
  [contests,list]=await Promise.all([U.contests(),U.problems()]);
  if(handle){
   const key='subs:'+handle.toLowerCase(),known=await U.get(key);
   // first time only: the solved list must exist before it can be applied
   const sync=U.send({type:'sync',handle}).catch(e=>{if(!known)U.tell(note,'Solved list not loaded','error')});
   if(!known){message('Reading your solved problems…');U.tell(note,'First time: reading solved problems…','loading');await sync}
  }
  await draw();
 }catch(e){list=null;message(e.message);U.tell(note,e.message,'error')}
 show.disabled=false;
}
const show=btn('Show problems',()=>{page=0;load()});
const clear=btn('Clear',()=>{list=null;table?.remove();pager?.remove();table=pager=null;note.textContent='';native.hidden=false;nativePager.forEach(p=>p.hidden=false);remember()});
const line=(...k)=>{const d=el('div','','up-line');d.append(...k);return d};
body.append(line(div,sort),letters,line(show,clear),line(note));
const filter=[...side.children].find(c=>/Filter Problems/i.test(c.textContent));filter?filter.after(card):side.prepend(card);

// react to the native switches at once; if Codeforces reloads the page instead, the view below is restored
document.addEventListener('change',e=>{if(e.target===box(HIDE)||e.target===box(TAGS)){page=0;draw()}},true);
if(handle)chrome.storage.onChanged.addListener(c=>{if(c['subs:'+handle.toLowerCase()]&&list&&!show.disabled)draw()});
try{
 const s=JSON.parse(sessionStorage.getItem(STATE));
 if(s){div.value=s.division;sort.value=s.sort;for(const b of letters.children)if(s.letters.includes(b.dataset.letter)){on.add(b.dataset.letter);press(b,true)}page=s.page||0;load()}
}catch{}
})();

(async()=>{
const cid=+location.pathname.split('/')[2],page=document.querySelector('#pageContent');
if(!page||cid>=100000||(await U.get('settings',U.defaults)).standingsTools===false)return;
const el=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
const card=el('div','','up-filter'),status=el('span','','up-status'),start=el('button','Show rating changes','up-btn'),group=el('span','','up-group'),all=el('button','Show all','up-btn'),scopes=[['country','My country'],['city','My city'],['org','My organization']].map(([k,t])=>Object.assign(el('button',t,'up-btn'),{type:'button',scope:k})),select=el('select'),out=el('div');
select.ariaLabel='Ranking group';status.setAttribute('role','status');
// progress line: what is happening now, and for how long
let clock;
function say(text,kind=''){
 clearInterval(clock);status.className='up-status'+(kind?' up-'+kind:'');status.textContent=text;
 if(kind!=='loading')return;
 const from=Date.now();clock=setInterval(()=>{const s=Math.round((Date.now()-from)/1000);if(s>=3)status.textContent=`${text} (${s}s)`},1000);
}
const many=n=>n.toLocaleString('en-US');
const label=el('label','Show: ');label.append(select);group.append(...scopes);all.type='button';all.hidden=true;start.type='button';label.hidden=true;card.append(group,label,all,status,start);
const anchor=page.querySelector('.datatable')||page.firstChild;anchor?anchor.before(card,out):page.append(card,out);
const me=document.querySelector('#header a[href^="/profile/"]')?.textContent.trim().toLowerCase();
const handleOf=tr=>tr.querySelector('a[href^="/profile/"]')?.getAttribute('href').split('/')[2];
const mark=()=>me&&document.querySelectorAll('table.standings tr').forEach(tr=>tr.classList.toggle('up-me',handleOf(tr)?.toLowerCase()===me));
mark();
let scope,pick,rows=[],users,predicted=false,official=false,contest;
const delta=u=>u.delta==null?'':(u.delta>0?'+':'')+u.delta;
const cls=u=>u.delta>0?'up-plus':'up-minus';
const tiers=[[0,'Newbie','gray'],[1200,'Pupil','green'],[1400,'Specialist','cyan'],[1600,'Expert','blue'],[1900,'CM','violet'],[2100,'Master','orange'],[2300,'IM','orange'],[2400,'GM','red'],[2600,'IGM','red'],[3000,'LGM','red']];
const tier=r=>tiers.filter(t=>r>=t[0]).pop()||tiers[0];
const tag=(text,rating)=>el('span',text,'up-'+tier(rating)[2]);
function fill(cells,u){
 const [perf,change,up]=cells;cells.forEach(c=>c.replaceChildren());if(!u||u.delta==null)return;
 const old=u.old||1400,now=old+u.delta,next=tiers.find(t=>t[0]>now);
 const p=u.perf();perf.append(tag(p,p));change.append(el('span',delta(u),cls(u)));
 if(tier(now)!==tier(old))up.append(tag(tier(old)[1],old),' → ',tag(tier(now)[1],now));
 else if(next)up.append(el('span',`${next[0]-now} to ${next[1]}`,'up-note'));
}
function draw(){
 const by=new Map(rows.map(u=>[u.handle,u]));
 if(predicted)document.querySelectorAll('table.standings:not(.up-table) tr').forEach(tr=>{
  let cells=[...tr.querySelectorAll('.up-col')];
  if(!cells.length){const head=!!tr.querySelector('th'),last=tr.lastElementChild;
   cells=['Π','Δ','⮭'].map((t,i)=>{const c=el(head?'th':'td',head?t:'',`up-col ${head?'top':''} ${last?.classList.contains('dark')?'dark':''}`);
    c.title=['Performance (estimate)','Rating change','Rank change or points to next rank'][i];tr.append(c);return c})}
  if(cells[0].tagName==='TD')fill(cells,by.get(handleOf(tr)));
 });
 const mine=rows.filter(u=>scope&&keyOf(u)===pick),table=el('table','','standings up-table');
 const line=(values,t='td')=>{const tr=el('tr');tr.append(...values.map(v=>el(t,v,(t==='th'?'top ':'')+(table.rows.length%2?'dark':''))));table.append(tr);return tr};
 line(['#','Rank','Who','Title','Rating',...(predicted?['Π','Δ','⮭']:[])],'th');
 mine.forEach((u,i)=>{const tr=line([i+1,u.rank,'',u.old?tier(u.old)[1]:'Unrated','',...(predicted?['','','']:[])]),a=el('a',u.handle,'rated-user up-'+tier(u.old||0)[2]);a.href='/profile/'+u.handle;
  tr.cells[2].append(a);tr.cells[4].append(tag(u.old??'New',u.old||0));if(predicted)fill([...tr.cells].slice(5),u)});
 const box=el('div','','datatable');box.append(table);out.replaceChildren(...(scope&&pick?[box]:[]));mark();
}
const keyOf=u=>scope==='city'?u.city&&`${u.city}, ${u.country}`:u[scope];
select.onchange=()=>{pick=select.value;draw();done()};
all.onclick=()=>{select.replaceChildren(...[...new Set(rows.map(keyOf).filter(Boolean))].sort().map(v=>new Option(v,v)));select.value=pick;label.hidden=false;all.hidden=true};
async function loadRows(){
 say('Checking rating changes…','loading');
 let changes=[];if(contest?.phase!=='CODING')try{changes=await U.api('contest.ratingChanges?contestId='+cid)}catch{}
 official=!!changes.length;
 if(official){rows=changes.map(c=>({handle:c.handle,rank:c.rank,old:c.oldRating,change:c.newRating-c.oldRating}));return}
 say('Loading standings…','loading');
 const s=await U.api('contest.standings?contestId='+cid);contest=s.contest;
 rows=s.rows.filter(r=>r.party.members.length===1&&r.party.participantType==='CONTESTANT').map(r=>({handle:r.party.members[0].handle,rank:r.rank}));
}
async function loadUsers(){
 if(!users){
  let saved=await U.get('u2:'+cid);
  if(!saved||Date.now()-saved.at>86400000){
   say(`Loading ${many(rows.length)} profiles…`,'loading');
   const list=await U.api('user.ratedList?activeOnly=false&includeRetired=true&contestId='+cid);
   saved={at:Date.now(),map:Object.fromEntries(list.map(u=>[u.handle,[u.country,u.rating,u.city,u.organization]]))};
   if(list.length)await U.set('u2:'+cid,saved);
  }
  users=saved.map;
 }
 for(const u of rows){const [country,rating,city,org]=users[u.handle]||[];Object.assign(u,{country,city,org});u.old??=rating}
}
function predict(){
 if(!rows.length){say('No participants yet.');return}
 const tied={};for(const u of rows)tied[u.rank]=(tied[u.rank]||0)+1;
 const d=U.predict(rows.map(u=>({rank:official?u.rank:u.rank+tied[u.rank]-1,rating:u.old||1400})));
 rows.forEach((u,i)=>{u.perf=()=>d.perf(i);u.delta=official?u.change:d[i]});
 predicted=true;
 if(!official&&contest.phase!=='FINISHED')setTimeout(refresh,180000);
}
const failed=e=>say(e.message||'Failed. Try again.','error');
let ready;
const rowsOnce=()=>ready||=loadRows().catch(e=>{ready=null;throw e});
let working=false;
const lock=on=>[...scopes,start,all,select].forEach(c=>c.disabled=on);
async function busy(text,job){
 if(working)return;
 working=true;lock(true);say(text,'loading');
 try{await job()}catch(e){failed(e)}
 working=false;lock(false);
}
function done(){
 const who=scope&&(pick?`${pick}: ${many(rows.filter(u=>keyOf(u)===pick).length)} of ${many(rows.length)}`:`No ${{country:'country',city:'city',org:'organization'}[scope]} on your profile. Try Show all.`);
 say([who,predicted&&(official?'Official changes':'Estimated, not official')].filter(Boolean).join(' · '),'ok');
}
async function refresh(){
 if(document.hidden||working)return setTimeout(refresh,180000);
 ready=null;await busy('Updating…',async()=>{await rowsOnce();if(users||!official)await loadUsers();predict();draw();done()});
}
for(const b of scopes){b.setAttribute('aria-pressed',false);b.onclick=()=>busy('Loading participants…',async()=>{
 const name=document.querySelector('#header a[href^="/profile/"]')?.textContent.trim();
 if(!name)throw Error('Log in to see your ranking.');
 await rowsOnce();await loadUsers();
 say('Filtering…','loading');
 let mine=users[name];
 if(!mine){const [u]=await U.api('user.info?handles='+encodeURIComponent(name));mine=[u.country,u.rating,u.city,u.organization]}
 scope=b.scope;pick=keyOf({country:mine[0],city:mine[2],org:mine[3]});
 for(const o of scopes)o.setAttribute('aria-pressed',o===b);
 label.hidden=true;all.hidden=false;draw();
 done();
})}
start.onclick=()=>busy('Calculating…',async()=>{
 if(predicted){if(official){say('Already final.','ok');return}ready=null}
 await rowsOnce();if(users||!official)await loadUsers();
 say('Calculating…','loading');await new Promise(r=>setTimeout(r));
 predict();draw();done();start.textContent='Refresh';
});
})();

// Runs in the page's own world: only page scripts can reach Codeforces' rating graph (a Flot plot).
(()=>{
const owner=decodeURIComponent(location.pathname.split('/')[2]||''),holder='#usersRatingGraphPlaceholder';
const me=document.querySelector('#header a[href^="/profile/"]')?.textContent.trim()||'';
const same=(a,b)=>a.toLowerCase()===b.toLowerCase(),mine=same(owner,me),KEY='up-compare',COLORS=['#4a5fe0','#d62728','#222222','#9c27b0'],MAX=5; // MAX counts every line, including the profile's own
const users=[],el=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
let plot,base,limits,box,chips,note;
let queue=Promise.resolve();
// One handle at a time, so the limit check and the API calls never overlap.
const enqueue=handle=>queue=queue.then(()=>add(handle));
// The Codeforces API rejects rapid calls, so wait and retry when it does.
async function ratings(handle){
 for(let attempt=0;;attempt++){
  const j=await(await fetch('/api/user.rating?handle='+encodeURIComponent(handle))).json();
  if(j.status==='OK')return j.result;
  if(!/limit exceeded/i.test(j.comment))throw Error('no such handle');
  if(attempt>=3)throw Error('Codeforces is busy, try again shortly');
  await new Promise(done=>setTimeout(done,2100));
 }
}
const tell=(text,kind)=>{note.className='up-status up-'+kind;note.textContent=text};
async function add(handle){
 if(same(handle,owner)||users.some(u=>same(u.handle,handle)))return;
 if(users.length+1>=MAX){tell(`Limit is ${MAX} users`,'error');return}
 tell(`Loading ${handle}…`,'loading');
 try{
  const result=await ratings(handle);
  if(!result.length)throw Error('no rated contests');
  users.push({handle:result[0].handle,color:COLORS.find(c=>!users.some(u=>u.color===c)),data:result.map(r=>[r.ratingUpdateTimeSeconds*1000,r.newRating])});
  tell(`Added ${handle}`,'ok');
 }catch(e){tell(`${handle}: ${e.message}`,'error')}
 draw();
}
function draw(){
 plot.setData([...base,...users.map(u=>({data:u.data,color:u.color,label:u.handle,hoverable:false,clickable:false,lines:{show:true},points:{show:true}}))]);
 const all=users.flatMap(u=>u.data),axes=plot.getAxes();
 for(const [axis,i,pad] of [['xaxis',0,864e5*30],['yaxis',1,100]]){
  const o=axes[axis].options,[min,max]=limits[axis],values=all.map(p=>p[i]);
  o.min=values.length&&min!=null?Math.min(min,Math.min(...values)-pad):min;
  o.max=values.length&&max!=null?Math.max(max,Math.max(...values)+pad):max;
 }
 plot.setupGrid();plot.draw();
 chips.replaceChildren(...users.map(u=>{const chip=el('span','','up-chip'),x=el('button','×');chip.style.borderColor=u.color;x.type='button';x.title='Remove '+u.handle;
  x.onclick=()=>{users.splice(users.indexOf(u),1);note.textContent='';draw();save()};chip.append(el('span',u.handle),x);return chip}));
}
const save=()=>{if(mine)try{localStorage.setItem(KEY,JSON.stringify(users.map(u=>u.handle)))}catch{}};
async function init(){
 box=el('div','','up-compare');const form=el('form'),input=el('input'),button=el('button','Compare','up-btn');
 input.placeholder='Handles, e.g. tourist, jiangly';input.ariaLabel='Handles to compare';chips=el('span');note=el('span');
 form.append(input,button);box.append(form,chips,note);
 const graph=document.querySelector(holder);(graph.closest('.roundbox')||graph).before(box);
 form.onsubmit=async e=>{e.preventDefault();const asked=input.value.split(/[\s,;]+/).filter(Boolean);input.value='';for(const h of asked)await enqueue(h);save()};
 let saved=[];if(mine)try{saved=JSON.parse(localStorage.getItem(KEY))||[]}catch{}else if(me)saved=[me];
 for(const h of saved)await enqueue(h);
}
let tries=0;
(function wait(){
 plot=window.jQuery?.(holder).data('plot');
 if(plot&&document.documentElement.dataset.upCompare==='on'){
  base=plot.getData();const a=plot.getAxes();limits={xaxis:[a.xaxis.options.min,a.xaxis.options.max],yaxis:[a.yaxis.options.min,a.yaxis.options.max]};init();
 }else if(tries++<40)setTimeout(wait,250);
})();
})();

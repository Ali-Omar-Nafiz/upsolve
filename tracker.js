// Runs on every Codeforces page: screen time, editorial visits and Accepted detection.
(async()=>{
if(document.readyState==='loading')await new Promise(r=>document.addEventListener('DOMContentLoaded',r));
const settings=await U.get('settings',U.defaults),path=location.pathname;
// the extension was reloaded while this tab stayed open: stop quietly
const send=msg=>chrome.runtime?.id?U.send(msg).catch(()=>{}):Promise.resolve();
const handle=document.querySelector('#header a[href^="/profile/"]')?.textContent.trim()||'';
const problem=path.match(/^\/(?:contest\/(\d+)\/problem|problemset\/problem\/(\d+)|gym\/(\d+)\/problem)\/(\w+)/);
const contest=+(path.match(/^\/(?:contest|gym)\/(\d+)/)?.[1]||path.match(/^\/problemset\/problem\/(\d+)/)?.[1]||0);
const key=problem?(problem[1]||problem[2]||problem[3])+'/'+problem[4]:'';
let cat=Act.category(path);

// lets the popup tell whether this tab is still being tracked
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{if(msg?.type==='ping')reply({ok:true})});

/* ---------- editorials ---------- */
const WORDS=/editorial|tutorial|разбор/i,blogId=a=>a.getAttribute?.('href')?.match(/\/blog\/entry\/(\d+)/)?.[1];
if(contest){
 for(const a of document.querySelectorAll('#sidebar a[href*="/blog/entry/"]')){
  if(!WORDS.test(a.textContent+' '+(a.title||'')))continue;
  const blog=blogId(a);send({type:'editorialLink',blog,contest});
  const visit=e=>{if(e.type==='click'||e.button===1)send({type:'editorial',blog,contests:[contest]})};
  a.addEventListener('click',visit);a.addEventListener('auxclick',visit);
 }
}
const blog=path.match(/^\/blog\/entry\/(\d+)/)?.[1];
if(blog){
 const body=document.querySelector('#pageContent .topic')||document.querySelector('#pageContent');
 const title=body?.querySelector('.title')?.textContent||document.title;
 const known=(await U.get('editorials',{}))[blog];
 if(known||WORDS.test(title)){
  cat='editorial';
  const links=[...(body?.querySelector('.content')||body)?.querySelectorAll('a[href]')||[]];
  const ids=links.map(a=>a.getAttribute('href').match(/\/(?:contest|problemset\/problem|gym)\/(\d+)/)?.[1]).filter(Boolean);
  send({type:'editorial',blog,contests:[...(known||[]),...ids].map(Number)});
 }
}

/* ---------- Accepted detection, including submissions made in other tabs ---------- */
const poll=()=>handle&&!document.hidden&&send({type:'sync',handle});
poll();setInterval(poll,20000);

/* ---------- screen time ---------- */
if(settings.screenTime===false)return;
const idle=Math.max(1,+settings.idle||5)*60000,STEP=15000;
let from=null,seen=Date.now();
const active=()=>!document.hidden&&document.hasFocus()&&Date.now()-seen<idle;
// report the stretch since the last call, then start a new one if the user is still here
function beat(){
 const now=Date.now();
 if(from!=null){
  const to=Math.min(now,seen+idle);
  if(to>from&&now-from<120000)send({type:'tick',from,to,cat,key});
 }
 from=active()?now:null;
}
const touch=()=>{seen=Date.now();if(from==null&&active())from=seen};
for(const e of ['pointerdown','pointermove','keydown','wheel','scroll','touchstart'])addEventListener(e,touch,{passive:true,capture:true});
addEventListener('focus',touch);
addEventListener('blur',()=>{beat();from=null});
addEventListener('pagehide',()=>{beat();from=null});
document.addEventListener('visibilitychange',()=>{if(document.hidden){beat();from=null}else touch()});
touch();setInterval(beat,STEP);
})();

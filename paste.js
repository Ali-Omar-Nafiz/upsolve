// A small paste box above Codeforces' own Submit button. Pasted code is handed to the form's file input.
(async()=>{
if(!/^\/(contest\/\d+\/problem|problemset\/problem\/\d+|gym\/\d+\/problem)\/\w+/.test(location.pathname))return;
if(document.readyState==='loading')await new Promise(r=>document.addEventListener('DOMContentLoaded',r));
const file=document.querySelector('input[type=file][name=sourceFile]'),form=file?.form;
const send=form?.querySelector('input[type=submit],button[type=submit],.submit');
if(!send)return; // logged out, or no submit form on this page
const lang=form.querySelector('select[name=programTypeId]');
const box=Object.assign(document.createElement('textarea'),{className:'up-paste',rows:2,cols:1,maxLength:65535,spellcheck:false,wrap:'off',placeholder:'Or paste your code here'});
box.setAttribute('aria-label','Paste code');
function fill(){
 const name=lang?.selectedOptions[0]?.text||'';
 const ext=/\+\+/.test(name)?'cpp':/py/i.test(name)?'py':/java(?!script)/i.test(name)?'java':/kotlin/i.test(name)?'kt':/rust/i.test(name)?'rs':'txt';
 const data=new DataTransfer();
 if(box.value.trim())data.items.add(new File([box.value],'solution.'+ext,{type:'text/plain'}));
 file.files=data.files;
}
box.addEventListener('input',fill);
lang?.addEventListener('change',()=>{if(box.value.trim())fill()});
file.addEventListener('change',()=>box.value=''); // a chosen file replaces pasted code
// keep Codeforces keyboard shortcuts away from the box
for(const t of ['keydown','keypress','keyup'])box.addEventListener(t,e=>e.stopPropagation());
const row=send.closest('tr');
if(row){const cell=document.createElement('td');cell.colSpan=Math.max(2,...[...row.closest('table').rows].map(r=>r.cells.length));cell.append(box);const tr=document.createElement('tr');tr.append(cell);row.before(tr)}
else send.before(box);
// equal space to the Choose file button above and the Submit button below, whatever Codeforces' padding is
function space(){
 box.style.marginTop=box.style.marginBottom='0px';
 const r=box.getBoundingClientRect();if(!r.height)return;
 const above=r.top-file.getBoundingClientRect().bottom,below=send.getBoundingClientRect().top-r.bottom,gap=Math.max(12,above,below);
 box.style.marginTop=gap-above+'px';box.style.marginBottom=gap-below+'px';
}
space();addEventListener('load',space);document.fonts?.ready.then(space);
})();

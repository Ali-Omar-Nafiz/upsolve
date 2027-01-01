// Small DOM kit for the popup: element builder, toasts, dialogs and serialized storage writes.
function h(tag,attrs={},...kids){
 const n=document.createElement(tag);
 for(const [k,v] of Object.entries(attrs)){
  if(v==null||v===false&&!k.startsWith('aria-'))continue;
  if(k.startsWith('on'))n[k]=v;
  else if(k==='class')n.className=v;
  else if(['value','checked','disabled','hidden','selected','indeterminate'].includes(k))n[k]=v;
  else n.setAttribute(k,v===true?'':v);
 }
 n.append(...kids.flat().filter(k=>k!=null&&k!==false));return n;
}
const iconBtn=(icon,label,onclick,cls='')=>h('button',{type:'button',class:'icon-btn '+cls,title:label,'aria-label':label,onclick},upIcon(icon));
const options=(list,value)=>list.map(([v,l])=>h('option',{value:v,selected:v===value},l));

function toast(text,{undo,tone='ok'}={}){
 const host=document.querySelector('#toasts'),t=h('div',{class:'toast '+tone},upIcon(tone==='error'?'x':'check'),h('span',{},text));
 if(undo)t.append(h('button',{type:'button',class:'link',onclick:()=>{t.remove();undo()}},'Undo'));
 host.replaceChildren(t);setTimeout(()=>t.remove(),undo?6000:2600);
}
// modal built on <dialog>: focus trapping and Escape come with it
function modal(title,body,actions=[],onClose){
 const d=h('dialog',{class:'modal','aria-label':title});
 d.append(h('header',{class:'modal-head'},h('h3',{},title),iconBtn('x','Close',()=>d.close())),h('div',{class:'modal-body'},body));
 if(actions.length)d.append(h('footer',{class:'modal-foot'},actions));
 d.addEventListener('close',()=>{d.remove();onClose?.()});
 d.addEventListener('click',e=>{if(e.target===d)d.close()});
 document.body.append(d);d.showModal();return d;
}
function confirmDialog(title,text,yes='Confirm'){
 return new Promise(done=>{
  let ok=false;
  const d=modal(title,h('p',{},text),[h('button',{type:'button',onclick:()=>d.close()},'Cancel'),h('button',{type:'button',class:'danger',onclick:()=>{ok=true;d.close()}},yes)],()=>done(ok));
 });
}
// read-modify-write, one at a time, and no write when nothing changed
const store={
 chain:Promise.resolve(),
 edit(f){
  const run=async()=>{const s=await U.get('saved',{}),next=f(s);if(next&&next!==s)await U.set('saved',next);return next};
  const p=this.chain.then(run);this.chain=p.catch(e=>toast('Could not save: '+e.message,{tone:'error'}));return p;
 }
};

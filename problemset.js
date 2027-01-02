// Pure helpers for the division filter.
const Pset=(()=>{
// rows of the cached problemset: [contestId,index,name,rating,tags,solvedCount]
// Div. 1 and Div. 2 share problems under neighbouring contest ids, so a solve counts for both.
function solvedSet(list,solvedKeys){
 const keys=new Set(solvedKeys),names=new Map();
 for(const p of list)if(keys.has(p[0]+'/'+p[1]))(names.get(p[2])||names.set(p[2],[]).get(p[2])).push(p[0]);
 return p=>keys.has(p[0]+'/'+p[1])||!!names.get(p[2])?.some(c=>Math.abs(c-p[0])<=1);
}
function pick(list,contests,{division,sort='Newest',letters=[],hideSolved=false},isSolved,divisionOf){
 const out=[];
 for(const p of list){
  const c=contests[p[0]];
  if(!c||divisionOf(c[1])!==division||letters.length&&!letters.includes(p[1][0])||hideSolved&&isSolved(p))continue;
  out.push({p,date:c[0]});
 }
 const by={Newest:(a,b)=>b.date-a.date,Oldest:(a,b)=>a.date-b.date,Easiest:(a,b)=>(a.p[3]||9999)-(b.p[3]||9999),Hardest:(a,b)=>(b.p[3]||0)-(a.p[3]||0)};
 return out.sort((a,b)=>by[sort](a,b)||a.p[1].localeCompare(b.p[1]));
}
return {solvedSet,pick};
})();
if(typeof module!=='undefined')module.exports=Pset;

function completionValue(done,total){
 if(!total)return null;
 const n=100*done/total;
 return n<1?n:Math.floor(n)
}
function completionLabel(done,total){
 if(!total)return '—';
 if(done===0)return '0%';
 const percent=completionValue(done,total);
 if(percent<0.01)return '<0,01%';
 if(percent<1)return String(Number(percent.toFixed(percent>0.99?4:2))).replace('.',',')+'%';
 return Math.floor(percent)+'%'
}
function progressStats(patient,day,period,filter=''){
 const {rows,program:v}=patient;
 const dayNumber=s=>Date.parse(s+'T00:00:00Z')/86400000;
 const iso=n=>new Date(n*86400000).toISOString().slice(0,10);
 const end=dayNumber(day),start=end-period+1;
 const key=r=>JSON.stringify([r.exercise,r.limb]);
 const choices=new Map(),series=Array.from({length:period},(_,i)=>({day:iso(start+i),count:0,reps:[],pain:[],span:[]}));
 const items=(v?.items||[]).map(x=>({name:x.name,side:x.side,done:0,due:0}));
 let due=0,total=0,done=0,previous=0;
 if(v){
  const first=dayNumber(v.start),last=dayNumber(v.end);
  function scheduled(to){
   const days=Math.max(0,to-first+1);
   let count=Math.floor(days/7)*v.days.length;
   for(let i=0;i<days%7;i++)if(v.days.includes(new Date((first+i)*86400000).getUTCDay()))count++;
   return count
  }
  const planned=scheduled(Math.min(end,last)),full=scheduled(last);
  items.forEach((item,i)=>{
   const sets=v.items[i].sets;
   item.due=planned*sets;due+=item.due;total+=full*sets
  })
 }
 const seen=new Map();
 for(const r of rows){
  const n=dayNumber(r.day);
  if(!Number.isInteger(n)||n>end)continue;
  const id=key(r);
  choices.set(id,r);
  if(!filter||id===filter){
   const point=series[n-start];
   if(point){
    point.count++;
    for(const k of ['pain','span','reps']){
     if(k!=='reps'&&!patient[k])continue;
     const value=r[k];
     if(Number.isFinite(value)&&value>=0&&value<=({pain:10,span:180,reps:10000})[k])point[k].push(value)
    }
   }else if(n>=start-period)previous++
  }
  const i=r.item,x=Number.isInteger(i)&&v?.items[i];
  if(!x||r.day<v.start||r.day>v.end||!v.days.includes(new Date(n*86400000).getUTCDay())||x.name!==r.exercise||x.side!==r.limb)continue;
  const value=x.unit==='reps'?r.reps:x.unit==='minutes'?r.minutes:r.minutes*60;
  if(!Number.isFinite(value)||value+1e-8<x.amount)continue;
  const k=r.day+'-'+i,total=seen.get(k)||0;
  if(total>=x.sets)continue;
  seen.set(k,total+1);items[i].done++;done++
 }
 const sum=a=>a.reduce((s,x)=>s+x,0);
 for(const p of series)for(const k of ['reps','pain','span']){
  const a=p[k];p[k]=a.length?sum(a)/(k==='reps'?1:a.length):null
 }
 return {series,choices,items,due,done,total,dueLabel:completionLabel(done,due),overallLabel:completionLabel(done,total),overall:completionValue(done,total),percent:completionValue(done,due),previous,count:sum(series.map(p=>p.count)),active:series.filter(p=>p.count).length}
}
if(typeof module!=='undefined'){module.exports=progressStats;module.exports.completionLabel=completionLabel;}

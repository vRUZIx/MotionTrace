const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const local=d=>new Date(d+'T12:00:00');
function shiftDate(d,n){const a=local(d);a.setDate(a.getDate()+n);return dateKey(a)}
function adherence(today,plans,records,span=28){
 const done=new Set(records.map(r=>r.day)),days=[],ordered=[...plans].sort((a,b)=>b.from.localeCompare(a.from));
 for(let i=span-1;i>=0;i--){
  const day=shiftDate(today,-i),plan=ordered.find(p=>p.from<=day);
  days.push({day,done:done.has(day),planned:!!plan?.week.includes(local(day).getDay())});
 }
 const due=days.filter(d=>d.planned&&(d.day<today||d.done)),met=due.filter(d=>d.done);
 let streak=0;for(const d of [...due].reverse()){if(!d.done)break;streak++}
 return {days,due:due.length,met:met.length,streak,rate:due.length?Math.round(100*met.length/due.length):null}
}
function consistency(rows){
 let prev=null,start=null,lo=180,hi=0,lastCount=0;
 const spans=[],periods=[];
 for(const r of rows){
  if(prev==null||r.angle==null||r.t-prev>.5||r.t<=prev||r.split){start=null;lo=180;hi=0}
  if(r.angle!=null){lo=Math.min(lo,r.angle);hi=Math.max(hi,r.angle)}
  if(r.cycles>lastCount){
   if(start!=null){spans.push(hi-lo);periods.push(r.t-start)}
   start=r.t;hi=lo=r.angle;
  }
  lastCount=r.cycles;prev=r.angle==null?null:r.t;
 }
 const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
 const cv=a=>{const m=mean(a);return m>0?Math.round(Math.sqrt(mean(a.map(x=>(x-m)**2)))/m*1000)/10:null};
 return {n:periods.length,tempo:periods.length>=3?cv(periods):null,swing:spans.length>=3?cv(spans):null}
}
if(typeof module!=='undefined')module.exports={adherence,shiftDate,consistency};

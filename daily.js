function dailyReport(day,plans,records,identify){
 const plan=plans.filter(p=>p.from<=day).sort((a,b)=>b.from.localeCompare(a.from))[0];
 const planned=!!plan?.week.includes(local(day).getDay()),goal=planned?plan.minutes||null:null;
 const list=records.filter(x=>x.day===day),last=list.at(-1);
 function total(k){
 const a=list.filter(x=>x[k]!=null);
 return {value:a.length?Math.round(a.reduce((sum,x)=>sum+x[k],0)*10)/10:null,missing:list.length-a.length}
 }
 const minutes=total('minutes'),reps=total('reps'),pct=goal&&minutes.value!=null?Math.floor(100*minutes.value/goal):null;
 const prev=last?records.filter(x=>x.day<day&&identify(x)===identify(last)).sort((a,b)=>a.day.localeCompare(b.day)).at(-1):null;
 const differences=[];
 if(prev)for(const [key,label] of [['reps','təkrar'],['minutes','dəq'],['pain','ağrı balı']]){
 if(prev[key]==null||last[key]==null)continue;
 const diff=Math.round((last[key]-prev[key])*10)/10;
 differences.push((diff>0?'+':'')+diff+' '+label)
 }
 return {planned,goal,list,last,minutes,reps,pct,prev,differences}
}
if(typeof module!=='undefined')module.exports=dailyReport;

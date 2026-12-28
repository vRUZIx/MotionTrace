const today=()=>dateKey(new Date()), key='motiontrace.diary.1', put=(id,s)=>$(id).textContent=s;
const make=(tag,s,parent)=>{const el=document.createElement(tag);el.textContent=s;parent.append(el);return el};
const dayOK=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&dateKey(local(d))===d;
function validate(data){
 const num=(v,max)=>v===null||Number.isFinite(v)&&v>=0&&v<=max;
 if(data.version!==1||!Array.isArray(data.plans)||!Array.isArray(data.records)||
 !data.plans.every(p=>dayOK(p.from)&&(p.minutes==null||Number.isInteger(p.minutes)&&p.minutes>0&&p.minutes<=1440)&&Array.isArray(p.week)&&p.week.every(i=>Number.isInteger(i)&&i>=0&&i<7))||
 !data.records.every(r=>validForm(r.form,r.region,r.source)&&dayOK(r.day)&&typeof r.exercise==='string'&&r.exercise.trim()&&r.exercise.length<=65&&typeof r.note==='string'&&r.note.length<=400&&Object.hasOwn(names,r.region)&&((profiles[r.form?.type]?.both||r.source==='manual'&&r.assignment&&r.limb==='both')?r.limb==='both':sides.includes(r.limb))&&num(r.reps,10000)&&num(r.minutes,1440)&&num(r.pain,10)&&num(r.span,180)&&num(r.tempo,1e6)&&num(r.swing,1e6)&&num(r.coverage,100)&&['camera','video','manual'].includes(r.source)))throw Error();
 return data
}
let db={version:1,plans:[],records:[]},raw=null,attached=null;
if(typeof net!=='undefined')db=validate(net.diary||db);else try{raw=localStorage.getItem(key);if(raw)db=validate(JSON.parse(raw))}
catch{put('alert','Gündəliyi oxumaq olmadı. Brauzerin yaddaşını yoxla.');raw=undefined}
async function save(next,message,assignment){
 if(typeof net!=='undefined'){
  if(netSaving)return false;
  netSaving=true;
  try{
   const result=await netCall('save',{diary:validate(next),rev:net.rev,assignment});
   net.rev=net.user.rev=result.rev;db=next;render();window.dispatchEvent(new Event('diarySaved'));put('alert',message);return true
  }catch(e){put('alert','Saxlanmadı. '+e.message);return false}
  finally{netSaving=false}
 }
 try{
 if(localStorage.getItem(key)!==raw){put('alert','Yaddaş dəyişib və ya oxunmur. Səhifəni yenilə.');return false}
 const str=JSON.stringify(validate(next));localStorage.setItem(key,str);raw=str;db=next;
 }catch{put('alert','Saxlanmadı. Yaddaşı və daxil etdiyin məlumatları yoxla.');return false}
 render();put('alert',message);return true
}
for(const k in names)$('region').add(new Option(names[k],k));
for(let i=0;i<=10;i++)$('pain').add(new Option(i,i));
const checks=['B.e.','Ç.a.','Ç.','C.a.','C.','Ş.','B.'].map((s,i)=>{
 const l=make('label','',$('week')),c=make('input','',l);c.type='checkbox';c.value=(i+1)%7;make('span',s,l);return c
});
$('setPlan').onclick=async()=>{
 if(!$('minuteGoal').reportValidity())return;
 const minutes=optional('minuteGoal');
 const from=today(),week=checks.filter(c=>c.checked).map(c=>+c.value);
 if(minutes&&!week.length){put('alert','Hədəf üçün ən az bir məşq günü seç.');return}
 if(await save({...db,plans:[...db.plans.filter(p=>p.from<from),{from,week,minutes}]},week.length?'Plan saxlanıldı.':'Plan bu gündən dayandırıldı.'))window.scrollTo(0,0)
};
const group=r=>[r.exercise.trim().toLocaleLowerCase('az'),r.region,r.limb].join('|');
const title=r=>r.exercise+' · '+names[r.region]+' · '+(r.limb==='both'?'hər iki tərəf':r.limb==='left'?'sol':'sağ');
function render(){
 const d=today(),a=adherence(d,db.plans,db.records),now=a.days.at(-1);
 $('date').max=d;if(!$('date').value)$('date').value=d;
 put('todayLabel',d.split('-').reverse().join('.'));
 const week=db.plans.filter(p=>p.from<=d).sort((a,b)=>b.from.localeCompare(a.from))[0]?.week||[];
 checks.forEach(c=>c.checked=week.includes(+c.value));
 put('planInfo',week.length?'Həftədə '+week.length+' gün':'Aktiv plan yoxdur');
 put('ratio',a.due?a.met+' / '+a.due+' plan günü':'Hələ nəticə yoxdur');
 put('ring',a.rate==null?'—':a.rate+'%');$('ring').style.setProperty('--pct',(a.rate||0)+'%');
 put('streak','Ardıcıl tamamlanan plan günləri · '+a.streak);
 put('todayText',now.done?'Bu gün '+db.records.filter(r=>r.day===d).length+' seans qeyd etmisən.':now.planned?'Bu gün plan günüdür. Hələ seans qeydə alınmayıb.':week.length?'Bu gün üçün plan yoxdur.':'Başlamaq üçün həftəlik planını seç.');
 put('calendarPeriod',a.days[0].day+' — '+d);put('calendar','');
 for(const x of a.days){
 const el=make('span',x.day.slice(-2),$('calendar'));
 el.className=(x.done?x.planned?'done':'extra':x.planned?x.day===d?'pending':'miss':'')+(x.day===d?' now':'');
 el.title=x.day+' · '+(x.done?'Tamamlanıb':x.planned?x.day===d?'Gözlənilir':'Buraxılıb':'Plansız')
 }
 const f=$('filter'),old=f.value;f.replaceChildren(new Option('Bütün seanslar',''));
 for(const [k,v] of new Map(db.records.map(r=>[group(r),title(r)])))f.add(new Option(v,k));
 f.value=old;if(f.selectedIndex<0)f.selectedIndex=0;
 updateDaily();historyView()
}
const detailsFor=r=>[[r.reps,' təkrar'],[r.minutes,' dəq'],[r.pain,'/10 ağrı'],[r.span,'° bucaq fərqi'],[r.coverage,'% izlənən kadr'],[r.tempo,'% ritm CV'],[r.swing,'% amplituda CV']].filter(([v])=>v!=null).map(([v,u])=>v+u).join(' · ');
function historyView(){
 const f=$('filter').value,m=$('metric').value;
 const all=db.records.filter(r=>!f||group(r)===f).sort((a,b)=>a.day.localeCompare(b.day));
 const same=new Set(all.map(group)).size===1;
 const list=same?all.filter(r=>r[m]!=null).slice(-7):[];
 const max=Math.max(1,...list.map(r=>r[m]));
 put('trend','');$('trend').hidden=!list.length;
 for(const r of list){
 const col=make('div',r[m],$('trend'));col.className='column';col.title=r.day;
 make('div','',col).style.height=1+78*r[m]/max+'px';make('span',r.day.slice(8)+'.'+r.day.slice(5,7),col)
 }
 const diff=list.length>=2?Math.round((list.at(-1)[m]-list.at(-2)[m])*10)/10:null;
 put('delta',!all.length?'Hələ seans yoxdur.':!same?'Müqayisə üçün bir hərəkət seç.':diff==null?'Müqayisə üçün bu göstərici ilə iki seans lazımdır.':'Son '+list.length+' seans · son iki qeydin fərqi '+(diff>0?'+':'')+diff+'. Eyni çəkiliş şəraitində müqayisə et.');
 put('timeline','');
 for(const r of all.reverse()){
 const box=make('article','',$('timeline'));make('small',r.day+' · '+({camera:'kamera',video:'video',manual:'əl ilə'})[r.source],box);make('h2',title(r),box);make('p',detailsFor(r),box);if(r.note)make('p',r.note,box);
 if(r.form){const details=make('details','',box);make('summary',formText(r.form),details);const log=make('div','',details);log.className='formReview';review(log,r.form)}
 if(typeof net!=='undefined'&&r.assignment){
  const label=make('label','Seansın ağrı balı',box),pain=make('select','',label);
  pain.add(new Option('Qeyd edilməyib',''));
  for(let n=0;n<=10;n++)pain.add(new Option(n+' / 10',n));
  pain.value=r.pain??'';
  pain.onchange=async()=>{
   pain.disabled=true;
   const value=pain.value===''?null:+pain.value;
   if(!await save({...db,records:db.records.map(x=>x===r?{...x,pain:value}:x)},'Ağrı balı yeniləndi.')){
    pain.value=r.pain??'';pain.disabled=false
   }
  }
 }
 make('button','Sil',box).onclick=()=>{if(confirm('Bu seans silinsin?'))save({...db,records:db.records.filter(x=>x!==r)},'Seans silindi.')}
 }
}
$('filter').onchange=$('metric').onchange=historyView;
function show(page){
 if(page!=='analysis'&&!$('analysis').hidden)stop();
 for(const [id,b] of [['home','goHome'],['analysis','goAnalyze'],['history','goHistory']]){
 $(id).hidden=id!==page;$(b).classList.toggle('active',id===page)
 }
 put('alert','');window.scrollTo(0,0);
 if(page==='analysis'&&!rows.length)start('demo');
 if(page==='history')render()
}
$('goHome').onclick=()=>show('home');$('goAnalyze').onclick=$('measureNow').onclick=()=>show('analysis');$('goHistory').onclick=()=>show('history');
$('addToday').onclick=()=>{$('date').value=today();$('record').hidden=false;updateDaily();$('record').scrollIntoView()};
function detach(){
 attached=null;if($('limb').value==='both')$('limb').value='left';$('exercise').readOnly=false;$('region').disabled=$('limb').disabled=false;
 $('attached').hidden=$('detach').hidden=true;$('reps').value=''
}
$('detach').onclick=detach;
const optional=id=>$(id).value===''?null:+$(id).value;
$('entry').onsubmit=async e=>{
 e.preventDefault();if(!$('exercise').value.trim())return $('exercise').focus();
 const r={source:'manual',span:null,tempo:null,swing:null,coverage:null,...attached,exercise:$('exercise').value.trim(),region:$('region').value,limb:$('limb').value,day:$('date').value,reps:optional('reps'),pain:optional('pain'),minutes:optional('minutes'),note:$('note').value};
 if(await save({...db,records:[...db.records,r]},'Seans saxlanıldı.')){
 $('record').hidden=true;$('entry').reset();detach();$('date').value=today();$('filter').value=group(r);historyView();updateDaily();if(r.day!==today()){$('reportDay').value=r.day;show('history');put('alert','Seans saxlanıldı.')}window.scrollTo(0,0)
 }
};

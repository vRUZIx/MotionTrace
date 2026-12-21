function describeDay(id,a){
 const box=$(id);box.replaceChildren();
 const say=(t,small=false)=>{const p=make('p',t,box);if(small)p.className='muted'};
 const {goal,list,last,minutes,reps,pct,prev,differences,planned}=a;
 if(!last){
 say(planned?'Plan günü üçün hələ seans yazılmayıb.':db.plans.length?'Bu gün üçün məşq planlaşdırılmayıb.':'İlk məşqini qeyd et.');
 say(goal?'Plan üzrə müddət '+goal+' dəqiqədir.':"Seansın müddətini yazsan, günün yekununu burada görəcəksən.");return
 }
 const summary=[list.length+' seans',minutes.value!=null?minutes.value+' dəq':'',reps.value!=null?reps.value+' təkrar':''].filter(Boolean).join(' · ');
 if(id==='pastFeedback')say(summary);
 dayForm(list,say);
 if(pct!=null){
 const txt=minutes.value>=goal?'Müddət hədəfinə çatmısan.':'Qeyd etdiyin müddət hədəfin '+pct+'%-ni təşkil edir.';
 say(txt+' '+minutes.value+' / '+goal+' dəq.')
 }else if(minutes.value==null)say('Müddət qeyd edilməyib. Vaxt üzrə müqayisə üçün seansa dəqiqə əlavə et.')
 else say(minutes.value+' dəqiqə məşq qeyd etmisən.'+(planned?' Müddəti planla müqayisə etmək üçün hədəf seç.':' Bu günə müddət hədəfi qoyulmayıb.'));
 if(minutes.missing||reps.missing)say([minutes.missing?minutes.missing+' seansda vaxt':'',reps.missing?reps.missing+' seansda təkrar sayı':''].filter(Boolean).join(', ')+' qeyd edilməyib. Cəmdə yalnız yazılan dəyərlər var.',true);
 say('Son seans · '+title(last)+(last.pain!=null?' · Ağrı '+last.pain+'/10':''));
 if(differences.length)say(prev.day.split('-').reverse().join('.')+' tarixindəki eyni hərəkətlə müqayisədə dəyişiklik '+differences.join(', ')+'.');
 else say(prev?'İki seansda ortaq göstərici yoxdur. Müqayisə üçün eyni sahələri doldur.':'Başqa gün eyni hərəkəti eyni oynaq və tərəflə qeyd etdikdə fərqi burada görəcəksən.',true);
 say('Müddət və təkrar sayı məşq həcmini göstərir. Sağalma və hərəkətin düzgünlüyü bu rəqəmlərlə qiymətləndirilmir.',true)
}
function past(){
 const d=$('reportDay').value;if(dayOK(d)&&d<=today())describeDay('pastFeedback',dailyReport(d,db.plans,db.records,group));else put('pastFeedback','Bu günü və ya keçmiş tarixi seç.')
}
function updateDaily(){
 const d=today(),a=dailyReport(d,db.plans,db.records,group);
 $('reportDay').max=d;if(!$('reportDay').value)$('reportDay').value=d;past();
 const plan=db.plans.filter(p=>p.from<=d).sort((a,b)=>b.from.localeCompare(a.from))[0];
 $('minuteGoal').value=plan?.minutes??'';
 put('badge',a.planned?'Məşq günü':plan?.week.length?'Plansız gün':'Plan seçilməyib');
 put('editPlan',plan?.week.length?'Planı dəyiş':'Plan qur');
 put('goalHeadline',a.goal?(a.pct==null?'Hədəf · '+a.goal+' dəqiqə':a.minutes.value+' / '+a.goal+' dəq · '+a.pct+'%'):a.last?'Bugünkü məşqin':a.planned?'Seansını qeyd et':'Məşq gündəliyin');
 $('rail').hidden=!a.goal;$('fill').style.width=Math.min(100,a.pct||0)+'%';
 put('facts','');
 for(const [label,v] of [['Dəqiqə',a.minutes.value],['Seans',a.list.length],['Təkrar',a.reps.value]]){
 const box=make('div','',$('facts'));make('strong',v??'—',box);make('span',label,box)
 }
 describeDay('insight',a);
 const last=db.records.slice().sort((a,b)=>a.day.localeCompare(b.day)).at(-1);
 $('repeatLast').hidden=!last||!!attached||last.limb==='both';
 if(last){put('repeatLast','Son hərəkəti seç · '+title(last));$('repeatLast').onclick=()=>{if(attached)return;$('exercise').value=last.exercise;$('region').value=last.region;$('limb').value=last.limb;$('minutes').focus()}}
}
$('reportDay').onchange=past;
$('editPlan').onclick=()=>$('planCard').scrollIntoView();
$('seeHistory').onclick=()=>{$('reportDay').value=today();show('history')};
$('cancelEntry').onclick=()=>{$('entry').reset();detach();$('date').value=today();$('record').hidden=true;window.scrollTo(0,0)};

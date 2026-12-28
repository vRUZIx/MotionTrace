// Assignment-specific UI. The tracker, motion clips and form checks are shared with free analysis.
const guided=(()=>{
 const style=document.createElement('style');
 style.textContent='#analysis.guidedMode :is(#open,#demo,#camera,#coachSave,#attachSession,#training,#matrix){display:none!important}#analysis.guidedMode [inert]{opacity:.55}#analysis.guidedMode .rxCard{grid-column:1/-1}';
 document.head.append(style);
 const bar=document.createElement('section');bar.hidden=true;bar.className='rxCard';
 $('analysis').prepend(bar);
 const heading=make('h2','',bar),goal=make('strong','',bar),note=make('p','',bar);
 const info=make('p','',bar);info.setAttribute('role','status');
 const controls=make('div','',bar);controls.className='netRow';
 const run=make('button','Kamera ilə başla',controls),finish=make('button','Seti bitir və saxla',controls),exit=make('button','Proqrama qayıt',controls);
 run.className=finish.className='primary';
 const locked=['routine','which','side','matrix','open','demo','camera','attachSession','coachSave'];
 let current=null,sending=false;
 const same=(l,c)=>l?.id===c.link&&l.program_rev===c.revision&&today()===c.day;
 function leave(){
  current=null;bar.hidden=true;$('analysis').classList.remove('guidedMode');
  for(const id of locked)$(id).inert=false;
  if(!$('analysis').hidden)stop();
  if(typeof net!=='undefined'&&!netSaving)reset()
 }
 function back(){
  leave();show('home');$('rxPatient').scrollIntoView({block:'start'})
 }
 exit.onclick=back;
 for(const id of ['goHome','goHistory','goAnalyze'])$(id).addEventListener('click',()=>{if(current)leave()},true);
 function sync(l){
  if(current&&!same(l,current)){
   back();put('alert','Proqram və ya tarix dəyişib. Cari planı yenidən yoxla.')
  }
 }
 function card(box,x,index,pro){
  if(!Object.hasOwn(exercises,x.motion))return;
  if(pro){make('small','Moti · AI ilə təkrar sayımı',box);return}
  const l=net.link,v=l.program,day=today();
  const c={link:l.id,revision:l.program_rev,index,day};
  const done=db.records.filter(r=>r.day===day&&r.assignment?.index===index&&r.assignment.link===c.link&&r.assignment.revision===c.revision&&r.reps>=x.amount).length;
  const scheduled=day>=v.start&&day<=v.end&&v.days.includes(local(day).getDay());
  const available=scheduled&&done<x.sets;
  make('p',scheduled?'Bu gün · '+done+' / '+x.sets+' set tamamlanıb':'Bu gün üçün təyin edilməyib',box);
  const button=make('button',available?'Məşqə başla':'Moti ilə bax',box);button.className='primary';
  button.onclick=()=>{
   if(!same(net.link,c)||sending)return;
   current={...c,x,available};bar.hidden=false;$('analysis').classList.add('guidedMode');
   heading.textContent=x.name+' · '+({left:'Sol',right:'Sağ',both:'Hər iki tərəf'})[x.side];
   goal.textContent=(available?'Set '+(done+1)+' / '+x.sets:x.sets+' set')+' · '+x.amount+' təkrar';
   note.textContent=x.note;
   info.textContent=available?'Moti nümunəsini izlə. Kamera ilə hədəfə çatanda nəticə avtomatik saxlanıb paylaşılacaq. Video göndərilmir.':'Yalnız Moti nümayişi. Nəticə yazılmır.';
   run.hidden=!available;run.disabled=false;finish.hidden=true;exit.disabled=false;
   $('routine').value=x.motion;$('which').value=routineJoint();$('side').value=x.side==='both'?'left':x.side;
   for(const id of locked)$(id).inert=true;
   stop();reset();show('analysis');bar.scrollIntoView({block:'start'})
  }
 }
 run.onclick=async()=>{
  const c=current;if(!c?.available||sending)return;
  run.disabled=true;info.textContent='Kamera açılır…';
  await start('camera');
  if(c!==current)return;
  if(mode!=='camera'){run.disabled=false;info.textContent='Kamera açılmadı. İcazəni yoxla.';return}
  c.camera=gen;run.hidden=true;finish.hidden=false;finish.disabled=true;
  info.textContent='AI sayır · 0 / '+c.x.amount
 };
 function measured(c){
  return c?.camera!=null&&rows[0]?.source==='camera'&&$('routine').value===c.x.motion&&
   selected()===routineJoint()&&(c.x.side==='both'||$('side').value===c.x.side)&&
   (gen===c.camera||mode==='idle'&&gen===c.camera+1)&&coachMode()?.results.length
 }
 async function complete(){
  const c=current;
  if(!measured(c)||sending||!same(net.link,c))return;
  sending=true;finish.disabled=exit.disabled=true;
  const form=coachMode().summary(),tr=focusTrack(),x=c.x;
  const assignment={link:c.link,revision:c.revision,index:c.index};
  const record={assignment,source:'camera',day:c.day,exercise:x.name,limb:x.side,region:tr.name,form,
   reps:form.total,pain:null,note:'',minutes:null,tempo:null,swing:null,coverage:tr.summary().coverage,
   span:currentProfile()?.both?null:Math.round((tr.max-tr.min)*10)/10};
  if(mode==='camera')stop();
  info.textContent='Nəticə saxlanılır…';
  try{
   const ok=await save({...db,records:[...db.records,record]},'Seans saxlanıldı.',assignment);
   if(current!==c)return;
   if(ok){
    back();
    put('alert',form.total+' təkrar saxlanıldı. '+(form.total>=x.amount?'Set tamamlandı.':'Natamam set.'));
   }else info.textContent='Saxlanmadı. Bağlantını və proqramı yoxla.'
  }finally{sending=false;finish.disabled=exit.disabled=false}
 }
 finish.onclick=complete;
 setInterval(()=>{
  const c=current;if(!c||sending)return;
  if(!same(net.link,c))return sync(net.link);
  if(c.camera==null)return;
  const count=measured(c)||0;
  finish.disabled=!count;
  if(mode==='idle'&&!count){run.disabled=false;run.hidden=false;finish.hidden=true;info.textContent='Təkrar qeydə alınmadı.';return}
  if(mode!=='camera'){if(count&&!c.failed)info.textContent='Seans dayandı. '+count+' təkrarı saxlaya bilərsən.';return;}
  if(c.count!==count){c.count=count;info.textContent='AI sayır · '+count+' / '+c.x.amount}
  if(count>=c.x.amount)complete()
 },150);
 return {card,sync}
})();

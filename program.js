function programUI(pro,refresh){
 const dialog=$('rxDialog'),items=$('rxItems'),panel=document.createElement('section');
 panel.id='rxPatient';panel.hidden=true;$('daily').before(panel);
 const days=['Bazar','B.e.','Ç.a.','Ç.','C.a.','C.','Ş.'];
 const week=[1,2,3,4,5,6,0].map(n=>{
  const label=make('label','',$('rxDays')),input=make('input','',label);
  input.type='checkbox';input.value=n;label.append(days[n]);return input
 });
 let target;
 function count(){
  $('rxAdd').disabled=items.children.length>=12;
  Array.from(items.children).forEach((f,i)=>{
   f.querySelector('legend').textContent='Hərəkət '+(i+1);
   f.querySelector('button').hidden=items.children.length===1
  })
 }
 function add(x){
  const f=$('rxTemplate').content.firstElementChild.cloneNode(true);
  const field=n=>f.querySelector('[name='+n+']');
  const selector=document.createElement('select');selector.name='motion';
  selector.add(new Option('Sərbəst hərəkət · AI olmadan',''));
  exerciseOptions(selector);
  const label=document.createElement('label');label.textContent='Moti və AI rejimi';label.append(selector);
  f.querySelector('legend').after(label);
  if(x)for(const el of f.querySelectorAll('[name]'))el.value=x[el.name]??'';
  const hint=make('p','',label);hint.className='muted';
  function configure(){
   const type=selector.value,both=!!profiles[type]?.both;
   hint.textContent=type?instructions[type]:'';
   field('name').readOnly=!!type;
   if(type){field('name').value=exercises[type];field('unit').value='reps'}
   field('unit').disabled=!!type;
   field('side').disabled=both;
   field('side').querySelector('[value=both]').disabled=!!type&&!both;
   if(both)field('side').value='both';
   else if(type&&field('side').value==='both')field('side').value='left'
  }
  selector.onchange=configure;configure();
  f.querySelector('button').onclick=()=>{f.remove();count()};
  items.append(f);count()
 }
 $('rxAdd').onclick=()=>add();
 function clearEditor(){
  target=null;
  if(dialog.open)dialog.close();
  $('rxForm').reset();items.replaceChildren();
  put('rxHeading','');put('rxError','');
 }
 dialog.addEventListener('close',()=>{if(!dialog.open)clearEditor()});
 $('rxCancel').onclick=clearEditor;
 function open(p){
  target={link:p.id,rev:p.program_rev};
  const v=p.program;
  put('rxHeading',p.label+' · '+p.id.slice(0,6));
  put('rxError',v?'Yeniləmə yeni versiya yaradacaq. Əvvəlki setlər gündəlikdə qalacaq. Yeni hesablamanın başlanğıc tarixini yoxla.':'');put('rxSubmit',v?'Proqramı yenilə':'Proqramı göndər');
  $('rxTitle').value=v?.title||'';$('rxStart').value=v?.start||today();$('rxEnd').value=v?.end||'';
  week.forEach(el=>el.checked=!!v?.days.includes(+el.value));
  items.replaceChildren();(v?.items||[null]).forEach(add);
  dialog.showModal();dialog.scrollTop=0
 }
 $('rxForm').onsubmit=async e=>{
  e.preventDefault();if(!target)return;
  const program={title:$('rxTitle').value,start:$('rxStart').value,end:$('rxEnd').value,
   days:week.filter(el=>el.checked).map(el=>+el.value),
   items:Array.from(items.children,f=>Object.fromEntries(Array.from(f.querySelectorAll('[name]'),el=>[el.name,el.type==='number'?el.valueAsNumber:el.value])))};
  if(!program.days.length)return put('rxError','Məşq günlərini seç.');
  if(program.end<program.start)return put('rxError','Son gün başlanğıcdan əvvəl ola bilməz.');
  let d=local(program.start);
  for(let i=0;i<7&&!program.days.includes(d.getDay());i++)d.setDate(d.getDate()+1);
  if(dateKey(d)>program.end)return put('rxError','Bu tarix aralığında seçilmiş məşq günü yoxdur.');
  $('rxSubmit').disabled=true;
  const current=target;
  try{await netCall('program',{...current,program});if(current===target)dialog.close();await refresh()}
  catch(err){if(current===target)put('rxError',err.message)}
  finally{$('rxSubmit').disabled=false}
 };
 function manualSet(box,x,index){
  const l=net.link,day=today(),v=l.program;
  if(day<v.start||day>v.end||!v.days.includes(local(day).getDay()))return;
  const assignment={link:l.id,revision:l.program_rev,index};
  const count=db.records.filter(r=>r.day===day&&r.assignment?.link===l.id&&r.assignment.revision===l.program_rev&&r.assignment.index===index).length;
  make('p','Bu gün · '+count+' / '+x.sets+' set tamamlanıb',box);
  if(count>=x.sets)return;
  const wrap=make('details','',box);make('summary','Seti əl ilə qeyd et',wrap);
  const region=make('select','',make('label','Oynaq',wrap));
  region.add(new Option('Oynaq seç',''));
  for(const [k,n] of Object.entries(names))region.add(new Option(n,k));
  const pain=make('select','',make('label','Ağrı balı',wrap));
  pain.add(new Option('Qeyd edilməyib',''));
  for(let n=0;n<=10;n++)pain.add(new Option(n+' / 10',n));
  const submit=make('button','Bir seti tamamladım',wrap);
  const msg=make('p','',wrap);msg.setAttribute('role','status');
  submit.onclick=async()=>{
   if(!region.value){msg.textContent='Oynaq seç.';return}
   if(day!==today()||netSaving)return;
   const record={assignment,day,exercise:x.name,region:region.value,limb:x.side,source:'manual',note:'',
    reps:x.unit==='reps'?x.amount:null,minutes:x.unit==='reps'?null:x.amount/(x.unit==='seconds'?60:1),
    pain:pain.value===''?null:+pain.value,span:null,tempo:null,swing:null,coverage:null};
   submit.disabled=true;
   if(!await save({...db,records:[...db.records,record]},'Set saxlanıldı.',assignment)){
    submit.disabled=false;msg.textContent='Saxlanmadı. Proqramı və bağlantını yoxla.'
   }
  }
 }
 function show(v,box){
  const status=today()<v.start?'Planlaşdırılıb':today()>v.end?'Bitib':v.days.includes(new Date().getDay())?'Bu gün məşq var':'Bu gün istirahət günüdür';
  make('strong',status,box);make('h3',v.title,box);
  make('p',[v.start,v.end].map(x=>x.split('-').reverse().join('.')).join(' – ')+' · '+v.days.map(n=>days[n]).join(' / '),box);
  v.items.forEach((x,i)=>{
   const a=make('article','',box);
   make('strong',(i+1)+'. '+x.name+' · '+({left:'sol',right:'sağ',both:'hər iki tərəf'})[x.side],a);
   make('div',x.sets+' set × '+x.amount+' '+({seconds:'saniyə',minutes:'dəqiqə',reps:'təkrar'})[x.unit],a);
   if(x.note)make('p',x.note,a);
   if(x.motion)guided.card(a,x,i,pro);else if(!pro)manualSet(a,x,i);
  })
 }
 return {
  syncAccess(patients){
   if(target&&!patients.some(p=>p.id===target.link))clearEditor()
  },
  patient(l){
   guided.sync(l);panel.replaceChildren();panel.hidden=!l?.program;
   if(panel.hidden)return;
   make('h2','Fərdi məşq proqramım',panel);make('small',l.label,panel);
   const box=make('div','',panel);box.className='rxCard';show(l.program,box)
  },
  specialist(p,box){
   const card=make('div','',box);card.className='rxCard';
   if(p.program)show(p.program,card);
   else make('p','Bu pasiyentə proqram təyin edilməyib.',card);
   const row=make('div','',card);row.className='netRow';
   const btn=make('button',p.program?'Redaktə et':'Proqram təyin et',row);
   btn.className='primary';btn.id='rxEdit';btn.onclick=()=>open(p);
   if(p.program)make('button','Proqramı ləğv et',row).onclick=async()=>{
    if(!confirm(p.label+' üçün proqram ləğv edilsin?'))return;
    try{await netCall('program',{link:p.id,rev:p.program_rev,program:null});await refresh()}catch(e){alert(e.message)}
   }
  }
 }
}

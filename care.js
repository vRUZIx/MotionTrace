(()=>{
 const role=$('careRole'),cases=[],from=$('careFrom'),to=$('careTo'),code=$('careCode');
 let current,epoch=0;
 document.querySelector('header').append(role);
 $('home').querySelector('details:last-child')?.closest('#home>details')?.before($('careSend'));
 if($('careSend').parentElement!==$('home'))$('home').append($('careSend'));
 role.onchange=()=>{
  const pro=role.value==='specialist';
  show('home');$('home').hidden=pro;$('tabs').hidden=pro;$('specialist').hidden=!pro;
  if(pro)paint(current);else preview()
 };
 from.value=shiftDate(today(),-27);to.value=today();
 const period=()=>db.records.filter(r=>r.day>=from.value&&r.day<=to.value);
 function preview(){
  const ok=dayOK(from.value)&&dayOK(to.value)&&from.value<=to.value;
  const n=ok?period().length:0;
  put('carePreview',ok?n+' seans seçildi.':'Tarix aralığını yoxla.');
  $('sendSummary').disabled=!n
 }
 for(const el of [from,to])el.oninput=preview;
 $('careSend').querySelector('details').ontoggle=preview;
 $('entry').addEventListener('submit',preview);preview();
 const validCode=x=>typeof x==='string'&&/^[\p{L}\d_-]{1,32}$/u.test(x);
 function download(o){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download='MotionTrace-'+o.kind+'-'+o.code+'-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 $('sendSummary').onclick=()=>{
  preview();if($('sendSummary').disabled)return;
  const id=code.value.trim();
  if(!validCode(id))return put('careMsg','Qısa kod yaz. Hərf, rəqəm, tire və alt xətt işlədə bilərsən.');
  const rows=period().map(r=>({day:r.day,exercise:r.exercise,limb:r.limb,minutes:r.minutes,reps:r.reps,...($('carePain').checked?{pain:r.pain}:{}),...($('careNotes').checked?{note:r.note}:{})}));
  const report={kind:'rehab1',code:id,from:from.value,to:to.value,rows};
  if(rows.length>2000||new Blob([JSON.stringify(report)]).size>2000000)return put('careMsg','Daha qısa tarix aralığı seç.');
  download(report);put('careMsg','Hesabat hazırdır. Faylı mütəxəssisə özün göndər.')
 };
 const number=(x,max)=>x===null||Number.isFinite(x)&&x>=0&&x<=max;
 function valid(o){
  return o?.kind==='rehab1'&&validCode(o.code)&&dayOK(o.from)&&dayOK(o.to)&&Array.isArray(o.rows)&&o.rows.length>0&&o.rows.length<=2000&&o.rows.every(r=>r&&dayOK(r.day)&&r.day>=o.from&&r.day<=o.to&&typeof r.exercise==='string'&&r.exercise.length<=65&&['left','right','both'].includes(r.limb)&&number(r.reps,10000)&&number(r.minutes,1440)&&(r.pain===undefined||number(r.pain,10))&&(r.note===undefined||typeof r.note==='string'&&r.note.length<=400))
 }
 function paint(item){
  current=item;
  const list=$('caseList'),box=$('caseView');list.replaceChildren();box.replaceChildren();
  $('replyForm').hidden=!item;$('closeCases').hidden=!cases.length;$('replyText').value=item?.draft||'';
  for(const c of cases){
   const b=make('button',c.code+' · '+c.from+' — '+c.to,list);b.setAttribute('aria-pressed',String(c===item));b.onclick=()=>paint(c)
  }
  if(!item){
   make('p','Hələ hesabat yoxdur.',list);
   make('h2','İlk hesabatı necə açmaq olar?',box);
   make('p','Pasiyent “Bu gün” bölməsində “Mütəxəssislə əlaqə” kartından hesabat yükləyir. Onun paylaşdığı JSON faylını “Hesabat aç” ilə seç.',box);return
  }
  make('h2',item.code+' · Seans icmalı',box);
  make('p',item.from+' — '+item.to,box);
  const stats=make('div','',box);stats.className='careStats';
  const rows=item.rows,mins=rows.filter(r=>r.minutes!==null);
  for(const [label,v] of [['Seans',rows.length],['Aktiv gün',new Set(rows.map(r=>r.day)).size],['Qeydli dəq.',mins.length?+mins.reduce((s,r)=>s+r.minutes,0).toFixed(1):'—']]){
   const el=make('div','',stats);make('strong',v,el);make('span',label,el)
  }
  const log=make('div','',box);log.className='careLog';
  for(const r of rows.slice().sort((a,b)=>b.day.localeCompare(a.day))){
   const a=make('article','',log);make('strong',r.exercise+' · '+({left:'sol',right:'sağ',both:'hər iki tərəf'})[r.limb],a);
   make('div',[r.day,r.reps!=null?r.reps+' təkrar':'',r.minutes!=null?r.minutes+' dəq':'',r.pain!=null?'Ağrı '+r.pain+'/10':''].filter(Boolean).join(' · '),a).className='muted';
   if(r.note)make('p',r.note,a)
  }
 }
 $('replyText').oninput=()=>{if(current)current.draft=$('replyText').value};
 $('replyOut').onclick=()=>{
  const text=$('replyText').value.trim();if(!text)return $('replyText').focus();
  download({kind:'reply1',code:current.code,date:today(),text});put('careNotice','Rəy faylı hazırdır · '+current.code)
 };
 $('closeCases').onclick=()=>{epoch++;cases.length=0;paint();put('careNotice','Hesabatlar bağlandı.')};
 $('motionCase').onclick=()=>$('mtFile').click();
 $('openCases').onclick=()=>$('caseIn').click();
 $('openReply').onclick=()=>$('replyIn').click();
 async function read(f){if(!f||f.size>2000000)throw Error();return JSON.parse(await f.text())}
 $('caseIn').onchange=async e=>{
  const files=[...e.target.files],id=++epoch;e.target.value='';let last,errors=0;
  for(const f of files)try{
   const o=await read(f);if(id!==epoch)return;if(!valid(o))throw Error();
   last={code:o.code,from:o.from,to:o.to,rows:o.rows,draft:''};cases.push(last)
  }catch{errors++}
  if(id!==epoch)return;paint(last||current);put('careNotice',errors?errors+' fayl açılmadı. Pasiyent hesabatı seç.':'')
 };
 $('replyIn').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
   const o=await read(f);
   if(o.kind!=='reply1'||!validCode(o.code)||!dayOK(o.date)||typeof o.text!=='string'||o.text.length>1500||!o.text.trim())throw Error();
   if(code.value.trim()&&code.value.trim()!==o.code)throw Error();
   $('careReply').hidden=false;put('careReply',o.code+' · '+o.date+'\n'+o.text);put('careMsg','Faylın göndərəni tətbiqdə təsdiqlənmir. Kodu və mənbəni yoxla.')
  }catch{put('careMsg','Rəy açılmadı. Faylı və pasiyent kodunu yoxla.')}
 };
})();

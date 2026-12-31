function steady(){
 if($('analysis').hidden)return;
 if(coachMode()){$('steady').parentElement.hidden=true;return}$('steady').parentElement.hidden=false;
 const c=consistency(rows),ok=focusTrack().valid>=2&&rows[0]?.source!=='demo';
 $('attachSession').disabled=!ok||!!(coachMode()&&!coachMode().results.length);
 put('steady',(rows[0]?.source==='demo'?'Demo · gündəliyə yazılmır. ':'')+(c.n<3?'Ən azı 3 tam, fasiləsiz interval lazımdır. Hazırda '+c.n+' interval var.':c.n+' interval · ritm CV '+(c.tempo??'—')+'% · amplituda CV '+(c.swing??'—')+'%'))
}
setInterval(steady,1000);
$('attachSession').onclick=()=>{
 const tr=focusTrack(),source=rows[0]?.source;
 if(!['camera','video'].includes(source)||tr.valid<2)return;
 const form=coachMode()?.summary();if(form&&!form.total)return;
 const {tempo,swing}=form?{tempo:null,swing:null}:consistency(rows);
 attached={source,form,span:currentProfile()?.both?null:Math.round((tr.max-tr.min)*10)/10,coverage:tr.summary().coverage,tempo,swing};
 $('region').value=tr.name;$('limb').value=currentProfile()?.both?'both':tr.side;$('region').disabled=$('limb').disabled=true;
 $('exercise').readOnly=!!form;
 if(form)$('exercise').value=exercises[form.type];
 $('reps').value=form?.total??tr.counter.count;$('attached').hidden=$('detach').hidden=false;
 put('attached',(form?formText(form)+' · ':'')+detailsFor(attached)+'. Avtomatik təkrar sayını və seans tarixini yoxla.');
 show('home');$('addToday').click()
};
$('backup').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='MotionTrace-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
};
$('restore').onclick=()=>$('restoreFile').click();
$('restoreFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 try{
 if(file.size>6000000)throw Error();
 const next=validate(JSON.parse(await file.text()));
 if(confirm(next.records.length+' seanslıq nüsxə hazırkı gündəliyi və planı əvəz edəcək. Davam edilsin?'))save(next,'Gündəlik bərpa edildi.')
 }catch{put('alert','Bu fayl etibarlı MotionTrace nüsxəsi deyil.')}
};
let current=today();
function refreshDate(){
 const d=today();if(d===current)return;
 if($('date').value===current&&!$('exercise').value&&!attached)$('date').value=d;
 current=d;render()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!$('analysis').hidden)stop();else refreshDate()});
setInterval(refreshDate,30000);
setupBalance();setupSpeaker();refreshCoach();render();show('home');
const guide='Android · Chrome menyusundan tətbiqi quraşdır. iPhone · Safari-də Paylaş → Ana ekrana əlavə et.';
put('offline','Bu fayl versiyasıdır. Telefona quraşdırmaq üçün HTTPS ilə açılmış mobil versiya lazımdır.');
if(typeof net!=='undefined')put('offline','Hesab və sinxronizasiya üçün internet lazımdır.');else if(location.protocol!=='file:'){
 put('offline',guide+' Oflayn gündəlik hazırlanır…');
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
 .then(()=>navigator.serviceWorker.ready)
 .then(reg=>{
  const button=document.createElement('button');
  button.type='button';button.id='downloadModels';button.hidden=true;
  button.textContent='Moti və AI-ni oflayn saxla';
  $('offline').after(button);
  function inspect(download){
   const channel=new MessageChannel();
   button.disabled=true;
   if(download)put('offline','Moti və AI faylları yüklənir…');
   const timer=setTimeout(()=>finish('error'),120000);
   function finish(state){
    clearTimeout(timer);channel.port1.close();
    button.hidden=state==='ready';button.disabled=false;
    put('offline',guide+' '+(state==='ready'?'Gündəlik, Moti və AI oflayn istifadəyə hazırdır.':state==='missing'?'Gündəlik oflayn hazırdır. Kamera və 3D faylları ilk istifadədə yüklənir.':'Model faylları saxlanmadı. İnterneti və boş yaddaşı yoxla.'))
   }
   channel.port1.onmessage=e=>finish(e.data);
   reg.active.postMessage(download?'save-models':'check-models',[channel.port2])
  }
  button.onclick=()=>inspect(true);
  inspect(false)
 }).catch(()=>put('offline','Oflayn quraşdırma alınmadı. HTTPS bağlantısını yoxla.'));
 else put('offline','Bu brauzerdə oflayn quraşdırma əlçatan deyil.')
}

(()=>{
 const security=$('accountDialog');
 $('securityOpen').onclick=()=>security.showModal();
 $('closeAccount').onclick=()=>security.close();
 security.onclose=()=>{$('passwordForm').reset();put('securityError','')};
 async function secureExit(path,data){
  const controls=security.querySelectorAll('button');
  controls.forEach(b=>b.disabled=true);
  try{await netCall(path,data);location.replace('/')}
  catch(e){put('securityError',e.message)}
  finally{controls.forEach(b=>b.disabled=false)}
 }
 $('logoutEverywhere').onclick=()=>{if(confirm('Bütün cihazlarda hesabdan çıxılsın?'))secureExit('logoutAll',{})};
 $('passwordForm').onsubmit=e=>{
  e.preventDefault();
  const next=$('newPass').value;
  if(next!==$('againPass').value)return put('securityError','Yeni şifrələr uyğun gəlmir.');
  secureExit('password',{current:$('oldPass').value,next})
 };
 const pro=net.user.role==='specialist';
 document.querySelector('header').append($('accountHead'));
 put('netName',(pro?'Mütəxəssis':'Pasiyent')+' · '+net.user.label);
 $('tabs').hidden=pro;$('home').hidden=pro;$('netSpace').hidden=!pro;
 $('netLink').hidden=pro;$('daily').after($('netLink'));
 const rx=programUI(pro,refresh);
 let progressDay=today(),chosen=null,pending=null,latest='',dirty=false,seq=0;
 const drafts=new Map();
 const notice=(s,warn=false)=>{put('netStatus',s);$('netStatus').classList.toggle('warn',warn)};
 function membership(){
  const u=net.user;
  put('mailStatus',u.email+' · '+(u.verified?'Təsdiqlənib':u.mailReady?'Təsdiq üçün e-poçtunu yoxla.':'Təsdiqlənməyib. Poçt xidməti qoşulmayıb.'));
  $('sendVerify').hidden=u.verified||!u.mailReady;
  $('tariffs').hidden=!pro;
  if(!pro)return;
  const trial=u.capacity===30;
  put('planName',trial?'Pro sınağı · '+new Date(u.trial_until).toLocaleString('az-AZ')+' tarixinədək':'Free'+(u.trial_until?' · Sınaq bitib':''));
  put('planUsage',net.patients.length+' / '+u.capacity+' pasiyent');
  $('startTrial').hidden=!!u.trial_until;
  $('startTrial').disabled=!u.verified;
  if(!u.verified)put('startTrial','Sınaq üçün e-poçtu təsdiqlə')
  else put('startTrial','14 günlük Pro sınağına başla')
 }
 $('sendVerify').onclick=async()=>{
  $('sendVerify').disabled=true;
  try{await netCall('resend');put('mailNotice','Poçtunu yoxla. Yeni keçid üçün ən azı bir dəqiqə gözlə.')}
  catch(e){put('mailNotice',e.message)}finally{$('sendVerify').disabled=false}
 };
 $('startTrial').onclick=async()=>{
  $('startTrial').disabled=true;
  try{await netCall('trial');put('mailNotice','Pro sınağı başladı.');await refresh()}
  catch(e){put('mailNotice',e.message)}finally{$('startTrial').disabled=false}
 };
 $('applyPro').onsubmit=async e=>{
  e.preventDefault();
  const button=e.target.querySelector('button');button.disabled=true;
  try{await netCall('apply',Object.fromEntries(new FormData(e.target)));e.target.reset();await refresh()}
  catch(err){put('proStatus',err.message)}finally{button.disabled=false}
 };
 function paint(){
  membership();
  put('memberId',net.user.id);
  $('adminOpen').hidden=!net.user.admin;
  if(pro){
   const state=net.user.review_state,approved=state==='approved';
   $('inviteBox').hidden=!approved;
   document.querySelector('#netSpace .netGrid').hidden=!approved;
   $('verifyPro').hidden=approved;
   $('applyPro').hidden=state==='pending';
   put('proStatus',state==='pending'?'Müraciətin yoxlanılır. Qərar burada görünəcək.':state==='rejected'?'Təsdiq verilmədi. '+net.user.review_note+' Məlumatları yeniləyib müraciəti təkrar göndərə bilərsən.':'Pasiyent panelinə giriş üçün müraciəti doldur.');
   rx.syncAccess(approved?net.patients:[]);
   if(!approved){
    chosen=null;drafts.clear();
    $('netList').replaceChildren();$('netView').replaceChildren();
    $('netText').value='';$('composeNet').hidden=true;
    put('codeOut','');
    return
   }
  }
  if(!pro){
   const l=net.link;rx.patient(l);
   put('linkedName',l?.inactive?'Əlaqə dayandırılıb. İstəsən, əlaqəni kəsə bilərsən.':l?'Bağlı mütəxəssis · '+l.label:pending?'Mütəxəssis · '+pending.label+' — adı şəxsən yoxla.':'Mütəxəssisdən aldığın kodu daxil et. Bağlantı istəyə görədir.');
   $('lookupRow').hidden=!!l;$('consent').hidden=!l&&!pending;
   $('removeNet').hidden=!l;put('acceptNet',l?'İcazələri saxla':'Paylaşımı təsdiqlə');
   if(!dirty){$('painOpt').checked=!!l?.pain;$('spanOpt').checked=!!l?.span;$('noteOpt').checked=!!l?.notes}
   const box=$('messages');box.replaceChildren();
   if(l?.inactive)return;
   if(l)make('h3','Mütəxəssisin rəyləri',box);
   if(l&&!net.replies.length)make('p','Hələ rəy yoxdur.',box);
   for(const r of net.replies){const a=make('article','',box);make('small',new Date(r.sent).toLocaleString('az-AZ'),a);make('div',r.body,a)}
   return
  }
  const list=$('netList'),box=$('netView');list.replaceChildren();box.replaceChildren();
  const p=net.patients.find(x=>x.id===chosen)||net.patients[0];chosen=p?.id;
  for(const k of drafts.keys())if(!net.patients.some(x=>x.id===k))drafts.delete(k);
  for(const item of net.patients){
   const b=make('button',item.label+' · '+item.rows.length+' seans · '+item.id.slice(0,6),list);
   b.setAttribute('aria-pressed',String(item.id===chosen));b.onclick=()=>{chosen=item.id;paint()}
  }
  $('composeNet').hidden=!p;$('netText').value=drafts.get(chosen)||'';
  if(!p){make('p','Bağlantı gözlənilir.',list);make('h2','İlk pasiyenti əlavə et',box);make('p','Kod yarat və pasiyentə ver. O, öz panelində kodu təsdiqlədikdən sonra seanslar burada görünəcək.',box);return}
  make('h2',p.label+' · '+p.id.slice(0,6),box);
  drawProgress(p,box);rx.specialist(p,box);
  make('p',p.rows.length+' seans · '+new Set(p.rows.map(x=>x.day)).size+' aktiv gün',box);
  const log=make('div','',box);log.className='netLog';
  for(const r of p.rows.slice().reverse().sort((a,b)=>b.day.localeCompare(a.day))){
   const a=make('article','',log);make('strong',r.exercise+' · '+({left:'sol',right:'sağ',both:'hər iki tərəf'})[r.limb],a);
   make('div',[r.day,r.reps!=null?r.reps+' təkrar':'',r.minutes!=null?r.minutes+' dəq':'',r.pain!=null?'Ağrı '+r.pain+'/10':''].filter(Boolean).join(' · '),a).className='muted';
   if(r.note)make('p',r.note,a)
  }
  if(p.last)make('p','Son rəy · '+p.last,box)
 }
 async function refresh(){
  const request=++seq;
  try{
   const data=await netCall('state');if(request!==seq)return;
   const key=JSON.stringify(data);
   if(key!==latest||progressDay!==today()){
    progressDay=today();
    if(!pro&&net.link?.id!==data.link?.id){dirty=false;pending=null}
    if(!pro&&net.user.rev!==data.user.rev&&!netSaving){
     const fresh=await netCall('init');if(request!==seq||netSaving)return;
     db=validate(fresh.diary);net.rev=fresh.rev;render()
    }
    latest=key;net={...data,rev:net.rev};paint()
   }
   notice('Sinxronlaşdırıldı · '+new Date().toLocaleTimeString('az-AZ'))
  }catch(e){notice('Əlaqə kəsildi. Yenidən yoxlanılır…',true)}
 }
 function action(id,fn){$(id).onclick=async()=>{
  $(id).disabled=true;seq++;
  try{await fn()}catch(e){notice(e.message,true);put('alert',e.message)}finally{$(id).disabled=false}
 }}
 action('exitNet',async()=>{await netCall('logout');location.replace('/')});
 action('newCode',async()=>{const r=await netCall('invite');put('codeOut',r.code)});
 $('inviteCode').oninput=()=>{pending=null;dirty=false;paint()};
 action('lookup',async()=>{const code=$('inviteCode').value.trim();const m=await netCall('lookup',{code});if(code===$('inviteCode').value.trim()){pending={...m,code};paint()}});
 $('spanOpt').onchange=$('painOpt').onchange=$('noteOpt').onchange=()=>dirty=true;
 action('acceptNet',async()=>{
  const opts={span:$('spanOpt').checked,pain:$('painOpt').checked,notes:$('noteOpt').checked};
  if(net.link)await netCall('privacy',{link:net.link.id,...opts});
  else await netCall('link',{specialist:pending.id,code:pending.code,consent:true,...opts});
  pending=null;dirty=false;$('inviteCode').value='';latest='';await refresh()
 });
 async function remove(){
  if(!confirm('Əlaqə kəsiləcək və təyin edilmiş proqram və ortaq rəylər silinəcək. Davam edək?'))return;
  await netCall('unlink',{link:pro?chosen:net.link.id});await refresh()
 }
 action('removeNet',remove);action('disconnectNet',remove);
 $('netText').oninput=()=>drafts.set(chosen,$('netText').value);
 action('sendNet',async()=>{
  const link=chosen,body=$('netText').value.trim();if(!body)return $('netText').focus();
  await netCall('reply',{link,body});drafts.delete(link);latest='';await refresh()
 });
 window.addEventListener('diarySaved',paint);
 paint();refresh();setInterval(()=>{if(!document.hidden)refresh()},6000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
})();

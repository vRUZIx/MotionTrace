// MotionTrace replay v1. Only the twelve limb joints used by Moti leave the device.
const motionReview=window.motionReview=(()=>{
 const ids=[11,12,13,14,15,16,23,24,25,26,27,28], tip=$('cameraTip'),info=$('mtInfo');
 const instructions3D={
  findBody:['Kameranın qarşısına keç.','Kameranın önüne geç.','Step into view.'],
  backUp:['Bir az geri çəkil. Hərəkət kadrda tam görünsün.','Biraz geri çekil.','Step back until all limbs are visible.'],
  closer:['Kameraya bir az yaxınlaş.','Kameraya yaklaş.','Move closer.'],
  centerBody:['Kadrın mərkəzinə keç.','Ortaya geç.','Move to the center.'],
  showSide:['Kameraya yan tərəfinlə dayan.','Kameraya yan dön.','Turn sideways.'],
  showFront:['Üzünü kameraya çevir.','Kameraya dön.','Face the camera.'],
  trackingGap:['Oynaqlar aydın görünmür. İşığı və bucağı yoxla.','Işığı ve açıyı kontrol et.','Check lighting and camera angle.'],
  framed:['Kadr uyğundur. Başlanğıc mövqeyini bir saniyə saxla.','Kadraj hazır.','Framing ready.']
 };
 Object.assign(cues,instructions3D);
 let data,file,lastKey,previous,pending,since,lastVoice,full;
 function begin(source,local){
  data={format:'MotionTrace/1',partial:[],frames:[],reps:[],type:'',side:'left',demo:source==='demo',end:0};
  file=local;lastKey=previous=pending=null;lastVoice=-10;full=false;
  tip.hidden=source!=='camera';tip.dataset.ok='false';tip.textContent='Kadr yoxlanılır…';
  info.textContent=data.demo?'Demo faylında yalnız nümunənin vaxtı və təkrar qeydləri var.':'Video və səs paylaşılmır. Hərəkət faylını yalnız etibar etdiyin şəxslə paylaş.';
  sync()
 }
 function finish(){
  tip.hidden=true;
  if(data&&!data.demo&&data.frames.length<2)info.textContent='3D alınmadı. Çiyinlər, ombalar və hər iki qol və ya ayaq aydın görünsün.'
 }
 function check(p,w,h){
  if(!p?.[23])return 'findBody';
  const type=coachMode()?.type;
  const focus=['Lateral','ArmSide','Forward','Elbow'].includes(type)?ids.slice(0,8):['Knee','Squat','Lunge','KneeCurl','March','LegFront','LegSide'].includes(type)?[11,12,23,24,25,26,27,28]:ids;
  const a=(type==='SideSquat'?[23,25,27].map(i=>i+Number($('side').value==='right')):focus).map(i=>p[i]);
  if(a.some(v=>!v||v.y<.025||v.y>.975||v.x<.025||v.x>.975))return 'backUp';
  if(a.some(v=>v.visibility<.32))return 'trackingGap';
  if(Math.abs((p[23].x+p[24].x)/2-.5)>.19)return 'centerBody';
  const height=Math.max(...a.map(v=>v.y))-Math.min(...a.map(v=>v.y));
  if(height<.26)return 'closer';
  const span=Math.abs(p[11].x-p[12].x)*w,torso=Math.abs(p[11].y+p[12].y-p[23].y-p[24].y)*h/2;
  const c=coachMode();
  if(c&&!c.active&&torso>h*.09){
   const front=currentProfile()?.both||currentProfile()?.front;
   if(front&&span<torso*.34)return 'showFront';
   if(!front&&span>torso*.61)return 'showSide'
  }
  return 'framed'
 }
 function capture(p,world,t,w,h){
  if(mode==='camera'){
   const key=check(p,w,h);
   if(pending!==key){pending=key;since=t}
   if(t-since>.55&&key!==previous){
    tip.textContent=instructions3D[key][0];tip.dataset.ok=String(key==='framed');previous=key;
    if(voiceOn&&$('voiceMode').value!=='count'&&t-lastVoice>3){enqueueCue({key});lastVoice=t}
   }
  }
  const frames=data.frames;
  if(frames.length>=18000){if(!full)info.textContent='3D yaddaş limiti doldu. Yalnız qeydə alınan hissə paylaşılacaq.';full=true;return}
  if(t-(frames.at(-1)?.[0]??-1)<.064||!world)return;
  const visible=i=>world[i]?.visibility>=.32;
  if(![11,12,23,24].every(visible))return;
  const arms=[13,14,15,16].every(visible),legs=[25,26,27,28].every(visible);
  if(!arms&&!legs)return;
  // Unobserved limbs are neutral display placeholders, never used by the scoring engine.
  const pose=world.slice();
  for(let i=0;i<2;i++){
   if(!legs)for(let j=1;j<=2;j++)pose[23+i+j*2]={...world[23+i],y:world[23+i].y+.41*j};
   if(!arms)for(let j=1;j<=2;j++)pose[11+i+j*2]={...world[11+i],y:world[11+i].y+.29*j};
  }
  const xyz=ids.flatMap(i=>[pose[i].x,pose[i].y,pose[i].z].map(x=>Math.round(x*1000)));
  if(xyz.every(x=>Number.isFinite(x)&&Math.abs(x)<=5000)){frames.push([+t.toFixed(3),...xyz]);data.partial.push(!arms?1:!legs?2:0)}
 }
 function addBtn(parent,label,fn,bad){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;
  if(bad)b.className='marked';parent.append(b)
 }
 function sync(){
  if(!data)return;
  const c=coachMode(),reps=c?.results||[],type=c?.type||'',side=$('side').value;
  data.end=data.demo?Math.max(0,demoTime):data.frames.at(-1)?.[0]||0;
  const ready=data.end>0&&(data.demo||data.frames.length>1);
  $('mtShare').disabled=!ready;$('mtAll').disabled=!ready&&!file;
  const key=[type,side,selected(),reps.length,ready].join('/');
  if(lastKey===key)return;lastKey=key;
  data.type=type;data.side=side;data.joint=selected();
  data.reps=reps.map(r=>({start:r.start,t:r.t,issues:Object.keys(r.issues)}));
  const list=$('repList');list.replaceChildren();
  const count=data.reps.filter(r=>r.issues.length).length;
  $('repStatus').textContent=!type?'Təkrarları görmək üçün məşq seç.':!reps.length?'Tam təkrardan sonra burada vaxt və qeydlər görünəcək.':reps.length+' təkrar · '+count+' yoxlanmalı'+(data.demo?' · Demo':'');
  data.reps.forEach((r,i)=>addBtn(list,(i+1)+' · '+r.start.toFixed(1)+' s'+(r.issues.length?' · Yoxla':''),()=>open(data,i),r.issues.length))
 }
 const dlg=$('reviewDialog'),v=$('mtVideo'),cv=$('mtCanvas'),range=$('mtRange');
 document.body.append(dlg);
 let clockTime,session,objectURL,actor,playing=false,rate=1,clock,id,original,index,drag;
 function halt(){playing=false;cancelAnimationFrame(id);v.pause();$('mtPlay').textContent='Oynat'}
 let waitingForRig=false;
 function draw(t,seek=false){
  range.value=t;$('mtTime').textContent=t.toFixed(1)+' / '+Number(range.max).toFixed(1)+' s';
  if(original){if(seek)v.currentTime=t;return}
  let ok=true,partial=0;
  try{
   if(!rigData){
    if(!waitingForRig){
     waitingForRig=true;cv.style.visibility='hidden';$('mtGap').textContent='Moti 3D yüklənir…';
     loadRig().then(()=>{if(dlg.open&&!original)draw(+range.value,true)}).catch(()=>{
      halt();$('mtGap').textContent='Moti yüklənmədi. İnterneti yoxla və yenidən sına.'
     }).finally(()=>{waitingForRig=false})
    }
    return
   }
   actor??=createAthlete(cv);
   if(session.demo)actor.pose(t,session);
   else{
    const f=session.frames;let a=0,b=f.length;
    while(a<b){const m=(a+b)>>1;if(f[m][0]<=t)a=m+1;else b=m}
    const row=f[Math.max(0,a-1)];
    partial=session.partial?.[Math.max(0,a-1)];ok=!!row&&Math.abs(row[0]-t)<.24;
    if(ok){
     const next=f[a],gap=next?next[0]-row[0]:0;
     const blend=gap>0&&gap<.22&&session.partial[a]===partial?Math.max(0,Math.min(1,(t-row[0])/gap)):0;
     const coord=k=>(row[k]+(blend?(next[k]-row[k])*blend:0))/1000;
     const points=Array.from({length:33},()=>({x:0,y:0,z:0,visibility:0}));
     ids.forEach((i,j)=>points[i]={x:coord(1+j*3),y:coord(2+j*3),z:coord(3+j*3),visibility:1});
     if(seek)actor.reset();ok=actor.follow(points,t)
    }
   }
   cv.style.visibility=ok?'visible':'hidden';
   $('mtGap').textContent=ok?partial===1?'Qollar izlənməyib, şərti göstərilir.':partial===2?'Ayaqlar izlənməyib, şərti göstərilir.':'Təxmini 3D · Motini sürüşdürüb çevir.':'Bu anda tam bədən izlənməyib.'
  }catch(e){$('mtGap').textContent='3D üçün WebGL dəstəyi lazımdır.';cv.style.visibility='hidden'}
 }
 function tickReview(now){
  if(!playing)return;
  let t=original?v.currentTime:clockTime+(now-clock)*rate/1000;
  if(t>=Number(range.max)||original&&v.ended){halt();draw(Number(range.max),true);return}
  draw(t);id=requestAnimationFrame(tickReview)
 }
 function play(){
  if(playing)return halt();
  if(+range.value>=+range.max-.02)draw(+range.min,true);
  playing=true;clockTime=+range.value;clock=performance.now();$('mtPlay').textContent='Fasilə';
  if(original){v.playbackRate=rate;v.play().catch(()=>{if(original)halt()})}
  id=requestAnimationFrame(tickReview)
 }
 function choose(i,at){
  halt();index=i;const r=session.reps[i];
  const base=session.frames[0]?.[0]||0;
  range.min=r?Math.max(0,r.start-.2):original?0:base;
  range.max=r?r.t+.12:original&&Number.isFinite(v.duration)?v.duration:session.end;
  $('mtTitle').textContent=(session.demo?'Demo · ':'')+(exercises[session.type]||session.joint)+(r?' · '+(i+1)+'. təkrar':'');
  $('mtReason').textContent=r?r.issues.map(k=>fixes[k]).join(' ')||(session.type==='SideSquat'?'Yalnız təkrar sayılıb. Texnika qiymətləndirilməyib.':'')||'Yoxlanan meyarlarda yayınma aşkarlanmadı.':'Təkrar seçərək həmin hissəni ayrıca izlə.';
  cv.hidden=original;v.hidden=!original;$('mtGap').textContent='';
  $('mtSwap').hidden=!objectURL||!session.frames.length;$('mtSwap').textContent=original?'Moti 3D':'Orijinal';
  draw(at??Number(range.min),true);play()
 }
 function open(s,i=-1){
  if(mode!=='idle'&&!paused&&!video.ended)$('pause').click();
  session=s;original=s===data&&!!file;
  const nav=$('mtNav');nav.replaceChildren();
  addBtn(nav,'Hamısı',()=>choose(-1));
  s.reps.forEach((r,n)=>addBtn(nav,String(n+1)+(r.issues.length?' !':''),()=>choose(n),r.issues.length));
  dlg.showModal();
  if(original){
   objectURL=URL.createObjectURL(file);v.src=objectURL;
   v.onloadedmetadata=()=>{if(dlg.open)choose(i)}
  }else choose(i)
 }
 $('mtAll').onclick=()=>open(data);$('mtPlay').onclick=play;
 $('mtClose').onclick=()=>dlg.close();
 dlg.onclose=()=>{halt();v.onloadedmetadata=null;v.removeAttribute('src');v.load();if(objectURL)URL.revokeObjectURL(objectURL);objectURL=null;session=null};
 $('mtSwap').onclick=()=>{original=!original;choose(index,+range.value)};
 $('mtSpeed').onclick=()=>{clockTime=+range.value;clock=performance.now();rate=rate===1?.5:1;v.playbackRate=rate;$('mtSpeed').textContent=rate+'×'};
 range.oninput=()=>{halt();draw(+range.value,true)};
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=e};
 cv.onpointermove=e=>{if(drag?.pointerId===e.pointerId){actor?.rotate((e.clientX-drag.clientX)*6.28/cv.clientWidth,(e.clientY-drag.clientY)*2/cv.clientHeight);drag=e}};
 cv.onlostpointercapture=()=>drag=null;
 $('mtShare').onclick=async()=>{
  sync();
  const out=new File([JSON.stringify(data)],'MotionTrace-'+(data.demo?'demo':'3D')+'.json',{type:'application/json'});
  if(navigator.canShare?.({files:[out]}))try{await navigator.share({files:[out]});return}catch(e){if(e.name==='AbortError')return}
  const link=document.createElement('a');link.href=URL.createObjectURL(out);link.download=out.name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  info.textContent='JSON faylını paylaş. Alıcı MotionTrace-də “3D faylı aç” düyməsini seçsin.'
 };
 function valid(s){
  const time=x=>Number.isFinite(x)&&x>=0&&x<86400;
  return s?.format==='MotionTrace/1'&&typeof s.demo==='boolean'&&time(s.end)&&s.end>0&&typeof s.joint==='string'&&typeof s.type==='string'&&Object.hasOwn(jointsMap,s.joint)&&['left','right'].includes(s.side)&&
   (s.type===''||Object.hasOwn(exercises,s.type))&&Array.isArray(s.frames)&&s.frames.length<=18000&&(s.demo||s.frames.length>1)&&
   s.frames.every((r,i)=>Array.isArray(r)&&r.length===37&&time(r[0])&&r[0]<=s.end&&(!i||r[0]>s.frames[i-1][0])&&r.slice(1).every(x=>Number.isInteger(x)&&Math.abs(x)<=5000))&&
   Array.isArray(s.partial)&&s.partial.length===s.frames.length&&s.partial.every(x=>[0,1,2].includes(x))&&
   Array.isArray(s.reps)&&s.reps.length<=5000&&s.reps.every(r=>r&&time(r.start)&&time(r.t)&&r.t>=r.start&&Array.isArray(r.issues)&&r.issues.length<=12&&r.issues.every(k=>typeof k==='string'&&Object.hasOwn(fixes,k)))
 }
 $('mtOpen').onclick=()=>$('mtFile').click();
 $('mtFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{if(f.size>8000000)throw Error();const s=JSON.parse(await f.text());if(!valid(s))throw Error();open(s)}
  catch{info.textContent='Fayl açılmadı. MotionTrace 3D JSON faylını seç.'}
 };
 return {begin,finish,capture,sync}
})();

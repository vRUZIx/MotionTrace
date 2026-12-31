const names={Knee:'Diz',Hip:'Bud-çanaq',Elbow:'Dirsək',Ankle:'Ayaq biləyi',Shoulder:'Çiyin',Wrist:'Əl biləyi'};
const $=id=>document.getElementById(id), video=$('video'),ctx=$('view').getContext('2d'),g=$('plot').getContext('2d');
const assets=__ASSETS__;
const mint='#5ce3be',white='#e4fff7',muted='#86aaa5';
let modelPromise,mode='idle',paused=false,gen=0,url,raf,lastTime=-1,rows=[],counter=new Counter(),demoTime=0,lastTick=0;
async function assetBytes(key){
 if(!assets.remote)return Uint8Array.from(atob(assets[key]),c=>c.charCodeAt(0));
 const response=await fetch(assets[key]);
 if(!response.ok)throw Error('Model faylı yüklənmədi. İnterneti yoxla və yenidən sına.');
 return new Uint8Array(await response.arrayBuffer())
}
async function createModel(){
 const [bundle,loader,wasm,model]=await Promise.all(['bundle','loader','wasm','model'].map(assetBytes));
 const urls=[bundle,loader,wasm].map((data,i)=>URL.createObjectURL(new Blob([data],{type:i===2?'application/wasm':'text/javascript'})));
 try{
  const {PoseLandmarker}=await import(urls[0]);
  return await PoseLandmarker.createFromOptions({wasmLoaderPath:urls[1],wasmBinaryPath:urls[2]},
  {baseOptions:{modelAssetBuffer:model},runningMode:'VIDEO',numPoses:1})
 }finally{urls.forEach(url=>URL.revokeObjectURL(url))}
}
function status(s,bad=false){$('state').textContent=s;$('state').className=bad?'warn':''}
function line(context,pts,color,w){
 context.strokeStyle=color;context.lineWidth=w;context.lineCap='round';context.beginPath();
 pts.forEach(([x,y],i)=>i?context.lineTo(x,y):context.moveTo(x,y));context.stroke()
}
function joint(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function bg(){
 ctx.fillStyle='#0b292c';ctx.fillRect(0,0,960,600);
 for(let x=0;x<960;x+=48)line(ctx,[[x,0],[x,600]],'#13373a',1);
 for(let y=0;y<600;y+=48)line(ctx,[[0,y],[960,y]],'#13373a',1)
}
const sides=['left','right'],cells=new Map();
const selected=()=>$('which').value, labels=()=>jointsMap[selected()][0].map(i=>pointName[i]);
for(const name of Object.keys(jointsMap)){
 $('which').add(new Option(names[name],name));
 const title=document.createElement('span');title.textContent=names[name];$('matrix').append(title);
 for(const side of sides){
  const button=document.createElement('button');button.textContent='—';button.setAttribute('aria-label',side+' '+name);
  button.onclick=()=>{if(name!==selected()||side!==$('side').value){$('which').value=name;$('side').value=side;changeFocus()}};
  $('matrix').append(button);cells.set(name+side,button)
 }
}
const tracks=new Map(),focusTrack=()=>tracks.get(selected()+$('side').value);
function bindTrack(){
 const tr=focusTrack();counter=tr.counter;rows=tr.rows;describe();report(tr)
}
function report(tr){
 const {coverage,range,top,interruptions,total}=tr.summary();
 $('statsTitle').textContent='İzləmə hesabatı · '+(tr.side==='left'?'Sol ':'Sağ ')+names[tr.name].toLowerCase();
 $('usable').textContent=total?tr.valid+' / '+total+' ('+coverage+'%)':'—';$('range').textContent=range;$('skips').textContent=interruptions;
 $('why').textContent=top?'Ən çox rast gəlinən hal · '+top:interruptions?'Fasilələr hərəkəti gizlədə bilər. Kiçik video seç.':total?'İzləmə fasiləsizdir. Kamera bucağı nəticəyə təsir edə bilər.':'Ölçmə gözlənilir.';
}
function describe(){
 const name=selected(),[ids,lo,hi,muscles]=jointsMap[name];
 $('muscles').textContent=muscles;$('angleTitle').textContent=names[name]+' · bucaq';
 $('limits').textContent='Sərbəst ölçmə · '+(name==='Shoulder'?'≤'+lo+'° → ≥'+hi+'° → ≤'+lo:'≥'+hi+'° → ≤'+lo+'° → ≥'+hi)+'°. Bunlar sayğacın hədləridir.';
 $('guide').textContent='Kameraya yaxın olan tərəfi seç. Kadrda yalnız bir nəfər olsun.';
 for(const [key,b] of cells){b.classList.toggle('active',key===name+$('side').value);const a=tracks.get(key)?.latest.angle;b.textContent=a==null?'—':Math.round(a)+'°'}
}
const cameraNotice=document.createElement('div');
cameraNotice.id='cameraNotice';cameraNotice.hidden=true;
cameraNotice.setAttribute('role','status');cameraNotice.setAttribute('aria-atomic','true');
$('view').parentElement.before(cameraNotice);
function cameraStep(check,input,t,split,pose){
 if(!pose){check.step(input,t,split);return}
 const angle=stableDirection(check,pose,t,split);
 check.viewAngle=angle;
 // Describe recent tracking coverage, not a probability of correct diagnosis.
 if(split||!check.signal||t<=check.signal.at(-1)?.t)check.signal=[];
 const signal=check.signal;
 signal.push({t,usable:!angle.error&&!input.error&&!input.uncertain,oblique:angle.view==='Çəp'});
 while(signal[0].t<t-2)signal.shift();
 const span=t-signal[0].t;
 check.sparse=span>=1&&(signal.length-1)/span<7;
 const usable=signal.filter(x=>x.usable).length/signal.length;
 check.confidence=check.sparse||angle.error||input.error||usable<.65?'aşağı':
  usable<.9||signal.some(x=>x.oblique)||t-signal[0].t<.5?'orta':'yüksək';
 check.step(angle.error?{error:angle.error}:input,t,split)
}
function showCameraNotice(){
 const c=coachMode(),a=c?.viewAngle;
 cameraNotice.hidden=mode!=='camera'||paused||!a;
 if(cameraNotice.hidden)return;
 const warning=a.warming?null:a.error||(!c.base&&c.bad?c.live:null);
 const title=warning?'Sayım dayandı':c.base?'Kamera hazırdır':'Kalibrasiya';
 const description=warning||(c.sparse?'Kadr sürəti aşağıdır. Sürətli təkrarlar sayılmaya bilər.':!c.base?'Başlanğıc mövqeyini bir saniyə saxla.':'Bucaq uyğundur.');
 const held=c.active&&c.confirmed&&c.prev-c.start>3;
 const msg=title+' · '+(a.view?a.view+' görünüş':'Lazımi görünüş · '+a.target)+' — '+(held&&!warning&&!c.sparse?'Hərəkət izlənir. Sayım başlanğıca qayıdanda tamamlanır.':description)+(c.base?' · İzləmə etibarı: '+c.confidence:'');
 if(cameraNotice.textContent!==msg){
  cameraNotice.dataset.state=warning?'warn':c.base?'ready':'wait';
  cameraNotice.textContent=msg
 }
}
function analyze(points,w,h){
 const active=selected(),limb=$('side').value;
 const matrixUpdate=mode!=='camera'||lastTime-lastPanel>=.25;
 const poses=mode==='camera'?Object.fromEntries(sides.map(side=>[side,cameraPose(points,realPose,w,h,side)])):{};
 let focus;
 for(const name of Object.keys(jointsMap))for(const side of sides){
  const r=tracks.get(name+side).add(measure(points,side,w,h,name),lastTime,mode);
  const tr=tracks.get(name+side);if(tr.coach)cameraStep(tr.coach,observation(points,w,h,tr,r),lastTime,tr.rows.at(-1).split,poses[side]);
  for(const c of Object.values(tr.extra)){
   const overlap=r.reason?.startsWith('Check framing')&&['March','Lateral'].includes(c.type);
   const input=r.angle==null&&!overlap?{error:'Oynaq görünmür. Çəkilişi yoxla.'}:balanceFrame(c.type,side,points,w,h);
   cameraStep(c,input,lastTime,tr.rows.at(-1).split,poses[side])
  }
  if(matrixUpdate)cells.get(name+side).textContent=r.angle==null?'—':Math.round(r.angle)+'°';
  if(name===active&&side===limb)focus=r;
 }
 showCameraNotice();
 return focus
}
function simulate(t){
 if(coachMode()&&currentProfile())return balanceDemo(t,coachMode());if(coachMode())return simulateForm(t);
 const name=selected(),side=$('side').value,pose=demoPose(name,side,t);
 drawDemo(name,pose);
 const points=[];
 jointsMap[name][0].forEach((id,i)=>{points[id+Number(side==='right')]=pose.points[i]});
 const r=measure(points,side,960,600,name);
 cells.get(name+side).textContent=r.angle==null?'—':Math.round(r.angle)+'°';return r
}
function graph(t){
 g.clearRect(0,0,720,360);g.font='23px Segoe UI';g.fillStyle='#526866';
 const X=v=>66+(v-Math.max(0,t-12))*53,Y=v=>305-v*1.5;
 for(let a of [0,60,120,180]){line(g,[[66,Y(a)],[706,Y(a)]],'#e1eae8',2);g.fillText(a+'°',0,Y(a)+7)}
 let next;
 for(let i=rows.length-1;i>=0&&rows[i].t>=t-12;i--){
  const r=rows[i];if(r.angle!=null&&next?.angle!=null&&next.t-r.t<=.5)line(g,[[X(r.t),Y(r.angle)],[X(next.t),Y(next.angle)]],'#008576',5);
  next=r
 }
}
function frame(r,t,scale=1,ox=0,oy=0){
 if(mode==='demo')r=focusTrack().add(r,t,mode);
 if(mode!=='camera'||t-lastPanel>=.25){report(focusTrack());lastPanel=t}
 if(r.coords){
  const pts=r.coords.map(([x,y])=>[x*scale+ox,y*scale+oy]);
  line(ctx,pts,'#0a3036',12);line(ctx,pts,mint,6);
  pts.forEach(([x,y],i)=>{joint(x,y,15,'#073339');joint(x,y,10,i===1?'#ffd17a':white)})
 }
 if(mode==='demo')updateOrbit(t);coachOverlay(scale,ox,oy);coachView();announceFrame(r,t);
 let txt=r.reason|| (mode==='demo'?'Demo · '+demoSpec[selected()].label:'Tracking · '+$('side').value+' '+selected().toLowerCase());
 if(mode==='demo'&&r.reason)txt='Demo · '+r.reason;
 if(coachMode())txt=mode==='demo'?(currentProfile()?.metric?'Moti · Nümunə gündəliyə yazılmır.':'Demo · Videodan uyğunlaşdırılıb. Gündəliyə yazılmır.'):r.reason?'Kadrı yoxla.':'İzləmə · '+names[selected()];
 const blocked=mode==='camera'&&coachMode()?.viewAngle?.error;
 if(blocked)txt=blocked;
 if($('state').textContent!==txt)status(txt,!!r.reason||!!blocked);
 $('angle').textContent=r.angle==null?'—':Math.round(r.angle)+'°';
 $('count').textContent=coachMode()?.results.length??counter.count;$('phase').textContent=r.reason?'İzləmə dayandı':({'Waiting':'Gözlənilir','Low angle':'Kiçik bucaq','High angle':'Böyük bucaq'})[counter.phase];
 $('clock').textContent=t.toFixed(1)+' s';$('quality').textContent=r.reason?'Ölçü yoxdur':'3 nöqtə izlənir';

 $('export').disabled=false;
 if(mode!=='camera'||t-lastGraph>=.125){graph(t);lastGraph=t}
}
function reset(){
 lastPanel=lastGraph=-Infinity;decoded=-1;
 tracks.clear();for(const name in jointsMap)for(const side of sides){const tr=new Track(name,side);if(['Knee','Elbow'].includes(name))tr.coach=new FormCheck(name);tr.extra={};for(const [kind,cfg] of Object.entries(profiles))if(cfg.joint===name)tr.extra[kind]=new BalanceCheck(kind);tracks.set(name+side,tr)};bindTrack();lastTime=-1;demoTime=0;lastTick=0;
 $('count').textContent='0';$('angle').textContent='—';$('phase').textContent='Waiting';
 $('quality').textContent='';$('clock').textContent='';$('export').disabled=true;graph(0)
}
function stop(){
 cameraNotice.hidden=true;
 if(mode==='camera'&&rows.length){report(focusTrack());graph(lastTime)}
 window.motionReview?.finish();
 orbit.hidden=angles.hidden=true;realPose=null;athlete3D?.reset();
 gen++;cancelFrame();video.pause();
 video.srcObject?.getTracks().forEach(t=>t.stop());video.srcObject=null;
 video.removeAttribute('src');video.load();if(url)URL.revokeObjectURL(url);url=null;
 mode='idle';paused=false;voiceReset();$('pause').textContent='Fasilə';$('pause').disabled=true;$('stop').disabled=true;
 $('tag').textContent='STOPPED';$('model').textContent='Seans bitdi';bg();coachView(true);status('Seans dayandırıldı. Nəticəni yüklə və ya yeni mənbə seç.')
}
function fail(e){stop();status('Unable to start. '+e.message+' Try a supported video or check camera access.',true)}
// Camera time advances between exposures too. Only infer on a fresh video frame.
let videoFrame=null,lastPanel=-Infinity,lastGraph=-Infinity,decoded=-1;
function cancelFrame(){
 cancelAnimationFrame(raf);
 if(videoFrame!=null)video.cancelVideoFrameCallback(videoFrame);
 videoFrame=null
}
function queueFrame(){
 if(mode==='camera'&&video.requestVideoFrameCallback&&video.cancelVideoFrameCallback){
  videoFrame=video.requestVideoFrameCallback((now,metadata)=>{
   videoFrame=null;tick(now,metadata.mediaTime)
  })
 }else raf=requestAnimationFrame(tick)
}
function tick(now,mediaTime=video.currentTime){
 if(paused||mode==='idle')return;
 try{
 if(mode==='demo'){
  demoTime+=lastTick?Math.min(100,now-lastTick)/1000:0;lastTick=now;
  if(demoTime-lastTime>.05){lastTime=demoTime;frame(simulate(demoTime),demoTime)}else if(athlete3D&&!flatMode)athlete3D.pose(demoTime)
 }else if(video.readyState>=2&&mediaTime>lastTime){
  const w=video.videoWidth,h=video.videoHeight,s=Math.min(960/w,600/h),x=(960-w*s)/2,y=(600-h*s)/2;
  if(mode==='camera'&&!(video.requestVideoFrameCallback&&video.cancelVideoFrameCallback)){
   const serial=video.getVideoPlaybackQuality?.().totalVideoFrames;
   if(serial>0&&serial===decoded){queueFrame();return}
   decoded=serial
  }
  lastTime=mediaTime;
  const detection=tracker.detectForVideo(video,performance.now()),points=detection.landmarks[0];
  ctx.fillStyle='#092729';ctx.fillRect(0,0,960,600);ctx.drawImage(video,x,y,w*s,h*s);
  realPose=detection.worldLandmarks?.[0];motionReview.capture(points,realPose,lastTime,w,h);updateOrbit(lastTime);
  frame(analyze(points,w,h),lastTime,s,x,y);
 }
 queueFrame()
 }catch(e){fail(e)}
}
let tracker,realPose;
async function start(source,file){
 stop();reset();motionReview.begin(source,file);const token=gen;$('stop').disabled=false;
 $('tag').textContent=source==='demo'?'DEMO':source.toUpperCase();
 $('model').textContent=source==='demo'?(currentProfile()?.metric?'Moti · Hərəkət nümunəsi':'Videodan hərəkət nümunəsi'):'Loading MediaPipe…';
 try{
  if(source!=='demo'){
   status('Hərəkət modeli hazırlanır…');modelPromise??=createModel();tracker=await modelPromise;
   if(token!==gen)return;
   $('model').textContent='MediaPipe Lite';
   if(source==='camera'){
    const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},frameRate:{ideal:30},facingMode:{ideal:$('facing').value}},audio:false});
    if(token!==gen){stream.getTracks().forEach(t=>t.stop());return}video.srcObject=stream
   }else{url=URL.createObjectURL(file);video.src=url}
   await video.play();if(token!==gen)return
  }
  $('jointNote').textContent=source==='demo'?'Demo · Oynağı və tərəfi dəyişmək üçün cədvəldən seç.':'Qrafikə baxmaq üçün ölçü seç.';
  mode=source;flatMode=source!=='demo';refreshCoach();voiceReset();$('pause').disabled=false;queueFrame();
 }catch(e){if(token===gen){modelPromise=null;fail(e)}}
}
$('open').onclick=()=>$('file').click();
$('file').onchange=e=>{const f=e.target.files[0];if(f)start('video',f);e.target.value=''};
$('demo').onclick=()=>start('demo');$('camera').onclick=()=>start('camera');
$('stop').onclick=stop;$('side').onchange=$('which').onchange=changeFocus;
function changeFocus(){
 if(routineJoint()!==selected())$('routine').value='';
 
 if(mode==='demo'){reset();refreshCoach();voiceReset();lastTime=0;motionReview.begin('demo');frame(simulate(0),0);if(paused)status('Fasilə · '+names[selected()]+'. Hərəkət üçün davam et.');return}
 if(mode==='idle'&&rows[0]?.source==='demo'){start('demo');return}
 bindTrack();refreshCoach();voiceReset();const tr=focusTrack(),r=tr.latest, t=rows.at(-1)?.t||0;
 if(mode!=='idle'&&video.videoWidth&&video.readyState>=2){
  const w=video.videoWidth,h=video.videoHeight,s=Math.min(960/w,600/h),x=(960-w*s)/2,y=(600-h*s)/2;
  ctx.fillStyle='#092729';ctx.fillRect(0,0,960,600);ctx.drawImage(video,x,y,w*s,h*s);frame(r,t,s,x,y);
 }else{
  bg();$('angle').textContent=r.angle==null?'—':Math.round(r.angle)+'°';$('count').textContent=coachMode()?.results.length??counter.count;
  $('phase').textContent='Seans bitdi';$('quality').textContent='';graph(t)
 }
 coachView(true);if(r.reason)status(r.reason,true);else if(video.ended||mode==='idle')status('Session review · '+tr.side+' '+tr.name.toLowerCase());
}
$('pause').onclick=async()=>{
 paused=!paused;showCameraNotice();voiceReset();$('pause').textContent=paused?'Davam et':'Fasilə';
 if(paused){cancelFrame();video.pause();status('Fasilə.');if(mode==='camera')for(const tr of tracks.values()){tr.counter.clear();tr.prev=null;tr.split=true}}
 else{lastTick=0;const token=gen;if(mode!=='demo')await video.play();if(token===gen&&!paused)queueFrame()}
};
video.onended=()=>{if(mode==='video'){motionReview.finish();cancelFrame();voiceReset();manageScreen(false);coachView(true);$('pause').disabled=true;status('Video bitdi. CSV yüklə və ya yeni video seç.')}};
$('export').onclick=()=>{
 const lines=Array.from(tracks.values()).flatMap(tr=>tr.rows).map(r=>[r.source,r.name,r.side,r.t.toFixed(3),r.angle?.toFixed(2)??'',r.cycles,r.reason].join(','));
 const csv='source,joint,side,time_s,angle_deg,cycles,gap_reason\n'+lines.join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='MotionTrace-'+Array.from(tracks.values()).find(tr=>tr.rows.length).rows[0].source+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
};
window.addEventListener('pagehide',stop);reset();bg();
function clearReport(){
 $('report').className='';$('report').textContent='No EMG data. Import a summary to compare muscles.';
 $('results').hidden=true;$('channels').replaceChildren()
}
function showReport(text,sample){
 clearReport();
 try{
  const records=parseEMG(text),best=records[0].mean;
  const top=records.filter(r=>r.mean===best).map(r=>r.muscle).join(', ');
  $('report').className=sample?'test':'';
  $('report').textContent=(sample?'SIMULATED · Example values only. ':'Imported EMG · ')+(records.length>1?'Highest mean: ':'Mean: ')+top+' ('+best+'% MVC)';
  for(const r of records){
   const tr=$('channels').insertRow();
   const d=r.delta;
   const diff=d==null?'No range':d===0?'Within':Math.abs(+d.toFixed(2))+' pp '+(d>0?'above':'below');
   for(const txt of [r.muscle,r.mean+'%',r.peak+'%',r.ref,diff])tr.insertCell().textContent=txt;
   const bar=document.createElement('div');bar.className='bar';bar.style.width=(best?r.mean/best*100:0)+'%';tr.cells[1].append(bar)
  }
  $('results').hidden=false
 }catch(e){$('report').className='test';$('report').textContent=e.message}
}
$('upload').onclick=()=>$('emgFile').click();
$('emgFile').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 if(f.size>100000){clearReport();$('report').textContent='Use a summary file under 100 KB.';return}
 showReport(await f.text(),false)
};
$('sample').onclick=()=>showReport(sampleEMG,true);
$('clear').onclick=clearReport;
$('template').onclick=()=>{
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([sampleEMG.split('\n')[0]+'\n'],{type:'text/csv'}));
 a.download='EMG_template.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
};
clearReport();
function updateLab(){
 const yaw=Number($('yaw').value),canvas=$('lab').getContext('2d'),r=projection(yaw);
 canvas.clearRect(0,0,900,285);canvas.font='500 25px Segoe UI';canvas.textAlign='center';
 for(const [x,shape,title,color] of [[225,projection(0),'Fixed · 120°',muted],[675,r,'Image · '+r.angle.toFixed(1)+'°',mint]]){
  canvas.fillStyle=color;canvas.fillText(title,x,54);
  const pts=shape.coords.map(([u,v])=>[x+(u-500)*.67,99+(v-500)*.67]);
  line(canvas,pts,color,8);
  for(const [cx,cy] of pts){canvas.beginPath();canvas.arc(cx,cy,12,0,Math.PI*2);canvas.fill()}
 }
 $('yawVal').textContent=yaw+'°';
 $('labReport').textContent='Projection error: '+Math.abs(120-r.angle).toFixed(1)+'° · 3 of 3 points visible';
}
$('yaw').oninput=updateLab;updateLab();

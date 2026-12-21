const names={Knee:'Diz',Hip:'Bud-çanaq',Elbow:'Dirsək',Ankle:'Ayaq biləyi',Shoulder:'Çiyin',Wrist:'Əl biləyi'};
const $=id=>document.getElementById(id), video=$('video'),ctx=$('view').getContext('2d'),g=$('plot').getContext('2d');
const assets=__ASSETS__;
const mint='#5ce3be',white='#e4fff7',muted='#86aaa5';
let modelPromise,mode='idle',paused=false,gen=0,url,raf,lastTime=-1,rows=[],counter=new Counter(),demoTime=0,lastTick=0;
function bytes(key){return Uint8Array.from(atob(assets[key]),c=>c.charCodeAt(0))}
function blobURL(key,type){return URL.createObjectURL(new Blob([bytes(key)],{type}))}
async function createModel(){
 const js=blobURL('bundle','text/javascript'),loader=blobURL('loader','text/javascript'),wasm=blobURL('wasm','application/wasm');
 const {PoseLandmarker}=await import(js);
 return PoseLandmarker.createFromOptions({wasmLoaderPath:loader,wasmBinaryPath:wasm},
 {baseOptions:{modelAssetBuffer:bytes('model')},runningMode:'VIDEO',numPoses:1});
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
 $('statsTitle').textContent='Tracking report · '+tr.side+' '+tr.name.toLowerCase();
 $('usable').textContent=total?tr.valid+' / '+total+' ('+coverage+'%)':'—';$('range').textContent=range;$('skips').textContent=interruptions;
 $('why').textContent=top?'Most frequent flag: '+top:interruptions?'Timing gaps can hide movement. Try a smaller video.':total?'No samples flagged. Camera angle can still affect the result.':'Waiting for samples.';
}
function describe(){
 const name=selected(),[ids,lo,hi,muscles]=jointsMap[name];
 $('muscles').textContent=muscles;$('angleTitle').textContent=name+' angle';
 $('limits').textContent='Cycle settings · ≥'+hi+'° → ≤'+lo+'° → ≥'+hi+'°. Demo thresholds only.';
 $('guide').textContent='Kameraya yaxın olan tərəfi seç. Kadrda yalnız bir nəfər olsun.';
 for(const [key,b] of cells){b.classList.toggle('active',key===name+$('side').value);const a=tracks.get(key)?.latest.angle;b.textContent=a==null?'—':Math.round(a)+'°'}
}
function analyze(points,w,h){
 let focus;
 for(const name of Object.keys(jointsMap))for(const side of sides){
  const r=tracks.get(name+side).add(measure(points,side,w,h,name),lastTime,mode);
  const tr=tracks.get(name+side);if(tr.coach)tr.coach.step(observation(points,w,h,tr,r),lastTime,tr.rows.at(-1).split);
  for(const c of Object.values(tr.extra))c.step(r.angle==null?{error:'Oynaq görünmür. Çəkilişi yoxla.'}:balanceFrame(c.type,side,points,w,h),lastTime,tr.rows.at(-1).split);
  cells.get(name+side).textContent=r.angle==null?'—':Math.round(r.angle)+'°';
  if(name===selected()&&side===$('side').value)focus=r;
 }
 return focus
}
function simulate(t){
 if(coachMode()&&currentProfile())return balanceDemo(t,coachMode());if(coachMode())return simulateForm(t);
 const [indices,lo,hi]=jointsMap[selected()];
 const a=((hi+lo)/2+((hi-lo)/2+12)*Math.cos(t*Math.PI/2))*Math.PI/180;
 const k=[500,294],h=[330,162],dir=Math.atan2(h[1]-k[1],h[0]-k[0])-a;
 const f=[k[0]+218*Math.cos(dir),k[1]+218*Math.sin(dir)];
 const hide=t%12>=5&&t%12<6.4;
 bg();line(ctx,[h,k],'#225151',51);
 if(!hide){line(ctx,[k,f],'#225151',40);line(ctx,[f,[f[0]+53,f[1]+8]],'#225151',25)}
 else{line(ctx,[h,k],mint,6);joint(...h,11,white);joint(...k,11,white);ctx.fillStyle='#ffd3a0';ctx.font='22px Segoe UI';ctx.fillText('Simulated tracking gap',345,461)}
 const p=[],offset=$('side').value==='left'?0:1;
 [h,k,f].forEach(([x,y],i)=>p[offset+indices[i]]={x:x/960,y:y/600,visibility:i===2&&hide?.1:1});
 const r=measure(p,$('side').value,960,600,selected());
 cells.get(selected()+$('side').value).textContent=hide?'—':Math.round(r.angle)+'°';return r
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
 if(mode==='demo')r=focusTrack().add(r,t,mode);report(focusTrack());
 if(r.coords){
  const pts=r.coords.map(([x,y])=>[x*scale+ox,y*scale+oy]);
  line(ctx,pts,'#0a3036',12);line(ctx,pts,mint,6);
  pts.forEach(([x,y],i)=>{joint(x,y,13,'#073339');joint(x,y,9,white);
   if(mode==='demo'&&!coachMode()){ctx.fillStyle=white;ctx.font='21px Segoe UI';ctx.fillText(labels()[i],x+22,y-15)}})
 }
 coachOverlay(scale,ox,oy);coachView();announceFrame(r,t);
 let txt=r.reason|| (mode==='demo'?'Demo · Generated points, including a tracking gap.':'Tracking · '+$('side').value+' '+selected().toLowerCase());
 if(mode==='demo'&&r.reason)txt='Demo · '+r.reason;
 if(coachMode())txt=mode==='demo'?'Demo · süni nümunə. Gündəliyə yazılmır.':r.reason?'Kadrı yoxla.':'İzləmə · '+names[selected()];
 if($('state').textContent!==txt)status(txt,!!r.reason);
 $('angle').textContent=r.angle==null?'—':Math.round(r.angle)+'°';
 $('count').textContent=coachMode()?.results.length??counter.count;$('phase').textContent=r.reason?'Tracking paused':counter.phase;
 $('clock').textContent=t.toFixed(1)+' s';$('quality').textContent=r.reason?'No measurement':'3 points tracked';

 $('export').disabled=false;graph(t)
}
function reset(){
 tracks.clear();for(const name in jointsMap)for(const side of sides){const tr=new Track(name,side);if(['Knee','Elbow'].includes(name))tr.coach=new FormCheck(name);tr.extra={};for(const [kind,cfg] of Object.entries(profiles))if(cfg.joint===name)tr.extra[kind]=new BalanceCheck(kind);tracks.set(name+side,tr)};bindTrack();lastTime=-1;demoTime=0;lastTick=0;
 $('count').textContent='0';$('angle').textContent='—';$('phase').textContent='Waiting';
 $('quality').textContent='';$('clock').textContent='';$('export').disabled=true;graph(0)
}
function stop(){
 gen++;cancelAnimationFrame(raf);video.pause();
 video.srcObject?.getTracks().forEach(t=>t.stop());video.srcObject=null;
 video.removeAttribute('src');video.load();if(url)URL.revokeObjectURL(url);url=null;
 mode='idle';paused=false;voiceReset();$('pause').textContent='Fasilə';$('pause').disabled=true;$('stop').disabled=true;
 $('tag').textContent='STOPPED';$('model').textContent='Session ended';bg();coachView(true);status('Stopped. Export the session or choose a new source.')
}
function fail(e){stop();status('Unable to start. '+e.message+' Try a supported video or check camera access.',true)}
function tick(now){
 if(paused||mode==='idle')return;
 try{
 if(mode==='demo'){
  demoTime+=lastTick?Math.min(100,now-lastTick)/1000:0;lastTick=now;
  if(demoTime-lastTime>.05){lastTime=demoTime;frame(simulate(demoTime),demoTime)}
 }else if(video.readyState>=2&&video.currentTime>lastTime){
  const w=video.videoWidth,h=video.videoHeight,s=Math.min(960/w,600/h),x=(960-w*s)/2,y=(600-h*s)/2;
  lastTime=video.currentTime;
  const points=tracker.detectForVideo(video,performance.now()).landmarks[0];
  ctx.fillStyle='#092729';ctx.fillRect(0,0,960,600);ctx.drawImage(video,x,y,w*s,h*s);
  frame(analyze(points,w,h),lastTime,s,x,y);
 }
 raf=requestAnimationFrame(tick)
 }catch(e){fail(e)}
}
let tracker;
async function start(source,file){
 stop();reset();const token=gen;$('stop').disabled=false;
 $('tag').textContent=source==='demo'?'SIMULATED DATA':source.toUpperCase();
 $('model').textContent=source==='demo'?'Synthetic landmarks':'Loading MediaPipe…';
 try{
  if(source!=='demo'){
   status('Starting the local pose model…');modelPromise??=createModel();tracker=await modelPromise;
   if(token!==gen)return;
   $('model').textContent='MediaPipe Lite';
   if(source==='camera'){
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:$('facing').value}},audio:false});
    if(token!==gen){stream.getTracks().forEach(t=>t.stop());return}video.srcObject=stream
   }else{url=URL.createObjectURL(file);video.src=url}
   await video.play();if(token!==gen)return
  }
  $('jointNote').textContent=source==='demo'?'Simulation · only the selected joint is generated.':'Choose a reading to review its trace and tracking flags.';
  mode=source;refreshCoach();voiceReset();$('pause').disabled=false;raf=requestAnimationFrame(tick);
 }catch(e){if(token===gen){modelPromise=null;fail(e)}}
}
$('open').onclick=()=>$('file').click();
$('file').onchange=e=>{const f=e.target.files[0];if(f)start('video',f);e.target.value=''};
$('demo').onclick=()=>start('demo');$('camera').onclick=()=>start('camera');
$('stop').onclick=stop;$('side').onchange=$('which').onchange=changeFocus;
function changeFocus(){
 if(routineJoint()!==selected())$('routine').value='';
 
 if(mode==='demo'){reset();bg();refreshCoach();voiceReset();if(paused)status('Resume to run the new demonstration.');return}
 if(mode==='idle'&&rows[0]?.source==='demo'){start('demo');return}
 bindTrack();refreshCoach();voiceReset();const tr=focusTrack(),r=tr.latest, t=rows.at(-1)?.t||0;
 if(mode!=='idle'&&video.videoWidth&&video.readyState>=2){
  const w=video.videoWidth,h=video.videoHeight,s=Math.min(960/w,600/h),x=(960-w*s)/2,y=(600-h*s)/2;
  ctx.fillStyle='#092729';ctx.fillRect(0,0,960,600);ctx.drawImage(video,x,y,w*s,h*s);frame(r,t,s,x,y);
 }else{
  bg();$('angle').textContent=r.angle==null?'—':Math.round(r.angle)+'°';$('count').textContent=counter.count;
  $('phase').textContent='Session ended';$('quality').textContent='';graph(t)
 }
 coachView(true);if(r.reason)status(r.reason,true);else if(video.ended||mode==='idle')status('Session review · '+tr.side+' '+tr.name.toLowerCase());
}
$('pause').onclick=async()=>{
 paused=!paused;voiceReset();$('pause').textContent=paused?'Davam et':'Fasilə';
 if(paused){cancelAnimationFrame(raf);video.pause();status('Paused.');if(mode==='camera')for(const tr of tracks.values()){tr.counter.clear();tr.prev=null;tr.split=true}}
 else{lastTick=0;if(mode!=='demo')await video.play();raf=requestAnimationFrame(tick)}
};
video.onended=()=>{if(mode==='video'){cancelAnimationFrame(raf);voiceReset();manageScreen(false);coachView(true);$('pause').disabled=true;status('Video complete. Export CSV or open a new video.')}};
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

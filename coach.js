function coachMode(){
 if(currentProfile())return focusTrack()?.extra[$('routine').value];
 return $('routine').value===selected()&&focusTrack()?.coach?focusTrack().coach:null
}
function illustration(kind,angle){
 const knee=kind==='Knee',issue=angle||'';
 function pose(off,bad){
 const torso=bad&&issue==='trunk'?18:0,thigh=bad&&issue==='thigh'?-16:0,arm=bad&&issue==='arm'?22:0;
 const x=48+torso,y=67+thigh,col=bad?'#ae4913':'#00725f';
 return '<g transform="translate('+off+' 0)" stroke="#577577" stroke-linecap="round" stroke-width="6" fill="none"><circle cx="'+x+'" cy="13" r="8" fill="#577577"/>'+
 '<path stroke="'+(issue==='trunk'?col:'#577577')+'" d="M'+x+' 28 L48 67"/>'+
 (knee?'<path stroke-width="3" d="M22 75H79M28 75V106"/><path stroke="'+(issue==='thigh'?col:'#577577')+'" d="M48 67 L88 '+y+'"/><path stroke="'+col+'" d="M88 '+y+' l39 15"/><path stroke-dasharray="3 5" stroke-width="2" d="M88 67v38"/>':
 '<path d="M48 67V105"/><path stroke="'+col+'" d="M'+x+' 28 L'+(48+arm)+' 59 l22 -21"/><path stroke-width="2" stroke-dasharray="4 4" d="M48 59v32"/>')+
 '<text x="74" y="126" text-anchor="middle" stroke="none" font-size="13" font-weight="600" fill="'+col+'">'+(bad?'Yayınma':'Nümunə')+'</text></g>'
 }
 const compare=issue&&issue!=='reverse';
 return '<svg viewBox="0 0 300 134" role="img" aria-label="Hərəkətin yandan sxemi">'+(compare?pose(0,true):'')+pose(compare?150:75,false)+'</svg>'
}
function review(el,f){
 el.replaceChildren();
 for(let i=f.results.length-1;i>=0;i--){
 const r=f.results[i],items=Object.entries(r.issues);
 make('div',(i+1)+'. təkrar · '+r.t+' san · '+(items.length?items.map(([k,v])=>v+issueUnit(k)+' — '+fixes[k]).join(' '):(f.type==='SideSquat'?'Yalnız sayım.':'Yayınma görünmədi.'))+(r.pair?' · '+balanceText(f.type,r.pair):''),el)
 }
}
let painted=null;
function coachView(force=false){
 window.motionReview?.sync();
 const tr=focusTrack(),c=coachMode();
 $('coach').hidden=!c;
 if(!c)return;
 const demo=mode==='demo'||tr.rows[0]?.source==='demo',key=[c.type,tr.side,c.results.length,c.live,c.lost,c.active,mode,demo,video.ended].join('/');
 if(!force&&key===painted)return;painted=key;
 const f=c.summary(),ended=mode==='idle'||video.ended;
 if(!ended&&c.active)f.lost--;
 $('coachSave').disabled=demo||!f.total;
 put('coachResult',(demo?'Demo · ':'')+formText(f));
 put('coachLive',ended&&c.active?'Son hərəkət tamamlanmadı və hesablanmadı.':c.live);
 $('coach').classList.toggle('warn',c.bad);
 const issue=Object.keys(fixes).find(k=>fixes[k]===c.live)||Object.keys(f.results.at(-1)?.issues||{})[0];
 if(profiles[c.type])balancePanel(c,f);
 else {
 $('example').innerHTML=illustration(c.type,issue);
 put('coachHint','Sxem nümunədir. Kadrdakı sarı kəsik xətt ilkin mövqeyi göstərir.');
 }
 review($('coachLog'),f)
}
function coachOverlay(scale,ox,oy){
 const c=coachMode();if(!c||!c.base||!c.current)return;
 if(profiles[c.type])return balanceOverlay(c,scale,ox,oy);
 const a=c.current,b=c.base,draw=(p,q,reference)=>{
 const end=reference?[p[0]+q[0],p[1]+q[1]]:q;
 ctx.setLineDash(reference?[11,8]:[]);line(ctx,[p,end].map(([x,y])=>[x*scale+ox,y*scale+oy]),reference?'#ffda69':c.bad?'#ff9253':'#68f5ca',reference?5:7)
 };
 ctx.save();
 draw(a.hip,a.shoulder,false);draw(a.a,a.b,false);
 const diff=(p,q)=>[q[0]-p[0],q[1]-p[1]];
 draw(a.hip,diff(b.hip,b.shoulder),true);draw(a.a,diff(b.a,b.b),true);ctx.restore()
}
const ruleBox=$('coach').querySelector('details'),originalRules=ruleBox.innerHTML;
function refreshCoach(){
 const pr=currentProfile();$('side').parentElement.hidden=!!pr?.both;
 if(pr){ruleBox.innerHTML='<summary>Nə yoxlanılır?</summary>';make('p',balanceRules($('routine').value),ruleBox)}
 else ruleBox.innerHTML=originalRules;
 $('attachSession').disabled=false;
 const selectedType=$('routine').value;
 put('prep',selectedType?instructions[selectedType]+' Başlanğıcda bir saniyə gözlə.':'Texnika rəyi üçün siyahıdan konkret hərəkət seç. Sərbəst rejimdə yalnız bucaqlar ölçülür.');
 coachView(true)
}
$('routine').onchange=()=>{
 if($('routine').value)$('which').value=routineJoint();
 changeFocus();refreshCoach()
};
$('coachSave').onclick=()=>$('attachSession').click();
function dayForm(list,say){
 let total=0,ok=0,lost=0,example;
 for(const r of list)if(r.form){
 const f=r.form;if(f.type==='SideSquat'){say('Squat · yandan · '+formText(f));continue}total+=f.total;ok+=f.ok;lost+=f.lost;
 for(const rep of f.results){const k=Object.keys(rep.issues)[0];if(k)example=exercises[f.type]+' · '+(r.limb==='both'?'hər iki tərəf':r.limb==='left'?'sol':'sağ')+' — '+fixes[k]}
 }
 for(const msg of dailyPairs(list))say(msg);
 if(total){say('Kamera · '+formText({total,ok,lost}));if(example)say(example);say('Yalnız kamera və video ilə qiymətləndirilən təkrarlar. Bu faiz sağalma göstəricisi deyil.',true)}
}
function simulateForm(t){
 const tr=focusTrack(),knee=tr.name==='Knee',p=[],o=tr.side==='left'?0:1;
 const {lift}=motion(tr.name,t,true),bad=false;
 const set=(id,x,y)=>p[id+o]={x:(o?960-x:x)/960,y:y/600,visibility:1};
 const rad=d=>d*Math.PI/180;
 set(23,360,315);set(11,360+(knee&&bad?90*lift:0),112);
 if(knee){
 set(25,565,315);set(27,565+190*Math.sin(rad(65*lift)),315+190*Math.cos(rad(65*lift)))
 }else{
 const drift=rad(bad?25*lift:0),x=360+165*Math.sin(drift),y=112+165*Math.cos(drift);
 set(13,x,y);set(15,x+154*Math.sin(rad(100*lift)+drift),y+154*Math.cos(rad(100*lift)+drift))
 }
 const r=measure(p,tr.side,960,600,tr.name);
 tr.coach.step(observation(p,960,600,tr,r),t);
 bg();athleteRoutine(p,tr.name,bad);cells.get(tr.name+tr.side).textContent=Math.round(r.angle)+'°';return r
}

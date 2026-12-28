function balanceDemo(t,c){
 const p=[],{lift}=motion(c.type,t,true),bad=false;
 const putP=(i,x,y)=>p[i]={x:(!both&&side==='right'&&(type==='Lunge'||type==='SideSquat')?960-x:x)/960,y:y/600,visibility:1};
 const type=c.type,{both}=profiles[type],side=$('side').value;
 if(profiles[type].metric){
  const {thigh,shin,arm}=guidedAngles(type,lift),o=side==='left'?0:1;
  for(const i of profiles[type].front?[0,1]:[o]){
   const d=i?-1:1,on=i===o,x=480+(profiles[type].front?d*48:0);
   const sx=x+(profiles[type].front?d*22:0);
   putP(11+i,sx,120);putP(23+i,x,285);
   const a=on?thigh:0,b=on?shin:0;
   const kx=x+d*125*Math.sin(a),ky=285+125*Math.cos(a);
   putP(25+i,kx,ky);putP(27+i,kx+d*125*Math.sin(b),ky+125*Math.cos(b));
   const angle=on&&type==='ArmSide'?arm:.16;
   for(const j of [1,2])putP(11+i+j*2,sx+d*95*j*Math.sin(angle),120+95*j*Math.cos(angle))
  }
 }else for(const i of both?[0,1]:[side==='left'?0:1]){
 const dir=i?-1:1,x=480+(both?dir*76:0),leg=type==='Squat'||(type==='Lunge'||type==='SideSquat'),v=lift*(bad&&i&&type==='Squat'?.57:1);
 const hy=leg?240+v*100:326,sy=hy-165,sx=x+(!both&&bad?65*lift:0);
 putP(11+i,sx,sy);putP(23+i,x,hy);
 if(leg){
 putP(25+i,x+(both?dir*(15-(bad?40*lift:0)):28+104*lift),390+v*36);putP(27+i,x+(both?dir*20:32),540)
 }else{
 const a=lift*(type==='Lateral'&&bad&&i?55:100)*Math.PI/180;
 for(const j of [1,2])putP(11+i+j*2,sx+dir*105*j*Math.sin(a),sy+105*j*Math.cos(a))
 }
 }
 bg();athleteRoutine(p,type,bad);const r=measure(p,side,960,600,selected());
 c.step(balanceFrame(type,side,p,960,600),t);
 cells.get(selected()+side).textContent=r.angle==null?'—':Math.round(r.angle)+'°';return r
}
function balanceOverlay(c,scale,ox,oy){
 const xy=([x,y])=>[x*scale+ox,y*scale+oy];
 ctx.save();
 for(const path of c.current.lines){
 line(ctx,path.map(xy),c.bad?'#ff9253':'#68f5ca',6);
 for(const pt of path)joint(...xy(pt),7,white)
 }
 ctx.setLineDash([9,8]);
 for(const path of c.base.lines)line(ctx,path.map(xy),'#ffda69',3);
 ctx.restore()
}
function balancePanel(c,f){
 const last=f.results.at(-1),type=c.type,both=profiles[type].both;
 const box=$('example');box.replaceChildren();
 const prompt=profiles[type].metric|| (type==='Squat'?'Omba enişi · ayağın ilkin hündürlüyünə görə':(type==='Lunge'||type==='SideSquat')?'Dizin bükülməsi':'Çiyin bucağının artımı');
 make('strong',prompt,box);
 if(last){
 make('p',balanceText(type,last.pair),box);
 last.pair.forEach((value,i)=>{
 const row=make('div',both?(i?'Sağ':'Sol'):($('side').value==='left'?'Sol':'Sağ'),box);
 row.className='pairBar';const rail=make('div','',row),fill=make('div','',rail);
 fill.style.width=Math.min(100,Math.max(0,value/(type==='Squat'?100:180)*100))+'%';fill.style.background=i?'#4469a1':'#007461'
 })
 }
 put('coachHint',type==='SideSquat'?'Kameraya yaxın ayağı seç. Sarı xətt başlanğıc mövqeyini göstərir.':(both?'Hər iki tərəf eyni kadrda, ən böyük dəyişiklik anında müqayisə edilir.':'Sağ və sol seansları ayrı saxla. Müqayisə günün icmalında görünəcək.')+' Sarı xətlər ilkin mövqedir. Fərq güc və ya zədə ölçüsü deyil.')
}
function exerciseOptions(select){
 const groups=new Map();
 for(const [type,label] of Object.entries(exercises)){
  const joint=profiles[type]?.joint||type;
  if(!groups.has(joint)){
   const group=document.createElement('optgroup');group.label=names[joint];
   select.append(group);groups.set(joint,group)
  }
  groups.get(joint).append(new Option(label,type))
 }
}
function setupBalance(){
 $('routine').length=1;exerciseOptions($('routine'));
 $('limb').add(new Option('Hər iki tərəf','both'));
 $('limb').lastElementChild.disabled=true
}
function currentProfile(){return profiles[$('routine').value]}
function routineJoint(){return currentProfile()?.joint||$('routine').value}
function balanceRules(type){
 if(profiles[type].metric){
  const note={March:'Diz bükülməsi də yoxlanır.',LegFront:'Dizin düz qalması yoxlanır.',LegSide:'Ayağın kənara istiqaməti və dizin düz qalması yoxlanır.',KneeCurl:'Budun başlanğıc vəziyyətinə yaxın qalması yoxlanır.',ArmSide:'Qolun yana istiqaməti və dirsəyin bükülməsi yoxlanır.'};
  return note[type]+(profiles[type].standing?' Ayaq biləyinin yerdən qalxması da izlənir. Kameranı sabit saxla.':'')+' Sayğac ən azı 20° bucaq dəyişikliyindən sonra başlanğıca qayıdışı axtarır. Gövdənin meyli də izlənir. Bunlar proqramın sınaq hədləridir. Say üçün hərəkəti artırma.'
 }
 if(type==='SideSquat')return 'Seçilmiş dizin bucağında ən azı 40° dəyişiklik və başlanğıca qayıdış qeydə alınır. Bu, proqramın sayım həddidir. Texnika və simmetriya qiymətləndirilmir.';
 return 'Gövdənin ilkin meylindən 12°-dən çox yayınması'+(type==='Squat'?', dizlər arasındakı məsafənin topuqlar arasındakı məsafəyə nisbətinin 20%-dən çox azalması və ya omba enişində 6 faiz bəndindən çox fərq':(type==='Lunge'||type==='SideSquat')?'':', dirsəkdə əlavə 18°-dən çox bükülmə'+(type==='Lateral'?' və ya qollar arasında 15°-dən çox fərq':''))+' ən azı 0,16 saniyə davam edərsə işarələnir. Təkrarın tanınması üçün '+(type==='Squat'?'görünən ayaq hündürlüyünün 10%-i qədər eniş və 3–5% həddinə qayıdış':'ən azı 20° dəyişiklik və başlanğıca amplitudadan asılı olaraq 7–16° yaxın qayıdış')+' axtarılır. Bunlar proqramın sınaq hədləridir. Hədəf kimi istifadə etmə. Kamera, geyim və kadr bucağı fərq yarada bilər.'
}

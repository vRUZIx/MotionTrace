const profiles={
 KneeCurl:{joint:'Knee',standing:true,name:'Ayaqüstə dizin bükülməsi',metric:'Dizin bükülməsi',help:'Yandan çək. Seçilən ayaq kameraya yaxın olsun. Bud yerində qalarkən dabanı arxaya qaldırıb endir.'},
 March:{joint:'Hip',standing:true,name:'Dizi bükərək yuxarı qaldırma',metric:'Budun qalxması',help:'Yandan çək. Seçilən dizi bükərək önə qaldır və ayağı başlanğıca qaytar. Hər tərəfi ayrıca çək.'},
 LegFront:{joint:'Hip',standing:true,name:'Düz ayağı önə qaldırma',metric:'Budun önə hərəkəti',help:'Yandan çək. Seçilən ayağı dizini bükmədən önə qaldır və geri qaytar.'},
 LegSide:{joint:'Hip',standing:true,front:true,name:'Ayağı yana açma',metric:'Budun yana hərəkəti',help:'Öndən çək. Hər iki çiyin və ayaq görünsün. Seçilən ayağı yana aç və başlanğıca qaytar.'},
 ArmSide:{joint:'Shoulder',front:true,name:'Bir qolu yana qaldırma',metric:'Çiyin bucağının artımı',help:'Öndən çək. Hər iki çiyin, dirsək və bilək görünsün. Seçilən qolu yana qaldır və endir.'},

 Squat:{joint:'Knee',both:true,name:'Squat · öndən',help:'Öndən çək. Hər iki çiyin, omba, diz və ayaq biləyi görünsün. Ayaq üstə başla. Planına uyğun çöməl və qalx. Omba enişi ayağın ilkin görünən hündürlüyünə görə ölçülür.'},
 SideSquat:{joint:'Knee',name:'Squat · yandan',help:'Kameraya yaxın ayağı seç. Ayaq üstə başla. Seçilən omba, diz və ayaq biləyi görünsün. Bu rejim yalnız diz bucağına görə sayır, simmetriyanı qiymətləndirmir.'},
 Lunge:{joint:'Knee',name:'Lunge · yerində',help:'Yandan çək. Ön ayağın tərəfini seç və kameraya yaxın tut. Ayaqlar addım mövqeyində, gövdə dik başla. Yerində en və qalx. Digər ayaq üçün ayrıca seans saxla.'},
 Lateral:{joint:'Shoulder',both:true,name:'Çiyin · qolları yana qaldırma',help:'Öndən çək. Hər iki qol aşağıda başla. Hər iki qolu yana qaldır və endir. Çiyin, dirsək, bilək və ombalar kadrda qalsın.'},
 Forward:{joint:'Shoulder',name:'Çiyin · qolu önə qaldırma',help:'Yandan çək. Seçilmiş qol kameraya yaxın və aşağıda olsun. Qolu önə qaldır və endir. Digər tərəf üçün ayrıca seans saxla.'}
};
for(const [k,v] of Object.entries(profiles)){exercises[k]=v.name;instructions[k]=v.help}
Object.assign(fixes,{
 lean:'Gövdənin meyli dəyişdi. Kamera sabitdirsə, başlanğıcdakı gövdə mövqeyini qorumağa çalış.',
 inward:'Dizlər arasındakı məsafə azaldı. Öndən çəkilişi yoxla, dizləri ayaqların istiqamətində saxla.',
 bend:'Dirsəyin bükülməsi artdı. Planında qol düz qalmalıdırsa, dirsək mövqeyini sabit saxla.',
 spread:'Qolların qalxma bucaqları fərqləndi. Kameranı mərkəzə çək. Hər iki qol üçün plan eynidirsə, ritmi yoxla. Hərəkəti zorla bərabərləşdirmə.',
 pelvic:'Ombaların enişi fərqləndi. Telefonun düz dayandığını və hər iki ayağın göründüyünü yoxla. Fərq təkrarlanırsa, görüntünü fizioterapevtlə bölüş.'
});
const unitFor=t=>t==='Squat'?'%':'°',issueUnit=k=>k==='inward'?'%':k==='pelvic'?' faiz bəndi':'°';
// A partly hidden limb can establish rest, but cannot confirm a lift.
function restLandmarks(type,side,points){
 if(!points||!['March','Lateral'].includes(type))return points;
 const o=side==='left'?0:1,ids=type==='March'?[25+o,27+o]:[13,14,15,16];
 let copy=points;
 for(const id of ids){
  const a=points[id],other=points[id%2?id+1:id-1];
  if(!a||!(other?.visibility>=.8)||a.visibility>=.65||
   !(a.visibility>=(type==='March' ? .29 : .52)))continue;
  if(type==='March'&&Math.abs(a.y-other.y)>.25)continue;
  if(copy===points)copy=points.slice();
  copy[id]={...a,visibility:.65}
 }
 return copy
}
function balanceFrame(type,side,points,w,h){
 const original=points;points=restLandmarks(type,side,points);
 const uncertain=original!==points;
 const {both,joint}=profiles[type],legs=joint==='Knee',o=side==='left'?0:1;
 const p=i=>{const a=points?.[i];return a&&a.visibility>=.65&&a.x>.01&&a.x<.99&&a.y>.01&&a.y<.99?[a.x*w,a.y*h]:null};
 const gap={error:legs?'Çiyindən ayaq biləklərinə qədər görün. Telefonu sabit saxla.':'Çiyin, dirsək, bilək və ombanı kadrda saxla.'};
 if(profiles[type].metric){
  const cfg=profiles[type],sh=p(11+o),hip=p(23+o),k=p(25+o),a=p(27+o);
  const missing={error:cfg.standing?'Çiyin, omba, diz və ayaq biləyini kadrda saxla.':'Çiyin, dirsək, bilək və ombanı göstər.'};
  if(!sh||!hip)return missing;
  const size=Math.hypot(sh[0]-hip[0],sh[1]-hip[1]);
  if(size<.12*Math.min(w,h)||hip[1]-sh[1]<size*.65)return missing;
  const other=p(12-o),width=other?Math.abs(sh[0]-other[0])/size:0;
  if(cfg.front&&width<.43)return {error:'Hər iki çiyini öndən göstər.'};
  if(!cfg.front&&width>.53)return {error:'Seçilən tərəfi yandan göstər.'};
  const r=measure(points,side,w,h,joint);
  if(!r.coords)return missing;
  const trunk=Math.atan2(hip[0]-sh[0],hip[1]-sh[1])*180/Math.PI;
  const frame={uncertain,trunk,hip,shoulder:sh,elbows:[],sizes:[size],knees:1};
  if(!cfg.standing){
   const e=p(13+o),hand=p(15+o),arm=measure(points,side,w,h,'Elbow');
   if(!arm.coords||!e||!hand)return missing;
   if((e[0]-sh[0])*Math.sign(sh[0]-other[0])<-.15*size)return {error:'Qolun istiqamətini yoxla.'};
   return {...frame,lines:[[hip,sh,e,hand]],values:[r.angle],elbows:[arm.angle]}
  }
  if(!k||!a)return missing;
  const knee=measure(points,side,w,h,'Knee').angle,thigh=measure(points,side,w,h,'Hip').angle;
  if(knee==null||thigh==null)return missing;
  const heel=p(29+o),toe=p(31+o);
  const facing=heel&&toe&&Math.abs(toe[0]-heel[0])>.1*size?Math.sign(toe[0]-heel[0]):0;
  const direction=cfg.front?Math.sign(sh[0]-other[0]):facing;
  const travel=type==='KneeCurl'?k[0]-a[0]:k[0]-hip[0];
  if(direction*travel<-.16*size)return {error:'Hərəkətin istiqamətini və seçilən tərəfi yoxla.'};
  return {...frame,lines:[[sh,hip,k,a]],values:[r.angle],knee,thigh,ankleY:a[1]}
 }
 if(type==='SideSquat'){
  const r=measure(points,side,w,h,'Knee');if(!r.coords)return {error:'Seçilən omba, diz və ayaq biləyini kadrda saxla.'};
  const [a,b,c]=r.coords,size=Math.hypot(b[0]-c[0],b[1]-c[1]);
  return {values:[r.angle],trunk:0,lines:[r.coords],sizes:[size],elbows:[],hip:a,shoulder:a,knees:1};
 }
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
 const indices=both?[0,1]:[o],segments=[],values=[],elbows=[],sizes=[],lines=[];
 for(const i of indices){
 const sh=p(11+i),hip=p(23+i),k=p(25+i),a=p(27+i),e=p(13+i),hand=p(15+i);
 if(!sh||!hip||(legs?(!k||!a):(!e||!hand)))return gap;
 const size=dist(sh,hip);if(size<Math.min(w,h)*.12)return gap;
 const r=measure(points,i?'right':'left',w,h,joint);
 if(!r.coords)return gap;
 if(legs){if(a[1]-hip[1]<size*.35)return gap;values.push(type==='Squat'?a[1]-hip[1]:r.angle)}
 else{const arm=measure(points,i?'right':'left',w,h,'Elbow');if(!arm.coords)return gap;elbows.push(arm.angle);values.push(r.angle)}
 sizes.push(size);segments.push([sh,hip]);lines.push(legs?[sh,hip,k,a]:[hip,sh,e,hand])
 }
 const width=p(11)&&p(12)?dist(p(11),p(12)):null;
 if(both&&(!width||width<sizes[0]*.43||Math.abs(1-sizes[0]/sizes[1])>.28))return {error:'Kameranı düz qarşına qoy və hər iki tərəfi göstər.'};
 if(!both&&width>sizes[0]*.53)return {error:'Yandan çək. Seçilən tərəf kameraya yaxın olsun.'};
 const shoulder=both?mid(p(11),p(12)):p(11+o),hip=both?mid(p(23),p(24)):p(23+o);
 const trunk=Math.atan2(hip[0]-shoulder[0],hip[1]-shoulder[1])*180/Math.PI;
 const knees=type==='Squat'?Math.abs(p(25)[0]-p(26)[0])/Math.max(1,Math.abs(p(27)[0]-p(28)[0])):1;
 if(type==='Squat'&&(Math.abs(p(27)[0]-p(28)[0])<sizes[0]*.25||knees<.05))return gap;
 return {uncertain,values,trunk,knees,lines,elbows,sizes,hip,shoulder}
}
class BalanceCheck extends FormCheck{
 step(x,t,split=false){
 if(split||this.prev!=null&&(t<=this.prev||t-this.prev>.45))this.gap('Fasilə oldu. Başlanğıca qayıt.');
 if(x.error)return this.gap(x.error);
 this.prev=t;this.current=x;
 const cfg=profiles[this.type],squat=this.type==='Squat',lunge=cfg.standing||this.type==='Lunge'||this.type==='SideSquat',arm=!squat&&!lunge;
 if(!this.base){
 if(cfg.standing&&(x.knee<145||x.thigh<145))return this.gap('Başlanğıcda ayaqüstə mövqeyi göstər.');
 if(Math.abs(x.trunk)>30||arm&&x.values.some(v=>v>35)||lunge&&x.values[0]<(this.type==='SideSquat'?140:115))return this.gap('Başlanğıc mövqeyini və kamera istiqamətini yoxla.');
 const first=this.settle[0];
 if(first&&(Math.abs(first.trunk-x.trunk)>6||x.values.some((v,i)=>Math.abs(first.values[i]-v)>(squat?v*.04:6))))this.settle=[];
 this.settle.push({...x,t});this.live='Başlanğıcda bir saniyə gözlə.';this.bad=false;
 if(this.calibrated(t)){this.base=x;this.live='Hazırdır. Öz planına uyğun başla.'}
 return
 }
 const b=this.base;
 // Projected shin length varies with knee flexion. Reject large jumps immediately
 // and require sustained evidence before treating modest scale drift as camera motion.
 const drift=Math.max(...x.sizes.map((v,i)=>Math.abs(v/b.sizes[i]-1)));
 if(drift>.27)this.scaleSince??=t;else this.scaleSince=null;
 if(drift>.45||(!['SideSquat','Forward'].includes(this.type)&&this.scaleSince!=null&&t-this.scaleSince>.18))return this.gap('Kamera məsafəsi və ya baxış bucağı dəyişdi. Mövqeyi yenidən göstər.');
 const v=x.values.map((a,i)=>squat?100*(1-a/b.values[i]):(a-b.values[i])*(lunge?-1:1));
 const move=Math.max(...v);
 if(!this.active){
 if(!this.armed(move,squat?6:12))return;
 this.active=true;this.start=t;this.above=null;this.confirmed=false;this.peak=0;this.clearPeakFrames=0;this.uncertainSince=null;this.issues={};this.pending={};this.end=null;this.samples=0;this.bad=false;this.live='İzlənir'
 }
 this.samples++;
 const mark=(k,z,limit)=>{
 if(z<=limit){delete this.pending[k];return}
 this.pending[k]??=t;
 if(t-this.pending[k]>=.16){this.issues[k]=Math.max(this.issues[k]||0,Math.round(z));this.bad=true;this.live=fixes[k]}
 };
 if(this.type!=='SideSquat')mark('lean',Math.abs(x.trunk-b.trunk),12);
 if(squat)mark('inward',100*(1-x.knees/b.knees),20);
 if(arm)mark('bend',Math.max(...x.elbows.map((a,i)=>b.elbows[i]-a)),18);
 if(v.length===2)mark(squat?'pelvic':'spread',Math.abs(v[0]-v[1]),squat?6:15);
 if(x.uncertain&&move>=20){
  // Low confidence may bridge a short overlap, never prove a repetition.
  this.uncertainSince??=t;
  if(t-this.uncertainSince>.75)return this.gap('Seçilən tərəfi kameraya yaxınlaşdır.')
 }else this.uncertainSince=null;
 if(!x.uncertain&&move>=this.minRise(squat))this.clearPeakFrames++;
 if(move>this.peak&&!x.uncertain){
  const raised=!cfg.standing||b.ankleY-x.ankleY>b.sizes[0]*.04;
  this.matches=raised&&(this.type==='March'?x.knee<=150:
   this.type==='LegFront'||this.type==='LegSide'?x.knee>=155:
   this.type==='KneeCurl'?Math.abs(x.thigh-b.thigh)<18:true);
  this.peak=move;this.pair=v.map(z=>Math.round(z*10)/10)}
 if(!this.returned(move,t,squat))return;
 if(this.clearPeakFrames<2||!this.matches||!this.confirmed||!this.enoughSamples(t,squat)||this.peak<(this.type==='SideSquat'?40:this.minRise(squat))||t-this.start<.4){
 this.lost++;this.live='Təkrar seçilmədi. Hərəkəti bal üçün artırma.';this.bad=true
 }else{
 this.learnRange(squat);this.results.push({start:this.start,t:Math.round(t*10)/10,issues:{...this.issues},pair:this.pair});
 this.bad=Object.keys(this.issues).length>0;this.live=this.type==='SideSquat'?'Təkrar qeydə alındı. Yalnız diz bucağı ölçülür.':this.bad?fixes[Object.keys(this.issues)[0]]:'Yoxlanılan meyarlardan yayınma görünmədi.'
 }
 this.active=false
 }
 summary(){const f=super.summary();f.results.forEach((r,i)=>r.pair=this.results[i].pair);return f}
}
function balanceText(type,values){
 if(!values)return '';
 const u=unitFor(type),diff=Math.round(Math.abs(values[0]-values[1])*10)/10;
 return values.length===1?'Bucaq dəyişməsi '+values[0]+u:'Sol '+values[0]+u+' · Sağ '+values[1]+u+' · Fərq '+diff+(type==='Squat'?' faiz bəndi':'°')
}
function dailyPairs(list){
 const output=[];
 for(const [type,profile] of Object.entries(profiles)){
 const records=list.filter(r=>r.form?.type===type),mean=xs=>Math.round(10*xs.reduce((a,b)=>a+b,0)/xs.length)/10;
 if(!records.length)continue;
 const sets=[0,1].map(i=>records.filter(r=>profile.both||r.limb===(i?'right':'left')).flatMap(r=>r.form.results.map(x=>x.pair[profile.both?i:0])));
 output.push(profile.name+' · '+(sets.every(x=>x.length)?'Orta göstəricilər · '+balanceText(type,sets.map(mean)):'Müqayisə üçün '+(sets[0].length?'sağ':'sol')+' tərəfi eyni şəraitdə ayrıca çək və saxla.'))
 }
 return output
}

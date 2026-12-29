const exercises={Knee:'Oturaq vəziyyətdə dizin açılması',Elbow:'Dirsəyin bükülməsi'};
const fixes={
 trunk:'Gövdənin meyli dəyişdi. Kameranı sabitlə və gövdəni başlanğıcdakı kimi dik saxla.',
 arm:'Yuxarı qol gövdəyə görə yerini dəyişdi. Dirsəyi bədəninin yanında saxla, ön qolu hərəkət etdir.',
 thigh:'Budun meyli dəyişdi. Oturuşunu yoxla, budu oturacaqda sabit saxla.',
 reverse:'Qayıdışda hərəkət yenidən əks istiqamətə döndü. Planına uyğundursa, başlanğıca nəzarətlə qayıt.'
};
const instructions={
 Knee:'Yan tərəfdən çək. Stulda dik otur, diz bükülü olsun. Çiyin, bud, diz və ayaq biləyi görünsün. Dizi planındakı həddə aç və başlanğıca qayıt.',
 Elbow:'Yan tərəfdən çək. Qolunu yanında rahat saxla. Çiyin, dirsək, əl biləyi və omba görünsün. Dirsəyi planına uyğun bük və geri qayıt.'
};
function observation(points,w,h,tr,r){
 const o=tr.side==='left'?0:1;
 const pt=i=>{const p=points?.[i];return p&&p.visibility>=.65&&p.x>.01&&p.y>.01&&p.x<.99&&p.y<.99?[p.x*w,p.y*h]:null};
 const shoulder=pt(11+o),hip=pt(23+o),other=pt(12-o),knee=tr.name==='Knee';
 if(!r.coords||!shoulder||!hip||!Number.isFinite(r.angle))return {error:'İzləmə dayandı. '+(o?'Sağ':'Sol')+' tərəfi kameraya yaxın tut. '+(knee?'Çiyindən ayaq biləyinə':'Çiyindən ombaya və əl biləyinə')+' qədər kadrı aç.'};
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const size=distance(hip,shoulder);
 if(size<Math.min(w,h)*.14)return {error:'Kameranı bir qədər yaxınlaşdır. Gövdə kadrda çox kiçikdir.'};
 if(other&&distance(other,shoulder)>size*.53)return {error:'Öndən görünürsən. Kameranı hərəkət edən tərəfinə, yandan yerləşdir.'};
 const [a,b,c]=r.coords,deg=180/Math.PI;
 const trunk=Math.atan2(hip[0]-shoulder[0],hip[1]-shoulder[1])*deg;
 const support=knee?Math.atan2(b[1]-a[1],Math.abs(b[0]-a[0]))*deg:Math.atan2(b[0]-a[0],b[1]-a[1])*deg-trunk;
 return {angle:r.angle,trunk,support,lens:[size,distance(a,b),distance(b,c)],shoulder,hip,a,b}
}
class FormCheck{
 constructor(type){this.type=type;this.results=[];this.lost=0;this.prev=null;this.clear()}
 clear(){this.scaleSince=null;this.rangeEstimate=null;this.returnValley=null;this.base=null;this.settle=[];this.active=false;this.live='Başlanğıc mövqeyini bir saniyə saxla.';this.bad=false;this.current=null;this.pending={}}
 gap(msg){
 if(this.active)this.lost++;
 this.clear();this.prev=null;this.live=msg;this.bad=true
 }
 // A short, stable sample window works for clips without a long setup pause.
 calibrated(t){
  const a=this.settle, age=t-a[0].t;
  if(a.length>=5&&age>=.7)return true;
  if(a.length<3||age<.15)return false;
  const stable=(get,range)=>{const v=a.map(get);return Math.max(...v)-Math.min(...v)<=range};
  return stable(x=>x.trunk,5)&&(a[0].values?
   a[0].values.every((v,i)=>stable(x=>x.values[i],this.type==='Squat'?v*.025:4)):
   stable(x=>x.support,4)&&stable(x=>x.angle,6));
 }
 // Require sustained movement and a return, with tolerance bounded by the observed excursion.
 // Learn only from completed cycles in the current continuous view.
 minRise(squat=false){
  const standard=squat?10:20;
  return this.rangeEstimate==null?standard:Math.min(standard,Math.max(standard*.8,this.rangeEstimate*.7))
 }
 armed(delta,threshold){
  // After a wide return, a static residual angle is not a new lift.
  if(this.returnValley!=null){
   this.returnValley=Math.min(this.returnValley,Math.max(0,delta));
   if(delta-this.returnValley<threshold)return false;
   this.returnValley=null
  }
  return delta>=threshold
 }
 learnRange(squat=false){
  const bounded=Math.max(squat?10:20,this.peak);
  this.rangeEstimate=this.rangeEstimate==null?bounded:.75*this.rangeEstimate+.25*bounded
 }
 // At 4–6 FPS a short cycle can have just two raised and two return
 // frames. Keep confirmation, return dwell and the 450 ms gap guard.
 enoughSamples(t,squat=false){
  if(this.samples>=5)return true;
  return this.samples===4&&t-this.start>=.48&&this.confirmed&&
   this.peak>=1.5*this.minRise(squat)&&this.end!=null&&t-this.end>=.1
 }
 returned(delta,t,squat=false){
  const floor=this.minRise(squat);
  if(delta>=floor){
   this.above??=t;
   if(t-this.above>=.065)this.confirmed=true;
  }else this.above=null;
  const limit=squat?Math.min(5,Math.max(3,this.peak*.18)):Math.min(16,Math.max(7,this.peak*.20));
  // A large excursion can finish slightly above the starting position.
  // Require a longer stable return in that outer band.
  const band=this.type==='Forward'||this.type==='Lateral'||this.type==='Knee'
   ?Math.max(limit,Math.min(26,this.peak*.29)):limit;
  if(delta>band){this.end=null;return false}
  this.end??=t;
  const dwell=this.type==='Knee' ? .18 : delta>limit ? .15 : .06;
  if(t-this.end<dwell)return false;
  this.returnValley=Math.max(0,delta);
  return true;
 }
 step(x,t,split=false){
 if(split||this.prev!=null&&(t<=this.prev||t-this.prev>.45))this.gap('Kadrlar arasında fasilə yarandı. Başlanğıc mövqeyini yenidən göstər.');
 if(x.error)return this.gap(x.error);
 this.prev=t;
 const knee=this.type==='Knee',sign=knee?1:-1;
 if(!this.base){
 if(Math.abs(x.trunk)>30||Math.abs(x.support)>30||(knee?x.angle>135:x.angle<120)){
 return this.gap(knee?'Başlanğıc üçün oturuşu yandan, diz bükülü halda göstər.':'Başlanğıc üçün yuxarı qol gövdə yanında, ön qol aşağı görünsün.')
 }
 const first=this.settle[0];
 if(first&&['angle','support','trunk'].some(k=>Math.abs(first[k]-x[k])>6))this.settle=[];
 this.settle.push({...x,t});this.bad=false;this.live='Başlanğıc mövqeyini bir saniyə saxla.';
 if(this.calibrated(t)){this.base=x;this.live='Hazırdır. Öz planına uyğun hərəkət et.'}
 return
 }
 const b=this.base;
 // Foreshortening during seated extension affects the shin, not the torso.
 const ratio=x.lens.map((v,i)=>v/b.lens[i]);
 const stableSeat=knee&&Math.abs(ratio[0]-1)<.15&&Math.abs(ratio[1]-1)<.2&&
  Math.abs(x.support-b.support)<17&&Math.abs(x.trunk-b.trunk)<15;
 if(ratio.some((v,i)=>Math.abs(v-1)>(stableSeat&&i===2&&v<1 ? .49 : .32)))return this.gap('Görüntü nisbəti dəyişdi. Kameranı sabitlə, yandan çək və başlanğıcı göstər.');
 const delta=sign*(x.angle-b.angle);
 if(!this.active){
 if(!this.armed(delta,12)){this.current=x;return}
 this.active=true;this.start=t;this.above=null;this.confirmed=false;this.peak=0;this.low=Infinity;this.issues={};this.pending={};this.end=null;this.samples=0;this.live='Hərəkət izlənir.';this.bad=false
 }
 this.current=x;this.samples++;
 const mark=(k,v,limit)=>{
 if(v>limit){
 this.pending[k]??=t;
 if(t-this.pending[k]>=.16){this.issues[k]=Math.max(this.issues[k]||0,Math.round(v));this.live=fixes[k];this.bad=true}
 }else delete this.pending[k]
 };
 mark('trunk',Math.abs(x.trunk-b.trunk),12);
 mark(knee?'thigh':'arm',Math.abs(x.support-b.support),knee?12:15);
 this.peak=Math.max(delta,this.peak);
 if(this.peak-delta>12)this.low=Math.min(this.low,delta);
 mark('reverse',delta-this.low,12);
 if(!this.returned(delta,t))return;
 if(!this.confirmed||!this.enoughSamples(t)||this.peak<this.minRise()||t-this.start<.4){this.lost++;this.live='Hərəkəti etibarlı ayırmaq olmadı. Planındakı həddi dəyişmə. Çəkilişi yoxla.';this.bad=true}
 else{
 this.learnRange();
 const issues={...this.issues};
 this.results.push({start:this.start,t:Math.round(t*10)/10,issues});
 this.bad=!!Object.keys(issues).length;this.live=this.bad?fixes[Object.keys(issues)[0]]:'Bu təkrarda yoxlanılan meyarlardan yayınma görünmədi.'
 }
 this.active=false
 }
 summary(){
 const total=this.results.length,ok=this.results.filter(r=>!Object.keys(r.issues).length).length;
 return {type:this.type,total,ok,lost:this.lost+Number(this.active),results:this.results.map(r=>({t:r.t,issues:{...r.issues}}))}
 }
}
function formText(f){
 if(f.type==='SideSquat')return f.total+' təkrar · yalnız sayım'+(f.lost?' · '+f.lost+' natamam cəhd':'');
 return (f.total?f.ok+' / '+f.total+' təkrar meyarlara uyğun · '+Math.round(f.ok/f.total*100)+'%':'Qiymətləndirilmiş təkrar yoxdur')+(f.lost?' · '+f.lost+' cəhd hesablanmadı':'')
}
function validForm(f,region,source){
 return f==null||(['camera','video'].includes(source)&&Object.hasOwn(exercises,f.type)&&(typeof profiles!=='undefined'&&Object.hasOwn(profiles,f.type)?profiles[f.type].joint===region:f.type===region)&&Number.isInteger(f.lost)&&f.lost>=0&&Array.isArray(f.results)&&f.total===f.results.length&&f.results.every(r=>(typeof profiles==='undefined'||!profiles[f.type]||Array.isArray(r.pair)&&r.pair.length===(profiles[f.type].both?2:1)&&r.pair.every(z=>Number.isFinite(z)&&Math.abs(z)<=360))&&Number.isFinite(r.t)&&r.t>=0&&r.issues&&typeof r.issues==='object'&&!Array.isArray(r.issues)&&Object.entries(r.issues).every(([k,v])=>Object.hasOwn(fixes,k)&&Number.isFinite(v)&&v>=0))&&f.ok===f.results.filter(r=>!Object.keys(r.issues).length).length)
}
if(typeof module!=='undefined')module.exports={FormCheck,observation,validForm};
